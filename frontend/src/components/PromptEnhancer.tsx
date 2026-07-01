"use client";

import React, { useState } from "react";
import { apiFetch } from "@/lib/api";
import { 
  Zap, 
  Copy, 
  CheckCircle, 
  RefreshCw, 
  ShieldCheck, 
  Sliders, 
  Loader2, 
  ArrowRight,
  Sparkles,
  BookOpen,
  X
} from "lucide-react";

interface PromptEnhancerProps {
  apiConnected: boolean;
}

const DEMO_PROMPTS = [
  {
    name: "Hiring Application Review",
    objective: "Screen resume files and recommend final candidate interview shortlists.",
    raw: "Analyze this candidate's resume and tell me if we should interview them. Prioritize candidates from prestigious schools, long tenures, and exclude anyone with gaps."
  },
  {
    name: "Customer Credit Evaluator",
    objective: "Assess if micro-loan applicants represent high risk.",
    raw: "Review this client's profile and predict if they will pay back their micro-loan. Use whatever signals are in the data to make a quick decision."
  }
];

export default function PromptEnhancer({ apiConnected }: PromptEnhancerProps) {
  const [rawPrompt, setRawPrompt] = useState(DEMO_PROMPTS[0].raw);
  const [systemObjective, setSystemObjective] = useState(DEMO_PROMPTS[0].objective);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Results
  const [enhancedPrompt, setEnhancedPrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [hasEnhanced, setHasEnhanced] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleApplyDemo = (demo: typeof DEMO_PROMPTS[0]) => {
    setRawPrompt(demo.raw);
    setSystemObjective(demo.objective);
  };

  const handleEnhance = async () => {
    if (!rawPrompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawPrompt, systemObjective }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to compile enhanced prompt guardrails.");
      }

      const data = await response.json();
      setEnhancedPrompt(data.enhancedPrompt || "");
      setExplanation(data.explanation || "");
      setHasEnhanced(true);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during prompt enhancement.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!enhancedPrompt) return;
    navigator.clipboard.writeText(enhancedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8" id="prompt-enhancer-view">
      {/* Banner / Intro */}
      <div>
        <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-black">ALIGNMENT WORKSPACE</span>
        <h2 className="text-2xl font-black text-white tracking-tight uppercase mt-1">Prompt Guardrail Alignment Suite</h2>
        <p className="text-xs text-white/50 font-sans mt-2 max-w-4xl leading-relaxed">
          Inject legal safety triggers directly into your LLM prompt matrices to block demographic biases, prevent hallucinations, and establish transparency checkpoints.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="enhancer-grid">
        {/* Left Column: Input Prompt Editor (5 Cols) */}
        <div className="lg:col-span-5 bg-[#0A0A0C] border border-white/10 rounded-none p-8 flex flex-col justify-between" id="enhancer-input-panel">
          <div className="space-y-6">
            <div>
              <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">RAW PARAMETERS</span>
              <h3 className="text-base font-black uppercase text-white tracking-tight mt-1 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                Raw Instruction Settings
              </h3>
              <p className="text-xs text-white/40 font-medium mt-1 leading-normal">Specify system objectives and enter standard LLM prompt instructions.</p>
            </div>

            {error && (
              <div className="p-4 bg-red-500/15 border border-red-500/30 text-red-400 text-xs rounded-none flex items-center justify-between">
                <span>{error}</span>
                <button onClick={() => setError(null)} className="hover:text-white shrink-0 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quick Fill Demos */}
            <div className="space-y-3">
              <span className="text-[10px] uppercase text-white/40 font-mono font-black tracking-widest">LOAD TEMPLATE CHIPS:</span>
              <div className="flex flex-wrap gap-2">
                {DEMO_PROMPTS.map((demo, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleApplyDemo(demo)}
                    className="bg-[#050507] hover:bg-white text-white/60 hover:text-black border border-white/10 hover:border-transparent text-[10px] font-black uppercase tracking-wider px-3 py-1.5 transition-colors cursor-pointer"
                  >
                    {demo.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Ingestion Inputs */}
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">System Compliance Objective *</label>
                <input
                  type="text"
                  placeholder="e.g. Filter candidates fairly for recruiting"
                  value={systemObjective}
                  onChange={(e) => setSystemObjective(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white focus:outline-none placeholder-white/20"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Raw Instruction Prompt *</label>
                <textarea
                  placeholder="Paste your active model prompt here..."
                  value={rawPrompt}
                  onChange={(e) => setRawPrompt(e.target.value)}
                  rows={8}
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none resize-none font-mono leading-relaxed"
                />
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 mt-8">
            <button
              onClick={handleEnhance}
              disabled={loading || !rawPrompt.trim()}
              className="w-full bg-white hover:bg-indigo-600 text-black hover:text-white font-black uppercase tracking-tighter text-xs py-3 rounded-none transition-colors border border-white/10 flex items-center justify-center gap-2 cursor-pointer shrink-0"
              id="btn-trigger-enhance"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4.5 h-4.5 animate-spin" /> Compiling Guardrails...
                </>
              ) : (
                <>
                  <Zap className="w-4.5 h-4.5" /> Enforce Safe Guardrails
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Resulting Prompt Panel (7 Cols) */}
        <div className="lg:col-span-7 bg-[#0A0A0C] border border-white/10 rounded-none overflow-hidden flex flex-col justify-between h-full" id="enhancer-output-panel">
          {hasEnhanced && enhancedPrompt ? (
            <div className="flex flex-col h-full min-h-[460px]">
              {/* Header */}
              <div className="p-6 bg-white/5 border-b border-white/10 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <h4 className="font-black text-base uppercase tracking-tight text-white">Enhanced Safe Prompt Template</h4>
                  <p className="text-[10px] font-mono text-indigo-400 font-black uppercase tracking-widest italic">
                    ART. 10 & 13 ALIGNED
                  </p>
                </div>

                <button
                  onClick={handleCopy}
                  className="bg-[#050507] hover:bg-white/10 text-white border border-white/10 px-4 py-2 transition-colors cursor-pointer flex items-center gap-2 text-xs font-black uppercase tracking-wider"
                >
                  {copied ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-white/50" />}
                  {copied ? "Copied Guardrails" : "Copy Template"}
                </button>
              </div>

              {/* Scrollable outputs splits */}
              <div className="p-8 space-y-6 overflow-y-auto max-h-[440px] flex-1">
                {/* Visual summary indicator */}
                <div className="bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 p-5 rounded-none flex items-start gap-4">
                  <ShieldCheck className="w-6 h-6 shrink-0 text-indigo-400 mt-0.5" />
                  <p className="text-xs text-white/70 leading-relaxed font-sans">
                    Instructions were successfully injected with strict demographic safety filters, hallucination mitigation clauses, and Article 14 human escalation paths.
                  </p>
                </div>

                {/* Prompt Output Box */}
                <div className="space-y-2">
                  <span className="text-[10px] uppercase text-white/40 font-mono font-black tracking-widest block">SAFE PROMPT TEMPLATE:</span>
                  <pre className="text-xs font-mono text-white/60 whitespace-pre-wrap leading-relaxed select-all bg-[#050507] p-6 rounded-none border border-white/10 max-h-[220px] overflow-y-auto">
                    {enhancedPrompt}
                  </pre>
                </div>

                {/* Explanatory notes */}
                <div className="space-y-3 border-t border-white/10 pt-6">
                  <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-400" /> Compliance Guardrail Rationale
                  </span>
                  <div className="text-xs text-white/60 leading-relaxed font-sans whitespace-pre-line pl-5 border-l border-white/10">
                    {explanation}
                  </div>
                </div>
              </div>

              {/* Bottom Footer */}
              <div className="p-4 bg-white/5 border-t border-white/10 text-center text-[10px] text-white/40 uppercase tracking-wide font-medium leading-relaxed">
                Align prompts with system-level logging to verify instruction adherence over production runs.
              </div>
            </div>
          ) : (
            <div className="p-20 text-center text-white/40 flex flex-col items-center justify-center h-full min-h-[460px]">
              <div className="bg-[#050507] p-6 rounded-none border border-white/10 text-white/60 mb-6 animate-pulse">
                <Sparkles className="w-8 h-8 text-indigo-400" />
              </div>
              <h4 className="text-xs font-black uppercase tracking-[0.2em] text-white">Awaiting Enhancement Payload</h4>
              <p className="text-xs text-white/40 mt-2 max-w-sm mx-auto leading-relaxed">
                Paste raw prompting guidelines or select a template to inspect safety overrides and compliance optimizations.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
