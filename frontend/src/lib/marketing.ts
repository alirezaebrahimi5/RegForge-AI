export interface MarketingPlan {
  id: string;
  name: string;
  priceMonthly: number;
  description: string;
  highlight?: boolean;
  cta: string;
  maxProjects: number;
  maxApiCallsMonthly: number;
  maxScansMonthly: number;
  frameworks: string[];
  features: string[];
  notIncluded?: string[];
}

export const MARKETING_PLANS: MarketingPlan[] = [
  {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    description: "For solo builders exploring EU AI Act obligations before production.",
    cta: "Start free",
    maxProjects: 3,
    maxApiCallsMonthly: 20,
    maxScansMonthly: 5,
    frameworks: ["EU AI Act"],
    features: [
      "System classification wizard",
      "Annex IV document generation",
      "Repo compliance scanner",
      "Prompt guardrails",
      "Conformity workflow (Articles 9–15)",
      "Local mode without account",
      "GitHub mock connect",
    ],
    notIncluded: [
      "Continuous drift monitor",
      "ISO 42001 & NIST AI RMF packs",
      "PDF audit vault export",
      "Multiple CI/CD API keys",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    priceMonthly: 99,
    description: "For product teams shipping high-risk AI with ongoing compliance needs.",
    highlight: true,
    cta: "Start Pro trial",
    maxProjects: 25,
    maxApiCallsMonthly: 500,
    maxScansMonthly: 100,
    frameworks: ["EU AI Act", "ISO/IEC 42001", "NIST AI RMF"],
    features: [
      "Everything in Free",
      "Continuous drift monitor agent",
      "Multi-framework conformity packs",
      "Audit vault PDF export",
      "Unlimited API keys for CI/CD",
      "Priority AI model routing",
      "Team RBAC (admin, compliance, engineer)",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    priceMonthly: 499,
    description: "For regulated orgs with large portfolios and custom compliance workflows.",
    cta: "Contact sales",
    maxProjects: 9999,
    maxApiCallsMonthly: 99999,
    maxScansMonthly: 99999,
    frameworks: ["EU AI Act", "ISO/IEC 42001", "NIST AI RMF"],
    features: [
      "Everything in Pro",
      "Unlimited projects & scans",
      "Dedicated onboarding",
      "Custom framework packs",
      "SSO & SCIM (roadmap)",
      "SLA & priority support",
      "Volume billing",
    ],
  },
];

export const APP_MODULES = [
  {
    id: "dashboard",
    title: "Compliance Dashboard",
    subtitle: "Single pane of glass",
    description:
      "Track every AI system in your org — risk level, scan scores, open conformity tasks, and framework coverage. Filter by high-risk Annex III categories and export audit-ready summaries.",
    tags: ["Portfolio view", "Risk badges", "Project metrics"],
  },
  {
    id: "classify",
    title: "System Classifier",
    subtitle: "EU AI Act Annex III",
    description:
      "Guided wizard walks engineers through use case, sector, inputs/outputs, and human oversight. Gemini-powered analysis maps your system to Unacceptable, High-Risk, Limited, or Minimal risk with cited rationale.",
    tags: ["Annex III mapping", "AI rationale", "Mitigation suggestions"],
  },
  {
    id: "documents",
    title: "Technical Documentation",
    subtitle: "Annex IV dossier builder",
    description:
      "Generate structured technical documentation aligned with Annex IV requirements — system description, training data, accuracy metrics, and human oversight procedures. Edit, version, and attach to projects.",
    tags: ["Annex IV", "Markdown export", "Version history"],
  },
  {
    id: "scanner",
    title: "Compliance Scanner",
    subtitle: "Code & prompt audit",
    description:
      "Upload source files or paste prompts. The scanner flags missing logging, bias testing gaps, opaque model references, and Article 52 transparency issues — with severity scores and remediation hints.",
    tags: ["Repo scan", "Score 0–100", "Issue tracking"],
  },
  {
    id: "guardrails",
    title: "Prompt Guardrails",
    subtitle: "AI-alignment enhancer",
    description:
      "Harden system prompts for EU AI Act transparency and human oversight requirements. Detects over-autonomy, missing disclaimers, and prohibited decision patterns before they reach production.",
    tags: ["Prompt rewrite", "Policy checks", "Before/after diff"],
  },
  {
    id: "monitoring",
    title: "Drift Monitor",
    subtitle: "Continuous agent · Pro",
    description:
      "Background scheduler watches project baselines for classification drift, new scan regressions, and conformity checklist changes. Alerts surface in the dashboard so compliance stays current after every deploy.",
    tags: ["Scheduled checks", "Drift alerts", "Deploy-aware"],
  },
  {
    id: "conformity",
    title: "Conformity Workflow",
    subtitle: "Articles 9–15 assessment",
    description:
      "Structured checklist covering risk management, data governance, transparency, human oversight, accuracy, and post-market monitoring. Submit for compliance officer review with full audit trail.",
    tags: ["Article 9–15", "Review workflow", "Audit log"],
  },
];

export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Register & classify",
    body: "Create your org workspace, add an AI system, and run the classification wizard. RegForge maps Annex III categories and records your rationale in the audit vault.",
  },
  {
    step: "02",
    title: "Document & scan",
    body: "Generate Annex IV technical docs, scan your repo for compliance gaps, and harden prompts — all linked to the same project record.",
  },
  {
    step: "03",
    title: "Assess conformity",
    body: "Walk through Articles 9–15 checklists. Compliance officers review submissions; engineers iterate until every control is evidenced.",
  },
  {
    step: "04",
    title: "Monitor & export",
    body: "Enable drift monitoring on Pro plans. Export audit logs as Markdown or PDF for regulators, internal audit, or conformity assessment bodies.",
  },
];

