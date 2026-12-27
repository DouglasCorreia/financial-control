# Tipos e parcelamento de despesas

**Status:** implementada.

## Objetivo

Permitir classificar uma despesa como **Fixa** ou **Variável** e registrar uma
compra parcelada sem perder a visão mensal do orçamento.

## Regras

- O tipo é informativo e não cria recorrência automática.
- O valor digitado em um parcelamento é o valor total da compra.
- A quantidade aceita vai de 1 a 60 parcelas.
- Cada parcela é uma despesa independente, com data mensal e valor próprio.
- Centavos restantes após a divisão são distribuídos nas primeiras parcelas.
- O dia é preservado quando existe no mês; caso contrário, é usado o último dia
  daquele mês.
- Parcelas da mesma compra compartilham um grupo e são numeradas de `1/N` até
  `N/N`.
- Séries novas começam com todas as parcelas em `A pagar`.
- Edição e exclusão afetam somente a linha escolhida.
- A duplicação de uma parcela cria uma nova despesa independente em `1/1`.
- Lançamentos existentes são tratados como Variável e não parcelados.
- A listagem permite filtrar as colunas Tipo e Parcela. O filtro de Parcela
  seleciona despesas não parceladas ou todas as linhas de uma série pelo total
  de parcelas.

## Dados e segurança

As colunas de classificação e parcelamento ficam em `public.expenses`. A criação
de múltiplas linhas usa `create_expense_installments`, que obtém o usuário por
`auth.uid()` e executa a inserção de forma atômica. As políticas de RLS mantêm
leitura e escrita restritas ao `user_id` autenticado.

## Critérios de aceite

- R$ 100,00 em 3 parcelas resulta em R$ 33,34, R$ 33,33 e R$ 33,33.
- Uma compra iniciada em 31/01 usa 28/02 em fevereiro e volta para 31/03.
- A tabela mostra o tipo e a fração da parcela.
- Os filtros de Tipo e Parcela restringem a listagem sem alterar os dados.
- Uma falha na criação não deixa uma série parcialmente gravada.
- Alterar ou excluir uma parcela não altera as demais.
