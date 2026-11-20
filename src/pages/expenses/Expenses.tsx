import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Copy, Filter, Pencil, Plus, Trash2 } from "lucide-react";

import { useAuthStore } from "@/stores/useAuthStore";
import { useFinancialStore } from "@/stores/useFinancialStore";
import type { Expense } from "@/types";
import type { ExpenseFormData } from "@/pages/expenses/expense.schema";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ExpenseAlerts from "@/pages/expenses/components/ExpenseAlerts";
import ExpenseDialog from "@/pages/expenses/components/ExpenseDialog";
import ExpenseFiltersDialog from "@/pages/expenses/components/ExpenseFiltersDialog";
import GlobalLoading from "@/components/common/GlobalLoading";
import PageHeader from "@/components/common/PageHeader";
import ActionButtonGroup from "@/components/common/ActionButtonGroup";
import ExpenseSelectionCheckbox from "@/pages/expenses/components/ExpenseSelectionCheckbox";
import ExpenseColumnHeader from "@/pages/expenses/components/ExpenseColumnHeader";
import {
  matchesColumnFilters,
  sortExpenses,
  type ExpenseColumnFilters,
  type ExpenseSort,
  type ExpenseSortColumn,
} from "@/pages/expenses/expense-table-utils";
import { paymentStatuses } from "@/pages/expenses/expense.schema";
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

