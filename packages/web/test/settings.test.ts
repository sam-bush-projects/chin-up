import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountRound } from "../src/round-page.js";
import { DEFAULTS, loadSettings, PASSES, saveSettings, TIMERS } from "../src/settings.js";
import { fakeStorage, fakeWindow } from "./fake-window.js";

const DECK = ["Apple", "Banana", "Cherry", "Damson", "Elder"];
const KEY = "chin-up-settings";
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

/** A window whose saved text is `saved`. */
function windowWith(saved: string) {
  const storage = fakeStorage();
  storage.setItem(KEY, saved);
  return fakeWindow(undefined, storage).win;
}

const blocked = () => {
  throw new Error("SecurityError");
};

/** A browser that blocks storage, in the two ways it can. */
const BLOCKED = [
  [
    "reading localStorage throws",
    (win: Window) => void Object.defineProperty(win, "localStorage", { get: blocked }),
  ],
  [
    "its methods throw",
    (win: Window) => void Object.assign(win.localStorage, { getItem: blocked, setItem: blocked }),
  ],
] as const;

const BAD = [
  ["not JSON", "{oops"],
  ["null", "null"],
  ["not an object", "90"],
  ["empty", "{}"],
  ["missing passes", '{"seconds":90}'],
  ["missing the timer", '{"passes":3}'],
  ["a timer that is not a choice", '{"seconds":45,"passes":3}'],
  ["a timer of the wrong type", '{"seconds":"90","passes":3}'],
  ["passes that are not a choice", '{"seconds":90,"passes":7}'],
  ["passes of null", '{"seconds":90,"passes":null}'],
] as const;

function mount(storage = fakeStorage(), before?: (win: Window) => void) {
  const fake = fakeWindow(undefined, storage);
  before?.(fake.win);
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountRound(root, fake.win, { deck: DECK, random: () => 0 });
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const select = (id: string) => root.querySelector<HTMLSelectElement>(`select#${id}`)!;
  const options = (id: string) => Array.from(select(id).options, (o) => o.textContent ?? "");
  const chosen = (id: string) => options(id)[select(id).selectedIndex];
  /** Picks the option whose text matches, as a player would. */
  const pick = (id: string, text: RegExp) => {
    const index = options(id).findIndex((option) => text.test(option));
    expect(index, `an option of #${id} matching ${text}`).toBeGreaterThanOrEqual(0);
    select(id).selectedIndex = index;
    select(id).dispatchEvent(new Event("input", { bubbles: true }));
    select(id).dispatchEvent(new Event("change", { bubbles: true }));
  };
  const start = async () => {
    el("start").click();
    await wait(3100);
    expect(root.dataset.screen).toBe("word");
  };
  return { ...fake, root, el, select, options, chosen, pick, start };
}

