"use client";

import { cn } from "@/lib/utils";
import { useUploadProgress } from "@/stores/upload-progress-store";

export function UploadProgressBar() {
  const visible = useUploadProgress((state) => state.visible);
  const progress = useUploadProgress((state) => state.progress);
  const label = useUploadProgress((state) => state.label);

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-[3px] overflow-hidden transition-opacity duration-200",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <div
        role="progressbar"
        aria-label={label || "Uploading"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="h-full rounded-r-full bg-primary shadow-[0_0_10px_var(--primary)] transition-[width] duration-300 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
