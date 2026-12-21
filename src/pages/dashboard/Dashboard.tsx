import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ArrowRight, ReceiptText, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";

import { useLocalDate } from "@/hooks/useLocalDate";
import {
  formatSpendingPeriod,
  getSpendingPeriod,
  toLocalDateKey,
} from "@/lib/spending-period";
import { useAuthStore } from "@/stores/useAuthStore";
import { useFinancialStore } from "@/stores/useFinancialStore";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import GlobalLoading from "@/components/common/GlobalLoading";
import PageHeader from "@/components/common/PageHeader";

const monthNames = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatCurrency = (value: number) => currencyFormatter.format(value);

const expenseDateSchema = z.iso.date();
const expenseDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const recentExpensesLimit = 5;
const categoryPreviewLimit = 10;

export default function Dashboard() {
  const userId = useAuthStore((state) => state.user?.id);

  const salary = useFinancialStore((state) => state.salary);
  const categories = useFinancialStore((state) => state.categories);
  const expenses = useFinancialStore((state) => state.expenses);
  const spendingPeriod = useFinancialStore((state) => state.spendingPeriod);
  const loadSalary = useFinancialStore((state) => state.loadSalary);
  const loadCategories = useFinancialStore((state) => state.loadCategories);
  const loadExpenses = useFinancialStore((state) => state.loadExpenses);
  const loadSpendingPeriod = useFinancialStore(
    (state) => state.loadSpendingPeriod
  );
  const loadStatus = useFinancialStore((state) => state.loadStatus);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [historicalYear, setHistoricalYear] = useState<number | null>(null);

  const currentDate = useLocalDate();
  const today = toLocalDateKey(currentDate);
  const currentYear = currentDate.getFullYear();
  const period = useMemo(
    () => spendingPeriod && getSpendingPeriod(spendingPeriod, currentDate),
    [spendingPeriod, currentDate]
  );
  const salaryUnavailable = loadStatus.salary === "error";
  const expensesUnavailable = loadStatus.expenses === "error";
  const periodUnavailable = loadStatus.spendingPeriod === "error" || !period;
  const periodExpensesUnavailable = expensesUnavailable || periodUnavailable;
  const balanceUnavailable = salaryUnavailable || periodExpensesUnavailable;
  const categoryTotalsUnavailable =
    loadStatus.categories === "error" || periodExpensesUnavailable;

  useEffect(() => {
    if (!userId) return;

    void Promise.all([
      loadSalary(userId),
      loadCategories(userId),
      loadExpenses(userId),
    ]);
  }, [userId, loadSalary, loadCategories, loadExpenses]);

  const salaryValue = Number(salary?.valor ?? 0);

  const recentExpenses = useMemo(
    () =>
      expenses
        .filter(
          (expense) =>
            expense.user_id === userId &&
            expense.data_gasto <= today &&
            expenseDateSchema.safeParse(expense.data_gasto).success
        )
        .sort((first, second) => {
          const dateOrder = second.data_gasto.localeCompare(first.data_gasto);
          if (dateOrder !== 0) return dateOrder;

          const firstRegistration = Date.parse(first.created_at ?? "");
          const secondRegistration = Date.parse(second.created_at ?? "");
          const firstTime = Number.isNaN(firstRegistration)
            ? -Infinity
            : firstRegistration;
          const secondTime = Number.isNaN(secondRegistration)
            ? -Infinity
            : secondRegistration;

          if (firstTime !== secondTime) return secondTime - firstTime;

          return first.id.localeCompare(second.id);
        })
        .slice(0, recentExpensesLimit),
    [expenses, today, userId]
  );

  const periodExpenses = useMemo(() => {
    if (!period) return [];

    return expenses.filter(
      (expense) =>
        expense.data_gasto >= period.start &&
        expense.data_gasto < period.endExclusive
    );
  }, [expenses, period]);

  const totalSpent = useMemo(
    () =>
      periodExpenses.reduce(
        (total, expense) => total + Number(expense.valor),
        0
      ),
    [periodExpenses]
  );

  const remaining = salaryValue - totalSpent;

  const categoryExpenses = useMemo(() => {
    const categoryById = new Map(
      categories.map((category) => [category.id, category])
    );
    const totals = new Map<
      string,
      { name: string; value: number; color: string }
    >();

    periodExpenses.forEach((expense) => {
      const category = expense.categoria_id
        ? categoryById.get(expense.categoria_id)
        : undefined;
      const key = category?.id ?? "without-category";
      const current = totals.get(key);

      totals.set(key, {
        name: category?.nome ?? "Sem categoria",
        value: (current?.value ?? 0) + Number(expense.valor),
        color: category?.cor ?? "#94a3b8",
      });
    });

    return Array.from(totals, ([id, total]) => ({ id, ...total })).sort(
      (a, b) => b.value - a.value
    );
  }, [categories, periodExpenses]);

  const visibleCategories = showAllCategories
    ? categoryExpenses
    : categoryExpenses.slice(0, categoryPreviewLimit);

  const monthlyExpensesByYear = useMemo(() => {
    const totalsByYear = new Map<number, number[]>();

    for (const expense of expenses) {
      const date = new Date(`${expense.data_gasto}T00:00:00`);
      const year = date.getFullYear();
      if (Number.isNaN(year) || year > currentYear) continue;

      const totals =
        totalsByYear.get(year) ?? Array<number>(monthNames.length).fill(0);
      totals[date.getMonth()] += Number(expense.valor);
      totalsByYear.set(year, totals);
    }

    return totalsByYear;
  }, [expenses, currentYear]);

  const chartYears = Array.from(
    new Set([currentYear, ...monthlyExpensesByYear.keys()])
  ).sort((a, b) => b - a);
  const chartYear =
    historicalYear !== null && monthlyExpensesByYear.has(historicalYear)
      ? historicalYear
      : currentYear;
  const monthlyExpenses = monthlyExpensesByYear.get(chartYear);
  const monthlyTotals = useMemo(
    () =>
      monthNames.map((month, index) => ({
        month,
        expenses: monthlyExpenses?.[index] ?? 0,
        revenue: salaryUnavailable ? null : salaryValue,
      })),
    [monthlyExpenses, salaryUnavailable, salaryValue]
  );

  if (
    loadStatus.spendingPeriod === "idle" ||
    Object.values(loadStatus).includes("loading")
  ) {
    return <GlobalLoading />;
  }

  const unavailable = (
    <p className="text-sm text-destructive">Dados indisponíveis.</p>
  );

  return (
    <section className="w-full max-w-7xl space-y-6">
      <PageHeader
        title="Visão geral"
        description={
          !periodUnavailable && period
            ? `Período de gastos de ${formatSpendingPeriod(period)}`
            : "Período de gastos indisponível."
        }
        actions={
          loadStatus.spendingPeriod === "error" &&
          userId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadSpendingPeriod(userId)}
            >
              Recarregar período
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
              Salário do mês
              <Link
                to="/budget"
                aria-label="Abrir página de salário"
                className="bg-blue-400 text-white size-8 flex items-center justify-center rounded-sm"
              >
                <WalletCards className="size-4" />
              </Link>
            </CardTitle>
          </CardHeader>

          <CardContent className="relative">
            {salaryUnavailable ? (
              unavailable
            ) : (
              <p className="text-2xl font-bold">
                {formatCurrency(salaryValue)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm font-semibold text-muted-foreground">
              Gastos no período
              <Link
                to="/expenses"
                aria-label="Abrir página de despesas"
                className="bg-blue-400 text-white size-8 flex items-center justify-center rounded-sm"
              >
                <ReceiptText className="size-4" />
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="relative">
            {periodExpensesUnavailable ? (
              unavailable
            ) : (
              <p className="text-2xl font-bold text-mojo-600">
                {formatCurrency(totalSpent)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="card">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Saldo restante
            </CardTitle>
          </CardHeader>
          <CardContent>
            {balanceUnavailable ? (
              unavailable
            ) : (
              <p
                className={`text-2xl font-bold ${
                  remaining >= 0 ? "text-chateau-green-600" : "text-mojo-600"
                }`}
              >
                {formatCurrency(remaining)}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card
          className="card-full min-w-0"
          role="region"
          aria-labelledby="recent-expenses-title"
        >
          <CardHeader>
            <CardTitle>
              <h2
                id="recent-expenses-title"
                className="flex items-center gap-2 font-semibold text-mojo-600 dark:text-mojo-400"
              >
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-gray-200"
                >
                  <ArrowRight className="size-4" />
                </span>
                Últimos gastos
              </h2>
            </CardTitle>
          </CardHeader>

          <CardContent>
            {expensesUnavailable ? (
              unavailable
            ) : loadStatus.expenses === "idle" ? (
              <p className="text-sm text-muted-foreground">
                Carregando gastos...
              </p>
            ) : recentExpenses.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                Nenhum gasto registrado até hoje.
              </p>
            ) : (
              <ol className="divide-y divide-border">
                {recentExpenses.map((expense) => (
                  <li
                    key={expense.id}
                    className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="wrap-anywhere font-medium">
                        {expense.nome}
                      </p>
                      <time
                        dateTime={expense.data_gasto}
                        className="block text-sm text-muted-foreground tabular-nums"
                      >
                        {expenseDateFormatter.format(
                          new Date(expense.data_gasto)
                        )}
                      </time>
                    </div>
                    <strong className="shrink-0 whitespace-nowrap text-mojo-600 tabular-nums dark:text-mojo-400">
                      {formatCurrency(Number(expense.valor))}
                    </strong>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card className="card-full min-w-0">
          <CardHeader>
            <CardTitle>
              <h2 id="category-expenses-title" className="font-semibold">
                Gastos por categoria
              </h2>
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              Distribuição dos gastos do período por categoria.
            </p>
          </CardHeader>

          <CardContent className="min-w-0 space-y-3">
            {categoryTotalsUnavailable ? (
              unavailable
            ) : categoryExpenses.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                Nenhum gasto registrado neste período.
              </p>
            ) : (
              <ul
                id="category-expenses-list"
                aria-labelledby="category-expenses-title"
                className="divide-y divide-border"
              >
                {visibleCategories.map((category) => (
                  <li
                    key={category.id}
                    className="flex items-start justify-between gap-4 py-2.5"
                  >
                    <span className="flex min-w-0 items-start gap-2 text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="mt-1 size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="[overflow-wrap:anywhere]">
                        {category.name}
                      </span>
                    </span>
                    <strong className="shrink-0 whitespace-nowrap tabular-nums">
                      {formatCurrency(category.value)}
                    </strong>
                  </li>
                ))}
              </ul>
            )}
            {!categoryTotalsUnavailable &&
              categoryExpenses.length > categoryPreviewLimit && (
                <Button
                  type="button"
                  variant="default"
                  aria-controls="category-expenses-list"
                  aria-expanded={showAllCategories}
                  onClick={() => setShowAllCategories((showAll) => !showAll)}
                  className="mx-auto mt-3 block cursor-pointer"
                >
                  {showAllCategories ? "Ver menos" : "Ver todos"}
                </Button>
              )}
          </CardContent>
        </Card>

        <Card className="card-full min-w-0">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <div className="grid gap-1">
              <CardTitle>
                <h2 className="font-semibold">
                  Receitas e despesas por mês civil
                </h2>
              </CardTitle>
              {!expensesUnavailable && (
                <CardDescription>
                  {salaryUnavailable
                    ? "Receita indisponível."
                    : "A receita de cada mês usa como referência o salário cadastrado atualmente."}
                </CardDescription>
              )}
            </div>
            {!expensesUnavailable && (
              <div className="flex shrink-0 items-center gap-2">
                <Label htmlFor="monthly-chart-year">Ano</Label>
                <NativeSelect
                  id="monthly-chart-year"
                  value={chartYear}
                  onChange={(event) => {
                    const year = Number(event.target.value);
                    setHistoricalYear(year === currentYear ? null : year);
                  }}
                >
                  {chartYears.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
          </CardHeader>

          <CardContent>
            {expensesUnavailable ? (
              unavailable
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyTotals} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(value) => `R$ ${value}`} />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        borderColor: "var(--border)",
                        color: "var(--popover-foreground)",
                      }}
                      itemStyle={{ color: "var(--popover-foreground)" }}
                    />
                    <Legend
                      formatter={(label) => (
                        <span className="text-foreground">{label}</span>
                      )}
                    />
                    <Bar
                      dataKey="expenses"
                      name="Despesas"
                      fill="var(--color-mojo-400)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="revenue"
                      name="Receitas"
                      fill="var(--color-chateau-green-400)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
