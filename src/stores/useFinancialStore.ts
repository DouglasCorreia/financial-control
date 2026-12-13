import { create } from "zustand";
import {
  defaultSpendingPeriod,
  spendingPeriodSchema,
} from "@/lib/spending-period";
import { supabase } from "@/services/supabase";
import type { ExpenseInput, FinancialResource, FinancialStore } from "@/types";

let activeAccount = { userId: null as string | null };
const pendingLoads = new Map<FinancialResource, Promise<void>>();
let isSavingSalary = false;

const initialLoadStatus: FinancialStore["loadStatus"] = {
  salary: "idle",
  categories: "idle",
  expenses: "idle",
};

const spendingPeriodKey = (userId: string) =>
  `financial-control-spending-period:${userId}`;

function loadSpendingPeriod(userId: string | null) {
  if (!userId) return defaultSpendingPeriod;

  try {
    const result = spendingPeriodSchema.safeParse(
      localStorage.getItem(spendingPeriodKey(userId))
    );
    return result.success ? result.data : defaultSpendingPeriod;
  } catch {
    return defaultSpendingPeriod;
  }
}

function load<K extends FinancialResource>(
  userId: string,
  resource: K,
  request: () => PromiseLike<{
    data: FinancialStore[K] | null;
    error: { message: string } | null;
  }>,
  emptyValue: FinancialStore[K]
): Promise<void> {
  const account = activeAccount;
  if (account.userId !== userId) return Promise.resolve();

  const pending = pendingLoads.get(resource);
  if (pending) return pending;

  const finish = (result: { data: FinancialStore[K] } | { error: string }) => {
    if (activeAccount !== account) return;

    pendingLoads.delete(resource);
    useFinancialStore.setState((state) => ({
      ...("data" in result ? { [resource]: result.data } : result),
      isLoading: isSavingSalary || pendingLoads.size > 0,
      loadStatus: {
        ...state.loadStatus,
        [resource]: "data" in result ? "ready" : "error",
      },
    }));
  };
  const promise = Promise.resolve().then(async () => {
    if (activeAccount !== account) return;

    try {
      const { data, error } = await request();
      finish(error ? { error: error.message } : { data: data ?? emptyValue });
    } catch (error) {
      finish({
        error:
          error instanceof Error ? error.message : "Falha no carregamento.",
      });
    }
  });

  pendingLoads.set(resource, promise);
  useFinancialStore.setState((state) => ({
    isLoading: true,
    error: null,
    loadStatus: { ...state.loadStatus, [resource]: "loading" },
  }));
  return promise;
}

