import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Copy, Filter, Pencil, Plus, Trash2 } from "lucide-react";

import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/useToast";
import { useFinancialStore } from "@/stores/useFinancialStore";
import type { Expense, ExpenseUpdateInput } from "@/types";
import type { ExpenseFormData } from "@/pages/expenses/expense.schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Card, CardContent } from "@/components/ui/card";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/common/data-table/DataTable";
import ExpenseAlerts from "@/pages/expenses/components/ExpenseAlerts";
import ExpenseDialog from "@/pages/expenses/components/ExpenseDialog";
import ExpenseFiltersDialog from "@/pages/expenses/components/ExpenseFiltersDialog";
import GlobalLoading from "@/components/common/GlobalLoading";
import CategoryTag from "@/components/common/CategoryTag";
import PageHeader from "@/components/common/PageHeader";
import ActionButtonGroup from "@/components/common/ActionButtonGroup";
import ExpenseSelectionCheckbox from "@/pages/expenses/components/ExpenseSelectionCheckbox";
import {
  matchesColumnFilters,
  sortExpenses,
  type ExpenseColumnFilters,
  type ExpenseSort,
  type ExpenseSortColumn,
} from "@/pages/expenses/expense-table-utils";
import { expenseTypes, paymentStatuses } from "@/pages/expenses/expense.schema";
import { PaginationControls } from "@/components/common/pagination/PaginationControls";

const paymentStatusStyles: Record<
  string,
  { label: string; className: string }
> = {
  a_pagar: {
    label: "A pagar",
    className: "bg-corn-200 text-corn-700",
  },
  pago: {
    label: "Pago",
    className: "bg-chateau-green-200 text-chateau-green-700",
  },
  atrasado: {
    label: "Atrasado",
    className: "bg-mojo-200 text-red-700",
  },
};

const ITEMS_PER_PAGE = 30;
const columnFilterInputClassName =
  "h-9 rounded-2xl bg-background px-3 text-sm dark:bg-background";

