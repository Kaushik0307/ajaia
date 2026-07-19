import { Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";

/** Centered loading spinner for full-page and inline waits. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 py-12 text-slate-500", className)}>
      <Loader2 className="h-5 w-5 animate-spin" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
