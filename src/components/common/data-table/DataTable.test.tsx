import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { DataTable, type DataTableColumn } from "./DataTable";

const rows = [
  { id: "b", name: "B" },
  { id: "a", name: "A" },
];
type Row = (typeof rows)[number];

describe("DataTable", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() =>
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  );
  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = (columns: DataTableColumn<Row>[], data = rows) =>
    act(() =>
      root.render(
        <>
          <h2 id="list-title">Listagem</h2>
          <DataTable
            columns={columns}
            rows={data}
            labelledBy="list-title"
            getRowKey={(row) => row.id}
            isRowSelected={(row) => row.id === "a"}
          />
        </>
      )
    );
  const click = async (label: string) => {
    const button = Array.from(document.querySelectorAll("button")).find(
      (item) =>
        item.getAttribute("aria-label") === label ||
        item.textContent?.trim() === label
    );
    expect(button).toBeDefined();
    await act(async () => button?.click());
  };

  it("renders plain columns and the supplied row order and selection", () => {
    render([{ id: "name", label: "Nome", renderCell: (row) => row.name }]);

    expect(
      container.querySelector("table")?.getAttribute("aria-labelledby")
    ).toBe("list-title");
    expect(container.querySelector('th[scope="col"]')?.textContent).toBe(
      "Nome"
    );
    expect(container.querySelector("thead button")).toBeNull();
    expect(
      Array.from(
        container.querySelectorAll("tbody tr"),
        (row) => row.textContent
      )
    ).toEqual(["B", "A"]);
    expect(
      container.querySelector('tr[data-state="selected"]')?.textContent
    ).toBe("A");
  });

  it("shows independent controls on an empty table and calls the supplied callbacks", async () => {
    const onChange = jest.fn();
    const onClear = jest.fn();
    render(
      [
        {
          id: "name",
          label: "Nome",
          renderCell: (row) => row.name,
          filter: {
            active: true,
            content: <input aria-label="Busca" />,
            onClear,
          },
        },
        {
          id: "id",
          label: "Código",
          renderCell: (row) => row.id,
          sort: { direction: "desc", onChange },
        },
      ],
      []
    );

    expect(container.querySelector("tbody tr")).toBeNull();
    expect(
      Array.from(container.querySelectorAll("thead button"), (button) =>
        button.getAttribute("aria-label")
      )
    ).toEqual(["Filtrar Nome, filtro ativo", "Ordenar por Código"]);
    expect(
      container.querySelector('th[aria-sort="descending"]')?.textContent
    ).toBe("Código");
    await click("Filtrar Nome, filtro ativo");
    expect(document.querySelector('input[aria-label="Busca"]')).not.toBeNull();
    await click("Limpar filtro");
    expect(onClear).toHaveBeenCalledTimes(1);
    await click("Filtrar Nome, filtro ativo");

    await click("Ordenar por Código");
    await click("Crescente");
    expect(onChange).toHaveBeenCalledWith("asc");
    await click("Ordenar por Código");
    await click("Limpar ordenação");
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
