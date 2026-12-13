import { act, useLayoutEffect, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ToastProvider } from "@/components/ui/toast";
import Dashboard from "@/pages/dashboard/Dashboard";
import ExpenseDialog from "@/pages/expenses/components/ExpenseDialog";
import { useFinancialStore } from "@/stores/useFinancialStore";
import type { Expense } from "@/types";
import Budget from "./Budget";

jest.mock("@/services/supabase", () => ({ supabase: {} }));
jest.mock("@/stores/useAuthStore", () => {
  const state = { user: { id: "test-user" } };
  return {
    useAuthStore: (selector: (value: typeof state) => unknown) =>
      selector(state),
  };
});
jest.mock("react-router-dom", () => ({ Link: () => null }));
jest.mock("recharts", () => ({
  BarChart: ({ data }: { data: unknown }) => (
    <output data-chart="annual">{JSON.stringify(data)}</output>
  ),
  PieChart: ({ children }: { children: ReactNode }) => children,
  ResponsiveContainer: ({ children }: { children: ReactNode }) => children,
  Pie: ({ data }: { data: unknown }) => (
    <output data-chart="pie">{JSON.stringify(data)}</output>
  ),
  Legend: () => null,
  Tooltip: () => null,
}));

const store = useFinancialStore.getState;
const preferenceKey = "financial-control-spending-period:test-user";
const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const expense = (data_gasto: string, valor: number): Expense => ({
  id: data_gasto,
  user_id: "test-user",
  nome: "Despesa",
  categoria_id: null,
  descricao: null,
  valor,
  data_gasto,
  status_pagamento: "a_pagar",
  created_at: null,
});

