# PRD — Últimos gastos no dashboard

> Tipo — PRD de feature · Data — 2026-12-20
>
> **Status** — Implementada
>
> <!-- Valores possíveis: "Aguardando implementação" | "Implementada". Atualize o status quando todas as specs estiverem concluídas. -->

## 1. Visão geral

A seção **Últimos gastos** mostra até cinco despesas da conta no dashboard. Ela fica logo abaixo dos cartões de resumo e acima de **Gastos por categoria**.

## 2. Problema que resolve

O dashboard apresenta totais e agrupamentos. Para identificar quais despesas ocorreram recentemente, a pessoa precisa abrir a página **Despesas** e procurar os lançamentos.

## 3. Público-alvo

Pessoas autenticadas que acompanham suas finanças no Save Money pelo computador ou celular.

## 4. Objetivo do recorte atual

Permitir a consulta dos gastos mais recentes assim que a pessoa abre o dashboard, inclusive quando o período atual ainda não tem despesas.

## 5. Funcionalidades

### Essenciais

- Exibir a seção **Últimos gastos** entre o resumo e **Gastos por categoria**.
- Listar até cinco despesas do histórico da conta com nome, data do gasto e valor.
- Distinguir a ausência de despesas da falha de carregamento.

### Desejáveis

O recorte atual se concentra na consulta rápida que a lista oferece.

## 6. Fora do escopo

Cadastro, edição, exclusão e filtros na nova seção, além de paginação e alterações nos cálculos do dashboard. A página **Despesas** continua atendendo à consulta completa e ao gerenciamento dos lançamentos.

## 7. Regras de negócio

### Decisões confirmadas

- A seção aparece abaixo dos cartões de resumo e acima de **Gastos por categoria**.
- A lista contém no máximo cinco despesas do histórico completo da conta, independentemente do período de gastos ativo e do ano selecionado no gráfico.

### Regras propostas

- A recência é definida pela data em que o gasto ocorreu, da mais recente para a mais antiga. A lista considera datas até o dia atual no calendário local, inclusive.
- Gastos com a mesma data são ordenados pelo registro mais recente. Se a data de registro de uma despesa estiver ausente, ela fica depois das despesas com registro datado. Empates restantes seguem uma ordem fixa pelo identificador da despesa.
- Despesas de qualquer status de pagamento são elegíveis. A lista apresenta o nome, a data civil em português do Brasil e o valor em reais.
- A consulta respeita o isolamento por conta. Uma falha de carregamento exibe **Dados indisponíveis.** Uma consulta bem-sucedida com zero gastos elegíveis exibe **Nenhum gasto registrado até hoje.**

## 8. Fluxos principais

### Fluxo 1 — Consulta de gastos recentes

1. A pessoa autenticada abre o dashboard.
2. Depois do carregamento, confere **Últimos gastos** entre os cartões de resumo e a lista por categoria.
3. A seção mostra as despesas elegíveis disponíveis, limitadas a cinco. Quando a lista está vazia ou indisponível, a seção informa o estado correspondente.

## 9. Critérios de aceite

- Com sete despesas elegíveis na conta, o dashboard apresenta exatamente as cinco mais recentes.
- Com três despesas elegíveis, mesmo que todas sejam de períodos anteriores, o dashboard apresenta as três.
- A troca do ano no gráfico ou da preferência de período conserva os mesmos resultados quando o histórico e a data de referência são os mesmos.
- A seção segue a mesma ordem de leitura em telas largas e estreitas. Datas e valores permanecem legíveis quando o nome de uma despesa é longo.
- Uma falha na consulta de despesas apresenta indisponibilidade. Uma falha em salário, categorias ou período preserva a lista quando as despesas estão disponíveis e o dashboard terminou de carregar.

## 10. Stack

React, TypeScript e Vite para a aplicação web. Tailwind e os componentes da interface existente para apresentação. Zustand e Supabase para acesso aos dados da conta autenticada.

## 11. Justificativa da stack

O dashboard já consulta o histórico de despesas da conta. O recorte reutiliza esses dados, o carregamento da tela, os padrões de cartão e a formatação brasileira do produto.

## 12. Fases de construção

### Fase 1 — Consulta rápida no dashboard

Entregar a seção com seleção dos gastos, apresentação responsiva e estados da consulta. A Spec 01 cobre a entrega completa.

## 13. Specs funcionais detalhadas

