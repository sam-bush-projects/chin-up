import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeStorage } from "./fake-window.js";
import { openApp, play } from "./open-app.js";

const KEY = "chin-up-decks";
const TYPED = "Cat\nDog\nHorse\nRabbit\nGoldfish";
const SAVED = JSON.stringify([{ id: "a", name: "Farm", cards: TYPED.split("\n") }]);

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
});
