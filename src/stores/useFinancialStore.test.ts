import { useFinancialStore } from "./useFinancialStore";

jest.mock("@/services/supabase", () => ({ supabase: { from: jest.fn() } }));

const store = useFinancialStore.getState;
const { supabase } = jest.requireMock<{ supabase: { from: jest.Mock } }>(
  "@/services/supabase"
);
const accountA = "financial-control-spending-period:account-a";
const accountB = "financial-control-spending-period:account-b";

beforeEach(() => {
  store().setActiveUserId(null);
  localStorage.clear();
  supabase.from.mockReset();
});

afterEach(() => jest.restoreAllMocks());

it("persists only the chosen option and restores it for the matching account", () => {
  store().setActiveUserId("account-a");
  expect(store().saveSpendingPeriod("account-a", "fifth-business-day")).toBe(
    true
  );
  expect(localStorage.getItem(accountA)).toBe("fifth-business-day");

  store().setActiveUserId("account-b");
  expect(store().spendingPeriod).toBe("calendar-month");
  expect(store().saveSpendingPeriod("account-b", "last-business-day")).toBe(
    true
  );
  expect(localStorage.getItem(accountB)).toBe("last-business-day");

  store().setActiveUserId(null);
  expect(store().spendingPeriod).toBe("calendar-month");
  store().setActiveUserId("account-a");
  expect(store().spendingPeriod).toBe("fifth-business-day");
  store().setActiveUserId("account-b");
  expect(store().spendingPeriod).toBe("last-business-day");
});

it("falls back to the calendar month for invalid or unreadable preferences", () => {
  localStorage.setItem(accountA, "unknown-option");
  store().setActiveUserId("account-a");
  expect(store().spendingPeriod).toBe("calendar-month");

  localStorage.setItem(accountB, "last-business-day");
  jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  store().setActiveUserId("account-b");
  expect(store().spendingPeriod).toBe("calendar-month");
});

it("preserves the active preference after a failed write or a stale account request", () => {
  localStorage.setItem(accountA, "fifth-business-day");
  store().setActiveUserId("account-a");
  expect(store().saveSpendingPeriod("account-b", "last-business-day")).toBe(
    false
  );
  expect(localStorage.getItem(accountB)).toBeNull();

  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  expect(store().saveSpendingPeriod("account-a", "last-business-day")).toBe(
    false
  );
  expect(store().spendingPeriod).toBe("fifth-business-day");
  expect(localStorage.getItem(accountA)).toBe("fifth-business-day");
});

it("deduplicates an in-flight load, tracks independent failures and allows a retry", async () => {
  store().setActiveUserId("account-a");
  const salaryQuery = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
  };
  const expensesQuery = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest
      .fn()
      .mockRejectedValueOnce(new Error("Network failure"))
      .mockResolvedValueOnce({ data: [], error: null }),
  };
  supabase.from.mockImplementation((resource) =>
    resource === "salaries" ? salaryQuery : expensesQuery
  );
  const expenses = store().loadExpenses("account-a");
  const salary = store().loadSalary("account-a");
  expect(store().loadExpenses("account-a")).toBe(expenses);
  expect(store().isLoading).toBe(true);
  await Promise.all([expenses, salary]);

  expect(expensesQuery.order).toHaveBeenCalledTimes(1);
  expect(store().loadStatus).toEqual({
    expenses: "error",
    salary: "ready",
    categories: "idle",
  });
  expect(store().isLoading).toBe(false);

  await store().loadExpenses("account-a");
  expect(expensesQuery.order).toHaveBeenCalledTimes(2);
  expect(store().loadStatus.expenses).toBe("ready");
});

it("discards a response from an earlier session even after returning to the same account", async () => {
  store().setActiveUserId("account-a");
  let failLoad: (error: Error) => void = () => undefined;
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn(
      () =>
        new Promise((_resolve, reject) => {
          failLoad = reject;
        })
    ),
  };
  supabase.from.mockReturnValue(query);
  const oldLoad = store().loadExpenses("account-a");
  await Promise.resolve();
  expect(query.order).toHaveBeenCalledTimes(1);

  store().setActiveUserId("account-b");
  store().setActiveUserId("account-a");
  failLoad(new Error("Old request"));
  await oldLoad;

  expect(store().loadStatus.expenses).toBe("idle");
  expect(store().error).toBeNull();
});
