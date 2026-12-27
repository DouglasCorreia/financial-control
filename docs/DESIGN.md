---
name: Save Money
description: Interface financeira clara para acompanhar entradas, despesas e pagamentos.
colors:
  background: "oklch(1 0 0)"
  foreground: "oklch(0.145 0 0)"
  card: "oklch(1 0 0)"
  primary: "oklch(0.205 0 0)"
  secondary: "oklch(0.97 0 0)"
  muted: "oklch(0.97 0 0)"
  muted-foreground: "oklch(0.556 0 0)"
  destructive: "oklch(0.577 0.245 27.325)"
  border: "oklch(0.922 0 0)"
  success: "#27ae60"
  warning: "#f1c40f"
  info: "#2980b9"
  overdue: "#e35e50"
typography:
  body:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "18px"
    lineHeight: 1.45
  label:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "0.75rem"
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.625rem"
  card: "0.75rem"
spacing:
  unit: "4px"
  sm: "12px"
  md: "16px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "oklch(0.985 0 0)"
    rounded: "{rounded.md}"
    height: "40px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "16px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "40px"
---

# Design System: Save Money

## Overview

**Creative North Star: "Clareza para cada decisão financeira"**

O sistema visual observado combina superfícies neutras e componentes administrativos familiares para manter saldos, despesas e pagamentos fáceis de percorrer. A hierarquia depende de títulos compactos, cartões de resumo e cores de estado com significado consistente.

A interface usa componentes locais Base UI e padrões shadcn, com Geist Variable como fonte importada para a interface. O tema claro define as cores base, e os mesmos tokens semânticos possuem valores para o tema escuro.

**Key Characteristics:**

- Superfícies neutras e contraste funcional.
- Cor reservada para ação, informação e estado financeiro.
- Componentes reutilizáveis com raios suaves e espaçamento previsível.

## Colors

A paleta combina neutros em OKLCH com quatro rampas de estado; as cores abaixo são os valores centrais efetivamente definidos no tema.

### Primary

- **Carvão de ação** (`oklch(0.205 0 0`): ações primárias e elementos de maior ênfase.

### Secondary

- **Azul Lochmara** (`#2980b9`): informação e ações de edição.

### Tertiary

- **Verde Chateau** (`#27ae60`): estados positivos e pagamentos concluídos.
- **Amarelo Corn** (`#f1c40f`): atenção e pagamentos pendentes.

### Neutral

- **Branco de superfície** (`oklch(1 0 0`): fundo e cartões no tema claro.
- **Carvão de texto** (`oklch(0.145 0 0`): texto principal no tema claro.
- **Cinza de apoio** (`oklch(0.556 0 0`): texto secundário e descrições.
- **Cinza de borda** (`oklch(0.922 0 0`): contornos sutis e separação de controles.

### Named Rules

**The Color Carries Meaning Rule.** Preserve verde para sucesso, amarelo para atenção, vermelho para atraso ou destruição e azul para informação/edição. Mantenha também o rótulo textual do estado.

## Typography

**Display Font:** Geist Variable (sans-serif)
**Body Font:** Geist Variable (sans-serif)
**Label/Mono Font:** Geist Variable (sans-serif)

**Character:** A tipografia sans-serif mantém números, descrições e controles legíveis em uma interface densa. A folha ainda contém referências legadas a Montserrat; não estenda seu uso sem verificar a cascata efetiva.

### Hierarchy

- **Display** (tamanhos responsivos existentes): valores de destaque quando definidos por tela.
- **Headline** (hierarquia de títulos do componente): cabeçalhos de página e seção.
- **Title** (`font-medium`, peso 500, 16px): padrão dos títulos de cartões.
- Os títulos dos cartões de resumo e das seções do dashboard usam `font-semibold` (peso 600).
- **Body** (400, 18px base, 1.45): texto geral; reduz para 16px até 1024px.
- **Label** (400, 12px): rótulos compactos e ações auxiliares.

### Named Rules

**The Financial Scan Rule.** Preserve a diferença visual entre valores principais, descrições secundárias e rótulos; não reduza valores monetários a texto auxiliar.

## Layout

A aplicação usa containers centralizados com padding horizontal de 16px e larguras máximas que acompanham os breakpoints Tailwind existentes: 480px, 768px, 992px, 1024px e 1200px. A escala de espaçamento segue incrementos de 4px, com 16px recorrentes no interior de cartões.

O conteúdo deve permanecer utilizável em viewport estreito: conservar a ordem de leitura, permitir que controles se reorganizem por classes responsivas já adotadas e manter gráficos e tabelas legíveis. A navegação existente abre em painel lateral sobre o conteúdo.

No dashboard, os cartões de resumo aparecem na ordem **Salário do mês**, **Gastos no período** e **Saldo restante**.

## Elevation & Depth

