import { deckLink, isLong, shareLink } from "./deck-link.js";
import { copyName, readDeck } from "./deck.js";
import type { Deck } from "./deck.js";
import { decksKept, deleteDeck, keepDecks, loadDecks, saveDeck } from "./deck-store.js";
import type { SavedDeck } from "./deck-store.js";
import { el } from "./el.js";
import { STARTER_DECKS } from "./starter-decks.js";

export const REFUSED = "Couldn't save on this phone";
const UNREADABLE = "Couldn't read the decks saved on this phone";
const WARNING = "This phone may delete decks if you don't open Chin Up for a week.";

/** A deck just saved, and the answer to asking the browser to keep the decks. */
type Saved = { deck: Deck; kept: Promise<boolean> };

/** The deck list and the editor. Neither is ever turned. */
export function mountDecks(root: HTMLElement, win: Window, justSaved?: Saved): void {
  const show = (screen: string, ...children: Node[]) => {
    root.dataset.screen = screen;
    root.replaceChildren(...children);
  };

  // Card and deck text only ever goes in as text, never as HTML.
  const entry = ({ id, name, cards }: SavedDeck, ...more: Node[]) => {
    const play = el("a", "", "Play") as HTMLAnchorElement;
    play.className = "play";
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
      const deck = { name: copyName(name), cards };
      if (saveDeck(win, deck)) list("", { deck, kept: keepDecks(win) });
      else list(REFUSED);
    });

  // Packed as the list is drawn: the share sheet only opens inside the tap itself.
  const share = (deck: Deck) => {
    let link = "";
    const button = action("share", "Share", () => {
      const message = root.querySelector("#message")!;
      message.replaceChildren();
      void shareLink(win, deck.name, link).then((result) => {
        if (result === "copied") message.replaceChildren("Link copied");
        if (result === "failed") {
          const field = Object.assign(el("input", "link"), { readOnly: true, value: link });
          message.replaceChildren("Copy this link to send it", field);
        }
        if (!isLong(link)) return;
        message.append(el("span", "long-link", "This link is long. Some apps may cut it off."));
      });
    }) as HTMLButtonElement;
    button.disabled = true;
    void deckLink(win, deck).then((ready) => {
      link = ready;
      button.disabled = false;
    });
    return button;
  };

  // A link is a copy, so every save offers a new one.
  const backup = (deck: Deck) =>
    Object.assign(share(deck), {
      id: "backup",
      className: "",
      textContent: "Keep a backup link",
    });

  const saved = (deck: SavedDeck) =>
    entry(
      deck,
      share(deck),
      action("edit", "Edit", () => edit(deck)),
      copy(deck),
      action("delete", "Delete", () => {
        if (win.confirm(`Delete ${deck.name}?`)) list(deleteDeck(win, deck.id) ? "" : REFUSED);
      }),
    );

  const starter = (deck: SavedDeck) => entry(deck, copy(deck));

  /** `justSaved` is there only when the list is drawn straight after a save. */
  const list = (problem = "", justSaved?: Saved) => {
    const decks = loadDecks(win);
    const create = el("button", "new", "New deck");
    create.addEventListener("click", () => edit());
    const warning = el("p", "warning");
    if (decks?.length) {
      void (justSaved?.kept ?? decksKept(win)).then(
        (yes) => (warning.textContent = yes ? "" : WARNING),
      );
    }
    const privacy = el("a", "privacy", "Privacy");
    privacy.setAttribute("href", "?privacy");
    show(
      "decks",
      el("h1", "", "Chin ", el("b", "", "Up")),
      el("p", "message", [problem, decks ? "" : UNREADABLE].filter(Boolean).join(". ")),
      warning,
      create,
      ...(justSaved ? [backup(justSaved.deck)] : []),
      el("ul", "decks", ...(decks ?? []).map(saved), ...STARTER_DECKS.map(starter)),
      privacy,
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
      else if (saveDeck(win, read.deck, deck?.id)) {
        list("", { deck: read.deck, kept: keepDecks(win) });
      } else message.textContent = REFUSED;
    });
    show(
      "editor",
      el("header", "bar", cancel, save),
      message,
      el("label", "", "Name", name),
      el("label", "", "Words, one to a line", words),
    );
  };

  list("", justSaved);
}
