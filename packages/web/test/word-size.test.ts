import { describe, expect, it } from "vitest";
import { lineHeight, sizeWord } from "../src/word-size.js";

/** A fake font: every letter is 0.6 of the size wide at 100% width. */
const measure = (line: string, size: number, stretch: number) =>
  (Array.from(line).length * 0.6 * size * stretch) / 100;

interface Space {
  width: number;
  height: number;
}

const PHONE: Space = { width: 780, height: 260 };
const NARROW: Space = { width: 200, height: 600 };
const LONG_WORD = "Supercalifragilisticexpialidociousantidisestablishmentarians";
const CARDS = ["Penguin", "Riding a roller coaster", LONG_WORD, "a an ox to be or not", "Ox"];

/** Every way to break a card into lines between its words. */
function breaks([first, ...rest]: string[]): string[][] {
  return rest.reduce(
    (ways, word) =>
      ways.flatMap((lines) => [
        [...lines, word],
        [...lines.slice(0, -1), `${lines.at(-1)} ${word}`],
      ]),
    [[first!]],
  );
}

function fits(text: string, lines: string[], size: number, stretch: number, space: Space) {
  return (
    lines.length * size * lineHeight(text) <= space.height + 1e-9 &&
    lines.every((line) => measure(line, size, stretch) <= space.width + 1e-9)
  );
}

/** The card fits at the size returned, and no break of it fits at one pixel more. */
function expectLargest(text: string, space: Space) {
  const { size, lines, stretch } = sizeWord(text, space, measure);
  expect(lines.join(" ")).toBe(text);
  expect(stretch).toBeGreaterThanOrEqual(62);
  expect(stretch).toBeLessThanOrEqual(125);
  expect(Number.isInteger(size)).toBe(true);
  expect(fits(text, lines, size, stretch, space)).toBe(true);
  // 62% is the narrowest width, so a size that doesn't fit there fits at none.
  const bigger = breaks(text.split(" ")).filter((way) => fits(text, way, size + 1, 62, space));
  expect(bigger).toEqual([]);
  return { size, lines, stretch };
}

describe("look", () => {
  it("AC-1: each card fits at the size found, and not at one pixel more", () => {
    expect(CARDS[2]).toHaveLength(60);
    for (const space of [PHONE, NARROW]) {
      for (const card of CARDS) expectLargest(card, space);
    }
  });

  it("AC-1: a card of several words breaks between them to get bigger", () => {
    const { lines, size } = expectLargest("Riding a roller coaster", NARROW);
    expect(lines.length).toBeGreaterThan(1);
    expect(size).toBeGreaterThan(Math.floor(measureOneLine("Riding a roller coaster", NARROW)));
  });

  it("AC-1: one very long word gets smaller and stays whole", () => {
    const usual = expectLargest("Penguin", PHONE);
    const long = expectLargest(LONG_WORD, PHONE);
    expect(long.lines).toEqual([LONG_WORD]);
    expect(long.size).toBeLessThan(usual.size);
  });

  it("AC-1: letters outside plain ASCII get taller lines, and still fit", () => {
    expect(lineHeight("Penguin")).toBe(0.8);
    expect(lineHeight("ÉCLAIR")).toBeGreaterThan(1);
    // Height decides here, so taller lines mean a smaller size.
    const space = { width: 780, height: 120 };
    expect(expectLargest("ÉCLAIR", space).size).toBeLessThan(expectLargest("ECLAIR", space).size);
  });

  it("AC-1: characters that hang below the baseline get taller lines", () => {
    for (const card of ["Penguin", "Jumping"]) expect(lineHeight(card)).toBe(0.8);
    for (const mark of "Qq,;()[]{}@_|")
      expect(lineHeight(`Ox${mark}`), mark).toBeGreaterThanOrEqual(1.1);
  });
});

/** The size at which a card would fit on a single line. */
function measureOneLine(text: string, space: Space) {
  return space.width / measure(text, 1, 62);
}
