# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-012, or JEO-008 once the user has played game 1. Neither depends on the other
- Last done: JEO-011 — Run a game in the room. The server runs the rules and sends each screen its own view. `online/worker/worker.test.ts` plays a full game in both host modes and fails on anything sent early, and checks the public files for clues, answers and pictures. Planting each kind of leak made it fail. An independent review found four minor defects, all fixed. A whole online game was also played in separate browsers for the host, a 360 by 640 phone and the board, and the local game was checked again from a production build.
- Waiting on the user: the trial game, a look at the join, host, player and board screens (`pnpm dev:online`), and a free Cloudflare account before JEO-015

## M3 — Trial game

- [ ] JEO-008 — Play the trial game
  - The user plays game 1 with friends on the real TV and says what was too easy, too hard, unclear or annoying.
  - Done when: changes to difficulty, rules and layout are recorded in the spec, and any changes the other games need are planned.

## M4 — Online play

Goal: people join from their own devices and buzz in. Spec: Online play. The user asked for this but hasn't reviewed the delegated choices, so show them the join and buzzer screens as soon as they work.

- [ ] JEO-012 — Buzz in
  - Spec: Buzzing in
  - Done when: tests cover near-simultaneous buzzes, buzzing while closed, reopening after a wrong answer, two devices sharing a name, lock-in order with the host playing, and undoing a buzz. The buzzer works by touch and keyboard and fits a 360 by 640 phone together with the clue.

- [ ] JEO-013 — Bet and answer from devices
  - Spec: Bets and the final clue
  - Extend `online/worker/disclosures.ts` with bets and final answers. While the final is marked, every screen is now sent the current name's bet and who is still to be marked.
  - Done when: a Daily Double and a final clue can be played with some names on devices and one on paper, and the disclosure check shows that no bet or final answer reaches another screen before its name is marked.

- [ ] JEO-014 — Survive dropped connections
  - Spec: Dropped connections · Depends on: JEO-012, JEO-013
  - Done when: tests cover each device dropping and returning in every phase, host takeover with the password, a restarted server object resuming the same game, and an unused room being deleted.

- [ ] JEO-015 — Put it online
  - Spec: Public site, Acceptance · Depends on: JEO-014
  - Blocked: resume when the user has a free Cloudflare account, has signed in with `cf auth login`, and has chosen a host password. The password is stored as a Worker secret, never in the repository.
  - Show picture credits after the reveal. Limit password guesses, for example with `bindings.rateLimit`, because nothing slows them down now. Also limit how many devices one room stores, since anyone with a code can keep adding them. Document how to deploy and how to host an online game.
  - Done when: every acceptance point for online play is met on the public address, using real phones.

### Pickup notes

Checked on 2026-12-23. Check again before relying on them.

- [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) are on the free plan with SQLite storage only: 100,000 requests a day, with 20 incoming WebSocket messages counted as one. Passing a limit causes errors, not charges.
- With [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), an idle room costs nothing, but its memory is cleared. Store the game after every change. `setTimeout` and `setInterval` keep a room awake, so use an alarm for deleting it and a saved end time for countdowns.
- The bank and its pictures are bundled into the Worker by `online/worker/bank.ts`, about 14 MB of the [64 MiB allowed on the free plan](https://developers.cloudflare.com/workers/platform/limits/). Import pictures there with `?inline`: the Vite plugin [moves `?url` imports into the public files](https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/).
- `src/game/view.ts` decides what a screen may see, for both the local windows and the server. Online pages must not import `src/bank/bank.ts`.
- `@cloudflare/vite-plugin` 2 reads `cloudflare.config.ts` and rejects Wrangler files, though some Cloudflare pages still describe those. The matching command is `cf`, not `wrangler`.
- `cf` can't build from `online/`, which has no `package.json`. Run `vite build online`, then `cf deploy --prebuilt` inside `online/`. That worked as a dry run.
- `online/worker/worker.test.ts` runs the built Worker with `@cloudflare/test-server`. Its `evictDurableObject` puts a room to sleep or drops its connections, which suits JEO-014.
- Locally, a socket accepted for hibernation never delivers a close sent before the upgrade response returns. `Room.ts` refuses with a standard `accept()` instead. Closing a hibernating socket later works.
- A room learns that a device has gone only when its connection closes, so a phone that loses signal can look connected for a while. JEO-014 needs a heartbeat for that.
- The half-second guard against double clicks in `src/windows/doubleClickGuard.ts` is for the host's actions. Don't apply it to buzzes.
- Host actions carry the number of steps the page had seen, and the server ignores them if a step has been added since. Once players can buzz, a buzz that lands as the host clicks makes that click do nothing, so JEO-012 has to decide which host actions should still count.
- A deploy that changes the rules can make a running room unreadable, because `stateOf` throws on its saved steps. JEO-014 should decide what the room shows then.

## When changing clues

- Have someone who hasn't seen the source check the new clue from its text, looking for wrong facts, second correct answers and facts that go stale.
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 17 listed for the ten games were judged harmless.
