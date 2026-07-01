"use client";

import { useEffect, useState } from "react";
import { CheckCircle, ClipboardCheck, Send } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { Project } from "@/lib/types";

interface ChecklistStep {
  id: string;
  article: string;
  title: string;
  completed: boolean;
  notes: string;
}

interface Assessment {
  id: string;
  projectId: string;
  status: string;
  checklist: ChecklistStep[];
  reviewerNotes?: string;
}

interface ConformityWorkflowProps {
  projects: Project[];
  authed: boolean;
}

export default function ConformityWorkflow({ projects, authed }: ConformityWorkflowProps) {
  const user = getStoredUser();
  const [selectedProject, setSelectedProject] = useState("");
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const canReview = user?.role === "admin" || user?.role === "compliance_officer";

  useEffect(() => {
    if (authed && selectedProject) void loadAssessment(selectedProject);
  }, [authed, selectedProject]);

  const loadAssessment = async (projectId: string) => {
    const res = await apiFetch(`/conformity/projects/${projectId}`);
    if (res.ok) {
      const data = await res.json();
      setAssessment(data);
    }
  };

  const startAssessment = async () => {
    if (!selectedProject) return;
    const res = await apiFetch(`/conformity/projects/${selectedProject}`, { method: "POST" });
    if (res.ok) {
      setAssessment(await res.json());
      setMessage("Conformity assessment started");
    }
  };

  const toggleStep = async (stepId: string, completed: boolean) => {
    if (!assessment) return;
    const res = await apiFetch(`/conformity/${assessment.id}/steps/${stepId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed, notes: "" }),
    });
    if (res.ok) setAssessment(await res.json());
  };

  const submit = async () => {
    if (!assessment) return;
    const res = await apiFetch(`/conformity/${assessment.id}/submit`, { method: "POST" });
    if (res.ok) {
      setAssessment(await res.json());
      setMessage("Submitted for compliance officer review");
    } else {
      const err = await res.json().catch(() => ({}));
      setMessage(err.detail ?? "Submit failed");
    }
  };

  const review = async (approved: boolean) => {
    if (!assessment) return;
    const res = await apiFetch(`/conformity/${assessment.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved, notes: approved ? "Approved" : "Needs revision" }),
    });
    if (res.ok) {
      setAssessment(await res.json());
      setMessage(approved ? "Assessment approved" : "Assessment rejected");
    }
  };

  if (!authed) {
    return null;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-black uppercase tracking-wide text-white flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-indigo-400" /> Conformity Assessment
        </h2>
        <p className="text-white/50 text-xs mt-2 max-w-2xl">
          Article-by-article checklist for high-risk AI systems. Complete all items, submit for
          review, and obtain compliance officer approval.
        </p>
      </div>

      {message && <p className="text-indigo-300 text-sm">{message}</p>}

      <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
        <select
          className="w-full bg-white/5 border border-white/10 px-4 py-2 text-sm text-white"
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
        >
          <option value="">Select project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.projectName} {p.riskLevel ? `(${p.riskLevel})` : ""}
            </option>
          ))}
        </select>
        <button
          onClick={startAssessment}
          disabled={!selectedProject}
          className="bg-indigo-600 px-4 py-2 text-xs font-black uppercase disabled:opacity-40"
        >
          Start / Resume Assessment
        </button>
      </section>

      {assessment && (
        <section className="border border-white/10 bg-[#0A0A0C] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-white/50">
              Status: {assessment.status}
            </span>
            {assessment.status === "draft" && (
              <button
                onClick={submit}
                className="bg-white text-black px-4 py-2 text-xs font-black uppercase flex items-center gap-2"
              >
                <Send className="w-3 h-3" /> Submit for Review
              </button>
            )}
            {assessment.status === "in_review" && canReview && (
              <div className="flex gap-2">
                <button
                  onClick={() => review(true)}
                  className="bg-emerald-600 px-4 py-2 text-xs font-black uppercase"
                >
                  Approve
                </button>
                <button
                  onClick={() => review(false)}
                  className="bg-red-500/20 text-red-300 px-4 py-2 text-xs font-black uppercase"
                >
                  Reject
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {assessment.checklist.map((step) => (
              <label
                key={step.id}
                className="flex items-start gap-3 p-4 border border-white/10 bg-white/5 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={step.completed}
                  disabled={assessment.status !== "draft"}
                  onChange={(e) => toggleStep(step.id, e.target.checked)}
                  className="mt-1"
                />
                <div>
                  <span className="text-[10px] font-mono text-indigo-400">{step.article}</span>
                  <p className="text-xs text-white/80 font-medium">{step.title}</p>
                </div>
                {step.completed && <CheckCircle className="w-4 h-4 text-emerald-400 ml-auto" />}
              </label>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
