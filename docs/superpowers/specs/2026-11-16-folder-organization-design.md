# Organização de pastas

Proposta aprovada pelo usuário em 16/11/2026: manter a organização por responsabilidade e reunir arquivos exclusivos junto das páginas.

## Abordagens

- Escolhida: colocalizar despesas e categorias em `src/pages/expenses` e `src/pages/categories`; separar componentes comuns e de layout. Reduz dispersão com poucas mudanças.
- Alternativa: módulos completos em `features`. Exigiria novas fronteiras para stores e tipos compartilhados, sem necessidade no escopo atual.

## Estrutura e limites

- `components/ui`: preservar componentes e configuração shadcn.
- `components/common`: ActionButtonGroup, CopyButton, GlobalLoading, PageHeader e pasta pagination.
- `components/layout/header`: AppHeader, HeaderMenu e ThemeToggle.
- `pages/expenses`: página, teste, schema e utilitários de tabela; componentes e seus testes em `components` local.
- `pages/categories`: página, schema e componentes locais.
- Manter demais páginas, layouts, routes, services, stores, types, lib, assets e CSS global.
- Atualizar imports e mocks; preservar lógica, interfaces, rotas, estilos e alterações locais preexistentes. Sem dependências, commits ou novas abstrações.
- Documentar convenções no README e verificar testes, build e lint.
