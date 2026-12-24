# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-001
- Last done: none
- Waiting on the user: the board style, which blocks JEO-006

## M1 — A complete game with placeholder clues

- [ ] JEO-001 — Play one board across two windows
  - Spec: Setup, Two windows, Regular clues (host not playing), Mistakes and interruptions
  - Set up the project and `pnpm start` on a fixed port. Enter names, open the board window, play regular clues, mark answers and undo. Use placeholder clues in a plain layout.
  - Keep the rules separate from the screens so they can be tested directly. Undo and resume both depend on how game state is stored, so settle that here.
  - Done when: tests cover scoring, stealing, who picks next and undo back to the start. In a browser, refreshing either window during a clue restores it, and a second host window can't change the game.

- [ ] JEO-002 — Let the host play
  - Spec: Regular clues (host playing) · Depends on: JEO-001
  - The demo shows this flow.
  - Done when: tests cover the $600 example in Acceptance, nobody locking in, and everyone being wrong. In a browser, the answer isn't in the host window's page before it is shown, and the option can't be changed while a clue is open.

- [ ] JEO-003 — Add the second board and Daily Doubles
  - Spec: Daily Doubles · Depends on: JEO-002
  - Done when: tests cover the number and placement of Daily Doubles, bet limits with negative, low and high scores, and undoing a bet. Finishing the first board leads to the second, with doubled values.

- [ ] JEO-004 — Finish a game
  - Spec: Final clue, Countdown, Mistakes and interruptions · Depends on: JEO-003
  - Done when: a placeholder game can be played from names to winner in both host modes. Tests cover who takes part, bets, ties and nobody being above $0. The countdown never changes a score, and a score correction can be undone.

- [ ] JEO-005 — Load games from the clue bank
  - Spec: Clue bank, Setup · Depends on: JEO-004
  - Define the file format, including topics, accepted wordings, sources, dates checked and picture credits. Add `pnpm bank` to check every rule a program can check. Show picture clues in both windows. Add the game list, the played marks and the picture credits page.
  - Done when: `pnpm bank` accepts a valid sample and names the file and clue for each kind of broken one. A finished game is marked as played, and the next one is suggested.

- [ ] JEO-006 — Apply the chosen board style
  - Spec: Look · Depends on: JEO-005
  - Blocked: resume when the user picks a style from the [demo](prototypes/board-styles/index.html).
  - Remove the other styles from the demo and update the spec, including the size limits if the style allows longer text.
  - Done when: measured at 1920×1080 and 1280×720, nothing is cut off with six names, five-figure and negative scores, the longest allowed text, and picture clues.

## M2 — Trial game

- [ ] JEO-007 — Write and check game 1
  - Spec: Clue bank · Depends on: JEO-005
  - After writing, check every clue again in a separate pass that starts from the clue rather than the draft's source. Look for wrong facts, second correct answers and facts that go stale.
  - Done when: `pnpm bank` passes, all 61 clues have passed the second check, and any that failed were replaced. Report counts and problems without revealing clues or answers.

- [ ] JEO-008 — Play the trial game
  - Depends on: JEO-006, JEO-007
  - The user plays game 1 with friends on the real TV and says what was too easy, too hard, unclear or annoying.
  - Done when: changes to difficulty, rules and layout are recorded in the spec.

## M3 — Games 2 to 10 (outline)

Goal: nine more games at the difficulty settled in JEO-008. Spec: Clue bank. Detail this after the trial.

- Plan all 108 category themes together first, so topics don't overlap across games.
- Write and check games in small batches, using the JEO-007 process.
- Finish with a check for repeated answers and facts across the whole bank.
