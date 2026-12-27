import type { Category, Expense } from "@/types";
import {
  matchesColumnFilters,
  sortExpenses,
  type ExpenseColumnFilters,
  type ExpenseSortColumn,
} from "./expense-table-utils";

const base: Expense = {
  id: "one",
  user_id: "user",
  nome: "Água",
  descricao: null,
  valor: 9,
  data_gasto: "2026-12-01",
  categoria_id: "z",
  status_pagamento: "pago",
  tipo_despesa: "variavel",
  grupo_parcelamento_id: null,
  numero_parcela: 1,
  total_parcelas: 1,
  created_at: null,
};
const other: Expense = {
  ...base,
  id: "two",
  nome: "energia",
  valor: 100,
  data_gasto: "2026-11-30",
  categoria_id: "a",
  status_pagamento: "atrasado",
};
const categories = new Map<string, Category>([
  [
    "z",
    { id: "z", user_id: "user", nome: "Água", cor: null, created_at: null },
  ],
  ["a", { id: "a", user_id: "user", nome: "Luz", cor: null, created_at: null }],
]);
const emptyFilters: ExpenseColumnFilters = {
  name: "",
  dateFrom: "",
  dateTo: "",
  minValue: "",
  maxValue: "",
};

describe("expense table ordering and filters", () => {
  it.each<[ExpenseSortColumn, string[]]>([
    ["nome", ["one", "two"]],
    ["status_pagamento", ["two", "one"]],
    ["data_gasto", ["two", "one"]],
    ["categoria_id", ["one", "two"]],
    ["valor", ["one", "two"]],
  ])(
    "orders %s by actual values in both directions without mutating the store array",
    (column, expected) => {
      const expenses = [base, other];
      expect(
        sortExpenses(expenses, { column, direction: "asc" }, categories).map(
          (item) => item.id
        )
      ).toEqual(expected);
      expect(
        sortExpenses(expenses, { column, direction: "desc" }, categories).map(
          (item) => item.id
        )
      ).toEqual([...expected].reverse());
      expect(expenses).toEqual([base, other]);
      expect(sortExpenses(expenses, null, categories)).toEqual(expenses);
    }
  );

  it("sorts missing categories by their displayed fallback and keeps ties stable", () => {
    const missing = { ...base, id: "missing", categoria_id: null };
    const deleted = { ...missing, id: "deleted", categoria_id: "not-found" };
    expect(
      sortExpenses(
        [missing, deleted, base],
        { column: "categoria_id", direction: "asc" },
        categories
      ).map((item) => item.id)
    ).toEqual(["one", "missing", "deleted"]);
  });

  it("matches names without requiring accents or case and trims the query", () => {
    expect(
      matchesColumnFilters(base, { ...emptyFilters, name: " AGUA " })
    ).toBe(true);
    expect(matchesColumnFilters(other, { ...emptyFilters, name: "agua" })).toBe(
      false
    );
  });

  it("combines inclusive date and numeric bounds and handles empty and inverted ranges", () => {
    expect(matchesColumnFilters(base, emptyFilters)).toBe(true);
    const filters = {
      ...emptyFilters,
      dateFrom: "2026-12-01",
      dateTo: "2026-12-01",
      minValue: "9",
      maxValue: "9",
    };
    expect(matchesColumnFilters(base, filters)).toBe(true);
    expect(matchesColumnFilters(other, filters)).toBe(false);
    expect(matchesColumnFilters(base, { ...emptyFilters, maxValue: "0" })).toBe(
      false
    );
    expect(matchesColumnFilters(base, { ...filters, minValue: "10" })).toBe(
      false
    );
    expect(
      matchesColumnFilters(base, { ...filters, dateTo: "2026-11-01" })
    ).toBe(false);
  });
});
