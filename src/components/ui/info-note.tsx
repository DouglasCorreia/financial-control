import type { ComponentProps } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function InfoNote({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      role="note"
      data-slot="info-note"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-lochmara-500/40 bg-lochmara-500/10 px-3 py-2.5 text-sm text-foreground",
        className
      )}
      {...props}
    >
      <Info
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-lochmara-500"
      />
      <div className="min-w-0 [overflow-wrap:anywhere] text-lochmara-500 font-medium">
        {children}
      </div>
    </div>
  );
}
