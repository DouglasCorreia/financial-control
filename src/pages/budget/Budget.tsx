import { useEffect, useState, type FormEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { NumericFormat } from "react-number-format";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useLocalDate } from "@/hooks/useLocalDate";
import { useToast } from "@/hooks/useToast";
import {
  formatSpendingPeriod,
  getSpendingPeriod,
  spendingPeriodSchema,
  type SpendingPeriodOption,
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
import { InfoNote } from "@/components/ui/info-note";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const salarySchema = z.object({
  valor: z.number().positive("Informe um salário maior que zero"),
});

type SalaryFormData = z.infer<typeof salarySchema>;

const spendingPeriodLabels: Record<SpendingPeriodOption, string> = {
  "calendar-month": "Mês civil",
  "fifth-business-day": "5º dia útil",
  "last-business-day": "Último dia útil",
};

function SpendingPeriodSettings({ userId }: { userId: string }) {
  const { notify } = useToast();
  const savedOption = useFinancialStore((state) => state.spendingPeriod);
  const loadStatus = useFinancialStore(
    (state) => state.loadStatus.spendingPeriod
  );
  const loadSpendingPeriod = useFinancialStore(
    (state) => state.loadSpendingPeriod
  );
  const saveSpendingPeriod = useFinancialStore(
    (state) => state.saveSpendingPeriod
  );
  const isSaving = useFinancialStore((state) => state.isSavingSpendingPeriod);
  const [draft, setDraft] = useState<SpendingPeriodOption | null>(null);
  const selectedOption = draft ?? savedOption;
  const hasChange = selectedOption !== savedOption;
  const today = useLocalDate();
  const period = selectedOption && getSpendingPeriod(selectedOption, today);

  const changePeriod = (value: string) => {
    const result = spendingPeriodSchema.safeParse(value);
    if (!result.success) return;

    setDraft(result.data === savedOption ? null : result.data);
  };

  const submitPeriod = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasChange || !selectedOption || isSaving) return;

    if (!(await saveSpendingPeriod(userId, selectedOption))) {
      notify(
        "error",
        "Não foi possível salvar o período de gastos. Tente novamente."
      );
      return;
    }

    setDraft(null);
    notify("success", "Período salvo.");
  };

  return (
    <Card
      className="card-full"
      role="region"
      aria-labelledby="spending-period-title"
    >
      <CardHeader>
        <CardTitle id="spending-period-title">Período de gastos</CardTitle>
        <CardDescription>
          Escolha quando começa o período usado na visão geral. A opção é salva
          na sua conta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loadStatus === "error" ? (
          <div className="space-y-3">
            <p className="text-sm text-destructive">
              O período de gastos está indisponível.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadSpendingPeriod(userId)}
            >
              Tentar novamente
            </Button>
          </div>
        ) : loadStatus === "ready" && period ? (
          <form className="space-y-3" onSubmit={submitPeriod}>
            <div className="space-y-2">
              <Label htmlFor="spending-period">Início do período</Label>
              <select
                id="spending-period"
                className="h-9 w-full rounded-2xl border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                value={selectedOption ?? ""}
                disabled={isSaving}
                onChange={(event) => changePeriod(event.target.value)}
                aria-describedby="spending-period-help"
              >
                {spendingPeriodSchema.options.map((value) => (
                  <option key={value} value={value}>
                    {spendingPeriodLabels[value]}
                  </option>
                ))}
              </select>
              <p
                id="spending-period-help"
                className="text-sm text-muted-foreground"
              >
                A contagem de dias úteis inclui feriados de segunda a sexta.
              </p>
            </div>
            <InfoNote aria-live="polite" aria-atomic="true">
              {hasChange ? "Prévia do período" : "Período atual"}{" "}
              <strong className="font-semibold">
                {formatSpendingPeriod(period)}
              </strong>
            </InfoNote>
            <div className="flex justify-end">
              <Button
                className="btn-ok-w-max"
                type="submit"
                disabled={!hasChange || isSaving}
              >
                {isSaving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            Carregando período de gastos...
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function Budget() {
  const { notify } = useToast();
  const userId = useAuthStore((state) => state.user?.id);

  const salary = useFinancialStore((state) => state.salary);
  const loadSalary = useFinancialStore((state) => state.loadSalary);
  const saveSalary = useFinancialStore((state) => state.saveSalary);
  const loadStatus = useFinancialStore((state) => state.loadStatus.salary);

  const [isActionLoading, setIsActionLoading] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SalaryFormData>({
    resolver: zodResolver(salarySchema),
    defaultValues: {
      valor: salary?.valor ?? 0,
    },
  });

  useEffect(() => {
    if (userId) {
      void loadSalary(userId);
    }
  }, [userId, loadSalary]);

  useEffect(() => {
    reset({
      valor: salary?.valor ?? 0,
    });
  }, [salary, reset]);

  const onSubmit = async (data: SalaryFormData) => {
    if (!userId || isActionLoading) return;
    setIsActionLoading(true);

    try {
      const saved = await saveSalary(userId, data.valor);
      if (saved) {
        notify("success", "Salário salvo.");
      } else {
        notify("error", "Não foi possível salvar o salário. Tente novamente.");
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <>
      <div className="w-full max-w-2xl space-y-6">
        <Card className="card-full">
          <CardHeader>
            <CardTitle>Salário</CardTitle>

            <CardDescription>Atualize ou adicione seu salário.</CardDescription>
          </CardHeader>

          <CardContent className="space-y-8">
            {loadStatus === "error" ? (
              <div className="space-y-3">
                <p className="text-sm text-destructive">
                  O salário está indisponível.
                </p>
                {userId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadSalary(userId)}
                  >
                    Tentar novamente
                  </Button>
                )}
              </div>
            ) : loadStatus === "loading" ? (
              <p className="text-sm text-muted-foreground">
                Carregando salário...
              </p>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="salario">Valor do salário</Label>

                  <Controller
                    name="valor"
                    control={control}
                    render={({ field }) => (
                      <NumericFormat
                        id="salario"
                        className="input"
                        customInput={Input}
                        getInputRef={field.ref}
                        value={field.value ?? ""}
                        onValueChange={(values) => {
                          field.onChange(values.floatValue);
                        }}
                        thousandSeparator="."
                        decimalSeparator=","
                        prefix="R$ "
                        decimalScale={2}
                        fixedDecimalScale
                        allowNegative={false}
                        type="text"
                        inputMode="decimal"
                        placeholder="R$ 0,00"
                        aria-invalid={Boolean(errors.valor)}
                        aria-describedby={
                          errors.valor ? "salario-error" : undefined
                        }
                      />
                    )}
                  />

                  {errors.valor && (
                    <p id="salario-error" className="text-sm text-destructive">
                      {errors.valor.message}
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    className="btn-ok-w-max"
                    type="submit"
                    disabled={isActionLoading}
                  >
                    {isActionLoading ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
        {userId && <SpendingPeriodSettings key={userId} userId={userId} />}
      </div>
    </>
  );
}
