import { AlertTriangle, LoaderCircle, MapPinOff } from "lucide-react";

interface StateProps {
  title: string;
  description?: string;
}

export function LoadingState({ title, description }: StateProps) {
  return (
    <div className="flex min-h-28 items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600">
      <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin text-blue-600" />
      <div>
        <p className="font-semibold text-slate-800">{title}</p>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: StateProps) {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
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
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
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
