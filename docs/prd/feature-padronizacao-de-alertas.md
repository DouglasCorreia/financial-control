# PRD — Padronização de alertas no Save Money

> Tipo — PRD de feature · Data — 2026-12-13  
> **Status** — Aguardando implementação

## 1. Visão geral

A área autenticada usa toasts para comunicar sucesso, erro e aviso temporário. A mensagem identifica a operação e aparece na borda inferior da tela, inclusive durante a edição ou a confirmação em um diálogo.

## 2. Problema que resolve

O salário exibia uma faixa verde e o período de gastos mostrava texto abaixo do botão. O salário podia informar sucesso após uma falha de gravação. No perfil, sucesso e erro apareciam em verde. Categorias podiam mudar sem mensagem de resultado, e Despesas e Dashboard exibiam erros no corpo da página.

## 3. Público-alvo

Pessoas autenticadas que acompanham suas finanças no Save Money em computador ou celular, incluindo quem usa teclado ou leitor de tela.

## 4. Objetivo do recorte atual

Informar o resultado real das ações em Perfil, Salário e Período de gastos, Categorias, Despesas e Dashboard. Quando um carregamento falhar, indicar quais informações ficaram indisponíveis.

## 5. Funcionalidades

- Toasts de sucesso, erro e aviso com ícone, texto em português e cor semântica.
- Confirmação de salvamentos e exclusões, com aviso de exclusão parcial em lote.
- Feedback de falha de carregamento e indicação persistente junto aos dados indisponíveis.

## 6. Fora do escopo

Login, cadastro, saída, histórico de notificações e alterações de regras financeiras.

## 7. Regras de negócio

- Cada tentativa produz um resultado. Sucesso exige confirmação da operação. Falhas de validação aparecem junto ao campo correspondente.
- A prévia e o período atual ficam no cartão. A exclusão exige confirmação antes de iniciar.
- Uma falha preserva os dados editados quando a operação permite nova tentativa. No período de gastos, preserva também o período aplicado anteriormente.
- A troca de conta descarta os toasts da sessão anterior e impede que respostas tardias apareçam na outra conta.

## 8. Fluxos principais

1. O usuário salva um formulário válido ou confirma uma exclusão. O resultado aparece em um toast. Se a ação falhar, o usuário pode tentar novamente.
2. Na exclusão de despesas selecionadas, uma falha parcial mantém selecionadas as despesas que ainda precisam ser excluídas.
3. Ao abrir uma tela, o usuário recebe um toast para cada carregamento que falhar. Valores ou listas afetados ficam marcados como indisponíveis.

## 9. Critérios de aceite

- Um salário cuja gravação falhe produz somente um toast de erro e mantém o valor digitado.
- A exclusão em lote produz um único aviso com as quantidades em caso de sucesso parcial e um erro se nenhuma despesa for excluída.
- Uma falha de carregamento mantém a indicação de indisponibilidade após o fechamento do toast. Um resultado vazio ou zerado aparece somente quando os dados necessários estão disponíveis.
- O usuário pode dispensar cada toast pelo teclado ou pelo botão de fechar. O aparecimento de uma mensagem preserva o foco.

## 10. Stack

React, TypeScript, Tailwind, componentes acessíveis da interface existente, Zustand para estado e Supabase para operações remotas. A preferência de período usa o armazenamento local.

## 11. Justificativa da stack

A padronização reutiliza os temas, as validações, as fontes de dados e o isolamento por usuário do produto.

## 12. Fases de construção

1. Base de apresentação e acessibilidade, coberta pela Spec 01.
2. Integração dos resultados de ações e de carregamento, coberta pelas Specs 02 e 03.

## 13. Specs funcionais detalhadas

### Spec 01 — Apresentação dos toasts

- **Fase** — Base de apresentação e acessibilidade.
- **Objetivo e intenção** — Usar a mesma estrutura para sucesso, erro e aviso, facilitando a leitura do resultado sem interromper a tarefa.
- **Contexto e atores** — Usuário autenticado em temas claro e escuro, inclusive após interagir com um diálogo.
- **Comportamento** — O toast aparece no canto inferior direito em telas amplas e junto à borda inferior em telas estreitas. Ícone e cor indicam a severidade, e o texto identifica o resultado. O leitor de tela recebe o anúncio sem transferência automática de foco.
- **Entradas, saídas e dados conceituais** — Severidade e mensagem em português associadas à sessão produzem um toast dispensável.
- **Estados e transições** — Visível, pausado durante a interação e encerrado após dispensa ou expiração.
- **Regras e validações** — Fundo verde para sucesso, vermelho para erro e amarelo escuro para atenção, com texto e ícones brancos. Sucesso expira em cinco segundos. Erro e aviso expiram em oito. A contagem pausa sob o ponteiro ou com foco na notificação.
- **Fluxo** — A aplicação anuncia o resultado. O usuário pode acessar as notificações pelo teclado, usar o botão de fechar ou aguardar a expiração.
- **Casos de borda e erros** — A mensagem fica visível com diálogo aberto. A troca de conta descarta as mensagens da sessão anterior.
- **Impacto no existente** — Os resultados temporários passam a usar a mesma apresentação nas áreas do recorte.
- **Aceite** — Dado um resultado durante a edição de um formulário, quando o toast aparece, então o foco permanece onde estava e o usuário pode dispensar a mensagem.
- **Definição de pronto** — Verificar as três severidades, os dois temas, tela estreita e navegação por teclado.
- **Dependências** — Nenhuma.
- **Fora do escopo** — Histórico de notificações.

