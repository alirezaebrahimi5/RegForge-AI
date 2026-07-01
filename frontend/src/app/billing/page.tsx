import { Suspense } from "react";
import BillingPageClient from "./BillingPageClient";

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050507] text-white p-8">Loading…</div>}>
      <BillingPageClient />
    </Suspense>
  );
}
