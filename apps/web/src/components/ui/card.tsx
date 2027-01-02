import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui card pattern, restyled to design-copy tokens.
const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("rounded-2xl border border-line bg-surface text-foreground shadow-sm", className)}
      {...props}
    />
  ),
);
Card.displayName = "Card";

export { Card };
