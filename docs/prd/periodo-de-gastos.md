# Período de gastos

**Status** — Implementado.

O usuário pode registrar uma despesa com a data em que ela ocorreu e acompanhar o saldo desde a data prevista do último pagamento. Na seção **Período de gastos** da tela de salário, o seletor mostra uma prévia das datas. O botão **Salvar** aplica a escolha após gravá-la na conta.

## Regras

| Opção              | Início do período                     |
| ------------------ | ------------------------------------- |
| Mês civil (padrão) | Primeiro dia do mês.                  |
| 5º dia útil        | Quinto dia de segunda a sexta no mês. |
| Último dia útil    | Último dia de segunda a sexta no mês. |

O período inclui o dia de início e vai até a véspera do próximo início. Feriados de segunda a sexta contam para o cálculo. As datas usam o calendário local do navegador. Por exemplo, com **5º dia útil**, uma despesa de 04/12/2026 pertence ao período de 06/11/2026 a 06/12/2026.

## Critérios de aceite

- A tela de salário mostra o intervalo vigente e permite escolher o período antes de cadastrar um salário.
- O dashboard usa esse intervalo no total gasto, no saldo e nos gastos por categoria.
- **Gastos por categoria** lista até 10 categorias do período, da maior para a menor despesa total. Quando há mais categorias, **Ver todos** expande a lista no próprio painel.
- O gráfico anual **Receitas e despesas por mês civil** ocupa toda a largura da área de conteúdo do dashboard. O seletor abre no ano civil atual e oferece os anos anteriores com despesas registradas, do mais recente para o mais antigo.
- As barras comparam as despesas de cada mês do ano selecionado com o salário cadastrado atualmente, usado como referência de receita.
- Se o salário estiver indisponível, o gráfico continua mostrando as despesas.
- A listagem de despesas oferece o histórico com filtros manuais.
- A escolha salva no perfil é carregada ao entrar na mesma conta em qualquer navegador ou dispositivo. Quem tinha a preferência salva apenas no navegador precisa salvar a opção novamente na conta.
- Se a leitura falhar, o dashboard sinaliza que os totais do período estão indisponíveis e permite repetir a consulta. Se a gravação falhar, o app mantém o período aplicado no dashboard e permite tentar salvar a seleção novamente.
