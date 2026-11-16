import type { Category, Expense } from "@/types";
import { paymentStatuses } from "@/pages/expenses/expense.schema";

export type ExpenseSortColumn =
  "nome" | "status_pagamento" | "data_gasto" | "categoria_id" | "valor";
export type ExpenseSort = {
  column: ExpenseSortColumn;
  direction: "asc" | "desc";
};
export type ExpenseColumnFilters = {
  name: string;
  dateFrom: string;
  dateTo: string;
  minValue: string;
  maxValue: string;
};

const collator = new Intl.Collator("pt-BR", {
  sensitivity: "base",
  numeric: true,
});
const normalizeName = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");

export function matchesColumnFilters(
  expense: Expense,
  filters: ExpenseColumnFilters
) {
  return (
    normalizeName(expense.nome).includes(normalizeName(filters.name.trim())) &&
    (!filters.dateFrom || expense.data_gasto >= filters.dateFrom) &&
    (!filters.dateTo || expense.data_gasto <= filters.dateTo) &&
    (filters.minValue === "" ||
      Number(expense.valor) >= Number(filters.minValue)) &&
    (filters.maxValue === "" ||
      Number(expense.valor) <= Number(filters.maxValue))
  );
}

export function sortExpenses(
  expenses: Expense[],
  sort: ExpenseSort | null,
  categories: Map<string, Category>
): Expense[] {
  if (!sort) return expenses;

  const getTextValue = (expense: Expense) => {
    switch (sort.column) {
      case "categoria_id":
        return (
          categories.get(expense.categoria_id ?? "")?.nome ?? "Sem categoria"
        );
      case "status_pagamento":
        return (
          paymentStatuses.find(
            (status) => status.value === expense.status_pagamento
          )?.label ?? expense.status_pagamento
        );
      case "data_gasto":
        return expense.data_gasto;
      default:
        return expense.nome;
    }
  };

  return [...expenses].sort((first, second) => {
    const comparison =
      sort.column === "valor"
        ? Number(first.valor) - Number(second.valor)
        : collator.compare(getTextValue(first), getTextValue(second));
    return sort.direction === "asc" ? comparison : -comparison;
  });
}
