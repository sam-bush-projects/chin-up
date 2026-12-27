import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountRound } from "../src/round-page.js";
import { fakeWindow } from "./fake-window.js";

const DECK = ["Apple", "Banana", "Cherry", "Damson", "Elder"];
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function mount() {
  const fake = fakeWindow();
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountRound(root, fake.win, { deck: DECK, random: () => 0 });
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const listed = () => Array.from(el("seen").children, (item) => item.textContent ?? "");
  return { ...fake, root, el, listed };
}

describe("play-round", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("AC-4: a round played with the buttons lists each word with its mark", async () => {
    const { root, el, listed } = mount();
    expect(root.dataset.screen).toBe("ready");
    expect(el("start").textContent).toBe("Start");
    el("start").click();
    await wait(1000);
    expect(root.dataset.screen).toBe("countdown");
    // The buttons may not be on the countdown screen at all.
    root.querySelector<HTMLElement>("#correct")?.click();
    root.querySelector<HTMLElement>("#pass")?.click();
    expect(root.dataset.flash).toBeUndefined();
    await wait(2100);
    expect(root.dataset.screen).toBe("word");

    const [correct, pass] = [el("correct"), el("pass")];
    const words: string[] = [];
    for (const [button, colour] of [
      [correct, "green"],
      [correct, "green"],
      [pass, "red"],
    ] as const) {
      words.push(el("word").textContent!);
      button.click();
      expect(root.dataset.flash).toBe(colour);
      await wait(500);
      expect(root.dataset.flash).toBe(colour);
      await wait(200);
      expect(root.dataset.flash).toBeUndefined();
    }
    words.push(el("word").textContent!);
    expect(el("correct")).toBe(correct);
    expect(el("pass")).toBe(pass);
    expect(new Set(words).size).toBe(4);

    await wait(61_000);
    expect(root.dataset.screen).toBe("score");
    expect(el("score").textContent).toContain("2 correct");
    const marks = ["Correct", "Correct", "Passed", "Time ran out"];
    expect(listed()).toHaveLength(4);
    listed().forEach((text, i) => {
      expect(text).toContain(words[i]);
      expect(text).toContain(marks[i]);
    });

    el("again").click();
    await wait(100);
    expect(root.dataset.screen).toBe("countdown");
    expect(root.dataset.flash).toBeUndefined();
    await wait(64_000);
    expect(el("score").textContent).toContain("0 correct");
    expect(listed()).toHaveLength(1);
    expect(listed()[0]).toContain("Time ran out");
  });

  it("AC-6: hiding the page stops the clock until Resume is tapped", async () => {
    const { root, el, hide, show } = mount();
    el("start").click();
    await wait(23_000);
    const word = el("word").textContent;
    expect(root.textContent).toContain("40 s");

    hide();
    expect(root.dataset.screen).toBe("paused");
    expect(root.dataset.turn).toBe("cw");
    expect(Array.from(root.querySelectorAll("button"), (button) => button.id)).toEqual(["resume"]);
    await wait(30_000);
    show();
    await wait(5000);
    // Coming back never resumes by itself.
    expect(root.dataset.screen).toBe("paused");

    el("resume").click();
    await wait(100);
    expect(root.dataset.screen).toBe("countdown");
    await wait(3000);
    expect(root.dataset.screen).toBe("word");
    expect(el("word").textContent).toBe(word);
    expect(root.textContent).toContain("40 s");
  });

  it("AC-6: a round started on a hidden page waits for Resume", async () => {
    const { root, el, hide } = mount();
    hide();
    el("start").click();
    await wait(10_000);
    expect(root.dataset.screen).toBe("paused");
    expect(el("resume")).not.toBeNull();
  });

  it("AC-11: in an upright window every screen but ready is turned sideways", async () => {
    const { root, el, resize } = mount();
    resize(390, 844);
    expect(root.dataset.screen).toBe("ready");
    expect(root.dataset.turn).toBeUndefined();

    el("start").click();
    await wait(100);
    expect(root.dataset.screen).toBe("countdown");
    expect(root.dataset.turn).toBe("cw");
    await wait(3000);
    expect(root.dataset.screen).toBe("word");
    expect(root.dataset.turn).toBe("cw");
    await wait(61_000);
    expect(root.dataset.screen).toBe("score");
    expect(root.dataset.turn).toBe("cw");

    // A window that is already wide is left alone.
    resize(844, 390);
    expect(root.dataset.turn).toBe("none");
    resize(390, 844);
    expect(root.dataset.turn).toBe("cw");
  });

  it("AC-11: the page turns the way the phone is held, on every sideways screen", async () => {
    const { root, el, tilt } = mount();
    el("start").click();
    await wait(100);
    tilt(0, 60); // held with the right edge down
    expect(root.dataset.screen).toBe("countdown");
    expect(root.dataset.turn).toBe("ccw");
    await wait(3000);
    tilt(0, -60);
    expect(root.dataset.turn).toBe("cw");
    await wait(61_000);
    expect(root.dataset.screen).toBe("score");
    tilt(0, 60);
    expect(root.dataset.turn).toBe("ccw");
  });
});
