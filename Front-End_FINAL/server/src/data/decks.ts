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

// 2. THE DATA
//    - Export an array of Deck called `decks`.
//    - Make 2-3 default decks with DIFFERENT topics (e.g. "Movies",
//      "TV Shows", "Food") so the topic filter has something to filter.
//    - Give each deck 3-5 questions using the {player} placeholder,
//      e.g. "What is {player}'s favorite movie?"
//    - Use simple string ids ("movies", "1", ...). They end up in the URL
//      (/decks/:deckId).