describe("spending period in the financial pages", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() =>
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  );

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 6, 23, 59));
    localStorage.clear();
    store().setActiveUserId("test-user");
    jest.spyOn(store(), "loadSalary").mockResolvedValue(undefined);
    jest.spyOn(store(), "loadCategories").mockResolvedValue(undefined);
    jest.spyOn(store(), "loadExpenses").mockResolvedValue(undefined);
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
    store().setActiveUserId(null);
    useFinancialStore.setState(useFinancialStore.getInitialState(), true);
    jest.useRealTimers();
  });

  const chooseFifthBusinessDay = () => {
    const select = container.querySelector<HTMLSelectElement>("select");
    expect(select).not.toBeNull();
    if (!select) throw new Error("Seletor de período ausente");
    act(() => {
      select.value = "fifth-business-day";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return select;
  };

  const getSavePeriodButton = () => {
    const button = container.querySelector<HTMLButtonElement>(
      '[aria-labelledby="spending-period-title"] button[type="submit"]'
    );
    if (!button) throw new Error("Botão para salvar o período ausente");
    return button;
  };

  const notifications = () =>
    document.querySelector('[aria-label="Notificações"]');

  const renderBudget = () =>
    act(() =>
      root.render(
        <ToastProvider>
          <Budget />
        </ToastProvider>
      )
    );

  const renderDashboardWithCategories = (count: number) => {
    const categories = Array.from({ length: count }, (_, index) => ({
      id: `category-${index + 1}`,
      user_id: "test-user",
      nome: `Categoria ${index + 1}`,
      cor: "#16a34a",
      created_at: null,
    }));

    act(() => {
      useFinancialStore.setState({
        categories,
        expenses: categories.map((category, index) => ({
          ...expense("2026-12-04", index + 1),
          id: `expense-${index + 1}`,
          categoria_id: category.id,
        })),
      });
      root.render(<Dashboard />);
    });
  };

  it("shows the ten highest category totals and expands the list in place", () => {
    renderDashboardWithCategories(12);

    const list = container.querySelector("#category-expenses-list");
    expect(list?.children).toHaveLength(10);
    expect(list?.firstElementChild?.textContent).toContain("Categoria 12");
    expect(list?.lastElementChild?.textContent).toContain("Categoria 3");

    const toggle = container.querySelector<HTMLButtonElement>(
      'button[aria-controls="category-expenses-list"]'
    );
    expect(toggle?.textContent).toBe("Ver todos");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    act(() => toggle?.click());
    expect(list?.children).toHaveLength(12);
    expect(list?.lastElementChild?.textContent).toContain(currency.format(1));
    expect(toggle?.textContent).toBe("Ver menos");
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");

    act(() => toggle?.click());
    expect(list?.children).toHaveLength(10);
  });

  it("shows all ten categories without an expansion button when the preview is complete", () => {
    renderDashboardWithCategories(10);

    expect(
      container.querySelector("#category-expenses-list")?.children
    ).toHaveLength(10);
    expect(
      container.querySelector('button[aria-controls="category-expenses-list"]')
    ).toBeNull();
  });

  it("applies the saved option without a salary and updates the dashboard at midnight", () => {
    renderBudget();
    expect(getSavePeriodButton().disabled).toBe(true);
    expect(chooseFifthBusinessDay().value).toBe("fifth-business-day");
    expect(localStorage.getItem(preferenceKey)).toBeNull();
    expect(store().spendingPeriod).toBe("calendar-month");
    const periodNote = container.querySelector('[role="note"]');
    expect(periodNote?.getAttribute("aria-live")).toBe("polite");
    expect(periodNote?.textContent).toBe(
      "Prévia do período 06/11/2026 a 06/12/2026"
    );

    act(() => getSavePeriodButton().click());
    expect(localStorage.getItem(preferenceKey)).toBe("fifth-business-day");
    expect(periodNote?.textContent).toBe(
      "Período atual 06/11/2026 a 06/12/2026"
    );
    expect(notifications()?.textContent).toContain("Período salvo.");

    act(() => {
      useFinancialStore.setState({
        salary: {
          id: "salary",
          user_id: "test-user",
          valor: 500,
          created_at: null,
        },
        expenses: [
          expense("2026-11-05", 10),
          expense("2026-11-06", 20),
          expense("2026-12-04", 30),
          expense("2026-12-07", 80),
          expense("2027-01-06", 40),
          expense("2027-01-07", 15),
        ],
      });
      root.render(<Dashboard />);
    });

    const expectDashboard = (
      period: string,
      spent: number,
      remaining: number
    ) => {
      expect(container.querySelector("header")?.textContent).toContain(period);
      expect(container.textContent).toContain(currency.format(spent));
      expect(container.textContent).toContain(currency.format(remaining));
      const categoryRow = container.querySelector("#category-expenses-list li");
      expect(categoryRow?.textContent).toContain("Sem categoria");
      expect(categoryRow?.textContent).toContain(currency.format(spent));
      const pieCharts = container.querySelectorAll('[data-chart="pie"]');
      expect(pieCharts).toHaveLength(1);
      const [comparedToSalary] = pieCharts;
      expect(JSON.parse(comparedToSalary.textContent ?? "")).toEqual([
        { name: "Gasto", value: spent },
        { name: "Disponível", value: remaining },
      ]);
      expect(container.textContent).toContain("Gastos por mês civil");
      const annualData = JSON.parse(
        container.querySelector('[data-chart="annual"]')?.textContent ?? ""
      );
      expect(annualData.slice(10)).toEqual([
        { month: "Nov", currentYear: 30 },
        { month: "Dez", currentYear: 110 },
      ]);
    };

    expectDashboard("06/11/2026 a 06/12/2026", 50, 450);
    act(() => jest.advanceTimersByTime(60_000));
    expectDashboard("07/12/2026 a 06/01/2027", 120, 380);
  });

  it("keeps the saved period and allows a retry after a failed save", () => {
    const storageWrite = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Full", "QuotaExceededError");
      });
    renderBudget();

    const select = chooseFifthBusinessDay();
    act(() => getSavePeriodButton().click());
    expect(
      notifications()?.querySelector('[data-type="error"]')?.textContent
    ).toContain("Não foi possível salvar");
    expect(store().spendingPeriod).toBe("calendar-month");
    expect(localStorage.getItem(preferenceKey)).toBeNull();
    expect(select.value).toBe("fifth-business-day");

    storageWrite.mockRestore();
    act(() => getSavePeriodButton().click());
    expect(localStorage.getItem(preferenceKey)).toBe("fifth-business-day");
    expect(
      notifications()?.querySelector('[data-type="success"]')?.textContent
    ).toContain("Período salvo.");
  });

  it("only confirms a salary after a successful save", async () => {
    const save = jest
      .spyOn(store(), "saveSalary")
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    useFinancialStore.setState({
      salary: {
        id: "salary",
        user_id: "test-user",
        valor: 500,
        created_at: null,
      },
    });
    renderBudget();

    const salary = container.querySelector<HTMLInputElement>("#salario");
    const form = salary?.form;
    expect(form).not.toBeNull();
    await act(async () => {
      form?.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
    });
    expect(
      notifications()?.querySelector('[data-type="error"]')?.textContent
    ).toContain("Não foi possível salvar o salário");
    expect(notifications()?.querySelector('[data-type="success"]')).toBeNull();
    expect(salary?.value).toBe("R$ 500,00");

    await act(async () => {
      form?.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
    });
    expect(save).toHaveBeenLastCalledWith("test-user", 500);
    expect(
      notifications()?.querySelector('[data-type="success"]')?.textContent
    ).toBe("Salário salvo.");
  });

  it("shows unavailable dashboard data without presenting failed values as zero", () => {
    useFinancialStore.setState({
      loadStatus: { salary: "ready", categories: "ready", expenses: "error" },
      salary: {
        id: "salary",
        user_id: "test-user",
        valor: 500,
        created_at: null,
      },
    });
    act(() => root.render(<Dashboard />));
    expect(container.textContent).toContain(currency.format(500));
    expect(container.textContent).toContain("Dados indisponíveis.");
    expect(container.textContent).not.toContain(currency.format(0));
    expect(container.textContent).not.toContain(
      "Nenhum gasto registrado neste período."
    );
    expect(container.querySelector('[data-chart="annual"]')).toBeNull();
  });

  it("uses the new cycle when the local day changes during mounting", () => {
    store().saveSpendingPeriod("test-user", "fifth-business-day");
    jest.setSystemTime(new Date(2026, 11, 6, 23, 59, 59, 999));

    function AdvanceClockOnMount() {
      useLayoutEffect(() => jest.setSystemTime(new Date(2026, 11, 7)), []);
      return null;
    }

    act(() =>
      root.render(
        <>
          <ToastProvider>
            <Budget />
          </ToastProvider>
          <AdvanceClockOnMount />
        </>
      )
    );

    expect(container.textContent).toContain("07/12/2026 a 06/01/2027");
  });

  it("prefills a new expense with the local day when UTC already shows tomorrow", async () => {
    jest
      .spyOn(Date.prototype, "toISOString")
      .mockReturnValue("2026-12-07T02:59:00.000Z");

    await act(async () =>
      root.render(
        <ExpenseDialog
          open
          onOpenChange={() => undefined}
          categories={[]}
          isLoading={false}
          isActionLoading={false}
          onSubmit={async () => true}
        />
      )
    );

    expect(
      document.querySelector<HTMLInputElement>('input[type="date"]')?.value
    ).toBe("2026-12-06");
  });
});
