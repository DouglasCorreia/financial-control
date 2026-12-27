# Visão do projeto

## Produto e objetivo

Save Money é uma aplicação web de controle financeiro pessoal. Permite registrar salário e despesas, organizar gastos por categorias e acompanhar pagamentos e saldo disponível.

O público é formado por pessoas que desejam acompanhar suas próprias finanças. Cada conta acessa seus próprios dados financeiros.

## Funcionalidades existentes

- Autenticação: cadastro, login, logout e rotas privadas.
- Em Configurações, é possível atualizar o nome e alterar a senha do perfil.
- Salário e período de gastos: edição do valor mensal e escolha do início do ciclo de acompanhamento.
- Categorias: listagem em tabela, criação, edição e exclusão, com nome e cor configurável.
- Despesas: criação, edição, exclusão individual e em lote, associação com categorias, classificação fixa/variável, parcelamento, filtros, ordenação, seleção e paginação.
- Pagamentos: acompanhamento dos estados `A pagar`, `Pago` e `Atrasado`.
- O dashboard reúne o resumo de salário, gastos e saldo, até cinco gastos recentes do histórico da conta, a lista de gastos por categoria e o gráfico de receitas e despesas por mês civil com seleção de ano.
- Interface: temas claro e escuro, valores em reais e apresentação em português brasileiro.

## Fluxo principal

1. O usuário cria uma conta ou entra com e-mail e senha.
2. Registra seu salário e organiza suas categorias.
3. Cadastra despesas com valor, data, categoria, tipo e status de pagamento; compras parceladas geram uma linha por parcela.
4. Acompanha e atualiza as despesas na listagem, com filtro por intervalo de datas na coluna Data.
5. Consulta o dashboard para visualizar sua situação financeira.

## Regras e limites

- O acesso a dados financeiros depende da autenticação e do isolamento por usuário no Supabase, com RLS.
- Valores de salário e despesas são positivos, conforme os schemas dos formulários.
- `Fixa` e `Variável` são classificações informativas. Despesas fixas não geram lançamentos futuros automaticamente.
- O valor informado para um parcelamento é o total da compra. O sistema cria de 1 a 60 linhas, distribui centavos entre as parcelas e agenda as linhas mensalmente. Parcelas de uma mesma compra compartilham um grupo, mas edição e exclusão são individuais.
- Parcelas criadas em uma nova série começam como `A pagar`. Despesas não parceladas mantêm o status escolhido.
- As cores das categorias são configuráveis pelo usuário e devem ser preservadas nas visualizações.
- O resumo do dashboard usa o período de gastos escolhido na tela de salário. A preferência é salva na conta e pode ser carregada em outros dispositivos. O padrão é o mês civil. O gráfico anual agrupa despesas por mês civil e usa o salário cadastrado como referência de receita mensal. Consulte as [regras do período de gastos](prd/periodo-de-gastos.md).
- A listagem de despesas exibe as categorias como tags. Para consultar a descrição de uma despesa na listagem, abra o formulário pelo ícone de edição.
- Nos cabeçalhos da listagem de despesas, o ícone de setas abre as opções de ordenação e o funil abre o filtro da coluna.
- Operações de exclusão usam confirmação; operações em andamento devem manter os bloqueios de interface existentes.
- O produto está em desenvolvimento. Novos requisitos devem ser documentados em [PRDs](prd/README.md), sem serem apresentados como funcionalidades disponíveis antes da implementação.

## Referências

- [Arquitetura técnica](architecture.md)
- [Design e interface](DESIGN.md)
- [Índice da documentação](README.md)
