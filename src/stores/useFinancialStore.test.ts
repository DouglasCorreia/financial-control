import { useFinancialStore } from "./useFinancialStore";

jest.mock("@/services/supabase", () => ({ supabase: { from: jest.fn() } }));

const store = useFinancialStore.getState;
const { supabase } = jest.requireMock<{ supabase: { from: jest.Mock } }>(
  "@/services/supabase"
);
const profilePreference = (spending_period: string) => ({
  data: { spending_period },
  error: null,
});

function profileQuery() {
  const query = {
    select: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn(),
  };
  supabase.from.mockReturnValue(query);
  return query;
}

beforeEach(() => {
  store().setActiveUserId(null);
  localStorage.clear();
  supabase.from.mockReset();
});

afterEach(() => jest.restoreAllMocks());

it("saves the preference on the profile and restores it for the matching account", async () => {
  const query = profileQuery();
  query.single.mockResolvedValueOnce(profilePreference("calendar-month"));
  store().setActiveUserId("account-a");
  await store().loadSpendingPeriod("account-a");
  expect(supabase.from).toHaveBeenLastCalledWith("profiles");
  expect(query.select).toHaveBeenLastCalledWith("spending_period");
  expect(query.eq).toHaveBeenLastCalledWith("id", "account-a");
  expect(store().spendingPeriod).toBe("calendar-month");

  query.single.mockResolvedValueOnce(profilePreference("fifth-business-day"));
  await expect(
    store().saveSpendingPeriod("account-a", "fifth-business-day")
  ).resolves.toBe(true);
  expect(query.update).toHaveBeenCalledWith({
    spending_period: "fifth-business-day",
  });
  expect(query.eq).toHaveBeenLastCalledWith("id", "account-a");
  expect(store().spendingPeriod).toBe("fifth-business-day");

  store().setActiveUserId("account-b");
  expect(store().spendingPeriod).toBeNull();
  query.single.mockResolvedValueOnce(profilePreference("last-business-day"));
  await store().loadSpendingPeriod("account-b");
  expect(query.eq).toHaveBeenLastCalledWith("id", "account-b");
  expect(store().spendingPeriod).toBe("last-business-day");

  store().setActiveUserId(null);
  expect(store().spendingPeriod).toBeNull();
  store().setActiveUserId("account-a");
  query.single.mockResolvedValueOnce(profilePreference("fifth-business-day"));
  await store().loadSpendingPeriod("account-a");
  expect(store().spendingPeriod).toBe("fifth-business-day");
});

it("ignores a browser preference and allows a retry after invalid or failed profile reads", async () => {
  localStorage.setItem(
    "financial-control-spending-period:account-a",
    "last-business-day"
  );
  const query = profileQuery();
  query.single
    .mockResolvedValueOnce(profilePreference("unknown-option"))
    .mockResolvedValueOnce({ data: null, error: { message: "Request failed" } })
    .mockResolvedValueOnce(profilePreference("fifth-business-day"));
  store().setActiveUserId("account-a");
  expect(store().spendingPeriod).toBeNull();

  await store().loadSpendingPeriod("account-a");
  expect(store().loadStatus.spendingPeriod).toBe("error");
  expect(store().spendingPeriod).toBeNull();

  await store().loadSpendingPeriod("account-a");
  expect(store().loadStatus.spendingPeriod).toBe("error");

  await store().loadSpendingPeriod("account-a");
  expect(store().loadStatus.spendingPeriod).toBe("ready");
  expect(store().spendingPeriod).toBe("fifth-business-day");
});

it("preserves the preference after a failed write and ignores old saves on account changes", async () => {
  const query = profileQuery();
  query.single
    .mockResolvedValueOnce(profilePreference("fifth-business-day"))
    .mockResolvedValueOnce({ data: null, error: null });
  store().setActiveUserId("account-a");
  await store().loadSpendingPeriod("account-a");
  await expect(
    store().saveSpendingPeriod("account-b", "last-business-day")
  ).resolves.toBe(false);
  expect(query.update).not.toHaveBeenCalled();
  await expect(
    store().saveSpendingPeriod("account-a", "last-business-day")
  ).resolves.toBe(false);
  expect(store().spendingPeriod).toBe("fifth-business-day");
  expect(store().isSavingSpendingPeriod).toBe(false);

  let finishSave = () => {};
  query.single.mockReturnValueOnce(
    new Promise((resolve) => {
      finishSave = () => resolve(profilePreference("last-business-day"));
    })
  );
  const save = store().saveSpendingPeriod("account-a", "last-business-day");
  expect(store().isSavingSpendingPeriod).toBe(true);
  await expect(
    store().saveSpendingPeriod("account-a", "calendar-month")
  ).resolves.toBe(false);
  expect(query.update).toHaveBeenCalledTimes(2);

  store().setActiveUserId("account-b");
  store().setActiveUserId("account-a");
  finishSave();
  await expect(save).resolves.toBe(false);
  expect(store().spendingPeriod).toBeNull();
  expect(store().isSavingSpendingPeriod).toBe(false);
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
    spendingPeriod: "idle",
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
