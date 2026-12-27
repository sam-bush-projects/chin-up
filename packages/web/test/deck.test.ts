import { describe, expect, it } from "vitest";
import { copyName, readDeck } from "../src/deck.js";

const cards = (count: number) => Array.from({ length: count }, (_, i) => `Card ${i + 1}`);
const FIVE = cards(5).join("\n");

describe("my-decks", () => {
  it("AC-1: pasted text is trimmed, in order, with blank lines and repeats dropped", () => {
    const text =
      "  Penguin \r\n\r\n\tIce  cream\t\r\n   \nPENGUIN\nKangaroo\nice  CREAM \nOctopus\n\nRocket\n";
    expect(readDeck("  Party  ", text)).toEqual({
      deck: { name: "Party", cards: ["Penguin", "Ice  cream", "Kangaroo", "Octopus", "Rocket"] },
    });
  });

  it.each([
    ["4 cards", "Pets", cards(4).join("\n"), "A deck needs at least 5 cards. This one has 4"],
    [
      "4 cards and a repeat",
      "Pets",
      `${cards(4).join("\n")}\ncard 1`,
      "A deck needs at least 5 cards. This one has 4",
    ],
    [
      "201 cards",
      "Pets",
      cards(201).join("\n"),
      "A deck can have at most 200 cards. This one has 201",
    ],
    ["an empty name", "   ", FIVE, "Give the deck a name"],
    ["a 41-character name", "n".repeat(41), FIVE, "The name is longer than 40 characters"],
    [
      "a 61-character line after a blank one",
      "Pets",
      `Cat\n\n${"x".repeat(61)}\n${FIVE}`,
      "Line 3 is longer than 60 characters",
    ],
  ])("AC-2: refuses %s", (_, name, text, problem) => {
    expect(readDeck(name, text)).toEqual({ problem });
  });

  it.each([
    ["5 cards", "Pets", cards(5)],
    ["200 cards", "Pets", cards(200)],
    ["a 40-character name", "🎉".repeat(40), cards(5)],
    ["a 60-character line", "Pets", [...cards(4), "x".repeat(60)]],
  ])("AC-2: accepts %s", (_, name, list) => {
    expect(readDeck(name, list.join("\n"))).toEqual({ deck: { name, cards: list } });
  });

  it.each([
    ["a short name", "Farm", "Farm copy"],
    ["a 35-character name, which just fits", "n".repeat(35), `${"n".repeat(35)} copy`],
    ["a 40-character name", "n".repeat(40), `${"n".repeat(35)} copy`],
    ["a name of 40 emoji", "🎉".repeat(40), `${"🎉".repeat(35)} copy`],
  ])("AC-6: a copy of %s is named within 40 characters", (_, name, copy) => {
    expect(copyName(name)).toBe(copy);
  });
});
