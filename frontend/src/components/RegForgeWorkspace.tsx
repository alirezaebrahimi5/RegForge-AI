"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Menu } from "lucide-react";
import Sidebar, { getTabLabel } from "./Sidebar";
import DashboardView from "./DashboardView";
import ClassificationWizard from "./ClassificationWizard";
import DocumentGenerator from "./DocumentGenerator";
import RepoScanner from "./RepoScanner";
import PromptEnhancer from "./PromptEnhancer";
import MonitorPanel from "./MonitorPanel";
import ConformityWorkflow from "./ConformityWorkflow";
import { Project, GeneratedDoc, ScanIssue } from "@/lib/types";
import { PRESEEDED_PROJECTS } from "@/lib/data";
import { apiFetch, demoLogin, logout } from "@/lib/api";
import { docFromApi, docToImport, projectFromApi, projectToApi } from "@/lib/mappers";
import { getStoredUser, isAuthenticated, isImpersonating, restoreImpersonatorSession } from "@/lib/auth";
import { usePlan } from "./PlanProvider";
import AuthPrompt from "./AuthPrompt";
import PremiumGate from "./PremiumGate";
import {
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  X,
  Cpu,
  FileCheck2,
  Binary,
  Trash2,
  BookOpen,
} from "lucide-react";

