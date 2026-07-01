import { Project, GeneratedDoc } from "./types";

export function projectFromApi(data: Record<string, unknown>): Project {
  return {
    id: String(data.id),
    projectName: String(data.projectName),
    useCase: String(data.useCase ?? ""),
    systemDescription: String(data.systemDescription ?? ""),
    sector: String(data.sector ?? ""),
    inputsAndOutputs: String(data.inputsAndOutputs ?? ""),
    hasHumanOversight: Boolean(data.hasHumanOversight),
    decisionMakingDegree: String(data.decisionMakingDegree ?? ""),
    riskLevel: data.riskLevel as Project["riskLevel"],
    rationale: data.rationale as string | undefined,
    annexIIIcategory: data.annexIIIcategory as string | null | undefined,
    applicableRequirements: data.applicableRequirements as string[] | undefined,
    suggestedMitigations: data.suggestedMitigations as string[] | undefined,
    derogationsAvailable: data.derogationsAvailable as string[] | undefined,
    riskScore: data.riskScore as number | undefined,
    scanScore: data.scanScore as number | undefined,
    scanIssues: data.scanIssues as Project["scanIssues"],
    createdAt: String(data.createdAt),
  };
}

export function projectToApi(project: Project): Record<string, unknown> {
  return {
    clientId: project.id,
    projectName: project.projectName,
    useCase: project.useCase,
    systemDescription: project.systemDescription,
    sector: project.sector,
    inputsAndOutputs: project.inputsAndOutputs,
    hasHumanOversight: project.hasHumanOversight,
    decisionMakingDegree: project.decisionMakingDegree,
    riskLevel: project.riskLevel,
    rationale: project.rationale,
    annexIIIcategory: project.annexIIIcategory,
    applicableRequirements: project.applicableRequirements,
    suggestedMitigations: project.suggestedMitigations,
    derogationsAvailable: project.derogationsAvailable,
    riskScore: project.riskScore,
    scanScore: project.scanScore,
    scanIssues: project.scanIssues,
  };
}

export function docFromApi(data: Record<string, unknown>): GeneratedDoc {
  return {
    id: String(data.id),
    projectId: String(data.projectId),
    docType: data.docType as GeneratedDoc["docType"],
    title: String(data.title),
    markdown: String(data.markdown),
    createdAt: String(data.createdAt),
  };
}

export function docToImport(doc: GeneratedDoc): Record<string, unknown> {
  return {
    projectId: doc.projectId,
    docType: doc.docType,
    title: doc.title,
    markdown: doc.markdown,
  };
}
