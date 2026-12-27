/** The player's decks, saved on the phone. */
import type { Deck } from "./deck.js";

export type SavedDeck = Deck & { id: string };

const KEY = "chin-up-decks";

function isDeck(value: unknown): value is SavedDeck {
  const { id, name, cards } = (value ?? {}) as Partial<SavedDeck>;
  return (
    typeof id === "string" &&
    typeof name === "string" &&
    Array.isArray(cards) &&
    cards.length > 0 &&
    cards.every((card) => typeof card === "string")
  );
}

/** `null` when the saved data can't be read. It is left as it is. */
export function loadDecks(win: Window): SavedDeck[] | null {
  try {
    const text = win.localStorage.getItem(KEY);
    if (text === null) return [];
    const saved: unknown = JSON.parse(text);
    if (Array.isArray(saved) && saved.every(isDeck)) return saved;
  } catch {
    // Blocked storage, or text that is not JSON.
  }
  return null;
}

/** False, with nothing written, when the phone won't save. */
export function saveDeck(win: Window, deck: Deck): boolean {
  // Read again, so a deck saved in another tab is kept.
  const decks = loadDecks(win);
  if (!decks) return false;
  // Not randomUUID, which is missing on an http address.
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
  try {
    win.localStorage.setItem(KEY, JSON.stringify([...decks, { ...deck, id }]));
    return true;
  } catch {
    return false;
  }
}
