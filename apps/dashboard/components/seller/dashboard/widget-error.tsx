"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export function WidgetError({
  label = "data",
  onRetry,
}: {
  label?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <AlertCircle className="h-5 w-5 text-muted-foreground" />
      <p className="text-xs text-muted-foreground">Couldn&apos;t load {label}.</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-medium text-foreground transition hover:bg-muted"
        >
          <RefreshCw className="h-3 w-3" /> Retry
        </button>
      )}
    </div>
  );
}
