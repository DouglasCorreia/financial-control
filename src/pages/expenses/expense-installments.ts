export type ExpenseInstallmentPreview = {
  numero_parcela: number;
  valor: number;
  data_gasto: string;
};

const pad = (value: number) => String(value).padStart(2, "0");

const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const parseDateKey = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month: month - 1, day };
};

const getInstallmentDate = (startDate: string, installmentIndex: number) => {
  const { year, month, day } = parseDateKey(startDate);
  const targetMonth = new Date(year, month + installmentIndex, 1);
  const lastDay = new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth() + 1,
    0
  ).getDate();

  targetMonth.setDate(Math.min(day, lastDay));
  return toDateKey(targetMonth);
};

export function calculateExpenseInstallments(
  total: number,
  quantity: number,
  startDate: string
): ExpenseInstallmentPreview[] {
  if (
    !Number.isFinite(total) ||
    total <= 0 ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return [];
  }

  const totalCents = Math.round(total * 100);
  if (totalCents < quantity) return [];
  const baseCents = Math.floor(totalCents / quantity);
  const remainder = totalCents % quantity;

  return Array.from({ length: quantity }, (_, index) => ({
    numero_parcela: index + 1,
    valor: (baseCents + (index < remainder ? 1 : 0)) / 100,
    data_gasto: getInstallmentDate(startDate, index),
  }));
}
