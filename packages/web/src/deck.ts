/** Deck rules. No DOM. */
export type Deck = { name: string; cards: string[] };

const MAX_NAME = 40;
const MAX_CARD = 60;
const MIN_CARDS = 5;
const MAX_CARDS = 200;

// Counted in characters, so an emoji isn't two.
const length = (text: string) => Array.from(text).length;

/** `<name> copy`, the name cut short if the two don't fit. */
export function copyName(name: string): string {
  const suffix = " copy";
  return (
    Array.from(name)
      .slice(0, MAX_NAME - suffix.length)
      .join("") + suffix
  );
}

/** A deck from what was typed, one card to a line, or the rule it breaks. */
export function readDeck(name: string, text: string): { deck: Deck } | { problem: string } {
  const title = name.trim();
  if (!title) return { problem: "Give the deck a name" };
  if (length(title) > MAX_NAME) {
    return { problem: `The name is longer than ${MAX_NAME} characters` };
  }
  const lines = text.split("\n").map((line) => line.trim());
  const long = lines.findIndex((line) => length(line) > MAX_CARD);
  if (long >= 0) return { problem: `Line ${long + 1} is longer than ${MAX_CARD} characters` };
  // Keyed without capitals; the first spelling wins.
  const unique = new Map<string, string>();
  for (const line of lines) {
    const key = line.toLowerCase();
    if (line && !unique.has(key)) unique.set(key, line);
  }
  const cards = [...unique.values()];
  if (cards.length < MIN_CARDS) {
    return { problem: `A deck needs at least ${MIN_CARDS} cards. This one has ${cards.length}` };
  }
  if (cards.length > MAX_CARDS) {
    return { problem: `A deck can have at most ${MAX_CARDS} cards. This one has ${cards.length}` };
  }
  return { deck: { name: title, cards } };
}
