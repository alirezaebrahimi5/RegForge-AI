"use client";

import React, { useState } from "react";
import { Project } from "@/lib/types";
import { apiFetch } from "@/lib/api";
import { 
  ArrowRight, 
  ChevronLeft, 
  Upload, 
  X, 
  Brain, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Cpu, 
  Scale, 
  ListTodo, 
  BookOpen, 
  FileText,
  Lock,
  Loader2
} from "lucide-react";
import { REF_SECTORS } from "@/lib/data";

interface ClassificationWizardProps {
  onAddProject: (proj: Project) => void;
  apiConnected: boolean;
}

const TEMPLATES = [
  {
    name: "Job Recruitment Matching Engine",
    useCase: "Candidate screening & filtering for corporate hiring.",
    sector: "Employment, HR & Recruitment Tech",
    description: "An AI system built on customized transformer embeddings that scans and matches resumes against a dictionary of technical skills. The system calculates a matching rank and automatically highlights a shortlist recommendation to recruiters.",
    inputsOutputs: "Inputs: PDF resumes, job description prompts. Outputs: Score from 0 to 100, rank hierarchy, automated rejection tag.",
    hasHumanOversight: true,
    decisionMakingDegree: "Semi-Autonomous (Assists recruiter shortlist)",
  },
  {
    name: "Retail Micro-Credit Evaluation Agent",
    useCase: "Assessing micro-loan eligibility for low-income clients.",
    sector: "Credit Scoring, Banking & Finance",
    description: "Predictive neural network assessing repayment probabilities using alternative digital footprints and transaction histories, granting or denying instant credits under 3 seconds.",
    inputsOutputs: "Inputs: Bank statement logs, age, postal code, transaction counts. Outputs: Repayment score, automatic transaction approval/denial.",
    hasHumanOversight: false,
    decisionMakingDegree: "Fully Autonomous (Instant contract underwriting)",
  },
  {
    name: "Public Hospital Diagnostics Assistant",
    useCase: "X-Ray tumor classification assistant.",
    sector: "Healthcare, Diagnostics & Medical Devices",
    description: "Computer vision convolutional neural network trained on open lung databases, marking anomaly coordinates and outputting diagnostic confidence flags.",
    inputsOutputs: "Inputs: Standard DICOM chest X-Rays. Outputs: Anomaly bounding boxes, diagnostic labels, anomaly confidence %.",
    hasHumanOversight: true,
    decisionMakingDegree: "Support System (Strict radiologist check mandatory)",
  },
  {
    name: "E-Commerce Customer Support Chatbot",
    useCase: "Resolving simple delivery and refund inquiries.",
    sector: "General Purpose GenAI / Chatbots",
    description: "Generic LLM prompt wrapper handling customer order questions. Strictly limited to text-based interaction with zero database write capabilities.",
    inputsOutputs: "Inputs: Customer message text. Outputs: Customer assistance responses.",
    hasHumanOversight: false,
    decisionMakingDegree: "Support System (Escalates to human on anger indicators)",
  }
];

