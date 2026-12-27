import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeStorage } from "./fake-window.js";
import { openApp, play } from "./open-app.js";

const KEY = "chin-up-decks";
const TYPED = "Cat\nDog\nHorse\nRabbit\nGoldfish";
const SAVED = JSON.stringify([{ id: "a", name: "Farm", cards: TYPED.split("\n") }]);
const WARNING = "This phone may delete decks if you don't open Chin Up for a week.";

/** A `navigator.storage` that answers both questions the same way. */
function answering(answer: () => Promise<boolean>) {
  return { persist: vi.fn(answer), persisted: vi.fn(answer) };
}
const warningOn = ({ root }: ReturnType<typeof openApp>) =>
  root.querySelector("#warning")?.textContent;
const settle = () => vi.advanceTimersByTimeAsync(0);

/** Storage that already holds `stored`, and refuses every write when `full`. */
function holding(stored: string, full = false) {
  const storage = fakeStorage();
  storage.setItem(KEY, stored);
  if (full) {
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
  }
  return storage;
}

describe("my-decks", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it.each([
    ["storage is full", holding(SAVED, true), SAVED, false],
    ["storage is blocked", "blocked" as const, null, true],
    ["the data is not JSON", holding("{oops"), "{oops", true],
    ["the data is not a list", holding('{"name":"Farm"}'), '{"name":"Farm"}', true],
    [
      "a saved deck has no cards",
      holding('[{"id":"a","name":"Farm"}]'),
      '[{"id":"a","name":"Farm"}]',
      true,
    ],
  ])(
    "AC-4: when %s, nothing is lost and the sample deck plays",
    async (_, storage, stored, unreadable) => {
      const app = openApp("?decks", storage);
      const { root, el } = app;
      expect(root.dataset.screen).toBe("decks");
      if (unreadable) {
        expect(el("message").textContent).toContain("Couldn't read the decks saved on this phone");
      }

      app.write("Pets", TYPED);
      expect(root.dataset.screen).toBe("editor");
      expect(el("message").textContent).toContain("Couldn't save on this phone");
      expect(el<HTMLInputElement>("name").value).toBe("Pets");
      expect(el<HTMLTextAreaElement>("words").value).toBe(TYPED);
      if (storage !== "blocked") expect(storage.getItem(KEY)).toBe(stored);

      el("cancel").click();
      const round = openApp(app.entry("Sample deck").search, storage);
      expect(await play(round, 1)).toHaveLength(1);
    },
  );

  it.each([
    ["agrees", () => answering(() => Promise.resolve(true)), ""],
    ["refuses", () => answering(() => Promise.resolve(false)), WARNING],
    ["rejects", () => answering(() => Promise.reject(new Error("no"))), WARNING],
    [
      "throws",
      () =>
        answering(() => {
          throw new Error("no");
        }),
      WARNING,
    ],
    ["has no persist methods", () => ({}), WARNING],
    ["has no storage manager", () => undefined, WARNING],
  ])(
    "AC-9: when the browser %s, the deck is saved and warned about as needed",
    async (_, make, warning) => {
      const storage = fakeStorage();
      const app = openApp("?decks", storage, make());
      app.write("Pets", TYPED);
      await settle();
      expect(app.root.dataset.screen).toBe("decks");
      expect(storage.getItem(KEY)).toContain("Pets");
      expect(warningOn(app)).toBe(warning);

      const reopened = openApp("?decks", storage, make());
      await settle();
      expect(warningOn(reopened)).toBe(warning);
    },
  );

  it("AC-9: each save and copy asks, after saving and inside the tap; opening only checks", async () => {
    const storage = fakeStorage();
    const stored: (string | null)[] = [];
    const manager = answering(() => Promise.resolve(true));
    manager.persist.mockImplementation(() => {
      stored.push(storage.getItem(KEY));
      return Promise.resolve(true);
    });
    const app = openApp("?decks", storage, manager);
    app.write("Pets", TYPED);
    // Nothing is awaited between the tap and these.
    expect(manager.persist).toHaveBeenCalledTimes(1);
    expect(stored[0]).toContain("Pets");
    await settle();

    app.press("Pets", "copy");
    expect(manager.persist).toHaveBeenCalledTimes(2);
    expect(stored[1]).toContain("Pets copy");
    await settle();

    manager.persisted.mockClear();
    openApp("?decks", storage, manager);
    await settle();
    expect(manager.persisted).toHaveBeenCalled();
    expect(manager.persist).toHaveBeenCalledTimes(2);
  });

  it("AC-9: with no decks of the player's own, there is no warning", async () => {
    const app = openApp(
      "?decks",
      fakeStorage(),
      answering(() => Promise.resolve(false)),
    );
    await settle();
    expect(warningOn(app)).toBe("");
  });
});
