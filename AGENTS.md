# Trivia night

A quiz game in the style of Jeopardy! for the owner's game nights: a board on the TV, and a host window on the laptop.

The status and next task are at the top of [docs/TASKS.md](docs/TASKS.md). Intended behavior is in [docs/SPEC.md](docs/SPEC.md): read the sections your task names or your change affects, not the whole file. Before changing anything in `online/`, read [docs/ONLINE.md](docs/ONLINE.md). Terms are in [docs/GLOSSARY.md](docs/GLOSSARY.md); note that "clue" and "answer" are the reverse of the TV show's wording.

- Don't quote clues or answers from the bank in chat, commit messages or screenshots shown to the owner, because they may be playing. Refer to a clue by game, category position and value. The sample clues in `docs/prototypes/` are already seen, so don't reuse them in the bank.
- Don't add a clue from memory alone. Check it against a source and record the link, because a wrong answer starts an argument in the middle of a game.
- When the host is playing, keep the answer out of the host window's page entirely until it is shown. Hiding it with styling isn't enough.
- Don't change the port or the names used for saved data, because either one loses the owner's unfinished game and played marks.
- Use `pnpm dev` while changing the game. It runs on its own port, so its saved games are separate from the owner's.

Commands: `pnpm start` (builds and opens the game on port 4747), `pnpm dev` (port 4748), `pnpm dev:online` (online rooms on port 4749, needs `HOST_PASSWORD="..."` in `online/.dev.vars`), `pnpm deploy:online` (publishes the online game, so run it only when the owner asks; see [docs/HOSTING.md](docs/HOSTING.md)), `pnpm test`, `pnpm check` (types), `pnpm bank` (checks the clue files in `bank/`), `pnpm verify` (all three).

Run `pnpm verify` before committing a change to the game. While working on the rules or the local windows, `pnpm exec vitest run --project rules` takes about 2 seconds, because it skips the tests that build and run the online server.
