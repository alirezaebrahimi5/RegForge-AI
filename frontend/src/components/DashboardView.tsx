"use client";

import React, { useState } from "react";
import { Project } from "@/lib/types";
import { 
  ShieldAlert, 
  CheckCircle, 
  AlertTriangle, 
  ChevronRight, 
  Plus, 
  FileCheck, 
  Zap, 
  ShieldCheck, 
  Calendar, 
  ArrowUpRight, 
  Cpu, 
  TrendingUp,
  FileText,
  SearchCode
} from "lucide-react";
import { EU_AI_ACT_ARTICLES } from "@/lib/data";

interface DashboardViewProps {
  projects: Project[];
  onSelectProject: (proj: Project) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function DashboardView({ projects, onSelectProject, onNavigateToTab }: DashboardViewProps) {
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  // Stats calculation
  const totalProjects = projects.length;
  const highRiskCount = projects.filter(p => p.riskLevel === "High-Risk").length;
  const prohibitedCount = projects.filter(p => p.riskLevel === "Unacceptable").length;
  const limitedRiskCount = projects.filter(p => p.riskLevel === "Limited Risk" || p.riskLevel === "Minimal Risk").length;

  // Calculate Average Compliance Index
  const calculateCompliancePercent = (p: Project) => {
    const riskScore = p.riskScore || 50;
    const scanScore = p.scanScore !== undefined ? p.scanScore : 70;
    const compliance = Math.round(((100 - riskScore) + scanScore) / 2);
    return Math.max(10, Math.min(98, compliance));
  };

  const avgCompliance = totalProjects > 0
    ? Math.round(projects.reduce((acc, curr) => acc + calculateCompliancePercent(curr), 0) / totalProjects)
    : 0;

  // Render Badge based on Risk Level
  const renderRiskBadge = (level?: string) => {
    switch (level) {
      case "Unacceptable":
        return (
          <span className="inline-flex items-center gap-1.5 bg-red-500/10 text-red-400 border border-red-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider italic">
            <ShieldAlert className="w-3.5 h-3.5" /> PROHIBITED (ART. 5)
          </span>
        );
      case "High-Risk":
        return (
          <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider italic animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" /> HIGH-RISK (ANNEX III)
          </span>
        );
      case "Limited Risk":
        return (
          <span className="inline-flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider italic">
            <Cpu className="w-3.5 h-3.5" /> LIMITED RISK (ART. 52)
          </span>
        );
      case "Minimal Risk":
        return (
          <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider italic">
            <CheckCircle className="w-3.5 h-3.5" /> MINIMAL RISK
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 bg-white/5 text-white/40 border border-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider">
            UNCLASSIFIED
          </span>
        );
    }
  };

  return (
    <div className="space-y-10" id="dashboard-view-container">
      {/* Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8" id="dashboard-header-block">
        <div>
          <h2 className="text-sm font-black text-white/40 uppercase tracking-[0.25em]">Compliance Control Center</h2>
          <p className="text-2xl sm:text-4xl font-black text-white tracking-tighter mt-1 italic uppercase">
            ACTIVE ASSESSMENT FLUX
          </p>
          <p className="text-xs text-white/60 font-medium max-w-xl mt-2">
            Real-time compliance validation, technical documentation, and repository scanner logs for high-risk AI models.
          </p>
        </div>
        <button
          onClick={() => onNavigateToTab("classify")}
          className="bg-white hover:bg-indigo-600 text-black hover:text-white px-8 py-3 text-xs font-black uppercase tracking-tighter transition-colors duration-200 cursor-pointer border border-white/10 shrink-0"
          id="btn-register-new-ai"
        >
          + Onboard New AI System
        </button>
      </div>

      {/* Metrics Row (Large typographic hero block & grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-metrics">
        {/* Giant Typographic Hero Stat */}
        <div className="lg:col-span-4 bg-indigo-600 p-8 flex flex-col justify-between border border-white/10 relative overflow-hidden min-h-[180px]">
          <p className="text-[11px] font-black uppercase tracking-[0.25em] text-white/70">Compliance Readiness</p>
          <div>
            <h3 className="text-5xl sm:text-6xl lg:text-[88px] font-black leading-none italic tracking-tighter text-white -ml-0 lg:-ml-1">
              {avgCompliance}<span className="text-2xl not-italic ml-1">%</span>
            </h3>
            <p className="text-[10px] font-bold mt-2 uppercase tracking-wider text-white/80">Target: 100% by August 2026</p>
          </div>
          <div className="absolute right-4 bottom-4 opacity-10">
            <ShieldCheck className="w-32 h-32" />
          </div>
        </div>

        {/* Other three numeric metrics formatted with bold design */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 border border-white/10 p-8 flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">High-Risk (Annex III)</p>
              <h4 className="text-6xl font-black text-amber-400 italic mt-4">{highRiskCount}</h4>
            </div>
            <p className="text-[10px] text-white/50 font-mono uppercase tracking-wider mt-4">Subject to Chapter III</p>
          </div>

          <div className="bg-white/5 border border-white/10 p-8 flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Prohibited Systems</p>
              <h4 className="text-6xl font-black text-red-500 italic mt-4">{prohibitedCount}</h4>
            </div>
            <p className="text-[10px] text-white/50 font-mono uppercase tracking-wider mt-4">Article 5 bans flagged</p>
          </div>

          <div className="bg-white/5 border border-white/10 p-8 flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Scanned Systems</p>
              <h4 className="text-6xl font-black text-indigo-400 italic mt-4">{totalProjects}</h4>
            </div>
            <p className="text-[10px] text-white/50 font-mono uppercase tracking-wider mt-4">Real-time telemetry live</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Projects & Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="dashboard-grid">
        {/* Project List Table */}
        <div className="lg:col-span-8 bg-white/5 border border-white/10 rounded-none flex flex-col overflow-hidden" id="dashboard-projects-table-card">
          <div className="p-8 border-b border-white/10 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-white">Monitored AI Inventories</h3>
              <p className="text-xs text-white/50 mt-1 font-medium">Select an AI system to view complete statutory audits and code logs.</p>
            </div>
            <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-3 py-1 font-bold border border-indigo-500/25">
              {projects.length} REGISTERED
            </span>
          </div>

          <div className="divide-y divide-white/10 overflow-y-auto max-h-[480px]">
            {projects.length === 0 ? (
              <div className="p-16 text-center text-white/40 font-sans">
                <Cpu className="w-12 h-12 mx-auto text-white/10 mb-4" />
                <p className="text-sm font-bold uppercase tracking-wider">No registered AI systems found</p>
                <button
                  onClick={() => onNavigateToTab("classify")}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-bold underline mt-3 inline-block uppercase tracking-wider"
                >
                  Onboard your first project now
                </button>
              </div>
            ) : (
              projects.map((project) => {
                const compliancePercent = calculateCompliancePercent(project);
                return (
                  <div
                    key={project.id}
                    id={`project-row-${project.id}`}
                    className="p-6 hover:bg-white/5 transition-all flex items-center justify-between group cursor-pointer border-l-4 border-transparent hover:border-indigo-500"
                    onClick={() => onSelectProject(project)}
                  >
                    <div className="space-y-2 max-w-[70%]">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h4 className="font-sans font-black text-sm text-white group-hover:text-indigo-400 transition-colors uppercase tracking-wide">
                          {project.projectName}
                        </h4>
                        {renderRiskBadge(project.riskLevel)}
                      </div>
                      <p className="text-xs text-white/70 line-clamp-1">{project.useCase}</p>
                      <div className="flex items-center space-x-4 text-[10px] font-mono text-white/40">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(project.createdAt).toLocaleDateString()}
                        </span>
                        <span className="truncate max-w-[180px] text-indigo-300 font-semibold">{project.sector}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 shrink-0">
                      {/* Score Indicator */}
                      <div className="text-right">
                        <span className="text-[9px] uppercase font-mono text-white/40 tracking-wider font-bold">Readiness</span>
                        <div className="flex items-center gap-2 mt-1 justify-end">
                          <span className={`text-base font-mono font-black italic ${
                            compliancePercent >= 90 ? "text-emerald-400" : compliancePercent >= 75 ? "text-amber-400" : "text-red-400"
                          }`}>
                            {compliancePercent}%
                          </span>
                        </div>
                      </div>

                      {/* Detail navigation icon */}
                      <ChevronRight className="w-5 h-5 text-white/30 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-6 bg-white/5 border-t border-white/10 flex justify-between items-center text-[10px] text-white/40 font-mono tracking-wider">
            <span>TO EXPORT AUDITS, CLICK A PROJECT AND ACCESS THE ANNEX IV GENERATOR.</span>
            <span className="font-bold text-indigo-400">SECURE LOG SHIELD</span>
          </div>
        </div>

        {/* EU AI Act Statutory Guidelines Sidebar */}
        <div className="lg:col-span-4 bg-white/5 border border-white/10 p-8 flex flex-col justify-between" id="dashboard-eu-guidelines-card">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-white">Statutory Checklist</h3>
              <p className="text-xs text-white/50 mt-1">High-Risk systems (Annex III) must enforce Chapter III obligations:</p>
            </div>

            <div className="space-y-3">
              {EU_AI_ACT_ARTICLES.map((art) => {
                const isOpen = selectedArticleId === art.id;
                return (
                  <div
                    key={art.id}
                    className={`p-4 transition-all cursor-pointer border ${
                      isOpen
                        ? "bg-indigo-600/10 border-indigo-500 text-white"
                        : "bg-white/5 border-white/10 hover:border-white/20"
                    }`}
                    onClick={() => setSelectedArticleId(isOpen ? null : art.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-sans font-black text-xs text-white flex items-center gap-2.5 uppercase tracking-wide">
                        <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? "bg-indigo-400 animate-pulse" : "bg-white/20"}`} />
                        {art.title}
                      </div>
                      <ChevronRight className={`w-3.5 h-3.5 text-white/30 transform transition-transform ${isOpen ? "rotate-90 text-indigo-400" : ""}`} />
                    </div>
                    {isOpen && (
                      <p className="text-xs text-white/80 leading-relaxed font-sans mt-3 pt-3 border-t border-white/10">
                        {art.description}
                        <span className="block mt-2.5 text-[9px] font-mono text-indigo-400 font-bold uppercase tracking-wider">AUDITABLE ARTIFACT REQUIRED</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 text-[10px] text-white/40 font-mono tracking-wider">
            <span className="font-black text-white uppercase block mb-1">SCANNING STATUS: LIVE</span>
            RegForge provides automated templates matching all Chapter III legislative requirements.
          </div>
        </div>
      </div>

      {/* Quick Action Bento Panel */}
      <div className="bg-white/5 border border-white/10 p-8 grid grid-cols-1 md:grid-cols-3 gap-8" id="dashboard-bento-tools">
        <div className="space-y-3">
          <div className="bg-indigo-600/10 w-10 h-10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
            <FileText className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-black uppercase tracking-wider text-white">Annex IV Generator</h4>
          <p className="text-xs text-white/60 leading-relaxed">
            Fully automated generation of legal dossiers and audit-ready descriptions using fine-tuned prompt structures.
          </p>
          <button
            onClick={() => onNavigateToTab("documents")}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-wider flex items-center gap-1 mt-2 group cursor-pointer"
          >
            Open Doc Gen <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="bg-amber-500/10 w-10 h-10 flex items-center justify-center text-amber-400 border border-amber-500/20">
            <SearchCode className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-black uppercase tracking-wider text-white">Compliance Scanner</h4>
          <p className="text-xs text-white/60 leading-relaxed">
            Scan prompt files, models descriptions, and code parameters for compliance and bias indicators.
          </p>
          <button
            onClick={() => onNavigateToTab("scanner")}
            className="text-xs text-amber-400 hover:text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1 mt-2 group cursor-pointer"
          >
            Open Scanner <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="bg-sky-500/10 w-10 h-10 flex items-center justify-center text-sky-400 border border-sky-500/20">
            <Zap className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-black uppercase tracking-wider text-white">Alignment Guardrails</h4>
          <p className="text-xs text-white/60 leading-relaxed">
            Inject compliance-aware rules directly into LLM prompt matrices to mitigate systemic biases and logic loops.
          </p>
          <button
            onClick={() => onNavigateToTab("guardrails")}
            className="text-xs text-sky-400 hover:text-sky-300 font-bold uppercase tracking-wider flex items-center gap-1 mt-2 group cursor-pointer"
          >
            Open Guardrails <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
