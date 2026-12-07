// =====================================================================
// defaultDecks.ts: the decks every admin gets (seeded by db:reset)
// =====================================================================
// Questions use {player}, which the game replaces with the nickname of
// the player whose turn it is.
// ---------------------------------------------------------------------

export type DefaultDeck = { id: string; title: string; topic: string; questions: string[] };

export const defaultDecks: DefaultDeck[] = [
  {
    id: "movies",
    title: "Movies",
    topic: "Movies",
    questions: [
      "What is {player}'s favorite movie?",
      "Who is {player}'s favorite actor?",
      "What is the best movie of all time?",
    ],
  },
  {
    id: "tv-shows",
    title: "TV Shows",
    topic: "TV Shows",
    questions: [
      "What is {player}'s favorite TV show?",
      "Who is {player}'s favorite TV character?",
      "What is the best TV show of all time?",
    ],
  },
  {
    id: "food",
    title: "Food",
    topic: "Food",
    questions: [
      "What is {player}'s favorite food?",
      "What is the best restaurant in town?",
      "What is the most popular dish at the restaurant?",
    ],
  },
];
