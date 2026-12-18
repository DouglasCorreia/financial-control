import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select
        {...props}
        className={cn(
          "field-focus block h-9 w-full appearance-none rounded-2xl border border-input bg-background ps-3 pe-9 text-sm forced-colors:appearance-auto forced-colors:pe-3",
          className
        )}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground forced-colors:hidden"
      />
    </span>
  );
}

export { NativeSelect };
