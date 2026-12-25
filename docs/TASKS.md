# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-016 — Show who gained or lost points on the TV. JEO-019 can start independently for a content-first session.
- JEO-008 (family trial) and JEO-015 (public hosting) still wait on the user. Neither blocks the family-night backlog below.
- Last done: JEO-014 — Survive dropped connections, and the code for JEO-015. Tests cover every device dropping and returning in 14 phases of one game, a restarted server, takeover with the password, silent phones, deletion of used and abandoned rooms, password limits, the device limit and unreadable games. Seven planted faults each failed a test. In real browsers, a frozen connection was noticed in 9.6 seconds and recovered in 0.3, a takeover kept the scores, and the longest picture credit fit the board, host and phone screens from 360 by 640 to 1920 by 1080. The lobby notice after a lost game was tested but not looked at. An independent review found four defects, all fixed: the main one marked devices that only watched as disconnected while others typed
- Waiting on the user: the trial game, a look at the join, buzzer, betting, host, take over and board screens (`pnpm dev:online`), and a free Cloudflare account and host password for JEO-015

## M3 — Trial game

- [ ] JEO-008 — Play the trial game
  - The user plays game 1 with friends on the real TV and says what was too easy, too hard, unclear or annoying.
  - Done when: changes to difficulty, rules and layout are recorded in the spec, and any changes the other games need are planned.

## M4 — Online play

Goal: people join from their own devices and buzz in. Spec: Online play. The user asked for this but hasn't reviewed the delegated choices, so show them the join and buzzer screens as soon as they work.

- [ ] JEO-015 — Put it online
  - Spec: Public site, Acceptance
  - Done so far: picture credits after the reveal, limits on password tries and stored devices, `pnpm deploy:online` (dry run only), and [HOSTING.md](HOSTING.md).
  - Blocked: resume when the user has a free Cloudflare account, has signed in with `cf auth login`, and has chosen a host password. The password is stored as a Worker secret, never in the repository.
  - Then follow HOSTING.md, correct it where it's wrong, and check on the public address that password tries really are cut off, because Cloudflare counts them approximately and separately in each location.
  - Done when: every acceptance point for online play is met on the public address, using real phones.

### Pickup notes

Checked on 2026-12-23. Check again before relying on them.

