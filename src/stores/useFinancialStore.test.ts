import { useFinancialStore } from "./useFinancialStore";

jest.mock("@/services/supabase", () => ({ supabase: {} }));

const store = useFinancialStore.getState;
const accountA = "financial-control-spending-period:account-a";
const accountB = "financial-control-spending-period:account-b";

beforeEach(() => {
  store().setActiveUserId(null);
  localStorage.clear();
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
