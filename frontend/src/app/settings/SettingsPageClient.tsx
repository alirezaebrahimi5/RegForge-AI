"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, downloadAuditExport } from "@/lib/api";
import { getStoredUser, isAuthenticated } from "@/lib/auth";
import { Project } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import { usePlan } from "@/components/PlanProvider";

interface GitHubStatus {
  connected: boolean;
  repoFullName?: string;
  defaultProjectId?: string;
  webhookUrl: string;
  authMethod?: string;
  githubLogin?: string;
  oauthConfigured?: boolean;
}

export default function SettingsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = getStoredUser();
  const { canUse, userFeatures } = usePlan();
  const [projects, setProjects] = useState<Project[]>([]);
  const [github, setGithub] = useState<GitHubStatus | null>(null);
  const [repo, setRepo] = useState("acme/hiring-ai");
  const [defaultProjectId, setDefaultProjectId] = useState("");
  const [zeroRetention, setZeroRetention] = useState(false);
  const [activeFrameworks, setActiveFrameworks] = useState<string[]>(["eu_ai_act"]);
  const [frameworkCatalog, setFrameworkCatalog] = useState<
    { id: string; name: string; description: string; itemCount: number }[]
  >([]);
  const [apiKeys, setApiKeys] = useState<
    { id: string; name: string; keyPrefix: string; scopes: string[] }[]
  >([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }
    void loadData();

    const gh = searchParams.get("github");
    if (gh === "connected") setMessage("GitHub connected via OAuth");
    if (gh === "error") setMessage(`GitHub OAuth failed: ${searchParams.get("message") ?? ""}`);
  }, [router, searchParams]);

  const loadData = async () => {
    const [projectsRes, githubRes, settingsRes, frameworksRes, keysRes] = await Promise.all([
      apiFetch("/projects"),
      apiFetch("/integrations/github"),
      apiFetch("/org/settings"),
      apiFetch("/frameworks"),
      apiFetch("/api-keys"),
    ]);
    if (projectsRes.ok) {
      const data = await projectsRes.json();
      setProjects(
        data.map((p: Record<string, unknown>) => ({
          id: String(p.id),
          projectName: String(p.projectName),
        })) as Project[]
      );
    }
    if (githubRes.ok) setGithub(await githubRes.json());
    if (settingsRes.ok) {
      const settings = await settingsRes.json();
      setZeroRetention(Boolean(settings.zeroRetention));
      if (Array.isArray(settings.activeFrameworks) && settings.activeFrameworks.length) {
        setActiveFrameworks(settings.activeFrameworks);
      }
    }
    if (frameworksRes.ok) setFrameworkCatalog(await frameworksRes.json());
    if (keysRes.ok) setApiKeys(await keysRes.json());
  };

  const connectGithubOAuth = async () => {
    const params = new URLSearchParams({
      repoFullName: repo,
      ...(defaultProjectId ? { defaultProjectId } : {}),
    });
    const res = await apiFetch(`/integrations/github/oauth/start?${params.toString()}`);
    if (!res.ok) {
      setMessage("Failed to start GitHub OAuth");
      return;
    }
    const data = await res.json();
    if (data.authorizeUrl) {
      window.location.href = data.authorizeUrl;
      return;
    }
    setMessage("GitHub OAuth not configured — use mock connect or set REGFORGE_GITHUB_CLIENT_ID");
  };

  const connectGithubMock = async () => {
    const res = await apiFetch("/integrations/github/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        repoFullName: repo,
        accessToken: "",
        mock: true,
        defaultProjectId: defaultProjectId || null,
      }),
    });
    if (!res.ok) {
      setMessage("GitHub connect failed");
      return;
    }
    setGithub(await res.json());
    setMessage("GitHub connected (mock mode)");
  };

  const disconnectGithub = async () => {
    await apiFetch("/integrations/github", { method: "DELETE" });
    setGithub(null);
    setMessage("GitHub disconnected");
  };

  const saveSettings = async () => {
    const res = await apiFetch("/org/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zeroRetention, activeFrameworks }),
    });
    setMessage(res.ok ? "Settings saved" : "Failed to save settings");
  };

  const toggleFramework = (id: string) => {
    if (id !== "eu_ai_act" && !canUse("multi_framework")) {
      setMessage("ISO 42001 and NIST packs require Pro — upgrade on Billing");
      return;
    }
    setActiveFrameworks((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const handlePdfExport = async () => {
    if (!canUse("audit_export_pdf")) {
      setMessage("PDF export is a Pro feature — upgrade on Billing");
      return;
    }
    try {
      await downloadAuditExport("pdf");
    } catch {
      setMessage("PDF export failed");
    }
  };

  const createApiKey = async () => {
    if (!newKeyName.trim()) return;
    const res = await apiFetch("/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName.trim() }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setMessage(String(err.detail ?? "Failed to create API key"));
      return;
    }
    const data = await res.json();
    setCreatedSecret(data.secret);
    setNewKeyName("");
    setMessage("API key created — copy the secret now; it won't be shown again.");
    await loadData();
  };

  const revokeApiKey = async (keyId: string) => {
    const res = await apiFetch(`/api-keys/${keyId}`, { method: "DELETE" });
    setMessage(res.ok ? "API key revoked" : "Failed to revoke key");
    if (res.ok) await loadData();
  };

  const importLocal = async () => {
    const rawProjects = localStorage.getItem("regforge_projects");
    const rawDocs = localStorage.getItem("regforge_docs");
    const projects = rawProjects ? JSON.parse(rawProjects) : [];
    const documents = rawDocs ? JSON.parse(rawDocs) : [];
    const { projectToApi, docToImport } = await import("@/lib/mappers");
    const res = await apiFetch("/import/local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projects: projects.map(projectToApi),
        documents: documents.map(docToImport),
      }),
    });
    setMessage(res.ok ? `Imported ${projects.length} projects` : "Import failed");
    if (res.ok) await loadData();
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#050507] text-white p-4 sm:p-8 lg:p-12">
      <div className="max-w-3xl mx-auto space-y-6 md:space-y-8">
        <PageHeader
          title="Settings"
          subtitle={`${user.email} · ${user.role}${userFeatures?.planName ? ` · ${userFeatures.planName}` : ""}`}
        />

        {message && <p className="text-indigo-300 text-sm">{message}</p>}

        <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
            GitHub Integration
          </h2>
          <p className="text-xs text-white/60">
            Status:{" "}
            {github?.connected
              ? `Connected to ${github.repoFullName} (${github.authMethod}${github.githubLogin ? ` · @${github.githubLogin}` : ""})`
              : "Not connected"}
          </p>
          {github?.oauthConfigured === false && (
            <p className="text-[10px] text-amber-300/80">
              Set REGFORGE_GITHUB_CLIENT_ID and REGFORGE_GITHUB_CLIENT_SECRET for real OAuth.
            </p>
          )}
          {github?.webhookUrl && (
            <p className="text-[10px] font-mono text-white/40 break-all">
              Webhook URL: {github.webhookUrl}
            </p>
          )}
          <input
            className="w-full bg-white/5 border border-white/10 px-4 py-2 text-sm"
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="owner/repo"
          />
          <select
            className="w-full bg-white/5 border border-white/10 px-4 py-2 text-sm"
            value={defaultProjectId}
            onChange={(e) => setDefaultProjectId(e.target.value)}
          >
            <option value="">Default project (optional)</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.projectName}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-3">
            {github?.oauthConfigured && (
              <button
                onClick={connectGithubOAuth}
                className="bg-indigo-600 px-4 py-2 text-xs font-black uppercase tracking-wider"
              >
                Connect with GitHub
              </button>
            )}
            <button
              onClick={connectGithubMock}
              className="bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-wider"
            >
              Mock Connect
            </button>
            {github?.connected && (
              <button
                onClick={disconnectGithub}
                className="bg-red-500/20 text-red-300 px-4 py-2 text-xs font-black uppercase"
              >
                Disconnect
              </button>
            )}
          </div>
        </section>

        <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
            Audit Vault
          </h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => downloadAuditExport("markdown")}
              className="bg-indigo-600 px-4 py-3 text-xs font-black uppercase min-h-[44px]"
            >
              Export Markdown
            </button>
            <button
              onClick={handlePdfExport}
              className={`px-4 py-3 text-xs font-black uppercase min-h-[44px] ${
                canUse("audit_export_pdf")
                  ? "bg-white/10 hover:bg-white/15"
                  : "bg-white/5 text-white/40 border border-white/10"
              }`}
            >
              Export PDF {canUse("audit_export_pdf") ? "" : "(Pro)"}
            </button>
          </div>
        </section>

        <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
            Framework Packs
          </h2>
          <p className="text-xs text-white/60">
            Active packs merge into conformity checklists. Upgrade on{" "}
            <Link href="/billing" className="text-indigo-400">
              Billing
            </Link>{" "}
            for ISO 42001 and NIST AI RMF.
          </p>
          <div className="space-y-2">
            {frameworkCatalog.map((pack) => {
              const locked = pack.id !== "eu_ai_act" && !canUse("multi_framework");
              return (
                <label
                  key={pack.id}
                  className={`flex items-start gap-3 text-sm border p-3 ${
                    locked ? "border-white/5 opacity-60" : "border-white/10"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={activeFrameworks.includes(pack.id)}
                    disabled={locked}
                    onChange={() => toggleFramework(pack.id)}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-black text-xs uppercase flex items-center gap-2">
                      {pack.name}
                      {locked && (
                        <span className="text-[9px] text-amber-300 border border-amber-500/30 px-1">
                          PRO
                        </span>
                      )}
                    </span>
                    <span className="block text-[10px] text-white/40 mt-1">{pack.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
            CI/CD API Keys
          </h2>
          <p className="text-xs text-white/60">
            Use <code className="text-indigo-300">X-API-Key: rf_live_…</code> on compliance endpoints
            from your pipeline.
          </p>
          {createdSecret && (
            <div className="bg-amber-500/10 border border-amber-500/30 p-3 text-xs font-mono break-all">
              {createdSecret}
            </div>
          )}
          <div className="flex gap-2">
            <input
              className="flex-1 bg-white/5 border border-white/10 px-4 py-2 text-sm"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g. GitHub Actions)"
            />
            <button
              onClick={createApiKey}
              className="bg-indigo-600 px-4 py-2 text-xs font-black uppercase"
            >
              Create
            </button>
          </div>
          <ul className="space-y-2 text-xs">
            {apiKeys.map((key) => (
              <li
                key={key.id}
                className="flex items-center justify-between border border-white/5 px-3 py-2"
              >
                <span>
                  {key.name}{" "}
                  <span className="text-white/40 font-mono">{key.keyPrefix}…</span>
                </span>
                <button
                  onClick={() => revokeApiKey(key.id)}
                  className="text-red-300 uppercase text-[10px] font-black"
                >
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
            Data & Migration
          </h2>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={zeroRetention}
              onChange={(e) => setZeroRetention(e.target.checked)}
            />
            Zero-retention mode (sensitive artifact handling)
          </label>
          <button
            onClick={saveSettings}
            className="bg-white/10 px-4 py-2 text-xs font-black uppercase mr-3"
          >
            Save Settings
          </button>
          <button
            onClick={importLocal}
            className="bg-amber-500/20 text-amber-300 px-4 py-2 text-xs font-black uppercase"
          >
            Import localStorage Data
          </button>
        </section>
      </div>
    </div>
  );
}
