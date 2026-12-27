import { expenseSchema } from "./expense.schema";

const validExpense = {
  nome: "Internet",
  descricao: "",
  valor: 100,
  data_gasto: "2026-01-15",
  categoria_id: "category-id",
  status_pagamento: "a_pagar" as const,
  tipo_despesa: "variavel" as const,
  total_parcelas: 1,
};

describe("expenseSchema", () => {
  it("accepts fixed and variable expenses up to 60 installments", () => {
    expect(
      expenseSchema.safeParse({
        ...validExpense,
        tipo_despesa: "fixa",
        total_parcelas: 60,
      }).success
    ).toBe(true);
  });

  it("rejects invalid types and installment quantities", () => {
    expect(
      expenseSchema.safeParse({ ...validExpense, tipo_despesa: "recorrente" })
        .success
    ).toBe(false);
    expect(
      expenseSchema.safeParse({ ...validExpense, total_parcelas: 0 }).success
    ).toBe(false);
    expect(
      expenseSchema.safeParse({ ...validExpense, total_parcelas: 61 }).success
    ).toBe(false);
    expect(
      expenseSchema.safeParse({
        ...validExpense,
        valor: 0.01,
        total_parcelas: 2,
      }).success
    ).toBe(false);
  });
});