### Spec 02 — Resultados das operações

- **Fase** — Integração dos resultados.
- **Objetivo e intenção** — Confirmar o resultado de cada operação submetida e informar quando uma nova tentativa é necessária.
- **Contexto e atores** — Usuário autenticado altera nome, senha, salário ou período e mantém categorias e despesas.
- **Comportamento** — Exibir sucesso após gravações e exclusões concluídas. Exibir erro em caso de falha total e aviso com quantidades em caso de exclusão parcial.
- **Entradas, saídas e dados conceituais** — Um formulário válido ou exclusão confirmada produz um resultado de operação. Em lote, o resultado inclui o total excluído e o total pendente.
- **Estados e transições** — Pronto para envio, em processamento, concluído, parcialmente concluído ou falho.
- **Regras e validações** — Manter validações junto aos campos, bloqueios durante a execução e confirmação prévia para exclusões. Abrir ou cancelar um diálogo não gera toast. Duplicar só gera toast após salvar a nova despesa.
- **Fluxo** — O usuário envia ou confirma, vê o resultado e pode tentar novamente com os dados mantidos.
- **Casos de borda e erros** — Itens com falha continuam selecionados. Uma falha de armazenamento preserva o período aplicado e a escolha em edição.
- **Impacto no existente** — As mensagens de operação dentro de formulários e listas passam para o toast.
- **Aceite** — Dado que uma de duas despesas falhou na exclusão, quando o lote termina, então um aviso informa uma excluída e uma pendente, e só a pendente fica selecionada.
- **Definição de pronto** — Cobrir sucesso, falha, cancelamento e nova tentativa nos fluxos do recorte.
- **Dependências** — Spec 01.
- **Fora do escopo** — Regras de cálculo e persistência financeira.

### Spec 03 — Dados indisponíveis

- **Fase** — Integração dos resultados.
- **Objetivo e intenção** — Identificar falhas no carregamento para evitar que dados incompletos pareçam saldo zero ou lista vazia.
- **Contexto e atores** — Usuário autenticado consulta o Dashboard, o Salário, as Categorias ou as Despesas.
- **Comportamento** — Exibir um erro para cada tentativa de carregamento que falhar e indicar a indisponibilidade junto ao conteúdo afetado. Exibir os indicadores independentes que estiverem disponíveis.
- **Entradas, saídas e dados conceituais** — Resultado de carregamento de salário, categorias ou despesas. A saída combina toast e estado persistente para as listas, indicadores ou gráficos afetados.
- **Estados e transições** — Carregando, disponível ou indisponível. Uma nova tentativa pode recuperar os dados.
- **Regras e validações** — Tratar separadamente as respostas de cada recurso e respeitar a conta que iniciou a operação.
- **Fluxo** — O usuário vê a falha e a indicação junto aos dados afetados. Pode tentar novamente ou recarregar a tela.
- **Casos de borda e erros** — Carregamentos paralelos podem ter resultados diferentes. Uma resposta da conta anterior é descartada.
- **Impacto no existente** — O Dashboard mantém os indicadores que podem ser calculados com os dados disponíveis.
- **Aceite** — Dado que o salário foi carregado e as despesas falharam, quando o Dashboard renderiza, então o salário aparece e os indicadores dependentes das despesas mostram indisponibilidade.
- **Definição de pronto** — Verificar falha, recuperação, carregamentos paralelos e isolamento entre contas.
- **Dependências** — Spec 01.
- **Fora do escopo** — Alterações de armazenamento e de cálculos financeiros.

## 14. Ordem recomendada de implementação

1. Spec 01 para estabelecer a apresentação e o ciclo de vida das mensagens.
2. Spec 02 para integrar as operações iniciadas pelo usuário.
3. Spec 03 para aplicar o padrão aos carregamentos e aos estados persistentes.
