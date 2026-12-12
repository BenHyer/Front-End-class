## Part 1: Required Technologies (30 Points)

| Technology / Concept | Expectations |
| --- | --- |
| **React + TypeScript** | Functional components, props, hooks, appropriate types and interfaces |
| **Tailwind CSS** | Styling, responsive layouts, and consistent interface design |
| **React Router** | Navigation between meaningful pages and protected routes |
| **TanStack Query** | useQuery for fetching server data and useMutation for modifying persistent data |
| **State Management** | Appropriate use of React state and Context when shared state is needed |
| **Forms and Validation** | Controlled inputs, validation, and useful feedback |
| **WebSockets** | Required for the two multiplayer games; optional for the other projects |

Your code should demonstrate that you understand how these technologies work together.

**Simply installing a library without meaningfully using it does not satisfy the requirement.**

---

## Part 2: Project-Specific Functionality (80 Points)

Complete the required features for your selected project.

Each project has different requirements, but all four options are evaluated on functionality, reliability, and completeness.

### Option 1: Multiplayer Trivia Platform

Build a live multiplayer classroom trivia application.

#### Quiz Management

- Admin login and protected quiz management.
- Create, edit, and delete quizzes.
- Organize quizzes by class or topic.
- Create questions with four answer choices and one correct answer.
- Import questions from plain text using an asterisk to mark the correct answer.
- Save quizzes so they remain available after restarting the application.

#### Live Multiplayer

- Host can select a quiz and create a game room with a code.
- Multiple players can join using nicknames.
- Host can see connected players.
- Host can start and advance questions.
- Players can submit answers during the game.
- WebSockets synchronize important game events.

#### Scoring and Results

- Correct answers award points.
- Scores are calculated by the server.
- Leaderboard displays player rankings.
- Final results are displayed when the game ends.
- Completed game results are saved.

> **Testing expectation:** Demonstrate a complete game with at least two connected players.

---

## Part 3: Backend Integration and Data Persistence (25 Points)

Your application must communicate with a working backend.

You may use Node.js, ASP.NET Core, Supabase, or another appropriate backend technology.

Your application must:

- Retrieve data from the backend.
- Save or modify data through the backend.
- Persist important information beyond page refreshes and server restarts.
- Use TanStack Query to manage appropriate server data.
- Handle failed requests and display useful feedback.
- Avoid relying on hardcoded data for required functionality.

For multiplayer projects, WebSockets should handle real-time communication while persistent data is stored appropriately.

You are not required to deploy your application publicly. However, **it must be possible for your instructor to run and test it using your setup instructions.**

---

## Part 4: Authentication and Routing (15 Points)

Your application must include:

- Working login functionality.
- Logout functionality.
- Protected routes or functionality.
- Multiple meaningful routes using React Router.
- Appropriate handling of unauthenticated users.

**Authentication must be more than a hardcoded frontend boolean.** Protected backend data or actions must be secured through an appropriate authentication and authorization mechanism.

For projects using player profiles, explain how those profiles are identified and protected.

---

## Part 5: UI/UX and Responsiveness (15 Points)

Your application should be visually organized, consistent, and easy to use.

**Requirements:**

- Use Tailwind CSS for styling.
- Provide clear navigation.
- Use consistent spacing, typography, and visual hierarchy.
- Make the application usable on different screen sizes.
- Provide feedback when actions succeed or fail.
- Handle loading, empty, and error states.
- Avoid confusing or nonfunctional interface elements.

---

## Part 6: Code Quality and Reliability (15 Points)

Your code should demonstrate good development practices.

**Expectations:**

- Components have clear responsibilities.
- TypeScript types are used appropriately.
- Code is organized into logical files and folders.
- Repeated functionality is extracted when appropriate.
- Forms validate user input.
- Errors are handled reasonably.
- No major console errors during normal use.
- React hooks are used correctly.
- WebSocket connections are cleaned up appropriately.
- Sensitive credentials are not committed to GitHub.

Your application should be reasonably stable during normal use.

---

## Bonus Credit (Up to 10 Points)

You may earn up to 10 bonus points for meaningful functionality beyond the required features.

**Examples:**

| Project | Possible Bonus Features |
| --- | --- |
| Multiplayer Trivia | AI-generated questions, timed scoring, persistent student statistics |

You may also propose original bonus features.

Bonus credit is based on technical complexity, quality, and usefulness. Adding more features does not automatically guarantee bonus points.

**Required functionality should be completed before attempting bonus features.**

---

## Submission Requirements

Submit the following:

### 1. GitHub Repository

Provide a link to your completed project repository.

Your repository should contain:

- Complete frontend source code.
- Backend source code, if applicable.
- Configuration files.
- Database schema or setup instructions, if needed.
- README documentation.

**Do not include node_modules, passwords, API secrets, or other sensitive credentials.**

### 2. README

Your README should explain:

- What your application does.
- Which technologies you used.
- How to install dependencies.
- How to start the frontend.
- How to start or connect to the backend.
- How to configure the database, if applicable.
- How to test the main features.
- Any known bugs or incomplete functionality.

If authentication is required, provide a safe way for your instructor to access a test account. **Do not publish real credentials in a public repository.**

### 3. Feature Summary

Include a short summary identifying:

- Required features you completed.
- Features that are incomplete or have known issues.
- Any bonus features you implemented.

---

## Grading Rubric

| Category | Points |
| --- | --- |
| Required technologies and course concepts | 30 |
| Project-specific functionality | 80 |
| Backend integration and persistence | 25 |
| Authentication and routing | 15 |
| UI/UX and responsiveness | 15 |
| Code quality and reliability | 15 |
| **Total** | **180** |
| Optional bonus | +10 |
