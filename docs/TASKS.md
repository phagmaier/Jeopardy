# Trivia night tasks

Spec: [SPEC.md](SPEC.md)

## Status

- Next: JEO-009
- Last done: JEO-005, JEO-006 and JEO-007 — The game runs on the clue bank with game 1, in the purple style the user chose. Played all 61 clues in both host modes in paired 1280×720 Chromium windows, checking answer privacy, refresh, undo to the start, the played mark, the replay warning and the picture credits. Measured at 1920×1080 and 1280×720 with six 20-character names, five-figure and negative scores, the longest text and picture clues: nothing is cut off.
- Waiting on the user: nothing until JEO-008

## M2 — The full bank

- [ ] JEO-009 — Write and check games 2 to 10
  - Spec: Clue bank · Depends on: JEO-005
  - Write each topic across all nine games from sources. Then have someone who hasn't seen those sources check every clue again from its text, looking for wrong facts, second correct answers and facts that go stale. Check replacements the same way.
  - Done when: `pnpm bank` passes for ten games, every clue has passed the second check, the pairs listed under "Check these by eye" have been judged, and no fact repeats across the bank. Report counts and problems without revealing clues or answers.

## M3 — Trial game

- [ ] JEO-008 — Play the trial game
  - Depends on: JEO-006, JEO-007
  - The user plays game 1 with friends on the real TV and says what was too easy, too hard, unclear or annoying.
  - Done when: changes to difficulty, rules and layout are recorded in the spec, and any changes the other games need are planned.
