export interface Project {
  id: string;
  projectName: string;
  useCase: string;
  systemDescription: string;
  sector: string;
  inputsAndOutputs: string;
  hasHumanOversight: boolean;
  decisionMakingDegree: string;
  riskLevel?: "Unacceptable" | "High-Risk" | "Limited Risk" | "Minimal Risk";
  rationale?: string;
  annexIIIcategory?: string | null;
  applicableRequirements?: string[];
  suggestedMitigations?: string[];
  derogationsAvailable?: string[];
  riskScore?: number;
  createdAt: string;
  scannedFiles?: Array<{ name: string; content: string }>;
  scanScore?: number;
  scanIssues?: ScanIssue[];
}

export interface ScanIssue {
  severity: "critical" | "warning" | "info";
  file: string;
  line: number | null;
  category: string;
  message: string;
  suggestion: string;
}

export interface GeneratedDoc {
  id: string;
  projectId: string;
  docType: "annex-iv" | "model-card" | "risk-assessment" | "human-oversight";
  title: string;
  markdown: string;
  createdAt: string;
}
