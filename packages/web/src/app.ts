import { loadDecks } from "./deck-store.js";
import { mountDecks } from "./decks-page.js";
import { mountPage } from "./page.js";
import { mountPrivacy } from "./privacy-page.js";
import { mountRound } from "./round-page.js";
import { mountShared } from "./share-page.js";
import { STARTER_DECKS } from "./starter-decks.js";
import { countVisit } from "./visits.js";

/** Stores the game for offline play. A browser that can't or won't plays online, with no message. */
async function storeForOffline(win: Window): Promise<void> {
  try {
    await win.navigator.serviceWorker.register("/sw.js");
  } catch {
    // No worker: no such feature, refused, or `vite dev`, which builds none.
  }
}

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
    const id = query.get("deck") ?? "animals";
    // Starter decks first: they play even when the saved decks can't be read.
    const deck =
      STARTER_DECKS.find((starter) => starter.id === id) ??
      loadDecks(win)?.find((saved) => saved.id === id);
    if (deck) mountRound(root, win, { deck: deck.cards, name: deck.name });
    else mountDecks(root, win);
  } else if (query.has("tilt")) {
    mountPage(root, win);
  } else if (query.has("privacy")) {
    mountPrivacy(root);
  } else {
    mountDecks(root, win);
    // Only the public site's deck list is counted, and only when the page opens on it.
    if (import.meta.env.MODE === "public") countVisit();
  }
  void storeForOffline(win);
}
