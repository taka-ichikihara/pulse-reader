# PulseReader

Leitor de RSS inspirado no Feedly, feito com Next.js 15, React 19 e TypeScript.

## Funcionalidades

- Login e cadastro
- Adicionar feeds RSS/Atom por URL
- Organização em pastas
- Visões "Hoje", "Não lidos" e "Salvos"
- Marcar como lido e salvar, com atualização otimista
- Busca por título e resumo
- Rolagem infinita com paginação por cursor
- Importar e exportar OPML
- Leitura do artigo completo e vídeos dentro do post

## Tecnologias

- **Front-end:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Dados no cliente:** TanStack Query v5
- **Back-end:** API Routes, PostgreSQL, Better Auth, Zod
- **Feeds:** rss-parser, fast-xml-parser, Readability
- **Infra:** Docker

## Como rodar

Requer Node 20+ e um banco PostgreSQL.

```bash
npm install
npm run dev
```

Configure as variáveis em `.env.local`, como `DATABASE_URL` e `BETTER_AUTH_SECRET`, e aplique as migrações de `supabase/migrations`.

O app usa a porta 3001.
