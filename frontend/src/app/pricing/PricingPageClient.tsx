"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import MarketingNav from "@/components/marketing/MarketingNav";
import MarketingFooter from "@/components/marketing/MarketingFooter";
import PricingCards from "@/components/marketing/PricingCards";
import FaqSection from "@/components/marketing/FaqSection";
import { COMPARISON_ROWS, PRICING_FAQ } from "@/lib/marketing";

export default function PricingPageClient() {
  return (
    <div className="min-h-screen bg-[#050507] text-white">
      <MarketingNav current="pricing" />

      {/* Hero */}
      <section className="border-b border-white/10 py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-400 mb-4">
            Simple, transparent pricing
          </p>
          <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tight max-w-3xl mx-auto">
            Plans that grow with your AI portfolio
          </h1>
          <p className="mt-6 text-white/60 max-w-2xl mx-auto leading-relaxed">
            Every plan includes classification, documentation, scanning, prompt guardrails, and
            conformity workflows. Upgrade to Pro for continuous monitoring and multi-framework
            packs. No hidden fees — mock billing in dev, Stripe in production.
          </p>

          <div className="mt-8 inline-flex items-center gap-2 px-4 py-2 border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              Development mode uses instant mock checkout — no credit card required
            </span>
          </div>
        </div>
      </section>

      {/* Plan cards */}
      <section className="py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <PricingCards showLimits />
        </div>
      </section>

      {/* Comparison table */}
      <section className="py-16 md:py-24 border-t border-white/10 bg-[#0A0A0C]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-center mb-10">
            Feature comparison
          </h2>
          <div className="overflow-x-auto border border-white/10">
            <table className="w-full text-left text-sm min-w-[640px]">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="p-4 text-[10px] font-black uppercase tracking-wider text-white/40">
                    Feature
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-wider text-white/40">
                    Free
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-wider text-indigo-400">
                    Pro
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-wider text-white/40">
                    Enterprise
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label} className="border-b border-white/5">
                    <td className="p-4 font-medium text-white/80">{row.label}</td>
                    <td className="p-4 text-white/50 font-mono text-xs">{row.free}</td>
                    <td className="p-4 text-indigo-300 font-mono text-xs bg-indigo-500/5">
                      {row.pro}
                    </td>
                    <td className="p-4 text-white/50 font-mono text-xs">{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="py-16 md:py-24 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12">
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight mb-6">
                Included on every plan
              </h2>
              <ul className="space-y-3 text-sm text-white/60">
                {[
                  "EU AI Act system classification wizard",
                  "Annex IV technical documentation generator",
                  "Repository & prompt compliance scanner",
                  "Prompt guardrails and alignment enhancer",
                  "Conformity workflow (Articles 9–15)",
                  "Org workspace with team roles",
                  "Audit vault with event history",
                  "Local mode without account",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-indigo-400">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight mb-6">
                Pro & Enterprise add-ons
              </h2>
              <ul className="space-y-3 text-sm text-white/60">
                {[
                  "Continuous drift monitor with scheduled agent",
                  "ISO/IEC 42001 and NIST AI RMF framework packs",
                  "Audit vault PDF export for regulators",
                  "Unlimited API keys for CI/CD pipelines",
                  "Higher API and scan quotas",
                  "Priority support (Enterprise)",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-indigo-400">+</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <FaqSection
        title="Billing FAQ"
        subtitle="Questions about plans, limits, and checkout"
        items={PRICING_FAQ}
      />

      {/* CTA */}
      <section className="py-16 border-t border-white/10">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-black uppercase">Ready to start?</h2>
          <p className="text-white/50 mt-3 text-sm">
            Register free, or use the demo account on the login page for instant Pro access in
            development.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/login"
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-xs font-black uppercase tracking-wider min-h-[48px] flex items-center justify-center"
            >
              Create account
            </Link>
            <Link
              href="/app"
              className="px-8 py-4 border border-white/20 text-xs font-black uppercase tracking-wider min-h-[48px] flex items-center justify-center hover:bg-white/5"
            >
              Open workspace
            </Link>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
