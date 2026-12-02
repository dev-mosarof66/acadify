# Acadify: Project Report

**Course:** CSE 3206, Software Engineering Sessional (22 Series), Rajshahi University of Engineering & Technology
**Assessment:** Lab 6, CO4 Reflection Essay project (PO12)
**Repository:** https://github.com/dev-mosarof66/acadify
**Branch with all lab work:** `ci/github-actions` (it contains the other three lab branches)
**Student:** _(name, roll number, section)_

---

## 1. Summary

Acadify is a multi-tenant institute management platform for schools, coaching centres and madrasahs in Bangladesh.
It was already a working application before this lab: a super admin console, an institute dashboard and a student and
guardian portal, backed by Postgres with 21 migrations. For this lab the project was audited against the brief, and the
gaps were closed: unit tests written test-first with mocks, a coverage report, GitHub Actions CI, a Selenium browser
test, written requirements, a process-model justification, design-pattern and UML documentation, a real README, and a
documented Git workflow including one merge conflict.

**Application modules (more than the five required):** students and CSV import, attendance with one-click SMS to
guardians, fees and dues, exams with GPA and Qawmi grading, Hifz progress, boarding meals, fund tracking, lecture
sheets with name-stamped PDFs, AI exam studio, textbook knowledge base, ID cards with QR verification, exports, and the
platform administration console.

**Technology:** Next.js (App Router) and React, Tailwind, Drizzle ORM on Neon Postgres, Neon Auth, the Claude API.

**What is complete and what is not** is stated plainly in section 10. In short, the engineering practices and tests are
in place and passing locally, while GitHub Actions now runs on the pull requests (green on its second run), no person has yet reviewed them, and the learning log and essay are drafted from what happened and need the author to confirm them as their own.

---

## 2. Requirements

### 2.1 Actors

Super admin, principal (called Muhtamim in madrasahs), institute admin, accountant, teacher, student, guardian.

### 2.2 Functional requirements

| ID | Requirement |
|---|---|
| FR-1 | Add, edit and search students, and import them from CSV with row-level error reporting. |
| FR-2 | Mark a class present, absent, late or on leave on one screen. |
| FR-3 | Send an SMS to the guardian of every absent student with one click. |
| FR-4 | Define fee heads, generate invoices, record cash, bKash, Nagad, Rocket and bank payments, list dues. |
| FR-5 | Create exams, enter marks, and compute GPA (5.0) or Qawmi (Mumtaz to Rasib) results and merit positions. |
| FR-6 | Record daily Hifz lessons: Sabak, Sabki and Dour. |
| FR-7 | Record boarders and daily meal counts. |
| FR-8 | Track Lillah, Yateem and Zakat support per student. |
| FR-9 | Upload lecture sheets and let students and guardians download them with their name stamped on the PDF. |
| FR-10 | Draft question papers with AI from the national textbook, with teacher approval before use. |
| FR-11 | Parse an uploaded textbook PDF into searchable passages. |
| FR-12 | Print student ID cards with a QR code that opens a public verification page. |
| FR-13 | Export students, dues and payments as CSV. |
| FR-14 | Gate every action by role; principals and admins confirm an emailed code at each sign-in. |
| FR-15 | Keep an SMS credit balance per institute, refuse to send when it is short, and charge only for delivered parts. |
| FR-16 | Let a super admin manage institutes, plans, demo requests, FAQs and support tickets. |

### 2.3 Non-functional requirements