export const useFinancialStore = create<FinancialStore>((set, get) => ({
  setActiveUserId: (userId) => {
    if (activeAccount.userId === userId) return;

    activeAccount = { userId };
    pendingLoads.clear();
    isSavingSalary = false;
    set((state) => ({
      accountVersion: state.accountVersion + 1,
      spendingPeriod: loadSpendingPeriod(userId),
      salary: null,
      categories: [],
      expenses: [],
      isLoading: false,
      error: null,
      loadStatus: initialLoadStatus,
    }));
  },
  accountVersion: 0,
  spendingPeriod: defaultSpendingPeriod,

  saveSpendingPeriod: (userId, option) => {
    if (activeAccount.userId !== userId) return false;

    try {
      localStorage.setItem(spendingPeriodKey(userId), option);
    } catch {
      return false;
    }

    set({ spendingPeriod: option });
    return true;
  },

  salary: null,
  categories: [],
  expenses: [],

  selectedMonth: new Date().getMonth() + 1,
  selectedYear: new Date().getFullYear(),

  isLoading: false,
  error: null,
  loadStatus: initialLoadStatus,

  setPeriod: (month, year) => {
    set({
      selectedMonth: month,
      selectedYear: year,
    });
  },

  loadExpenses: (userId) =>
    load(
      userId,
      "expenses",
      () =>
        supabase
          .from("expenses")
          .select("*")
          .eq("user_id", userId)
          .order("data_gasto", { ascending: false }),
      []
    ),

  loadSalary: (userId) =>
    load(
      userId,
      "salary",
      () =>
        supabase
          .from("salaries")
          .select("id, user_id, valor, created_at")
          .eq("user_id", userId)
          .maybeSingle(),
      null
    ),

  saveSalary: async (userId, valor) => {
    const account = activeAccount;
    if (account.userId !== userId || isSavingSalary) return false;

    isSavingSalary = true;
    set({ isLoading: true, error: null });

    try {
      const { data, error } = await supabase
        .from("salaries")
        .upsert(
          {
            user_id: userId,
            valor,
          },
          {
            onConflict: "user_id",
          }
        )
        .select("id, user_id, valor, created_at")
        .single();

      if (activeAccount !== account) return false;
      if (error || !data) {
        set({ error: error?.message ?? "Falha ao salvar o salário." });
        return false;
      }
      set({
        salary: data,
        loadStatus: { ...get().loadStatus, salary: "ready" },
      });
      return true;
    } catch (error) {
      if (activeAccount === account) {
        set({
          error:
            error instanceof Error
              ? error.message
              : "Falha ao salvar o salário.",
        });
      }
      return false;
    } finally {
      if (activeAccount === account) {
        isSavingSalary = false;
        set({ isLoading: pendingLoads.size > 0 });
      }
    }
  },

  loadCategories: (userId) =>
    load(
      userId,
      "categories",
      () =>
        supabase
          .from("categories")
          .select("id, user_id, nome, cor, created_at")
          .eq("user_id", userId)
          .order("nome"),
      []
    ),

  createCategory: async (userId, nome, cor) => {
    const account = activeAccount;
    if (account.userId !== userId) return false;

    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: userId,
        nome,
        cor,
      })
      .select()
      .single();

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });
      return false;
    }

    set((state) => ({
      categories: [...state.categories, data],
    }));

    return true;
  },

  updateCategory: async (id, nome, cor) => {
    const account = activeAccount;
    if (!account.userId) return false;

    const { data, error } = await supabase
      .from("categories")
      .update({ nome, cor })
      .eq("id", id)
      .select()
      .single();

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });
      return false;
    }

    set((state) => ({
      categories: state.categories.map((category) =>
        category.id === id ? data : category
      ),
    }));

    return true;
  },

  deleteCategory: async (id) => {
    const account = activeAccount;
    if (!account.userId) return false;

    const { error } = await supabase.from("categories").delete().eq("id", id);

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });

      return false;
    }

    set((state) => ({
      categories: state.categories.filter((category) => category.id !== id),
    }));

    return true;
  },

  createExpense: async (userId, expense: ExpenseInput) => {
    const account = activeAccount;
    if (account.userId !== userId) return false;

    const { data, error } = await supabase
      .from("expenses")
      .insert({
        user_id: userId,
        ...expense,
      })
      .select()
      .single();

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });
      return false;
    }

    set((state) => ({
      expenses: [data, ...state.expenses],
      error: null,
    }));

    return true;
  },

  updateExpense: async (id, expense: ExpenseInput) => {
    const account = activeAccount;
    if (!account.userId) return false;

    const { data, error } = await supabase
      .from("expenses")
      .update(expense)
      .eq("id", id)
      .select()
      .single();

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });
      return false;
    }

    set((state) => ({
      expenses: state.expenses.map((item) => (item.id === id ? data : item)),
      error: null,
    }));

    return true;
  },

  deleteExpense: async (id) => {
    const account = activeAccount;
    if (!account.userId) return false;

    const { error } = await supabase.from("expenses").delete().eq("id", id);

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });
      return false;
    }

    set((state) => ({
      expenses: state.expenses.filter((item) => item.id !== id),
      error: null,
    }));

    return true;
  },

  deleteAllExpenses: async (userId) => {
    const account = activeAccount;
    if (account.userId !== userId) return false;

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("user_id", userId);

    if (activeAccount !== account) return false;

    if (error) {
      set({ error: error.message });
      return false;
    }

    set({
      expenses: [],
      error: null,
    });

    return true;
  },
}));
