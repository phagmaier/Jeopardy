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
- A bank of 11 games, numbered 6 to 16 (671 clues), written before play, with sources checked and some pictures.

Out of scope: solo play or computer opponents, a clue editor, clues generated during play, audio or video clues, and accounts.

Added after the first version: optional [sound effects](#sound-effects), and playing from separate devices, with buzzers and web hosting. See [Online play](#online-play).

## Behavior

### Setup

- The host enters 2 to 6 different names, each up to 20 characters *(delegated)*. Use **Add player** for more than two and select the star beside the name that starts.
- Each name has a look, which is a face and a color *(delegated)*. Names start with different ones, and selecting the face beside a name opens a choice of others. A face or color that another name has isn't offered, so no two names look alike.
- The next unplayed game is suggested. Games appear only as numbers, so the list gives nothing away. A finished game is marked as played and can be replayed after a warning.
- The host chooses the [rules and the length](#family-rules-and-shorter-games), and the form says what the chosen rules change. Classic and two boards are chosen at first.
- "Host is playing too" is off at first. It can be changed during setup and between clues, but not while a clue is open.
- "Reading time" is off at first, and can be changed at the same times *(delegated)*. It gives a host who isn't playing the 3-second wait described under [Countdown](#countdown). A host who plays always has that wait, so the option then says it's on instead of offering a switch.

### Two windows

- The host window opens the board window, which the host drags to the TV and makes full screen. The TV must extend the laptop's display, because a mirrored TV would show the host window.
- The host window shows whether the board window is connected. If the board window is closed or refreshed, reopening it shows the current state.
- The board window never shows an answer before it is revealed, and takes no input except the full screen key and its own [sound control](#sound-effects).
- If a second host window is opened, it says the game is already being run elsewhere and doesn't change it *(delegated)*. Once the first one is closed, "Try again" continues the game in the second.

### Regular clues

Clues are worth $200 to $1,000 on the first board and $400 to $2,000 on the second. The player who last answered correctly picks next, and the board shows who that is. If nobody answers correctly, the same player picks again.

The picker names the clue and the host opens it. In online play with the host playing, the picker can open it from their own device instead, as described under [Picking a clue](#picking-a-clue).

On the board and on players' devices, the chosen tile grows into the clue, or into the Daily Double's bet screen, in 0.4 seconds *(delegated)*. It looks the same whoever opened the clue. The timer, the buzzers and the bet form are in place from the start, and nothing is sent earlier because of it. A screen that didn't see the clue open, because it was refreshed, was disconnected or is showing an undone step, goes straight to the clue. So does every screen with reduced motion.

Closing the last clue on the first board takes both windows straight to the second board, or to the final in a one-board game. Scores and who picks next carry over. Undo returns to the last clue on the first board. A **Values doubled** banner shows over the new board for 3 seconds *(delegated)*. A clue can be picked while it shows, and a game with only one board never shows it.

Whoever is first is decided by the people in the room. A right answer adds the clue's value, and a wrong one subtracts it. Scores can go below zero. Each name gets one answer per clue. The game doesn't enforce "What is…" phrasing.

**When the host isn't playing,** the host window shows the answer as soon as the clue opens:

1. The host marks an answer right or wrong.
2. After a wrong answer, any name that hasn't answered can try.
3. The answer is shown on the board after a right answer, after every name has missed, or when the host says nobody got it.

After a miss, the scoreboard marks who missed and who can still steal *(delegated)*.

**When the host is playing,** nobody can know whether an answer is right before it is shown, so answers are collected first:

1. The host window hides the answer. Players answer aloud, and the host locks each name in, in the order they answered.
2. The host shows the answer. Both windows reveal it at once if nobody locked in, or after the [countdown to the answer](#countdown-to-the-answer) if anyone did. No more names can be locked in once the host chooses to show it.
3. The host marks the locked-in names in order. Each wrong one loses the value, and the first right one gains it. Later names are not scored.
4. If nobody locked in, no scores change.

### Daily Doubles

- One on the first board and two on the second, in different categories. They are placed at random when the game starts, never in the cheapest row *(delegated)*. Neither window reveals where they are before they are opened.
- Only the player who picked it answers. Both windows show the category and bet range before the clue. The host enters a whole-dollar bet from $5 up to the player's score or the board's top value, whichever is higher.
- When the host is playing, the answer stays hidden until the player has answered and the host shows it. There are no other names to lock in or mark.
- A right answer adds the bet and a wrong one subtracts it. Nobody can steal. The same player picks again either way.

### Final clue

1. The category is shown. Only names with more than $0 take part, and each writes down a whole-dollar bet from $0 to their score. The board shows each name's limit under its score. A score correction here updates who takes part.
2. Opening the clue starts the 30-second countdown. Players write their answers.
3. Once all papers are in, the host shows the answer. This is the same whether or not the host is playing, and the host window hides the answer until then if they are.
4. The host records each bet and marks it right or wrong, from the lowest score to the highest going into the final. Equal scores go in setup order. A right answer adds the bet and a wrong one subtracts it. Recording a bet and marking the answer can be undone separately.

The highest score wins, and a tie is a shared win *(delegated)*. If nobody has more than $0, the final clue is skipped and the highest score still wins. Both windows show the result until the host undoes a step or chooses **Set up a new game**.

The board celebrates the result with the lobby's star and a podium *(delegated)*. The podium shows every name's place and total, from the highest to the lowest. Equal scores share a place and the next one is skipped, so two firsts are followed by a third. Equal scores go in setup order. The [awards](#game-night-awards) are listed below it. In online play, players' devices show the podium too, as a list on a portrait phone.

The final clue stays on the board while the last score change shows, and then the podium appears. This only happens on a screen that saw the last mark arrive. Refreshing or reconnecting goes straight to the podium without its entrance, and undo goes straight back to marking. The host window shows the winner, the awards and its buttons at once.

### Game-night awards

The podium and the host window list awards for the game *(delegated)*. They are worked out from the game's steps, so undo and resume need nothing extra saved, and no screen receives them before the result.

An answer here is any answer marked right or wrong: on a regular clue, a Daily Double or the final. A score correction is never an answer.

| Award | What counts |
| --- | --- |
| Most correct | The most right answers, at least one |
| Longest streak | The most right answers in a row by one name, at least two. Only that name's own miss ends it, not other people's clues or a clue it didn't answer |
| Biggest comeback | The largest rise from a name's lowest score to its final score, if at that low point the score was below zero, or was the lowest and somebody was ahead. What a score correction added or took away is left out |
| Biggest bet won | The largest bet on a Daily Double or in the final that was answered right, above $0 |
| Best category | The most right answers in one category, at least two. The category is named if everyone who shares the award did it there. A name that did equally well in two categories is credited with the one it scored in first |
| Fastest buzz | Online only. The shortest time from the buzzers opening to the buzz reaching the server, for a buzz that was then marked right. After a miss, the time starts when the buzzers open again |

Names that tie share an award, and "Everyone" stands for three or more names that all tie. An award that nobody earned is left out. A name locked in by hand has no buzz to time, so a local game has no fastest buzz.

### Results of past games

Finished local games stay in the browser that runs the host window, so the family can look back over its game nights. Everything in this section is *(delegated)*. Online games aren't kept, because that would keep guests' names.

**What is kept:** one result for each game that was started and finished: when it finished, the number of the bank game, the rules and length, and each name with its final score and how many answers it got right and missed in each topic. No clues or answers are kept.

- Finishing a game adds its result. Undoing the finish removes it, and finishing again puts the new result in its place. A correction after a skipped final updates it.
- Refreshing the finished screen changes nothing, and neither does setting up a new game.
- Playing the same game number again is a new result.
- An abandoned game leaves nothing behind.
- A game that was unfinished when this was added counts once it finishes.

**Who is who:** names that match are the same name, whatever the capital letters or extra spaces. "the couch" on Friday and "The Couch" on Saturday are counted together, under the latest spelling. If two different families used the same name, the host can remove the game that doesn't belong. Setup removes extra spaces from new names.

An answer here is the same as for the [awards](#game-night-awards): any answer marked right or wrong on a regular clue, a Daily Double or the final. A score correction is never an answer, but it does count in a final score.

| Measure | What counts |
| --- | --- |
| Wins | Games finished in first place. A shared win counts for every name that shares it |
| Games | Finished games the name played |
| Best score | The highest final score, kept apart for Classic and Family and for one and two boards, because those scores can't be compared |
| Accuracy | Right answers out of all the name's answers, once it has given 10 |
| Strongest topic | The topic with the highest share of right answers, among topics where the name has given at least 5 and got one right. The [topic](GLOSSARY.md#topic) is used because category titles never repeat between games. If two are level, the one with more right answers counts, then the one it answered first |
| Best streak | The most wins in a row, counting only games the name played. A shared win keeps it going |
| Defending champion | Whoever won the game that finished last, including everyone who shared it |

Names are listed by most wins, then by fewest games, then alphabetically.

**Where it shows:** a Results button beside the picture credits on the setup screen opens the leaderboard and the list of games, newest first. Each game shows every name's place and score, and a button that removes it after a confirmation. While names are entered, setup welcomes back a defending champion. It names up to two who shared the win, and gives only the number for more. The greeting never makes the setup screen scroll.

**Damaged results:** if the saved results can't be read, nothing is added to them or written over them. Setting up, playing and finishing work as usual, and the host window says a finished game may be missing from the results. The host can erase unreadable results from the Results button, after a confirmation.

### Countdown

A 10-second countdown, or 15 seconds with [Family rules](#family-rules-and-shorter-games), starts by itself when a regular clue opens, and when the bet makes a Daily Double visible. If the host is playing or reading time is on, a regular clue's countdown waits at its full time for 3 seconds first, so the full answer time is still to come. A Daily Double never waits. It disappears once the answer is shown. The final clue has a 30-second countdown. Both windows show the same countdown, including after a refresh. When it runs out it changes nothing, so the host stays in charge.

What it says then depends on the clue *(delegated)*. On a regular clue every screen says "Overtime" and that the host decides, because names can still answer and the buzzers still work until the host shows the answer. On a Daily Double and the final it says "Time's up", and in online play the final then stops accepting typing.

### Countdown to the answer

The answer appears at once and the host can go straight back to the board when a mark ends the clue, when the host chooses **Nobody got it, show the answer**, or when a playing host shows the answer with nobody locked in.

When the host shows an answer that still needs scoring, every screen counts down "Answer in 3". This covers locked-in answers, a playing host's Daily Double and the final answer. When the host is playing, the answer isn't in the host window's page until the reveal. A host who isn't playing already sees it.

Only undo works during the countdown *(delegated)*. Marking, final bets and going back to the board wait until the answer has appeared.

### Score changes

When an answer is marked, that name's score on the board turns green or red and shows a check or cross with the signed amount for 2.5 seconds *(delegated)*. Then it shows the new total. This covers regular clues, Daily Doubles and final bets, and a $0 bet still shows its check or cross. Two marks in quick succession, such as a miss and a steal, show side by side. Names stay in place throughout. In online play, players' devices show the same change. The last mark of the game shows its change before the [podium](#final-clue) replaces the scores.

Only a new mark does this. Refreshing the board, undoing a step or correcting a score goes straight to the totals, and undoing a mark removes its highlight at once. A screen that missed several steps while disconnected also goes straight to the totals. With reduced motion, the change appears and disappears without moving.

### Family rules and shorter games

The user asked for the rest of the family-night plan to be carried out without checking back, so everything in this section is *(delegated)*. The examples below are the agreed cases. Change them here first if a rule should be different.

The host chooses two things before the game starts, separately from each other, and neither can change during a game:

| Choice | Default | Alternative |
| --- | --- | --- |
| Rules | **Classic**, as described everywhere else in this spec | **Family**: a miss on a regular clue costs nothing, regular clues and Daily Doubles have 15 seconds instead of 10, and everyone plays the final |
| Length | **Full game**: two boards and the final | **One board**: the first board and the final |

**Family rules in detail:**

- A right answer still adds the clue's value. A miss is still recorded, still uses up that name's one answer and still leaves the clue open to steal.
- A wrong bet still costs the bet, on a Daily Double and in the final, because a bet that can't lose isn't a bet. Scores can go below zero that way or by a correction.
- Everyone plays the final, whatever their score. Each name can bet from $0 to its score or $1,000, whichever is higher. The final is never skipped, and marking still goes from the lowest score to the highest.
- The countdown to the answer stays at 3 seconds, and the final keeps its 30 seconds.

**One board in detail:**

- The first board's values, $200 to $1,000, and its one Daily Double. Closing the last clue goes straight to the final, and undo returns to that clue.
- Finishing marks the whole game as played, because the final clue has been used. The second board's 30 clues stay unseen until somebody replays that game number, which still asks first.

**Saved games:** a game saved before these choices existed is Classic and full length, and so is a new game unless the host chooses otherwise. A saved game with a choice this version doesn't know counts as unreadable.

| Case | Classic | Family |
| --- | --- | --- |
| Maya, at $0, misses a $600 clue and Rob steals it | Maya −$600, Rob $600 | Maya $0, Rob $600 |
| Maya, at −$200, picks a Daily Double on the first board | Bets $5 to $1,000. Betting $300 and missing leaves −$500 | The same |
| Scores of $4,000, $300 and −$400 go into the final | Only the first two play, betting up to $4,000 and $300 | All three play, betting up to $4,000, $1,000 and $1,000 |
| The −$400 name bets $1,000 | Not in the final | Right gives $600, wrong gives −$1,400 |
| Nobody is above $0 before the final | The final is skipped and the highest score wins | The final is played, and everyone can bet up to $1,000 |
| Two names finish level | A shared win | The same |
| The host undoes once as the second board appears | The last clue on the first board is open again, with its scores | The same |
| The host undoes once as the final begins in a one-board game | The last clue on the only board is open again | The same |
| A phone reconnects to a running room | It gets the room's rules, timer and limits | The same |

### Sound effects

The task list left sound effects for the user to opt in to. They were built while the user was away, so the game is silent until somebody turns them on. Everything in this section is *(delegated)*.

| Sound | When |
| --- | --- |
| Buzz | A name buzzes in, or the host locks one in |
| Right | An answer is marked right, as its [score change](#score-changes) appears |
| Wrong | An answer is marked wrong, as its score change appears |
| Victory | The [podium](#final-clue) appears |

- Only the board plays sounds: the local board window, or a board screen online. The host window and players' devices never do.
- The control is in the board's bottom margin, below the scores. It turns sound on, mutes it and sets one of five volumes. Turning sound on and changing the volume play the buzz as a sample. It works by keyboard and changes nothing in the game.
- That browser remembers the choice, separately from saved games and played marks. After a refresh, a browser can block sound until somebody clicks or presses a key on the page. The control then says there is no sound yet.
- A sound plays only on a board that saw the step happen. Refreshing, reconnecting, missing several steps and undoing are silent, and a sound that was blocked or muted isn't played later.
- Each sound goes with something visible, so the game loses nothing without them, and none plays before what it goes with.
- The sounds are original and made by the browser as they play, so there are no sound files and they work offline. None is taken from the show.

### Mistakes and interruptions

- Every step can be undone, one at a time, back to the start of the game. This covers opening, locking in, showing, marking, bets and score corrections. Apart from undo and going back to the board, a click within half a second of the last change is ignored, so a double-click can't show an answer early *(delegated)*.
- The host can correct any score directly between clues.
- Refreshing or closing either window, or restarting the laptop, loses nothing. An unfinished game resumes by itself when the host window opens, and the host can abandon it after a warning *(delegated)*. If a newer version can't read it, the host window says so and keeps it until a new game starts.
- If the browser can't save, the game still works and the host window says it won't survive a refresh.

### Look

The user chose a purple board with gold values, paired with a paper-colored host console. The [board style demo](prototypes/board-styles/index.html) holds the earlier options and is not code to ship.

- The board fits 16:9 without scrolling, and everything on it is readable from across a room.
- Four moments look different enough to tell apart from the couch *(delegated)*:
  - A Daily Double's bet screen is gold, with the star from the lobby. Its clue keeps a gold frame and a small star.
  - The second board has gold titles and gold edges on its tiles.
  - The final is nearly black with a gold frame. Its category has spotlights in the corners and makes a 0.7-second entrance.
  - The first board and ordinary clues stay plain purple.
- Background detail stays at the edges, away from text, and none of these looks adds a click or takes answering time. With reduced motion they look the same without moving.
- The banner and the final's entrance play only on a screen that saw the step happen, like the [opening of a clue](#regular-clues). Refreshing, reconnecting or undoing goes straight to the current state.
- Each score has its name's face beside it *(delegated)*. The highest score wears a crown, and so does every name tied for it. Nobody wears one while all the scores are level, as at the start.
- Faces react the same way on every screen *(delegated)*: happy after a right answer and disappointed after a miss, until the clue closes, and nervous from a Daily Double or final bet until the answer is marked. At the end the winners are happy. Undo takes a reaction back, and nothing waits for one.
- The name that picks next has a gold panel that says "Picks the clue", so it can't be confused with the crown *(delegated)*. Names stay in the order they were entered, and a panel keeps its size and place when a crown or a label appears.
- Six names, five-figure scores and negative scores fit without being cut off.
- Meaning never depends on color alone, and animation respects the reduced motion setting.
- The host window works by keyboard and fits a 1280 by 720 laptop screen.
- The name and look are original and don't use the show's name, logo or music.

## Clue bank

### Contents

Games up to number 10 follow these rules:

- Each game uses all 12 original topics once: NBA, college basketball, college football, NFL, music, movies, celebrities, geography, history, famous people from history, US presidents, and chain restaurants.
- Each topic gets a new theme in each game, such as "NBA Nicknames". The theme is the category title.
- Each board has two of the four sports, one of geography or chain restaurants, and a mix of the three history topics and three entertainment topics, with at most two from either group *(delegated)*.
- The final clue can come from any topic.
- Each game has about four picture clues, at most one per category *(delegated)*.

### Played games

The user wants games deleted once the family has played them, and games 1–5 were deleted for that reason. A game leaves `bank/` when the user says it has been played; nothing removes one automatically, because a finished game may have an unseen second board. The other games keep their numbers, and a deleted number isn't used again, because played marks, saved results and unfinished games refer to games by number. Results from a deleted game stay on the leaderboard. New clues still mustn't repeat a deleted game's answers, which git history keeps.

### Games with a rotating mix

Later games can draw from a wider pool, so sports and history no longer fill more than half the board. The user listed the interests to add: pop culture, general knowledge, food, brands, celebrities, the Olympics and TV. The rest of this section is *(delegated)*.

- The pool is the 12 original topics plus television, cartoons, reality shows, pop culture, food and cooking, brands, animals, sayings, everyday knowledge, wordplay, Olympics, science and travel.
- A game says it follows these rules with `"mix": "rotating"` in its `game.json`. Without that, or for games up to 10 in any case, `pnpm bank` applies the original rules.
- The 12 categories and the final all have different topics.
- At most three of those 13 are about sports, the Olympics or history, and at most two on one board.
- Each game has 8 to 10 picture clues, at most one per category.
- A category can have a format, which its title makes clear: finishing a phrase, saying whether something is higher or lower than a stated number, or joining two names that share a word.
- An unfinished game never goes in `bank/`, because everything there can be picked for play. The checker rejects one that is missing a board, category, clue or final.

Game 11 is the pilot. Its categories, by position:

| Category | Board 1 | Board 2 |
| --- | --- | --- |
| 1 | Television, including cartoons | Wordplay, as Before & After |
| 2 | Food and cooking, with a picture | Olympics, with a picture |
| 3 | Brands, with a logo to recognize | Music, with a clue for each generation and a picture |
| 4 | Animals, with a picture | Science, with a picture |
| 5 | Sayings, as Finish the Phrase | History, as What Year Was It?, with a picture |
| 6 | Everyday knowledge, as Higher or Lower | Celebrities, as Then & Now, with a picture |

The final is about travel, with a picture. That makes nine pictures and two sports or history categories, against seven in the original mix.

The user then asked for five more games with everything they had listed. Games 12–16 each have a category on pop culture, everyday knowledge (general knowledge), food and cooking, brands, celebrities, the Olympics and television. The other five categories and the final rotate through the rest of the pool. Each game has nine picture clues and two or three sports or history categories.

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

Measured on the board and in the host window with six names: 110 characters for a clue, 85 for a clue with a picture, 20 for a title and 30 for an answer.

### Pictures

Only public domain or freely licensed pictures. Each is stored with the game, is named after its place on the board so the name can't give the answer away, and records its author, license, source page and any changes made to it. The setup screen opens a list of picture credits, which shows a game's credits only once it has been played, because they can reveal answers. After one-board games only, it leaves out the unseen second board *(delegated)*. A picture must not show its answer in text.

## Decisions

| Decision | Reason |
| --- | --- |
| In the local game, a shared screen with a host; the room decides who was first | Simplest to run, with no server, phones or hardware |
| Two windows on one laptop | The host needs the answer so others can steal |
| When the host plays, answers are locked in before the answer is shown | Keeps stealing possible without anyone seeing the answer early |
| Prewritten, checked clues | Free, works offline, and nobody sees unchecked facts |
| All ten games written before the trial game | The user preferred a full bank now, accepting that the trial may mean rewriting some clues |
| Web app in TypeScript, React and Vite, using pnpm *(delegated)* | Same tools as the user's geography golf project |
| Windows share state through the browser, and the app always runs at the same local address *(delegated)* | Both sharing and saved games depend on the address. The demo confirmed that two windows stay in sync without a server |

## Saved game

A saved game holds the number of the bank game, the names and their looks, who starts, whether the host is playing, the [rules and length](#family-rules-and-shorter-games), the Daily Double positions for both boards, and every step taken in order. The step that opens a clue also records whether the host was playing and whether reading time was on, so changing either option later doesn't affect it. A bet is a separate step. Undoing it hides the clue again without moving the Daily Double.

The current board, scores, played clues and who picks next are worked out by replaying the steps through the rules in `src/game/game.ts`. Undo removes the last step and resuming replays them all. Changing the rules or the shape of a step can therefore make an unfinished game unreadable.

A game saved before looks existed shows the usual faces. So does one with a look this version doesn't know, because a face isn't worth losing a game over *(delegated)*.

If the bank no longer has a saved game's number, the save counts as unreadable. A game saved before the clue bank existed counts as game 1.

The step that opens a clue records the time, and so does a bet. The buzzers and the countdown follow from those times. A buzz and a miss record the time too, for the [fastest buzz](#game-night-awards). The step that shows an answer records when the answer appears, and an answer shown in a game saved before that existed appears at once. Games saved when the host started the countdown by hand still resume, but a clue that was open at the time has no countdown. Undo it and open it again to get one.

When resuming a game saved before Daily Doubles were added, the host assigns and saves positions among unopened clues. If none qualify on the first board, the first eligible clue made available by undo becomes its Daily Double.

Each new game also gets an identifier, which ties it to its [result](#results-of-past-games). A game saved before that existed is recognized by its number, names, who started and the second board's Daily Doubles, which stay the same until it ends.

Only the host window saves. It sends the whole saved game to the board window after each change, and holds a browser lock that keeps a second host window out.

## Acceptance

- `pnpm start` runs the game with no internet connection once it has been installed.
- A full game can be played from names to winner, both with and without the host playing.
- With the host playing, no answer appears anywhere in the host window before it is shown.
- With the host playing and three names locked in for $600, marking wrong then right changes the first by −$600, the second by +$600 and the third by nothing.
- Refreshing both windows in the middle of a clue restores the same clue, scores and lock-ins.
- Undoing every step returns all scores to $0 with the full board available.
- An automated check confirms that every game in the bank meets the structure, size, source and picture rules.

## Online play

**Built and online.** The user played a game online by 2026-12-24 and said it worked great. [HOSTING.md](HOSTING.md) covers updating it and running a game. The user asked for people to join from their own devices, connect to the game and buzz in. They haven't gone through the details below one by one, so every other choice in this section is *(delegated)*. Everything above still describes the local game, which stays as it is.

### Goal

Players open a link on a phone, tablet or laptop, join a game with a short code, see the board and buzz in. It works for people in the same room and for people on a call. Players still talk to each other in the room or on the call: the game doesn't carry voice or video.

### Scope

Required: joining by code or link, a buzzer, the board on every device, bets and final answers from devices, rejoining after a dropped connection, and free hosting.

Out of scope: accounts, voice or video, public matchmaking, a game without a host, typed answers to regular clues, scoring by computer, chat, and more than six names.

The local game must keep working with `pnpm start` and no internet connection, at the same address and with the same saved data.

### Screens

| Screen | Who has it | What it can do |
| --- | --- | --- |
| Host | One device, normally the laptop | Everything the host window does now, plus managing who has joined |
| Player | Each person who joined | Shows the board, clue, scores and whose turn it is, with a large buzzer and forms for the player's own bets and final answer. When the host is playing, the picker chooses the clue on it |
| Board | Any number, such as the TV | The current board window, joined by code. Takes no input for the game, even in the host's browser. Before the start it shows the code, link and QR code |

### Starting and joining

1. The host enters the host password, picks a game, and gets a room with a five-character code, a link and a QR code. Codes leave out characters that are easily confused.
2. A player opens the link or enters the code, then types a name or picks one the host has already entered. Several devices can share a name, for a team, but only by picking it: typing a name that already has a device is refused, so two people called Sam don't end up as one player by accident. The limits on names stay the same.
3. The host sees who is connected, can add a name that has no device, rename or remove one, and picks who starts, the rules and the length. The first name starts unless the host picks another. A player can go back and use another name, and the old one stays until the host removes it. That button is hidden while the buzzer, a bet form or the final answer is showing, so a stray press can't take a player out in the middle of a clue. Names are fixed once the game starts.
   In the lobby, anyone playing under a name can change its [look](#setup) from their own device, and devices sharing a name share its look *(delegated)*. The host can change any name's look, which is how a name without a device gets one. A look stays with its name when the name is renamed, joined from another device or reconnected, and into the next game. Looks are fixed once the game starts.
4. After the start, a device can join only under an existing name. The host has to approve it if that name already has a device. A refused device is told, and can ask again.
5. **Set up a new game** and **Abandon game** return everyone to the lobby with the same names and code, where the host can pick another game.

A device is one browser. It keeps a random key, and the room recognizes the host and each player by that key, so opening the link again brings back the same screen.

Without the host password nobody can create a room, because whoever hosts can see the answers. Password tries are limited to 10 a minute from one network. A room stores up to 40 devices, so a stranger with the code can't fill it without end.

### Picking a clue

When the host is playing, the name whose turn it is picks a clue by selecting it on the board on their own device. The user asked for this. The rest of this section is *(delegated)*:

- The picker's screen says "Pick a clue". On every other player's screen, and on the board screen, the board can't be selected.
- The host can still open the clue, for a name without a device or a phone that has dropped out. The first of the two to arrive counts.
- The host can undo a pick, which gives the same player the choice again. For half a second after a pick arrives, the host's clicks are ignored except undo and locking in, because the board has just been replaced.
- Nobody can pick while the host is disconnected, so a playing host doesn't miss a clue.

When the host isn't playing, only the host opens clues.

### Buzzing in

1. The clue is opened, by the host or by the picker. It appears on every screen, and the buzzers open and the countdown starts at once.
2. If the host is playing or reading time is on, both wait 3 seconds, and every screen counts down to the buzzers opening. With the host playing, this gives them, or whoever picked, a fair chance after selecting the clue. A press before that does nothing and has no penalty.
3. The first press to reach the server wins. Every screen shows that name, and the other buzzers close.
4. The host marks the answer. A right answer ends the clue. After a wrong one, the buzzers open again for the names that haven't answered.

The board and the host show the answering name in a gold label. After a miss they name who can steal, or say the buzzers are open to steal if that is more than two names. The scoreboard marks each name as missed or able to steal, and each phone tells its own player. After the countdown the buzzers keep working and every screen says it's overtime.

The server times each buzz by its own clock, from the buzzers opening to the buzz arriving, and the quickest right one gets an [award](#game-night-awards) *(delegated)*. A slow connection counts against a player here too.

**When the host is playing,** each buzz locks that name in, in the order received, and the buzzers stay open until the host shows the answer. The host buzzes from the host window, by locking in their own name. Nobody can be locked in there before the buzzers open, so the host gets no head start. Marking then works as it does now.

Only one of them speaks at a time *(delegated)*, because a phone that tells everyone to answer at once is no use:

- The first name locked in is told to say its answer, and every other phone is told how many names answer before it. The board shows who is answering and the next two in line, and the scoreboard shows everyone's place.
- **Next answer** in the host window gives the turn to the next name, without showing the answer or changing a score. It appears only while someone is waiting. Undo takes the turn back.
- A name that buzzes or is locked in by hand later joins the end of the line, even if everyone before it has spoken, and then waits for **Next answer**.
- The host can show the answer at any time. Marking still follows the lock-in order and stops at the first right answer, including for names that never got a turn to speak.
- If a buzz lands just as the host selects **Next answer**, both count, because the buzz only adds a name at the end.

The local game has no turns, because the host locks a name in after hearing its answer.

A name without a device still plays: the host marks it or locks it in by hand, as in the local game. Only the picker answers a Daily Double, so its buzzers stay closed.

The buzzer counts a touch as soon as it lands, and Space works anywhere on the page. A press names its clue, so one that arrives late can't count on another clue. Devices that share a name count as one.

A buzz can land just as the host clicks something. A Daily Double bet from a device follows the same rules:

- Marking, locking in by hand and abandoning the game still count, and the buzz stands if the clue is still open.
- Showing the answer doesn't count until the host has seen the buzz, because that name is owed a chance to answer. For half a second after a buzz appears, a click to show the answer is ignored.
- Undo removes the last step the host had seen. The new buzz stays only if it still fits.

### Bets and the final clue

**Daily Double.** The picker enters the bet on their own device, within the same limits, or the host enters it for them. The first bet to arrive counts, and every screen then shows it with the clue. For half a second after the picker's bet arrives, the host's clicks are ignored except undo, because the bet form has just been replaced by the marking buttons.

**Final clue:**

1. While the category is showing, each name in the final can bet on its device and change the bet until the host opens the clue. If the host undoes that, bets can change again. A bet that arrives after that doesn't count, and neither does one that a score correction has left above the name's limit.
2. While the countdown runs, each name types an answer of up to 60 characters. Every change is sent as it is typed, and sent again after a reconnection if it didn't arrive, so an unfinished answer is kept as typed when time runs out. **Done** tells the host that the name has finished, and the answer can still be changed until then. Showing the answer early stops the typing.
3. The host sees who has bet and who has finished, but not the bets or answers.
4. When a name's turn comes to be marked, the host selects **Show … bet and answer**. The bet and the typed answer then appear on every screen, and the host marks it. Showing and marking can be undone separately.

A name without a device uses paper, as in the local game, and so does the host when playing. If a name with a device didn't bet in time, the host asks for the bet and enters it, and the typed answer appears with it. Devices that share a name share one bet and one answer, and the latest change counts.

### Privacy

A screen is sent only what it may show, and the server decides that, never the page:

- Clue text and pictures are sent once the clue is visible. A Daily Double's position and clue are not sent early to any screen, including the host's. Category titles are sent with their board, and the final's title when the final begins.
- A device that hasn't got a name yet is sent only the names.
- Answers go to the host screen as soon as the host may see them, and to other screens when revealed. When the host is playing, the host's device doesn't receive the answer before it is shown.
- The clue bank, its pictures and its source links are never part of the files the public site serves.
- A device can act only for its own name, and only the host's device can run the game. The server checks every action against the rules, and sets the clock and whether the host is playing itself.
- An action the host's page sent before it saw the latest step is ignored, so a double-click can't act twice. A buzz or a Daily Double bet from a device is the exception, described under Buzzing in.

### Dropped connections

- A device that refreshes or loses its connection rejoins under the same name and gets the current state. It shows clearly that it is disconnected, and its buzzer is off until it is back. A device that loses signal without its connection closing notices within 10 seconds, and the host sees it as disconnected within about 15.
- If the host's device drops, the game waits, and after 3 seconds every other screen says so. The same browser gets control back by reopening the link. Another device can take over with the host password at any time, from **Take over as host**. The old host's device then joins like any other, and a player who takes over leaves their name in the game without a device.
- When a page reconnects, its earlier connection is closed and ignored, so nothing it still had to send can overwrite newer typing.
- Undo covers every step, as in the local game. Undoing the winning buzz opens the buzzers again.
- A room is deleted 24 hours after anyone last used it. Joining, opening the page and any action count as use, and a screen left open doesn't.
- If the site is updated and can no longer read a running game, everyone returns to the lobby with the same names and code, and the host is told why. The game's scores are lost.
- Games played online are marked as played in the host's browser, separately from local ones.

### Public site

The picture licenses require credit wherever the pictures are published. Once a clue's answer is revealed, its picture shows the author, the license and any changes made, with a link to the source, on every screen. A credit isn't sent to any screen earlier, including the host's, because it can reveal the answer.

### Decisions

| Decision | Reason |
| --- | --- |
| The local two-window game stays | It works offline and doesn't depend on a service |
| One Cloudflare Worker serves the site and the connections, with one Durable Object for each room | Free for this size, and each room gets one place that decides the order of buzzes |
| The server runs the same rules as the local game, from `src/game/game.ts` | One set of rules. It has no browser dependencies |
| The server's arrival order decides who was first | Times reported by devices can be faked. A slow connection is a small disadvantage |
| The server holds the answer back until the countdown to it ends, then sends it to every screen | Sending it at the start would put it in a playing host's page early |
| Opening a clue opens the buzzers and starts the countdown, 3 seconds later if the host is playing or reading time is on | The user asked for it, so the host has one step fewer. The delay stops a playing host from losing out by having to click the clue first |

### Acceptance

- A host and three phones, one of them on mobile data, play a whole game from joining to the winner, with and without the host playing.
- When two devices buzz close together, every screen names the same winner.
- After a wrong answer, that name can't buzz again on the clue and the others can.
- With the host playing, the name whose turn it is can open a clue from its own device, and no other player can.
- An automated check reads everything sent to each kind of screen during a full game and finds no answer, unopened clue, Daily Double position, or other player's bet or final answer before it may be seen.
- The files served by the public site contain no clue or answer.
- A player's device can't mark answers, change a score, or act for another name, even by sending messages directly.
- Refreshing any device in the middle of a clue brings back the same screen, and a dropped host doesn't lose the game.
- `pnpm start` still runs the local game with no internet connection and finds its earlier saved game.

## Open questions

- **Online play:** the user has played online and was happy with it, but hasn't confirmed the delegated choices one by one. The ones most worth asking about are arrival order deciding who was first, the host showing each final bet and answer in turn, and the host password. None blocks further work.
- **Name:** "Trivia night" is a placeholder. Doesn't block anything.
