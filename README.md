# PocketBase + React Template

Full-stack webapp template with [PocketBase](https://pocketbase.io/) (Go) and [React](https://react.dev/) (TypeScript).

**Frontend:** React 19, Vite, Tailwind CSS, shadcn/ui, React Hook Form, Jotai, TanStack React Query
**Backend:** PocketBase, SQLite
**Tooling:** Bun, Just, Lefthook, Vitest, Playwright

## Quickstart

Requires [Claude Code](https://docs.anthropic.com/en/docs/claude-code). The full Setup-Checklist is in [`.claude/commands/initialize.md`](.claude/commands/initialize.md).

```bash
/initialize           # Set up dev environment (all dependencies, tools, hooks)
just dev              # Start PocketBase (with seed) + React dev server
```

- Frontend: http://localhost:5173
- Backend / Admin UI: http://127.0.0.1:8090/_/

## Commands

Run `just` to see all recipes. The important ones:

```bash
just dev [seed]       # Full stack with seed (default: basic)
just check            # All linters, typechecks, and tests
just test             # All tests
just pb-seed <name>   # Reset DB and run seed script
just pb-seeds         # List available seeds
```

## Project Structure

```
frontend/             # React/TypeScript (Vite)
  src/components/     # UI (shadcn/ui) + auth
  src/hooks/          # Custom hooks
  src/lib/            # PocketBase client, utilities
  src/pages/          # Route pages
  src/store/          # Jotai atoms (auth state)
pocketbase/           # Go backend
  migrations/         # Database migrations
  seeds/              # Seed scripts for test data
justfile              # Task runner
lefthook.yml          # Git pre-commit hooks
```
