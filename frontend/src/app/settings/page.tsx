import { Suspense } from "react";
import SettingsPageClient from "./SettingsPageClient";

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050507] text-white/40 p-12">Loading...</div>}>
      <SettingsPageClient />
    </Suspense>
  );
}
