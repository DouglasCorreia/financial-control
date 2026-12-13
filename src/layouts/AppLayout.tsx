import { useEffect, useLayoutEffect } from "react";
import { Outlet } from "react-router-dom";

import AppHeader from "@/components/layout/header/AppHeader";
import { ToastProvider } from "@/components/ui/toast";
import { useToast } from "@/hooks/useToast";
import { useAuthStore } from "@/stores/useAuthStore";
import { useFinancialStore } from "@/stores/useFinancialStore";
import type { FinancialResource } from "@/types";

const loadErrors: Record<FinancialResource, string> = {
  salary: "Não foi possível carregar o salário.",
  categories: "Não foi possível carregar as categorias.",
  expenses: "Não foi possível carregar as despesas.",
  spendingPeriod: "Não foi possível carregar o período de gastos.",
};
const resources: FinancialResource[] = [
  "salary",
  "categories",
  "expenses",
  "spendingPeriod",
];

function FinancialLoadNotices() {
  const { notify } = useToast();

  useLayoutEffect(
    () =>
      useFinancialStore.subscribe((state, previous) => {
        for (const resource of resources) {
          if (
            state.loadStatus[resource] === "error" &&
            previous.loadStatus[resource] !== "error"
          ) {
            notify("error", loadErrors[resource]);
          }
        }
      }),
    [notify]
  );

  return null;
}

export default function AppLayout() {
  const userId = useAuthStore((state) => state.user?.id);
  const accountVersion = useFinancialStore((state) => state.accountVersion);
  const loadSpendingPeriod = useFinancialStore(
    (state) => state.loadSpendingPeriod
  );

  useEffect(() => {
    if (userId) void loadSpendingPeriod(userId);
  }, [userId, accountVersion, loadSpendingPeriod]);

  return (
    <ToastProvider
      key={JSON.stringify([userId, accountVersion])}
      isSessionCurrent={() =>
        useAuthStore.getState().user?.id === userId &&
        useFinancialStore.getState().accountVersion === accountVersion
      }
    >
      <FinancialLoadNotices />
      <div className="min-h-screen bg-muted/30">
        <AppHeader />

        <main className="flex min-h-[calc(100vh-77px)] flex-col items-center container py-12">
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  );
}
