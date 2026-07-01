import { Project } from "./types";

export const REF_SECTORS = [
  "Employment, HR & Recruitment Tech",
  "Credit Scoring, Banking & Finance",
  "Education, Grading & Remote Proctoring",
  "Critical Infrastructure & Energy Management",
  "Healthcare, Diagnostics & Medical Devices",
  "Public Services, Welfare & Social Benefits",
  "Law Enforcement & Justice Systems",
  "General Purpose GenAI / Chatbots",
  "Automotive, Robotics & Logistics",
  "Gaming, Entertainment & AdTech (Low-Risk)",
];

export const REF_ANNEX_III_CATEGORIES = [
  "Biometric identification and categorisation of natural persons",
  "Management and operation of critical infrastructure (e.g., energy, transport, water)",
  "Education and vocational training (e.g., admissions, grading, proctoring)",
  "Employment, workers management and access to self-employment (e.g., recruitment, task allocation, evaluation)",
  "Access to and enjoyment of essential private services and essential public services and benefits (e.g., credit scoring, eligibility checks)",
  "Law enforcement operations, risk assessments, and biometric profiling",
  "Migration, asylum and border control management",
  "Administration of justice and democratic processes (e.g., judicial decisions, elections)",
];

export const EU_AI_ACT_ARTICLES = [
  {
    id: "art-9",
    title: "Article 9: Risk Management System",
    description: "Establish, implement, document and maintain a continuous risk management system for high-risk systems.",
  },
  {
    id: "art-10",
    title: "Article 10: Data & Data Governance",
    description: "Training, validation and testing data sets shall be subject to appropriate data governance and management practices.",
  },
  {
    id: "art-11",
    title: "Article 11: Technical Documentation",
    description: "Draft Annex IV compliant technical documentation to demonstrate conformity before placing the system on the market.",
  },
  {
    id: "art-12",
    title: "Article 12: Record-Keeping (Logging)",
    description: "Enable automatic recording of events ('logs') over the lifetime of the system to trace operations.",
  },
  {
    id: "art-13",
    title: "Article 13: Transparency & Provision of Information",
    description: "Operate with sufficient transparency to enable users to interpret system outputs and use them appropriately.",
  },
  {
    id: "art-14",
    title: "Article 14: Human Oversight",
    description: "Design system to allow natural persons to supervise, intervene, override, or stop operations to prevent risks.",
  },
  {
    id: "art-15",
    title: "Article 15: Accuracy, Robustness & Cybersecurity",
    description: "Maintain high levels of accuracy, error tolerance, system resilience, and defense against malicious attacks.",
  },
];

export const PRESEEDED_PROJECTS: Project[] = [
  {
    id: "proj-1",
    projectName: "TalentForge-AI Resume Screener",
    useCase: "Automated candidate shortlisting and ranking for technical roles.",
    systemDescription: "An AI system that ingests CVs, extracts skill profiles, scores suitability against job descriptions, and outputs a ranked list of candidates with automated hire/reject indicators. Built on top of customized fine-tuned LLM vectors.",
    sector: "Employment, HR & Recruitment Tech",
    inputsAndOutputs: "Inputs: Candidate PDF resumes, job descriptions. Outputs: Normalized suitability scores (0-100), automated grading category, semantic matching notes.",
    hasHumanOversight: true,
    decisionMakingDegree: "Semi-Autonomous (HR managers make the final contact decision, but AI filters 90% of resumes)",
    riskLevel: "High-Risk",
    annexIIIcategory: "Employment, workers management and access to self-employment (e.g., recruitment, task allocation, evaluation)",
    riskScore: 82,
    createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(), // 30 days ago
    rationale: "The system is classified as High-Risk under Annex III, Paragraph 4(a) of the EU AI Act, which covers AI systems intended to be used for recruitment or selection of natural persons, notably for advertising vacancies, screening or filtering applications, and evaluating candidates.",
    applicableRequirements: [
      "Article 9: Risk Management System - Regular stress testing and risk matrix tracking",
      "Article 10: Data Governance - Bias checks on candidate gender, ethnicity, and educational backgrounds",
      "Article 11: Technical Documentation - Export of Annex IV dossiers",
      "Article 13: Transparency - Providing candidates with details on automated grading criteria",
      "Article 14: Human Oversight - Manual override capability to restore wrongfully rejected candidates",
    ],
    suggestedMitigations: [
      "Implement a secondary bias evaluation pipeline for training data and prompt templates",
      "Ensure candidate scores include a 'confidence interval' rather than just a absolute rank number",
      "Store input resumes and scored categories in an encrypted audit-log vault for at least 6 months",
    ],
    derogationsAvailable: [
      "No direct derogation exists, but human-in-the-loop review ensures compliance with Article 14."
    ],
    scanScore: 78,
    scanIssues: [
      {
        severity: "critical",
        file: "src/utils/screener_pipeline.py",
        line: 45,
        category: "Record-keeping",
        message: "No logs stored for candidate rejection decisions. Article 12 requires traceable event recording.",
        suggestion: "Integrate database write triggers to preserve candidate scores, timestamps, and manual overrides."
      },
      {
        severity: "warning",
        file: "prompts/resume_evaluation.txt",
        line: 1,
        category: "Transparency",
        message: "Prompt lacks safety guardrails to prevent ageism or gender bias during resume analysis.",
        suggestion: "Append explicit instructions to ignore age, graduation years, and gender indicators in resume matching."
      }
    ]
  },
  {
    id: "proj-2",
    projectName: "SafeGrid Load Predictor",
    useCase: "Predictive load distribution for critical electrical infrastructure nodes.",
    systemDescription: "An autonomous machine learning model that predicts power usage spikes across urban sectors and controls grid breaker toggles to prevent local blackouts.",
    sector: "Critical Infrastructure & Energy Management",
    inputsAndOutputs: "Inputs: Real-time grid currents, temperature readings, historical loads. Outputs: Power allocation commands, automated physical breaker activation states.",
    hasHumanOversight: false,
    decisionMakingDegree: "Fully Autonomous (Toggles physical energy routers instantly under 10ms spikes)",
    riskLevel: "High-Risk",
    annexIIIcategory: "Management and operation of critical infrastructure (e.g., energy, transport, water)",
    riskScore: 94,
    createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(), // 5 days ago
    rationale: "This AI system controls critical energy infrastructure and operates autonomously without human validation. Under Annex III Paragraph 2, systems used as safety components in the management and operation of road traffic and the supply of water, gas, heating and electricity are high-risk.",
    applicableRequirements: [
      "Article 9: Risk Management System - Failure mode simulation and critical threshold modeling",
      "Article 12: Log Recording - Millennium-scale audit trail of power toggle decisions",
      "Article 14: Human Oversight - Hardware emergency kill switch controls",
      "Article 15: Cyber-defense & Robustness - Resisting adversarial payload injection and data corruption attacks"
    ],
    suggestedMitigations: [
      "Design physical relay backup locks that prevent a single automated controller from disabling more than 15% of grid load",
      "Introduce digital signatures for telemetry telemetry data to block signal spoofing",
      "Conduct quarterly penetration testing and compliance auditing"
    ],
    derogationsAvailable: [
      "Derogation for public safety critical testing is pending approval by the national energy supervisor."
    ],
    scanScore: 95,
    scanIssues: [
      {
        severity: "info",
        file: "config/grid_params.json",
        line: 104,
        category: "Security",
        message: "Security rules enforce TLS 1.3 but lack IP spoofing protection on localized telemetry endpoints.",
        suggestion: "Implement mutual TLS (mTLS) for all edge meter devices communicating with the load predictor."
      }
    ]
  }
];
