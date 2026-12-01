# 3. Design patterns and UML

Four patterns are used, from three GoF categories. Each one below is real code, with the file named, what problem it
solves and the alternative that was rejected.

| # | Pattern | Category | Where |
|---|---|---|---|
| 1 | Strategy | Behavioral | `lib/sms/provider.ts`, `lib/exams/grading.ts` |
| 2 | Factory (dependency injection) | Creational | `lib/sms/sender.ts`, `lib/db/client.ts` |
| 3 | Singleton (lazy) | Creational | `lib/ai/claude.ts` |
| 4 | Facade | Structural | `lib/sms/send.ts`, `lib/ai/claude.ts` |

## 3.1 UML class diagram (SMS sending, the clearest example of all four)

```mermaid
classDiagram
    direction LR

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
        +call(deps: SmsSenderDeps) sendInstituteSms
    }
    class sendInstituteSms {
        <<facade>>
        +call(instituteId, messages) Promise~InstituteSmsResult~
    }
    class ProductionDeps {
        <<wiring in send.ts>>
        Drizzle db, settings, getSmsProvider
    }
    class MockDeps {
        <<wiring in sender.test.ts>>
        node:test mock functions
    }

    createInstituteSmsSender ..> SmsSenderDeps : needs
    createInstituteSmsSender --> sendInstituteSms : creates
    ProductionDeps ..|> SmsSenderDeps
    MockDeps ..|> SmsSenderDeps
    SmsSenderDeps o-- SmsProvider : getProvider()

    class ClaudeGateway {
        <<facade + singleton>>
        -client: Anthropic | null
        +claude() Anthropic
        +costBdt(model, usage) number
    }
```

## 3.2 Strategy: interchangeable SMS gateways and grading scales

**Problem.** Bangladesh has many SMS gateways (SSL Wireless, BulkSMSBD, Alpha SMS) and they all have different APIs.
Institutes also use different grading rules (GPA 5.0 versus Mumtaz-to-Rasib). The sending and result code must not
care which one is in use.

**Solution.** `SmsProvider` is an interface with one method, `send`. A registry maps a name from `SMS_PROVIDER` to an
adapter. Grading does the same with a `GradingScale` key that picks a band table.

**Alternative rejected.** One `if (provider === "ssl") … else if (provider === "bulk") …` chain inside the sending
code. It would put every vendor's API into the business logic, and adding a gateway would mean editing code that
already works and is tested.

## 3.3 Factory with dependency injection: `createInstituteSmsSender(deps)`

**Problem.** `sendInstituteSms` needs a gateway, a database, settings and a log. Importing them directly made the
function impossible to unit-test without a real Postgres database and a real SMS account.

**Solution.** A factory function takes those four things as an object and returns the sending function. Production
passes real ones (`lib/sms/send.ts`); tests pass `node:test` mocks (`lib/sms/sender.test.ts`). `createDb()` in
`lib/db/client.ts` follows the same idea for the database connection.

**Alternative rejected.** Mocking the imports themselves (module mocking). It is tied to the test runner and the
bundler's module resolution, breaks silently when an import is renamed, and hides the function's real dependencies. An
explicit `SmsSenderDeps` interface documents them and the compiler checks them.

## 3.4 Singleton (lazy): one Claude client

**Problem.** Creating an API client per request wastes connections and repeats configuration.

**Solution.** `claude()` creates the `Anthropic` client the first time it is needed (`client ??= new Anthropic(…)`)
and reuses it. It throws a clear error if the key is missing.

**Alternative rejected.** A module-level `const client = new Anthropic()`. It would run at import time, so the whole
app, and every test that touched the module, would crash when `ANTHROPIC_API_KEY` is not set.

## 3.5 Facade: one door to a messy subsystem

**Problem.** Sending an SMS really means: validate numbers, count parts, find the gateway, check credit, call the
gateway, log the result and debit credit. Calling code (fee reminders, absent alerts) should not know any of that.
Likewise every AI feature needs the same model choice, pricing and monthly cap.

**Solution.** `sendInstituteSms(instituteId, messages)` is the single call fee and attendance actions make.
`lib/ai/claude.ts` is the single place AI features go through for the client, the model, cost and quota.

**Alternative rejected.** Letting each feature call the gateway or the Anthropic SDK directly. Billing and limits would
then be re-implemented, and probably disagree, in every feature.

## 3.6 Related practice (not counted above)

- **Table-driven permissions.** `ROLE_PERMISSIONS` in `lib/auth/rbac.ts` is a lookup table, not a GoF pattern. It is
  simple and easy to test, and was chosen over a class per role.
