"use client";

import Link from "next/link";
import { LogIn, Sparkles } from "lucide-react";

interface AuthPromptProps {
  title: string;
  description: string;
  showDemo?: boolean;
  onDemoLogin?: () => void;
  demoLoading?: boolean;
}

export default function AuthPrompt({
  title,
  description,
  showDemo = true,
  onDemoLogin,
  demoLoading = false,
}: AuthPromptProps) {
  return (
    <div className="border border-white/10 bg-[#0A0A0C] p-6 md:p-10 space-y-5">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
          Account required
        </p>
        <h3 className="text-xl font-black uppercase text-white mt-2">{title}</h3>
        <p className="text-sm text-white/60 mt-2 max-w-lg">{description}</p>
      </div>
      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-6 py-3 text-xs font-black uppercase tracking-wider"
        >
          <LogIn className="w-4 h-4" /> Sign in
        </Link>
        {showDemo && onDemoLogin && (
          <button
            type="button"
            onClick={onDemoLogin}
            disabled={demoLoading}
            className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 px-6 py-3 text-xs font-black uppercase tracking-wider disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {demoLoading ? "Loading demo…" : "Try demo account (Pro)"}
          </button>
        )}
        <Link
          href="/app"
          className="inline-flex items-center justify-center px-6 py-3 text-xs font-black uppercase tracking-wider text-white/50 hover:text-white"
        >
          Continue in local mode
        </Link>
      </div>
    </div>
  );
}
