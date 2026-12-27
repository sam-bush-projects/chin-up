/** A deck from a link: look first, then save or not. Never turned. */
import { unpackDeck } from "./deck-link.js";
import type { Deck } from "./deck.js";
import { keepDecks, saveDeck } from "./deck-store.js";
import { mountDecks, REFUSED } from "./decks-page.js";
import { el } from "./el.js";

const DAMAGED = "This link is damaged or incomplete. Ask for a new one.";

export function mountShared(root: HTMLElement, win: Window): void {
  root.dataset.screen = "shared";

  const leave = (justSaved?: Parameters<typeof mountDecks>[2]) => {
    // The deck data leaves the address bar.
    win.history.replaceState(null, "", "?decks");
    mountDecks(root, win, justSaved);
  };

  const preview = (deck: Deck) => {
    const message = el("p", "message");
    const save = el("button", "save", "Save");
    const discard = el("button", "discard", "Don't save");
    save.addEventListener("click", () => {
      if (saveDeck(win, deck)) leave({ deck, kept: keepDecks(win) });
      else message.textContent = REFUSED;
    });
    discard.addEventListener("click", () => leave());
    root.replaceChildren(
      el("header", "bar", discard, save),
      message,
      el("h1", "", deck.name),
      el("p", "", `${deck.cards.length} cards`),
      // Card and deck text only ever goes in as text, never as HTML.
      el("ul", "cards", ...deck.cards.map((card) => el("li", "", card))),
    );
  };

  const damaged = () => {
    const decks = el("a", "", "Decks");
    decks.setAttribute("href", "?decks");
    root.replaceChildren(el("p", "message", DAMAGED), decks);
  };

  const packed = new URLSearchParams(win.location.hash.slice(1)).get("deck") ?? "";
  void unpackDeck(packed).then((deck) => (deck ? preview(deck) : damaged()));
}