const EMPTY_COLUMN_FILTERS: ExpenseColumnFilters = {
  name: "",
  dateFrom: "",
  dateTo: "",
  minValue: "",
  maxValue: "",
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T00:00:00`));

const expenseTypeLabels = {
  fixa: "Fixa",
  variavel: "Variável",
} as const;

export default function Expenses() {
  const { notify, isActive } = useToast();
  const userId = useAuthStore((state) => state.user?.id);

  const categories = useFinancialStore((state) => state.categories);
  const expenses = useFinancialStore((state) => state.expenses);
  const loadCategories = useFinancialStore((state) => state.loadCategories);
  const loadExpenses = useFinancialStore((state) => state.loadExpenses);
  const createExpense = useFinancialStore((state) => state.createExpense);
  const updateExpense = useFinancialStore((state) => state.updateExpense);
  const deleteExpense = useFinancialStore((state) => state.deleteExpense);
  const deleteAllExpenses = useFinancialStore(
    (state) => state.deleteAllExpenses
  );
  const loadStatus = useFinancialStore((state) => state.loadStatus);
  const isLoading =
    loadStatus.expenses === "loading" || loadStatus.categories === "loading";
  const expensesUnavailable = loadStatus.expenses === "error";
  const categoriesUnavailable = loadStatus.categories === "error";

  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [initialExpense, setInitialExpense] = useState<Expense | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deleteSelectedOpen, setDeleteSelectedOpen] = useState(false);
  const [selectedExpenseIds, setSelectedExpenseIds] = useState<Set<string>>(
    () => new Set()
  );
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState("all");
  const [selectedExpenseType, setSelectedExpenseType] = useState("all");
  const [selectedInstallmentTotal, setSelectedInstallmentTotal] =
    useState("all");
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sort, setSort] = useState<ExpenseSort | null>(null);
  const [columnFilters, setColumnFilters] =
    useState<ExpenseColumnFilters>(EMPTY_COLUMN_FILTERS);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const installmentTotals = useMemo(
    () =>
      Array.from(
        new Set(
          expenses
            .map((expense) => expense.total_parcelas)
            .filter((total) => total > 1)
        )
      ).sort((first, second) => first - second),
    [expenses]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter((expense) => {
        const matchesCategory =
          selectedCategoryId === "all" ||
          (selectedCategoryId === "uncategorized"
            ? !categoryById.has(expense.categoria_id ?? "")
            : expense.categoria_id === selectedCategoryId);
        const matchesPaymentStatus =
          selectedPaymentStatus === "all" ||
          expense.status_pagamento === selectedPaymentStatus;
        const matchesExpenseType =
          selectedExpenseType === "all" ||
          expense.tipo_despesa === selectedExpenseType;
        const matchesInstallmentTotal =
          selectedInstallmentTotal === "all" ||
          (selectedInstallmentTotal === "single"
            ? expense.total_parcelas === 1
            : expense.total_parcelas === Number(selectedInstallmentTotal));

        return (
          matchesCategory &&
          matchesPaymentStatus &&
          matchesExpenseType &&
          matchesInstallmentTotal &&
          matchesColumnFilters(expense, columnFilters)
        );
      }),
    [
      expenses,
      selectedCategoryId,
      selectedPaymentStatus,
      selectedExpenseType,
      selectedInstallmentTotal,
      categoryById,
      columnFilters,
    ]
  );

  const sortedExpenses = useMemo(
    () => sortExpenses(filteredExpenses, sort, categoryById),
    [filteredExpenses, sort, categoryById]
  );

  const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
  const activePage = totalPages === 0 ? 1 : Math.min(currentPage, totalPages);

  const visibleExpenses = useMemo(() => {
    const start = (activePage - 1) * ITEMS_PER_PAGE;

    return sortedExpenses.slice(start, start + ITEMS_PER_PAGE);
  }, [activePage, sortedExpenses]);

  useEffect(() => {
    if (!userId) return;

    void loadCategories(userId);
    void loadExpenses(userId);
  }, [userId, loadCategories, loadExpenses]);

  const openCreateDialog = () => {
    if (isActionLoading) return;

    setEditingExpense(null);
    setExpenseDialogOpen(true);
  };

  const openDuplicateDialog = (expense: Expense) => {
    if (isActionLoading) return;

    setEditingExpense(null);
    setInitialExpense(expense);
    setExpenseDialogOpen(true);
  };

  const openEditDialog = (expense: Expense) => {
    if (isActionLoading) return;

    setEditingExpense(expense);
    setExpenseDialogOpen(true);
  };

  const onExpenseSubmit = async (data: ExpenseFormData) => {
    if (!userId || isActionLoading) return false;

    setIsActionLoading(true);

    try {
      const payload = {
        ...data,
        descricao: data.descricao.trim() || null,
      };

      const save = editingExpense
        ? updateExpense(editingExpense.id, {
            categoria_id: payload.categoria_id,
            nome: payload.nome,
            descricao: payload.descricao,
            valor: payload.valor,
            data_gasto: payload.data_gasto,
            status_pagamento: payload.status_pagamento,
            tipo_despesa: payload.tipo_despesa,
          } satisfies ExpenseUpdateInput)
        : createExpense(userId, payload);
      const success = await save.catch(() => false);

      if (success) {
        setCurrentPage(1);
        const message = editingExpense
          ? "Despesa atualizada."
          : initialExpense
            ? "Despesa duplicada."
            : "Despesa criada.";
        notify("success", message);
      } else {
        notify("error", "Não foi possível salvar a despesa. Tente novamente.");
      }

      return success;
    } finally {
      setIsActionLoading(false);
    }
  };

  const toggleExpenseSelection = (expenseId: string) => {
    if (isActionLoading) return;

    setSelectedExpenseIds((currentIds) => {
      const nextIds = new Set(currentIds);

      if (nextIds.has(expenseId)) {
        nextIds.delete(expenseId);
      } else {
        nextIds.add(expenseId);
      }

      return nextIds;
    });
  };

  const confirmDelete = async () => {
    if (!expenseToDelete || isActionLoading) return;

    setIsActionLoading(true);

    try {
      const success = await deleteExpense(expenseToDelete.id).catch(
        () => false
      );

      if (success) {
        setExpenseToDelete(null);
        setSelectedExpenseIds((currentIds) => {
          const nextIds = new Set(currentIds);
          nextIds.delete(expenseToDelete.id);
          return nextIds;
        });
        notify("success", "Despesa excluída.");
      } else {
        notify("error", "Não foi possível excluir a despesa. Tente novamente.");
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const confirmDeleteSelected = async () => {
    if (selectedExpenseIds.size === 0 || isActionLoading) return;

    setIsActionLoading(true);
    const idsToDelete = Array.from(selectedExpenseIds);
    const remainingIds = new Set(idsToDelete);

    try {
      for (const expenseId of idsToDelete) {
        if (!isActive()) return;

        const success = await deleteExpense(expenseId).catch(() => false);

        if (success) {
          remainingIds.delete(expenseId);
        }
      }

      setSelectedExpenseIds(remainingIds);

      const failedCount = remainingIds.size;
      const deletedCount = idsToDelete.length - failedCount;
      if (failedCount === 0) {
        setDeleteSelectedOpen(false);
        setCurrentPage(1);
        notify("success", "Despesas selecionadas excluídas.");
      } else if (deletedCount === 0) {
        notify(
          "error",
          "Nenhuma despesa selecionada foi excluída. Tente novamente."
        );
      } else {
        notify(
          "warning",
          `Despesas excluídas: ${deletedCount}. Ainda selecionadas: ${failedCount}.`
        );
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const confirmDeleteAll = async () => {
    if (!userId || isActionLoading) return;

    setIsActionLoading(true);

    try {
      const success = await deleteAllExpenses(userId).catch(() => false);

      if (success) {
        setDeleteAllOpen(false);
        setSelectedExpenseIds(new Set());
        setCurrentPage(1);
        notify("success", "Todas as despesas foram excluídas.");
      } else {
        notify(
          "error",
          "Não foi possível excluir todas as despesas. Tente novamente."
        );
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleCategoryFilterChange = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSelectedCategoryId("all");
    setSelectedPaymentStatus("all");
    setSelectedExpenseType("all");
    setSelectedInstallmentTotal("all");
    setColumnFilters(EMPTY_COLUMN_FILTERS);
    setCurrentPage(1);
  };

  const activeFilterCount = [
    selectedCategoryId !== "all",
    selectedPaymentStatus !== "all",
    selectedExpenseType !== "all",
    selectedInstallmentTotal !== "all",
    columnFilters.name.trim() !== "",
    columnFilters.dateFrom !== "" || columnFilters.dateTo !== "",
    columnFilters.minValue !== "" || columnFilters.maxValue !== "",
  ].filter(Boolean).length;

  const hasActiveFilter = activeFilterCount > 0;

  const changeColumnFilters = (values: Partial<ExpenseColumnFilters>) => {
    setColumnFilters((current) => ({ ...current, ...values }));
    setCurrentPage(1);
  };

  const columnControls = (
    column: ExpenseSortColumn,
    active: boolean,
    onClear: () => void,
    content: ReactNode
  ) => ({
    sort: {
      direction: sort?.column === column ? sort.direction : null,
      onChange: (direction: ExpenseSort["direction"] | null) => {
        setSort(direction ? { column, direction } : null);
        setCurrentPage(1);
      },
    },
    filter: { active, onClear, content },
    disabled: isActionLoading,
  });

  const columnFilterControl = (
    active: boolean,
    onClear: () => void,
    content: ReactNode
  ) => ({
    filter: { active, onClear, content },
    disabled: isActionLoading,
  });

  const columns: DataTableColumn<Expense>[] = [
    {
      id: "selection",
      label: "Seleção",
      headerClassName: "w-20",
      cellClassName: "text-center",
      renderCell: (expense) => (
        <ExpenseSelectionCheckbox
          checked={selectedExpenseIds.has(expense.id)}
          disabled={isActionLoading}
          label={`Selecionar ${expense.nome} para exclusão`}
          onChange={() => toggleExpenseSelection(expense.id)}
        />
      ),
    },
    {
      id: "nome",
      label: "Nome",
      headerClassName: "w-52",
      cellClassName: "whitespace-nowrap font-medium",
      renderCell: (expense) => expense.nome,
      ...columnControls(
        "nome",
        !!columnFilters.name.trim(),
        () => changeColumnFilters({ name: "" }),
        <Label className="flex-col items-start">
          Nome contém
          <Input
            className={columnFilterInputClassName}
            aria-label="Filtrar nome"
            value={columnFilters.name}
            onChange={(event) =>
              changeColumnFilters({ name: event.target.value })
            }
          />
        </Label>
      ),
    },
    {
      id: "status_pagamento",
      label: "Status",
      headerClassName: "w-32",
      renderCell: (expense) => {
        const status = paymentStatusStyles[expense.status_pagamento] ?? {
          label: expense.status_pagamento,
          className: "bg-muted text-muted-foreground",
        };
        return (
          <span
            className={`inline-flex rounded-md px-2.5 py-1 text-xs ${status.className}`}
          >
            {status.label}
          </span>
        );
      },
      ...columnControls(
        "status_pagamento",
        selectedPaymentStatus !== "all",
        () => {
          setSelectedPaymentStatus("all");
          setCurrentPage(1);
        },
        <Label className="flex-col items-stretch">
          Status do pagamento
          <NativeSelect
            aria-label="Filtrar status"
            value={selectedPaymentStatus}
            onChange={(event) => {
              setSelectedPaymentStatus(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Todos os status</option>
            {paymentStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </NativeSelect>
        </Label>
      ),
    },
    {
      id: "tipo_despesa",
      label: "Tipo",
      headerClassName: "w-28",
      renderCell: (expense) => (
        <span className="inline-flex rounded-md bg-muted px-2.5 py-1 text-xs">
          {expenseTypeLabels[expense.tipo_despesa] ?? "Variável"}
        </span>
      ),
      ...columnFilterControl(
        selectedExpenseType !== "all",
        () => {
          setSelectedExpenseType("all");
          setCurrentPage(1);
        },
        <Label className="flex-col items-stretch">
          Tipo de despesa
          <NativeSelect
            aria-label="Filtrar tipo"
            value={selectedExpenseType}
            onChange={(event) => {
              setSelectedExpenseType(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Todos os tipos</option>
            {expenseTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </NativeSelect>
        </Label>
      ),
    },
    {
      id: "parcela",
      label: "Parcela",
      headerClassName: "w-24",
      cellClassName: "tabular-nums",
      renderCell: (expense) =>
        expense.total_parcelas > 1
          ? `${expense.numero_parcela}/${expense.total_parcelas}`
          : "—",
      ...columnFilterControl(
        selectedInstallmentTotal !== "all",
        () => {
          setSelectedInstallmentTotal("all");
          setCurrentPage(1);
        },
        <Label className="flex-col items-stretch">
          Parcelamento
          <NativeSelect
            aria-label="Filtrar parcela"
            value={selectedInstallmentTotal}
            onChange={(event) => {
              setSelectedInstallmentTotal(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Todas as parcelas</option>
            <option value="single">Não parceladas</option>
            {installmentTotals.map((total) => (
              <option key={total} value={total}>
                {total} parcelas
              </option>
            ))}
          </NativeSelect>
        </Label>
      ),
    },
    {
      id: "data_gasto",
      label: "Data",
      headerClassName: "w-32",
      renderCell: (expense) => formatDate(expense.data_gasto),
      ...columnControls(
        "data_gasto",
        !!(columnFilters.dateFrom || columnFilters.dateTo),
        () => changeColumnFilters({ dateFrom: "", dateTo: "" }),
        <>
          <Label className="flex-col items-start">
            Data inicial
            <Input
              type="date"
              className={columnFilterInputClassName}
              aria-label="Data inicial"
              value={columnFilters.dateFrom}
              onChange={(event) =>
                changeColumnFilters({
                  dateFrom: event.target.value,
                })
              }
            />
          </Label>
          <Label className="flex-col items-start">
            Data final
            <Input
              type="date"
              className={columnFilterInputClassName}
              aria-label="Data final"
              value={columnFilters.dateTo}
              onChange={(event) =>
                changeColumnFilters({
                  dateTo: event.target.value,
                })
              }
            />
          </Label>
        </>
      ),
    },
    {
      id: "categoria_id",
      label: "Categoria",
      headerClassName: "w-52",
      cellClassName: "whitespace-nowrap",
      renderCell: (expense) => {
        if (categoriesUnavailable && expense.categoria_id)
          return "Indisponível";

        const category = categoryById.get(expense.categoria_id ?? "");
        return (
          <CategoryTag
            name={category?.nome ?? "Sem categoria"}
            color={category?.cor}
          />
        );
      },
      ...columnControls(
        "categoria_id",
        selectedCategoryId !== "all",
        () => handleCategoryFilterChange("all"),
        <Label className="flex-col items-stretch">
          Categoria
          <NativeSelect
            aria-label="Filtrar categoria"
            value={selectedCategoryId}
            onChange={(event) => handleCategoryFilterChange(event.target.value)}
          >
            <option value="all">Todas as categorias</option>
            <option value="uncategorized">Sem categoria</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.nome}
              </option>
            ))}
          </NativeSelect>
        </Label>
      ),
    },
    {
      id: "valor",
      label: "Valor",
      headerClassName: "w-36 text-right",
      cellClassName: "text-right tabular-nums",
      renderCell: (expense) => formatCurrency(expense.valor),
      ...columnControls(
        "valor",
        !!(columnFilters.minValue || columnFilters.maxValue),
        () => changeColumnFilters({ minValue: "", maxValue: "" }),
        <>
          <Label className="flex-col items-start">
            Valor mínimo (R$)
            <Input
              type="number"
              className={columnFilterInputClassName}
              min="0"
              step="0.01"
              inputMode="decimal"
              aria-label="Valor mínimo"
              value={columnFilters.minValue}
              onChange={(event) =>
                changeColumnFilters({
                  minValue: event.target.value,
                })
              }
            />
          </Label>
          <Label className="flex-col items-start">
            Valor máximo (R$)
            <Input
              type="number"
              className={columnFilterInputClassName}
              min="0"
              step="0.01"
              inputMode="decimal"
              aria-label="Valor máximo"
              value={columnFilters.maxValue}
              onChange={(event) =>
                changeColumnFilters({
                  maxValue: event.target.value,
                })
              }
            />
          </Label>
        </>
      ),
    },
    {
      id: "actions",
      label: "Ações",
      headerClassName: "w-40 text-center",
      renderCell: (expense) => (
        <div className="grid grid-cols-3 items-center gap-2">
          <Button
            className="btn-edit"
            size="icon"
            type="button"
            onClick={() => openEditDialog(expense)}
            disabled={isLoading || isActionLoading || categoriesUnavailable}
            aria-label={`Editar ${expense.nome}`}
          >
            <Pencil />
          </Button>
          <Button
            className="btn-edit"
            size="icon"
            type="button"
            onClick={() => openDuplicateDialog(expense)}
            disabled={isLoading || isActionLoading || categoriesUnavailable}
            aria-label={`Duplicar ${expense.nome}`}
          >
            <Copy />
          </Button>
          <Button
            variant="destructive"
            size="icon"
            className="btn-danger"
            type="button"
            onClick={() => setExpenseToDelete(expense)}
            disabled={isLoading || isActionLoading}
            aria-label={`Excluir ${expense.nome}`}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return <GlobalLoading />;
  }

  return (
    <section className="w-full min-w-0">
      <PageHeader
        title="Despesas"
        description="Gerencie suas despesas e seus pagamentos."
        actions={
          <ActionButtonGroup>
            <Button
              className="btn-danger-w-max"
              type="button"
              variant="destructive"
              disabled={
                expensesUnavailable ||
                expenses.length === 0 ||
                isLoading ||
                isActionLoading
              }
              onClick={() => setDeleteAllOpen(true)}
            >
              <Trash2 /> <span className="hidden md:inline">Excluir todas</span>
            </Button>

            <Button
              className="btn-danger-w-max"
              type="button"
              variant="destructive"
              disabled={
                expensesUnavailable ||
                selectedExpenseIds.size === 0 ||
                isLoading ||
                isActionLoading
              }
              onClick={() => setDeleteSelectedOpen(true)}
              aria-label="Excluir despesas selecionadas"
            >
              <Trash2 />
              <span className="hidden md:inline">Excluir selecionadas</span>(
              {selectedExpenseIds.size})
            </Button>

            <Button
              className="w-max btn-edit-w-max"
              type="button"
              disabled={isLoading || isActionLoading}
              onClick={() => setFilterOpen(true)}
            >
              <Filter />{" "}
              <span className="hidden md:inline">
                Filtros ({activeFilterCount})
              </span>
            </Button>

            <Button
              className="btn-ok-w-max"
              type="button"
              onClick={openCreateDialog}
              disabled={isLoading || isActionLoading || categoriesUnavailable}
            >
              <Plus /> <span className="hidden md:inline">Despesa</span>
            </Button>
          </ActionButtonGroup>
        }
      />
      <div className="mt-4 flex min-w-0 flex-col gap-3">
        <h2 id="expenses-list-title" className="text-md font-semibold">
          Listagem de despesas
        </h2>

        {categoriesUnavailable && (
          <p className="text-sm text-destructive">
            As categorias estão indisponíveis. Recarregue a página para usar os
            campos de categoria.
          </p>
        )}
        {expensesUnavailable && (
          <p className="text-sm text-destructive">
            A lista de despesas está indisponível. Recarregue a página para
            tentar novamente.
          </p>
        )}
        {!expensesUnavailable && expenses.length > 0 && (
          <DataTable
            rows={visibleExpenses}
            columns={columns}
            getRowKey={(expense) => expense.id}
            isRowSelected={(expense) => selectedExpenseIds.has(expense.id)}
            labelledBy="expenses-list-title"
            tableClassName="min-w-[1260px] table-fixed"
          />
        )}
      </div>

      {!expensesUnavailable && filteredExpenses.length === 0 && (
        <Card className="mt-4">
          <CardContent className="text-center text-muted-foreground">
            {expenses.length === 0
              ? "Nenhuma despesa cadastrada."
              : "Nenhuma despesa encontrada com os filtros selecionados."}
          </CardContent>
        </Card>
      )}

      {!expensesUnavailable && (
        <PaginationControls
          currentPage={activePage}
          totalPages={totalPages}
          totalItems={filteredExpenses.length}
          itemsPerPage={ITEMS_PER_PAGE}
          itemLabel="despesas"
          disabled={isActionLoading}
          onPageChange={setCurrentPage}
        />
      )}
      <ExpenseDialog
        open={expenseDialogOpen}
        onOpenChange={(open) => {
          setExpenseDialogOpen(open);
          if (!open) {
            setEditingExpense(null);
            setInitialExpense(null);
          }
        }}
        expense={editingExpense}
        initialExpense={initialExpense}
        categories={categories}
        isLoading={isLoading}
        isActionLoading={isActionLoading}
        onSubmit={onExpenseSubmit}
      />

      <ExpenseFiltersDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        selectedPaymentStatus={selectedPaymentStatus}
        hasActiveFilter={hasActiveFilter}
        isActionLoading={isActionLoading}
        onCategoryChange={handleCategoryFilterChange}
        onPaymentStatusChange={(status) => {
          setSelectedPaymentStatus(status);
          setCurrentPage(1);
        }}
        onClearFilters={clearFilters}
      />

      <ExpenseAlerts
        expenseToDelete={expenseToDelete}
        deleteAllOpen={deleteAllOpen}
        deleteSelectedOpen={deleteSelectedOpen}
        expenseCount={expenses.length}
        selectedExpenseCount={selectedExpenseIds.size}
        isActionLoading={isActionLoading}
        onExpenseDeleteOpenChange={(open) => {
          if (!open && !isActionLoading) setExpenseToDelete(null);
        }}
        onDeleteAllOpenChange={(open) => {
          if (!isActionLoading) setDeleteAllOpen(open);
        }}
        onDeleteSelectedOpenChange={(open) => {
          if (!isActionLoading) setDeleteSelectedOpen(open);
        }}
        onConfirmDelete={confirmDelete}
        onConfirmDeleteAll={confirmDeleteAll}
        onConfirmDeleteSelected={confirmDeleteSelected}
      />
    </section>
  );
}
