"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

interface MarketingNavProps {
  current?: "home" | "pricing";
}

export default function MarketingNav({ current }: MarketingNavProps) {
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/#features", label: "Features", show: current === "home" },
    { href: "/#how-it-works", label: "How it works", show: current === "home" },
    { href: "/pricing", label: "Pricing", active: current === "pricing" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#050507]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-lg font-black uppercase italic tracking-tight text-white">
            REG<span className="text-indigo-500">FORGE</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-xs font-black uppercase tracking-wider">
          {current === "home" && (
            <>
              <a href="#features" className="text-white/50 hover:text-white transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="text-white/50 hover:text-white transition-colors">
                How it works
              </a>
            </>
          )}
          <Link
            href="/pricing"
            className={
              current === "pricing" ? "text-indigo-400" : "text-white/50 hover:text-white transition-colors"
            }
          >
            Pricing
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 text-xs font-black uppercase tracking-wider text-white/60 hover:text-white transition-colors min-h-[44px] flex items-center"
          >
            Sign in
          </Link>
          <Link
            href="/app"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider transition-colors min-h-[44px] flex items-center"
          >
            Open app
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden p-2.5 border border-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/10 bg-[#0A0A0C] px-4 py-4 space-y-2 animate-fade-in">
          {links
            .filter((l) => l.show !== false)
            .map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block py-3 px-3 text-xs font-black uppercase tracking-wider ${
                  link.active ? "text-indigo-400 bg-indigo-500/10" : "text-white/60"
                }`}
              >
                {link.label}
              </Link>
            ))}
          {current === "home" && (
            <>
              <a
                href="#features"
                onClick={() => setOpen(false)}
                className="block py-3 px-3 text-xs font-black uppercase tracking-wider text-white/60"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setOpen(false)}
                className="block py-3 px-3 text-xs font-black uppercase tracking-wider text-white/60"
              >
                How it works
              </a>
            </>
          )}
          <div className="pt-3 flex flex-col gap-2 border-t border-white/10">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="py-3 text-center text-xs font-black uppercase tracking-wider text-white/60"
            >
              Sign in
            </Link>
            <Link
              href="/app"
              onClick={() => setOpen(false)}
              className="py-3 text-center bg-indigo-600 text-xs font-black uppercase tracking-wider"
            >
              Open app
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
