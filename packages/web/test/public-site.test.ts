import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { packDeck } from "../src/deck-link.js";
import { STARTER_DECKS } from "../src/starter-decks.js";
import { openApp } from "./open-app.js";

/** The page at this address: which screen, its text, and the deck names on it. */
function listAt(address: string) {
  const { root } = openApp(address);
  return {
    screen: root.dataset.screen,
    newDeck: root.querySelector("#new")?.textContent,
    decks: Array.from(root.querySelectorAll("#decks h2"), (name) => name.textContent),
    text: root.textContent,
  };
}

describe("public-site", () => {
  it("AC-1: the main address shows the deck list, the same page as ?decks", () => {
    const main = listAt("/");
    expect(main.screen).toBe("decks");
    expect(main.newDeck).toBe("New deck");
    expect(main.decks).toEqual(STARTER_DECKS.map((deck) => deck.name));
    expect(main).toEqual(listAt("/?decks"));
  });

  it("AC-2: the page's title is Chin Up", () => {
    const html = readFileSync(join(import.meta.dirname, "../index.html"), "utf8");
    // Without the stylesheet links, which happy-dom tries to load.
    const page = new DOMParser().parseFromString(html.replace(/<link[^>]*>/g, ""), "text/html");
    expect(page.head.querySelector("title")?.textContent).toBe("Chin Up");
  });

  it("AC-3: ?tilt shows the tilt test", () => {
    const { el } = openApp("/?tilt");
    expect(el("status")?.textContent).toBe("Tap Start to use tilt");
    expect(el("angle")?.textContent).toBe("Angle: none");
  });

  it("AC-3: ?round shows the round, ready to start", () => {
    const { root, el } = openApp("/?round");
    expect(root.dataset.screen).toBe("ready");
    expect(el("start")).not.toBeNull();
  });

  it("AC-3: a shared deck link shows the preview", async () => {
    const deck = { name: "Barn", cards: ["Cat", "Dog", "Horse", "Rabbit", "Goat"] };
    const { root, el } = openApp(`/?decks#deck=${await packDeck(deck)}`);
    await vi.waitFor(() => expect(el("save")).not.toBeNull());
    expect(root.dataset.screen).toBe("shared");
    for (const text of [deck.name, ...deck.cards]) expect(root.textContent).toContain(text);
  });
});
