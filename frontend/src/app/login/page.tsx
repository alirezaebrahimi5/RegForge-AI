"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { demoLogin, fetchDemoInfo, fetchDevInfo, login, register } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoInfo, setDemoInfo] = useState<{
    available: boolean;
    email?: string;
    password?: string;
    orgName?: string;
    plan?: string;
  }>({ available: false });
  const [devInfo, setDevInfo] = useState<{
    available: boolean;
    admin?: { email: string; password: string; role: string; note: string };
    mockUser?: { email: string; password: string; role: string; note: string };
  }>({ available: false });

  useEffect(() => {
    void Promise.all([fetchDemoInfo(), fetchDevInfo()]).then(([demo, dev]) => {
      setDemoInfo(demo);
      setDevInfo(dev);
    });
  }, []);

  const redirectAfterAuth = () => {
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      router.push(next);
      return;
    }
    router.push("/app");
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ email, password, fullName, orgName });
      }
      redirectAfterAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const onDemoLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await demoLogin();
      redirectAfterAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    if (!demoInfo.email) return;
    setEmail(demoInfo.email);
    setPassword(demoInfo.password ?? "");
    setMode("login");
  };

  const fillCredentials = (accountEmail: string, accountPassword: string) => {
    setEmail(accountEmail);
    setPassword(accountPassword);
    setMode("login");
  };

  return (
    <div className="min-h-screen bg-[#050507] flex flex-col lg:flex-row">
      <section className="hidden lg:flex lg:w-1/2 border-r border-white/10 p-12 flex-col justify-between">
        <div>
          <h1 className="text-3xl font-black uppercase italic text-white">
            REG<span className="text-indigo-500">FORGE</span>
          </h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mt-3">
            EU AI Act compliance OS
          </p>
        </div>
        <div className="space-y-6">
          <p className="text-sm text-white/70 max-w-md leading-relaxed">
            Classify high-risk AI, generate Annex IV docs, scan repos, and run conformity
            workflows — with optional cloud sync and team RBAC.
          </p>
          <ul className="space-y-3 text-xs text-white/50">
            <li>• Local mode works without an account</li>
            <li>• Demo account includes Pro plan features</li>
            <li>• Mock billing when Stripe is not configured</li>
          </ul>
        </div>
      </section>

      <section className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-4">
          {devInfo.available && devInfo.admin && devInfo.mockUser && (
            <div className="border border-white/10 bg-[#0A0A0C] p-4 sm:p-5 space-y-4">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
                Dev accounts (local only)
              </p>
              {[
                { label: "Platform admin", account: devInfo.admin, href: "/admin" },
                { label: "Mock user", account: devInfo.mockUser },
              ].map(({ label, account, href }) => (
                <div key={label} className="space-y-2">
                  <p className="text-xs text-white/70">
                    <span className="font-black uppercase text-indigo-400">{label}</span>
                    {" — "}
                    {account.note}
                  </p>
                  <p className="text-[10px] font-mono text-white/40 break-all">
                    {account.email} / {account.password}
                  </p>
                  <button
                    type="button"
                    onClick={() => fillCredentials(account.email, account.password)}
                    className="w-full bg-white/10 hover:bg-white/15 py-2.5 text-xs font-black uppercase tracking-wider min-h-[44px]"
                  >
                    Fill {label.toLowerCase()}
                  </button>
                  {href && (
                    <p className="text-[10px] text-white/30">
                      After sign-in, open{" "}
                      <Link href={href} className="text-indigo-400">
                        {href}
                      </Link>
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {demoInfo.available && (
            <div className="border border-indigo-500/30 bg-indigo-500/5 p-4 sm:p-5 space-y-3">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" /> Demo account ({demoInfo.plan ?? "Pro"})
              </p>
              <p className="text-xs text-white/60">
                Explore the full app with monitoring, multi-framework packs, and sample projects.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={onDemoLogin}
                  disabled={loading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 py-3 text-xs font-black uppercase tracking-wider disabled:opacity-50 min-h-[44px]"
                >
                  {loading ? "Signing in…" : "Enter demo workspace"}
                </button>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="flex-1 bg-white/10 hover:bg-white/15 py-3 text-xs font-black uppercase tracking-wider min-h-[44px]"
                >
                  Fill credentials
                </button>
              </div>
              {demoInfo.email && (
                <p className="text-[10px] font-mono text-white/40 break-all">
                  {demoInfo.email} / {demoInfo.password}
                </p>
              )}
            </div>
          )}

          <form
            onSubmit={onSubmit}
            className="border border-white/10 bg-[#0A0A0C] p-6 sm:p-8 space-y-4"
          >
            <div>
              <h2 className="text-lg font-black uppercase text-white">
                {mode === "login" ? "Sign in" : "Register"}
              </h2>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mt-2">
                {mode === "login" ? "Sync projects to your org" : "Create compliance workspace"}
              </p>
            </div>

            {mode === "register" && (
              <>
                <input
                  className="w-full bg-white/5 border border-white/10 px-4 py-3 text-sm text-white min-h-[44px]"
                  placeholder="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <input
                  className="w-full bg-white/5 border border-white/10 px-4 py-3 text-sm text-white min-h-[44px]"
                  placeholder="Organization name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  required
                />
              </>
            )}

            <input
              type="email"
              className="w-full bg-white/5 border border-white/10 px-4 py-3 text-sm text-white min-h-[44px]"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              className="w-full bg-white/5 border border-white/10 px-4 py-3 text-sm text-white min-h-[44px]"
              placeholder="Password (min 8 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />

            {error && <p className="text-red-400 text-xs">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-white hover:bg-indigo-600 text-black hover:text-white py-3 text-xs font-black uppercase tracking-wider disabled:opacity-50 min-h-[44px] transition-colors"
            >
              {loading ? "Working…" : mode === "login" ? "Sign In" : "Create Account"}
            </button>

            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              className="w-full text-white/50 hover:text-white text-xs uppercase tracking-wider py-2"
            >
              {mode === "login" ? "Need an account? Register" : "Already have an account? Sign in"}
            </button>

            <Link
              href="/app"
              className="block text-center text-white/40 hover:text-white text-xs uppercase tracking-wider pt-2"
            >
              Continue without signing in
            </Link>
          </form>
        </div>
      </section>
    </div>
  );
}
