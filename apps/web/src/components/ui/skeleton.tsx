import { cn } from "@/lib/utils";

// shadcn/ui skeleton pattern: grey shapes while loading, never a spinner page.
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-lg bg-raised", className)} />;
}
