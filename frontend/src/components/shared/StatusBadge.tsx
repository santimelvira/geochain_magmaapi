import type { VerificationStatus } from "@/types";

const STATUS_STYLES: Record<string, string> = {
  New: "border-blue-200 bg-blue-50 text-blue-800",
  Pending: "border-amber-200 bg-amber-50 text-amber-900",
  Reviewed: "border-indigo-200 bg-indigo-50 text-indigo-800",
  "Needs Confirmation": "border-amber-200 bg-amber-50 text-amber-900",
  Verified: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Rejected: "border-slate-200 bg-slate-100 text-slate-700",
  Expired: "border-slate-200 bg-slate-100 text-slate-600",
  Notified: "border-blue-200 bg-[#EEF4FC] text-[#173B75]",
  Acknowledged: "border-amber-300 bg-amber-50 text-amber-900",
  "En Route": "border-orange-300 bg-orange-50 text-orange-900",
  Delivered: "border-emerald-300 bg-emerald-50 text-emerald-800",
  Cancelled: "border-slate-200 bg-slate-100 text-slate-600",
};

const STATUS_DOT_STYLES: Record<string, string> = {
  New: "bg-blue-600",
  Pending: "bg-amber-500",
  Reviewed: "bg-indigo-600",
  "Needs Confirmation": "bg-amber-500",
  Verified: "bg-emerald-600",
  Rejected: "bg-slate-500",
  Expired: "bg-slate-400",
};

interface StatusBadgeProps {
  status: VerificationStatus | string;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[status] ?? "border-slate-200 bg-slate-50 text-slate-700"}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[status] ?? "bg-slate-400"}`} />
      {label ?? status}
    </span>
  );
}
