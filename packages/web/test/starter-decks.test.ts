import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readDeck } from "../src/deck.js";
import { STARTER_DECKS } from "../src/starter-decks.js";
import { fakeStorage } from "./fake-window.js";
import { openApp, play } from "./open-app.js";

const KEY = "chin-up-decks";
const NAMES = ["Animals", "Food", "Jobs", "Places", "Act it out"];
const IDS = ["animals", "food", "jobs", "places", "act-it-out"];

const listed = ({ el }: ReturnType<typeof openApp>) =>
  Array.from(el("decks").querySelectorAll("h2"), (title) => title.textContent);
const buttons = (item: Element) =>
  Array.from(item.querySelectorAll("button"), (button) => button.textContent);

describe("my-decks", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("AC-7: there are five starter decks, in order", () => {
    expect(STARTER_DECKS.map(({ id, name }) => [id, name])).toEqual(
      IDS.map((id, i) => [id, NAMES[i]]),
    );
  });

  it.each(STARTER_DECKS)(
    "AC-7: $name passes the deck rules as written, with 45 to 60 cards",
    ({ name, cards }) => {
      // Equal to what went in: nothing refused, trimmed or dropped as a repeat.
      expect(readDeck(name, cards.join("\n"))).toEqual({ deck: { name, cards } });
      expect(cards.length).toBeGreaterThanOrEqual(45);
      expect(cards.length).toBeLessThanOrEqual(60);
    },
  );

  it.each(STARTER_DECKS)(
    "AC-8: $name can be played, with only its words, and copied but not edited or deleted",
    async ({ id, name, cards }) => {
      const storage = fakeStorage();
      const app = openApp("?decks", storage);
      expect(listed(app)).toEqual(NAMES);
      expect(buttons(app.named(name))).toEqual(["Copy"]);
      const search = app.named(name).querySelector("a")!.getAttribute("href")!;
      expect(search).toBe(`?round&deck=${id}`);

      const words = await play(openApp(search, storage), cards.length);
      expect(words.sort()).toEqual([...cards].sort());
    },
  );

  it.each(STARTER_DECKS)(
    "AC-8: copying $name saves an ordinary deck and leaves the starter deck",
    ({ name, cards }) => {
      const storage = fakeStorage();
      const app = openApp("?decks", storage);
      app.press(name, "copy");
      expect(JSON.parse(storage.getItem(KEY)!)).toEqual([
        { id: expect.any(String), name: `${name} copy`, cards },
      ]);
      // The player's decks come first.
      expect(listed(app)).toEqual([`${name} copy`, ...NAMES]);
      expect(buttons(app.named(`${name} copy`))).toEqual(["Share", "Edit", "Copy", "Delete"]);
      expect(buttons(app.named(name))).toEqual(["Copy"]);
      expect(app.el("backup").textContent).toBe("Keep a backup link");
    },
  );

  it("AC-8: a plain round address plays Animals", async () => {
    const words = await play(openApp("?round"), 10);
    expect(words).toHaveLength(10);
    expect(STARTER_DECKS[0]!.cards).toEqual(expect.arrayContaining(words));
  });

  it.each(STARTER_DECKS)(
    "AC-8: $name still plays when saved data is unreadable",
    async ({ id, cards }) => {
      const storage = fakeStorage();
      storage.setItem(KEY, "{oops");
      const round = openApp(`?round&deck=${id}`, storage);
      const words = await play(round, 3);
      expect(words).toHaveLength(3);
      expect(cards).toEqual(expect.arrayContaining(words));
      expect(storage.getItem(KEY)).toBe("{oops");
    },
  );

  it("AC-4: copying a starter deck when saved data is unreadable says it wasn't saved", () => {
    const storage = fakeStorage();
    storage.setItem(KEY, "{oops");
    const app = openApp("?decks", storage);
    app.press("Animals", "copy");
    expect(app.el("message").textContent).toContain("Couldn't save on this phone");
    expect(app.el("message").textContent).toContain("Couldn't read the decks saved on this phone");
    expect(storage.getItem(KEY)).toBe("{oops");
    expect(listed(app)).toEqual(NAMES);
  });
});
