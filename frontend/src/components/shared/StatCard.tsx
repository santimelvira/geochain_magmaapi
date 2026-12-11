import Link from "next/link";
import type { LucideIcon } from "lucide-react";

const TONE_STYLES = {
  blue: "bg-blue-50 text-blue-700 ring-blue-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  red: "bg-red-50 text-red-700 ring-red-100",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
} as const;

interface StatCardProps {
  label: string;
  value: number | string;
  detail: string;
  icon: LucideIcon;
  tone: keyof typeof TONE_STYLES;
  href?: string;
}

export function StatCard({ label, value, detail, icon: Icon, tone, href }: StatCardProps) {
  const content = (
    <div className="h-full rounded-2xl border border-blue-100/80 bg-white p-4 shadow-sm shadow-blue-900/5 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/10 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-600">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums tracking-tight text-[#101D35]">
            {value}
          </p>
        </div>
        <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${TONE_STYLES[tone]}`}>
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">{detail}</p>
      {href && <span className="sr-only">Buka halaman terkait</span>}
    </div>
  );

  return href ? (
    <Link href={href} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
      {content}
    </Link>
  ) : (
    content
  );
}
