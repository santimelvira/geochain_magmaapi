import type { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-blue-100/80 pb-3">
      <div className="min-w-0">
        <h2 className="text-sm font-bold tracking-tight text-[#101D35] sm:text-base">{title}</h2>
        {description && <p className="mt-1.5 text-xs leading-5 text-slate-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
