# Lessons

Every mistake becomes a guard: the fix, the guard in code or tests, and a row here.

| # | What went wrong | Guard | Where |
|---|---|---|---|
| 1 | Two demo tests (memo photo placeholder, seed buttons) failed only in the nightly run: Memo slots exist from 14:00 to 02:00 Lisbon, and the run starts at 02:15, so no slot was made | Both tests pin the Memo clock to 15:00 of the Memo day | test/demo.test.js, test/workerSeedDemo.test.js |
