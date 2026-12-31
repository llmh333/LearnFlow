<div align="center">

# LearnFlow

**A guided language-learning web app: follow a path, review on time, practise with an AI tutor.**

English • 中文 • 日本語 — Japanese is available today, from Kana to JLPT N4.

[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](./LICENSE)
![Java 21](https://img.shields.io/badge/Java-21-orange)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-336791)

[Live app](https://flowos.io.vn) · [Product plan](./plan/2026-11-17-japanese-learning-path-refactor.md) · [Conventions](./AGENTS.md)

</div>

---

## Table of contents

- [Introduction](#introduction)
- [Key features](#key-features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Running the project](#running-the-project)
- [Environment configuration](#environment-configuration)
- [Folder structure](#folder-structure)
- [Contributing](#contributing)
- [License](#license)
- [Roadmap](#roadmap)

---

## Introduction

Most language apps hand you a pile of flashcards and leave the order up to you. LearnFlow does the
opposite: it decides **what to learn next**, **when to review it** and **how much is enough for
today**, so a learner only has to press one button each day.

LearnFlow is built for Vietnamese learners (vocabulary meanings are in Vietnamese) and follows
three principles:

| Principle | What it means in practice |
|---|---|
| **Path first** | Content is organised into courses → units → lessons. Lessons unlock in order, and a placement test lets you skip what you already know. |
| **Review on time** | Every item you learn enters a spaced-repetition schedule (SM-2), so reviews arrive just before you would forget. |
| **AI assists, it does not decide** | The AI tutor explains, corrects and chats. It never writes your review schedule or changes your path; that boundary is enforced by architecture tests. |

The architecture is multilingual from the ground up: languages and levels are data, not code.
Japanese, English and Chinese are open; English and Chinese are marked *Beta* until a native speaker or
teacher has checked them.

---

## Key features

### 📚 Learning

- **Learning path:** Kana course (hiragana and katakana row by row), then the JLPT N5 and N4 courses,
  each split into units and lessons with can-do goals.
- **Lesson player:** introduce → practise → check, with audio (Web Speech), stroke-order
  diagrams and example sentences.
- **Placement test:** learners who already know kana can test out of the Kana course.
- **Dictionary:** search the Japanese word list by text and JLPT level, with readings, meanings
  and examples.

### 🔁 Review & daily habit

- **Spaced repetition:** SM-2 scheduling with ten question types, such as kana → romaji,
  audio → kana, writing kana, word → meaning and kanji → reading.
- **Today:** one daily plan that mixes due reviews and new lessons within your daily-minutes goal.
- **Streaks:** streak counting in the learner's own time zone, with freeze days.
- **Progress:** per-course progress, weekly activity and mastered items on the *Me* page.

### 💬 AI Tutor

- **Four modes:** free or scenario-based conversation, sentence correction, grammar Q&A and
  example generation.
- **Streaming replies:** conversation replies stream token by token over Server-Sent Events.
- **Session review:** ending a conversation produces a summary of mistakes, new vocabulary and
  better expressions.
- **Pluggable providers:** Claude, Gemini or Groq, switched with one environment variable.
- **Fair use:** a per-user daily quota, reset at midnight in the learner's time zone; 30 (free) or
  200 (Pro) requests per 7 days once the plans are switched on.

### 🔐 Platform

- **Secure auth:** short-lived JWT access tokens held in memory, rotating refresh tokens in an
  HttpOnly cookie, and reuse detection that revokes the whole session family.
- **Password reset:** by email (SMTP; Resend in production).
- **Mobile-first UI:** antd + Tailwind, dark mode, usable at 375 px.
- **Mock Mode:** in development builds, run the whole frontend against in-memory data, no backend
  needed.

---

## Architecture

### System overview

In production, three containers run on one small VPS behind Cloudflare. Caddy is the only public
entry point: it serves the React build and reverse-proxies `/api/*` to the backend.

```mermaid
flowchart LR
    user([Learner's browser])

    subgraph edge [Cloudflare]
        cf[DNS + proxy<br/>Full strict TLS]
    end

    subgraph vps [VPS · Docker Compose]
        caddy[Caddy<br/>static React build<br/>+ reverse proxy]
        api[Spring Boot API<br/>Java 21]
        db[(PostgreSQL 17)]
    end

    ai[[AI provider<br/>Claude · Gemini · Groq]]
    mail[[SMTP<br/>Resend]]

    user -->|HTTPS| cf --> caddy
    caddy -->|/api/*| api
    api --> db
    api -->|HTTPS| ai
    api -->|password reset| mail
```

### Backend modules

The backend is a modular monolith. Each domain is a flat package under `com.learnflow.backend`
with its own controller, service, repository, entities and DTOs.

```mermaid
flowchart TB
    subgraph web [HTTP layer · api/v1]
        controllers[REST controllers]
    end

    subgraph modules [Domain modules]
        auth[auth<br/>JWT, refresh tokens, password reset]
        account[account<br/>profile, time zone, goals]
        language[language<br/>enabled languages]
        curriculum[curriculum<br/>courses, lessons, dictionary,<br/>content import]
        learning[learning<br/>Today plan, streaks, progress,<br/>placement]
        srs[srs<br/>SM-2 review cards]
        ai[ai<br/>tutor, prompts, quota]
    end

    common[common<br/>errors, security, ApiPaths, Clock]

    controllers --> auth & account & language & curriculum & learning & srs & ai
    learning --> srs & curriculum
    ai -. reads learner context .-> curriculum
    modules --> common
```

Three boundary rules keep the modules honest; [ArchUnit tests](./backend/src/test/java/com/learnflow/backend/ArchitectureTest.java) enforce them:

1. Controllers never inject repositories; they always go through a service.
2. A service in module A never injects a repository from module B; it calls B's public service.
3. The `ai` module never depends on `srs` repositories. The AI cannot write a review schedule.

### How an AI conversation turn works

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant C as AiTutorController
    participant S as AiTutorService
    participant DB as PostgreSQL
    participant P as AIProvider

    B->>C: GET /api/v1/ai/conversation/{id}/stream?message=…
    C->>S: prepareStream(userId, id, message)
    S->>DB: check ownership, charge quota, save USER turn
    Note over C,S: 404 / 429 are returned here,<br/>before any SSE byte is sent
    C-->>B: 200 text/event-stream
    S->>P: streamConversation(history + message)
    loop each token
        P-->>S: delta
        S-->>B: data: delta
    end
    S->>DB: save full ASSISTANT turn
    C-->>B: stream complete
```

No database transaction stays open while waiting for the AI: each flow is *short write → AI call →
short write*, which matters on a three-connection production pool.

### Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, antd 6, Tailwind CSS 4, TanStack Query, Zustand, React Router |
| Backend | Java 21, Spring Boot 4 (Web MVC, Security, Data JPA, Validation, Mail), Flyway |
| Database | PostgreSQL 17 (`ddl-auto=validate`; Flyway is the only source of schema) |
| AI | Anthropic Claude, Google Gemini or Groq behind one `AIProvider` interface |
| Testing | JUnit 5, Mockito, Testcontainers, ArchUnit · Vitest, React Testing Library |
| Tooling | mise (Java/Node versions), Spotless (AOSP style), Prettier, oxlint |
| Delivery | GitHub Actions, GitHub Container Registry, Docker Compose, Caddy, Cloudflare |

---

## Installation

### Prerequisites

| Tool | Version | Notes |
|---|---|---|
| [mise](https://mise.jdx.dev) | latest | Installs the exact Java and Node versions from `mise.toml` |
| Java | 21 (Temurin) | Installed by mise |
| Node.js | 22 | Installed by mise |
| Docker | 24+ | Runs PostgreSQL locally, and Testcontainers for integration tests |
| Git | 2.40+ | |

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/llmh333/LearnFlow.git
cd LearnFlow

# 2. Install Java 21 and Node 22 at the versions pinned in mise.toml
mise install

# 3. Install frontend dependencies
cd frontend && npm install && cd ..

# 4. Create your local environment file from the template
cp .env.example .env
```

> **Tip:** if `java` or `node` is not on your `PATH`, prefix commands with `mise exec --`, for
> example `mise exec -- ./mvnw verify`.

---

## Running the project

### Local development

Run PostgreSQL in Docker, and the backend and frontend directly on your machine for fast reloads.

```bash
# Terminal 1: PostgreSQL only (bound to 127.0.0.1:5432)
docker compose --profile dev up -d postgres

# Terminal 2: backend on http://localhost:8080
cd backend
./mvnw spring-boot:run

# Terminal 3: frontend on http://localhost:5173 (proxies /api to :8080)
cd frontend
npm run dev
```

Open <http://localhost:5173> and create an account. On startup the backend applies all Flyway
migrations and imports the reviewed course content from
`backend/src/main/resources/content/`.

Check that the API is up:

```bash
curl http://localhost:8080/api/v1/health
# {"status":"UP","time":"2026-12-13T10:00:00Z"}
```

### Frontend only (Mock Mode)

Working on UI only? Skip the database and backend entirely:

```bash
cd frontend
VITE_USE_MOCK=true npm run dev
```

Every API call is answered from in-memory sample data, including the streamed AI replies. In any
development build you can also turn Mock Mode on or off from the status pill in the header.
Production builds never include it.

### Tests and the quality gate

Every pull request must pass the same checks CI runs:

```bash
# Backend: unit, integration (Testcontainers, needs Docker), architecture tests and Spotless
cd backend && ./mvnw verify

# Frontend: formatting, lint, type-check + build, tests
cd frontend && npm run format:check && npm run lint && npm run build && npm run test
```

Formatters:

```bash
cd backend  && ./mvnw spotless:apply   # google-java-format, AOSP style
cd frontend && npm run format          # Prettier
```

> No test ever calls a real AI API: `AIProvider` is always mocked.

### Production

Production runs the `prod` Compose profile: PostgreSQL, the backend image and the frontend (Caddy)
image from GitHub Container Registry.

```bash
# On the server, in /opt/learnflow with docker-compose.yml, .env and certs/ in place
docker compose --profile prod pull
docker compose --profile prod up -d
```

Deployment is automated:

```mermaid
flowchart LR
    pr[Pull request<br/>into dev] -->|ci.yml| ci{Backend + frontend<br/>checks}
    ci -->|green| dev[(dev)]
    dev -->|release PR| main[(main)]
    main -->|deploy.yml| build[Build changed images<br/>push to ghcr.io]
    build --> ssh[SSH to VPS<br/>compose pull + up -d]
```

- `ci.yml` runs on every pull request into `dev` or `main` and on every push to `dev`.
- `deploy.yml` runs on every push to `main`. It rebuilds only the images whose paths changed, then
  deploys over SSH. It needs the repository secrets `VPS_HOST`, `VPS_USER` and `VPS_SSH_KEY`
  (a dedicated deploy key).
- `scripts/backup.sh` runs from cron on the server: a gzipped `pg_dump`, kept for
  `RETENTION_DAYS` days and optionally copied off-site with rclone. `scripts/restore-check.sh`
  proves the newest one restores.
- `scripts/metrics.sql` prints sign-ups, retention, AI cost and feedback; how to run it is in the file.
- `scripts/grant-pro.sql` gives an account paid Pro months; how to run it is in the file.

The full low-cost deployment guide (Cloudflare origin certificates, server sizing, backups) is in
[`plan/2026-12-05-deploy-low-cost.md`](./plan/2026-12-05-deploy-low-cost.md).

---

## Environment configuration

Configuration lives in a `.env` file at the repository root (start from `.env.example`). Docker
Compose reads it automatically; never commit it.

### Example

```dotenv
# Database
POSTGRES_DB=learnflow
POSTGRES_USER=learnflow
POSTGRES_PASSWORD=use-a-strong-password-in-production

# Auth: at least 32 random bytes, e.g. `openssl rand -base64 48`
JWT_SECRET=replace-with-a-long-random-string

# AI tutor: pick one provider and set its key
AI_PROVIDER=groq
GROQ_API_KEY=gsk_...
AI_DAILY_QUOTA=20

# Production only
DOMAIN=example.com
GHCR_OWNER=your-github-user
SMTP_HOST=smtp.resend.com
SMTP_USERNAME=resend
SMTP_PASSWORD=re_...
MAIL_FROM=LearnFlow <no-reply@example.com>
```

### Reference

| Variable | Used by | Default | Description |
|---|---|---|---|
| `POSTGRES_DB` | db, backend | `learnflow` | Database name |
| `POSTGRES_USER` | db, backend | `learnflow` | Database user |
| `POSTGRES_PASSWORD` | db, backend | `learnflow` | Database password. **Change it in production.** |
| `POSTGRES_HOST` | backend (local) | `localhost` | Database host for local runs |
| `POSTGRES_PORT` | db, backend (local) | `5432` | Port published on `127.0.0.1` |
| `JWT_SECRET` | backend | dev placeholder | Signing key for access tokens. **Required in production.** |
| `AI_PROVIDER` | backend | `claude` | `claude`, `gemini` or `groq` |
| `ANTHROPIC_API_KEY` | backend | — | Needed when `AI_PROVIDER=claude` |
| `GEMINI_API_KEY` | backend | — | Needed when `AI_PROVIDER=gemini` |
| `GROQ_API_KEY` | backend | — | Needed when `AI_PROVIDER=groq` |
| `AI_DAILY_QUOTA` | backend (prod) | `20` | AI calls per user per local day (local runs use `app.ai.daily-quota`, 50) |
| `BILLING_STARTS_AT` | backend | — | When the free and Pro plans begin to apply, e.g. `2027-02-01T00:00:00+07:00`. Empty: nobody is limited |
| `BILLING_TEST_USER_IDS` | backend | — | User ids the plans apply to already, e.g. `12,15` |
| `REGISTRATION_ENABLED` | backend (prod) | `false` | Allow new sign-ups in production |
| `DOMAIN` | backend, Caddy (prod) | — | Public domain; also sets the allowed CORS origin |
| `GHCR_OWNER` | Compose (prod) | `llmh333` | Owner of the `ghcr.io` images |
| `SMTP_HOST` | backend (prod) | — | SMTP server for password-reset email. **Required in production.** |
| `SMTP_PORT` | backend (prod) | `587` | SMTP port (STARTTLS) |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | backend (prod) | — | SMTP credentials |
| `MAIL_FROM` | backend (prod) | — | Sender address for outgoing email |
| `VITE_USE_MOCK` | frontend (build) | unset | `true` runs the frontend on mock data |
| `RETENTION_DAYS` | `backup.sh` | `14` | Days of backups to keep |
| `RCLONE_REMOTE` | `backup.sh` | — | Optional off-site target, e.g. `b2:learnflow-backups` |

> **Note:** when you run the backend with `./mvnw spring-boot:run`, Spring reads variables from your
> shell, not from `.env`. Export the ones you need first, for example
> `export AI_PROVIDER=groq GROQ_API_KEY=gsk_...`. Without them the local profile uses safe defaults
> and the AI tutor is simply unavailable.

---

## Folder structure

```text
LearnFlow/
├── backend/                         # Spring Boot API (Maven)
│   └── src/
│       ├── main/java/com/learnflow/backend/
│       │   ├── account/             # profile, time zone, daily goals
│       │   ├── ai/                  # AI tutor, providers, prompts, quota
│       │   ├── billing/             # free and Pro plans: what an account may study and use
│       │   ├── auth/                # JWT, refresh tokens, password reset
│       │   ├── common/              # config, errors (ProblemDetail), ApiPaths, security
│       │   ├── curriculum/          # courses, lessons, dictionary, content import
│       │   ├── health/              # /api/v1/health
│       │   ├── language/            # supported languages
│       │   ├── learning/            # Today plan, streaks, progress, placement
│       │   └── srs/                 # SM-2 engine and review cards
│       ├── main/resources/
│       │   ├── content/             # reviewed course content (YAML), imported on startup
│       │   ├── db/migration/        # Flyway migrations (never edit a merged one)
│       │   └── application*.yml     # base, local and prod profiles
│       └── test/                    # unit, integration (Testcontainers), ArchUnit tests
├── frontend/                        # React + Vite app
│   ├── src/
│   │   ├── api/                     # typed fetch functions; client.ts handles auth and errors
│   │   ├── components/              # shared UI and per-domain components
│   │   ├── hooks/                   # TanStack Query hooks with centralised query keys
│   │   ├── mock/                    # Mock Mode data and handlers
│   │   ├── pages/                   # one file per route
│   │   ├── stores/                  # Zustand: auth token (memory only) and UI state
│   │   └── types/domain.ts          # hand-written mirrors of backend DTOs
│   ├── Caddyfile                    # production web server and /api reverse proxy
│   └── Dockerfile
├── scripts/
│   ├── content/                     # content pipeline: import and AI enrichment scripts
│   ├── backup.sh                    # PostgreSQL backup for cron
│   ├── restore-check.sh             # Restores the newest backup into a throwaway container
│   ├── grant-pro.sql                # Gives an account paid Pro months
│   └── metrics.sql                  # Sign-ups, retention, AI cost, feedback (read-only)
├── plan/                            # product plan, decision log, per-phase checklists
├── .github/workflows/               # ci.yml, deploy.yml
├── docker-compose.yml               # dev (postgres) and prod (all services) profiles
├── mise.toml                        # pinned Java and Node versions
├── AGENTS.md                        # coding conventions contract
└── LICENSE
```

---

## Contributing

Contributions are welcome. LearnFlow follows a small set of strict conventions so the codebase stays
consistent; the full contract is in [`AGENTS.md`](./AGENTS.md), with details per area in
[`.claude/rules/`](./.claude/rules).

### Workflow

1. **Branch from `dev`.** Never commit to `main` or `dev` directly.

   | Kind of work | Branch name |
   |---|---|
   | Roadmap phase | `phase/r<n>-<slug>` or `phase/r<n>-<slug>/<task>` |
   | Bug fix | `fix/<slug>` |
   | Docs | `docs/<slug>` |
   | Tooling | `chore/<slug>` |

2. **Build in the standard order**, with tests at each layer:
   migration → entity → repository → service + unit test → controller + integration test →
   `types/domain.ts` → `api/<domain>.ts` → `hooks/use<Domain>.ts` → page → frontend test.
3. **Fixing a bug?** Write a test that reproduces it first.
4. **Run the quality gate** (see [Tests and the quality gate](#tests-and-the-quality-gate)).
5. **Commit** with [Conventional Commits](https://www.conventionalcommits.org), using the module as
   scope:

   ```text
   feat(vocabulary): add attribute validation per language
   fix(ai): keep the learner's message after a streamed chat reply
   ```

6. **Open a pull request into `dev`.** Say which checklist items in `plan/phase-r<n>-*.md` it
   completes. `dev` is merged into `main` for each release.

### Ground rules

- **API:** every endpoint is versioned (`/api/v1/...`), declared in `common/web/ApiPaths`, takes and
  returns Java `record`s, and reports errors as RFC 7807 `ProblemDetail`.
- **Database:** Flyway owns the schema. Never edit a migration that has been applied; add a new one.
  Time columns are `TIMESTAMPTZ`.
- **Time:** inject `java.time.Clock`; never call `Instant.now()` directly.
- **Frontend:** server state lives only in TanStack Query; Zustand holds the auth token and UI state.
  Layout uses antd `Flex`.
- **Content:** Japanese learning content (words, kanji, grammar, readings) is reviewed before it
  ships, never generated while a learner studies.

---

## License

LearnFlow is released under the [Apache License 2.0](./LICENSE).

---

## Roadmap

LearnFlow is built in phases. Each phase has its own checklist in [`plan/`](./plan), and every
product decision is recorded in the
[decision log](./plan/2026-11-17-japanese-learning-path-refactor.md).

| Phase | Goal | Highlights | Status |
|---|---|---|---|
| **R0** Foundation | Pay down technical debt | Time zones, `language.enabled`, AI usage quota | ✅ Done |
| **R1** Content pipeline | Reviewed Kana + N5 data | Curriculum schema, content importer, AI enrichment scripts | ✅ Done |
| **R2** Kana | Beginners finish Kana | Kana chart, row lessons, recognition, stroke order, Kana SRS | ✅ Done |
| **R3** N5 path | Learn lesson by lesson | Lesson progress, lesson player, multi-type reviews | ✅ Done |
| **R4** Today + progress | One button a day | Today plan, streaks with freezes, progress page, onboarding, placement | ✅ Done |
| **R5** Listen, speak, read | All four skills | Shadowing, dictation, graded readings with furigana | 🔜 Next |
| **R6** Grammar + mistake log | A closed learning loop | Grammar pages, automatic mistake log, lesson-aware AI | 📋 Planned |
| **R7** N5 → N4 | Complete content | Full N5 review, start N4, installable PWA, email reminders | 📋 Planned |

**Beyond Japanese:** English (A1–A2) and Chinese (HSK 1) reuse the same multilingual engine and are open as
*Beta*.

Have an idea or found a bug? [Open an issue](https://github.com/llmh333/LearnFlow/issues).

---

<div align="center">

Made with ☕ and 🍜 for everyone learning a new language.

</div>
