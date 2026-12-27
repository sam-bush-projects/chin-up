import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeStorage } from "./fake-window.js";
import { openApp, play } from "./open-app.js";

const WORDS = ["Teapot", "Lighthouse", "Accordion", "Hedgehog", "Snorkel"];
const MARKUP = "<img src=x onerror=alert(1)>";

/** Writes a deck, then reopens the list on the same phone. */
function saveAndReopen(name: string, cards: string[]) {
  const storage = fakeStorage();
  openApp("?decks", storage).write(name, cards.join("\n"));
  const app = openApp("?decks", storage);
  return { storage, app, ...app.entry(name) };
}

describe("my-decks", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("AC-3: a saved deck is listed after reopening, and a round uses its words", async () => {
    const { storage, app, item, search } = saveAndReopen("Odd things", WORDS);
    expect(app.root.dataset.screen).toBe("decks");
    expect(item.textContent).toContain("Odd things");
    for (const word of WORDS) expect(item.querySelector("details")!.textContent).toContain(word);

    const words = await play(openApp(search, storage), WORDS.length);
    expect(words.sort()).toEqual([...WORDS].sort());
  });

  it("AC-5: a card that looks like HTML is listed and played as text", async () => {
    const cards = [MARKUP, ...WORDS.slice(1)];
    const { storage, item, search } = saveAndReopen("Tricks", cards);
    expect(item.querySelector("details")!.textContent).toContain(MARKUP);
    expect(document.querySelector("img")).toBeNull();

    const round = openApp(search, storage);
    const words = await play(round, cards.length);
    expect(words).toContain(MARKUP);
    expect(document.querySelector("img")).toBeNull();

    await vi.advanceTimersByTimeAsync(61_000);
    expect(round.root.dataset.screen).toBe("score");
    expect(round.el("seen").textContent).toContain(MARKUP);
    expect(document.querySelector("img")).toBeNull();
  });
});
