"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Gauge,
  Binary,
  FileCheck2,
  Zap,
  LogOut,
  Settings,
  Activity,
  ClipboardCheck,
  X,
} from "lucide-react";

export interface SidebarMenuItem {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
  premium?: boolean;
}

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  apiConnected: boolean;
  authed?: boolean;
  userEmail?: string;
  planName?: string;
  onLogout?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  premiumTabIds?: Set<string>;
  showAdminLink?: boolean;
}

const menuItems: SidebarMenuItem[] = [
  { id: "dashboard", name: "Dashboard Overview", icon: Gauge, desc: "Overview & metrics" },
  { id: "classify", name: "System Classifier", icon: ShieldAlert, desc: "EU Act classification" },
  { id: "documents", name: "Technical Doc Gen", icon: FileCheck2, desc: "Annex IV dossier builder" },
  { id: "scanner", name: "Compliance Scanner", icon: Binary, desc: "Code & prompt audit" },
  { id: "guardrails", name: "Prompt Guardrails", icon: Zap, desc: "AI-alignment enhancer" },
  {
    id: "monitoring",
    name: "Drift Monitor",
    icon: Activity,
    desc: "Continuous agent",
    premium: true,
  },
  {
    id: "conformity",
    name: "Conformity Workflow",
    icon: ClipboardCheck,
    desc: "Annex VI assessment",
  },
];

function NavButton({
  item,
  isActive,
  locked,
  onSelect,
}: {
  item: SidebarMenuItem;
  isActive: boolean;
  locked?: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      id={`sidebar-nav-${item.id}`}
      onClick={onSelect}
      className={`w-full text-left flex items-start space-x-3.5 px-3 py-3 transition-all duration-150 group cursor-pointer border min-h-[44px] ${
        isActive
          ? "bg-white/10 border-white/25 text-white font-black"
          : "border-transparent text-white/50 hover:text-white hover:bg-white/5"
      }`}
    >
      <Icon
        className={`w-4 h-4 mt-0.5 shrink-0 ${
          isActive ? "text-indigo-400" : "text-white/30 group-hover:text-white/60"
        }`}
      />
      <div className="overflow-hidden min-w-0 flex-1">
        <div className="font-sans font-black text-xs uppercase tracking-wider flex items-center gap-2">
          {item.name}
          {item.premium && (
            <span
              className={`text-[9px] px-1.5 py-0.5 border ${
                locked
                  ? "border-amber-500/40 text-amber-300/80"
                  : "border-indigo-500/30 text-indigo-400/80"
              }`}
            >
              {locked ? "PRO" : "PRO ✓"}
            </span>
          )}
        </div>
        <div className="text-[10px] text-white/40 mt-1 truncate font-medium">{item.desc}</div>
      </div>
    </button>
  );
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  apiConnected,
  authed = false,
  userEmail,
  planName,
  onLogout,
  mobileOpen = false,
  onCloseMobile,
  premiumTabIds = new Set(),
  showAdminLink = false,
}: SidebarProps) {
  const handleSelect = (tabId: string) => {
    setActiveTab(tabId);
    onCloseMobile?.();
  };

  const panel = (
    <>
      <div className="p-5 md:p-8 border-b border-white/10" id="brand-header">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-black tracking-tighter uppercase italic">
              REG<span className="text-indigo-500">FORGE</span>
            </h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold mt-1.5">
              Compliance OS v4.0
            </p>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-2 border border-white/10 text-white/60 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <nav className="p-4 md:p-6 space-y-6 flex-1 overflow-y-auto" id="sidebar-navigation">
        <div>
          <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3">
            Principal
          </p>
          <div className="space-y-1">
            {menuItems.slice(0, 2).map((item) => (
              <NavButton
                key={item.id}
                item={item}
                isActive={activeTab === item.id}
                locked={premiumTabIds.has(item.id)}
                onSelect={() => handleSelect(item.id)}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3">
            Regulatory & Audit
          </p>
          <div className="space-y-1">
            {menuItems.slice(2).map((item) => (
              <NavButton
                key={item.id}
                item={item}
                isActive={activeTab === item.id}
                locked={premiumTabIds.has(item.id)}
                onSelect={() => handleSelect(item.id)}
              />
            ))}
          </div>
        </div>
      </nav>

      <div className="p-4 md:p-6 border-t border-white/10 bg-white/5 shrink-0" id="sidebar-footer">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] uppercase font-black tracking-widest text-white/40">
            API Status
          </span>
          <div className="flex items-center space-x-2">
            <span
              className={`w-2 h-2 rounded-full ${
                apiConnected ? "bg-indigo-500 animate-pulse" : "bg-white/10"
              }`}
            />
            <span className="text-[10px] font-mono font-black text-indigo-400">
              {apiConnected ? "ONLINE" : "STANDBY"}
            </span>
          </div>
        </div>

        <div className="bg-white/5 p-4 border border-white/10 space-y-3">
          {authed ? (
            <>
              <div>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                  Signed in
                </p>
                <p className="text-xs font-mono text-indigo-400 truncate mt-1">{userEmail}</p>
                {planName && (
                  <p className="text-[10px] text-white/40 mt-1 uppercase">{planName} plan</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/settings"
                  onClick={onCloseMobile}
                  className="flex items-center justify-center gap-1 bg-white/10 py-2.5 text-[10px] font-black uppercase min-h-[44px]"
                >
                  <Settings className="w-3 h-3" /> Settings
                </Link>
                <Link
                  href="/billing"
                  onClick={onCloseMobile}
                  className="flex items-center justify-center gap-1 bg-indigo-600/80 py-2.5 text-[10px] font-black uppercase min-h-[44px]"
                >
                  Billing
                </Link>
                {showAdminLink && (
                  <Link
                    href="/admin"
                    onClick={onCloseMobile}
                    className="col-span-2 flex items-center justify-center gap-1 bg-amber-500/20 text-amber-200 py-2.5 text-[10px] font-black uppercase min-h-[44px]"
                  >
                    Platform Admin
                  </Link>
                )}
                <button
                  onClick={onLogout}
                  className="col-span-2 flex items-center justify-center gap-1 bg-red-500/10 text-red-300 py-2.5 text-[10px] font-black uppercase min-h-[44px]"
                >
                  <LogOut className="w-3 h-3" /> Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">
                Local mode
              </p>
              <p className="text-[10px] text-white/50">
                Data stays in your browser until you sign in or use the demo account.
              </p>
              <Link
                href="/login"
                onClick={onCloseMobile}
                className="block text-center bg-indigo-600 py-3 text-[10px] font-black uppercase tracking-wider min-h-[44px] leading-[44px]"
              >
                Sign in to sync
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-label="Close navigation overlay"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 z-50 lg:z-auto w-[min(100vw-3rem,320px)] lg:w-80 bg-[#0A0A0C] border-r border-white/10 text-white flex flex-col h-screen shrink-0 transition-transform duration-200 ease-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
        id="regforge-sidebar"
      >
        {panel}
      </aside>
    </>
  );
}

export { menuItems };

export function getTabLabel(tabId: string): string {
  return menuItems.find((m) => m.id === tabId)?.name ?? "Workspace";
}
