import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, parseQuestionText, validateDeckInput } from "../src/decks/validate.js";

describe("validateDeckInput", () => {
  it("accepts a valid deck and trims everything", () => {
    const result = validateDeckInput({
      title: " Pets ",
      topic: " Other ",
      description: " All about pets. ",
      questions: [" What is {player}'s pet? ", "  "],
    });
    assert.deepEqual(result, {
      ok: true,
      value: { title: "Pets", topic: "Other", description: "All about pets.", questions: ["What is {player}'s pet?"] },
    });
  });

  it("treats a missing description as empty", () => {
    const result = validateDeckInput({ title: "Pets", topic: "Busted", questions: ["Q?"] });
    assert.ok(result.ok && result.value.description === "");
  });

  it("accepts every category and nothing else", () => {
    for (const topic of CATEGORIES) assert.equal(validateDeckInput({ title: "a", topic, questions: ["Q?"] }).ok, true);
    const result = validateDeckInput({ title: "a", topic: "Animals", questions: ["Q?"] });
    assert.deepEqual(result, { ok: false, errors: { topic: "Choose a category" } });
  });

  it("requires a title, a topic and at least one question", () => {
    const result = validateDeckInput({ title: "", topic: "", questions: ["   "] });
    assert.equal(result.ok, false);
    if (!result.ok) assert.deepEqual(Object.keys(result.errors).sort(), ["questions", "title", "topic"]);
  });

  it("enforces the length limits (title 60, description 120, question 200)", () => {
    const result = validateDeckInput({
      title: "t".repeat(61),
      topic: "Other",
      description: "d".repeat(121),
      questions: ["q".repeat(201)],
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.deepEqual(Object.keys(result.errors).sort(), ["description", "questions", "title"]);
  });

  it("rejects a body that isn't an object", () => {
    assert.equal(validateDeckInput(null).ok, false);
    assert.equal(validateDeckInput({ title: "a", topic: "Other", questions: "nope" }).ok, false);
  });
});

describe("parseQuestionText", () => {
  it("splits lines, trims, drops blanks, and strips leading numbers", () => {
    assert.deepEqual(parseQuestionText("1. What is {player}'s pet?\n\n  Fav food of {player}?  \r\n2) Third?"), [
      "What is {player}'s pet?",
      "Fav food of {player}?",
      "Third?",
    ]);
  });

  it("returns an empty list for blank text", () => {
    assert.deepEqual(parseQuestionText("  \n \n"), []);
  });
});
