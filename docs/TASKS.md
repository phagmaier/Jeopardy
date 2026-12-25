# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-008 and JEO-015. Both wait on the user, and neither depends on the other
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

## When changing clues

- Have someone who hasn't seen the source check the new clue from its text, looking for wrong facts, second correct answers and facts that go stale.
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 17 listed for the ten games were judged harmless.
