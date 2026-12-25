# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-022 — Decide which formats to repeat, once the family has played some of games 11 to 26. Nothing else can start without the user.
- Published on 2026-12-24, at the user's request, from commit 7402eb0: a 3-second wait before the buzzers open in every game, with or without the host playing. Cloudflare version 7b9d36cb-5dea-4bbe-9bef-8cacccef5921.
- Added on 2026-12-24, at the user's request: games 17 to 26. They are not on the public address yet, because the user asked not to publish them.
- Last done from the backlog: JEO-015. On the public address, 10 of 30 quick wrong passwords were checked and the other 20 refused, and tries were allowed again a minute later. Only wrong passwords were tried, because the user's password is private.
- JEO-017 to JEO-036 were built while the user was away. The Family rules, the awards, the leaderboard's measures and the other choices the user didn't make are marked *(delegated)* in the spec. Nobody has listened to the sound effects yet. The looks, leaderboard and sounds had only the coordinating session's own review.
- Waiting on the user: a family playthrough of some of games 11 to 26 for JEO-022, and the word to publish games 17 to 26

## Family-night backlog

Pick one unchecked task per session. These are proposals, not changes to Classic rules. When taking a task that changes the spec, settle its open choices and update the relevant section of [SPEC.md](SPEC.md) with it. Keep the local game playable offline and the host able to compete without seeing answers early.

For screen changes, check the affected screens with `pnpm dev` or `pnpm dev:online`: 16:9 TV, 1280×720 host and portrait phone as applicable. Try six names, long names and negative scores. Respect reduced motion, keep controls usable by keyboard and don't add waits between clues. Use the existing game, view, saved-game and room tests for the rules each task changes.

## M6 — Broaden the clue bank

Spec: Clue bank. Start in `src/bank/format.ts`, `src/bank/checkBank.ts`, its tests and `bank/`. Follow [When changing clues](#when-changing-clues). Games keep their numbers, and a deleted number is never used again, so unfinished games and played marks still mean the same thing.

- [ ] JEO-022 — Decide which formats to repeat
  - Depends on: a family playthrough of game 11 and some of games 12 to 26. Compare participation, unanswered clues and disputed answers with the original trial if available.
  - Done when: record which topics, formats and picture frequency to keep for later games.

## When changing clues

- Have someone who hasn't seen the source check the new clue from its text, looking for wrong facts, second correct answers and facts that go stale. In games 12 to 16 this found a wrong year, a wrong movie detail and four clues with a second correct answer or an unclear date. In games 17 to 26 it found about 30 clues to fix, mostly second correct answers, facts tied to no date, and words like "always" and "never" that weren't true.
- Delete a game only when the user says it has been played, and don't reuse its number or its answers. `git log --diff-filter=D --name-only -- bank` finds deleted games.
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 25 listed for games 6 to 26 were judged harmless.