| ID | Quality | Requirement | How it is met or checked |
|---|---|---|---|
| NFR-1 | Security | Authentication handled by a managed service; secrets never in git. | Neon Auth; `.env*` is git-ignored. |
| NFR-2 | Data isolation | One institute never sees another's data. | Queries filter by institute id (spot-checked in fees, exams, attendance; a full audit is still to do). |
| NFR-3 | Correctness of money | SMS credit and fees never go negative or double-charge. | Unit tests with mocks. |
| NFR-4 | Localisation | Bangla and English, Bangladeshi phone numbers, taka formatting. | Unit tests for phone and SMS rules. |
| NFR-5 | Maintainability | Adding a module or SMS gateway needs no edits to existing ones. | Module-per-folder layout; `SmsProvider` interface. |
| NFR-6 | Testability | Business rules testable without a database or network. | Dependency injection; `npm test` runs offline. |
| NFR-7 | Performance | List pages respond in under 2 s for 2,000 students. | Server components, indexed queries. Not load-tested. |
| NFR-8 | Reliability | A failed SMS is logged and does not stop the batch. | Unit test. |
| NFR-9 | Usability | Teachers can mark a class on a phone. | Responsive layout; not yet checked on real devices. |

### 2.4 User stories

**US-1 Absent SMS.** As a teacher, I want to message the guardians of absent students in one click so that I do not
phone each one.
- Given 3 absent students and 10 credits, when I press send, then 3 SMS go out and 3 credits are taken.
- Given the gateway rejects one, then it is logged as failed, costs nothing, and the other two still go out.
- Given only 2 credits, then nothing is sent and I am told 3 are needed.

**US-2 Dues.** As an accountant, I want to see who has unpaid fees so that I can send reminders. A partly paid
invoice shows as Partial with the amount remaining.

**US-3 Results.** As a principal, I want terminal results with merit positions. A student who fails one subject gets F
with GPA 0.00 and no position; students with the same GPA and total share a position.

**US-4 Guardian portal.** As a guardian, I want to see my child's results and dues, and nothing else.

**US-5 AI question paper.** As a teacher, I want a draft paper from the textbook that nothing releases until I approve.

**US-6 CSV import.** As an office admin, I want to import 300 students; an invalid row is reported with its line number
and the rest are imported.

---

## 3. Process model

**Chosen model: Agile**, in one-person, short iterations. Each iteration is one feature branch.

**Why.** Requirements were discovered rather than known up front (study groups, boarding, Lillah funds and Hifz were
added after the first dashboard shipped); there is one developer, so ceremony would cost more than it saves; early
feedback mattered (the SMS sign-in was built and reverted the same day, `fedf48d` then `81e7486`); and the platform
choices, such as the AI provider, changed during the project.

**Alternatives rejected.**
- *Waterfall* needs the full specification first, and the specification changed after users saw the first version.
- *Incremental* stages delivery but still assumes the whole scope is known.
- *Spiral* is built for large, high-risk systems and is heavy for a small team in a low-risk domain.

**Definition of done** for a change: it has tests, `npm test` passes in CI, and the pull request is reviewed.

---

## 4. Prototype

The running application is the prototype. The flow for the headline automation (US-1) was planned as follows.

```
 Attendance: Class 8 / Section A
 +--------------------------------------------------------+
 |  Roll  Name                      Present  Absent  Late |
 |  01    Rahim Uddin                 (o)     ( )    ( )  |
 |  02    Karim Hossain               ( )     (o)    ( )  |
 |  03    Nusrat Jahan                ( )     (o)    ( )  |
 +--------------------------------------------------------+
 |  [ Save attendance ]  [ Send SMS to 2 absent guardians ]|
 +--------------------------------------------------------+
        | click
        v
 +----------------------------------------+
 | Send 2 SMS (2 credits)?                |
 | Credit left after sending: 98          |
 |        [ Cancel ]   [ Send ]           |
 +----------------------------------------+
        | send
        v
 "2 sent, 0 failed"   or   "Not enough credit: 3 needed, 2 left"
```

The real attendance screen, with the "SMS 2 guardians" button from this flow, is in appendix C.11.

---

## 5. Design patterns and UML

