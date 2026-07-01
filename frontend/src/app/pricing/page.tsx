import type { Metadata } from "next";
import PricingPageClient from "./PricingPageClient";

export const metadata: Metadata = {
  title: "Pricing — RegForge AI",
  description:
    "Free, Pro, and Enterprise plans for EU AI Act compliance. Classification, docs, scanning, drift monitoring, and multi-framework packs.",
};

export default function PricingPage() {
  return <PricingPageClient />;
}
