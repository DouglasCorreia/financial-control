# Folder Organization Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Aplicar a organização de pastas aprovada sem alterar comportamento.

**Architecture:** Agrupar arquivos exclusivos junto de expenses e categories. Separar componentes compartilhados entre common, layout e ui, preservando as demais camadas.

**Tech Stack:** React 19, TypeScript, Vite 8, Jest, npm.

**Spec:** `docs/superpowers/specs/2026-11-16-folder-organization-design.md`

## Global Constraints

- Preservar alterações locais, contratos das stores, rotas e estilos.
- Não instalar dependências, criar commits ou alterar configurações para contornar erros.
- Executar a implementação nesta sessão, conforme autorização para seguir.

## Review Focus

- Imports de rotas: build deve resolver as páginas nos novos caminhos.
- Mocks Jest: atualizar junto dos módulos movidos e verificar os testes de despesas.
- Imports relativos: verificar especialmente ExpenseColumnHeader e seus tipos de ordenação.
- Descoberta de testes: manter arquivos test junto de seus módulos e a mesma quantidade de testes.
- Preservação de conteúdo: comparar o conteúdo antes/depois, permitindo apenas substituições de caminhos.

## Task 1: Movimentar arquivos e atualizar referências

**Files:** arquivos listados na especificação, consumidores em src/App.tsx, src/layouts, src/routes e src/pages.

**Interfaces:** preservar todos os exports e props; mudar apenas caminhos.

- [x] Executar testes, build e lint como referência inicial.
- [x] Registrar conteúdo inicial e mapa de movimentação em snapshot temporário da sessão.
- [x] Mover componentes comuns, header, páginas, schemas e testes conforme especificação.
- [x] Atualizar imports, imports de tipos e mocks; ajustar referência relativa de ExpenseColumnHeader.
- [x] Documentar a estrutura e regras no README.
- [x] Executar npm test -- --silent, npm run build e npm run lint.
- [x] Comparar conteúdo com o estado inicial, conferir referências antigas e relatar limitações preexistentes.

Sem testes novos: trata-se de movimentação sem alteração funcional; os testes existentes e a verificação de equivalência cobrem o escopo.

## Resultados

- 25 arquivos movidos; 53 arquivos de código comparados ao snapshot inicial, preservando todo o conteúdo exceto os caminhos previstos.
- Testes antes e depois: 6 suítes, 27 testes aprovados.
- Build final aprovado após execução com permissão para gravar os caches do TypeScript. Avisos existentes na configuração sobre `__dirname` e tamanho do bundle permanecem fora do escopo.
- Lint completo detectou erro preexistente em `.agents/skills/shadcn/assets/showcase/state-matrix.tsx:62`. `npm run lint -- --ignore-pattern '.agents/**'` aprovado, sem alterar configurações.
- Decisão: reutilizar o checkout atual para preservar as alterações locais e atender à reorganização aprovada; sem commits, instalação de dependências ou alterações funcionais.
