import type { Metadata } from "next";
import "./globals.css";
import { PlanProvider } from "@/components/PlanProvider";

export const metadata: Metadata = {
  title: "RegForge AI — EU AI Act Compliance OS",
  description: "Developer-first compliance automation for high-risk AI systems.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <PlanProvider>{children}</PlanProvider>
      </body>
    </html>
  );
}
