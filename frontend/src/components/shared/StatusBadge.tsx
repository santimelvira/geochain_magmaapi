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

interface StatusBadgeProps {
  status: VerificationStatus | string;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[status] ?? "border-slate-200 bg-slate-50 text-slate-700"}`}
    >
      {label ?? status}
    </span>
  );
}
