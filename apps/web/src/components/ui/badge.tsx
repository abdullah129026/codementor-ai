import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui badge pattern, restyled. Status only, never decoration.
export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "amber" | "green" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize",
        tone === "neutral" && "border-line-strong bg-raised text-muted-foreground",
        tone === "amber" && "border-primary-line bg-primary-soft text-primary",
        tone === "green" && "border-success-line bg-success-soft text-success",
        className,
      )}
      {...props}
    />
  );
}
