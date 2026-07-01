"use client";

import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { usePlan } from "./PlanProvider";
import { FeatureKey } from "@/lib/features";

interface PremiumGateProps {
  feature: FeatureKey;
  title: string;
  description: string;
  children: React.ReactNode;
}

export default function PremiumGate({ feature, title, description, children }: PremiumGateProps) {
  const { canUse, publicConfig } = usePlan();

  if (canUse(feature)) {
    return <>{children}</>;
  }

  return (
    <div className="border border-indigo-500/30 bg-indigo-500/5 p-6 md:p-8 space-y-4">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-indigo-500/20 border border-indigo-500/30 shrink-0">
          <Lock className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 flex items-center gap-2">
            <Sparkles className="w-3 h-3" /> Pro feature
          </p>
          <h3 className="text-lg font-black uppercase text-white">{title}</h3>
          <p className="text-sm text-white/60 max-w-xl">{description}</p>
          {publicConfig?.mockBillingAvailable && (
            <p className="text-xs text-amber-300/80">
              Stripe is not configured — upgrade instantly via the mock checkout on Billing.
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/billing"
              className="bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider"
            >
              Upgrade to Pro
            </Link>
            <Link
              href="/login"
              className="bg-white/10 hover:bg-white/15 px-5 py-2.5 text-xs font-black uppercase tracking-wider"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
