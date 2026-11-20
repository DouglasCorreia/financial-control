import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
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
  const [sortOpen, setSortOpen] = useState(false);
  const SortIcon =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ArrowUpDown;

  const changeSort = (value: ExpenseSort["direction"] | null) => {
    onSort(value);
    setSortOpen(false);
  };

  return (
    <div className="inline-flex items-center gap-0.5 align-middle">
      <span>{label}</span>
      <Popover open={sortOpen} onOpenChange={setSortOpen}>
        <PopoverTrigger
          render={<Button variant="ghost" size="icon-xs" />}
          disabled={disabled}
          aria-label={`Ordenar por ${label}`}
          title={`Ordenar por ${label}`}
          className={cn("cursor-pointer", direction && "bg-muted")}
        >
          <SortIcon aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-48 max-w-[calc(100vw-2rem)]">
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
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger
          render={<Button variant="ghost" size="icon-xs" />}
          disabled={disabled}
          aria-label={`Filtrar ${label}${filtered ? ", filtro ativo" : ""}`}
          title={`Filtrar ${label}`}
          className={cn("cursor-pointer", filtered && "bg-muted")}
        >
          <Filter aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="start" className="max-w-[calc(100vw-2rem)]">
          <fieldset className="flex min-w-0 flex-col gap-3" disabled={disabled}>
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
    </div>
  );
}
