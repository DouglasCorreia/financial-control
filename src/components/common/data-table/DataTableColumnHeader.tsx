import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type DataTableColumnControls = {
  sort?: {
    direction: "asc" | "desc" | null;
    onChange: (direction: "asc" | "desc" | null) => void;
  };
  filter?: {
    active: boolean;
    content: ReactNode;
    onClear: () => void;
  };
  disabled?: boolean;
};

type DataTableColumnHeaderProps = DataTableColumnControls & { label: string };

export function DataTableColumnHeader({
  label,
  sort,
  filter,
  disabled,
}: DataTableColumnHeaderProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const direction = sort?.direction;
  const SortIcon =
    direction === "asc"
      ? ArrowUp
      : direction === "desc"
        ? ArrowDown
        : ArrowUpDown;

  return (
    <div className="inline-flex items-center gap-0.5 align-middle">
      <span>{label}</span>
      {sort && (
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
          <PopoverContent
            align="start"
            className="w-48 max-w-[calc(100vw-2rem)]"
          >
            <div className="flex flex-col gap-1">
              <Button
                variant="ghost"
                className="justify-start"
                disabled={disabled}
                aria-pressed={direction === "asc"}
                onClick={() => {
                  sort.onChange("asc");
                  setSortOpen(false);
                }}
              >
                <ArrowUp aria-hidden="true" />
                Crescente
              </Button>
              <Button
                variant="ghost"
                className="justify-start"
                disabled={disabled}
                aria-pressed={direction === "desc"}
                onClick={() => {
                  sort.onChange("desc");
                  setSortOpen(false);
                }}
              >
                <ArrowDown aria-hidden="true" />
                Decrescente
              </Button>
              <Button
                variant="ghost"
                className="justify-start"
                disabled={disabled || !direction}
                onClick={() => {
                  sort.onChange(null);
                  setSortOpen(false);
                }}
              >
                Limpar ordenação
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
      {filter && (
        <Popover>
          <PopoverTrigger
            render={<Button variant="ghost" size="icon-xs" />}
            disabled={disabled}
            aria-label={`Filtrar ${label}${filter.active ? ", filtro ativo" : ""}`}
            title={`Filtrar ${label}`}
            className={cn("cursor-pointer", filter.active && "bg-muted")}
          >
            <Filter aria-hidden="true" />
          </PopoverTrigger>
          <PopoverContent align="start" className="max-w-[calc(100vw-2rem)]">
            <fieldset
              className="flex min-w-0 flex-col gap-3"
              disabled={disabled}
            >
              <legend className="sr-only">Filtrar {label}</legend>
              {filter.content}
              <Button
                variant="outline"
                disabled={disabled || !filter.active}
                onClick={filter.onClear}
              >
                Limpar filtro
              </Button>
            </fieldset>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
