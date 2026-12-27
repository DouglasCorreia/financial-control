import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { NumericFormat } from "react-number-format";

import { toLocalDateKey } from "@/lib/spending-period";
import type { Category, Expense } from "@/types";

import {
  expenseSchema,
  expenseTypes,
  paymentStatuses,
  type ExpenseFormData,
} from "@/pages/expenses/expense.schema";
import { calculateExpenseInstallments } from "@/pages/expenses/expense-installments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { InfoNote } from "@/components/ui/info-note";

type ExpenseDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
  initialExpense?: Expense | null;
  categories: Category[];
  isLoading: boolean;
  isActionLoading: boolean;
  onSubmit: (data: ExpenseFormData) => Promise<boolean>;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);

const getDefaultValues = (
  expense?: Expense | null,
  initialExpense?: Expense | null
): ExpenseFormData => {
  const source = expense ?? initialExpense;

  return {
    nome: source?.nome ?? "",
    descricao: source?.descricao ?? "",
    valor: source?.valor ?? 0,
    data_gasto: source?.data_gasto ?? toLocalDateKey(new Date()),
    categoria_id: source?.categoria_id ?? "",
    status_pagamento:
      (source?.status_pagamento as ExpenseFormData["status_pagamento"]) ??
      "a_pagar",
    tipo_despesa: source?.tipo_despesa ?? "variavel",
    total_parcelas: expense?.total_parcelas ?? 1,
  };
};

export default function ExpenseDialog({
  open,
  onOpenChange,
  expense,
  initialExpense,
  categories,
  isLoading,
  isActionLoading,
  onSubmit,
}: ExpenseDialogProps) {
  const form = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: getDefaultValues(expense, initialExpense),
  });
  const { reset, setValue } = form;
  const isEditing = Boolean(expense);
  const totalParcelas = useWatch({
    control: form.control,
    name: "total_parcelas",
  });
  const valor = useWatch({ control: form.control, name: "valor" });
  const dataGasto = useWatch({ control: form.control, name: "data_gasto" });
  const installmentPreview = calculateExpenseInstallments(
    valor,
    totalParcelas,
    dataGasto
  );
  const installmentValueLabels = [
    ...new Set(installmentPreview.map((installment) => installment.valor)),
  ].map(formatCurrency);

  useEffect(() => {
    if (!isEditing && totalParcelas > 1) {
      setValue("status_pagamento", "a_pagar");
    }
  }, [isEditing, setValue, totalParcelas]);

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(expense, initialExpense));
    }
  }, [expense, initialExpense, open, reset]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isActionLoading) return;

    if (!nextOpen) {
      reset(getDefaultValues());
    }

    onOpenChange(nextOpen);
  };

  const handleSubmit = async (data: ExpenseFormData) => {
    const success = await onSubmit(data);

    if (success) {
      reset(getDefaultValues());
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar despesa" : "Nova despesa"}
          </DialogTitle>
          <DialogDescription>Preencha os dados da despesa.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="expense-name">* Nome</Label>
              <Input
                className="input"
                id="expense-name"
                {...form.register("nome")}
              />
              {form.formState.errors.nome && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.nome.message}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-2">
              <Label htmlFor="expense-category">* Categoria</Label>
              <NativeSelect
                id="expense-category"
                {...form.register("categoria_id")}
              >
                <option value="">Selecione uma categoria</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nome}
                  </option>
                ))}
              </NativeSelect>
              {form.formState.errors.categoria_id && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.categoria_id.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="expense-value">
                * {isEditing ? "Valor da parcela" : "Valor total"}
              </Label>
              <Controller
                name="valor"
                control={form.control}
                render={({ field }) => (
                  <NumericFormat
                    customInput={Input}
                    getInputRef={field.ref}
                    value={field.value || ""}
                    onValueChange={(values) =>
                      field.onChange(values.floatValue ?? 0)
                    }
                    thousandSeparator="."
                    decimalSeparator=","
                    prefix="R$ "
                    decimalScale={2}
                    fixedDecimalScale
                    allowNegative={false}
                    type="text"
                    inputMode="decimal"
                    placeholder="R$ 0,00"
                    className="input"
                    id="expense-value"
                  />
                )}
              />
              {form.formState.errors.valor && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.valor.message}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-2">
              <Label htmlFor="expense-type">Tipo de despesa</Label>
              <NativeSelect
                id="expense-type"
                {...form.register("tipo_despesa")}
              >
                {expenseTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </NativeSelect>
              {form.formState.errors.tipo_despesa && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.tipo_despesa.message}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-2">
              <Label htmlFor="expense-installments">Parcelas</Label>
              <Input
                className="input"
                id="expense-installments"
                type="number"
                min="1"
                max="60"
                step="1"
                inputMode="numeric"
                disabled={isEditing}
                {...form.register("total_parcelas", { valueAsNumber: true })}
              />
              {form.formState.errors.total_parcelas && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.total_parcelas.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="col-span-2 space-y-2 sm:col-span-1">
              <Label htmlFor="expense-date">* Data do gasto</Label>
              <Input
                className="input block w-full min-w-0 max-w-full"
                id="expense-date"
                type="date"
                {...form.register("data_gasto")}
              />
              {form.formState.errors.data_gasto && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.data_gasto.message}
                </p>
              )}
            </div>

            <div className="col-span-2 space-y-2 sm:col-span-1">
              <Label htmlFor="expense-status">Status</Label>
              <NativeSelect
                id="expense-status"
                disabled={!isEditing && totalParcelas > 1}
                {...form.register("status_pagamento")}
              >
                {paymentStatuses.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="expense-description">Descrição</Label>
            <textarea
              id="expense-description"
              className="field-focus min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              {...form.register("descricao")}
            />
            {form.formState.errors.descricao && (
              <p className="text-sm text-destructive">
                {form.formState.errors.descricao.message}
              </p>
            )}
          </div>

          {!isEditing && totalParcelas > 1 && installmentPreview.length > 0 && (
            <InfoNote aria-live="polite" aria-atomic="true">
              Serão criadas {totalParcelas} parcelas. Cada uma ficará em{" "}
              {installmentValueLabels.join(" ou ")}. Todas começarão como "A
              pagar".
            </InfoNote>
          )}

          {isEditing && totalParcelas > 1 && (
            <InfoNote>
              Esta alteração afeta somente a parcela {expense?.numero_parcela}/
              {expense?.total_parcelas}.
            </InfoNote>
          )}

          <DialogFooter className="flex-row justify-end gap-4 border-0 bg-transparent max-xs:justify-center">
            <Button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={isActionLoading}
              className="btn-cancel-w-max"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isLoading || isActionLoading}
              className="btn-ok-w-max"
            >
              {isLoading || isActionLoading ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
