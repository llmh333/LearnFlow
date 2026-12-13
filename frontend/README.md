# LearnFlow frontend

React 19 + TypeScript + Vite single-page app. Setup, architecture and environment variables are
documented in the [root README](../README.md); coding rules are in
[`.claude/rules/frontend.md`](../.claude/rules/frontend.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on <http://localhost:5173>, proxies `/api` to `http://localhost:8080` |
| `VITE_USE_MOCK=true npm run dev` | Dev server on in-memory mock data, no backend needed |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run test` | Vitest + React Testing Library |
| `npm run lint` | oxlint |
| `npm run format` / `format:check` | Prettier write / check |

Before a pull request, run `npm run format:check && npm run lint && npm run build && npm run test`.

## Where things go

| Path | Contents |
|---|---|
| `src/api/` | Plain fetch functions per domain; `client.ts` adds the Bearer token, refreshes on 401 and throws `ApiError` from `ProblemDetail` |
| `src/hooks/` | TanStack Query hooks; each domain exports its query keys (`<domain>Keys`) |
| `src/pages/` | One component per route (`router.tsx`) |
| `src/components/` | Shared UI (`ui/`, `common/`) and per-domain components |
| `src/stores/` | Zustand: auth token (memory only, never persisted) and UI state |
| `src/types/domain.ts` | Hand-written mirrors of backend DTOs |
| `src/mock/` | Mock Mode data and request handlers (development builds only) |

## Production image

`Dockerfile` builds the app and serves `dist/` with Caddy (`Caddyfile`), which also terminates TLS
with the Cloudflare origin certificate and reverse-proxies `/api/*` to the backend.