export default function ClassificationWizard({ onAddProject, apiConnected }: ClassificationWizardProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields State
  const [projectName, setProjectName] = useState("");
  const [useCase, setUseCase] = useState("");
  const [sector, setSector] = useState(REF_SECTORS[0]);
  const [systemDescription, setSystemDescription] = useState("");
  const [inputsAndOutputs, setInputsAndOutputs] = useState("");
  const [hasHumanOversight, setHasHumanOversight] = useState(true);
  const [decisionMakingDegree, setDecisionMakingDegree] = useState("Semi-Autonomous");
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; content: string }>>([]);

  // Results State
  const [result, setResult] = useState<Partial<Project> | null>(null);

  // Template Quick-Fill
  const handleApplyTemplate = (tpl: typeof TEMPLATES[0]) => {
    setProjectName(tpl.name);
    setUseCase(tpl.useCase);
    setSector(tpl.sector);
    setSystemDescription(tpl.description);
    setInputsAndOutputs(tpl.inputsOutputs);
    setHasHumanOversight(tpl.hasHumanOversight);
    setDecisionMakingDegree(tpl.decisionMakingDegree);
  };

  // Handle Drag & Drop Uploads
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const fileList = Array.from(e.target.files) as File[];

    fileList.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setUploadedFiles((prev) => [...prev, { name: file.name, content: text }]);
      };
      reader.readAsText(file);
    });
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Clear Form State
  const handleReset = () => {
    setProjectName("");
    setUseCase("");
    setSector(REF_SECTORS[0]);
    setSystemDescription("");
    setInputsAndOutputs("");
    setHasHumanOversight(true);
    setDecisionMakingDegree("Semi-Autonomous");
    setUploadedFiles([]);
    setResult(null);
    setStep(1);
    setError(null);
  };

  // Submit assessment to backend
  const handleClassify = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName,
          useCase,
          systemDescription,
          sector,
          inputsAndOutputs,
          hasHumanOversight,
          decisionMakingDegree,
          codeFiles: uploadedFiles,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to process classification request.");
      }

      const data = await response.json();
      setResult(data);
      setStep(4);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during regulatory classification.");
    } finally {
      setLoading(false);
    }
  };

  // Save onboarded project to main inventory
  const handleSaveProject = () => {
    if (!result) return;
    const newProject: Project = {
      id: "proj-" + Date.now(),
      projectName,
      useCase,
      systemDescription,
      sector,
      inputsAndOutputs,
      hasHumanOversight,
      decisionMakingDegree,
      riskLevel: result.riskLevel || "Minimal Risk",
      rationale: result.rationale || "Evaluated by RegForge compliance agent.",
      annexIIIcategory: result.annexIIIcategory,
      applicableRequirements: result.applicableRequirements || [],
      suggestedMitigations: result.suggestedMitigations || [],
      derogationsAvailable: result.derogationsAvailable || [],
      riskScore: result.riskScore || 20,
      createdAt: new Date().toISOString(),
      scannedFiles: uploadedFiles,
      scanScore: 100 - (result.riskScore || 20) + 10,
      scanIssues: [],
    };
    onAddProject(newProject);
    handleReset();
  };

  const renderResultBadge = (level?: string) => {
    switch (level) {
      case "Unacceptable":
        return (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-6 rounded-none flex items-start gap-4">
            <ShieldAlert className="w-8 h-8 shrink-0 text-red-500 mt-0.5" />
            <div>
              <div className="font-black text-sm uppercase tracking-wider italic">PROHIBITED (Article 5 Ban)</div>
              <p className="text-xs text-white/70 leading-relaxed mt-1.5 font-sans">
                This system possesses unacceptable risk and is banned in the EU. It should not be engineered or deployed under standard frameworks.
              </p>
            </div>
          </div>
        );
      case "High-Risk":
        return (
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 p-6 rounded-none flex items-start gap-4">
            <AlertTriangle className="w-8 h-8 shrink-0 text-amber-500 animate-pulse mt-0.5" />
            <div>
              <div className="font-black text-sm uppercase tracking-wider italic">HIGH-RISK AI (Annex III Category)</div>
              <p className="text-xs text-white/70 leading-relaxed mt-1.5 font-sans">
                This system is high-risk under Annex III. It must follow strict logging, human oversight, data governance, and technical documentation mandates.
              </p>
            </div>
          </div>
        );
      case "Limited Risk":
        return (
          <div className="bg-[#1F213A]/50 border border-indigo-500/30 text-indigo-400 p-6 rounded-none flex items-start gap-4">
            <Cpu className="w-8 h-8 shrink-0 text-indigo-400 mt-0.5" />
            <div>
              <div className="font-black text-sm uppercase tracking-wider italic">LIMITED RISK AI (Article 52 Obligations)</div>
              <p className="text-xs text-white/70 leading-relaxed mt-1.5 font-sans">
                Requires standard transparency, such as notifying users they are interacting with an AI system and providing clear exit hooks.
              </p>
            </div>
          </div>
        );
      default:
        return (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-6 rounded-none flex items-start gap-4">
            <CheckCircle className="w-8 h-8 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              <div className="font-black text-sm uppercase tracking-wider italic">MINIMAL RISK AI</div>
              <p className="text-xs text-white/70 leading-relaxed mt-1.5 font-sans">
                No strict legal obligations are placed by the Act. Code of conduct compliance is encouraged.
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="bg-[#0A0A0C] border border-white/10 rounded-none overflow-hidden shadow-2xl flex flex-col md:flex-row h-full min-h-[640px]" id="classification-wizard-card">
      {/* Left Sidebar: Progress Tracking & Templates */}
      <div className="md:w-80 bg-white/5 border-r border-white/10 p-8 flex flex-col justify-between" id="wizard-left-nav">
        <div>
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white flex items-center gap-2">
            <Brain className="w-4 h-4 text-indigo-400" />
            ONBOARDING ENGINE
          </h3>
          <p className="text-[11px] text-white/40 font-medium mt-1.5 leading-relaxed">
            Determine regulatory scope, legal triggers, and compliance targets in minutes.
          </p>

          {/* Stepper tracker */}
          <div className="mt-10 space-y-6" id="wizard-steps-list">
            {[
              { num: 1, title: "Identity & Core Sector", desc: "Basic parameters & classification" },
              { num: 2, title: "System Anatomy", desc: "Description, data inputs & outputs" },
              { num: 3, title: "Operational Oversight", desc: "Autonomy levels & code" },
              { num: 4, title: "Regulatory Result", desc: "Direct EU AI Act classification" },
            ].map((s) => (
              <div key={s.num} className="flex items-start space-x-4">
                <span className={`w-7 h-7 flex items-center justify-center text-xs font-mono font-black shrink-0 border ${
                  step === s.num
                    ? "bg-white text-black border-white"
                    : step > s.num
                    ? "bg-white/10 text-indigo-400 border-indigo-500/20"
                    : "bg-transparent text-white/30 border-white/10"
                }`}>
                  {s.num}
                </span>
                <div className="overflow-hidden">
                  <div className={`text-xs font-black uppercase tracking-wider leading-tight ${step === s.num ? "text-white" : "text-white/40"}`}>{s.title}</div>
                  <p className="text-[10px] text-white/30 mt-1 truncate">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Templates Quick Ingestion */}
        {step < 4 && (
          <div className="mt-12 pt-8 border-t border-white/10" id="wizard-templates-section">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black block mb-4">
              EVALUATION TEMPLATES
            </span>
            <div className="space-y-2">
              {TEMPLATES.map((tpl, idx) => (
                <button
                  key={idx}
                  onClick={() => handleApplyTemplate(tpl)}
                  className="w-full text-left bg-white/5 hover:bg-white hover:text-black p-3 rounded-none border border-white/10 hover:border-transparent transition-all text-xs font-bold uppercase tracking-tighter truncate block cursor-pointer"
                  title={tpl.name}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Area: Form Inputs */}
      <div className="flex-1 p-10 flex flex-col justify-between bg-black/20" id="wizard-right-form">
        <div>
          {error && (
            <div className="mb-8 p-4 bg-red-500/15 border border-red-500/30 text-red-400 text-xs rounded-none flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="hover:text-white shrink-0 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 1: Basic Identity */}
          {step === 1 && (
            <div className="space-y-8" id="wizard-step1-body">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">STEP 01 OF 03</span>
                <h4 className="text-xl font-black text-white uppercase tracking-tight mt-1">Identity & Sector Segment</h4>
                <p className="text-xs text-white/50 mt-1">Specify your AI system's core identifier and select its operational industry sector.</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">AI System Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. RecruitBot LLM Matcher"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Industry Operational Sector *</label>
                  <select
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="w-full bg-[#050507] border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                  >
                    {REF_SECTORS.map((s, idx) => (
                      <option key={idx} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Primary Target Use Case *</label>
                  <textarea
                    placeholder="Describe what the system actually executes for end-users..."
                    value={useCase}
                    onChange={(e) => setUseCase(e.target.value)}
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: System Anatomy */}
          {step === 2 && (
            <div className="space-y-8" id="wizard-step2-body">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">STEP 02 OF 03</span>
                <h4 className="text-xl font-black text-white uppercase tracking-tight mt-1">System Architecture & Data Flows</h4>
                <p className="text-xs text-white/50 mt-1">Details about underlying technology parameters and specific inputs/outputs analyzed.</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Technical System Description *</label>
                  <textarea
                    placeholder="Explain details: model types, dataset references, deep architecture characteristics..."
                    value={systemDescription}
                    onChange={(e) => setSystemDescription(e.target.value)}
                    rows={5}
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Intended Data Inputs & Outputs *</label>
                  <textarea
                    placeholder="e.g. Ingests user CV resumes in PDF, outputs suitability scoring metrics & shortlists."
                    value={inputsAndOutputs}
                    onChange={(e) => setInputsAndOutputs(e.target.value)}
                    rows={3}
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Human Oversight & Uploads */}
          {step === 3 && (
            <div className="space-y-8" id="wizard-step3-body">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">STEP 03 OF 03</span>
                <h4 className="text-xl font-black text-white uppercase tracking-tight mt-1">Human Oversight & Code Integrity</h4>
                <p className="text-xs text-white/50 mt-1">Define human check-points, autonomy margins, and upload prompt/code configuration files.</p>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Level of Autonomy *</label>
                    <select
                      value={decisionMakingDegree}
                      onChange={(e) => setDecisionMakingDegree(e.target.value)}
                      className="w-full bg-[#050507] border border-white/10 focus:border-indigo-500 rounded-none px-4 py-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors font-sans"
                    >
                      <option value="Fully Autonomous">Fully Autonomous (Deploys output directly)</option>
                      <option value="Semi-Autonomous">Semi-Autonomous (Requires single manual sign-off)</option>
                      <option value="Support System">Support System (Consultancy output only)</option>
                    </select>
                  </div>

                  <div className="bg-white/5 p-6 rounded-none border border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-black uppercase text-white tracking-wide">Active Human Oversight?</span>
                      <span className="text-[10px] text-white/30 block mt-1 font-mono uppercase tracking-wider">Article 14 thresholds</span>
                    </div>
                    <button
                      onClick={() => setHasHumanOversight(!hasHumanOversight)}
                      className={`relative w-12 h-6 rounded-full transition-colors flex items-center px-1 shrink-0 ${
                        hasHumanOversight ? "bg-indigo-600" : "bg-white/10"
                      }`}
                    >
                      <span className={`w-4 h-4 bg-white rounded-full transition-transform ${hasHumanOversight ? "translate-x-6" : "translate-x-0"}`} />
                    </button>
                  </div>
                </div>

                {/* Upload Prompts / Code Parameters */}
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-white/50 tracking-widest block">Upload System Prompts or Code Specs (Optional)</label>
                  <div className="border border-dashed border-white/15 hover:border-white/30 bg-white/5 p-8 rounded-none flex flex-col items-center justify-center transition-all relative">
                    <input
                      type="file"
                      multiple
                      accept=".txt,.json,.py,.js,.ts,.html,.yaml,.md"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <Upload className="w-8 h-8 text-white/30 mb-2" />
                    <span className="text-xs text-white/60 font-black uppercase tracking-wider">Drag system files to attach</span>
                    <span className="text-[9px] text-white/40 font-mono mt-1">SUPPORTS TXT, PY, JS, TS, JSON (MAX 5MB)</span>
                  </div>

                  {/* Uploaded File List */}
                  {uploadedFiles.length > 0 && (
                    <div className="mt-3 bg-white/5 p-4 rounded-none border border-white/10 max-h-36 overflow-y-auto divide-y divide-white/10">
                      {uploadedFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-2">
                          <span className="text-white/80 truncate font-mono text-[10px] tracking-wide">{file.name}</span>
                          <button
                            onClick={() => removeFile(idx)}
                            className="text-white/40 hover:text-red-400 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Classification Result */}
          {step === 4 && result && (
            <div className="space-y-8 max-h-[500px] overflow-y-auto pr-3" id="wizard-step4-body">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">ANALYSIS COMPLETE</span>
                <h4 className="text-xl font-black text-white uppercase tracking-tight mt-1">EU AI Act Classification & Rationale</h4>
                <p className="text-xs text-white/50 mt-1">Official evaluation synthesized by our regulatory analysis model.</p>
              </div>

              <div className="space-y-6">
                {/* Main Classification Card */}
                {renderResultBadge(result.riskLevel)}

                {/* Rationale & Annex Check */}
                <div className="bg-white/5 p-6 rounded-none border border-white/10 space-y-5">
                  <div>
                    <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-indigo-400" /> Legal Evaluation & Rationale
                    </span>
                    <p className="text-xs text-white/80 leading-relaxed mt-3 font-sans border-l-2 border-indigo-500 pl-4">{result.rationale}</p>
                  </div>

                  {result.annexIIIcategory && (
                    <div className="pt-4 border-t border-white/10">
                      <span className="text-[10px] font-mono font-black text-white/40 uppercase tracking-widest">Matched Annex III Category:</span>
                      <p className="text-xs text-amber-400 mt-1 font-black font-sans uppercase tracking-wide italic">{result.annexIIIcategory}</p>
                    </div>
                  )}

                  {/* Weighted Score */}
                  <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-black text-white/40 uppercase tracking-widest">Regulatory Risk Index:</span>
                      <span className="text-[10px] text-white/30 block mt-0.5 font-sans">Weighted metric reflecting operational mandates.</span>
                    </div>
                    <span className="text-3xl font-mono font-black text-white italic bg-white/5 border border-white/10 px-4 py-1.5 rounded-none">
                      {result.riskScore}<span className="text-xs not-italic ml-0.5">/100</span>
                    </span>
                  </div>
                </div>

                {/* Statutory Requirements Checklist */}
                {result.applicableRequirements && result.applicableRequirements.length > 0 && (
                  <div className="bg-white/5 p-6 rounded-none border border-white/10 space-y-4">
                    <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <ListTodo className="w-4 h-4 text-indigo-400" /> Chapter III Compliance Directives
                    </span>
                    <div className="space-y-3 mt-3">
                      {result.applicableRequirements.map((req, idx) => (
                        <div key={idx} className="flex items-start space-x-3 text-xs text-white/80">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 shrink-0" />
                          <span className="font-sans leading-relaxed">{req}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mitigations */}
                {result.suggestedMitigations && result.suggestedMitigations.length > 0 && (
                  <div className="bg-white/5 p-6 rounded-none border border-white/10 space-y-4">
                    <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <Scale className="w-4 h-4 text-indigo-400" /> Engineering Controls & Mitigations
                    </span>
                    <div className="space-y-3 mt-3">
                      {result.suggestedMitigations.map((mit, idx) => (
                        <div key={idx} className="flex items-start space-x-3 text-xs text-white/80">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                          <span className="font-sans leading-relaxed">{mit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Buttons Row */}
        <div className="flex items-center justify-between pt-8 border-t border-white/10 mt-8" id="wizard-bottom-navigation">
          {step > 1 && step < 4 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-2 text-white/60 hover:text-white text-xs font-black uppercase tracking-wider border border-white/10 bg-white/5 px-6 py-2.5 rounded-none transition-colors cursor-pointer"
              id="wizard-btn-back"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : step === 4 ? (
            <button
              onClick={handleReset}
              className="flex items-center gap-2 text-white/60 hover:text-white text-xs font-black uppercase tracking-wider border border-white/10 bg-white/5 px-6 py-2.5 rounded-none transition-colors cursor-pointer"
              id="wizard-btn-reassess"
            >
              Re-Assess
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              onClick={() => {
                if (!projectName.trim()) {
                  setError("AI System Name is required.");
                  return;
                }
                setError(null);
                setStep(step + 1);
              }}
              className="bg-white hover:bg-indigo-600 text-black hover:text-white px-8 py-3 text-xs font-black uppercase tracking-tighter transition-colors duration-150 cursor-pointer border border-white/10 shrink-0"
              id="wizard-btn-next"
            >
              Next Step <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          ) : step === 3 ? (
            <button
              onClick={handleClassify}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs px-8 py-3 rounded-none transition-colors flex items-center gap-2 cursor-pointer border border-white/10"
              id="wizard-btn-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Evaluating EU AI Act...
                </>
              ) : (
                <>
                  Run Regulatory Assessment <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleSaveProject}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs px-8 py-3 rounded-none transition-all flex items-center gap-2 cursor-pointer border border-white/10 shadow-lg"
              id="wizard-btn-onboard"
            >
              <Lock className="w-4 h-4" /> Onboard System into Vault
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
