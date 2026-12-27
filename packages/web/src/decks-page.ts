import { copyName, readDeck } from "./deck.js";
import { decksKept, deleteDeck, keepDecks, loadDecks, saveDeck } from "./deck-store.js";
import type { SavedDeck } from "./deck-store.js";
import { el } from "./el.js";
import { STARTER_DECKS } from "./starter-decks.js";

const REFUSED = "Couldn't save on this phone";
const UNREADABLE = "Couldn't read the decks saved on this phone";
const WARNING = "This phone may delete decks if you don't open Chin Up for a week.";

/** The deck list and the editor. Neither is ever turned. */
export function mountDecks(root: HTMLElement, win: Window): void {
  const show = (screen: string, ...children: Node[]) => {
    root.dataset.screen = screen;
    root.replaceChildren(...children);
  };

  // Card and deck text only ever goes in as text, never as HTML.
  const entry = ({ id, name, cards }: SavedDeck, ...more: Node[]) => {
    const play = el("a", "", "Play") as HTMLAnchorElement;
    play.setAttribute("href", `?round&deck=${encodeURIComponent(id)}`);
    const words = el("ul", "", ...cards.map((card) => el("li", "", card)));
    const details = el("details", "", el("summary", "", `${cards.length} cards`), words);
    const actions = el("div", "", play, ...more);
    actions.className = "actions";
    return el("li", "", el("h2", "", name), actions, details);
  };

  const action = (name: string, label: string, tap: () => void) => {
    const button = el("button", "", label);
    button.className = name;
    button.addEventListener("click", tap);
    return button;
  };

  const copy = ({ name, cards }: SavedDeck) =>
    action("copy", "Copy", () => {
      if (saveDeck(win, { name: copyName(name), cards })) list("", keepDecks(win));
      else list(REFUSED);
    });

  const saved = (deck: SavedDeck) =>
    entry(
      deck,
      action("edit", "Edit", () => edit(deck)),
      copy(deck),
      action("delete", "Delete", () => {
        if (win.confirm(`Delete ${deck.name}?`)) list(deleteDeck(win, deck.id) ? "" : REFUSED);
      }),
    );

  const starter = (deck: SavedDeck) => entry(deck, copy(deck));

  /** `kept` is the answer to a save that has just asked the browser to keep the decks. */
  const list = (problem = "", kept?: Promise<boolean>) => {
    const decks = loadDecks(win);
    const create = el("button", "new", "New deck");
    create.addEventListener("click", () => edit());
    const warning = el("p", "warning");
    if (decks?.length) {
      void (kept ?? decksKept(win)).then((yes) => (warning.textContent = yes ? "" : WARNING));
    }
    show(
      "decks",
      el("h1", "", "Decks"),
      el("p", "message", [problem, decks ? "" : UNREADABLE].filter(Boolean).join(". ")),
      warning,
      create,
      el("ul", "decks", ...(decks ?? []).map(saved), ...STARTER_DECKS.map(starter)),
    );
  };

  const edit = (deck?: SavedDeck) => {
    const cancel = el("button", "cancel", "Cancel");
    const save = el("button", "save", "Save");
    const message = el("p", "message");
    const name = el("input", "name") as HTMLInputElement;
    const words = el("textarea", "words") as HTMLTextAreaElement;
    name.value = deck?.name ?? "";
    words.value = deck?.cards.join("\n") ?? "";
    cancel.addEventListener("click", () => list());
    save.addEventListener("click", () => {
      const read = readDeck(name.value, words.value);
      if ("problem" in read) message.textContent = read.problem;
      else if (saveDeck(win, read.deck, deck?.id)) list("", keepDecks(win));
      else message.textContent = REFUSED;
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
