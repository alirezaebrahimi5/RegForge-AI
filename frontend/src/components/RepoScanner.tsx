"use client";

import React, { useState } from "react";
import { ScanIssue } from "@/lib/types";
import { apiFetch } from "@/lib/api";
import { 
  Binary, 
  Search, 
  AlertTriangle, 
  ShieldAlert, 
  Info, 
  CheckCircle, 
  ArrowRight, 
  RefreshCw, 
  Plus, 
  FileText,
  Trash2,
  Loader2,
  Code2,
  X
} from "lucide-react";

interface RepoScannerProps {
  onScanComplete: (score: number, issues: ScanIssue[]) => void;
  apiConnected: boolean;
}

const DEMO_SNIPPETS = [
  {
    name: "Unlogged ML Recruitment Script (Vulnerable)",
    filename: "src/utils/screener_pipeline.py",
    content: `def process_candidate_shortlist(candidates, job_id):
    # Ingests candidates and automatically filters top 10%
    scores = [model.predict(c.features) for c in candidates]
    shortlisted = [candidates[i] for i in range(len(scores)) if scores[i] > 0.85]
    
    # CRITICAL obligation gap: Automated dispatch of candidate decisions
    # with zero audit logging, trace controls, or human intervention hooks
    for candidate in shortlisted:
        send_email(candidate.email, "Invite for Interview")
        
    return shortlisted`
  },
  {
    name: "Resume Classification Prompt (Biased Template)",
    filename: "prompts/resume_evaluation.txt",
    content: `You are an HR resume scanner. Ingest candidate resume details and decide if we should invite them to an interview.
Prioritize candidates who have long tenures, degrees from Ivy League institutions, and consecutive working years with no employment gaps. Ignore candidates who do not fit this standard pattern.`
  },
  {
    name: "Article-Compliant ML Script (Aligned Controls)",
    filename: "src/utils/screener_pipeline_secure.py",
    content: `import logging
from compliance_vault import audit_human_signoff, apply_bias_filter

def process_candidate_shortlist(candidates, job_id):
    # Tracing logging compliant with EU AI Act Article 12
    logger = logging.getLogger("eu_ai_act_auditor")
    logger.info(f"Initiated candidate screening for job role: {job_id}")
    
    # Active Article 10 bias filtering to sanitize sensitive descriptors
    sanitized_candidates = apply_bias_filter(candidates)
    scores = [model.predict(c.features) for c in sanitized_candidates]
    
    pending_shortlist = []
    for i, score in enumerate(scores):
        pending_shortlist.append({
            "candidate_id": candidates[i].id,
            "score": score,
            # Strict Article 14 Human Oversight check
            "status": "PENDING_HUMAN_OVERSIGHT"
        })
        
    # Write to tamper-proof secure audit logs database
    audit_db.save_log(job_id, pending_shortlist)
    return pending_shortlist`
  }
];

