import Link from "next/link";

export default function MarketingFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#0A0A0C]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="text-lg font-black uppercase italic text-white">
              REG<span className="text-indigo-500">FORGE</span>
            </p>
            <p className="text-sm text-white/50 mt-3 max-w-xs leading-relaxed">
              Developer-first compliance automation for high-risk AI systems under the EU AI Act.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4">
              Product
            </p>
            <ul className="space-y-2 text-sm text-white/60">
              <li>
                <Link href="/#features" className="hover:text-white transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-white transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/app" className="hover:text-white transition-colors">
                  Workspace
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4">
              Account
            </p>
            <ul className="space-y-2 text-sm text-white/60">
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Register
                </Link>
              </li>
              <li>
                <Link href="/billing" className="hover:text-white transition-colors">
                  Billing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4">
              Compliance
            </p>
            <ul className="space-y-2 text-sm text-white/60">
              <li>EU AI Act · Annex III & IV</li>
              <li>ISO/IEC 42001</li>
              <li>NIST AI RMF</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-white/40">
          <p>© {new Date().getFullYear()} RegForge AI. Built for the August 2026 deadline.</p>
          <p className="font-mono text-[10px]">Self-host · Docker · Postgres · Stripe-ready</p>
        </div>
      </div>
    </footer>
  );
}
