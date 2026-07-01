"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { apiFetch, impersonateUser } from "@/lib/api";
import { getStoredUser, isAuthenticated } from "@/lib/auth";

interface Stats {
  organizations: number;
  users: number;
  projects: number;
  subscriptionsByPlan: Record<string, number>;
  apiCallsThisMonth: number;
  scansThisMonth: number;
  monitorAlerts: number;
}

interface OrgRow {
  id: string;
  name: string;
  planId: string;
  planStatus: string;
  userCount: number;
  projectCount: number;
}

interface UserRow {
  id: string;
  email: string;
  fullName: string;
  role: string;
  orgName: string;
}

interface AuditRow {
  id: string;
  orgName: string;
  action: string;
  summary: string;
  createdAt: string;
}

const ROLES = ["admin", "compliance_officer", "engineer"];
const PLANS = ["free", "pro", "enterprise"];

export default function AdminPageClient() {
  const router = useRouter();
  const [user, setUser] = useState<ReturnType<typeof getStoredUser>>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tab, setTab] = useState<"overview" | "orgs" | "users" | "audit">("overview");
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [orgs, setOrgs] = useState<OrgRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    setUser(stored);
    setAuthReady(true);

    if (!isAuthenticated()) {
      router.replace("/login?next=/admin");
      return;
    }

    void loadAccess();
  }, [router]);

  const loadAccess = async () => {
    setLoadError(null);
    try {
      const access = await apiFetch("/admin/access");
      if (access.status === 403 || access.status === 401) {
        setAllowed(false);
        return;
      }
      if (!access.ok) {
        const err = await access.json().catch(() => ({}));
        setLoadError(String(err.detail ?? `Admin API error (${access.status})`));
        setAllowed(false);
        return;
      }
      setAllowed(true);
      await loadAll();
    } catch {
      setLoadError(
        "Cannot reach the RegForge API. Start the backend on http://localhost:8000 and try again."
      );
      setAllowed(false);
    }
  };

  const loadAll = async () => {
    const [statsRes, orgsRes, usersRes, auditRes] = await Promise.all([
      apiFetch("/admin/stats"),
      apiFetch("/admin/organizations"),
      apiFetch("/admin/users"),
      apiFetch("/admin/audit"),
    ]);
    if (statsRes.ok) {
      const raw = (await statsRes.json()) as Record<string, unknown>;
      setStats({
        organizations: Number(raw.organizations ?? 0),
        users: Number(raw.users ?? 0),
        projects: Number(raw.projects ?? 0),
        subscriptionsByPlan:
          (raw.subscriptionsByPlan as Record<string, number> | undefined) ??
          (raw.subscriptions_by_plan as Record<string, number> | undefined) ??
          {},
        apiCallsThisMonth: Number(raw.apiCallsThisMonth ?? raw.api_calls_this_month ?? 0),
        scansThisMonth: Number(raw.scansThisMonth ?? raw.scans_this_month ?? 0),
        monitorAlerts: Number(raw.monitorAlerts ?? raw.monitor_alerts ?? 0),
      });
    }
    if (orgsRes.ok) setOrgs(await orgsRes.json());
    if (usersRes.ok) setUsers(await usersRes.json());
    if (auditRes.ok) setAudit(await auditRes.json());
  };

  const updatePlan = async (orgId: string, planId: string) => {
    const res = await apiFetch(`/admin/organizations/${orgId}/plan`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId }),
    });
    setMessage(res.ok ? `Plan updated to ${planId}` : "Failed to update plan");
    if (res.ok) await loadAll();
  };

  const updateRole = async (userId: string, role: string) => {
    const res = await apiFetch(`/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    setMessage(res.ok ? `Role updated to ${role}` : "Failed to update role");
    if (res.ok) await loadAll();
  };

  const openUserDashboard = async (userId: string) => {
    setImpersonatingId(userId);
    setMessage(null);
    try {
      await impersonateUser(userId);
      window.location.href = "/app";
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to open dashboard");
      setImpersonatingId(null);
    }
  };

  if (!authReady || !isAuthenticated()) {
    return (
      <div className="min-h-screen bg-[#050507] text-white p-8 flex items-center justify-center">
        <p className="text-white/50 text-sm">Checking access…</p>
      </div>
    );
  }

  if (allowed === false) {
    return (
      <div className="min-h-screen bg-[#050507] text-white p-8 flex items-center justify-center">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-xl font-black uppercase">
            {loadError ? "Admin unavailable" : "Access denied"}
          </h1>
          <p className="text-sm text-white/60">
            {loadError ?? (
              <>
                Platform admin access requires your email in{" "}
                <code className="text-indigo-300">REGFORGE_PLATFORM_ADMIN_EMAILS</code>.
                Sign in as{" "}
                <code className="text-indigo-300">admin@regforge.example</code> in development.
              </>
            )}
          </p>
          {loadError && (
            <button
              type="button"
              onClick={() => void loadAccess()}
              className="px-4 py-2 bg-indigo-600 text-xs font-black uppercase tracking-wider min-h-[44px]"
            >
              Retry
            </button>
          )}
          <Link href="/app" className="block text-indigo-400 text-sm uppercase tracking-wider">
            Back to workspace
          </Link>
        </div>
      </div>
    );
  }

  if (allowed === null || !user) {
    return (
      <div className="min-h-screen bg-[#050507] text-white p-8 flex items-center justify-center">
        <p className="text-white/50 text-sm">Loading admin…</p>
      </div>
    );
  }

  const tabs = [
    { id: "overview" as const, label: "Overview" },
    { id: "orgs" as const, label: "Organizations" },
    { id: "users" as const, label: "Users" },
    { id: "audit" as const, label: "Audit log" },
  ];

  return (
    <div className="min-h-screen bg-[#050507] text-white p-4 sm:p-8 lg:p-12">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader title="Platform Admin" subtitle={`Signed in as ${user.email}`} />

        <p className="text-xs text-white/50">
          Manage organizations, users, plans, and view platform-wide audit events. Compose tools:{" "}
          <a href="http://localhost:8888" className="text-indigo-400" target="_blank" rel="noreferrer">
            Dozzle logs
          </a>{" "}
          ·{" "}
          <a href="http://localhost:8080" className="text-indigo-400" target="_blank" rel="noreferrer">
            Adminer DB
          </a>
        </p>

        {message && <p className="text-indigo-300 text-sm">{message}</p>}

        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider min-h-[44px] ${
                tab === t.id ? "bg-indigo-600 text-white" : "bg-white/5 text-white/50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && stats && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Organizations", value: stats.organizations },
              { label: "Users", value: stats.users },
              { label: "Projects", value: stats.projects },
              { label: "Monitor alerts", value: stats.monitorAlerts },
              { label: "API calls (month)", value: stats.apiCallsThisMonth },
              { label: "Scans (month)", value: stats.scansThisMonth },
            ].map((item) => (
              <div key={item.label} className="border border-white/10 bg-[#0A0A0C] p-4">
                <p className="text-[10px] uppercase text-white/40">{item.label}</p>
                <p className="text-2xl font-black mt-1">{item.value}</p>
              </div>
            ))}
            <div className="col-span-2 lg:col-span-4 border border-white/10 bg-[#0A0A0C] p-4">
              <p className="text-[10px] uppercase text-white/40 mb-2">Plans</p>
              <div className="flex flex-wrap gap-4 text-sm font-mono">
                {Object.entries(stats.subscriptionsByPlan ?? {}).map(([plan, count]) => (
                  <span key={plan}>
                    {plan}: {count}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === "orgs" && (
          <section className="border border-white/10 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-white/5 text-white/40 uppercase tracking-wider">
                <tr>
                  <th className="p-3">Organization</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Users</th>
                  <th className="p-3">Projects</th>
                  <th className="p-3">Change plan</th>
                </tr>
              </thead>
              <tbody>
                {orgs.map((org) => (
                  <tr key={org.id} className="border-t border-white/5">
                    <td className="p-3 font-medium">{org.name}</td>
                    <td className="p-3">
                      {org.planId}{" "}
                      <span className="text-white/40">({org.planStatus})</span>
                    </td>
                    <td className="p-3">{org.userCount}</td>
                    <td className="p-3">{org.projectCount}</td>
                    <td className="p-3">
                      <select
                        className="bg-white/5 border border-white/10 px-2 py-1"
                        value={org.planId}
                        onChange={(e) => updatePlan(org.id, e.target.value)}
                      >
                        {PLANS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === "users" && (
          <section className="border border-white/10 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-white/5 text-white/40 uppercase tracking-wider">
                <tr>
                  <th className="p-3">Email</th>
                  <th className="p-3">Org</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Change role</th>
                  <th className="p-3">Dashboard</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-white/5">
                    <td className="p-3 font-mono">{u.email}</td>
                    <td className="p-3">{u.orgName}</td>
                    <td className="p-3">{u.role}</td>
                    <td className="p-3">
                      <select
                        className="bg-white/5 border border-white/10 px-2 py-1"
                        value={u.role}
                        onChange={(e) => updateRole(u.id, e.target.value)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => openUserDashboard(u.id)}
                        disabled={impersonatingId === u.id}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black uppercase tracking-wider text-[10px] min-h-[36px]"
                      >
                        {impersonatingId === u.id ? "Opening…" : "Open dashboard"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === "audit" && (
          <section className="border border-white/10 divide-y divide-white/5">
            {audit.map((event) => (
              <div key={event.id} className="p-4 text-xs">
                <p className="text-white/40 font-mono">
                  {new Date(event.createdAt).toLocaleString()} · {event.orgName}
                </p>
                <p className="text-indigo-400 font-black uppercase mt-1">{event.action}</p>
                <p className="text-white/70 mt-1">{event.summary}</p>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