| # | Pattern | Category | Where |
|---|---|---|---|
| 1 | Strategy | Behavioral | `lib/sms/provider.ts`, `lib/exams/grading.ts` |
| 2 | Factory with dependency injection | Creational | `lib/sms/sender.ts`, `lib/db/client.ts` |
| 3 | Singleton (lazy) | Creational | `lib/ai/claude.ts` |
| 4 | Facade | Structural | `lib/sms/send.ts`, `lib/ai/claude.ts` |

### 5.1 UML class diagram

```mermaid
classDiagram
    direction TB
    class SmsProvider {
        <<interface>>
        +label: string
        +send(to, body, senderId) Promise~SmsSendResult~
    }
    class SslWirelessAdapter {
        <<future adapter>>
        +send(to, body, senderId)
    }
    class BulkSmsBdAdapter {
        <<future adapter>>
        +send(to, body, senderId)
    }
    SmsProvider <|.. SslWirelessAdapter
    SmsProvider <|.. BulkSmsBdAdapter

    class SmsSenderDeps {
        <<interface>>
        +getProvider() SmsProvider
        +getCreditBalance(instituteId) Promise~number~
        +getSettings() Promise
        +logMessage(entry) Promise
        +debitCredit(instituteId, segments) Promise
        +normalizeNumber(raw) string
    }
    class createInstituteSmsSender {
        <<factory function>>
        +call(deps) sendInstituteSms
    }
    class sendInstituteSms {
        <<facade>>
        +call(instituteId, messages) Promise~InstituteSmsResult~
    }
    class ProductionDeps {
        <<wiring in send.ts>>
        +uses Drizzle db
        +uses settings
    }
    class MockDeps {
        <<wiring in sender.test.ts>>
        +uses mock functions
    }
    createInstituteSmsSender ..> SmsSenderDeps : needs
    createInstituteSmsSender --> sendInstituteSms : creates
    ProductionDeps ..|> SmsSenderDeps
    MockDeps ..|> SmsSenderDeps
    SmsSenderDeps o-- SmsProvider : getProvider()

    class ClaudeGateway {
        <<facade + singleton>>
        -client: Anthropic or null
        +claude() Anthropic
        +costBdt(model, usage) number
    }
```

### 5.2 Each pattern: problem, solution, rejected alternative

**Strategy.** *Problem:* Bangladesh has many SMS gateways with different APIs, and institutes use different grading
rules. *Solution:* `SmsProvider` is an interface with one method; a registry maps the `SMS_PROVIDER` setting to an
adapter. Grading picks a band table by a `GradingScale` key. *Rejected:* an `if/else` chain per vendor inside the
sending code, which puts every vendor's API into tested business logic and means editing working code to add a gateway.

**Factory with dependency injection.** *Problem:* `sendInstituteSms` imported the database and the gateway directly, so
it could not be unit-tested without Postgres and a paid SMS account. *Solution:* `createInstituteSmsSender(deps)` takes
the gateway, credit store, settings and log as an object and returns the sending function. Production passes real ones;
tests pass mocks. `createDb()` follows the same idea for the database connection. *Rejected:* mocking the imports
themselves, which is tied to the test runner and bundler, breaks silently when an import is renamed, and hides the
function's real dependencies. An explicit `SmsSenderDeps` interface documents them and the compiler checks them.

**Singleton (lazy).** *Problem:* a new API client per request wastes connections. *Solution:* `claude()` creates the
Anthropic client on first use (`client ??= new Anthropic(...)`) and reuses it, with a clear error if the key is missing.
*Rejected:* a module-level `const client = new Anthropic()`, which would run at import time and crash the app, and every
test that touched the module, whenever the key is absent.

**Facade.** *Problem:* sending an SMS means validating numbers, counting parts, finding the gateway, checking credit,
calling it, logging and debiting; calling code should not know that. *Solution:* `sendInstituteSms` is the single call
that fee reminders and absent alerts make, and `lib/ai/claude.ts` is the single door for every AI feature's client,
model, cost and quota. *Rejected:* letting each feature call the gateway or SDK directly, which would re-implement
billing and limits in every feature, probably inconsistently.

