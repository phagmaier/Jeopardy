# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-015 — Repeat the password check on the public address, once the user has published. Nothing else can start without the user.
- The game is online, and the user has played it there. Nothing from JEO-017 on has been published, including the fix for password guessing, so the public site doesn't limit guesses yet.
- Last done: games 12 to 16, written for the interests the user listed, and games 1 to 5 deleted because the family has played them. Each new clue was checked against published pages by a second person who hadn't seen the writer's source, and every new clue was measured on screen.
- JEO-017 to JEO-036 were built while the user was away. The Family rules, the awards, the leaderboard's measures and the other choices the user didn't make are marked *(delegated)* in the spec. Nobody has listened to the sound effects yet. The looks, leaderboard and sounds had only the coordinating session's own review.
- Waiting on the user: publishing the password fix, and a family playthrough of games 11 to 16 for JEO-022

## M4 — Online play

Goal: people join from their own devices and buzz in. Spec: Online play. The user has played online and said it worked great, but hasn't confirmed the delegated choices one by one.

- [ ] JEO-015 — Put it online
  - Spec: Public site, Acceptance. Technical notes: [ONLINE.md](ONLINE.md)
  - Done so far: picture credits after the reveal, limits on password tries and stored devices, `pnpm deploy:online`, and [HOSTING.md](HOSTING.md). The user has put the game online and played it there, with and without the host playing and with a phone on mobile data, and it worked.
  - The host password is stored as a Worker secret, never in the repository.
  - Checked on the public address on 2026-12-24, with the user's permission: 33 wrong passwords in about a minute were all let through, because Cloudflare's rate limit binding only counts approximately. A Durable Object now counts them exactly, and 30 tries at once are cut off after 10 in the server tests.
  - Still to do: the user publishes the fix with `pnpm deploy:online`, then the check is repeated on the public address.
  - Done when: a run of wrong passwords is refused on the public address, and the right one works again a minute later.

## Family-night backlog

Pick one unchecked task per session. These are proposals, not changes to Classic rules. When taking a task that changes the spec, settle its open choices and update the relevant section of [SPEC.md](SPEC.md) with it. Keep the local game playable offline and the host able to compete without seeing answers early.

For screen changes, check the affected screens with `pnpm dev` or `pnpm dev:online`: 16:9 TV, 1280×720 host and portrait phone as applicable. Try six names, long names and negative scores. Respect reduced motion, keep controls usable by keyboard and don't add waits between clues. Use the existing game, view, saved-game and room tests for the rules each task changes.

## M6 — Broaden the clue bank

Spec: Clue bank. Start in `src/bank/format.ts`, `src/bank/checkBank.ts`, its tests and `bank/`. Follow [When changing clues](#when-changing-clues). Games keep their numbers, and a deleted number is never used again, so unfinished games and played marks still mean the same thing.

- [ ] JEO-022 — Decide which formats to repeat
  - Depends on: a family playthrough of game 11 and some of games 12 to 16. Compare participation, unanswered clues and disputed answers with the original trial if available.
  - Done when: record which topics, formats and picture frequency to keep for later games.

## When changing clues

- Have someone who hasn't seen the source check the new clue from its text, looking for wrong facts, second correct answers and facts that go stale. In games 12 to 16 this found a wrong year, a wrong movie detail and four clues with a second correct answer or an unclear date.
- Delete a game only when the user says it has been played, and don't reuse its number or its answers. `git log --diff-filter=D --name-only -- bank` finds deleted games.
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 6 listed for games 6 to 16 were judged harmless.
