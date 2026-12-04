import { useEffect, useState, type FormEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { NumericFormat } from "react-number-format";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useLocalDate } from "@/hooks/useLocalDate";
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
  const savedOption = useFinancialStore((state) => state.spendingPeriod);
  const saveSpendingPeriod = useFinancialStore(
    (state) => state.saveSpendingPeriod
  );
  const [draft, setDraft] = useState<SpendingPeriodOption | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">(
    "idle"
  );
  const selectedOption = draft ?? savedOption;
  const hasChange = selectedOption !== savedOption;
  const today = useLocalDate();
  const period = getSpendingPeriod(selectedOption, today);

  const changePeriod = (value: string) => {
    const result = spendingPeriodSchema.safeParse(value);
    if (!result.success) return;

    setDraft(result.data === savedOption ? null : result.data);
    setSaveStatus("idle");
  };

  const submitPeriod = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasChange) return;

    if (!saveSpendingPeriod(userId, selectedOption)) {
      setSaveStatus("error");
      return;
    }

    setDraft(null);
    setSaveStatus("saved");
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
          neste navegador.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={submitPeriod}>
          <div className="space-y-2">
            <Label htmlFor="spending-period">Início do período</Label>
            <select
              id="spending-period"
              className="h-9 w-full rounded-2xl border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              value={selectedOption}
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
              disabled={!hasChange}
            >
              Salvar
            </Button>
          </div>
          {saveStatus === "error" && (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível salvar o período neste navegador. Tente
              novamente.
            </p>
          )}
          {saveStatus === "saved" && (
            <p role="status" className="text-sm text-muted-foreground">
              Período salvo.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

export default function Budget() {
  const user = useAuthStore((state) => state.user);

  const salary = useFinancialStore((state) => state.salary);
  const loadSalary = useFinancialStore((state) => state.loadSalary);
  const saveSalary = useFinancialStore((state) => state.saveSalary);
  const isLoading = useFinancialStore((state) => state.isLoading);
  const error = useFinancialStore((state) => state.error);

  const [salaryMessage, setSalaryMessage] = useState("");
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
    if (user) {
      loadSalary(user.id);
    }
  }, [user, loadSalary]);

  useEffect(() => {
    reset({
      valor: salary?.valor ?? 0,
    });
  }, [salary, reset]);

  const onSubmit = async (data: SalaryFormData) => {
    setIsActionLoading(true);

    if (!user) return;

    try {
      await saveSalary(user.id, data.valor);

      setSalaryMessage("Salário atualizado com sucesso");

      setTimeout(() => {
        setSalaryMessage("");
      }, 3000);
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
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="salario">Valor do salário</Label>

                <Controller
                  name="valor"
                  control={control}
                  render={({ field }) => (
                    <NumericFormat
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
                    />
                  )}
                />

                {errors.valor && (
                  <p className="text-sm text-destructive">
                    {errors.valor.message}
                  </p>
                )}
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              {salaryMessage && (
                <p className="text-sm text-center text-chateau-green-500 space-y-2 bg-chateau-green-100 p-2 rounded-2xl">
                  {salaryMessage}
                </p>
              )}

              <div className="flex justify-end">
                <Button
                  className="btn-ok-w-max"
                  type="submit"
                  disabled={isLoading || isActionLoading}
                >
                  {isActionLoading ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        {user && <SpendingPeriodSettings key={user.id} userId={user.id} />}
      </div>
    </>
  );
}
