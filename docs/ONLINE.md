# How online play works

Read this before changing anything in `online/`. Intended behavior is in the [spec](SPEC.md#online-play), and publishing is in [HOSTING.md](HOSTING.md).

## How a room works

- `src/game/view.ts` decides what a screen may see, for both the local windows and the server. Online pages must not import `src/bank/bank.ts`.
- A page pings every 5 seconds and gives up on a connection that hasn't answered 5 seconds later. The room answers pings without waking, so it learns who is silent only from the alarm in `Room.ts`, set for the moment the quietest device would have been silent for 12 seconds. A page must keep pinging even while messages arrive, because the room counts only what the page sends. A Durable Object has one alarm, and that one also deletes unused rooms.
- A room's `revision` goes up with every change to the game, and `hostRevision` is the revision of the host's last change. Host actions carry the revision the page had seen, and `applyGameAction` in `online/room/room.ts` ignores one sent before `hostRevision`. Only picks, buzzes and Daily Double bets from devices raise `revision` alone. Moving on to the next speaker is a host change like any other: it needs no protection from a buzz it hasn't seen, because it moves the line along by one and a buzz only joins the end. Final bets and answers are kept in `finalEntries`, outside the game's steps, and raise neither, so undo never touches them. Don't go back to counting steps: after an undo the count can match an old one.
- The answer reaches the screens through a `setTimeout` in `announceAnswerInTime` in `Room.ts`. A pending timer [keeps the room awake](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/), and every announcement sets it again, so a room that restarts mid-countdown recovers when the first device returns. Tests set `ANSWER_COUNTDOWN_SECONDS` to 0 to play whole games quickly.
- `online/pages/AnswerForm.tsx` keeps each change until the server sends its edit number back, and sends it again when the connection returns. Matching on the text instead would bring back a letter that was typed and quickly deleted. Letters typed in the last 10 seconds or so of the countdown are still lost if the phone loses signal then, because it can't notice and reconnect in time.
- A deploy that changes the rules can make a running room unreadable, because `stateOf` throws on its saved steps. `resumeRoom` in `online/room/room.ts` then sends everyone to the lobby. The old game stays stored until the room next changes, so putting the earlier version back straight away recovers it.

## Cloudflare

The limits and tool behavior were checked on 2026-12-23. Check them again before relying on them.

- [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) are on the free plan with SQLite storage only: 100,000 requests a day, with 20 incoming WebSocket messages counted as one. Passing a limit causes errors, not charges.
- With [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), an idle room costs nothing, but its memory is cleared. Store the game after every change. `setTimeout` and `setInterval` keep a room awake, so use an alarm for deleting it and a saved end time for countdowns.
- Password tries are counted by a Durable Object for each network, `online/worker/PasswordTries.ts`. Don't go back to the [rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/#accuracy): it counts approximately, and on 2026-12-24 it let 33 wrong passwords through on the public address in about a minute, although it was set to 10 and worked locally.
- The bank and its pictures are bundled into the Worker by `online/worker/bank.ts`, about 20 MB of the [64 MiB allowed on the free plan](https://developers.cloudflare.com/workers/platform/limits/). Import pictures there with `?inline`: the Vite plugin [moves `?url` imports into the public files](https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/).
- `@cloudflare/vite-plugin` 2 reads `cloudflare.config.ts` and rejects Wrangler files, though some Cloudflare pages still describe those. The matching command is `cf`, not `wrangler`.
- `cf` can't build from `online/`, which has no `package.json`, so `pnpm deploy:online` builds first and then runs `cf deploy --prebuilt` there. A first deploy fails without the declared secret, so it needs `--secrets-file`.
- Locally, a socket accepted for hibernation never delivers a close sent before the upgrade response returns. `Room.ts` refuses with a standard `accept()` instead. Closing a hibernating socket later works.
- `online/cloudflare.config.ts` can't import from `src/game/game.ts`: the build and tests still pass, but `pnpm dev:online` fails to start. So the 3-second answer countdown is written in both files, and `online/worker/settings.test.ts` keeps them equal.

## Tests

- The tests in `online/worker/server/` run the built Worker with `@cloudflare/test-server`, built once by `buildOnline.ts`. `evictDurableObject` puts a room to sleep or drops its connections. `startServer` in `testServer.ts` can shorten the silence limit and the room's lifetime, which are settings in `cloudflare.config.ts` for that reason.
