# Acadify

[![CI](https://github.com/dev-mosarof66/acadify/actions/workflows/ci.yml/badge.svg)](https://github.com/dev-mosarof66/acadify/actions/workflows/ci.yml)

An institute management platform for schools, coaching centres and madrasahs in Bangladesh. One sign-in gives a
principal, accountant, teacher, student or guardian the part of the system they need: attendance with one-click SMS
to guardians of absent students, fees and dues, exams with GPA and Qawmi grading, Hifz progress, boarding meals,
fund tracking, lecture sheets, and an AI exam studio that drafts question papers from the national textbook.

Built with Next.js (App Router), React, Tailwind, Drizzle ORM on Neon Postgres, Neon Auth, and the Claude API.

## Run it

```bash
npm ci
# create .env.local with DATABASE_URL, NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET
npm run db:migrate
npm run db:seed -- --sample   # subscription plans plus sample data
npm run dev                   # http://localhost:3000
```

Optional keys: `ANTHROPIC_API_KEY` (AI exam studio), `BREVO_API_KEY` (email), `SMS_PROVIDER` and `SMS_API_KEY` (SMS).

## Check it

| Command | What it does |
|---|---|
| `npm test` | Unit tests, offline (database, SMS gateway and settings are mocked) |
| `npm run test:coverage` | The same, with a coverage table |
| `npm run test:e2e` | Selenium browser tests against a running app (`E2E_BASE_URL`, default `http://localhost:3100`) |

## Project layout

```
app/                 Next.js routes: (marketing), (auth), (dashboard) for institutes, (super-admin), api
components/          UI components
lib/<module>/        One folder per module: fees, exams, institute, sms, auth, ai, kb, hifz, boarding, funds ...
lib/sms/sender.ts    SMS rules with injected dependencies (unit-tested)
lib/sms/send.ts      Wires the real gateway and database into the sender
drizzle/             SQL migrations
e2e/                 Selenium tests
docs/engineering/    Requirements, process model, patterns and UML, testing, Git workflow, learning log
.docs/               Original architecture and build plan
```

To add a module, create `lib/<module>/` for queries and actions, a route under `app/(dashboard)/dashboard/`, a
permission in `lib/auth/rbac.ts`, and a migration in `drizzle/`. To add an SMS gateway, implement the `SmsProvider`
interface in `lib/sms/provider.ts` and register it.

## Engineering documentation

1. [Requirements and user stories](docs/engineering/01-requirements.md)
2. [Process model and prototype](docs/engineering/02-process-model.md)
3. [Design patterns and UML](docs/engineering/03-design-patterns.md)
4. [Testing and coverage](docs/engineering/04-testing.md)
5. [Git workflow](docs/engineering/05-git-workflow.md)
6. [Learning log](docs/engineering/06-learning-log.md)

## Contributing

Branch names: `feature/<thing>`, `fix/<thing>`, `docs/<thing>`, `ci/<thing>`, `chore/<thing>`.
Commit messages say what changed and why, in the imperative (`Attendance: one-click SMS to absent guardians`).
Every change goes through a pull request. New business rules are written test-first. CI must pass before merging.
