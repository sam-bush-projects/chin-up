import { readDeck } from "./deck.js";
import { loadDecks, saveDeck } from "./deck-store.js";
import { el } from "./el.js";
import { SAMPLE_DECK } from "./sample-deck.js";

/** The deck list and the editor. Neither is ever turned. */
export function mountDecks(root: HTMLElement, win: Window): void {
  const show = (screen: string, ...children: Node[]) => {
    root.dataset.screen = screen;
    root.replaceChildren(...children);
  };

  // Card and deck text only ever goes in as text, never as HTML.
  const entry = (name: string, cards: readonly string[], address: string) => {
    const play = el("a", "", "Play") as HTMLAnchorElement;
    play.setAttribute("href", address);
    const words = el("ul", "", ...cards.map((card) => el("li", "", card)));
    const details = el("details", "", el("summary", "", `${cards.length} cards`), words);
    return el("li", "", el("h2", "", name), play, details);
  };

  const list = () => {
    const decks = loadDecks(win);
    const create = el("button", "new", "New deck");
    create.addEventListener("click", edit);
    const items = (decks ?? []).map(({ id, name, cards }) =>
      entry(name, cards, `?round&deck=${encodeURIComponent(id)}`),
    );
    show(
      "decks",
      el("h1", "", "Decks"),
      el("p", "message", decks ? "" : "Couldn't read the decks saved on this phone"),
      create,
      el("ul", "decks", ...items, entry("Sample deck", SAMPLE_DECK, "?round")),
    );
  };

  const edit = () => {
    const cancel = el("button", "cancel", "Cancel");
    const save = el("button", "save", "Save");
    const message = el("p", "message");
    const name = el("input", "name") as HTMLInputElement;
    const words = el("textarea", "words") as HTMLTextAreaElement;
    cancel.addEventListener("click", list);
    save.addEventListener("click", () => {
      const read = readDeck(name.value, words.value);
      if ("problem" in read) message.textContent = read.problem;
      else if (saveDeck(win, read.deck)) list();
      else message.textContent = "Couldn't save on this phone";
    });
    show(
      "editor",
      el("header", "bar", cancel, save),
      message,
      el("label", "", "Name", name),
      el("label", "", "Words, one to a line", words),
    );
  };

  list();
}
