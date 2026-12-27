import { act, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ToastProvider } from "@/components/ui/toast";
import type { Expense, FinancialStore } from "@/types";
import { useFinancialStore } from "@/stores/useFinancialStore";
import Expenses from "./Expenses";

jest.mock("@/stores/useAuthStore", () => ({
  useAuthStore: (selector: (state: { user: { id: string } }) => unknown) =>
    selector({ user: { id: "user-test" } }),
}));
jest.mock("@/stores/useFinancialStore", () => ({
  useFinancialStore: jest.fn(),
}));
jest.mock("@/pages/expenses/components/ExpenseDialog", () => ({
  __esModule: true,
  default: (
    props: ComponentProps<
      typeof import("@/pages/expenses/components/ExpenseDialog").default
    >
  ) =>
    props.open ? (
      <div
        data-testid="expense-dialog"
        data-edit-id={props.expense?.id}
        data-edit-description={props.expense?.descricao}
        data-duplicate-id={props.initialExpense?.id}
      >
        <button
          onClick={() =>
            void props.onSubmit({
              nome: "Alterada",
              valor: 100,
              data_gasto: "2026-11-20",
              categoria_id: "category-test",
              descricao: "",
              status_pagamento: "a_pagar",
              tipo_despesa: "variavel",
              total_parcelas: 1,
            })
          }
        >
          Salvar teste
        </button>
      </div>
    ) : null,
}));
jest.mock("@/pages/expenses/components/ExpenseAlerts", () => ({
  __esModule: true,
  default: (
    props: ComponentProps<
      typeof import("@/pages/expenses/components/ExpenseAlerts").default
    >
  ) => (
    <>
      {props.expenseToDelete && (
        <button
          data-delete-id={props.expenseToDelete.id}
          onClick={() => void props.onConfirmDelete()}
        >
          Confirmar exclusão
        </button>
      )}
      {props.deleteSelectedOpen && (
        <button onClick={() => void props.onConfirmDeleteSelected()}>
          Confirmar selecionadas
        </button>
      )}
    </>
  ),
}));
jest.mock("@/pages/expenses/components/ExpenseFiltersDialog", () => ({
  __esModule: true,
  default: (
    props: ComponentProps<
      typeof import("@/pages/expenses/components/ExpenseFiltersDialog").default
    >
  ) =>
    props.open ? (
      <>
        <button onClick={() => props.onCategoryChange("category-test")}>
          Filtrar categoria teste
        </button>
        <button onClick={() => props.onPaymentStatusChange("pago")}>
          Filtrar pagas teste
        </button>
        <button onClick={props.onClearFilters}>Limpar teste</button>
      </>
    ) : null,
}));

const firstExpense: Expense = {
  id: "expense-1",
  user_id: "user-test",
  nome: "Combustível",
  valor: 500,
  data_gasto: "2026-11-30",
  status_pagamento: "a_pagar",
  categoria_id: "category-test",
  descricao: "Usado: R$ 100,00",
  tipo_despesa: "variavel",
  grupo_parcelamento_id: null,
  numero_parcela: 1,
  total_parcelas: 1,
  created_at: null,
};
const secondExpense: Expense = {
  ...firstExpense,
  id: "expense-2",
  nome: "Internet",
  valor: 99.9,
  status_pagamento: "pago",
  categoria_id: null,
  descricao: null,
};

