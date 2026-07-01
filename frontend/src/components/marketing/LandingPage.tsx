"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import {
  ShieldAlert,
  FileCheck2,
  Binary,
  Zap,
  Activity,
  ClipboardCheck,
  Gauge,
  ArrowRight,
  Calendar,
  Users,
  GitBranch,
  Key,
  ScrollText,
} from "lucide-react";
import MarketingNav from "./MarketingNav";
import MarketingFooter from "./MarketingFooter";
import PricingCards from "./PricingCards";
import FaqSection from "./FaqSection";
import {
  APP_MODULES,
  WORKFLOW_STEPS,
  FRAMEWORKS,
  PLATFORM_FEATURES,
  LANDING_FAQ,
} from "@/lib/marketing";

const MODULE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  dashboard: Gauge,
  classify: ShieldAlert,
  documents: FileCheck2,
  scanner: Binary,
  guardrails: Zap,
  monitoring: Activity,
  conformity: ClipboardCheck,
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#050507] text-white">
      <MarketingNav current="home" />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.25),transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 md:pt-24 md:pb-32">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-amber-500/30 bg-amber-500/10 text-amber-200 text-[10px] font-black uppercase tracking-wider mb-8">
            <Calendar className="w-3.5 h-3.5" />
            EU AI Act high-risk deadline · August 2026
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black uppercase tracking-tight leading-[0.95] max-w-4xl">
            Compliance OS for{" "}
            <span className="text-indigo-400 italic">high-risk</span> AI systems
          </h1>

          <p className="mt-8 text-lg sm:text-xl text-white/60 max-w-2xl leading-relaxed">
            Classify under Annex III, generate Annex IV documentation, scan your codebase,
            harden prompts, and run conformity workflows — in one developer-first workspace
            built for engineering teams, not legal PDFs alone.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4">
            <Link
              href="/app"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-sm font-black uppercase tracking-wider min-h-[52px] transition-colors"
            >
              Open workspace
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-8 py-4 border border-white/20 hover:border-white/40 bg-white/5 text-sm font-black uppercase tracking-wider min-h-[52px] transition-colors"
            >
              Sign in free
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center px-8 py-4 text-sm font-black uppercase tracking-wider text-white/50 hover:text-white min-h-[52px] transition-colors"
            >
              View pricing
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[
              { value: "7", label: "Compliance modules" },
              { value: "3", label: "Framework packs" },
              { value: "Annex IV", label: "Doc generation" },
              { value: "24/7", label: "Drift monitor (Pro)" },
            ].map((stat) => (
              <div key={stat.label} className="border border-white/10 bg-[#0A0A0C]/80 p-4 md:p-5">
                <p className="text-2xl md:text-3xl font-black text-indigo-400">{stat.value}</p>
                <p className="text-[10px] uppercase tracking-wider text-white/40 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="py-16 md:py-24 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-400 mb-4">
                The challenge
              </p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight leading-tight">
                Regulators want evidence. Engineers ship code.
              </h2>
              <p className="mt-6 text-white/60 leading-relaxed">
                High-risk AI under the EU AI Act requires classification rationale, technical
                documentation, risk management, human oversight proof, and ongoing monitoring —
                usually scattered across Notion, Jira, and ad-hoc spreadsheets. RegForge connects
                compliance artifacts directly to your AI systems and repositories.
              </p>
            </div>
            <div className="space-y-4">
              {[
                "Annex III classification without a legal team on every PR",
                "Annex IV docs generated from your actual system description",
                "Repo scans that catch logging and transparency gaps before audit",
                "Conformity checklists with reviewer workflow and immutable audit log",
              ].map((item) => (
                <div
                  key={item}
                  className="flex gap-4 p-4 border border-white/10 bg-[#0A0A0C] text-sm text-white/70"
                >
                  <span className="text-indigo-400 font-black shrink-0">→</span>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 md:py-24 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-400 mb-3">
              Platform
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight">
              Seven modules. One compliance workflow.
            </h2>
            <p className="text-white/50 mt-4 text-sm sm:text-base">
              From first classification to post-market monitoring — every step lives in the same
              workspace your engineers already use.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {APP_MODULES.map((mod) => {
              const Icon = MODULE_ICONS[mod.id] ?? Gauge;
              return (
                <article
                  key={mod.id}
                  className="group border border-white/10 bg-[#0A0A0C] p-6 sm:p-8 hover:border-indigo-500/40 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 border border-white/10 bg-white/5 group-hover:border-indigo-500/30 group-hover:bg-indigo-500/10 transition-colors">
                      <Icon className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-wider text-indigo-400">
                        {mod.subtitle}
                      </p>
                      <h3 className="text-lg font-black uppercase mt-1">{mod.title}</h3>
                      <p className="text-sm text-white/60 mt-3 leading-relaxed">{mod.description}</p>
                      <div className="flex flex-wrap gap-2 mt-4">
                        {mod.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-1 text-[10px] font-mono uppercase bg-white/5 border border-white/10 text-white/50"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-16 md:py-24 bg-[#0A0A0C] border-y border-white/10 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-400 mb-3">
              Workflow
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight">
              From zero to audit-ready in four steps
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="relative border border-white/10 p-6 bg-[#050507]">
                <span className="text-4xl font-black text-white/10">{item.step}</span>
                <h3 className="text-sm font-black uppercase mt-4 text-white">{item.title}</h3>
                <p className="text-xs text-white/50 mt-3 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Frameworks */}
      <section className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-6">
            {FRAMEWORKS.map((fw) => (
              <div key={fw.id} className="border border-white/10 p-6 sm:p-8 bg-[#0A0A0C]">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-400">
                  {fw.status}
                </span>
                <h3 className="text-xl font-black uppercase mt-2">{fw.name}</h3>
                <p className="text-sm text-white/60 mt-3 leading-relaxed">{fw.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform */}
      <section className="py-16 md:py-24 border-t border-white/10 bg-[#0A0A0C]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              Built for real engineering teams
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLATFORM_FEATURES.map((feat, i) => {
              const icons = [Users, GitBranch, Key, ScrollText, Gauge, ShieldAlert];
              const Icon = icons[i] ?? Gauge;
              return (
                <div key={feat.title} className="flex gap-4 p-5 border border-white/10 bg-[#050507]">
                  <Icon className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-black uppercase">{feat.title}</h3>
                    <p className="text-xs text-white/50 mt-2 leading-relaxed">{feat.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="py-16 md:py-24 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-400 mb-3">
              Pricing
            </p>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              Start free. Scale when you ship.
            </h2>
            <p className="text-white/50 mt-4 text-sm">
              Free tier for exploration. Pro unlocks drift monitoring and multi-framework packs.
              Enterprise for unlimited scale.
            </p>
          </div>
          <PricingCards compact showLimits />
          <p className="text-center mt-10">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-wider text-indigo-400 hover:text-indigo-300"
            >
              Full plan comparison
              <ArrowRight className="w-4 h-4" />
            </Link>
          </p>
        </div>
      </section>

      <FaqSection items={LANDING_FAQ} />

      {/* Final CTA */}
      <section className="py-20 md:py-28 border-t border-white/10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_50%_100%,rgba(99,102,241,0.2),transparent)]" />
        <div className="relative max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
            Ship compliant AI before August 2026
          </h2>
          <p className="text-white/60 mt-4 text-sm sm:text-base leading-relaxed">
            Open the workspace in local mode instantly, or register to sync projects, docs, and
            audit logs to your org.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/app"
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-sm font-black uppercase tracking-wider min-h-[52px] flex items-center justify-center"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="px-8 py-4 border border-white/20 text-sm font-black uppercase tracking-wider min-h-[52px] flex items-center justify-center hover:bg-white/5"
            >
              Try demo account
            </Link>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
