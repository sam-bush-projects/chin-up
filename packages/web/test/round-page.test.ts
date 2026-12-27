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
  return { root, el, listed };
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
});