---

## 6. Software testing

### 6.1 Tools

| Level | Tool | Command |
|---|---|---|
| Unit | Node's built-in `node:test` via `tsx` | `npm test` |
| Coverage | Node's built-in coverage reporter | `npm run test:coverage` |
| Browser | Selenium WebDriver with headless Chrome | `npm run test:e2e` |

### 6.2 Test-driven development

The sending rule that touches money was written test-first. The history shows the cycle.

| Step | Commit | Suite result |
|---|---|---|
| Red | `6d57b5f` Test (red): specify SMS sending with mocked gateway, database and settings | `Cannot find module './sender'`, 0 of 9 pass |
| Green | `d0d2491` Test (green): add createInstituteSmsSender with injected dependencies | 9 of 9 pass |
| Refactor | `362e27a` Refactor: sendInstituteSms is now built from the tested factory | 9 of 9 pass; production uses the tested logic |

Nine behaviours are specified: invalid numbers send nothing; no gateway gives `not-connected`; short credit gives
`no-credit` with the number needed and sends nothing; an unknown institute counts as zero credit; Bangla text is billed
per Unicode part; a success uses the normalised number and sender id, logs the cost and debits once; a failure is logged
with its error, costs nothing and is not debited; if everything fails no credit is taken; invalid recipients are dropped
while valid ones still go out.

### 6.3 Mocks

| Dependency | Why mocked | Mock |
|---|---|---|
| SMS gateway | Costs money, needs a vendor account and network | `mock.fn` returning scripted results |
| Postgres (balance, log, debit) | Needs a live database | `mock.fn` for `getCreditBalance`, `logMessage`, `debitCredit` |
| Platform settings | Reads the database | `mock.fn` returning fixed values |

The mocks record their calls, so tests assert on interactions as well as results, for example that the gateway was
called zero times when credit was short.

### 6.4 Other tests

`lib/exams/grading.test.ts` (grading, failed-subject rule, merit ties), `lib/sms/segments.test.ts` (SMS part
counting), `lib/auth/rbac.test.ts` (permissions and the emailed-code rule), `lib/institute/rules.test.ts` (phone
rules), and the earlier knowledge-base and textbook tests.

### 6.5 Selenium

Five checks in real headless Chrome: the sign-in form renders and accepts typing; `/dashboard` and `/admin` send a
signed-out visitor to `/login`; a public legal page renders. They avoid pages that need a database. **Result: 5 of 5
passed** against a local dev server.

### 6.6 Results

| Measure | Result |
|---|---|
| Unit tests | 115 passing, 0 failing |
| Selenium tests | 5 passing, 0 failing |
| Line coverage of files the tests load | 92.61 % |
| Branch coverage | 89.42 % |
| Function coverage | 87.85 % |

**Important caveat.** Node's reporter lists only the files a test loaded. The modules with no tests (`lib/fees/*`,
`lib/institute/actions.ts`, `lib/institute/attendance-actions.ts`, server actions, React components and API routes) do
not appear, so coverage of the whole application is much lower than these figures. The tested code is the business
rules; the untested code is mostly database queries and screens. This is the main weakness of the suite.

Weakest files that are reported: `lib/kb/index-store.ts` (49 % of lines, file-system code) and `lib/kb/embed.ts`
(80 %).

### 6.7 Continuous integration

`.github/workflows/ci.yml` defines two jobs on every push to `main` and every pull request: unit tests with a coverage
table on the run summary, then, if they pass, the Selenium suite against the dev server.

