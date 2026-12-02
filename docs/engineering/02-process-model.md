# 2. Process model and prototype

## 2.1 Chosen model: Agile (Scrum-style, one-person, short iterations)

Acadify was built in small vertical slices. The git history shows it: each commit adds one user-visible capability
(`Attendance: one-click SMS to the guardians of every absent student`, `Exports: students, dues and payments as
Excel-ready CSV`, `Boarding: boarder flag and daily meal counts for madrasah hostels`), and work happens on feature
branches that are merged back through pull requests.

### Why Agile

| Reason | Evidence in this project |
|---|---|
| Requirements were discovered, not known up front. The target users (madrasahs, coaching centres, schools) need different things, and each conversation changed the plan. | Study groups, boarding, Lillah/Yateem funds and Hifz were added after the first dashboard shipped. |
| One developer, so ceremony would cost more than it saves. | Backlog is `.docs/acadify_architecture_and_build_plan.md`; each iteration is one branch. |
| Early feedback matters more than a perfect first design. | The SMS sign-in feature was built, judged wrong and reverted (`81e7486`) within a day. |
| The technology moved fast (Next.js, Neon Auth, AI models), so long plans go stale. | The plan itself was rewritten to switch AI provider. |

### Alternatives rejected

| Model | Why not |
|---|---|
| **Waterfall** | Needs the full requirements first. Here the requirements changed after users saw the first version, so a frozen specification would have been wrong by the time it was built. |
| **Incremental (fixed scope split into builds)** | Closer, but it still assumes the whole scope is known and only the delivery is staged. We did not know the scope. |
| **Spiral** | Risk analysis cycles are valuable for large safety-critical systems. They are heavy for a small team and a low-risk domain. |

### How the practice maps to Agile ideas

- **Backlog:** the module list in the architecture plan and the issues in `docs/engineering/01-requirements.md`.
- **Iteration:** one feature branch, one pull request, usually a few days.
- **Definition of done (added in this iteration):** the feature has tests, `npm test` passes in CI, and the pull request has been reviewed.
- **Retrospective:** the learning log (`docs/engineering/06-learning-log.md`).

## 2.2 Prototype

The running application is the prototype; the screens below show the flow for the headline automation (user story US-1).
The wireframe is deliberately simple and shows the intended flow, not pixel-exact screens.

```
 Attendance — Class 8 / Section A            Tue 02 Dec
 ┌────────────────────────────────────────────────────────┐
 │  Roll  Name                      Present  Absent  Late │
 │  01    Rahim Uddin                 (•)     ( )    ( )  │
 │  02    Karim Hossain               ( )     (•)    ( )  │
 │  03    Nusrat Jahan                ( )     (•)    ( )  │
 │  ...                                                   │
 ├────────────────────────────────────────────────────────┤
 │  [ Save attendance ]   [ Send SMS to 2 absent guardians ]│
 └────────────────────────────────────────────────────────┘
        │ click
        ▼
 ┌────────────────────────────────────────┐
 │ Send 2 SMS (2 credits)?                │
 │ "Your child Karim was absent today."   │
 │ Credit left after sending: 98          │
 │        [ Cancel ]   [ Send ]           │
 └────────────────────────────────────────┘
        │ send
        ▼
 Result toast:  "2 sent, 0 failed"   — or —   "Not enough credit: 3 needed, 2 left"
```

The "not enough credit" and "partly failed" outcomes in the last box are exactly the cases pinned down by the unit
tests in `lib/sms/sender.test.ts`.
