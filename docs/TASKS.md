# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-010, or JEO-008 once the user has played game 1. Neither depends on the other
- Last done: JEO-009 — Games 2 to 10. Each topic was written from sources by one writer, then every clue was checked again by someone who hadn't seen those sources. 28 of the 549 clues needed changes, and none had a wrong answer. The bank was also read as a whole for repeats, which led to one new category, three category swaps, one new title and two changed hints. All 23 clues whose text changed passed another independent check. One of those was then reworded for clarity. Both boards of all ten games were played in Chromium.
- Waiting on the user: the trial game, and a free Cloudflare account before JEO-015

## M3 — Trial game

- [ ] JEO-008 — Play the trial game
  - The user plays game 1 with friends on the real TV and says what was too easy, too hard, unclear or annoying.
  - Done when: changes to difficulty, rules and layout are recorded in the spec, and any changes the other games need are planned.

## M4 — Online play

Goal: people join from their own devices and buzz in. Spec: Online play. The user asked for this but hasn't reviewed the delegated choices, so show them the join and buzzer screens as soon as they work.

- [ ] JEO-010 — Join a room
  - Spec: Starting and joining, Dropped connections
  - Add a Worker with one Durable Object for each room. A host creates a room with the host password, and devices join by code or link and see each other's names. Include only the tooling this needs.
  - Done when: locally, two player pages and a host page in separate browser profiles show the same names, a refreshed page rejoins under its name, a wrong password or code is refused, and `pnpm start` still plays a local game with the network off.

- [ ] JEO-011 — Run a game in the room
  - Spec: Screens, Privacy · Depends on: JEO-010
  - Start with the automated check that records everything sent to each kind of screen and fails on anything early. Then have the server run the rules and send each screen only its own view. Marking is by the host, without buzzers yet.
  - Done when: that check passes for a full game in both host modes, a build check finds no clue or answer in the public files, and actions from the wrong role or against the rules are refused.

- [ ] JEO-012 — Buzz in
  - Spec: Buzzing in · Depends on: JEO-011
  - Done when: tests cover near-simultaneous buzzes, buzzing while closed, reopening after a wrong answer, two devices sharing a name, lock-in order with the host playing, and undoing a buzz. The buzzer works by touch and keyboard and fits a 360 by 640 phone together with the clue.

- [ ] JEO-013 — Bet and answer from devices
  - Spec: Bets and the final clue · Depends on: JEO-011
  - Done when: a Daily Double and a final clue can be played with some names on devices and one on paper, and the JEO-011 check shows that no bet or final answer reaches another screen before its name is marked.

- [ ] JEO-014 — Survive dropped connections
  - Spec: Dropped connections · Depends on: JEO-012, JEO-013
  - Done when: tests cover each device dropping and returning in every phase, host takeover with the password, a restarted server object resuming the same game, and an unused room being deleted.

- [ ] JEO-015 — Put it online
  - Spec: Public site, Acceptance · Depends on: JEO-014
  - Blocked: resume when the user has a free Cloudflare account, has signed in with `wrangler login`, and has chosen a host password. The password is stored as a Worker secret, never in the repository.
  - Show picture credits after the reveal. Document how to deploy and how to host an online game.
  - Done when: every acceptance point for online play is met on the public address, using real phones.

### Pickup notes

Checked on 2026-12-23. Check again before relying on them.

- [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) are on the free plan with SQLite storage only: 100,000 requests a day, with 20 incoming WebSocket messages counted as one. Passing a limit causes errors, not charges.
- With [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), an idle room costs nothing, but its memory is cleared. Store the game after every change. `setTimeout` and `setInterval` keep a room awake, so use an alarm for deleting it and a saved end time for countdowns.
- By default a Worker [serves matching files before running any code](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/). Keep the bank and its pictures out of the public files, or put them behind `run_worker_first`.
- `workerd` 1.20261217.1 from npm runs on the owner's NixOS machine. `@cloudflare/vite-plugin` 2.2.3 supports Vite 8. `@cloudflare/vitest-pool-workers` 0.23.0 needs Vitest 4 and this project has 5, so test the room another way or check for a newer version.
- `src/bank/bank.ts` loads the whole bank into the page, and both windows import it directly. The online pages need the clue passed in from the server's view instead.
- The board window currently receives the whole saved game, including Daily Double positions. That's fine on one laptop and must not carry over to online play.
- `Countdown` compares the end time with the device's own clock. Devices disagree, so send the server's time as well.
- The half-second guard against double clicks in `src/windows/hostSession.ts` is for the host's actions. Don't apply it to buzzes.

## When changing clues

- Have someone who hasn't seen the source check the new clue from its text, looking for wrong facts, second correct answers and facts that go stale.
- Judge the pairs `pnpm bank` lists under "Check these by eye". All 17 listed for the ten games were judged harmless.