O sistema é predominantemente plano: cartões usam fundo semântico e um anel discreto, enquanto a separação vem principalmente de superfícies tonais e espaçamento. Sombras não formam uma escala de elevação global observada; não as introduza como novo padrão sem necessidade do componente.

## Shapes

Os controles usam cantos moderadamente arredondados: botões em torno de 8px, raio global de 10px e cartões de 12px. Campos mantêm altura confortável (40px no padrão utilitário) e foco visível. Preserve recortes de imagem e agrupamento dos subcomponentes de cartão.

## Components

- **Button:** use o componente compartilhado e suas variantes `default`, `outline`, `secondary`, `ghost`, `destructive` e `link`. Os estilos devem manter estados de foco e desabilitado.
- Alinhe os botões de salvar à direita dos formulários de perfil, senha, salário e período de gastos.
- Na tela de perfil, exiba “Salvando...” no botão do formulário em execução e restaure “Salvar” ao concluir a solicitação.
- **Card:** use `Card`, `CardHeader`, `CardContent` e `CardFooter`; cartões padrão têm espaçamento interno de 16px, fundo semântico e anel sutil.
- No cartão **Últimos gastos**, use uma seta para a direita em um círculo com fundo `bg-gray-200` ao lado do título. A seta, o título e os valores usam a paleta vermelha. Mostre o nome e a data à esquerda e o valor à direita. Permita a quebra de nomes longos e mantenha a data e o valor legíveis em telas estreitas.
- Use `InfoNote` para informações que merecem destaque. O componente combina ícone, borda e fundo suave da paleta Lochmara, com texto do tema em modo claro e escuro. [Componente `InfoNote`](../src/components/ui/info-note.tsx)
- **Toast:** preencha o fundo com verde para sucesso, vermelho para erro e amarelo escuro para atenção. Use branco no texto, no ícone de status e no botão de fechar. Posicione as notificações acima dos diálogos, no canto inferior direito em telas amplas e com margens laterais em telas estreitas. Use `F6` para acessar as notificações pelo teclado. A duração é de cinco segundos para sucesso e oito para falha ou aviso, com pausa durante a interação.
- **Input:** use o campo compartilhado com borda semântica, foco visível e rótulo/mensagem de validação associados.
- Os campos de texto, data, número e seleção compartilham o contorno verde de 1 px com recuo de 2 px ao receber foco. Campos marcados como inválidos usam a cor de erro. Em modo de cores forçadas, o contorno usa a cor de destaque do sistema.
- Use o componente compartilhado `NativeSelect` nos campos de seleção. O componente mantém a seleção nativa, indica o foco do teclado e reserva um recuo de `0.75rem` para a seta decorativa. Em modo de cores forçadas, aparece a seta do navegador.
- Nos filtros de Nome, Data e Valor da listagem de despesas, siga o estilo dos seletores para altura, cantos, fundo e foco. Preserve os controles nativos de data e número.
- **Payment status:** exiba os nomes localizados “A pagar”, “Pago” e “Atrasado”, além da associação amarelo, verde e vermelho.
- **Expense type and installments:** exiba “Fixa” ou “Variável” como tag textual neutra e apresente parcelas como `1/3`, mantendo o número junto do contexto da despesa.
- **Financial data:** formate valores em BRL e datas em pt-BR. Categorias preservam sua cor configurada pelo usuário, com fallback apenas quando não há cor definida.
- **Tags de categoria:** nas tabelas de categorias e despesas, use a cor configurada no texto e em um fundo suave. Categorias sem cor e despesas sem categoria usam uma tag neutra.
- **Listagem de categorias:** use o mesmo padrão de tabela da listagem de despesas, com as colunas Nome e Ações. Os botões de editar e excluir têm a mesma largura.
- **Cabeçalhos de despesas:** use botões separados com ícones de setas para ordenar e de funil para filtrar. Indique a direção da ordenação e destaque o funil quando o filtro da coluna estiver ativo.
- **Ações de despesas:** mantenha os botões de editar, duplicar e excluir com a mesma largura na tabela.
- **Charts:** preserve legenda, tooltip e correspondência de cor por série ou categoria; adapte o conteúdo a larguras menores.
- **Icons:** use Lucide React, alinhado ao texto e dimensionado conforme os controles existentes.

## Do's and Don'ts

### Do

- Use tokens semânticos para superfícies, texto, bordas, foco e estados gerais.
- Preserve o tema claro/escuro e verifique qual seletor controla o componente alterado.
- Mantenha texto junto a cores de estado e ícones.
- Preserve a localização brasileira em moeda, datas e rótulos.
- Reutilize os componentes e variantes locais antes de criar padrões paralelos.

### Don't

- Não substitua cores de categoria definidas pelo usuário por cores fixas.
- Não adicione novas fontes ou espalhe referências legadas de Montserrat.
- Não introduza escalas globais de sombra, raio ou densidade sem evidência de necessidade.
- Não altere cálculos, agrupamentos ou significados de estado em mudanças visuais.
