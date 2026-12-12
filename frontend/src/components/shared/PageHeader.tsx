import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#101D35] px-4 py-3.5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-blue-200">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-0.5 text-base font-bold tracking-tight text-white sm:text-lg">
          {title}
        </h1>
        <p className="mt-0.5 max-w-3xl text-xs text-blue-100">{description}</p>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  );
}
