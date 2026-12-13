import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ToastProvider } from "@/components/ui/toast";
import { useFinancialStore } from "@/stores/useFinancialStore";
import type { FinancialStore } from "@/types";
import Categories from "./Categories";

jest.mock("@/stores/useAuthStore", () => {
  const user = { id: "user-test" };
  return {
    useAuthStore: (selector: (state: { user: typeof user }) => unknown) =>
      selector({ user }),
  };
});
jest.mock("@/stores/useFinancialStore", () => ({
  useFinancialStore: jest.fn(),
}));

describe("Categories table", () => {
  let container: HTMLDivElement;
  let root: Root;
  const state: Pick<
    FinancialStore,
    | "categories"
    | "loadCategories"
    | "createCategory"
    | "updateCategory"
    | "deleteCategory"
    | "loadStatus"
  > = {
    categories: [],
    loadCategories: jest.fn(),
    createCategory: jest.fn(),
    updateCategory: jest.fn(),
    deleteCategory: jest.fn().mockResolvedValue(true),
    loadStatus: {
      salary: "idle",
      categories: "ready",
      expenses: "idle",
      spendingPeriod: "idle",
    },
  };

  beforeAll(() =>
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  );
  beforeEach(() => {
    state.categories = [
      {
        id: "transport",
        user_id: "user-test",
        nome: "Transporte",
        cor: "#2563eb",
        created_at: null,
      },
      {
        id: "food",
        user_id: "user-test",
        nome: "Alimentação",
        cor: null,
        created_at: null,
      },
    ];
    jest
      .mocked(useFinancialStore)
      .mockImplementation((selector) => selector(state as FinancialStore));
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
          <Categories />
        </ToastProvider>
      )
    );
  const clickAction = async (label: string) => {
    const button = container.querySelector<HTMLButtonElement>(
      `button[aria-label="${label}"]`
    );
    expect(button).not.toBeNull();
    await act(async () => button?.click());
  };

  it("lists categories in their original order with configured and neutral tags", () => {
    render();

    expect(container.querySelector("h2")?.textContent).toBe(
      "Listagem de categorias"
    );
    const headings = container.querySelectorAll("thead th");
    expect(Array.from(headings, (heading) => heading.textContent)).toEqual([
      "Nome",
      "Ações",
    ]);
    const tags = Array.from(
      container.querySelectorAll<HTMLElement>("tbody tr td:first-child span")
    );
    expect(tags.map((tag) => tag.textContent)).toEqual([
      "Transporte",
      "Alimentação",
    ]);
    expect(tags[0].style.color).toBe("rgb(37, 99, 235)");
    expect(tags[1].style.color).toBe("");
    expect(tags[1].classList.contains("bg-muted")).toBe(true);
  });

  it("shows the categories empty state", () => {
    state.categories = [];
    render();

    expect(container.textContent).toContain("Nenhuma categoria cadastrada.");
    expect(container.querySelector("table")).toBeNull();
  });

  it("opens the editor for the selected category", async () => {
    render();
    await clickAction("Editar Alimentação");

    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.textContent).toContain("Editar categoria");
    expect(
      dialog?.querySelector<HTMLInputElement>("#category-name")?.value
    ).toBe("Alimentação");
  });

  it("confirms and deletes the selected category", async () => {
    render();
    await clickAction("Excluir Transporte");

    const dialog = document.querySelector('[role="alertdialog"]');
    expect(dialog?.textContent).toContain('A categoria "Transporte"');
    expect(state.deleteCategory).not.toHaveBeenCalled();
    const confirm = Array.from(
      dialog?.querySelectorAll<HTMLButtonElement>("button") ?? []
    ).find((button) => button.textContent === "Excluir");
    expect(confirm).toBeDefined();
    await act(async () => confirm?.click());
    expect(state.deleteCategory).toHaveBeenCalledWith("transport");
    expect(
      document.querySelector('[aria-label="Notificações"]')?.textContent
    ).toContain("Categoria excluída.");
  });
});
