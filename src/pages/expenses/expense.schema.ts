import { z } from "zod";

export const expenseSchema = z
  .object({
    nome: z.string().min(2, "Informe o nome da despesa"),
    descricao: z.string().max(500, "A descrição é muito longa"),
    valor: z.number().positive("Informe um valor maior que zero"),
    data_gasto: z.string().min(1, "Informe a data do gasto"),
    categoria_id: z.string().min(1, "Selecione uma categoria"),
    status_pagamento: z.enum(["a_pagar", "pago", "atrasado"]),
    tipo_despesa: z.enum(["fixa", "variavel"]),
    total_parcelas: z
      .number()
      .int("Informe um número inteiro de parcelas")
      .min(1, "Informe pelo menos uma parcela")
      .max(60, "O limite é de 60 parcelas"),
  })
  .superRefine((data, context) => {
    if (Math.round(data.valor * 100) < data.total_parcelas) {
      context.addIssue({
        code: "custom",
        path: ["total_parcelas"],
        message: "O valor precisa ter pelo menos um centavo por parcela",
      });
    }
  });

export type ExpenseFormData = z.infer<typeof expenseSchema>;

export const paymentStatuses = [
  { value: "a_pagar", label: "A Pagar" },
  { value: "pago", label: "Pago" },
  { value: "atrasado", label: "Atrasado" },
] as const;

export const expenseTypes = [
  { value: "fixa", label: "Fixa" },
  { value: "variavel", label: "Variável" },
] as const;
