import { loadDecks } from "./deck-store.js";
import { mountDecks } from "./decks-page.js";
import { mountPage } from "./page.js";
import { mountRound } from "./round-page.js";
import { SAMPLE_DECK } from "./sample-deck.js";
import { mountShared } from "./share-page.js";

/** Picks the page by address. */
export function mountApp(root: HTMLElement, win: Window & typeof globalThis): void {
  const query = new URLSearchParams(win.location.search);
  // A link opened in a tab already showing the app doesn't load the page again.
  win.addEventListener("hashchange", () => {
    if (win.location.hash) win.location.reload();
  });
  // Any `#` is a shared deck, so one cut inside `#deck=` still says it is damaged.
  if (win.location.hash) {
    mountShared(root, win);
  } else if (query.has("round")) {
    const id = query.get("deck");
    const deck =
      id === null ? SAMPLE_DECK : loadDecks(win)?.find((saved) => saved.id === id)?.cards;
    if (deck) mountRound(root, win, { deck });
    else mountDecks(root, win);
  } else if (query.has("decks")) {
    mountDecks(root, win);
  } else {
    // The tilt test keeps the main address until its live checks are recorded.
    mountPage(root, win);
  }
}