**History of the first runs on GitHub (pull request #6).** The first run failed: the unit job passed, but the second job
stopped at "Build the app", because `next build` pre-renders pages such as `/admin/plans` that query the database and CI
has no database (the fetch to the placeholder database timed out). The job was changed to start the dev server instead,
with one retry for its first-start notice and a warm-up visit to each page (commit `5e77109`). The second run passed:
unit tests 43 s, Selenium 1 min 20 s. Both runs are shown in appendix C.

---

## 7. Configuration management

### 7.1 Branches

Naming convention: `<type>/<short-description>` with types `feature`, `fix`, `docs`, `ci`, `chore`.

| Branch | Purpose |
|---|---|
| `feature/test-infrastructure` | `npm test`, coverage script, tests for existing business rules |
| `feature/sms-sender-tdd` | SMS sending rules written test-first, with mocks |
| `ci/github-actions` | CI workflow, Selenium test, README badge, and the merge of the docs branch |
| `docs/engineering-docs` | Requirements, process model, patterns, testing and learning-log documents, README |

Earlier application work is on `feature/knowledge-base-dashboard`, `feat/ai-exam-studio` and
`chore/next-16.4.6-security`. All four lab branches are pushed to `origin`.

### 7.2 Commit history

Twelve non-merge commits and one merge for the lab work, each with a summary line that says what changed and a body
that says why. The log shows the red and green steps as separate commits.

```
61d6628 Docs: Git workflow, branch naming and the README merge conflict
7856119 Merge docs/engineering-docs into ci/github-actions
eb25fe2 README: add CI badge and the test commands
07bcea8 Selenium: headless Chrome smoke test for sign-in and the access gates
456b89e CI: run unit tests with coverage, then a Selenium smoke job
d9fdb29 README: describe Acadify, how to run and check it, and how to extend it    (docs branch)
30079a2 Docs: requirements, process model, patterns with UML, testing and learning log (docs branch)
362e27a Refactor: sendInstituteSms is now built from the tested factory
92d1fff Test: type the mock functions so the suite type-checks
d0d2491 Test (green): add createInstituteSmsSender with injected dependencies
6d57b5f Test (red): specify SMS sending with mocked gateway, database and settings
d9946a8 Add npm test and test:coverage scripts
2a03359 Tests: lock in grading, SMS segments, RBAC and phone rules
```

### 7.3 Merge conflict

`ci/github-actions` and `docs/engineering-docs` both edited the first lines of `README.md`: the first added a title, a
CI badge and a line of test commands; the second rewrote the whole file. Merging the docs branch into the CI branch
stopped with `CONFLICT (content): Merge conflict in README.md`.

Resolution: `git status` showed `UU README.md`; I read both sides between the conflict markers; kept the CI badge
because the docs version did not have it; dropped the one-line test-command list because the new README already has a
"Check it" table; removed every marker (`grep` for them returned 0); then `git add README.md` and committed the merge
(`7856119`). The lesson is that two branches editing the same few lines for unrelated reasons will conflict, and
keeping README edits in separate sections would avoid it.

### 7.4 Pull requests

The brief needs at least one accepted pull request and one rejected or revised one.

| PR | Link | State | What happened |
|---|---|---|---|
| #1, #2 | github.com/dev-mosarof66/acadify/pull/1 and /2 | **Merged** (earlier work) | Knowledge-base dashboard, merged into `main`: the accepted pull requests. |
| #4 `feature/test-infrastructure` | github.com/dev-mosarof66/acadify/pull/4 | Open | Tests and scripts only, against `feature/knowledge-base-dashboard`. |
| #5 `feature/sms-sender-tdd` | github.com/dev-mosarof66/acadify/pull/5 | Open | Test-first SMS sending. The description asks the reviewer to check one behaviour (`getCreditBalance` returning `null`, not `0`). No human review yet. |
| #6 `ci/github-actions` | github.com/dev-mosarof66/acadify/pull/6 | Open | **Revised after a failing CI run**: the first run failed in the build step, the fix was pushed as `5e77109`, the second run passed. |

**What is and is not evidence.** The merged #1 and #2 are accepted pull requests. #6 shows a real revision driven by CI
feedback. No person has yet reviewed #4, #5 or #6, so there is no human review comment to quote. #5 has an AI review, clearly
labelled, written by Claude and posted through the owner's account; a classmate or instructor commenting on #5 would
supply a human one. Nothing has been merged since the lab work began.

---

## 8. New tool or technique learned independently

> *Draft for the author to confirm.* It is written for the option that matches what is in the repository. If a
> different tool was chosen, rewrite it; the brief wants a reason, a comparison with an alternative, and real use.

**Chosen: AI-assisted development with Claude Code**, one of the categories listed in the brief.

**Reason.** The whole project was built with an AI coding agent (the repository contains `AGENTS.md` and a `.claude/`
folder, and every lab commit carries a co-author line), so the skill that matters is directing and checking an agent,
not just using it.

**Real use in the project.** The audit against the brief, the tests, the dependency-injection refactor, the CI file,
the Selenium test and the documents were produced with it. The test-first discipline was imposed by asking for the
failing tests to be committed before any implementation, which is how the red and green commits exist.

**Comparison with an alternative.** GitHub Copilot, which suggests code inline while typing. An agent can read the
whole repository, run commands and commit, which suited a multi-file refactor and a test-first cycle. Inline
suggestion is faster for single lines but does not run the tests or see the failure. The comparison is based on
how the two work, not on hands-on use of Copilot.

**What had to be checked by hand.** An agent's output is not evidence by itself. Examples from this project: the
first coverage run reported nothing because `node_modules` was half-installed; type errors appeared in the test file
after the tests were already green; and several statements in draft documents had to be corrected because they could
not be backed by the code (for example the Hifz terms and a claim about when a wireframe was drawn).

---

## 9. AI use disclosure

AI tools were used heavily in this project and this lab. The brief allows that only if every part can be explained in
the viva and the use is stated.

- **Application code** (earlier work): written with an AI coding agent in the author's repository.
- **Lab work** (this report's subject): the audit, 37 new unit tests, the SMS sender refactor, the CI workflow, the
  Selenium test and the engineering documents were produced with Claude (Claude Code). The commits carry a
  `Co-Authored-By: Claude` line.
- **The author's responsibility:** read every file named in this report, run `npm test` and `npm run test:e2e`, and be
  able to explain the dependency-injection design, why each pattern was chosen and what each test protects.

---

## 10. Honest status and limitations

| Area | Status |
|---|---|
| Application, 5+ modules, persistence | Done (pre-existing) |
| Requirements, user stories | Done |
| Process model and justification | Done |
| Prototype | Wireframe done; real screenshots to be added |
| Design patterns, UML | Done |
| Unit tests, TDD, mocks | Done: 115 passing; TDD shown for one module only |
| Coverage | Reported, but covers only files the tests load; fees, server actions and screens are untested |
| Selenium | 5 of 5 locally; passes in GitHub Actions on the second run |
| CI | Runs on pull requests; first run failed at the build step, fixed, second run green (both jobs) |
| Feature branches, meaningful commits, README | Done |
| Merge conflict with resolution | Done (real, documented) |
| Pull requests (one accepted, one rejected or revised) | #1 and #2 merged earlier; #4, #5, #6 open; #6 revised after CI failed; no human review yet |
| New self-taught tool | Section 8, drafted for AI-assisted development; the author must confirm it |
| Learning log and reflection essay | Written (section 12 and `06-learning-log.md`) as drafts from real events; the author must read, edit and own them |
| Next.js version | The app is on 16.4.0, which a security notice flagged; a separate `chore/next-16.4.6-security` branch exists and has not been merged |

**Known weaknesses in the application** (not fixed in this lab): the data-isolation check in NFR-2 was spot-checked, not
audited; performance and mobile usability have not been measured; online payments, WhatsApp and OMR are out of scope.

---

## 11. Appendix

### A. How to reproduce the results

```
git clone https://github.com/dev-mosarof66/acadify.git
cd acadify
git checkout ci/github-actions
npm ci
npm test                  # 115 tests
npm run test:coverage     # coverage table
npm run build && npm run start -- --port 3100     # in one terminal, with DATABASE_URL, NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET set
npm run test:e2e          # in another terminal; needs Chrome installed
```

### B. Supporting documents in the repository

`docs/engineering/01-requirements.md` through `07-reflection-essay.md`, `README.md`, `.github/workflows/ci.yml`,
`e2e/smoke.test.mjs`, `lib/sms/sender.ts`, `lib/sms/sender.test.ts`.

### C. Screenshots

All were captured on 2 December 2026 from the real repository and the real running app. The terminal images are
renderings of the actual command output, not edited text.

**C.1 Unit tests.** `npm test`: the nine SMS sender tests, then the total of 115 passing and 0 failing.

![npm test output](screenshots/01-unit-tests.png)

**C.2 Coverage.** `npm run test:coverage`. Remember that only files the tests load appear in this table.

![coverage table](screenshots/02-coverage.png)

**C.3 Git history.** `git log --graph` showing the red, green and refactor commits, and the merge of
`docs/engineering-docs` into `ci/github-actions`.

![git graph](screenshots/03-git-graph.png)

**C.4 GitHub commits.** The `ci/github-actions` branch on GitHub. The red cross on the two newest commits is a
**Vercel preview deployment** that failed, not GitHub Actions. (Actions runs on pull requests and is shown in C.9.)

![GitHub commits page](screenshots/04-github-commits.png)

**C.5 GitHub branches.** The four lab branches are on `origin`. The pull request shown on the right (#3) is the earlier
security-update branch; the pull requests for these branches were opened afterwards (C.9).

![GitHub branches page](screenshots/05-github-branches.png)

**C.6 The app, sign-in page**, served locally in development mode (the orange badge is the Next.js dev overlay), as exercised by the Selenium test.

![sign-in page](screenshots/06-app-login.png)

**C.7 Access gate.** A signed-out request to `/dashboard` or `/admin` is answered with a 307 redirect to `/login`.

![dashboard redirect](screenshots/07-app-dashboard-redirect.png)

**C.8 Selenium run.** `npm run test:e2e` against the local app, all five checks passing.

![selenium output](screenshots/08-selenium.png)

**C.9 Pull requests.** The three pull requests for the lab work, and the list of all pull requests.

![PR list](screenshots/11-github-pr-list.png)

![PR 4](screenshots/09-github-pr4.png)

![PR 5, test-first SMS sending](screenshots/09-github-pr5.png)

![PR 6, CI and docs](screenshots/09-github-pr6.png)

PR #5 with the AI review. It is labelled "AI REVIEW. NOT A HUMAN REVIEW" and was posted through the repository owner's GitHub account, so it shows under their username. It is not a substitute for a person's review.

![PR 5 with the AI review](screenshots/12-github-pr5-ai-review.png)

**C.10 GitHub Actions.** The list of runs, the first run (failed at the build step) and the second run (both jobs
green) after the fix.

![Actions list](screenshots/10-github-actions-list.png)

![Actions first run, failed](screenshots/10-github-actions-failed-run.png)

![Actions second run, green](screenshots/10-github-actions-green-run.png)

**C.11 The application, signed in as test users.** Two temporary test accounts (a teacher and an accountant) in a
temporary institute called "LAB TEST Model School", with ten invented students. Nothing here is real data. The test
institute and both accounts were deleted afterwards, so the pages cannot be reproduced without recreating them. The
orange badge at the bottom left is the Next.js development overlay.

Teacher overview.

![dashboard overview](screenshots/13-dashboard-home.png)

Students.

![students](screenshots/14-students.png)

Attendance: the sections for today, then the sheet for Class 8 A with two absent, one late, and the "SMS 2 guardians"
button (user story US-1).

![attendance sections](screenshots/15-attendance.png)

![attendance sheet](screenshots/15b-attendance-sheet.png)

Exams: the exam, then the results table. Lamia Sultana failed Mathematics (28), so her result is F with GPA 0.00 and no
position, and the others are ranked by GPA then total, exactly the rules tested in `lib/exams/grading.test.ts`.

![exam](screenshots/16b-exam-results.png)

![results and merit list](screenshots/16c-exam-merit-list.png)

Fees, signed in as the accountant: the overview (7 payments, 4 students owing), then the dues list.

![fees overview](screenshots/17-fees.png)

![fee dues](screenshots/18-fee-dues.png)

**Not included, and why.** There is no screenshot of a
human review comment, because no person has reviewed the pull requests yet. The red cross from Vercel on the pushed
branches is a separate deployment check that fails and is not part of the lab CI.

---

## 12. Reflection essay

I came to this lab with a project that already worked. Acadify had a dozen modules and a database, but when I measured
it against the brief it was missing most of what the course teaches. There was no continuous integration, no browser
test, no mocks, no coverage figure and no written requirements, and the Git history showed features but no engineering
process. My first decision was to stop adding features and use the project to practise the techniques instead.

**The technical decision.** The most useful change was making the SMS-sending code testable. The function that decides
whether an institute can afford to send messages, and charges it only for what was delivered, imported the database and
the SMS gateway directly. It could not be tested without a live Postgres database and a paid gateway account. I rewrote
it as a factory that receives those dependencies, so a test can pass in mocks. I wrote nine tests first and committed
them failing, then wrote the code until they passed, then connected the real database and gateway. The red and green
commits are separate, so the history proves the order. I chose dependency injection over mocking the imports because an
explicit interface documents what the function needs and the compiler checks it, whereas import mocking depends on the
test runner and fails silently when something is renamed.

For the tool beyond the sessional I used AI-assisted development with an agent. That choice was partly an honest
admission: most of the project was written that way. What I had to learn was how to direct and check it, for example by
asking for failing tests before any implementation, and by refusing to accept claims I could not verify.

**Challenges.** Almost every step went wrong at least once, and the lessons came from those failures. The test runner
could not load files that import a server-only module until I found the condition flag the project's own scripts
already used. My first coverage run printed an empty table, which I nearly reported as one hundred percent; the cause
was a half-finished package installation, not good tests. Passing tests were not enough either: the type checker later
rejected my mock functions, so a green suite did not mean a correct project. Installing one dependency through a
shared `node_modules` link stalled for twenty minutes and left a corrupted install, which taught me not to share
dependency folders between working copies. Even the merge conflict, which I wanted for the brief, taught something: two
branches edited the same few lines of the README for unrelated reasons, and resolving it meant deciding what each side
was for, not just deleting markers.

The most important lesson was about honesty in measurement. The coverage report says about ninety-three percent, but it
only counts files that tests load. The fee code, the server actions and every screen have no tests and do not appear,
so the real figure for the whole application is much lower. I wrote that into the report instead of quoting the flattering
number.

**Evaluating my resources.** An AI assistant was fast at producing structure, such as the CI file, the Selenium test
and the document outlines, and it was good at reading error output. It was unreliable on details of tools I had not
checked: its first test command used a directory argument that Node did not accept, a coverage option that appeared to
work but reported nothing, and two statements in my drafts that the code did not support. Running everything and
reading the real output was a better teacher than any explanation. The CI workflow is a good example of the limit of local
checks: everything passed on my machine, then the first GitHub run failed because a production build needs a database,
and I had to change the job to use the dev server.

**Next skill.** The gap this project exposed is that my tests stop at the database boundary. The next thing I will learn
is integration testing against a throwaway database branch, so the fee and attendance queries can be tested for real
without touching production data. After that I would add measured coverage across the whole source tree, so the
number cannot flatter me again.