export const FRAMEWORKS = [
  {
    id: "eu_ai_act",
    name: "EU AI Act",
    status: "All plans",
    description: "Classification, Annex IV docs, conformity Articles 9–15, and transparency (Article 52) tooling.",
  },
  {
    id: "iso_42001",
    name: "ISO/IEC 42001",
    status: "Pro & Enterprise",
    description: "AI management system controls merged into conformity checklists and documentation templates.",
  },
  {
    id: "nist_ai_rmf",
    name: "NIST AI RMF",
    status: "Pro & Enterprise",
    description: "Govern, Map, Measure, and Manage functions mapped to your project evidence and scan results.",
  },
];

export const PLATFORM_FEATURES = [
  {
    title: "Team RBAC",
    description: "Admin, compliance officer, and engineer roles with org-scoped projects and audit attribution.",
  },
  {
    title: "GitHub integration",
    description: "OAuth connect and webhook ingestion — mock mode in dev, live OAuth when configured.",
  },
  {
    title: "API keys for CI/CD",
    description: "Programmatic access to classification and scan endpoints with usage metering per plan.",
  },
  {
    title: "Audit vault",
    description: "Immutable event log for registrations, logins, plan changes, conformity submissions, and admin actions.",
  },
  {
    title: "Cloud or local",
    description: "Use without an account in local mode, or sync everything to Postgres when you sign in.",
  },
  {
    title: "Stripe-ready billing",
    description: "Mock checkout in development; flip to live Stripe with two environment variables in production.",
  },
];

export const LANDING_FAQ = [
  {
    q: "Who is RegForge built for?",
    a: "Engineering and compliance teams shipping AI products subject to the EU AI Act — especially high-risk systems under Annex III. It is developer-first: classification, docs, and scans live next to your codebase workflow.",
  },
  {
    q: "Do I need a Google Gemini API key?",
    a: "Yes, for live AI classification, document generation, repo scanning, and prompt guardrails. Add REGFORGE_GEMINI_API_KEY to your backend environment. Without it, the UI loads but AI-powered actions will error.",
  },
  {
    q: "Can I try the app without signing up?",
    a: "Yes. Local mode works without an account — projects stay in your browser. In development you also get seeded demo, admin, and mock user accounts on the login page.",
  },
  {
    q: "When is the EU AI Act deadline?",
    a: "High-risk AI system obligations under the EU AI Act apply from August 2026. RegForge helps you build evidence and documentation ahead of conformity assessment.",
  },
  {
    q: "Is my data stored securely?",
    a: "Self-host with Docker and Postgres, or run locally with SQLite. Production mode enforces strong secrets, rate limits, auth on AI routes, and security headers — see our hardening checklist in the repo docs.",
  },
];

export const PRICING_FAQ = [
  {
    q: "How does billing work in development?",
    a: "When Stripe is not configured, upgrades apply instantly via mock checkout — perfect for evaluating Pro features. Set REGFORGE_STRIPE_SECRET_KEY for live payments.",
  },
  {
    q: "What counts as an API call?",
    a: "Each authenticated request to AI-powered endpoints (classify, generate, scan, guardrails) increments your monthly API call meter. Health checks and static reads do not.",
  },
  {
    q: "Can I change plans anytime?",
    a: "Org admins can upgrade from the Billing page. Downgrades take effect at the next billing cycle when Stripe is live; mock mode applies changes immediately.",
  },
  {
    q: "Do you offer annual billing?",
    a: "Annual pricing is available on Enterprise. Contact us for a custom quote with volume discounts and dedicated support.",
  },
  {
    q: "What happens if I exceed limits?",
    a: "The API returns a clear plan limit error. Upgrade to Pro or Enterprise, or wait until the next calendar month when usage counters reset.",
  },
];

export const COMPARISON_ROWS = [
  { label: "Projects", free: "3", pro: "25", enterprise: "Unlimited" },
  { label: "API calls / month", free: "20", pro: "500", enterprise: "99,999+" },
  { label: "Repo scans / month", free: "5", pro: "100", enterprise: "99,999+" },
  { label: "Framework packs", free: "EU AI Act", pro: "All 3", enterprise: "All 3 + custom" },
  { label: "Drift monitor", free: "—", pro: "✓", enterprise: "✓" },
  { label: "Conformity workflow", free: "✓", pro: "✓", enterprise: "✓" },
  { label: "PDF audit export", free: "—", pro: "✓", enterprise: "✓" },
  { label: "API keys", free: "1", pro: "Unlimited", enterprise: "Unlimited" },
  { label: "Team RBAC", free: "✓", pro: "✓", enterprise: "✓" },
  { label: "GitHub integration", free: "Mock", pro: "Live + mock", enterprise: "Live + mock" },
  { label: "Support", free: "Community", pro: "Email", enterprise: "Priority + SLA" },
];
