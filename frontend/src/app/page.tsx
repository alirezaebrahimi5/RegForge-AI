import type { Metadata } from "next";
import LandingPage from "@/components/marketing/LandingPage";

export const metadata: Metadata = {
  title: "RegForge AI — EU AI Act Compliance OS",
  description:
    "Classify high-risk AI, generate Annex IV docs, scan codebases, and run conformity workflows. Developer-first compliance automation for the August 2026 EU AI Act deadline.",
  openGraph: {
    title: "RegForge AI — EU AI Act Compliance OS",
    description:
      "Developer-first compliance automation for high-risk AI systems under the EU AI Act.",
  },
};

export default function HomePage() {
  return <LandingPage />;
}
