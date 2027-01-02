import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui input pattern, restyled to design-copy tokens.
const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-sm text-foreground placeholder:text-faint transition-colors duration-150 hover:border-faint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
