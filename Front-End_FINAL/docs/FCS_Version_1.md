# FCS Version 1: Final Code Submission Check

A check of the Copycat project against [`Final_Code_Submission.md`](Final_Code_Submission.md).

**Checked:** 2026-12-09

## Verification Run

| Check | Result |
| --- | --- |
| Frontend build (`npm run build`) | ✅ Passed |
| Frontend lint (`npm run lint`) | ✅ Passed, no warnings |
| Frontend tests (`npm test`) | ✅ 44 / 44 passed |
| Server typecheck (`npm run typecheck`) | ✅ Passed |
| Server tests (`npm test`) | ✅ 110 / 110 passed |

> A live game was **not** played in the browser during this check.

---

## ⚠️ Biggest Risk: Part 2 Does Not Match the Rubric's Wording

Copycat is a write-your-own-answer and vote game. The rubric asks for standard multiple-choice trivia, so four requirements are reinterpreted:

| Rubric says | Copycat does |
| --- | --- |
| Questions with **four choices and one correct answer** | Players' answers become the choices, and the turn player's answer is the "correct" one |
| **Import with an asterisk marking the correct answer** | Import is one question per line, with no choices and no asterisk (`Copycat/src/lib/parseQuestionText.ts`) |
| **Correct answers award points** | Points come from votes, and a funny answer can win |
| Organize by **class or topic** | By topic only (fine, since the rubric says "or") |

The design is explained in [`proposal.md`](proposal.md). If the teacher approved the proposal, this is probably fine. If not, **confirm with the teacher before submitting**, because these items are part of the 80-point section. Either way, state the reinterpretation plainly in the README's feature summary.

---

## ✅ Covered

### Part 1: Required Technologies
- React + TypeScript, Tailwind CSS, React Router, TanStack Query, Context for auth/game/theme, validated forms, and Socket.IO are all used.
- `useQuery` is on the decks, deck details, editor, history and results pages.
- `useMutation` handles saving, deleting and duplicating decks.

### Part 2: Project-Specific Functionality (Multiplayer and Scoring)
- Room codes, nicknames, the host's player list, and host start/advance controls all work.
- Players submit answers, and WebSockets sync the game.
- The server calculates scores (`server/src/game/scoring.ts`).
- There's a leaderboard and final results, and results are saved to PostgreSQL.
- The game needs 3 players (`MIN_PLAYERS`), which still meets "at least two."

### Part 3: Backend Integration and Data Persistence
- Express and PostgreSQL store the data, so it survives restarts.
- Failed requests show messages, including "Can't reach the server" (`Copycat/src/api.ts`).

### Part 4: Authentication and Routing
- Login uses bcrypt and JWT, and logout works.
- Saving, deleting, duplicating and importing decks, `/api/games` and creating a game all require a valid login (`requireAuth`), so it isn't just a frontend boolean.
- `ProtectedRoute` sends logged-out users to `/login?next=…`.

### Part 5: UI/UX and Responsiveness
- Navigation, toasts, and loading, error and empty states are on the main pages.
- The layout is mobile-first and uses breakpoints on the decks grid.

### Part 6: Code Quality and Reliability
- Files are well organized and typed, and the frontend cleans up its socket listeners.
- `.env` was never committed. The only env files in git are `.env.example` and `.env.test`, which holds a throwaway test secret.

---

## ❌ Gaps to Fix

- [ ] **README is missing "known bugs / incomplete functionality."** The assignment asks for this explicitly. Add the section even if it only says "None known."
- [ ] **There's no separate Feature Summary** listing completed, incomplete and bonus features. The "Project status" table is close, but add the incomplete and bonus parts.
- [x] **There's no instructor test-account note.** ✅ Fixed: `npm run db:reset` now creates a demo admin (`instructor`). Only the bcrypt hash is in the repo (`server/src/data/demoAdmin.ts`), and the README says the password is in the Canvas submission. **Still to do: put the password in the Canvas submission comment.**
- [ ] **Bonus features aren't labeled as bonus.** Name these as bonus features in the summary:
  - QR code join
  - Rejoining after a refresh or dropped connection
  - Dark/light mode
  - Duplicating decks
  - The 60-second writing timer
  - Marking games cut off by a restart as "incomplete"

---

## 🔧 Small Issues

- [ ] The Home page's "Host a game" deck dropdown (`Copycat/src/pages/HomePage.tsx:53`) has no loading or error message. If the server is down, the list is just empty.
- [ ] The Decks page has no "no decks" message. The default decks are seeded, so this rarely shows.
- [ ] The server tests print a "Cannot use a pool after calling end" error while shutting down. The tests still pass and this doesn't happen in normal use.
