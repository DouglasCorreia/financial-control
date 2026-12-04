import { z } from "zod";

export const spendingPeriodSchema = z.enum([
  "calendar-month",
  "fifth-business-day",
  "last-business-day",
]);

export type SpendingPeriodOption = z.infer<typeof spendingPeriodSchema>;

export const defaultSpendingPeriod: SpendingPeriodOption = "calendar-month";

type SpendingPeriod = {
  start: string;
  endExclusive: string;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export function toLocalDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isWeekday(date: Date): boolean {
  const weekday = date.getDay();
  return weekday >= 1 && weekday <= 5;
}

function getMonthStart(
  option: SpendingPeriodOption,
  year: number,
  month: number
): Date {
  if (option === "last-business-day") {
    const date = new Date(year, month + 1, 0);
    while (!isWeekday(date)) date.setDate(date.getDate() - 1);
    return date;
  }

  const date = new Date(year, month, 1);
  if (option === "fifth-business-day") {
    let weekdays = isWeekday(date) ? 1 : 0;
    while (weekdays < 5) {
      date.setDate(date.getDate() + 1);
      if (isWeekday(date)) weekdays += 1;
    }
  }
  return date;
}

export function getSpendingPeriod(
  option: SpendingPeriodOption,
  reference: Date
): SpendingPeriod {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const start = toLocalDateKey(getMonthStart(option, year, month));

  if (toLocalDateKey(reference) < start) {
    return {
      start: toLocalDateKey(getMonthStart(option, year, month - 1)),
      endExclusive: start,
    };
  }

  return {
    start,
    endExclusive: toLocalDateKey(getMonthStart(option, year, month + 1)),
  };
}

export function formatSpendingPeriod({
  start,
  endExclusive,
}: SpendingPeriod): string {
  const firstDay = new Date(`${start}T00:00:00Z`);
  const lastDay = new Date(`${endExclusive}T00:00:00Z`);
  lastDay.setUTCDate(lastDay.getUTCDate() - 1);

  return `${dateFormatter.format(firstDay)} a ${dateFormatter.format(lastDay)}`;
}
