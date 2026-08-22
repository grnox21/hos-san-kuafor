"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/admin/action-result";

/** One consistent success/error banner, used after every admin mutation. */
export function Notice({
  result,
  onDismiss,
}: {
  result: ActionResult<unknown> | null;
  onDismiss: () => void;
}) {
  if (!result) return null;
  const message = result.ok ? result.message : result.message;
  if (!message) return null;

  return (
    <div
      role={result.ok ? "status" : "alert"}
      className={cn(
        "mb-6 flex items-start gap-3 rounded-[3px] border px-4 py-3 text-sm",
        result.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700",
      )}
    >
      {result.ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
      )}
      <span className="flex-1">{message}</span>
      <button onClick={onDismiss} aria-label="Kapat" className="text-current/60 hover:text-current">
        <X className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