- [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) are on the free plan with SQLite storage only: 100,000 requests a day, with 20 incoming WebSocket messages counted as one. Passing a limit causes errors, not charges.
- With [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), an idle room costs nothing, but its memory is cleared. Store the game after every change. `setTimeout` and `setInterval` keep a room awake, so use an alarm for deleting it and a saved end time for countdowns.
- The bank and its pictures are bundled into the Worker by `online/worker/bank.ts`, about 14 MB of the [64 MiB allowed on the free plan](https://developers.cloudflare.com/workers/platform/limits/). Import pictures there with `?inline`: the Vite plugin [moves `?url` imports into the public files](https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/).
- `src/game/view.ts` decides what a screen may see, for both the local windows and the server. Online pages must not import `src/bank/bank.ts`.
- `@cloudflare/vite-plugin` 2 reads `cloudflare.config.ts` and rejects Wrangler files, though some Cloudflare pages still describe those. The matching command is `cf`, not `wrangler`.
- `cf` can't build from `online/`, which has no `package.json`, so `pnpm deploy:online` builds first and then runs `cf deploy --prebuilt` there. A first deploy fails without the declared secret, so it needs `--secrets-file`.
- The tests in `online/worker/server/` run the built Worker with `@cloudflare/test-server`, built once by `buildOnline.ts`. `evictDurableObject` puts a room to sleep or drops its connections. `startServer` in `testServer.ts` can shorten the silence limit and the room's lifetime, which are settings in `cloudflare.config.ts` for that reason.
- Locally, a socket accepted for hibernation never delivers a close sent before the upgrade response returns. `Room.ts` refuses with a standard `accept()` instead. Closing a hibernating socket later works.
- A page pings every 5 seconds and gives up on a connection that hasn't answered 5 seconds later. The room answers pings without waking, so it learns who is silent only from the alarm in `Room.ts`, set for the moment the quietest device would have been silent for 12 seconds. A page must keep pinging even while messages arrive, because the room counts only what the page sends. A Durable Object has one alarm, and that one also deletes unused rooms.
- A room's `revision` goes up with every change to the game, and `hostRevision` is the revision of the host's last change. Host actions carry the revision the page had seen, and `applyGameAction` in `online/room/room.ts` ignores one sent before `hostRevision`. Only picks, buzzes and Daily Double bets from devices raise `revision` alone. Final bets and answers are kept in `finalEntries`, outside the game's steps, and raise neither, so undo never touches them. Don't go back to counting steps: after an undo the count can match an old one.
- The answer reaches the screens through a `setTimeout` in `announceAnswerInTime` in `Room.ts`. A pending timer [keeps the room awake](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/), and every announcement sets it again, so a room that restarts mid-countdown recovers when the first device returns. Tests set `ANSWER_COUNTDOWN_SECONDS` to 0 to play whole games quickly.
- `online/pages/AnswerForm.tsx` keeps each change until the server sends its edit number back, and sends it again when the connection returns. Matching on the text instead would bring back a letter that was typed and quickly deleted. Letters typed in the last 10 seconds or so of the countdown are still lost if the phone loses signal then, because it can't notice and reconnect in time.
- A deploy that changes the rules can make a running room unreadable, because `stateOf` throws on its saved steps. `resumeRoom` in `online/room/room.ts` then sends everyone to the lobby. The old game stays stored until the room next changes, so putting the earlier version back straight away recovers it.

## Family-night backlog

Pick one unchecked task per session. These are proposals, not changes to Classic rules. When taking a task that changes the spec, settle its open choices and update the relevant section of [SPEC.md](SPEC.md) with it. Keep the local game playable offline and the host able to compete without seeing answers early.

For screen changes, check the affected screens with `pnpm dev` or `pnpm dev:online`: 16:9 TV, 1280×720 host and portrait phone as applicable. Try six names, long names and negative scores. Respect reduced motion, keep controls usable by keyboard and don't add waits between clues. Use the existing game, view, saved-game and room tests for the rules each task changes.

## M5 — Make the TV easier to follow

Spec: Look, Regular clues, Daily Doubles, Countdown to the answer. Start in `src/board/GameOnBoard.tsx` and `src/board/board.css`.

- [ ] JEO-016 — Show who gained or lost points
  - Show a signed amount and a brief right/wrong highlight on the affected score, then settle on the new total. Keep names in place.
  - Done when: the room can follow a miss followed by a steal, a Daily Double and a final wager. A refresh, undo or score correction doesn't replay a celebration. A zero bet still shows the verdict.
- [ ] JEO-017 — Open a clue from its tile
  - Expand the chosen tile into the clue or Daily Double bet screen. Give the reveal a short transition without moving the timer or sending the answer early.
  - Done when: a host or phone pick leads to the same TV transition, including picture clues. A refresh jumps to the current state; reduced motion skips the movement.
- [ ] JEO-018 — Give big moments a distinct look
  - Bring the lobby star and gold accents into Daily Doubles, introduce board two with “Values doubled”, and give the final its own entrance. Try subtle background detail only outside the reading area.
  - Done when: each event is recognizable from the couch without obscuring the bet, clue or scores. No extra host click or lost answering time.

## M6 — Broaden the clue bank

Spec: Clue bank. Start in `src/bank/format.ts`, `src/bank/checkBank.ts`, its tests and `bank/`. Follow [When changing clues](#when-changing-clues). Keep games 1–10 intact so unfinished games and played marks still mean the same thing.

- [ ] JEO-019 — Plan one mixed-interest pilot game
  - Choose a rotating pool instead of requiring the same 12 topics every game. Consider TV, pop culture, celebrities, cartoons, reality shows, music from different generations, food, brands, everyday knowledge, sayings, animals, travel, science and the Olympics alongside existing favorites.
  - Done when: a spoiler-free plan for two balanced boards and a final identifies the topic and format of each category, with fewer than the current seven sports/history categories combined. Set the new validation rules and picture budget before writing clues.
- [ ] JEO-020 — Write and check the first pilot board
  - Depends on: JEO-019. Try a wordplay or connection category such as Before & After, Finish the Phrase or Three Clues, One Answer. Keep unfinished material out of both game selectors.
  - Done when: six categories have five sourced, independently reviewed clues each, ascending in difficulty. The checker accepts the pilot mix without weakening checks for existing games or accepting an incomplete game for play.
- [ ] JEO-021 — Finish and release the pilot game
  - Depends on: JEO-020. Add the second board and final. Try Higher or Lower, What Year Was It?, logo recognition or Then & Now where the answer and image rights are clear. Aim for 8–10 pictures across the game, at most one per category.
  - Done when: `pnpm bank` passes, the online bundle fits the hosting limit, and the new number is playable locally and online. Verify picture credits, spoiler protection and resuming an older game.
- [ ] JEO-022 — Decide which formats to repeat
  - Depends on: JEO-021 and a family playthrough of the pilot. Compare participation, unanswered clues and disputed answers with the original trial if available.
  - Done when: record which topics, formats and picture frequency to keep. Plan each additional game separately rather than rewriting the whole bank.

## M7 — Celebrate the finish

Spec: Final clue, Look. Start in `src/Result.tsx`, `src/host/FinalControls.tsx` and `src/game/view.ts`.

- [ ] JEO-023 — Reveal the winners and podium
  - Give the last score change a moment to register, then celebrate the winner with the mascot and a podium. Keep every team's total visible.
  - Done when: two to six players, ties for first or a lower place, and a skipped final all show the right standings. Undo returns to scoring; refresh doesn't repeat the suspense.
- [ ] JEO-024 — Give out game-night awards
  - Show most correct, longest streak, biggest comeback, biggest successful wager and most correct in one category. Define ties and what counts as a streak or comeback before scoring them.
  - Done when: a known game produces the expected awards after undo and resume. Don't count score corrections as answers or award a feat nobody achieved.
- [ ] JEO-025 — Add a fastest-buzz award for online games
  - Depends on: JEO-024. Buzz steps currently lack timestamps. Measure from buzzer opening to server receipt for a correct buzz, not from clue selection or a phone clock.
  - Done when: early, wrong and undone buzzes don't win. Omit the award for local games and games without reliable timing data.

## M8 — Offer Family rules and shorter games

Spec: Setup, Regular clues, Final clue, Countdown, Saved game, Online play. Start in `src/game/`, `src/windows/savedGame.test.ts`, `src/host/SetupForm.tsx`, `online/pages/HostLobby.tsx` and `online/room/`.

- [ ] JEO-026 — Agree on the house rules and save compatibility
  - Before changing replay, write acceptance cases for review using an existing Classic save and examples of both game lengths. Decide the minimum final allowance for low scores, whether wrong wagers still cost points, and how a short game affects played marks and unused clues.
  - Done when: the owner has approved the examples, including a negative score, nobody above zero, a tie, undo across rounds and reconnecting to a running room.
- [ ] JEO-027 — Add a Family preset alongside Classic
  - Depends on: JEO-026. Offer no deduction for ordinary misses and 15 seconds per regular clue. Keep the three-second answer reveal. Explain the differences before starting.
  - Done when: local and online players can still steal after a miss. All screens use the chosen timer and scoring after refresh or reconnect. Existing saves and default Classic games retain their original rules.
- [ ] JEO-028 — Let everyone play the Family final
  - Depends on: JEO-027. Apply the agreed wager allowance on paper and devices. Show each player's actual limits.
  - Done when: zero and negative scores can participate, out-of-range wagers are rejected, and score corrections, ties and undo work. Classic still requires a positive score.
- [ ] JEO-029 — Offer a one-board game
  - Depends on: JEO-026. Let the host choose one board plus the final or the full game independently of scoring mode.
  - Done when: closing the last tile leads to the correct phase for both lengths. Undo, resume, online rejoin and played marks follow the chosen length.

## M9 — Make buzzer rules clear

Spec: Countdown, Online play → Buzzing in. Start in `src/BuzzerStatus.tsx`, `online/pages/Buzzer.tsx`, `src/host/LockInControls.tsx` and `online/room/room.ts`.

- [ ] JEO-030 — Make the first buzz and overtime obvious
  - Emphasize the answering name on the TV. Regular buzzers currently still work after “Time’s up”. Keep the host in charge and label that state as overtime rather than implying play has stopped.
  - Done when: the TV, host and phones agree on who buzzed, who can steal and when no one is eligible. The final still stops accepting typing at zero.
- [ ] JEO-031 — Offer a reading period before buzzing
  - Let a non-playing host opt into the existing three-second wait. Keep the fairness delay when the host plays.
  - Done when: all screens show when to buzz, early presses have no effect or penalty, and the full answer time starts when buzzing opens. Daily Doubles stay picker-only.
- [ ] JEO-032 — Give each locked-in player a turn to speak
  - With a playing host, every locked-in phone currently tells its owner to speak. Show the queue on TV, tell only the current speaker to answer, and give the host a way to advance without revealing the answer.
  - Done when: three rapid buzzes produce one speaker and two waiting positions. Manual lock-ins, undo and rejoin preserve the order. Scoring still stops at the first correct answer.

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
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 17 listed for the ten games were judged harmless.