describe("Expenses table", () => {
  let container: HTMLDivElement;
  let root: Root;
  let state: FinancialStore;

  beforeAll(() =>
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  );
  beforeEach(() => {
    state = {
      expenses: [firstExpense, secondExpense],
      categories: [
        {
          id: "category-test",
          user_id: "user-test",
          nome: "Carro",
          cor: null,
          created_at: null,
        },
      ],
      salary: null,
      spendingPeriod: "calendar-month",
      isSavingSpendingPeriod: false,
      loadSpendingPeriod: jest.fn(),
      saveSpendingPeriod: jest.fn(),
      selectedMonth: 11,
      selectedYear: 2026,
      isLoading: false,
      error: null,
      loadStatus: {
        salary: "idle",
        categories: "ready",
        expenses: "ready",
        spendingPeriod: "idle",
      },
      setActiveUserId: jest.fn(),
      accountVersion: 1,
      setPeriod: jest.fn(),
      loadExpenses: jest.fn(),
      loadCategories: jest.fn(),
      loadSalary: jest.fn(),
      saveSalary: jest.fn(),
      createCategory: jest.fn(),
      updateCategory: jest.fn(),
      deleteCategory: jest.fn(),
      createExpense: jest.fn().mockResolvedValue(true),
      updateExpense: jest.fn().mockResolvedValue(true),
      deleteExpense: jest.fn().mockResolvedValue(true),
      deleteAllExpenses: jest.fn().mockResolvedValue(true),
    };
    jest
      .mocked(useFinancialStore)
      .mockImplementation((selector) => selector(state));
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.clearAllMocks();
  });

  const render = () =>
    act(() =>
      root.render(
        <ToastProvider>
          <Expenses />
        </ToastProvider>
      )
    );
  const click = (label: string) => {
    const button = Array.from(
      document.querySelectorAll<HTMLButtonElement>("button")
    ).find(
      (element) =>
        element.getAttribute("aria-label") === label ||
        element.textContent?.trim() === label
    );
    expect(button).toBeDefined();
    act(() => button?.click());
  };
  const rows = () => container.querySelectorAll("tbody tr");

  const openSort = async (label: string) => {
    await act(async () => click(`Ordenar por ${label}`));
  };
  const openFilter = async (label: string) => {
    await act(async () => click(`Filtrar ${label}`));
  };
  const fillColumn = async (label: string, value: string) => {
    const input = Array.from(
      document.querySelectorAll<HTMLInputElement>("input")
    ).find((element) => element.getAttribute("aria-label") === label);
    expect(input).toBeDefined();
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set?.call(input, value);
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };

  it("orders all filtered expenses before pagination and resets the page when ordering changes", async () => {
    state.expenses = Array.from({ length: 31 }, (_, index) => ({
      ...firstExpense,
      id: `sort-${index}`,
      nome: `Despesa ${index}`,
      valor: 31 - index,
    }));
    render();
    click("Ir para a página 2");
    await openSort("Valor");
    await act(async () => click("Crescente"));
    expect(rows()).toHaveLength(30);
    expect(rows()[0].textContent).toContain("Despesa 30");
    expect(
      container.querySelector('th[aria-sort="ascending"]')?.textContent
    ).toBe("Valor");
    expect(state.expenses[0].valor).toBe(31);
    await openSort("Valor");
    await act(async () => click("Decrescente"));
    expect(rows()[0].textContent).toContain("Despesa 0");
    await openSort("Nome");
    await act(async () => click("Crescente"));
    expect(
      container.querySelector('th[aria-sort="ascending"]')?.textContent
    ).toBe("Nome");
    expect(
      container.querySelectorAll('th[aria-sort="ascending"]')
    ).toHaveLength(1);
    await openSort("Nome");
    await act(async () => click("Limpar ordenação"));
    expect(
      container.querySelectorAll(
        'th[aria-sort="ascending"], th[aria-sort="descending"]'
      )
    ).toHaveLength(0);
    expect(rows()[0].textContent).toContain("Despesa 0");
  });

  it("keeps column filters available for empty results and clears them from the header", async () => {
    render();
    await openFilter("Nome");
    await fillColumn("Filtrar nome", "não existe");
    expect(rows()).toHaveLength(0);
    expect(container.textContent).toContain(
      "Nenhuma despesa encontrada com os filtros selecionados."
    );
    expect(container.querySelector("thead")).not.toBeNull();
    await act(async () => click("Limpar filtro"));
    expect(rows()).toHaveLength(2);
    await fillColumn("Filtrar nome", "COMBUSTIVEL");
    expect(rows()).toHaveLength(1);
  });

  it("combines date and value ranges from column headers", async () => {
    render();
    await openFilter("Data");
    await fillColumn("Data inicial", "2026-11-30");
    await fillColumn("Data final", "2026-11-30");
    await act(async () => click("Filtrar Data, filtro ativo"));
    await openFilter("Valor");
    await fillColumn("Valor mínimo", "400");
    await fillColumn("Valor máximo", "500");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("Combustível");
  });

  it("combines status and category selections and clears all column filters with the global control", async () => {
    render();
    const selectFilter = async (label: string, value: string) => {
      const select = document.querySelector<HTMLSelectElement>(
        `select[aria-label="${label}"]`
      );
      expect(select).not.toBeNull();
      await act(async () => {
        if (select) select.value = value;
        select?.dispatchEvent(new Event("change", { bubbles: true }));
      });
    };
    await openFilter("Status");
    await selectFilter("Filtrar status", "pago");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("Internet");
    await act(async () => click("Filtrar Status, filtro ativo"));
    await openFilter("Categoria");
    await selectFilter("Filtrar categoria", "uncategorized");
    expect(rows()).toHaveLength(1);
    await selectFilter("Filtrar categoria", "category-test");
    expect(rows()).toHaveLength(0);
    await act(async () => click("Filtrar Categoria, filtro ativo"));
    click("Filtros (2)");
    click("Limpar teste");
    expect(rows()).toHaveLength(2);
    expect(
      container.querySelector('[aria-label$=", filtro ativo"]')
    ).toBeNull();
  });

  it("filters by expense type and installment total", async () => {
    state.expenses = [
      firstExpense,
      {
        ...firstExpense,
        id: "installment-1",
        nome: "Compra parcelada",
        tipo_despesa: "fixa",
        grupo_parcelamento_id: "group-test",
        numero_parcela: 1,
        total_parcelas: 2,
      },
      {
        ...firstExpense,
        id: "installment-2",
        nome: "Compra parcelada",
        tipo_despesa: "fixa",
        grupo_parcelamento_id: "group-test",
        numero_parcela: 2,
        total_parcelas: 2,
      },
    ];
    render();

    await openFilter("Tipo");
    const typeSelect = document.querySelector<HTMLSelectElement>(
      'select[aria-label="Filtrar tipo"]'
    );
    expect(typeSelect).not.toBeNull();
    await act(async () => {
      if (typeSelect) typeSelect.value = "fixa";
      typeSelect?.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(rows()).toHaveLength(2);

    await openFilter("Parcela");
    const installmentSelect = document.querySelector<HTMLSelectElement>(
      'select[aria-label="Filtrar parcela"]'
    );
    expect(installmentSelect).not.toBeNull();
    await act(async () => {
      if (installmentSelect) installmentSelect.value = "2";
      installmentSelect?.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(rows()).toHaveLength(2);
    expect(Array.from(rows(), (row) => row.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("1/2"),
        expect.stringContaining("2/2"),
      ])
    );
  });

  it("keeps sorting and filtering in separate controls in the column headers", async () => {
    render();

    for (const label of ["Nome", "Status", "Data", "Categoria", "Valor"]) {
      const header = Array.from(container.querySelectorAll("th")).find(
        (cell) => cell.textContent === label
      );
      expect(
        Array.from(header?.querySelectorAll("button") ?? [], (button) =>
          button.getAttribute("aria-label")
        )
      ).toEqual([`Ordenar por ${label}`, `Filtrar ${label}`]);
    }

    await openFilter("Categoria");
    const filter = document.querySelector(
      '[data-slot="popover-content"][data-open]'
    );
    expect(
      filter?.querySelector('select[aria-label="Filtrar categoria"]')
    ).not.toBeNull();
    expect(filter?.textContent).toContain("Limpar filtro");
    expect(filter?.textContent).not.toMatch(
      /Crescente|Decrescente|Limpar ordenação/
    );
    await openFilter("Categoria");

    await openSort("Categoria");
    const sort = document.querySelector(
      '[data-slot="popover-content"][data-open]'
    );
    expect(sort?.textContent).toMatch(
      /Crescente.*Decrescente.*Limpar ordenação/
    );
    expect(sort?.querySelector("select")).toBeNull();
    expect(sort?.textContent).not.toContain("Limpar filtro");
  });

  it("shows the listing columns with Brazilian formatting and keeps the description in editing", () => {
    render();
    expect(
      Array.from(
        container.querySelectorAll("thead th"),
        (cell) => cell.textContent
      )
    ).toEqual([
      "Seleção",
      "Nome",
      "Status",
      "Tipo",
      "Parcela",
      "Data",
      "Categoria",
      "Valor",
      "Ações",
    ]);
    expect(rows()).toHaveLength(2);
    const cells = rows()[0].querySelectorAll("td");
    expect(
      Array.from(cells)
        .slice(1, 8)
        .map((cell) => cell.textContent?.replace(/\s/g, " "))
    ).toEqual([
      "Combustível",
      "A pagar",
      "Variável",
      "—",
      "30/11/2026",
      "Carro",
      "R$ 500,00",
    ]);
    expect(rows()[1].querySelectorAll("td")[6].textContent).toBe(
      "Sem categoria"
    );
    expect(cells).toHaveLength(9);
    expect(cells[1].className).toContain("whitespace-nowrap");
    expect(cells[6].className).toContain("whitespace-nowrap");
    expect(container.querySelector("table")?.textContent).not.toContain(
      firstExpense.descricao
    );
    expect(
      container.querySelector('[aria-label="Modo de visualização"]')
    ).toBeNull();
    click("Editar Combustível");
    expect(
      container
        .querySelector('[data-testid="expense-dialog"]')
        ?.getAttribute("data-edit-description")
    ).toBe(firstExpense.descricao);
  });

  it("uses configured category colors and a neutral tag when no color is available", () => {
    const category = state.categories[0];
    state.categories = [
      { ...category, cor: "#2563eb" },
      { ...category, id: "category-no-color", nome: "Internet" },
    ];
    state.expenses = [
      firstExpense,
      { ...secondExpense, categoria_id: "category-no-color" },
      { ...secondExpense, id: "expense-3" },
    ];
    render();

    const categoryTag = (index: number) =>
      rows()[index].querySelector<HTMLElement>("td:nth-child(7) span");

    expect(categoryTag(0)?.textContent).toBe("Carro");
    expect(categoryTag(0)?.style.color).toBe("rgb(37, 99, 235)");
    expect(categoryTag(1)?.textContent).toBe("Internet");
    expect(categoryTag(1)?.style.color).toBe("");
    expect(categoryTag(2)?.textContent).toBe("Sem categoria");
    expect(categoryTag(2)?.style.color).toBe("");
  });

  it.each(["Editar", "Duplicar", "Excluir"])(
    "opens %s for the clicked row",
    (action) => {
      render();
      click(`${action} Internet`);
      if (action === "Excluir") {
        expect(
          container
            .querySelector("[data-delete-id]")
            ?.getAttribute("data-delete-id")
        ).toBe(secondExpense.id);
      } else {
        const attribute =
          action === "Editar" ? "data-edit-id" : "data-duplicate-id";
        expect(
          container
            .querySelector('[data-testid="expense-dialog"]')
            ?.getAttribute(attribute)
        ).toBe(secondExpense.id);
      }
    }
  );

  it("preserves selection across pagination and deletes only selected expenses", async () => {
    state.expenses = Array.from({ length: 31 }, (_, index) => ({
      ...firstExpense,
      id: `expense-${index}`,
      nome: `Despesa ${index}`,
    }));
    render();
    expect(rows()).toHaveLength(30);
    act(() =>
      container
        .querySelector<HTMLInputElement>(
          'input[aria-label="Selecionar Despesa 0 para exclusão"]'
        )
        ?.click()
    );
    click("Ir para a página 2");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("Despesa 30");
    click("Ir para a página 1");
    expect(
      container.querySelector<HTMLInputElement>(
        'input[aria-label="Selecionar Despesa 0 para exclusão"]'
      )?.checked
    ).toBe(true);
    click("Excluir despesas selecionadas");
    await act(async () => click("Confirmar selecionadas"));
    expect(state.deleteExpense).toHaveBeenCalledTimes(1);
    expect(state.deleteExpense).toHaveBeenCalledWith("expense-0");
  });

  it.each([
    ["warning", true, "Despesas excluídas: 1. Ainda selecionadas: 1."],
    ["error", false, "Nenhuma despesa selecionada foi excluída."],
  ])(
    "emits one %s when selected expenses fail to delete",
    async (type, firstDeleted, message) => {
      jest
        .mocked(state.deleteExpense)
        .mockResolvedValueOnce(firstDeleted)
        .mockRejectedValueOnce(new Error("Network failure"));
      render();
      const selects = Array.from(
        container.querySelectorAll<HTMLInputElement>("tbody input")
      );
      act(() => selects.forEach((input) => input.click()));
      click("Excluir despesas selecionadas");
      expect(state.deleteExpense).not.toHaveBeenCalled();
      await act(async () => click("Confirmar selecionadas"));

      const notices = document.querySelectorAll(
        `[aria-label="Notificações"] > [data-type="${type}"]`
      );
      expect(notices).toHaveLength(1);
      expect(notices[0].textContent).toContain(message);
      expect(selects[0].checked).toBe(!firstDeleted);
      expect(selects[1].checked).toBe(true);
    }
  );

  it("lists expenses without the spending summary and preserves filtering", async () => {
    state.expenses = [
      firstExpense,
      { ...secondExpense, data_gasto: "2026-10-20" },
    ];
    render();
    expect(container.textContent).not.toContain("Resumo dos gastos");
    expect(container.textContent).not.toContain("Todos os meses");
    expect(rows()).toHaveLength(2);
    click("Filtros (0)");
    click("Filtrar categoria teste");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("Combustível");
    click("Filtrar pagas teste");
    expect(container.textContent).toContain(
      "Nenhuma despesa encontrada com os filtros selecionados."
    );
    click("Limpar teste");
    await openFilter("Data");
    await fillColumn("Data inicial", "2026-10-01");
    await fillColumn("Data final", "2026-10-31");
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain("Internet");
  });

  it("blocks row actions and selection while an operation is pending", async () => {
    let finish: ((value: boolean) => void) | undefined;
    jest.mocked(state.deleteExpense).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    render();
    click("Excluir Internet");
    await act(async () => click("Confirmar exclusão"));
    expect(
      Array.from(
        container.querySelectorAll<HTMLButtonElement>("tbody button")
      ).every((button) => button.disabled)
    ).toBe(true);
    expect(
      Array.from(
        container.querySelectorAll<HTMLInputElement>("tbody input")
      ).every((input) => input.disabled)
    ).toBe(true);
    expect(
      Array.from(
        container.querySelectorAll<HTMLButtonElement>("thead button")
      ).every((button) => button.disabled)
    ).toBe(true);
    await act(async () => finish?.(true));
    expect(
      container.querySelector<HTMLButtonElement>("tbody button")?.disabled
    ).toBe(false);
  });

  it("keeps loading, error and no-expenses states", () => {
    state.expenses = [];
    render();
    expect(container.textContent).toContain("Nenhuma despesa cadastrada.");
    state.loadStatus.expenses = "error";
    render();
    expect(container.textContent).not.toContain("Nenhuma despesa cadastrada.");
    expect(container.textContent).toContain(
      "A lista de despesas está indisponível."
    );
    state.loadStatus.expenses = "loading";
    render();
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });
});
