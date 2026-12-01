# 6. Learning log

> **Read me first.** The dated entries below record what was actually done, taken from the git history and the work
> sessions. The lines marked **✍ YOUR TURN** are about what *you* thought, struggled with and learned, and nobody
> else can write them for you. Fill them in before you submit, and be ready to explain every entry in the viva.

## Tool or technique chosen beyond the sessional

**Candidate:** _pick one and delete the others_

| Option | Why it fits this project | Real use in the repo | Compared with |
|---|---|---|---|
| **Dependency injection for testability** (technique) | Code that talked straight to Postgres and an SMS gateway could not be unit-tested. | `lib/sms/sender.ts`, `lib/sms/sender.test.ts` | Module mocking of imports |
| **AI-assisted development** (Claude Code, listed in the brief) | The whole project was built with an AI agent, so learning to direct and review it is the real skill. | `AGENTS.md`, `.claude/`, commit trailers | GitHub Copilot inline suggestions |
| **GitHub Actions secret-less CI with a browser job** | Tests and a Selenium run on every pull request. | `.github/workflows/ci.yml` | Jenkins |

**✍ YOUR TURN:** In two or three sentences, why did *you* choose it, and what did you not know before you started?

## Timeline

| Date | What happened | Evidence |
|---|---|---|
| 2026-10 | Built Acadify in vertical slices: super admin console, institute dashboard, fees, attendance, exams, SMS, Hifz, boarding, funds. | `git log` on `main` and feature branches |
| 2026-10-16 | Added the SMS sign-in, then reverted it the same day. | `fedf48d`, `81e7486` |
| 2026-12-01 | Audited the project against the lab brief. Found no CI, no Selenium, no mocks, no coverage, no requirements or patterns documentation. | This log, `docs/engineering/` |
| 2026-12-01 | Added `npm test` and `npm run test:coverage`. | `feature/test-infrastructure` |
| 2026-12-01 | Wrote nine tests first for SMS sending, watched them fail, then made them pass. Then rewired production code to use the tested factory. | `feature/sms-sender-tdd`: red `6d57b5f`, green `d0d2491` |
| 2026-12-01 | Added GitHub Actions and a Selenium smoke test. | `ci/github-actions` |

## Challenges, and how each was handled

1. **The code could not be tested in isolation.** `sendInstituteSms` imported the database and gateway directly.
   Fix: pass them in as an interface (`SmsSenderDeps`), so a test can hand in mocks.
   **✍ YOUR TURN:** what did you try first, and why did it not work?
2. **Server-only modules crash under a plain test runner.** `import "server-only"` throws outside Next.js.
   Fix: run tests with Node's `--conditions=react-server`, the same trick the project's knowledge-base scripts use.
3. **Type errors in the test file after the tests were already green.** Mock functions declared with no parameters
   made `mock.calls[0].arguments[0]` an error. Fix: give each mock the same parameter types as the real function.
   Lesson: passing tests are not the same as a type-checked project.
4. **Adding a dependency through a shared `node_modules` link stalled for twenty minutes** and replaced the link with a
   half-installed folder. Fix: stop it and let npm install into the worktree on its own.
   Lesson: do not share `node_modules` between working copies.
5. **A merge conflict** between two branches that both edited the README. See `docs/engineering/05-git-workflow.md`.

## Evaluation of learning resources

**✍ YOUR TURN.** Be honest. For each resource you used, say what it was good for and where it let you down. Examples
of what to cover: the Node.js `node:test` documentation, the Selenium JavaScript docs, GitHub Actions docs, an AI
assistant. Mention at least one thing that was wrong, outdated or unhelpful.

## What I would do differently

**✍ YOUR TURN.**
