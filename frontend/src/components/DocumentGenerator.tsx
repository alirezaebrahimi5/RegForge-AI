"use client";

import React, { useState } from "react";
import { Project, GeneratedDoc } from "@/lib/types";
import { apiFetch } from "@/lib/api";
import { 
  FileText, 
  Sparkles, 
  Download, 
  Copy, 
  CheckCircle, 
  RefreshCw, 
  FileCode, 
  BookOpen, 
  Scale, 
  ListChecks, 
  Loader2,
  X
} from "lucide-react";

interface DocumentGeneratorProps {
  projects: Project[];
  generatedDocs: GeneratedDoc[];
  onSaveDoc: (doc: GeneratedDoc) => void;
  apiConnected: boolean;
}

export default function DocumentGenerator({ projects, generatedDocs, onSaveDoc, apiConnected }: DocumentGeneratorProps) {
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || "");
  const [docType, setDocType] = useState<"annex-iv" | "model-card" | "risk-assessment" | "human-oversight">("annex-iv");
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Active viewing document
  const [activeDoc, setActiveDoc] = useState<{ title: string; markdown: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [viewTab, setViewTab] = useState<"preview" | "raw">("preview");

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  const handleGenerate = async () => {
    if (!selectedProjectId) {
      setError("Please select a project first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/generate-docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: selectedProject,
          docType,
          additionalInstructions,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate compliance document.");
      }

      const data = await response.json();
      setActiveDoc({
        title: data.title || "Compliance Document",
        markdown: data.markdown || "",
      });

      // Automatically save to the global state list
      const saved: GeneratedDoc = {
        id: "doc-" + Date.now(),
        projectId: selectedProjectId,
        docType,
        title: data.title || `${docType.toUpperCase()} Legal Brief`,
        markdown: data.markdown || "",
        createdAt: new Date().toISOString()
      };
      onSaveDoc(saved);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during document compilation.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!activeDoc) return;
    navigator.clipboard.writeText(activeDoc.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!activeDoc) return;
    const blob = new Blob([activeDoc.markdown], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${selectedProject?.projectName || "regforge"}_${docType}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper function to render Markdown to simple stylized HTML tags (custom parser)
  const renderMarkdown = (md: string) => {
    const lines = md.split("\n");
    const elements: React.ReactNode[] = [];

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Headers
      if (trimmed.startsWith("### ")) {
        elements.push(<h5 key={`h3-${index}`} className="text-xs font-black uppercase tracking-wider text-white mt-5 mb-2">{trimmed.slice(4)}</h5>);
      } else if (trimmed.startsWith("## ")) {
        elements.push(<h4 key={`h2-${index}`} className="text-sm font-black uppercase tracking-wider italic text-indigo-400 mt-6 mb-3 border-b border-white/10 pb-2">{trimmed.slice(3)}</h4>);
      } else if (trimmed.startsWith("# ")) {
        elements.push(<h3 key={`h1-${index}`} className="text-base font-black uppercase tracking-tight text-white mt-8 mb-4">{trimmed.slice(2)}</h3>);
      }
      // Horizontal Rule
      else if (trimmed === "---") {
        elements.push(<hr key={`hr-${index}`} className="my-6 border-white/10" />);
      }
      // Table Row Parser
      else if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        if (trimmed.includes("---")) return;
        const cols = trimmed.split("|").map(c => c.trim()).filter(c => c !== "");
        elements.push(
          <div key={`table-${index}`} className="grid grid-cols-2 md:grid-cols-3 gap-2 bg-white/5 p-3 rounded-none border border-white/10 my-2 font-mono text-[11px] tracking-wide">
            {cols.map((col, cIdx) => (
              <span key={cIdx} className={cIdx === 0 ? "font-black text-white/80" : "text-white/60"}>{col}</span>
            ))}
          </div>
        );
      }
      // List Items
      else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        elements.push(
          <div key={`li-${index}`} className="flex items-start space-x-2.5 my-2 text-xs text-white/70 leading-relaxed font-sans">
            <span className="w-1.5 h-1.5 bg-indigo-400 mt-2 shrink-0" />
            <span>{trimmed.slice(2)}</span>
          </div>
        );
      }
      // Checklists
      else if (trimmed.startsWith("- [ ]") || trimmed.startsWith("- [x]")) {
        const checked = trimmed.includes("- [x]");
        elements.push(
          <div key={`chk-${index}`} className="flex items-start space-x-3 my-2 text-xs text-white/70 font-sans">
            <input type="checkbox" readOnly checked={checked} className="mt-1 border-white/10 bg-[#0A0A0C] text-indigo-500 focus:ring-indigo-500 h-3.5 w-3.5 shrink-0" />
            <span className={checked ? "line-through text-white/40" : ""}>{trimmed.slice(6)}</span>
          </div>
        );
      }
      // Normal Paragraphs
      else if (trimmed !== "") {
        elements.push(<p key={`p-${index}`} className="text-xs text-white/70 leading-relaxed font-sans my-3">{trimmed}</p>);
      }
    });

    return <div className="space-y-1">{elements}</div>;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full" id="document-generator-view">
      {/* Left Configuration Column (4 Cols) */}
      <div className="lg:col-span-4 bg-[#0A0A0C] border border-white/10 rounded-none p-8 flex flex-col justify-between h-fit lg:sticky lg:top-8" id="doc-config-panel">
        <div className="space-y-8">
          <div>
            <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">DOSSIER ENGINE</span>
            <h3 className="text-xl font-black text-white uppercase tracking-tight mt-1 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Document Compiler
            </h3>
            <p className="text-xs text-white/50 mt-1.5 leading-relaxed">
              Select an onboarded AI inventory and compile standard audit-ready regulatory dossiers.
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-500/15 border border-red-500/30 text-red-400 text-xs rounded-none flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="hover:text-white shrink-0 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Form Parameters */}
          <div className="space-y-6">
            {/* Project Selector */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">AI System Scope *</label>
              {projects.length === 0 ? (
                <div className="bg-[#050507] p-4 rounded-none border border-white/10 text-xs text-white/40 leading-relaxed uppercase tracking-wider font-bold">
                  No registered systems found. Go to the <span className="text-indigo-400 underline cursor-pointer">System Classifier</span> to onboard one first.
                </div>
              ) : (
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full bg-[#050507] border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.projectName} ({p.riskLevel || "Minimal"})</option>
                  ))}
                </select>
              )}
            </div>

            {/* Document Type Selector */}
            <div className="space-y-3">
              <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Dossier Target Template *</label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: "annex-iv", title: "Annex IV Technical Docs", desc: "Detailed model design & training data log", icon: BookOpen },
                  { id: "model-card", title: "EU Database Model Card", desc: "Standard metadata card for registration", icon: FileCode },
                  { id: "risk-assessment", title: "Article 9 Risk Assessment", desc: "Risk identification & mitigation matrix", icon: Scale },
                  { id: "human-oversight", title: "Article 14 Oversight Plan", desc: "Human operator training instructions", icon: ListChecks },
                ].map((doc) => {
                  const isActive = docType === doc.id;
                  const Icon = doc.icon;
                  return (
                    <button
                      key={doc.id}
                      onClick={() => setDocType(doc.id as any)}
                      className={`w-full text-left p-4 rounded-none border flex items-start space-x-4 transition-all duration-150 cursor-pointer ${
                        isActive
                          ? "bg-white text-black border-transparent"
                          : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/20"
                      }`}
                    >
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${isActive ? "text-black" : "text-indigo-400"}`} />
                      <div>
                        <div className="text-xs font-black uppercase tracking-wider">{doc.title}</div>
                        <div className={`text-[10px] mt-1 leading-normal ${isActive ? "text-black/60" : "text-white/40"}`}>{doc.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Additional Prompts */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Focus Directives (Optional)</label>
              <textarea
                placeholder="Instruct the model to highlight specific aspects, e.g., 'focus on biometric bias testing mechanisms'..."
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                rows={3}
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none font-sans"
              />
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <div className="pt-8 border-t border-white/10 mt-8">
          <button
            onClick={handleGenerate}
            disabled={loading || projects.length === 0}
            className="w-full bg-white hover:bg-indigo-600 text-black hover:text-white font-black uppercase tracking-tighter text-xs py-3 rounded-none transition-colors flex items-center justify-center gap-2 cursor-pointer border border-white/10 shrink-0"
            id="btn-trigger-generation"
          >
            {loading ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" /> Compiling Regulatory Brief...
              </>
            ) : (
              <>
                <Sparkles className="w-4.5 h-4.5" /> Synthesize Compliance Doc
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Result Column (8 Cols) */}
      <div className="lg:col-span-8 bg-[#0A0A0C] border border-white/10 rounded-none overflow-hidden flex flex-col justify-between" id="doc-result-panel">
        {activeDoc ? (
          <>
            {/* Header / Tabs */}
            <div className="p-6 bg-white/5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-none font-black uppercase tracking-wider">
                  {docType} SPECIFICATION
                </span>
                <h4 className="font-black text-base uppercase tracking-tight text-white mt-1">{activeDoc.title}</h4>
              </div>

              {/* Toggle tabs (Preview vs Markdown Code) */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="bg-[#050507] border border-white/10 p-1 rounded-none flex items-center">
                  <button
                    onClick={() => setViewTab("preview")}
                    className={`px-3 py-1 text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer ${
                      viewTab === "preview" ? "bg-white text-black" : "text-white/40 hover:text-white"
                    }`}
                  >
                    Auditor Preview
                  </button>
                  <button
                    onClick={() => setViewTab("raw")}
                    className={`px-3 py-1 text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer ${
                      viewTab === "raw" ? "bg-white text-black" : "text-white/40 hover:text-white"
                    }`}
                  >
                    Markdown
                  </button>
                </div>

                <button
                  onClick={handleCopy}
                  className="bg-[#050507] hover:bg-white/10 text-white border border-white/10 px-4 py-2 transition-colors cursor-pointer flex items-center gap-2 text-xs font-black uppercase tracking-wider"
                  title="Copy to clipboard"
                >
                  {copied ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-white/50" />}
                  {copied ? "Copied" : "Copy"}
                </button>

                <button
                  onClick={handleDownload}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white border border-white/10 px-4 py-2 transition-all cursor-pointer flex items-center gap-2 text-xs font-black uppercase tracking-wider"
                  title="Download .md file"
                >
                  <Download className="w-4 h-4" />
                  Export .MD
                </button>
              </div>
            </div>

            {/* Document Content */}
            <div className="flex-1 p-8 overflow-y-auto max-h-[520px] bg-black/20 border-b border-white/10 select-text">
              {viewTab === "preview" ? (
                <article className="prose prose-invert max-w-none text-white/80 font-sans">
                  {renderMarkdown(activeDoc.markdown)}
                </article>
              ) : (
                <pre className="text-xs font-mono text-white/60 whitespace-pre-wrap leading-relaxed select-all bg-[#050507] p-6 rounded-none border border-white/10 max-h-[440px] overflow-y-auto">
                  {activeDoc.markdown}
                </pre>
              )}
            </div>

            {/* Bottom Disclaimer */}
            <div className="p-4 bg-white/5 text-center text-[10px] text-white/40 uppercase tracking-wide font-medium leading-relaxed">
              Drafts match EU harmonized assessment frameworks. Review with legal counsel before formal submission.
            </div>
          </>
        ) : (
          <div className="p-20 text-center text-white/40 flex flex-col items-center justify-center h-full">
            <div className="bg-[#050507] p-6 rounded-none border border-white/10 text-white/60 mb-6 animate-pulse">
              <FileText className="w-8 h-8 text-indigo-400" />
            </div>
            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-white">Awaiting Generation Input</h4>
            <p className="text-xs text-white/40 mt-2 max-w-sm mx-auto leading-relaxed">
              Select an onboarded AI system and trigger the synthesis to generate fully customized, compliant, and detailed EU AI Act documentation packages.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
