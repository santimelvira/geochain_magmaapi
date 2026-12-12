import { AlertTriangle, MapPinOff } from "lucide-react";
import { Skeleton } from "@/components/shared/Skeletons";

interface StateProps {
  title: string;
  description?: string;
}

export function LoadingState({ title, description }: StateProps) {
  return (
    <div role="status" aria-busy="true" className="min-h-28 rounded-xl border border-blue-100 bg-white px-4 py-5">
      <span className="sr-only">{title}{description ? `: ${description}` : ""}</span>
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: StateProps) {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-gradient-to-b from-white to-blue-50/70 px-4 py-6 text-center">
      <MapPinOff aria-hidden="true" className="mb-2 h-5 w-5 text-slate-400" />
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{description}</p>}
    </div>
  );
}

interface ErrorStateProps extends StateProps {
  onRetry?: () => void;
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 shadow-sm">
      <div className="flex items-start gap-2.5">
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          {description && <p className="mt-1 text-xs leading-5 text-red-800">{description}</p>}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 text-xs font-semibold underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              Coba lagi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
