import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeStorage } from "./fake-window.js";
import { openApp, play } from "./open-app.js";

const WORDS = ["Teapot", "Lighthouse", "Accordion", "Hedgehog", "Snorkel"];
const MARKUP = "<img src=x onerror=alert(1)>";
const KEY = "chin-up-decks";
const FARM = { id: "a", name: "Farm", cards: ["Cat", "Dog", "Horse", "Rabbit", "Goldfish"] };
const PETS = { id: "b", name: "Pets", cards: WORDS };

/** A phone that already has two decks. */
function twoDecks() {
  const storage = fakeStorage();
  storage.setItem(KEY, JSON.stringify([FARM, PETS]));
  const saved = () => JSON.parse(storage.getItem(KEY)!) as (typeof FARM)[];
  return { storage, saved };
}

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

  it("AC-2: the editor refuses a bad deck, keeps the typed text and saves nothing", () => {
    const storage = fakeStorage();
    const { root, el, write } = openApp("?decks", storage);
    write("Pets", "Cat\nDog");
    expect(root.dataset.screen).toBe("editor");
    expect(el("message").textContent).toBe("A deck needs at least 5 cards. This one has 2");
    expect(el<HTMLInputElement>("name").value).toBe("Pets");
    expect(el<HTMLTextAreaElement>("words").value).toBe("Cat\nDog");
    expect(storage.getItem(KEY)).toBeNull();
  });

  it("AC-6: edit one deck, copy another and delete the copy; only the edit remains", () => {
    const { storage, saved } = twoDecks();
    const app = openApp("?decks", storage);
    const { root, el } = app;
    expect(app.named("Animals").querySelector(".edit, .delete")).toBeNull();
    expect(app.named("Animals").querySelector(".copy")).not.toBeNull();

    app.press("Farm", "edit");
    expect(root.dataset.screen).toBe("editor");
    expect(el<HTMLInputElement>("name").value).toBe("Farm");
    expect(el<HTMLTextAreaElement>("words").value).toBe(FARM.cards.join("\n"));
    const edited = { id: "a", name: "Barn", cards: [...FARM.cards, "Goat"] };
    app.write(edited.name, edited.cards.join("\n"));
    expect(root.dataset.screen).toBe("decks");
    expect(saved()).toEqual([edited, PETS]);

    app.press("Pets", "copy");
    expect(saved()).toEqual([
      edited,
      PETS,
      { id: expect.any(String), name: "Pets copy", cards: WORDS },
    ]);
    expect(new Set(saved().map((deck) => deck.id)).size).toBe(3);

    const confirm = vi.fn<(question?: string) => boolean>(() => false);
    app.win.confirm = confirm;
    app.press("Pets copy", "delete");
    expect(confirm).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("Pets copy"));
    expect(saved()).toHaveLength(3);

    confirm.mockReturnValue(true);
    app.press("Pets copy", "delete");
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(saved()).toEqual([edited, PETS]);
    expect(app.named("Pets copy")).toBeUndefined();
    expect(app.named("Barn")).toBeDefined();
    expect(app.named("Pets")).toBeDefined();
  });

  it("AC-6: a deck deleted elsewhere while being edited is added again on save", () => {
    const { storage, saved } = twoDecks();
    const app = openApp("?decks", storage);
    app.press("Farm", "edit");
    storage.setItem(KEY, JSON.stringify([PETS]));
    app.write("Barn", FARM.cards.join("\n"));
    expect(saved()).toEqual([PETS, { id: expect.any(String), name: "Barn", cards: FARM.cards }]);
  });

  it.each(["copy", "delete"] as const)(
    "AC-6: a %s the phone refuses says so and changes nothing",
    (button) => {
      const { storage } = twoDecks();
      const stored = storage.getItem(KEY);
      storage.setItem = () => {
        throw new Error("QuotaExceededError");
      };
      const app = openApp("?decks", storage);
      app.win.confirm = () => true;
      app.press("Farm", button);
      expect(app.root.dataset.screen).toBe("decks");
      expect(app.el("message").textContent).toBe("Couldn't save on this phone");
      expect(storage.getItem(KEY)).toBe(stored);
      expect(app.named("Farm")).toBeDefined();
    },
  );

  it("AC-10: an upright window never turns the deck list or the editor", () => {
    const app = openApp("?decks", twoDecks().storage);
    const unturned = (screen: string) => {
      app.resize(390, 844);
      app.tilt(90, 0);
      app.tilt(140, 0);
      expect(app.root.dataset.screen).toBe(screen);
      expect(app.root.dataset.turn).toBeUndefined();
    };
    unturned("decks");
    app.el("new").click();
    unturned("editor");
    app.el("cancel").click();
    app.press("Farm", "edit");
    unturned("editor");
  });

  it("AC-3: a card of more than 20 characters is marked long on the word screen", async () => {
    const cards = ["x".repeat(21), "y ".repeat(30).trim(), "z".repeat(20), "🎉".repeat(20), "Cat"];
    const { storage, search } = saveAndReopen("Lengths", cards);
    const round = openApp(search, storage);
    round.el("start").click();
    await vi.advanceTimersByTimeAsync(4000);
    const seen: string[] = [];
    while (seen.length < cards.length) {
      const word = round.el("word").textContent!;
      seen.push(word);
      expect([word, round.el("word").hasAttribute("data-long")]).toEqual([
        word,
        Array.from(word).length > 20,
      ]);
      round.el("correct").click();
      await vi.advanceTimersByTimeAsync(700);
    }
    expect(seen.sort()).toEqual([...cards].sort());
  });

  it("AC-3: the countdown after a long card is not marked long", async () => {
    const cards = Array.from({ length: 5 }, (_, i) => `A very long card, number ${i}`);
    const { storage, search } = saveAndReopen("Long ones", cards);
    const round = openApp(search, storage);
    await play(round, 0);
    expect(round.el("word").hasAttribute("data-long")).toBe(true);
    round.hide();
    round.show();
    round.el("resume").click();
    expect(round.root.dataset.screen).toBe("countdown");
    expect(round.el("word").hasAttribute("data-long")).toBe(false);
  });

  it("AC-3: the ready and score screens link to the decks", async () => {
    const round = openApp("?round");
    const link = () => round.root.querySelector("a#to-decks");
    expect(link()?.textContent).toBe("Decks");
    expect(link()?.getAttribute("href")).toBe("?decks");

    await play(round, 1);
    expect(link()).toBeNull();

    await vi.advanceTimersByTimeAsync(61_000);
    expect(round.root.dataset.screen).toBe("score");
    expect(link()?.getAttribute("href")).toBe("?decks");
  });
});