### Spec 01 — Cartão de últimos gastos

- **Fase** — Consulta rápida no dashboard.
- **Objetivo** — Apresentar até cinco despesas entre os cartões de resumo e **Gastos por categoria**.
- **Intenção** — Permitir que a pessoa reconheça seus lançamentos recentes sem sair do dashboard.
- **Contexto** — A pessoa autenticada já consulta o saldo e os gastos por categoria no dashboard e gerencia o histórico completo na página **Despesas**.
- **Atores** — Pessoa autenticada consultando a própria conta.
- **Descrição do comportamento** — Após o carregamento do dashboard, a seção apresenta uma lista da mais recente para a mais antiga. Cada item mostra nome, data do gasto e valor. A seção exibe uma mensagem quando não há gastos elegíveis ou quando o histórico de despesas está indisponível.
- **Entradas e saídas** — Histórico de despesas da conta, dia civil local e resultado do carregamento. A saída é uma lista com até cinco itens ou a mensagem correspondente ao estado da consulta.
- **Dados e entidades envolvidos** — Despesa com nome, data do gasto, valor, status de pagamento e data de registro quando disponível. A conta autenticada define o histórico consultado.
- **Estados e transições** — O dashboard mantém seu carregamento existente. Quando a consulta de despesas termina, a seção apresenta a lista, o estado vazio ou a indisponibilidade. A lista é recalculada quando o histórico ou o dia civil mudar. Na troca de conta, a seção passa a usar apenas os dados da conta ativa.
- **Regras de negócio** — Considerar o histórico completo da conta. Selecionar despesas com data válida até o dia atual, de qualquer status. Ordenar pela data do gasto e, em caso de empate, pela data de registro mais recente. Registros sem essa data ficam depois dos registros datados no mesmo dia do gasto. Resolver os empates restantes pelo identificador da despesa, em ordem crescente. Aplicar o limite após a ordenação.
- **Validações** — A consulta segue o acesso da conta autenticada. Valores são exibidos em reais e datas no padrão brasileiro, respeitando o dia civil registrado. A seção é de consulta e não recebe dados digitados.
- **Fluxo do usuário**
  1. Abrir o dashboard da conta autenticada.
  2. Ler os gastos recentes ou o estado da consulta no cartão abaixo do resumo.
- **Casos de borda e erros** — Com menos de cinco gastos, mostrar apenas os disponíveis. O lançamento com data futura fica fora da lista enquanto essa data não chegar. Uma falha na consulta de despesas exibe **Dados indisponíveis.** Se a consulta for bem-sucedida e todos os lançamentos forem futuros ou o histórico estiver vazio, exibir **Nenhum gasto registrado até hoje.**
- **Impacto no existente** — O cartão entra na ordem de leitura entre o resumo e as categorias. Os filtros, cálculos de período e ações da página **Despesas** seguem suas regras atuais.
- **Critérios de aceite**
  - Dado um histórico com mais de cinco gastos elegíveis, quando a pessoa abre o dashboard, então vê os cinco mais recentes com nome, data e valor.
  - Dadas duas despesas no mesmo dia, quando ambas têm data de registro, então a mais recentemente registrada vem primeiro.
  - Dadas despesas registradas com datas de hoje e de amanhã, quando a lista é exibida hoje, então o gasto de hoje pode aparecer e o de amanhã fica fora.
  - Dado um histórico carregado com despesas de períodos anteriores, quando o período vigente não tem gastos, então a seção continua elegível para mostrar as despesas anteriores.
  - Dada uma falha ao carregar despesas, quando o dashboard termina de carregar, então a seção exibe indisponibilidade. Com carregamento bem-sucedido e nenhum gasto elegível, exibe o estado vazio.
  - Dada uma troca de conta, quando a nova sessão abre o dashboard, então a seção apresenta somente as despesas da conta ativa.
- **Definição de pronto** — A posição do cartão, a ordem e o limite da lista, os estados vazio e de falha e a legibilidade em computador e celular foram verificados.
- **Dependências** — Acesso às despesas da conta autenticada e estados de carregamento já usados no dashboard.
- **Fora do escopo desta spec** — Ações por linha, filtros, paginação e alteração dos indicadores e gráficos.

## 14. Ordem recomendada de implementação

1. Entregar a Spec 01 em uma única etapa, cobrindo a lista e seus estados de consulta.
