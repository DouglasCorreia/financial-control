import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ExpenseSort } from "../expense-table-utils";

type ExpenseColumnHeaderProps = {
  label: string;
  direction: ExpenseSort["direction"] | null;
  filtered: boolean;
  disabled: boolean;
  onSort: (direction: ExpenseSort["direction"] | null) => void;
  onClearFilter: () => void;
  children: ReactNode;
};

export default function ExpenseColumnHeader({
  label,
  direction,
  filtered,
  disabled,
  onSort,
  onClearFilter,
  children,
}: ExpenseColumnHeaderProps) {
  const [open, setOpen] = useState(false);
  const SortIcon =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ArrowUpDown;

  const changeSort = (value: ExpenseSort["direction"] | null) => {
    onSort(value);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="ghost" size="sm" />}
        disabled={disabled}
        aria-label={`Opções de ${label}${filtered ? ", filtro ativo" : ""}`}
        className={cn(
          "-ml-2 cursor-pointer",
          (direction || filtered) && "bg-muted"
        )}
      >
        {label}
        <SortIcon aria-hidden="true" />
        {filtered && <Filter aria-hidden="true" />}
      </PopoverTrigger>
      <PopoverContent align="start" className="max-w-[calc(100vw-2rem)]">
        <PopoverHeader>
          <PopoverTitle>{label}</PopoverTitle>
        </PopoverHeader>
        <div className="flex flex-col gap-1">
          <Button
            variant="ghost"
            className="justify-start"
            disabled={disabled}
            aria-pressed={direction === "asc"}
            onClick={() => changeSort("asc")}
          >
            <ArrowUp aria-hidden="true" />
            Crescente
          </Button>
          <Button
            variant="ghost"
            className="justify-start"
            disabled={disabled}
            aria-pressed={direction === "desc"}
            onClick={() => changeSort("desc")}
          >
            <ArrowDown aria-hidden="true" />
            Decrescente
          </Button>
          <Button
            variant="ghost"
            className="justify-start"
            disabled={disabled || !direction}
            onClick={() => changeSort(null)}
          >
            Limpar ordenação
          </Button>
        </div>
        <fieldset
          className="flex min-w-0 flex-col gap-3 border-t border-border pt-3"
          disabled={disabled}
        >
          <legend className="sr-only">Filtrar {label}</legend>
          {children}
          <Button
            variant="outline"
            disabled={disabled || !filtered}
            onClick={onClearFilter}
          >
            Limpar filtro
          </Button>
        </fieldset>
      </PopoverContent>
    </Popover>
  );
}
