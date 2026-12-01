# Reflection Essay

**CSE 3206, Lab 6 (CO4, PO12)**

> **DRAFT.** Everything below is based on what happened in this project, but it is written for you, so read it aloud,
> change anything that was not your experience, and put it in your own words before submitting. If you tried GitHub
> Copilot or read particular documentation yourself, say so where the essay is silent. Word count: about 680.

---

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
