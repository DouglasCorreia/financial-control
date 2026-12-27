import type { Session, User } from "@supabase/supabase-js";
import type { SpendingPeriodOption } from "@/lib/spending-period";

export type Salary = {
  id: string;
  user_id: string;
  valor: number;
  created_at: string | null;
};

export type Category = {
  id: string;
  user_id: string;
  nome: string;
  cor: string | null;
  created_at: string | null;
};

export type ExpenseType = "fixa" | "variavel";

export type Expense = {
  id: string;
  user_id: string;
  categoria_id: string | null;
  nome: string;
  descricao: string | null;
  valor: number;
  data_gasto: string;
  status_pagamento: string;
  tipo_despesa: ExpenseType;
  grupo_parcelamento_id: string | null;
  numero_parcela: number;
  total_parcelas: number;
  created_at: string | null;
};

export type ExpenseInput = Pick<
  Expense,
  | "categoria_id"
  | "nome"
  | "descricao"
  | "valor"
  | "data_gasto"
  | "status_pagamento"
  | "tipo_despesa"
> & {
  total_parcelas: number;
};

export type ExpenseUpdateInput = Omit<ExpenseInput, "total_parcelas">;

export type FinancialResource =
  "salary" | "categories" | "expenses" | "spendingPeriod";
export type FinancialLoadStatus = "idle" | "loading" | "ready" | "error";

export type FinancialStore = {
  setActiveUserId: (userId: string | null) => void;
  accountVersion: number;
  spendingPeriod: SpendingPeriodOption | null;
  isSavingSpendingPeriod: boolean;
  loadSpendingPeriod: (userId: string) => Promise<void>;
  saveSpendingPeriod: (
    userId: string,
    option: SpendingPeriodOption
  ) => Promise<boolean>;
  salary: Salary | null;
  categories: Category[];
  expenses: Expense[];
  selectedMonth: number;
  selectedYear: number;
  isLoading: boolean;
  error: string | null;
  loadStatus: Record<FinancialResource, FinancialLoadStatus>;
  setPeriod: (month: number, year: number) => void;
  loadExpenses: (userId: string) => Promise<void>;
  loadSalary: (userId: string) => Promise<void>;
  saveSalary: (userId: string, valor: number) => Promise<boolean>;
  loadCategories: (userId: string) => Promise<void>;
  createCategory: (
    userId: string,
    nome: string,
    cor: string
  ) => Promise<boolean>;
  updateCategory: (id: string, nome: string, cor: string) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  createExpense: (userId: string, expense: ExpenseInput) => Promise<boolean>;
  updateExpense: (id: string, expense: ExpenseUpdateInput) => Promise<boolean>;
  deleteExpense: (id: string) => Promise<boolean>;
  deleteAllExpenses: (userId: string) => Promise<boolean>;
};

export type Profile = {
  id: string;
  nome: string;
  created_at: string | null;
};

export type AuthStore = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  error: string | null;

  initialize: () => Promise<() => void>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string, nome: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  setProfile: (profile: Profile | null) => void;
};