describe("play-round", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("AC-8: with 3 passes, a fourth leaves the word and shows No passes left", async () => {
    const page = mount();
    const { root, el, pick, start } = page;
    pick("passes", /3/);
    await start();
    expect(el("notice").closest("#bar")).not.toBeNull();
    for (let i = 0; i < 3; i++) {
      el("pass").click();
      expect(root.dataset.flash).toBe("red");
      expect(el("notice").textContent).toBe("");
      await wait(700);
      expect(el("notice").textContent).toBe("");
    }
    const word = el("word").textContent;
    el("pass").click();
    expect(el("notice").textContent).toBe("No passes left");
    expect(root.dataset.flash).toBeUndefined();
    await wait(700);
    expect(el("word").textContent).toBe(word);
    expect(el("notice").textContent).toBe("No passes left");

    el("correct").click();
    expect(root.dataset.flash).toBe("green");
    await wait(700);
    expect(el("word").textContent).not.toBe(word);
    expect(el("notice").textContent).toBe("");
  });

  it("AC-8: with passes set to none, the first pass shows No passes left", async () => {
    const { root, el, pick, start, tilt } = mount();
    pick("passes", /none/i);
    await start();
    const word = el("word").textContent;
    expect(el("notice").textContent).toBe("");
    // By tilt, the same as by button.
    tilt(90, 0);
    tilt(40, 0);
    expect(el("notice").textContent).toBe("No passes left");
    expect(root.dataset.flash).toBeUndefined();
    await wait(700);
    expect(el("word").textContent).toBe(word);
  });

  it("AC-8: with unlimited passes, every pass goes through with no notice", async () => {
    const { root, el, start } = mount();
    await start();
    for (let i = 0; i < 4; i++) {
      el("pass").click();
      expect(root.dataset.flash).toBe("red");
      expect(el("notice").textContent).toBe("");
      await wait(700);
    }
  });

  it("AC-9: the choices are 30 to 120 seconds and unlimited, 3 or no passes", () => {
    expect(TIMERS).toEqual([30, 60, 90, 120]);
    expect(PASSES).toEqual([Infinity, 3, 0]);
    expect(DEFAULTS).toEqual({ seconds: 60, passes: Infinity });
  });

  it("AC-9: every choice is loaded as it was saved", () => {
    const { win } = fakeWindow();
    for (const seconds of [30, 60, 90, 120]) {
      for (const passes of [Infinity, 3, 0]) {
        saveSettings(win, { seconds, passes });
        expect(loadSettings(win)).toEqual({ seconds, passes });
      }
    }
  });

  it("AC-9: unlimited passes are saved as a word", () => {
    const { win } = fakeWindow();
    saveSettings(win, { seconds: 90, passes: Infinity });
    const saved = JSON.parse(win.localStorage.getItem(KEY)!) as Record<string, unknown>;
    expect(saved.seconds).toBe(90);
    expect(saved.passes).toEqual(expect.any(String));
  });

  it("AC-9: good saved settings are used", () => {
    expect(loadSettings(windowWith('{"seconds":90,"passes":3}'))).toEqual({
      seconds: 90,
      passes: 3,
    });
  });

  it("AC-9: with nothing saved, the settings are 60 and unlimited", () => {
    expect(loadSettings(fakeWindow().win)).toEqual({ seconds: 60, passes: Infinity });
  });

  it.each(BAD)("AC-9: saved settings that are %s give 60 and unlimited", (_, saved) => {
    expect(loadSettings(windowWith(saved))).toEqual({ seconds: 60, passes: Infinity });
  });

  it.each(BLOCKED)("AC-9: when %s, loading and saving raise no error", (_, block) => {
    const { win } = fakeWindow();
    block(win);
    expect(loadSettings(win)).toEqual({ seconds: 60, passes: Infinity });
    expect(() => saveSettings(win, { seconds: 90, passes: 3 })).not.toThrow();
  });

  it("AC-9: the ready screen has two labelled settings, 60 and unlimited at first", () => {
    const { root, select, options, chosen } = mount();
    expect(root.dataset.screen).toBe("ready");
    expect(options("timer")).toHaveLength(4);
    expect(options("passes")).toHaveLength(3);
    expect(chosen("timer")).toMatch(/60/);
    expect(chosen("passes")).toMatch(/unlimited/i);
    for (const [id, name] of [
      ["timer", /time|second/i],
      ["passes", /pass/i],
    ] as const) {
      const label = select(id).closest("label") ?? root.querySelector(`label[for="${id}"]`);
      expect(label?.textContent).toMatch(name);
    }
  });

  it("AC-9: 90 seconds and 3 passes are still set when the page is reopened", async () => {
    const storage = fakeStorage();
    const first = mount(storage);
    first.pick("timer", /90/);
    first.pick("passes", /3/);
    // Saved at once, with no round played.
    const { chosen, el, start } = mount(storage);
    expect(chosen("timer")).toMatch(/90/);
    expect(chosen("passes")).toMatch(/3/);
    await start();
    expect(el("status").parentElement!.textContent).toContain("90 s");
  });

  it("AC-9: Play again keeps the settings", async () => {
    const { root, el, pick, start } = mount();
    pick("timer", /30/);
    pick("passes", /none/i);
    await start();
    expect(root.textContent).toContain("30 s");
    await wait(31_000);
    expect(root.dataset.screen).toBe("score");
    el("again").click();
    await wait(3100);
    expect(root.textContent).toContain("30 s");
    el("pass").click();
    expect(el("notice").textContent).toBe("No passes left");
  });

  it.each(BAD)("AC-9: the page opens on 60 and unlimited when saved %s", (_, saved) => {
    const storage = fakeStorage();
    storage.setItem(KEY, saved);
    const { chosen } = mount(storage);
    expect(chosen("timer")).toMatch(/60/);
    expect(chosen("passes")).toMatch(/unlimited/i);
  });

  it.each(BLOCKED)("AC-9: when %s, a change still applies to the round", async (_, block) => {
    const { root, el, chosen, pick, start } = mount(fakeStorage(), block);
    expect(chosen("timer")).toMatch(/60/);
    expect(chosen("passes")).toMatch(/unlimited/i);
    pick("timer", /90/);
    pick("passes", /none/i);
    await start();
    expect(root.textContent).toContain("90 s");
    el("pass").click();
    expect(el("notice").textContent).toBe("No passes left");
  });
});
