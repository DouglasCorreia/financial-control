import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ReceiptText, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";

import { useLocalDate } from "@/hooks/useLocalDate";
import { formatSpendingPeriod, getSpendingPeriod } from "@/lib/spending-period";
import { useAuthStore } from "@/stores/useAuthStore";
import { useFinancialStore } from "@/stores/useFinancialStore";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

const chartColors = ["#16a34a", "#eab308", "#ef4444"];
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

  const currentDate = useLocalDate();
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

  const pieData = useMemo(() => {
    const available = Math.max(remaining, 0);
    const exceeded = Math.max(-remaining, 0);

    return [
      { name: "Gasto", value: totalSpent },
      ...(available > 0 ? [{ name: "Disponível", value: available }] : []),
      ...(exceeded > 0 ? [{ name: "Excedido", value: exceeded }] : []),
    ];
  }, [remaining, totalSpent]);

  const monthlyExpenses = useMemo(() => {
    const totals = Array.from({ length: 12 }, (_, month) => ({
      month: monthNames[month],
      currentYear: 0,
    }));

    expenses.forEach((expense) => {
      const date = new Date(`${expense.data_gasto}T00:00:00`);

      if (date.getFullYear() === currentYear) {
        totals[date.getMonth()].currentYear += Number(expense.valor);
      }
    });

    return totals;
  }, [expenses, currentYear]);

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
            <CardTitle className="flex items-center justify-between text-sm font-medium text-muted-foreground">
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
            <CardTitle className="flex items-center justify-between text-sm font-medium text-muted-foreground">
              Total gasto no período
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
            <CardTitle className="text-sm font-medium text-muted-foreground">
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="card-full min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle id="category-expenses-title">
              Gastos por categoria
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

        <Card className="card-full">
          <CardHeader>
            <CardTitle>Salário x gastos</CardTitle>
          </CardHeader>

          <CardContent>
            {balanceUnavailable ? (
              unavailable
            ) : salaryValue === 0 && totalSpent === 0 ? (
              <p className="py-20 text-center text-muted-foreground">
                Cadastre seu salário e suas despesas para visualizar o gráfico.
              </p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={3}
                    >
                      {pieData.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={chartColors[index % chartColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="card-full">
          <CardHeader>
            <CardTitle>Gastos por mês civil</CardTitle>
          </CardHeader>

          <CardContent>
            {expensesUnavailable ? (
              unavailable
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyExpenses}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(value) => `R$ ${value}`} />
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                    />
                    <Legend />
                    <Bar
                      dataKey="currentYear"
                      name={String(currentYear)}
                      fill="#3b82f6"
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
