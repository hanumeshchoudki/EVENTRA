import { AlertTriangle, Loader2, SearchX } from "lucide-react";
import type { ReactNode } from "react";

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-gray-600">
      <Loader2 className="animate-spin" size={22} aria-hidden />
      <span>{label}...</span>
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="card mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
      <SearchX className="text-gray-700" size={32} aria-hidden />
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-sm text-gray-700">{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center">
      <AlertTriangle className="text-red-700" size={32} aria-hidden />
      <h2 className="text-xl font-bold">We couldn't load this</h2>
      <p className="text-sm text-gray-700">{message}</p>
      {onRetry && (
        <button type="button" className="btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
