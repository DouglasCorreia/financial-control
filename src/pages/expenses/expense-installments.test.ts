import { calculateExpenseInstallments } from "./expense-installments";

describe("calculateExpenseInstallments", () => {
  it("divides an amount evenly", () => {
    expect(calculateExpenseInstallments(100, 2, "2026-01-15")).toEqual([
      { numero_parcela: 1, valor: 50, data_gasto: "2026-01-15" },
      { numero_parcela: 2, valor: 50, data_gasto: "2026-02-15" },
    ]);
  });

  it("distributes remaining cents across the first installments", () => {
    expect(calculateExpenseInstallments(100, 3, "2026-01-15")).toEqual([
      { numero_parcela: 1, valor: 33.34, data_gasto: "2026-01-15" },
      { numero_parcela: 2, valor: 33.33, data_gasto: "2026-02-15" },
      { numero_parcela: 3, valor: 33.33, data_gasto: "2026-03-15" },
    ]);
  });

  it("clamps a day to the last day of shorter months", () => {
    expect(calculateExpenseInstallments(60, 3, "2026-01-31")).toEqual([
      { numero_parcela: 1, valor: 20, data_gasto: "2026-01-31" },
      { numero_parcela: 2, valor: 20, data_gasto: "2026-02-28" },
      { numero_parcela: 3, valor: 20, data_gasto: "2026-03-31" },
    ]);
  });

  it("rejects invalid installment input", () => {
    expect(calculateExpenseInstallments(100, 0, "2026-01-15")).toEqual([]);
    expect(calculateExpenseInstallments(0, 2, "2026-01-15")).toEqual([]);
  });
});
