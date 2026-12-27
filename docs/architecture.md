# Arquitetura técnica

## Visão geral

A aplicação é uma SPA client-side em React 19 e TypeScript, empacotada com Vite 8. O código usa módulos ES e o alias `@/` para `src/`. O gerenciamento de pacotes usa npm e `package-lock.json`.

A navegação usa React Router 7 em modo declarativo. Zustand mantém os estados de autenticação, finanças e tema. O cliente Supabase atende autenticação e acesso ao banco.

## Organização de pastas

```text
docs/                         # Documentação do projeto
src/
├── assets/                   # Imagens e arquivos estáticos
├── components/
│   ├── common/               # Componentes compartilhados entre páginas
│   │   └── pagination/       # Controles, utilitários e testes de paginação
│   ├── layout/header/        # Cabeçalho, navegação e controle de tema
│   └── ui/                   # Primitivos Base UI/shadcn
├── hooks/                    # Hooks compartilhados entre páginas
├── layouts/                  # AppLayout e estrutura compartilhada das rotas
├── pages/
│   ├── budget/Budget.tsx
│   ├── categories/           # Página, schema e componentes de categorias
│   ├── dashboard/Dashboard.tsx
│   ├── expenses/             # Página, schema, componentes, utilitários e testes
│   ├── login/Login.tsx
│   ├── profile/Profile.tsx
│   └── register/Register.tsx
├── routes/                   # ProtectedRoute
├── services/                 # Cliente Supabase
├── stores/                   # Estado de autenticação, finanças e tema
├── types/                    # Tipos e contratos compartilhados
├── lib/                      # Utilitários gerais, incluindo cn
├── App.tsx                   # Inicialização de sessão, tema e rotas
├── main.tsx                  # Entrada da aplicação
└── index.css                 # Estilos globais e tokens de tema
```

## Padrão de páginas e componentes

- Toda página possui sua própria pasta, mesmo com um único arquivo: `src/pages/nome-da-pagina/NomeDaPagina.tsx`.
- Componentes, schemas e utilitários exclusivos ficam junto da página. Crie subpastas auxiliares apenas quando os arquivos justificarem a divisão.
- Componentes reutilizados entre páginas ficam em `components/common`; componentes da estrutura da aplicação ficam em `components/layout`.
- Primitivos visuais permanecem em `components/ui`, preservando os aliases de `components.json`.
- Testes acompanham os arquivos que verificam, com sufixo `.test.ts` ou `.test.tsx`.
- Use `@/` entre pastas e imports relativos para arquivos próximos. Preserve contratos e evite camadas e abstrações sem necessidade concreta.

### Tabelas reutilizáveis

Use `DataTable<T>` de `components/common/data-table/DataTable` para montar as tabelas de listagem. Passe as linhas na ordem de exibição, a chave estável de cada registro em `getRowKey` e o ID do título em `labelledBy`. Cada coluna define o cabeçalho e como renderizar a célula. As opções `sort` e `filter` configuram os controles do cabeçalho. A página aplica as regras de ordenação, filtro e paginação e apresenta os estados de carregamento e vazio.

O exemplo mostra uma coluna simples e uma com filtro de texto. A tela mantém `query` em estado, usa seu valor para preparar as linhas e passa o resultado em `rows`.

```tsx
const columns: DataTableColumn<Item>[] = [
  { id: "code", label: "Código", renderCell: (item) => item.code },
  {
    id: "name",
    label: "Nome",
    renderCell: (item) => item.name,
    filter: {
      active: query.trim() !== "",
      content: (
        <Input
          aria-label="Buscar nome"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ),
      onClear: () => setQuery(""),
    },
  },
];
```

## Inicialização e rotas

`main.tsx` monta `App` dentro de `StrictMode`. `App.tsx` inicializa a sessão, cuida da limpeza da inscrição de autenticação, aplica o tema e compõe as rotas.

| Rota          | Página     | Acesso                                        |
| ------------- | ---------- | --------------------------------------------- |
| `/login`      | Login      | Público; usuário autenticado é redirecionado. |
| `/cadastro`   | Register   | Público; usuário autenticado é redirecionado. |
| `/dashboard`  | Dashboard  | Privado.                                      |
| `/profile`    | Profile    | Privado.                                      |
| `/budget`     | Budget     | Privado.                                      |
| `/categories` | Categories | Privado.                                      |
| `/expenses`   | Expenses   | Privado.                                      |

As rotas privadas passam por `ProtectedRoute` e compartilham `AppLayout`. Caminhos desconhecidos redirecionam para `/dashboard`.

## Estado e acesso a dados

