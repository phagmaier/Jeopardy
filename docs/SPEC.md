# Trivia night (working title)

Terms are defined in [GLOSSARY.md](GLOSSARY.md). Choices marked *(delegated)* were made by the agent. The user can change them without reopening anything else. The game rules were offered to the user as defaults, and the only change they asked for was letting the host play.

## Goal

A quiz game in the format of the TV show Jeopardy! for the user's own game nights. A group in one room watches a board on the TV while a host runs the game from a laptop. The host can also compete.

## Scope

Required in the first version:

- A full game: two boards of 6 categories by 5 clues, Daily Doubles, and a final clue with bets.
- A players' board on the TV and a separate host window on the laptop.
- 2 to 6 names, each a person or a team.
- An option for the host to play too.
- A bank of 10 games (610 clues) written before play, with sources checked and some pictures.

Out of scope: phones or hardware as buzzers, online play, solo play or computer opponents, a clue editor, clues generated during play, audio or video clues, sound effects, accounts, and hosting on the web.

## Behavior

### Setup

- The host enters 2 to 6 different names, each up to 20 characters *(delegated)*, and picks who starts.
- The next unplayed game is suggested. Games appear only as numbers, so the list gives nothing away. A finished game is marked as played and can be replayed after a warning.
- "Host is playing too" is off at first. It can be changed between clues, but not while a clue is open.

### Two windows

- The host window opens the board window, which the host drags to the TV and makes full screen. The TV must extend the laptop's display, because a mirrored TV would show the host window.
- The host window shows whether the board window is connected. If the board window is closed or refreshed, reopening it shows the current state.
- The board window never shows an answer before it is revealed, and takes no input except the full screen key.
- If a second host window is opened, it says the game is already being run elsewhere and doesn't change it *(delegated)*. Once the first one is closed, "Try again" continues the game in the second.

### Regular clues

Clues are worth $200 to $1,000 on the first board and $400 to $2,000 on the second. The player who last answered correctly picks next, and the board shows who that is. If nobody answers correctly, the same player picks again. The host opens the clue.

Whoever is first is decided by the people in the room. A right answer adds the clue's value, and a wrong one subtracts it. Scores can go below zero. Each name gets one answer per clue. The game doesn't enforce "What is…" phrasing.

**When the host isn't playing,** the host window shows the answer as soon as the clue opens:

1. The host marks an answer right or wrong.
2. After a wrong answer, any name that hasn't answered can try.
3. The answer appears on the board after a right answer, after every name has missed, or when the host says nobody got it.

**When the host is playing,** nobody can know whether an answer is right before it is shown, so answers are collected first:

1. The host window hides the answer. Players answer aloud, and the host locks each name in, in the order they answered.
2. The host shows the answer, which appears in both windows together. No more names can be locked in.
3. The host marks the locked-in names in order. Each wrong one loses the value, and the first right one gains it. Later names are not scored.
4. If nobody locked in, no scores change.

### Daily Doubles

- One on the first board and two on the second, in different categories. They are placed at random when the game starts, never in the cheapest row *(delegated)*. Neither window reveals where they are before they are opened, and neither shows the clue until the bet is placed. A game saved before Daily Doubles existed gets them on the second board only.
- Only the player who picked it answers. Before seeing the clue, they bet from $5 up to their score or the board's top value, whichever is higher.
- When the host is playing, the answer stays hidden until the player has answered and the host shows it.

### Final clue

1. The category is shown. Only names with more than $0 take part, and each writes down a bet from $0 to their score.
2. The host opens the clue and starts the countdown. Players write their answers.
3. Once all papers are in, the host shows the answer. This is the same whether or not the host is playing, and the host window hides the answer until then if they are.
4. The host enters each bet and marks it right or wrong, from the lowest score to the highest.

The highest score wins, and a tie is a shared win *(delegated)*. If nobody has more than $0, the final clue is skipped.

### Countdown

The host can start a countdown of 10 seconds on a regular clue or Daily Double, or 30 seconds on the final clue. It appears on the board. When it runs out it says so but changes nothing else, so the host stays in charge.

### Mistakes and interruptions

- Every step can be undone, one at a time, back to the start of the game. This covers opening, locking in, showing, marking, bets and score corrections. Apart from undo, a click within half a second of the last change is ignored, so a double-click can't show an answer early *(delegated)*.
- The host can correct any score directly between clues, and after the winner is shown, but not during the final clue *(delegated)*.
- Refreshing or closing either window, or restarting the laptop, loses nothing. An unfinished game resumes by itself when the host window opens, and the host can abandon it after a warning *(delegated)*. If a newer version can't read it, the host window says so and keeps it until a new game starts.
- If the browser can't save, the game still works and the host window says it won't survive a refresh.

