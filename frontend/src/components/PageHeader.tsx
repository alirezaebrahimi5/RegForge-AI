import Link from "next/link";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}

export default function PageHeader({ title, subtitle, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div>
        <h1 className="text-xl md:text-2xl font-black uppercase tracking-wide">{title}</h1>
        {subtitle && <p className="text-white/40 text-xs mt-1">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wider">
        {children ?? (
          <>
            <Link href="/settings" className="text-white/50 hover:text-white">
              Settings
            </Link>
            <Link href="/billing" className="text-white/50 hover:text-white">
              Billing
            </Link>
            <Link href="/app" className="text-indigo-400 hover:text-indigo-300">
              Workspace
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