- `useAuthStore`: sessão, usuário, perfil, inicialização, login, cadastro e logout. Sincroniza o usuário ativo da store financeira nas mudanças de autenticação.
- `useFinancialStore` mantém salário, categorias, despesas e a preferência de período de gastos. O layout autenticado inicia a leitura de `public.profiles.spending_period` no Supabase ao entrar ou trocar de conta. A store valida a opção retornada e confirma alterações após a gravação no perfil do usuário ativo. Respostas de outra sessão são descartadas.
- Os carregamentos financeiros registram o estado por recurso e compartilham uma solicitação em andamento do mesmo recurso na mesma conta. O layout autenticado emite toast quando um carregamento falha. As telas usam o estado por recurso para identificar dados indisponíveis.
- O layout autenticado vincula o provedor de toasts ao usuário ativo. As ações da tela emitem mensagens quando recebem o resultado. A troca de conta descarta os toasts da sessão anterior.
- `useThemeStore`: tema claro/escuro, persistido no armazenamento local pela middleware `persist` do Zustand.
- `services/supabase.ts`: cliente compartilhado configurado por `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. A ausência dessas variáveis gera erro na criação do cliente.
- As stores concentram as operações financeiras e de autenticação; a página de perfil também chama o cliente Supabase diretamente. Preserve esses contratos em mudanças de organização.
- Os tipos compartilhados ficam em `types/index.ts`; schemas de categorias e despesas ficam junto das respectivas páginas. Há schemas locais em outros formulários.

O banco utiliza as entidades `profiles`, `salaries`, `categories` e `expenses`. `expenses` também possui `tipo_despesa`, `grupo_parcelamento_id`, `numero_parcela` e `total_parcelas`; a criação de uma série usa a RPC transacional `create_expense_installments`. O valor persistido em cada linha é o valor efetivo daquela parcela. O isolamento entre usuários depende das políticas de RLS no Supabase. A proteção de rotas no navegador não substitui a autorização no banco. Esta documentação não verifica as políticas do ambiente remoto.

O cálculo do período de gastos usa datas civis locais e retorna um intervalo com início inclusivo e fim exclusivo. A tela de salário e o dashboard atualizam o dia de referência à meia-noite local. O resumo do dashboard compara os limites com `data_gasto` em `AAAA-MM-DD`. O cadastro de despesas usa a data local como valor inicial em novos lançamentos.

## Formulários e interface

Formulários usam React Hook Form, Zod e `@hookform/resolvers`; valores monetários usam React Number Format. O formulário de despesas aceita tipo e quantidade de parcelas, calcula uma prévia local e envia a criação para a RPC. Valide entradas externas e trate falhas de operações assíncronas.

A interface usa Tailwind CSS 4 com configuração em `src/index.css`, componentes locais Base UI/shadcn, ícones Lucide e gráficos Recharts. Preserve temas, tokens semânticos, cores de categoria e formatação `pt-BR`. Consulte [DESIGN.md](DESIGN.md) para as diretrizes visuais.

## Segurança e configuração

- Todo código e variável `VITE_*` usados pelo frontend podem ser expostos no bundle do navegador.
- Use apenas a chave pública prevista para o cliente. Nunca inclua `SUPABASE_SERVICE_ROLE_KEY`, credenciais privilegiadas ou um cliente administrativo no frontend.
- Preserve o isolamento por usuário, a limpeza do estado financeiro nas mudanças de sessão e o tratamento de respostas assíncronas.
- Não registre segredos ou dados pessoais na documentação, nos testes ou nos relatórios.

## Verificações

| Comando           | Finalidade                                       |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Servidor de desenvolvimento Vite.                |
| `npm test`        | Testes Jest em jsdom, transformados com ts-jest. |
| `npm run build`   | Verificação TypeScript e build de produção Vite. |
| `npm run lint`    | Análise ESLint.                                  |
| `npm run preview` | Visualização local do build gerado.              |

Mantenha as verificações TypeScript existentes, incluindo símbolos e parâmetros não usados. Ao criar ou modificar arquivos, execute os testes exigidos pelo [AGENTS.md](../AGENTS.md) e as verificações relevantes ao escopo.

## Hooks de commit

O projeto usa Husky, lint-staged e Prettier como dependências de desenvolvimento. O script `prepare` executa `husky` durante a instalação das dependências com npm para ativar os hooks no checkout local.

O hook `.husky/pre-commit` executa, nesta ordem:

1. `npx lint-staged`: formata os arquivos staged com `prettier --ignore-unknown --write`, conforme `.lintstagedrc.json` e `.prettierrc`.
2. `npm run test`: executa a suíte de testes. Uma falha interrompe o commit.

A formatação se limita aos arquivos staged e respeita `.prettierignore`. Arquivos gerados, o lockfile do npm e pacotes de skills locais ficam fora da formatação. O projeto não possui um script `typecheck` separado; a checagem TypeScript permanece em `npm run build`.

Use mensagens no formato Conventional Commits, como `chore(tooling): configura hooks de pre-commit`. A configuração atual verifica formatação e testes; não há um hook de validação de mensagens de commit.

## Documentação relacionada

- [Visão do projeto](project-overview.md)
- [Requisitos de produto](prd/README.md)
- [Índice da documentação](README.md)
