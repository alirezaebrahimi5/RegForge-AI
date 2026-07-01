export type FeatureKey =
  | "monitoring"
  | "conformity"
  | "multi_framework"
  | "audit_export_pdf"
  | "unlimited_api_keys";

export interface PlanFeatures {
  monitoring: boolean;
  conformity: boolean;
  multi_framework: boolean;
  audit_export_pdf: boolean;
  unlimited_api_keys: boolean;
}

export interface PublicConfig {
  demoAvailable: boolean;
  demoEmail: string | null;
  demoPassword?: string;
  stripeConfigured: boolean;
  mockBillingAvailable: boolean;
  mockIntegrationsAvailable?: boolean;
  requireComplianceAuth?: boolean;
  premiumFeatures: Record<string, { minPlan: string; label: string }>;
}

export interface UserFeatures {
  planId: string;
  planName: string;
  features: PlanFeatures;
  authenticated: boolean;
}

export const DEFAULT_FEATURES: PlanFeatures = {
  monitoring: false,
  conformity: true,
  multi_framework: false,
  audit_export_pdf: false,
  unlimited_api_keys: false,
};

export const PREMIUM_TAB_IDS = new Set(["monitoring"]);

export function hasFeature(features: PlanFeatures, key: FeatureKey): boolean {
  return Boolean(features[key]);
}
