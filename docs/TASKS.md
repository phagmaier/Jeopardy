# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-033 — Bring player faces to the TV.
- The game is online, and the user has played it there. Nothing since JEO-016 has been published yet. JEO-015 stays open only for a check of the password limit on the public address, which doesn't block the family-night backlog below.
- Last done: JEO-017 to JEO-021 and JEO-023 to JEO-032, built while the user was away. They were checked with automated tests and in a browser, but the user hasn't seen them. The Family rules, the awards and the other choices the user didn't make are marked *(delegated)* in the spec.
- Waiting on the user: permission to try wrong passwords on the public address for JEO-015, and a family playthrough of game 11 for JEO-022

## M4 — Online play

Goal: people join from their own devices and buzz in. Spec: Online play. The user has played online and said it worked great, but hasn't confirmed the delegated choices one by one.

- [ ] JEO-015 — Put it online
  - Spec: Public site, Acceptance. Technical notes: [ONLINE.md](ONLINE.md)
  - Done so far: picture credits after the reveal, limits on password tries and stored devices, `pnpm deploy:online`, and [HOSTING.md](HOSTING.md). The user has put the game online and played it there, with and without the host playing and with a phone on mobile data, and it worked.
  - The host password is stored as a Worker secret, never in the repository.
  - Still to do: check on the public address that password tries really are cut off, because Cloudflare counts them approximately and separately in each location.
  - Done when: a run of wrong passwords is refused on the public address, and the right one works again a minute later.

## Family-night backlog

Pick one unchecked task per session. These are proposals, not changes to Classic rules. When taking a task that changes the spec, settle its open choices and update the relevant section of [SPEC.md](SPEC.md) with it. Keep the local game playable offline and the host able to compete without seeing answers early.

For screen changes, check the affected screens with `pnpm dev` or `pnpm dev:online`: 16:9 TV, 1280×720 host and portrait phone as applicable. Try six names, long names and negative scores. Respect reduced motion, keep controls usable by keyboard and don't add waits between clues. Use the existing game, view, saved-game and room tests for the rules each task changes.

## M6 — Broaden the clue bank

Spec: Clue bank. Start in `src/bank/format.ts`, `src/bank/checkBank.ts`, its tests and `bank/`. Follow [When changing clues](#when-changing-clues). Keep games 1–10 intact so unfinished games and played marks still mean the same thing.

- [ ] JEO-022 — Decide which formats to repeat
  - Depends on: a family playthrough of game 11, the pilot, which is ready to play. Compare participation, unanswered clues and disputed answers with the original trial if available.
  - Done when: record which topics, formats and picture frequency to keep. Plan each additional game separately rather than rewriting the whole bank.

## M10 — Give teams a recognizable identity

Spec: Setup, Look, Online play → Starting and joining. Start in `src/PlayerFace.tsx`, the setup screens and `src/board/GameOnBoard.tsx`.

- [ ] JEO-033 — Bring player faces to the TV
  - Reuse the existing faces and colors on the scoreboard. Distinguish the leader's crown from the next picker's marker, including tied leaders. Keep positions fixed.
  - Done when: the room can tell who's leading and who's picking even when they're different, without relying on color or shrinking long names and scores out of legibility.
- [ ] JEO-034 — Let teams choose their look
  - Depends on: JEO-033. Offer avatar and color choices for each name, shared by teammates. Add happy, nervous and disappointed expressions for the appropriate game moments.
  - Done when: choices survive renaming, refresh and reconnect on all screens. Old saves still have recognizable faces.

## M11 — Optional extras (outline)

- [ ] JEO-035 — Keep a local family leaderboard
  - Spec: Saved game, Final clue. Decide how to distinguish recurring teams from unrelated players with the same name and whether to separate modes. Start with a local results history, then wins, games, best score, accuracy, strongest category, winning streak and a defending-champion greeting.
  - Before implementation, split recording from display and cover replay, undoing a result and finishing again without double-counting. Keep history separate from unfinished games and played marks.
- [ ] JEO-036 — Try optional original sound effects
  - Spec: Scope currently excludes sound effects. Only proceed if the owner opts in and original or licensed effects are available.
  - Try a buzzer, right/wrong cues and a victory cue. One screen plays them, with mute and volume controls. Keep all cues visible, work offline and leave the game silent when muted.

## When changing clues

- Have someone who hasn't seen the source check the new clue from its text, looking for wrong facts, second correct answers and facts that go stale.
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 18 listed for the 11 games were judged harmless.
