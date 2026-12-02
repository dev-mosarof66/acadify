# 5. Git workflow

## 5.1 Branch naming

`<type>/<short-description>`, lower case, hyphens. Types: `feature`, `fix`, `docs`, `ci`, `chore`.

| Branch | Purpose |
|---|---|
| `feature/test-infrastructure` | `npm test`, `npm run test:coverage` and tests for the existing business rules |
| `feature/sms-sender-tdd` | SMS sending rules, written test-first, with mocks |
| `ci/github-actions` | CI workflow, Selenium smoke test, README badge |
| `docs/engineering-docs` | Requirements, process model, patterns, testing, README |
| `feature/knowledge-base-dashboard`, `feat/ai-exam-studio`, `chore/next-16.4.6-security` | Earlier work on the app itself |

The branches are stacked: `feature/test-infrastructure` → `feature/sms-sender-tdd` → `ci/github-actions`, while
`docs/engineering-docs` branches off `feature/sms-sender-tdd` (before CI existed).

## 5.2 Commit messages

Short summary in the imperative, saying *what* changed, then a body saying *why*. The test-first work is visible in the
log because the red and green steps are separate commits:

```
6d57b5f Test (red): specify SMS sending with mocked gateway, database and settings
d0d2491 Test (green): add createInstituteSmsSender with injected dependencies
362e27a Refactor: sendInstituteSms is now built from the tested factory
```

## 5.3 Pull requests and review

Each branch above is meant to land through its own pull request. `main` on GitHub currently lags the working branches,
so the PRs should target whichever branch the maintainer treats as the integration line.

| PR | Expected outcome | Why |
|---|---|---|
| `feature/test-infrastructure` | Accepted | Adds tests and scripts only; no production code changes. |
| `feature/sms-sender-tdd` | **Revise, then accept** | Changes how money-related code is wired, so the reviewer should ask for the `getCreditBalance` change to be explained (see below) before approving. |
| `ci/github-actions` | Accepted once CI is green | Its first CI run failed at the build step and was fixed in `5e77109`; the second run is green. |
| `docs/engineering-docs` | Accepted | Documentation only. |

The brief needs at least one pull request that was accepted and one that was rejected or revised. A **revised** one is
enough, and it should be real: open the SMS pull request, let the reviewer ask for changes in the PR conversation, push a
fix commit, then get it approved. Opening, reviewing and merging has to happen on GitHub; it cannot be done from a local
clone, and the table above is a plan, not a record.

> **✍ YOUR TURN:** after you open the real PRs, paste the links and the reviewers' comments here, and describe what
> you changed in response.

### The point a reviewer should raise on the SMS PR

The original `sendInstituteSms` did a single query for the institute's credit and treated a missing institute as
`balance: 0`. The factory keeps that behaviour, but now through `getCreditBalance()` returning `null` for "no such
institute". The refactor commit says this explicitly; a reviewer should check the Drizzle implementation in
`lib/sms/send.ts` returns `inst ? inst.credit : null`, not `0`.

## 5.4 A real merge conflict, and how it was resolved

**What happened.** Two branches both changed the first lines of `README.md`:

- `ci/github-actions` replaced the create-next-app line with a title, a CI badge and a one-line list of test commands.
- `docs/engineering-docs` (branched earlier) rewrote the whole README.

Merging `docs/engineering-docs` into `ci/github-actions` stopped with:

```
Auto-merging README.md
CONFLICT (content): Merge conflict in README.md
Automatic merge failed; fix conflicts and then commit the result.
```

**How it was resolved.**

1. `git status` showed `UU README.md` (both modified) and the five new docs files already staged.
2. Opened `README.md` and read both sides between the `<<<<<<<`, `=======` and `>>>>>>>` markers.
3. Decided what each side was for. The CI branch's **badge** is information the docs branch did not have, so it stays. The
   CI branch's **test-command line** duplicated the new "Check it" table in the docs version, so it goes.
4. Edited the file to hold the title, the badge, then the docs version's text, and removed every marker
   (`grep -c "<<<<<<<\|>>>>>>>" README.md` gave 0).
5. `git add README.md`, then `git commit` to finish the merge.

**Lesson.** The conflict came from two people (here, two branches) editing the same few lines for unrelated reasons.
Keeping README edits to separate sections, or merging the docs branch first, would have avoided it.
