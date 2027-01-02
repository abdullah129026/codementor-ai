import * as React from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

// shadcn/ui alert pattern, destructive tone, restyled to design-copy tokens.
export function Alert({ className, children }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-destructive-line bg-destructive-soft px-3.5 py-3 text-sm text-destructive",
        className,
      )}
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
