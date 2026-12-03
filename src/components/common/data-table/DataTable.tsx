import type { Key, ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableColumnHeader,
  type DataTableColumnControls,
} from "./DataTableColumnHeader";

export type DataTableColumn<T> = DataTableColumnControls & {
  id: string;
  label: string;
  renderCell: (row: T) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
};

type DataTableProps<T> = {
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowKey: (row: T) => Key;
  labelledBy: string;
  tableClassName?: string;
  isRowSelected?: (row: T) => boolean;
};

const ariaSort = { asc: "ascending", desc: "descending" } as const;

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  labelledBy,
  tableClassName,
  isRowSelected,
}: DataTableProps<T>) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
      <Table aria-labelledby={labelledBy} className={tableClassName}>
        <TableHeader>
          <TableRow>
            {columns.map(
              ({ id, label, headerClassName, sort, filter, disabled }) => (
                <TableHead
                  key={id}
                  scope="col"
                  className={headerClassName}
                  aria-sort={
                    sort?.direction ? ariaSort[sort.direction] : undefined
                  }
                >
                  {sort || filter ? (
                    <DataTableColumnHeader
                      label={label}
                      sort={sort}
                      filter={filter}
                      disabled={disabled}
                    />
                  ) : (
                    label
                  )}
                </TableHead>
              )
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={getRowKey(row)}
              data-state={isRowSelected?.(row) ? "selected" : undefined}
            >
              {columns.map(({ id, cellClassName, renderCell }) => (
                <TableCell key={id} className={cellClassName}>
                  {renderCell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
