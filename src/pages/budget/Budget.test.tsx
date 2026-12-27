import { act, useLayoutEffect, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ToastProvider } from "@/components/ui/toast";
import Dashboard from "@/pages/dashboard/Dashboard";
import ExpenseDialog from "@/pages/expenses/components/ExpenseDialog";
import { useFinancialStore } from "@/stores/useFinancialStore";
import AppLayout from "@/layouts/AppLayout";
import type { Expense } from "@/types";
import Budget from "./Budget";

jest.mock("@/services/supabase", () => ({ supabase: { from: jest.fn() } }));
jest.mock("@/components/layout/header/AppHeader", () => () => null);
jest.mock("@/stores/useAuthStore", () => {
  const state = { user: { id: "test-user" } };
  return {
    useAuthStore: Object.assign(
      (selector: (value: typeof state) => unknown) => selector(state),
      { getState: () => state }
    ),
  };
});
jest.mock("react-router-dom", () => ({ Link: () => null, Outlet: jest.fn() }));
jest.mock("recharts", () => ({
  BarChart: ({ data, children }: { data: unknown; children: ReactNode }) => (
    <div>
      <output data-chart="annual">{JSON.stringify(data)}</output>
      {children}
    </div>
  ),
  Bar: ({ dataKey, name }: { dataKey: string; name: string }) => (
    <span data-series={dataKey}>{name}</span>
  ),
  CartesianGrid: () => null,
  ResponsiveContainer: ({ children }: { children: ReactNode }) => children,
  Legend: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

const store = useFinancialStore.getState;
const { supabase } = jest.requireMock<{ supabase: { from: jest.Mock } }>(
  "@/services/supabase"
);
const { Outlet } = jest.requireMock<{ Outlet: jest.Mock }>("react-router-dom");

function profileQuery() {
  const query = {
    update: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn(),
  };
  supabase.from.mockReturnValue(query);
  return query;
}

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
  tipo_despesa: "variavel",
  grupo_parcelamento_id: null,
  numero_parcela: 1,
  total_parcelas: 1,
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
    supabase.from.mockReset();
    Outlet.mockReset();
    store().setActiveUserId("test-user");
    useFinancialStore.setState({
      spendingPeriod: "calendar-month",
      loadStatus: { ...store().loadStatus, spendingPeriod: "ready" },
    });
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

  const recentExpensesCard = () =>
    container.querySelector('[aria-labelledby="recent-expenses-title"]');

  it("shows the five most recent expenses from the account history in order", () => {
    const entry = (
      name: string,
      date: string,
      details: Partial<Expense> = {}
    ): Expense => ({
      ...expense(date, 45.67),
      id: name,
      nome: name,
      ...details,
    });
    useFinancialStore.setState({
      loadStatus: { ...store().loadStatus, expenses: "ready" },
      expenses: [
        entry("Mais antigo", "2025-10-03"),
        entry("Sem data de registro", "2026-11-28"),
        entry("Data inválida", "2026-11-31"),
        entry("Gasto futuro", "2026-12-07"),
        entry("Segundo identificador", "2026-11-28", {
          id: "b",
          created_at: "2026-11-30T10:00:00Z",
        }),
        entry("De hoje", "2026-12-06", { status_pagamento: "atrasado" }),
        entry("Outra conta", "2026-12-06", { user_id: "another-user" }),
        entry("Registro mais recente", "2026-11-28", {
          created_at: "2026-11-30T08:15:00-03:00",
          status_pagamento: "pago",
        }),
        entry("Anterior", "2026-11-12"),
        entry("Primeiro identificador", "2026-11-28", {
          id: "a",
          created_at: "2026-11-30T10:00:00Z",
        }),
      ],
    });
    act(() => root.render(<Dashboard />));

    const titles = Array.from(
      container.querySelectorAll('[data-slot="card-title"]'),
      (title) => title.textContent
    );
    expect(titles.slice(2, 5)).toEqual([
      "Saldo restante",
      "Últimos gastos",
      "Gastos por categoria",
    ]);
    const rows = Array.from(recentExpensesCard()?.querySelectorAll("li") ?? []);
    expect(rows.map((row) => row.querySelector("p")?.textContent)).toEqual([
      "De hoje",
      "Registro mais recente",
      "Primeiro identificador",
      "Segundo identificador",
      "Sem data de registro",
    ]);
    expect(rows[1].querySelector("time")?.textContent).toBe("28/11/2026");
    expect(rows[1].querySelector("strong")?.textContent).toBe(
      currency.format(45.67)
    );
  });

  it("shows an empty history until a future expense reaches its date", () => {
    useFinancialStore.setState({ expenses: [expense("2026-12-07", 30)] });
    act(() => root.render(<Dashboard />));

    expect(recentExpensesCard()?.textContent).toContain("Carregando gastos...");
    act(() => {
      useFinancialStore.setState({
        loadStatus: { ...store().loadStatus, expenses: "ready" },
      });
    });
    expect(recentExpensesCard()?.textContent).toContain(
      "Nenhum gasto registrado até hoje."
    );
    act(() => jest.advanceTimersByTime(60_000));
    expect(recentExpensesCard()?.querySelector("time")?.textContent).toBe(
      "07/12/2026"
    );
  });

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

  it("loads the profile preference when entering an authenticated page", async () => {
    const query = profileQuery();
    query.single.mockResolvedValue({
      data: { spending_period: "last-business-day" },
      error: null,
    });
    useFinancialStore.setState({
      spendingPeriod: null,
      loadStatus: { ...store().loadStatus, spendingPeriod: "idle" },
    });
    Outlet.mockReturnValue(<Budget />);

    await act(async () => root.render(<AppLayout />));

    expect(supabase.from).toHaveBeenCalledWith("profiles");
    expect(query.eq).toHaveBeenCalledWith("id", "test-user");
    expect(
      container.querySelector<HTMLSelectElement>("#spending-period")?.value
    ).toBe("last-business-day");
    expect(getSavePeriodButton().disabled).toBe(true);
  });

  it("applies the saved option without a salary and updates the dashboard at midnight", async () => {
    const query = profileQuery();
    let confirmSave = () => {};
    query.single.mockReturnValue(
      new Promise((resolve) => {
        confirmSave = () =>
          resolve({
            data: { spending_period: "fifth-business-day" },
            error: null,
          });
      })
    );
    renderBudget();
    expect(getSavePeriodButton().disabled).toBe(true);
    expect(chooseFifthBusinessDay().value).toBe("fifth-business-day");
    expect(query.update).not.toHaveBeenCalled();
    expect(store().spendingPeriod).toBe("calendar-month");
    const periodNote = container.querySelector('[role="note"]');
    expect(periodNote?.getAttribute("aria-live")).toBe("polite");
    expect(periodNote?.textContent).toBe(
      "Prévia do período 06/11/2026 a 06/12/2026"
    );

    act(() => getSavePeriodButton().click());
    expect(getSavePeriodButton().disabled).toBe(true);
    expect(store().spendingPeriod).toBe("calendar-month");
    expect(notifications()?.querySelector('[data-type="success"]')).toBeNull();
    await act(async () => confirmSave());
    expect(query.update).toHaveBeenCalledWith({
      spending_period: "fifth-business-day",
    });
    expect(store().spendingPeriod).toBe("fifth-business-day");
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
      expect(container.textContent).not.toContain("Salário x gastos");
      expect(container.textContent).toContain(
        "Receitas e despesas por mês civil"
      );
      expect(
        container.querySelector('[data-series="expenses"]')?.textContent
      ).toBe("Despesas");
      expect(
        container.querySelector('[data-series="revenue"]')?.textContent
      ).toBe("Receitas");
      const annualData = JSON.parse(
        container.querySelector('[data-chart="annual"]')?.textContent ?? ""
      );
      expect(annualData).toHaveLength(12);
      expect(annualData[0]).toEqual({
        month: "Jan",
        expenses: 0,
        revenue: 500,
      });
      expect(annualData.slice(10)).toEqual([
        { month: "Nov", expenses: 30, revenue: 500 },
        { month: "Dez", expenses: 110, revenue: 500 },
      ]);
    };

    expectDashboard("06/11/2026 a 06/12/2026", 50, 450);
    act(() => jest.advanceTimersByTime(60_000));
    expectDashboard("07/12/2026 a 06/01/2027", 120, 380);
  });

  it("shows past chart years and follows the new calendar year by default", () => {
    jest.setSystemTime(new Date(2026, 11, 31, 23, 59));
    useFinancialStore.setState({
      salary: {
        id: "salary",
        user_id: "test-user",
        valor: 500,
        created_at: null,
      },
      expenses: [
        expense("2023-12-04", 10),
        expense("2025-12-04", 20),
        expense("2026-12-04", 30),
        expense("2027-01-04", 40),
        expense("2025-12-12", 50),
      ],
    });
    act(() => root.render(<Dashboard />));

    const select = container.querySelector<HTMLSelectElement>(
      "#monthly-chart-year"
    );
    if (!select) throw new Error("Seletor de ano ausente");
    const options = () => Array.from(select.options, (option) => option.value);
    const annualData = () =>
      JSON.parse(
        container.querySelector('[data-chart="annual"]')?.textContent ?? ""
      );
    const chooseYear = (year: string) =>
      act(() => {
        select.value = year;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });

    expect(select.value).toBe("2026");
    expect(options()).toEqual(["2026", "2025", "2023"]);
    expect(annualData()[11]).toEqual({
      month: "Dez",
      expenses: 30,
      revenue: 500,
    });

    chooseYear("2025");
    expect(select.value).toBe("2025");
    expect(annualData()[11]).toEqual({
      month: "Dez",
      expenses: 70,
      revenue: 500,
    });
    expect(container.querySelector("header")?.textContent).toContain(
      "01/12/2026 a 31/12/2026"
    );

    chooseYear("2026");
    act(() => jest.advanceTimersByTime(60_000));
    expect(select.value).toBe("2027");
    expect(options()).toEqual(["2027", "2026", "2025", "2023"]);
    expect(annualData()[0]).toEqual({
      month: "Jan",
      expenses: 40,
      revenue: 500,
    });
  });

  it("keeps the saved period and allows a retry after a failed save", async () => {
    const query = profileQuery();
    query.single
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Request failed" },
      })
      .mockResolvedValueOnce({
        data: { spending_period: "fifth-business-day" },
        error: null,
      });
    renderBudget();

    const select = chooseFifthBusinessDay();
    await act(async () => getSavePeriodButton().click());
    expect(
      notifications()?.querySelector('[data-type="error"]')?.textContent
    ).toContain("Não foi possível salvar");
    expect(store().spendingPeriod).toBe("calendar-month");
    expect(select.value).toBe("fifth-business-day");

    await act(async () => getSavePeriodButton().click());
    expect(store().spendingPeriod).toBe("fifth-business-day");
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
      loadStatus: {
        ...store().loadStatus,
        salary: "ready",
        categories: "ready",
        expenses: "error",
      },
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
    expect(recentExpensesCard()?.textContent).toContain("Dados indisponíveis.");
    expect(recentExpensesCard()?.textContent).not.toContain(
      "Nenhum gasto registrado até hoje."
    );
  });

  it("keeps monthly expenses visible when the salary cannot be loaded", () => {
    useFinancialStore.setState({
      loadStatus: { ...store().loadStatus, salary: "error", expenses: "ready" },
      expenses: [expense("2026-12-04", 30)],
    });
    act(() => root.render(<Dashboard />));

    expect(container.textContent).toContain("Receita indisponível.");
    const annualData = JSON.parse(
      container.querySelector('[data-chart="annual"]')?.textContent ?? ""
    );
    expect(annualData[11]).toEqual({
      month: "Dez",
      expenses: 30,
      revenue: null,
    });
  });

  it("keeps cycle totals unavailable when the period fails to load and restores them on retry", async () => {
    const query = profileQuery();
    query.single.mockResolvedValue({
      data: { spending_period: "fifth-business-day" },
      error: null,
    });
    useFinancialStore.setState({
      spendingPeriod: null,
      loadStatus: {
        ...store().loadStatus,
        spendingPeriod: "error",
        expenses: "ready",
      },
      expenses: [expense("2026-11-06", 20), expense("2026-12-04", 30)],
    });
    act(() => root.render(<Dashboard />));

    expect(container.querySelector("header")?.textContent).toContain(
      "Período de gastos indisponível."
    );
    expect(container.querySelector("#category-expenses-list")).toBeNull();
    expect(container.querySelector('[data-chart="annual"]')).not.toBeNull();
    expect(recentExpensesCard()?.querySelectorAll("li")).toHaveLength(2);

    const retry = container.querySelector<HTMLButtonElement>("header button");
    await act(async () => retry?.click());
    expect(container.querySelector("header")?.textContent).toContain(
      "06/11/2026 a 06/12/2026"
    );
    expect(
      container.querySelector("#category-expenses-list")?.textContent
    ).toContain(currency.format(50));
  });

  it("uses the new cycle when the local day changes during mounting", () => {
    useFinancialStore.setState({ spendingPeriod: "fifth-business-day" });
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
