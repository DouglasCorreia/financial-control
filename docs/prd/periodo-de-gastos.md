# Período de gastos

**Status** — Implementado.

O usuário pode registrar uma despesa com a data em que ela ocorreu e acompanhar o saldo desde a data prevista do último pagamento. Na seção **Período de gastos** da tela de salário, o seletor mostra uma prévia das datas. O botão **Salvar período** aplica a escolha e a guarda por conta e navegador.

## Regras

| Opção              | Início do período                     |
| ------------------ | ------------------------------------- |
| Mês civil (padrão) | Primeiro dia do mês.                  |
| 5º dia útil        | Quinto dia de segunda a sexta no mês. |
| Último dia útil    | Último dia de segunda a sexta no mês. |

O período inclui o dia de início e vai até a véspera do próximo início. Feriados de segunda a sexta contam para o cálculo. As datas usam o calendário local do navegador. Por exemplo, com **5º dia útil**, uma despesa de 04/12/2026 pertence ao período de 06/11/2026 a 06/12/2026.

## Critérios de aceite

- A tela de salário mostra o intervalo vigente e permite escolher o período antes de cadastrar um salário.
- O dashboard usa esse intervalo no total gasto, no saldo, nas categorias e na comparação entre salário e gastos.
- **Gastos por categoria** lista até 10 categorias do período, da maior para a menor despesa total. Quando há mais categorias, **Ver todos** expande a lista no próprio painel.
- O gráfico anual usa meses civis. A listagem de despesas oferece o histórico com filtros manuais.
- A escolha salva é restaurada ao entrar na mesma conta neste navegador. Se a gravação falhar, o app mantém o período aplicado no dashboard e permite tentar salvar a seleção novamente.
