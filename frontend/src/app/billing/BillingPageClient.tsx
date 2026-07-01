"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Sparkles } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { usePlan } from "@/components/PlanProvider";
import { apiFetch } from "@/lib/api";
import { getStoredUser, isAuthenticated } from "@/lib/auth";

interface Plan {
  id: string;
  name: string;
  priceMonthly: number;
  maxProjects: number;
  maxApiCallsMonthly: number;
  maxScansMonthly: number;
  frameworks: string[];
}

interface Usage {
  monthKey: string;
  apiCalls: number;
  scans: number;
  projects: number;
  limits: Plan;
}

export default function BillingPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = getStoredUser();
  const { publicConfig, refresh: refreshPlan } = usePlan();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [planId, setPlanId] = useState("free");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }
    void loadData();

    if (searchParams.get("upgraded") || searchParams.get("success")) {
      setMessage("Plan upgraded successfully");
      void refreshPlan();
    }
  }, [router, searchParams, refreshPlan]);

  const loadData = async () => {
    const [plansRes, usageRes, subRes] = await Promise.all([
      fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"}/billing/plans`),
      apiFetch("/billing/usage"),
      apiFetch("/billing/subscription"),
    ]);
    if (plansRes.ok) setPlans(await plansRes.json());
    if (usageRes.ok) setUsage(await usageRes.json());
    if (subRes.ok) setPlanId((await subRes.json()).planId);
  };

  const upgrade = async (targetPlan: string) => {
    if (user?.role !== "admin") {
      setMessage("Only admins can change billing plans");
      return;
    }
    setLoading(targetPlan);
    setMessage(null);
    const res = await apiFetch("/billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: targetPlan }),
    });
    setLoading(null);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setMessage(String(err.detail ?? "Checkout failed"));
      return;
    }
    const data = await res.json();
    if (data.mockUpgraded && data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
      return;
    }
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
      return;
    }
    setMessage(`Upgraded to ${targetPlan}`);
    await loadData();
    await refreshPlan();
  };

  if (!user) return null;

  const mockMode = publicConfig?.mockBillingAvailable ?? true;

  return (
    <div className="min-h-screen bg-[#050507] text-white p-4 sm:p-8 lg:p-12">
      <div className="max-w-4xl mx-auto space-y-6 md:space-y-8">
        <PageHeader title="Billing" subtitle={`Current plan: ${planId}`} />

        {mockMode && (
          <div className="border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="text-sm">
              <p className="font-black uppercase text-xs text-amber-300">Mock payment gateway</p>
              <p className="text-white/60 text-xs mt-1">
                Stripe is not configured. Upgrades apply instantly for testing — set{" "}
                <code className="text-amber-200">REGFORGE_STRIPE_SECRET_KEY</code> for live checkout.
              </p>
            </div>
          </div>
        )}

        {!mockMode && (
          <div className="border border-indigo-500/30 bg-indigo-500/5 p-4 flex items-center gap-3 text-xs text-white/70">
            <CreditCard className="w-5 h-5 text-indigo-400 shrink-0" />
            Secure checkout powered by Stripe
          </div>
        )}

        {message && <p className="text-indigo-300 text-sm">{message}</p>}

        {usage && (
          <section className="border border-white/10 bg-[#0A0A0C] p-4 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Projects", value: `${usage.projects} / ${usage.limits.maxProjects}` },
              {
                label: "API calls",
                value: `${usage.apiCalls} / ${usage.limits.maxApiCallsMonthly}`,
              },
              { label: "Scans", value: `${usage.scans} / ${usage.limits.maxScansMonthly}` },
              { label: "Month", value: usage.monthKey, mono: true },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-[10px] uppercase text-white/40">{item.label}</p>
                <p className={`text-base sm:text-lg font-black ${item.mono ? "font-mono" : ""}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </section>
        )}

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`border p-5 sm:p-6 space-y-4 ${
                plan.id === planId
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-white/10 bg-[#0A0A0C]"
              }`}
            >
              <div>
                <h2 className="font-black uppercase text-sm">{plan.name}</h2>
                <p className="text-xl sm:text-2xl font-black mt-2">
                  {plan.priceMonthly === 0 ? "Free" : `$${plan.priceMonthly}/mo`}
                </p>
              </div>
              <ul className="text-xs text-white/60 space-y-1.5">
                <li>{plan.maxProjects} projects</li>
                <li>{plan.maxApiCallsMonthly} API calls / month</li>
                <li>{plan.maxScansMonthly} scans / month</li>
                <li>{plan.frameworks.length} framework packs</li>
                {plan.id !== "free" && (
                  <>
                    <li>Drift monitoring agent</li>
                    <li>PDF audit export</li>
                  </>
                )}
              </ul>
              {plan.id !== "free" && plan.id !== planId && user.role === "admin" && (
                <button
                  onClick={() => upgrade(plan.id)}
                  disabled={loading === plan.id}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-black uppercase tracking-wider disabled:opacity-50 min-h-[44px]"
                >
                  {loading === plan.id
                    ? "Processing…"
                    : mockMode
                      ? `Upgrade (mock) — ${plan.name}`
                      : `Upgrade to ${plan.name}`}
                </button>
              )}
              {plan.id === planId && (
                <p className="text-[10px] uppercase text-indigo-400 font-black">Current plan</p>
              )}
            </div>
          ))}
        </section>

        {user.role !== "admin" && (
          <p className="text-xs text-white/40">
            Contact your org admin to change billing plans.{" "}
            <Link href="/app" className="text-indigo-400">
              Back to workspace
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
