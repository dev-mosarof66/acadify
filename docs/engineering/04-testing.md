# 4. Testing

## 4.1 Tools

| Level | Tool | Command | Runs where |
|---|---|---|---|
| Unit | Node's built-in `node:test`, run through `tsx` | `npm test` | Locally and in CI, offline |
| Coverage | Node's built-in coverage reporter | `npm run test:coverage` | Locally and in CI (shown on the run summary) |
| Browser | Selenium WebDriver with headless Chrome | `npm run test:e2e` | Locally against a running app, and in CI |

No extra test framework is needed for unit tests. The `--conditions=react-server` flag lets files that begin with
`import "server-only"` load under test, the same way the project's knowledge-base scripts already do.

## 4.2 Test-driven development: the SMS sender

The rule being tested is the one that touches money: *send SMS for an institute, but only if it has credit, and charge
only for what was delivered.* It was written test-first. The history shows the cycle:

| Step | Commit | What the suite said |
|---|---|---|
| Red | `Test (red): specify SMS sending with mocked gateway, database and settings` | `Cannot find module './sender'`: 0 of 9 pass |
| Green | `Test (green): add createInstituteSmsSender with injected dependencies` | 9 of 9 pass |
| Refactor | `Refactor: sendInstituteSms is now built from the tested factory` | Still 9 of 9; production code now uses the tested logic |

The tests describe behaviour, not implementation:

1. invalid numbers or empty bodies send nothing and do not touch the balance
2. no gateway configured gives `not-connected`
3. not enough credit gives `no-credit` with the number needed, and sends nothing
4. an unknown institute counts as zero credit
5. Bangla text is billed per Unicode part
6. a successful send uses the normalised number and sender id, logs the cost, and debits once
7. a failed message is logged with its error, costs nothing and is not debited
8. when everything fails, no credit is taken
9. invalid recipients are dropped but valid ones in the same batch still go out

## 4.3 Mocks

External things the unit tests must not touch, and what replaces each:

| Dependency | Why it is mocked | Mock |
|---|---|---|
| SMS gateway (`SmsProvider.send`) | Costs money, needs a vendor account and network | `mock.fn` that returns scripted results |
| Postgres (credit balance, message log, credit debit) | Needs a live database | `mock.fn` for `getCreditBalance`, `logMessage`, `debitCredit` |
| Platform settings (sender id, SMS rate) | Reads the database | `mock.fn` returning fixed values |

Each mock records its calls, so the tests assert on *interactions* as well as results (for example, that the gateway
was called zero times when credit was short).

## 4.4 Other unit tests

| File | What it protects |
|---|---|
| `lib/exams/grading.test.ts` | GPA and Qawmi grading, failed-subject rule, incomplete results, merit ties |
| `lib/sms/segments.test.ts` | SMS part counting for English and Bangla |
| `lib/auth/rbac.test.ts` | Who may do what, who needs an emailed sign-in code |
| `lib/institute/rules.test.ts` | Bangladesh mobile number rules |
| `lib/kb/*.test.ts`, `lib/ai/textbook.test.ts` | Textbook parsing, chunking and search (written earlier in the project) |

## 4.5 Selenium browser tests (`e2e/smoke.test.mjs`)

Five checks in real headless Chrome: the sign-in form renders and accepts typing; `/dashboard` and `/admin` send a
signed-out visitor to `/login`; a public legal page renders. They avoid pages that need a database, so CI does not
need secrets.

## 4.6 Coverage summary

Result of `npm run test:coverage` on branch `ci/github-actions`:

| Measure | Result |
|---|---|
| Unit tests | 115 passing, 0 failing |
| Line coverage of the files the tests load | 92.61 % |
| Branch coverage | 89.42 % |
| Function coverage | 87.85 % |

**Read this number carefully.** Node's reporter lists only the files that a test actually loaded. The modules with no
tests at all (`lib/fees/*`, `lib/institute/actions.ts`, `lib/institute/attendance-actions.ts`, server actions, React
components, API routes) are *not in the table*, so the real coverage of the whole application is much lower. The
tested areas are the business rules; the untested areas are mostly database queries and screens. That is the main
weakness of the test suite and the first thing to improve.

Weakest files that *are* reported: `lib/kb/index-store.ts` (49 % lines, file-system code) and `lib/kb/embed.ts` (80 %).