export default function RegForgeWorkspace() {
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [projects, setProjects] = useState<Project[]>([]);
  const [generatedDocs, setGeneratedDocs] = useState<GeneratedDoc[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [apiConnected, setApiConnected] = useState<boolean>(true);
  const [authed, setAuthed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [impersonating, setImpersonating] = useState(false);
  const user = getStoredUser();
  const { userFeatures, refresh: refreshPlan, canUse } = usePlan();

  const premiumTabIds = new Set<string>(
    authed && !canUse("monitoring") ? ["monitoring"] : []
  );

  const loadFromApi = useCallback(async () => {
    const projectsRes = await apiFetch("/projects");
    if (!projectsRes.ok) return;
    const apiProjects = (await projectsRes.json()) as Record<string, unknown>[];
    const mappedProjects = apiProjects.map(projectFromApi);
    setProjects(mappedProjects);

    const docs: GeneratedDoc[] = [];
    for (const project of mappedProjects) {
      const docsRes = await apiFetch(`/projects/${project.id}/docs`);
      if (docsRes.ok) {
        const items = (await docsRes.json()) as Record<string, unknown>[];
        docs.push(...items.map(docFromApi));
      }
    }
    setGeneratedDocs(docs);
  }, []);

  useEffect(() => {
    setImpersonating(isImpersonating());
  }, []);

  const handleExitImpersonation = () => {
    if (restoreImpersonatorSession()) {
      window.location.href = "/admin";
    }
  };

  useEffect(() => {
    const loggedIn = isAuthenticated();
    setAuthed(loggedIn);

    if (loggedIn) {
      void loadFromApi();
      return;
    }

    const savedProjects = localStorage.getItem("regforge_projects");
    if (savedProjects) {
      try {
        setProjects(JSON.parse(savedProjects));
      } catch {
        setProjects(PRESEEDED_PROJECTS);
      }
    } else {
      setProjects(PRESEEDED_PROJECTS);
    }

    const savedDocs = localStorage.getItem("regforge_docs");
    if (savedDocs) {
      try {
        setGeneratedDocs(JSON.parse(savedDocs));
      } catch {
        /* ignore */
      }
    }
  }, [loadFromApi]);

  const saveProjectsToState = (newProjects: Project[]) => {
    setProjects(newProjects);
    if (!isAuthenticated()) {
      localStorage.setItem("regforge_projects", JSON.stringify(newProjects));
    }
  };

  const handleAddProject = async (newProject: Project) => {
    if (isAuthenticated()) {
      const res = await apiFetch("/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projectToApi(newProject)),
      });
      if (res.ok) {
        const saved = projectFromApi(await res.json());
        setProjects((prev) => [saved, ...prev]);
        setSelectedProject(saved);
        setActiveTab("dashboard");
        return;
      }
    }
    const updated = [newProject, ...projects];
    saveProjectsToState(updated);
    setSelectedProject(newProject);
    setActiveTab("dashboard");
  };

  const handleDeleteProject = async (id: string) => {
    if (isAuthenticated()) {
      await apiFetch(`/projects/${id}`, { method: "DELETE" });
    }
    const updated = projects.filter((p) => p.id !== id);
    saveProjectsToState(updated);
    if (selectedProject?.id === id) {
      setSelectedProject(null);
    }
  };

  const handleSaveDoc = async (newDoc: GeneratedDoc) => {
    if (isAuthenticated()) {
      const res = await apiFetch(`/projects/${newDoc.projectId}/docs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(docToImport(newDoc)),
      });
      if (res.ok) {
        const saved = docFromApi(await res.json());
        setGeneratedDocs((prev) => [saved, ...prev]);
        return;
      }
    }
    const updated = [newDoc, ...generatedDocs];
    setGeneratedDocs(updated);
    localStorage.setItem("regforge_docs", JSON.stringify(updated));
  };

  const handleUpdateScanResults = async (
    projectId: string,
    score: number,
    issues: ScanIssue[]
  ) => {
    if (isAuthenticated()) {
      await apiFetch(`/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scanScore: score, scanIssues: issues }),
      });
    }
    const updated = projects.map((p) =>
      p.id === projectId ? { ...p, scanScore: score, scanIssues: issues } : p
    );
    saveProjectsToState(updated);
    if (selectedProject?.id === projectId) {
      setSelectedProject({ ...selectedProject, scanScore: score, scanIssues: issues });
    }
  };

  const handleLogout = async () => {
    await logout();
    setAuthed(false);
    await refreshPlan();
    window.location.href = "/login";
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      await demoLogin();
      setAuthed(true);
      await refreshPlan();
      await loadFromApi();
    } catch {
      /* login page handles errors */
    } finally {
      setDemoLoading(false);
    }
  };

  // Health-check background server
  useEffect(() => {
    const checkApi = async () => {
      try {
        const res = await apiFetch("/health");
        setApiConnected(res.ok);
      } catch {
        setApiConnected(false);
      }
    };
    checkApi();
    const interval = setInterval(checkApi, 15000);
    return () => clearInterval(interval);
  }, []);

  // Selection badge renderer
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
      default:
        return (
          <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider italic">
            <CheckCircle className="w-3.5 h-3.5" /> MINIMAL RISK
          </span>
        );
    }
  };

  return (
    <div
      className="flex bg-[#050507] min-h-screen font-sans selection:bg-indigo-500/20 selection:text-indigo-300"
      id="regforge-app-workspace"
    >
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        apiConnected={apiConnected}
        authed={authed}
        userEmail={user?.email}
        planName={userFeatures?.planName}
        onLogout={handleLogout}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        premiumTabIds={premiumTabIds}
        showAdminLink={Boolean(user?.isPlatformAdmin)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#0A0A0C]/95 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="p-2.5 border border-white/10 text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black truncate">
              {getTabLabel(activeTab)}
            </p>
          </div>
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              apiConnected ? "bg-indigo-500" : "bg-white/20"
            }`}
          />
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-12" id="main-content-scroll">
          <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">

          {impersonating && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs">
              <p className="text-amber-200">
                Viewing dashboard as <span className="font-mono font-bold">{user?.email}</span>
              </p>
              <button
                type="button"
                onClick={handleExitImpersonation}
                className="px-4 py-2 bg-amber-500 text-black font-black uppercase tracking-wider min-h-[44px] shrink-0"
              >
                Exit to admin
              </button>
            </div>
          )}
          
          {/* Main workspace tabs router */}
          {activeTab === "dashboard" && (
            <DashboardView
              projects={projects}
              onSelectProject={(proj) => setSelectedProject(proj)}
              onNavigateToTab={(tab) => {
                setActiveTab(tab);
                setSelectedProject(null);
              }}
            />
          )}

          {activeTab === "classify" && (
            <ClassificationWizard onAddProject={handleAddProject} apiConnected={apiConnected} />
          )}

          {activeTab === "documents" && (
            <DocumentGenerator
              projects={projects}
              generatedDocs={generatedDocs}
              onSaveDoc={handleSaveDoc}
              apiConnected={apiConnected}
            />
          )}

          {activeTab === "scanner" && (
            <RepoScanner
              apiConnected={apiConnected}
              onScanComplete={(score, issues) => {
                if (projects.length > 0) {
                  const defaultProj = selectedProject || projects[0];
                  handleUpdateScanResults(defaultProj.id, score, issues);
                }
              }}
            />
          )}

          {activeTab === "guardrails" && (
            <PromptEnhancer apiConnected={apiConnected} />
          )}

          {activeTab === "monitoring" && (
            authed ? (
              <PremiumGate
                feature="monitoring"
                title="Continuous Drift Monitor"
                description="Track risk and scan score drift with scheduled background checks and real-time alerts."
              >
                <MonitorPanel projects={projects} authed={authed} />
              </PremiumGate>
            ) : (
              <AuthPrompt
                title="Drift Monitor requires an account"
                description="Sign in or use the demo Pro account to enable continuous monitoring and drift alerts on your projects."
                onDemoLogin={handleDemoLogin}
                demoLoading={demoLoading}
              />
            )
          )}

          {activeTab === "conformity" && (
            authed ? (
              <ConformityWorkflow projects={projects} authed={authed} />
            ) : (
              <AuthPrompt
                title="Conformity workflow requires an account"
                description="Run Annex VI assessments with checklist tracking, submit/review flows, and audit trails."
                onDemoLogin={handleDemoLogin}
                demoLoading={demoLoading}
              />
            )
          )}
          </div>
        </main>
      </div>

      {/* Drill-down Audit Details Drawer / Modal */}
      {selectedProject && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in" id="project-details-modal">
          <div className="bg-[#0A0A0C] border border-white/10 rounded-none w-full sm:max-w-3xl overflow-hidden shadow-2xl flex flex-col justify-between max-h-[92vh] sm:max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-8 bg-white/5 border-b border-white/10 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-sans font-black text-lg text-white uppercase tracking-wide">{selectedProject.projectName}</h3>
                  {renderRiskBadge(selectedProject.riskLevel)}
                </div>
                <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase mt-1">Onboarded on {new Date(selectedProject.createdAt).toLocaleDateString()}</p>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                className="bg-white/5 hover:bg-indigo-600 border border-white/10 text-white p-2.5 rounded-none transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-8 overflow-y-auto space-y-8">
              
              {/* Objective & Sector */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/5 p-6 rounded-none border border-white/10">
                  <span className="text-[10px] uppercase text-white/40 font-mono tracking-[0.2em] font-black block">Sector Domain</span>
                  <span className="text-xs text-white mt-2 block font-bold uppercase tracking-wide">{selectedProject.sector}</span>
                </div>
                <div className="bg-white/5 p-6 rounded-none border border-white/10">
                  <span className="text-[10px] uppercase text-white/40 font-mono tracking-[0.2em] font-black block">Decision Autonomy</span>
                  <span className="text-xs text-white mt-2 block font-bold uppercase tracking-wide">{selectedProject.decisionMakingDegree}</span>
                </div>
              </div>

              {/* Legal Rationale */}
              <div className="space-y-2">
                <span className="text-[11px] font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-400" /> Statutory Evaluation Rationale
                </span>
                <p className="text-xs text-white/80 leading-relaxed font-sans pl-6 border-l-2 border-indigo-500">
                  {selectedProject.rationale}
                </p>
              </div>

              {/* Matched Annex III */}
              {selectedProject.annexIIIcategory && (
                <div className="bg-amber-500/5 p-6 rounded-none border border-amber-500/20 text-xs text-amber-400 leading-relaxed">
                  <span className="font-black uppercase tracking-widest block mb-2 text-[10px]">ANNEX III HARMONIZED TARGET:</span>
                  {selectedProject.annexIIIcategory}
                </div>
              )}

              {/* Core Requirements */}
              {selectedProject.applicableRequirements && selectedProject.applicableRequirements.length > 0 && (
                <div className="space-y-4">
                  <span className="text-[11px] font-black uppercase tracking-wider text-white block">Enforced Statutory Requirements</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedProject.applicableRequirements.map((req, idx) => (
                      <div key={idx} className="bg-white/5 p-4 rounded-none border border-white/10 flex items-start space-x-3.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 shrink-0" />
                        <span className="text-xs text-white/70 leading-relaxed">{req}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Engineering Mitigations */}
              {selectedProject.suggestedMitigations && selectedProject.suggestedMitigations.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-white block">Mandated Engineering Controls</span>
                  <div className="space-y-2.5">
                    {selectedProject.suggestedMitigations.map((mit, idx) => (
                      <div key={idx} className="flex items-start space-x-3 text-xs text-white/70 font-sans">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                        <span>{mit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Compliance Scan Reports (Static Analyser records) */}
              <div className="space-y-4 border-t border-white/10 pt-6">
                <span className="text-[11px] font-black uppercase tracking-wider text-white block">Continuous Compliance Logs</span>
                <div className="bg-white/5 p-6 rounded-none border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase text-white/40 font-mono tracking-[0.2em] font-black block">Pipeline Scan Integrity</span>
                    <span className="text-xl font-mono font-black text-indigo-400 italic mt-1.5 block">
                      {selectedProject.scanScore !== undefined ? `${selectedProject.scanScore}/100` : "No scan recorded"}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab("scanner");
                      setSelectedProject(null);
                    }}
                    className="bg-white/5 hover:bg-white hover:text-black border border-white/10 px-5 py-2.5 rounded-none text-xs font-black uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <Binary className="w-4 h-4 text-indigo-400" /> Trigger Re-Scan
                  </button>
                </div>

                {/* Listing static scan issues */}
                {selectedProject.scanIssues && selectedProject.scanIssues.length > 0 && (
                  <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                    {selectedProject.scanIssues.map((issue, idx) => (
                      <div key={idx} className="p-4 bg-white/5 border border-white/10 rounded-none flex items-start gap-4">
                        <span className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
                          issue.severity === "critical" ? "bg-red-500 animate-pulse" : "bg-amber-400"
                        }`} />
                        <div className="space-y-1">
                          <span className="text-xs font-black text-white uppercase tracking-wider block">{issue.category}: {issue.message}</span>
                          <span className="text-[10px] text-white/40 font-mono block">File: {issue.file} {issue.line !== null ? `(Line ${issue.line})` : ""}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="p-6 bg-white/5 border-t border-white/10 flex items-center justify-between flex-wrap gap-4">
              <button
                onClick={() => {
                  handleDeleteProject(selectedProject.id);
                }}
                className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-5 py-2.5 rounded-none text-xs font-black uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
                id="btn-delete-project"
              >
                <Trash2 className="w-4 h-4" /> Delete Assessment
              </button>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => {
                    setActiveTab("documents");
                    setSelectedProject(null);
                  }}
                  className="bg-white hover:bg-indigo-600 text-black hover:text-white px-6 py-2.5 text-xs font-black uppercase tracking-tighter transition-colors duration-200 cursor-pointer border border-white/10 flex items-center gap-2"
                >
                  <FileCheck2 className="w-4 h-4" /> Generate Annex IV Dossier
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