### Look

The board looks like a painted gym scoreboard: green with cream lines and yellow numbers, categories as rows, and the scores down the right side. The agent picked this style at the user's request *(delegated)*. The [board style demo](prototypes/board-styles/index.html) shows it with a proposed host window, and is a reference, not code to ship.

- The board fits 16:9 without scrolling, and everything on it is readable from across a room.
- Six names, five-figure scores and negative scores fit without being cut off. An unusually wide name or title is shown smaller instead.
- Meaning never depends on color alone, and animation respects the reduced motion setting.
- The host window works by keyboard and fits a 1280 by 720 laptop screen.
- The name and look are original and don't use the show's name, logo or music.

## Clue bank

### Contents

- Each game uses all 12 topics once: NBA, college basketball, college football, NFL, music, movies, celebrities, geography, history, famous people from history, US presidents, and chain restaurants.
- Each topic gets a new theme in each game, such as "NBA Nicknames". The theme is the category title.
- Each board has two of the four sports, one of geography or chain restaurants, and a mix of the three history topics and three entertainment topics, with at most two from either group *(delegated)*.
- The final clue can come from any topic.
- Each game has about four picture clues, at most one per category *(delegated)*.

### Difficulty

For a casual party with mixed interests. Nearly everyone should know the cheapest clue, and someone in the room should have a fair chance at the hardest. A clue should give a way in for people who don't follow the topic.

### Accuracy

- Each answer is checked against a published source, and the clue records the source link and the date it was checked. A clue that can't be confirmed is replaced.
- Each clue has one correct answer. It also lists other wordings the host should accept.
- Clues avoid facts that will change, such as current records, rosters, jobs or "most ever". Where a fact is tied to a time, the clue states the year.
- No answer or fact repeats across the bank, and no clue gives away another in the same game.
- Clues about living people stick to their public work and avoid scandal, health and private life.
- Clues are written for this game, not copied from the show or other quizzes.

### Size limits *(delegated)*

Measured on the board with six names: 110 characters for a clue, 85 for a clue with a picture, 20 for a title and 30 for an answer.

### Pictures

Only public domain or freely licensed pictures. Each is stored with the game, is named after its place on the board so the name can't give the answer away, and records its author, license, source page and any changes made to it. The setup screen links to a page of picture credits, which lists a game's credits only once it has been played, because they can reveal answers *(delegated)*. A picture must not show its answer in text.

## Decisions

| Decision | Reason |
| --- | --- |
| Shared screen with a host; the room decides who was first | Simplest to run, with no server, phones or hardware |
| Two windows on one laptop | The host needs the answer so others can steal |
| When the host plays, answers are locked in before the answer is shown | Keeps stealing possible without anyone seeing the answer early |
| Prewritten, checked clues | Free, works offline, and nobody sees unchecked facts |
| Scoreboard as the board style *(delegated)* | It holds six long names, suits a dim room and looks least like the show |
| One trial game before the other nine | A difficulty mistake is fixed once instead of ten times |
| Web app in TypeScript, React and Vite, using pnpm *(delegated)* | Same tools as the user's geography golf project |
| Windows share state through the browser, and the app always runs at the same local address *(delegated)* | Both sharing and saved games depend on the address. The demo confirmed that two windows stay in sync without a server |

## Saved game

A saved game holds the names, who starts, whether the host is playing, the number of the bank game, where the Daily Doubles are, any running countdown, and every step taken in order. The countdown isn't a step, so undo doesn't count it. The step that opens a clue also records whether the host was playing, so changing the option later doesn't affect it. Scores, played clues and who picks next are never saved. They are worked out by replaying the steps through the rules in `src/game/game.ts`, so undo removes the last step and resuming replays them all. Changing the rules or the shape of a step can therefore make an unfinished game unreadable. A step has to record anything decided by chance or by an option, such as a random placement.

Only the host window saves. It sends the whole saved game to the board window after each change, and holds a browser lock that keeps a second host window out.

## Acceptance

- `pnpm start` runs the game with no internet connection once it has been installed.
- A full game can be played from names to winner, both with and without the host playing.
- With the host playing, no answer appears anywhere in the host window before it is shown.
- With the host playing and three names locked in for $600, marking wrong then right changes the first by −$600, the second by +$600 and the third by nothing.
- Refreshing both windows in the middle of a clue restores the same clue, scores and lock-ins.
- Undoing every step returns all scores to $0 with the full board available.
- An automated check confirms that every game in the bank meets the structure, size, source and picture rules.

## Open questions

- **Name:** "Trivia night" is a placeholder. Doesn't block anything.
