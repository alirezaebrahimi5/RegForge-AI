import { Suspense } from "react";
import AdminPageClient from "./AdminPageClient";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050507] text-white p-8 flex items-center justify-center">
          <p className="text-white/50 text-sm">Loading admin…</p>
        </div>
      }
    >
      <AdminPageClient />
    </Suspense>
  );
}