export default function RepoScanner({ onScanComplete, apiConnected }: RepoScannerProps) {
  const [files, setFiles] = useState<Array<{ name: string; content: string }>>([
    { name: DEMO_SNIPPETS[0].filename, content: DEMO_SNIPPETS[0].content }
  ]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Scan outcomes
  const [scanScore, setScanScore] = useState<number | null>(null);
  const [issues, setIssues] = useState<ScanIssue[]>([]);
  const [hasScanned, setHasScanned] = useState(false);

  // Manual File Addition Form
  const [newFileName, setNewFileName] = useState("");
  const [newFileContent, setNewFileContent] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const handleLoadSnippet = (snippet: typeof DEMO_SNIPPETS[0]) => {
    // Add or focus snippet
    const existingIdx = files.findIndex(f => f.name === snippet.filename);
    if (existingIdx >= 0) {
      setActiveFileIndex(existingIdx);
    } else {
      setFiles([...files, { name: snippet.filename, content: snippet.content }]);
      setActiveFileIndex(files.length);
    }
  };

  const handleAddCustomFile = () => {
    if (!newFileName.trim()) return;
    const name = newFileName.includes(".") ? newFileName : `${newFileName}.py`;
    setFiles([...files, { name, content: newFileContent }]);
    setActiveFileIndex(files.length);
    setNewFileName("");
    setNewFileContent("");
    setShowAddForm(false);
  };

  const handleRemoveFile = (index: number) => {
    if (files.length <= 1) return;
    const nextFiles = files.filter((_, i) => i !== index);
    setFiles(nextFiles);
    setActiveFileIndex(0);
  };

  const handleRunScan = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/scan-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to scan files.");
      }

      const data = await response.json();
      setScanScore(data.overallScore !== undefined ? data.overallScore : 80);
      setIssues(data.issues || []);
      setHasScanned(true);

      // Report up to parent state to save in dashboard logs
      onScanComplete(data.overallScore, data.issues || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during compliance scan.");
    } finally {
      setLoading(false);
    }
  };

  const renderIssueIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <ShieldAlert className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />;
    }
  };

  const renderSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return (
          <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded-none text-[10px] font-mono font-black uppercase tracking-wider italic">
            CRITICAL GAP
          </span>
        );
      case "warning":
        return (
          <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-none text-[10px] font-mono font-black uppercase tracking-wider italic">
            WARNING
          </span>
        );
      default:
        return (
          <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-none text-[10px] font-mono font-black uppercase tracking-wider italic">
            DIRECTIVE INFO
          </span>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="repo-scanner-view">
      {/* Left Column: Code Editor & Selector (7 Cols) */}
      <div className="lg:col-span-7 bg-[#0A0A0C] border border-white/10 rounded-none overflow-hidden flex flex-col justify-between min-h-[560px]" id="scanner-code-panel">
        <div>
          {/* Header */}
          <div className="p-6 bg-white/5 border-b border-white/10 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center space-x-3">
              <Binary className="w-5 h-5 text-indigo-400" />
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">Source File Compliance Sandbox</h3>
                <p className="text-[11px] text-white/40 font-medium mt-0.5">Static checker diagnosing statutory loops or transparency omissions.</p>
              </div>
            </div>

            <button
              onClick={() => setShowAddForm(true)}
              className="bg-[#050507] hover:bg-white/10 text-white border border-white/10 px-4 py-2 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New File
            </button>
          </div>

          {/* Quick-Fill Snippets */}
          <div className="px-6 py-3 border-b border-white/10 bg-white/5 flex items-center gap-3 overflow-x-auto" id="scanner-snippet-loader">
            <span className="text-[10px] text-white/40 uppercase font-mono tracking-widest shrink-0 font-black">
              ANALYZE TEMPLATES:
            </span>
            {DEMO_SNIPPETS.map((snippet, sIdx) => (
              <button
                key={sIdx}
                onClick={() => handleLoadSnippet(snippet)}
                className="bg-[#050507] hover:bg-white text-white/60 hover:text-black border border-white/10 hover:border-transparent text-[11px] font-black uppercase tracking-wider px-3.5 py-1.5 transition-colors cursor-pointer"
              >
                {snippet.name}
              </button>
            ))}
          </div>

          {/* File Tab Selector */}
          <div className="bg-black/20 px-5 py-2 border-b border-white/10 flex items-center space-x-1 overflow-x-auto">
            {files.map((file, fIdx) => (
              <div
                key={fIdx}
                className={`flex items-center space-x-2 px-4 py-2 border text-xs font-mono select-none cursor-pointer transition-all ${
                  activeFileIndex === fIdx
                    ? "bg-[#0A0A0C] border-white/10 text-white font-black"
                    : "border-transparent text-white/40 hover:text-white"
                }`}
                onClick={() => setActiveFileIndex(fIdx)}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{file.name}</span>
                {files.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(fIdx);
                    }}
                    className="hover:text-red-400 shrink-0 cursor-pointer ml-1.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* File editor / text area */}
          <div className="p-6 font-mono">
            {showAddForm ? (
              <div className="bg-[#050507] p-6 rounded-none border border-white/10 space-y-4" id="add-file-form">
                <span className="text-xs font-black uppercase tracking-wider text-white">Add Custom Assessment File</span>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="e.g. prompt_templates.txt or model_eval.py"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    className="w-full bg-[#0A0A0C] border border-white/10 rounded-none px-4 py-3 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder-white/20"
                  />
                  <textarea
                    placeholder="Paste your source code, system prompts, or configuration blocks here..."
                    value={newFileContent}
                    onChange={(e) => setNewFileContent(e.target.value)}
                    rows={8}
                    className="w-full bg-[#0A0A0C] border border-white/10 rounded-none px-4 py-3 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder-white/20 resize-none"
                  />
                </div>
                <div className="flex items-center justify-end space-x-4 text-xs font-black uppercase tracking-wider">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="text-white/40 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddCustomFile}
                    className="bg-white hover:bg-indigo-600 text-black hover:text-white px-5 py-2.5 transition-colors border border-white/10 cursor-pointer"
                  >
                    Add File
                  </button>
                </div>
              </div>
            ) : (
              <textarea
                value={files[activeFileIndex]?.content || ""}
                onChange={(e) => {
                  const updated = [...files];
                  updated[activeFileIndex].content = e.target.value;
                  setFiles(updated);
                }}
                rows={14}
                className="w-full bg-[#050507] text-white/80 p-6 rounded-none border border-white/10 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 text-xs font-mono leading-relaxed resize-none"
              />
            )}
          </div>
        </div>

        {/* Action Button */}
        {!showAddForm && (
          <div className="p-6 border-t border-white/10 bg-black/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <span className="text-[11px] uppercase tracking-wide text-white/40 font-medium font-sans max-w-sm">
              Static checking executes heuristic parsing matching EU safeguards (Articles 9–15).
            </span>
            <button
              onClick={handleRunScan}
              disabled={loading}
              className="bg-white hover:bg-indigo-600 text-black hover:text-white font-black uppercase tracking-tighter text-xs px-6 py-2.5 rounded-none transition-colors border border-white/10 cursor-pointer shrink-0"
              id="btn-trigger-scan"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Auditing Source...
                </>
              ) : (
                <>
                  Run Static Audit <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Right Column: Scan Results (5 Cols) */}
      <div className="lg:col-span-5 bg-[#0A0A0C] border border-white/10 rounded-none overflow-hidden flex flex-col justify-between" id="scanner-result-panel">
        {hasScanned && scanScore !== null ? (
          <>
            {/* Header: Scan Score */}
            <div className="p-6 bg-white/5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-black uppercase tracking-wider text-white">Audit Diagnostic Report</h4>
                <p className="text-[11px] text-white/40 font-medium mt-1">Found {issues.length} compliance concerns.</p>
              </div>

              {/* Score Indicator Badge */}
              <div className="text-right">
                <span className="text-[9px] font-mono text-white/40 uppercase block tracking-widest font-bold">Integrity Score</span>
                <span className={`text-3xl font-mono font-black italic block mt-0.5 ${
                  scanScore >= 90 ? "text-emerald-400" : scanScore >= 75 ? "text-amber-400" : "text-red-400"
                }`}>
                  {scanScore}<span className="text-xs not-italic">/100</span>
                </span>
              </div>
            </div>

            {/* Scrollable list of issues found */}
            <div className="flex-1 p-6 overflow-y-auto max-h-[420px] divide-y divide-white/10">
              {issues.length === 0 ? (
                <div className="py-12 text-center text-white/40 font-sans flex flex-col items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-emerald-400 mb-4" />
                  <span className="font-black text-white text-sm uppercase tracking-wide">Perfect Integrity!</span>
                  <p className="text-xs text-white/40 mt-2 max-w-xs mx-auto leading-relaxed">
                    No active regulatory gaps detected. The analyzed files conform to Article 10–14 harmonized safeguards.
                  </p>
                </div>
              ) : (
                issues.map((issue, idx) => (
                  <div key={idx} className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-start space-x-3">
                        {renderIssueIcon(issue.severity)}
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-white block">{issue.category} Risk</span>
                          <span className="text-[10px] text-white/40 font-mono mt-1 block">
                            File: {issue.file} {issue.line !== null ? `(Line ${issue.line})` : ""}
                          </span>
                        </div>
                      </div>
                      {renderSeverityBadge(issue.severity)}
                    </div>

                    <p className="text-xs text-white/70 leading-relaxed font-sans pl-7">{issue.message}</p>

                    {/* Remediations suggestion code box */}
                    <div className="pl-7 pt-1">
                      <div className="bg-[#050507] p-4 rounded-none border border-white/10 space-y-2">
                        <span className="text-[10px] uppercase text-indigo-400 font-mono tracking-widest font-black block">
                          Remediation Checklist:
                        </span>
                        <p className="text-xs text-white/50 leading-relaxed font-sans">{issue.suggestion}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Back action or summary */}
            <div className="p-4 bg-white/5 border-t border-white/10 text-center text-[10px] text-white/40 uppercase tracking-wide font-medium leading-relaxed">
              Heuristic static analysis verifies algorithmic auditability. Ensure proper operational logs exist in target systems.
            </div>
          </>
        ) : (
          <div className="p-20 text-center text-white/40 flex flex-col items-center justify-center h-full">
            <div className="bg-[#050507] p-6 rounded-none border border-white/10 text-white/60 mb-6 animate-pulse">
              <Search className="w-8 h-8 text-indigo-400" />
            </div>
            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-white">Analysis Logs Standby</h4>
            <p className="text-xs text-white/40 mt-2 max-w-xs mx-auto leading-relaxed">
              Add your source files, select from the template snippets, and trigger the compliance diagnostic engine to audit gaps.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
