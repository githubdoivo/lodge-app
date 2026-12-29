# Lessons

Every mistake becomes a guard: the fix, the guard in code or tests, and a row here.

| # | What went wrong | Guard | Where |
|---|---|---|---|
| 1 | Two demo tests (memo photo placeholder, seed buttons) failed only in the nightly run: Memo slots exist from 14:00 to 02:00 Lisbon, and the run starts at 02:15, so no slot was made | Both tests pin the Memo clock to 15:00 of the Memo day | test/demo.test.js, test/workerSeedDemo.test.js |
| 2 | "A translated Wall post" failed only on GitHub (10 and 21 Dec): the Worker queues translations in the background, and on a slow runner that landed after the test had filled in the translation, resetting it to pending | The test waits for the queued row before filling it in; proven by slowing the background step 200 ms (old test fails, new passes) | test/ui.test.js |
| 3 | Two quick taps sent the same chat message, Plaza post or new guest twice (found on 23 Dec 2026 by looking for a mistake first seen in Quill). | `oneAtATime()` wraps the forms that create something | public/js/oneAtATime.js, test "two quick taps send..." in test/ui.test.js |
| 4 | A space typed into a new account name was swallowed (and Enter opened the row): the whole row was a "button" with the name inside it, and its key handler caught every key (found 24 Dec 2026) | Only the arrow is a button; the row just listens for taps | public/js/settings.js, test "a person's row: only the arrow is a button" in test/ui.test.js |
| 5 | A test failed every morning: it stamped a photo moment with the real hour while the clock of the file was pinned at 15:00 (found 24 Dec 2026) | The test uses the pinned hour | test/demo.test.js |
| 6 | The rooms had a drawn look but the links, medals and crown were still the phone's emoji, and a dark window said nothing about its room (Ivo, 27 Dec 2026). | Links, medals and crown are drawn in `icons.js`; every window always holds its room's object | test/look.test.js "every window shows…", "links, medals and the crown…" |
| 7 | The second step of a sign-in with Face ID takes the key again, and wrong keys there were not counted: a guesser could try as many as they liked (found 29 Dec 2026 by reading the whole server). | Every place that takes a key asks `lockedFor()` first and calls `countFail()` | src/workerPasskeys.js, test/worker.test.js "one budget" |
