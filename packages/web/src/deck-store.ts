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

function write(win: Window, decks: SavedDeck[]): boolean {
  try {
    win.localStorage.setItem(KEY, JSON.stringify(decks));
    return true;
  } catch {
    return false;
  }
}

/**
 * Replaces the deck with this `id`, or adds one when there is none.
 * False, with nothing written, when the phone won't save.
 */
export function saveDeck(win: Window, deck: Deck, id?: string): boolean {
  // Read again, so a deck saved in another tab is kept.
  const decks = loadDecks(win);
  if (!decks) return false;
  const at = decks.findIndex((saved) => saved.id === id);
  // Not randomUUID, which is missing on an http address.
  const saved = {
    ...deck,
    id: id ?? Date.now().toString(36) + Math.random().toString(36).slice(2),
  };
  if (at < 0) decks.push(saved);
  else decks[at] = saved;
  return write(win, decks);
}

/** False, with nothing written, when the phone won't save. */
export function deleteDeck(win: Window, id: string): boolean {
  const decks = loadDecks(win);
  return (
    !!decks &&
    write(
      win,
      decks.filter((saved) => saved.id !== id),
    )
  );
}

// A browser without the feature, a throw and a rejection are all a no.
async function ask(win: Window, question: "persist" | "persisted"): Promise<boolean> {
  try {
    return await win.navigator.storage[question]();
  } catch {
    return false;
  }
}

/** Asks the browser to keep the saved data. Call it inside a tap. */
export const keepDecks = (win: Window) => ask(win, "persist");

/** Whether the browser has agreed to keep it, without asking. */
export const decksKept = (win: Window) => ask(win, "persisted");
