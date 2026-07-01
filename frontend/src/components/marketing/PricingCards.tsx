import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { MARKETING_PLANS, type MarketingPlan } from "@/lib/marketing";

interface PricingCardsProps {
  compact?: boolean;
  showLimits?: boolean;
}

function PlanCard({ plan, compact, showLimits }: { plan: MarketingPlan; compact?: boolean; showLimits?: boolean }) {
  return (
    <div
      className={`relative flex flex-col border p-6 sm:p-8 h-full ${
        plan.highlight
          ? "border-indigo-500 bg-indigo-500/10 shadow-[0_0_40px_-12px_rgba(99,102,241,0.4)]"
          : "border-white/10 bg-[#0A0A0C]"
      }`}
    >
      {plan.highlight && (
        <span className="absolute -top-3 left-6 px-3 py-1 bg-indigo-600 text-[10px] font-black uppercase tracking-wider">
          Most popular
        </span>
      )}

      <div className="mb-6">
        <h3 className="text-sm font-black uppercase tracking-wider text-white">{plan.name}</h3>
        <div className="mt-3 flex items-baseline gap-1">
          {plan.priceMonthly === 0 ? (
            <span className="text-3xl sm:text-4xl font-black">Free</span>
          ) : (
            <>
              <span className="text-3xl sm:text-4xl font-black">${plan.priceMonthly}</span>
              <span className="text-white/40 text-sm">/month</span>
            </>
          )}
        </div>
        <p className="text-sm text-white/50 mt-3 leading-relaxed">{plan.description}</p>
      </div>

      {showLimits && (
        <div className="mb-6 pb-6 border-b border-white/10 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-lg font-black">{plan.maxProjects >= 9999 ? "∞" : plan.maxProjects}</p>
            <p className="text-[10px] uppercase text-white/40 mt-1">Projects</p>
          </div>
          <div>
            <p className="text-lg font-black">{plan.maxApiCallsMonthly >= 99999 ? "∞" : plan.maxApiCallsMonthly}</p>
            <p className="text-[10px] uppercase text-white/40 mt-1">API / mo</p>
          </div>
          <div>
            <p className="text-lg font-black">{plan.maxScansMonthly >= 99999 ? "∞" : plan.maxScansMonthly}</p>
            <p className="text-[10px] uppercase text-white/40 mt-1">Scans / mo</p>
          </div>
        </div>
      )}

      <ul className={`flex-1 space-y-3 ${compact ? "text-xs" : "text-sm"}`}>
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2.5 text-white/70">
            <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <span>{feature}</span>
          </li>
        ))}
        {plan.notIncluded?.map((item) => (
          <li key={item} className="flex gap-2.5 text-white/30">
            <Minus className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-8 pt-6 border-t border-white/10">
        <p className="text-[10px] uppercase text-white/40 mb-3">Frameworks</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {plan.frameworks.map((fw) => (
            <span
              key={fw}
              className="px-2 py-1 text-[10px] font-mono uppercase bg-white/5 border border-white/10 text-white/60"
            >
              {fw}
            </span>
          ))}
        </div>
        <Link
          href={plan.id === "enterprise" ? "/login" : "/login"}
          className={`block w-full text-center py-3.5 text-xs font-black uppercase tracking-wider min-h-[48px] flex items-center justify-center transition-colors ${
            plan.highlight
              ? "bg-indigo-600 hover:bg-indigo-500 text-white"
              : "bg-white/10 hover:bg-white/15 text-white"
          }`}
        >
          {plan.cta}
        </Link>
      </div>
    </div>
  );
}

export default function PricingCards({ compact, showLimits }: PricingCardsProps) {
  return (
    <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
      {MARKETING_PLANS.map((plan) => (
        <PlanCard key={plan.id} plan={plan} compact={compact} showLimits={showLimits} />
      ))}
    </div>
  );
}
