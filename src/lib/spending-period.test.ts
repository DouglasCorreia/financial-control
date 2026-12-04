import { getSpendingPeriod } from "./spending-period";

describe("getSpendingPeriod", () => {
  it.each([
    ["calendar-month", new Date(2028, 1, 29), "2028-02-01", "2028-03-01"],
    ["calendar-month", new Date(2027, 0, 1), "2027-01-01", "2027-02-01"],
    [
      "fifth-business-day",
      new Date(2026, 11, 6, 23, 59),
      "2026-11-06",
      "2026-12-07",
    ],
    ["fifth-business-day", new Date(2026, 11, 7), "2026-12-07", "2027-01-07"],
    ["fifth-business-day", new Date(2027, 0, 1), "2026-12-07", "2027-01-07"],
    ["last-business-day", new Date(2026, 9, 29), "2026-09-30", "2026-10-30"],
    ["last-business-day", new Date(2026, 9, 30), "2026-10-30", "2026-11-30"],
    ["last-business-day", new Date(2028, 1, 29), "2028-02-29", "2028-03-31"],
  ] as const)(
    "calculates %s for %s",
    (option, reference, start, endExclusive) => {
      expect(getSpendingPeriod(option, reference)).toEqual({
        start,
        endExclusive,
      });
    }
  );
});