export default function Expenses() {
  const user = useAuthStore((state) => state.user);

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
  const isLoading = useFinancialStore((state) => state.isLoading);
  const error = useFinancialStore((state) => state.error);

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
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sort, setSort] = useState<ExpenseSort | null>(null);
  const [columnFilters, setColumnFilters] =
    useState<ExpenseColumnFilters>(EMPTY_COLUMN_FILTERS);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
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

        return (
          matchesCategory &&
          matchesPaymentStatus &&
          matchesColumnFilters(expense, columnFilters)
        );
      }),
    [
      expenses,
      selectedCategoryId,
      selectedPaymentStatus,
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
    if (!user) return;

    void loadCategories(user.id);
    void loadExpenses(user.id);
  }, [user, loadCategories, loadExpenses]);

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
    if (!user || isActionLoading) return false;

    setIsActionLoading(true);

    try {
      const payload = {
        ...data,
        descricao: data.descricao.trim() || null,
      };

      const success = editingExpense
        ? await updateExpense(editingExpense.id, payload)
        : await createExpense(user.id, payload);

      if (success) {
        setCurrentPage(1);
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
      const success = await deleteExpense(expenseToDelete.id);

      if (success) {
        setExpenseToDelete(null);
        setSelectedExpenseIds((currentIds) => {
          const nextIds = new Set(currentIds);
          nextIds.delete(expenseToDelete.id);
          return nextIds;
        });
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
    let allDeleted = true;

    try {
      for (const expenseId of idsToDelete) {
        const success = await deleteExpense(expenseId);

        if (success) {
          remainingIds.delete(expenseId);
        } else {
          allDeleted = false;
        }
      }

      setSelectedExpenseIds(remainingIds);

      if (allDeleted) {
        setDeleteSelectedOpen(false);
        setCurrentPage(1);
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const confirmDeleteAll = async () => {
    if (!user || isActionLoading) return;

    setIsActionLoading(true);

    try {
      const success = await deleteAllExpenses(user.id);

      if (success) {
        setDeleteAllOpen(false);
        setSelectedExpenseIds(new Set());
        setCurrentPage(1);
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
    setColumnFilters(EMPTY_COLUMN_FILTERS);
    setCurrentPage(1);
  };

  const activeFilterCount = [
    selectedCategoryId !== "all",
    selectedPaymentStatus !== "all",
    columnFilters.name.trim() !== "",
    columnFilters.dateFrom !== "" || columnFilters.dateTo !== "",
    columnFilters.minValue !== "" || columnFilters.maxValue !== "",
  ].filter(Boolean).length;

  const hasActiveFilter = activeFilterCount > 0;

  const changeColumnFilters = (values: Partial<ExpenseColumnFilters>) => {
    setColumnFilters((current) => ({ ...current, ...values }));
    setCurrentPage(1);
  };

  const columnDirection = (column: ExpenseSortColumn) =>
    sort?.column === column ? sort.direction : null;
  const columnAriaSort = (column: ExpenseSortColumn) =>
    columnDirection(column) === "asc"
      ? "ascending"
      : columnDirection(column) === "desc"
        ? "descending"
        : "none";

  const columnOptions = (
    column: ExpenseSortColumn,
    label: string,
    filtered: boolean,
    onClearFilter: () => void,
    children: ReactNode
  ) => (
    <ExpenseColumnHeader
      label={label}
      direction={columnDirection(column)}
      filtered={filtered}
      disabled={isActionLoading}
      onSort={(direction) => {
        setSort(direction ? { column, direction } : null);
        setCurrentPage(1);
      }}
      onClearFilter={onClearFilter}
    >
      {children}
    </ExpenseColumnHeader>
  );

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
              disabled={expenses.length === 0 || isLoading || isActionLoading}
              onClick={() => setDeleteAllOpen(true)}
            >
              <Trash2 /> <span className="hidden md:inline">Excluir todas</span>
            </Button>

            <Button
              className="btn-danger-w-max"
              type="button"
              variant="destructive"
              disabled={
                selectedExpenseIds.size === 0 || isLoading || isActionLoading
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
              disabled={isLoading || isActionLoading}
            >
              <Plus /> <span className="hidden md:inline">Despesa</span>
            </Button>
          </ActionButtonGroup>
        }
      />
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="mt-4 flex min-w-0 flex-col gap-3">
        <h2 id="expenses-list-title" className="text-md font-semibold">
          Listagem de despesas
        </h2>

        {expenses.length > 0 && (
          <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
            <Table
              aria-labelledby="expenses-list-title"
              className="min-w-[850px] table-fixed"
            >
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-20">
                    Seleção
                  </TableHead>
                  <TableHead scope="col" aria-sort={columnAriaSort("nome")}>
                    {columnOptions(
                      "nome",
                      "Nome",
                      !!columnFilters.name.trim(),
                      () => changeColumnFilters({ name: "" }),
                      <Label className="flex-col items-start">
                        Nome contém
                        <Input
                          aria-label="Filtrar nome"
                          value={columnFilters.name}
                          onChange={(event) =>
                            changeColumnFilters({ name: event.target.value })
                          }
                        />
                      </Label>
                    )}
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="w-28"
                    aria-sort={columnAriaSort("status_pagamento")}
                  >
                    {columnOptions(
                      "status_pagamento",
                      "Status",
                      selectedPaymentStatus !== "all",
                      () => {
                        setSelectedPaymentStatus("all");
                        setCurrentPage(1);
                      },
                      <Label className="flex-col items-start">
                        Status do pagamento
                        <select
                          aria-label="Filtrar status"
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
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
                        </select>
                      </Label>
                    )}
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="w-28"
                    aria-sort={columnAriaSort("data_gasto")}
                  >
                    {columnOptions(
                      "data_gasto",
                      "Data",
                      !!(columnFilters.dateFrom || columnFilters.dateTo),
                      () => changeColumnFilters({ dateFrom: "", dateTo: "" }),
                      <>
                        <Label className="flex-col items-start">
                          Data inicial
                          <Input
                            type="date"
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
                    )}
                  </TableHead>
                  <TableHead
                    scope="col"
                    aria-sort={columnAriaSort("categoria_id")}
                  >
                    {columnOptions(
                      "categoria_id",
                      "Categoria",
                      selectedCategoryId !== "all",
                      () => handleCategoryFilterChange("all"),
                      <Label className="flex-col items-start">
                        Categoria
                        <select
                          aria-label="Filtrar categoria"
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                          value={selectedCategoryId}
                          onChange={(event) =>
                            handleCategoryFilterChange(event.target.value)
                          }
                        >
                          <option value="all">Todas as categorias</option>
                          <option value="uncategorized">Sem categoria</option>
                          {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.nome}
                            </option>
                          ))}
                        </select>
                      </Label>
                    )}
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="w-32 text-right"
                    aria-sort={columnAriaSort("valor")}
                  >
                    {columnOptions(
                      "valor",
                      "Valor",
                      !!(columnFilters.minValue || columnFilters.maxValue),
                      () => changeColumnFilters({ minValue: "", maxValue: "" }),
                      <>
                        <Label className="flex-col items-start">
                          Valor mínimo (R$)
                          <Input
                            type="number"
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
                    )}
                  </TableHead>
                  <TableHead scope="col" className="w-40 text-center">
                    Ações
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleExpenses.map((expense) => {
                  const category = expense.categoria_id
                    ? categoryById.get(expense.categoria_id)
                    : undefined;
                  const paymentStatus = paymentStatusStyles[
                    expense.status_pagamento
                  ] ?? {
                    label: expense.status_pagamento,
                    className: "bg-muted text-muted-foreground",
                  };
                  const isSelected = selectedExpenseIds.has(expense.id);

                  return (
                    <TableRow
                      key={expense.id}
                      data-state={isSelected ? "selected" : undefined}
                    >
                      <TableCell className="text-center">
                        <ExpenseSelectionCheckbox
                          checked={isSelected}
                          disabled={isActionLoading}
                          label={`Selecionar ${expense.nome} para exclusão`}
                          onChange={() => toggleExpenseSelection(expense.id)}
                        />
                      </TableCell>
                      <TableCell className="whitespace-normal wrap-anywhere font-medium">
                        {expense.nome}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded-md px-2.5 py-1 text-xs ${paymentStatus.className}`}
                        >
                          {paymentStatus.label}
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(expense.data_gasto)}</TableCell>
                      <TableCell className="whitespace-normal wrap-anywhere">
                        <span
                          className="inline-block max-w-full rounded-md border border-border bg-muted px-2.5 py-1 text-xs"
                          style={
                            category?.cor
                              ? {
                                  backgroundColor: `color-mix(in srgb, ${category.cor} 15%, var(--card))`,
                                  color: category.cor,
                                }
                              : undefined
                          }
                        >
                          {category?.nome ?? "Sem categoria"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(expense.valor)}
                      </TableCell>
                      <TableCell>
                        <div className="grid grid-cols-3 items-center gap-2">
                          <Button
                            className="btn-edit"
                            size="icon"
                            type="button"
                            onClick={() => openEditDialog(expense)}
                            disabled={isLoading || isActionLoading}
                            aria-label={`Editar ${expense.nome}`}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            className="btn-edit"
                            size="icon"
                            type="button"
                            onClick={() => openDuplicateDialog(expense)}
                            disabled={isLoading || isActionLoading}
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
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {isLoading && expenses.length === 0 && (
        <Card className="mt-4">
          <CardContent className="text-center text-muted-foreground">
            Carregando despesas...
          </CardContent>
        </Card>
      )}

      {!isLoading && filteredExpenses.length === 0 && (
        <Card className="mt-4">
          <CardContent className="text-center text-muted-foreground">
            {expenses.length === 0
              ? "Nenhuma despesa cadastrada."
              : "Nenhuma despesa encontrada com os filtros selecionados."}
          </CardContent>
        </Card>
      )}

      <PaginationControls
        currentPage={activePage}
        totalPages={totalPages}
        totalItems={filteredExpenses.length}
        itemsPerPage={ITEMS_PER_PAGE}
        itemLabel="despesas"
        disabled={isActionLoading}
        onPageChange={setCurrentPage}
      />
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
          if (!open) setExpenseToDelete(null);
        }}
        onDeleteAllOpenChange={setDeleteAllOpen}
        onDeleteSelectedOpenChange={setDeleteSelectedOpen}
        onConfirmDelete={confirmDelete}
        onConfirmDeleteAll={confirmDeleteAll}
        onConfirmDeleteSelected={confirmDeleteSelected}
      />
    </section>
  );
}
