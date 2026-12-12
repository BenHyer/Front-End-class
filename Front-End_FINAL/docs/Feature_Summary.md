# Feature Summary: Copycat

Copycat is my version of the **Multiplayer Trivia Platform** project. It's a write-your-own-answer and vote game instead of standard multiple choice, so a few of the rubric's quiz requirements work differently. My [proposal](proposal.md) explains these changes, and the table below shows how each one maps.

## Required features completed

### Quiz management
- Admin sign up, login, and logout, with protected pages and protected API routes (bcrypt + JWT, so it's not just a frontend boolean).
- Create, edit, and delete quizzes. In Copycat, quizzes are called **decks**.
- Decks are organized by topic, using five categories plus a search box.
- Import questions from a plain-text file.
- Decks are saved in PostgreSQL, so they're still there after a restart.

### Live multiplayer
- The host picks a deck and creates a game room with a room code.
- Players join with a nickname, and the host sees the player list update live.
- The host starts the game and moves through the questions.
- Players submit answers and votes during the game.
- Socket.IO keeps every player's screen on the same phase.

### Scoring and results
- The server calculates all the scores.
- A leaderboard shows each round's points and the overall rankings.
- Final results are shown when the game ends.
- Completed games are saved, and admins can view them on the Game History and Game Results pages.

- **Accessibility (WCAG 2.2 AA basics):** screen reader announcements, full keyboard support, color contrast in both themes, and reduced-motion support. Checked with axe-core scans and a keyboard-only run through the app.

### How Copycat reads the quiz requirements

| Rubric says | Copycat does |
| --- | --- |
| Questions with four choices and one correct answer | The players' answers become the choices. The "correct" answer is the real one from the player the question is about. |
| Import with an asterisk marking the correct answer | Import is one question per line, with no choices and no asterisk, because the answers come from the players during the game. |
| Correct answers award points | Each vote your answer gets is worth 1 point, so a funny answer can beat the real one. |
| Organize by class or topic | By topic (category). |

## Incomplete features and known issues

All the features from my proposal are done. These are the known issues:

- **Live games are kept in the server's memory.** If the server restarts mid-game, the game can't continue. Rounds that were already played are saved, and the game shows as **Incomplete** in Game History.
- **Phones can't join without extra setup.** The QR code points to `localhost`, so a phone can't reach it unless the app is run on the computer's local IP address (the README explains how).
- **A game needs at least 3 players.**
- **Only runs locally.** It isn't deployed, and it needs Docker for the database.
- **Small issue:** the deck dropdown on the Home page doesn't show a loading or error message. If the server is down, the list is just empty.

## Bonus features

- **QR code** in the lobby for joining a game.
- **Rejoin** after a page refresh or a dropped connection, keeping your score.
- **Incomplete games:** games cut off by a server restart are marked **Incomplete** instead of disappearing.
- **60-second writing timer** for each round. The player the question is about has no timer.
- **Duplicate decks:** copy any deck, including the built-in ones, into your own deck to edit.
- **10 built-in decks** of 11 questions each, with categories, descriptions, and search.
- **Dark and light mode.**
- **Automated tests** for both the server (`node:test`) and the frontend (Vitest + React Testing Library).
