// =====================================================================
// data/decks.ts: the default decks (temporary in-memory data)
// =====================================================================
// For the check-in, decks live in a plain array in this file instead of
// PostgreSQL. Routes read from this array. Later you'll swap it for
// database queries, and the routes' responses shouldn't need to change.
// ---------------------------------------------------------------------


// 1. TYPES (from Part 4B of your proposal)
//    - Question: id, text, order
//    - Deck: id, title, topic, isDefault, ownerId (null for default decks),
//      questions (an array of Question)
//    Export them. Later you can move them into a shared file that the
//    frontend also uses.

type Question = {
  id: string;
  text: string;
  order: number;
};

export type Deck = {
  id: string;
  title: string;
  topic: string;
  isDefault: boolean;
  ownerId: string | null; // null for default decks
  questions: Question[];
};



// 2. THE DATA
//    - Export an array of Deck called `decks`.
//    - Make 2-3 default decks with DIFFERENT topics (e.g. "Movies",
//      "TV Shows", "Food") so the topic filter has something to filter.
//    - Give each deck 3-5 questions using the {player} placeholder,
//      e.g. "What is {player}'s favorite movie?"
//    - Use simple string ids ("movies", "1", ...). They end up in the URL
//      (/decks/:deckId).

export const decks: Deck[] = [
  {
    id: "movies",
    title: "Movies",
    topic: "Movies",
    isDefault: true,
    ownerId: null,
    questions: [
      { id: "1", text: "What is {player}'s favorite movie?", order: 1 },
      { id: "2", text: "Who is {player}'s favorite actor?", order: 2 },
      { id: "3", text: "What is the best movie of all time?", order: 3 },
    ],
  },
  {
    id: "tv-shows",
    title: "TV Shows",
    topic: "TV Shows",
    isDefault: true,
    ownerId: null,
    questions: [
      { id: "4", text: "What is {player}'s favorite TV show?", order: 1 },
      { id: "5", text: "Who is {player}'s favorite TV character?", order: 2 },
      { id: "6", text: "What is the best TV show of all time?", order: 3 },
    ],
  },
  {
    id: "food",
    title: "Food",
    topic: "Food",
    isDefault: true,
    ownerId: null,
    questions: [
      { id: "7", text: "What is {player}'s favorite food?", order: 1 },
      { id: "8", text: "What is the best restaurant in town?", order: 2 },
      { id: "9", text: "What is the most popular dish at the restaurant?", order: 3 },
    ],
  },
];
