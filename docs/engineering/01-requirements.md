# 1. Requirements

Acadify is a multi-tenant institute management platform for schools, coaching centres and madrasahs in Bangladesh.
This page records what it must do (functional) and how well it must do it (non-functional).

## 1.1 Actors

| Actor | Who they are |
|---|---|
| Super admin | Acadify staff. Manages institutes, plans, billing, SMS gateway and the textbook knowledge base. |
| Principal / Muhtamim | Head of one institute. Sets it up and runs it. |
| Institute admin | Day-to-day office staff. Cannot create other admins. |
| Accountant | Collects fees and prints receipts. |
| Teacher / Ustad | Marks attendance and exams, uploads lecture sheets, records Hifz progress. |
| Student, Guardian | Read-only portal for their own record (results, dues, sheets). |

## 1.2 Functional requirements

| ID | Module | Requirement |
|---|---|---|
| FR-1 | Students | Staff can add, edit and search students, and bulk-import them from CSV with row-level error reporting. |
| FR-2 | Attendance | A teacher can mark a class present/absent/late/leave in one screen. |
| FR-3 | Attendance + SMS | One click sends an SMS to the guardian of every absent student. |
| FR-4 | Fees | Staff define fee heads, generate invoices for a class, record cash/bKash/Nagad/Rocket/bank payments, and see who owes money. |
| FR-5 | Exams | Staff create exams, enter marks per subject, and get GPA (5.0) or Qawmi (Mumtaz to Rasib) results and merit positions. |
| FR-6 | Hifz | Teachers log daily Sabak (new lesson), Sabki (recent revision) and Dour (older revision) for Quran memorisation students. |
| FR-7 | Boarding | Hostels record boarders and daily meal counts. |
| FR-8 | Funds | Madrasahs track Lillah, Yateem and Zakat support per student. |
| FR-9 | Lecture sheets | Teachers upload sheets; students and guardians download them with their name stamped on the PDF. |
| FR-10 | AI Exam Studio | A teacher asks for a question paper, the AI drafts it from the national textbook, and the teacher edits and approves it before use. |
| FR-11 | Knowledge base | A super admin uploads a textbook PDF, which is parsed chapter by chapter into searchable passages. |
| FR-12 | Identity cards | Print a student ID card with a QR code that opens a public verification page. |
| FR-13 | Exports | Export students, dues and payments as Excel-ready CSV. |
| FR-14 | Access control | Every action is gated by role (`lib/auth/rbac.ts`). Principals and admins confirm an emailed code at each sign-in. |
| FR-15 | SMS billing | Each institute has an SMS credit balance. Sending is refused when credit is short, and only delivered parts are charged. |
| FR-16 | Platform | A super admin manages institutes, plans, demo requests, FAQs and support tickets. |

## 1.3 Non-functional requirements

| ID | Quality | Requirement | How it is met or checked |
|---|---|---|---|
| NFR-1 | Security | Passwords and sessions are handled by a managed auth service, not hand-rolled. Secrets live in `.env.local`, never in git. | Neon Auth; `.env*` is in `.gitignore`. |
| NFR-2 | Data isolation | One institute must never see another's data. | Queries filter by institute id (spot-checked in fees, exams and attendance; a full audit is still to do). |
| NFR-3 | Correctness of money | SMS credit and fee balances must never go negative or double-charge. | Unit tests with mocks (`lib/sms/sender.test.ts`). |
| NFR-4 | Localisation | Bangla and English text, Bangladeshi phone numbers (11 digits, `01[3-9]`), taka formatting. | `lib/institute/rules.ts`, `lib/sms/segments.ts`. |
| NFR-5 | Maintainability | A new module or SMS gateway should be addable without editing existing ones. | Module-per-folder layout; `SmsProvider` interface. |
| NFR-6 | Testability | Business rules must be testable without a database or network. | Dependency injection; `npm test` runs offline. |
| NFR-7 | Performance | Common list pages respond in under 2 seconds for an institute of 2,000 students. | Server components, indexed queries. Not yet load-tested. |
| NFR-8 | Reliability | A failed SMS must be logged and must not stop the rest of a batch. | Covered by a unit test. |
| NFR-9 | Usability | Teachers can mark a class on a phone. | Responsive layout. Not yet checked on real devices. |

## 1.4 User stories (with acceptance criteria)

**US-1. Absent SMS.** As a teacher, I want to message the guardians of absent students in one click so that I do not phone each one.
- Given 3 students are absent and the institute has 10 credits, when I press "Send absent SMS", then 3 SMS are sent and 3 credits are taken.
- Given the gateway rejects one message, then that one is logged as failed, costs nothing, and the other two still go out.
- Given the institute has 2 credits, then nothing is sent and I am told 3 are needed.

**US-2. Dues.** As an accountant, I want to see who has unpaid fees so that I can send reminders.
- Given an invoice is partly paid, then it shows as Partial with the remaining amount.

**US-3. Results.** As a principal, I want terminal results with merit positions so that I can publish them.
- Given a student fails one subject, then their overall result is F with GPA 0.00 and they get no position.
- Given two students have the same GPA and total, then they share a position.

**US-4. Guardian portal.** As a guardian, I want to see my child's results and dues from my phone.
- Given I am signed in as a guardian, then I can read only my own child's records.

**US-5. AI question paper.** As a teacher, I want a draft question paper from the textbook so that I save hours, while staying in control.
- Given I pick Class 9-10 Physics chapters 1-3, then the draft cites that textbook and nothing is released until I approve it.

**US-6. Add a student by CSV.** As an office admin, I want to import 300 students from a spreadsheet.
- Given a row has an invalid mobile number, then that row is reported with its line number and the others are imported.

## 1.5 Out of scope for this release

Online payment gateways (bKash and Nagad checkout), WhatsApp messaging, OMR marking and a native mobile app. They are planned in `.docs/acadify_architecture_and_build_plan.md`.
