import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { mountRound } from "../src/round-page.js";
import { fakeWindow } from "./fake-window.js";

const DECK = ["Apple", "Banana", "Cherry", "Damson", "Elder"];
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function mount(requestPermission?: () => Promise<string>) {
  const fake = fakeWindow(requestPermission);
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountRound(root, fake.win, { deck: DECK, random: () => 0 });
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const listed = () => Array.from(el("seen").children, (item) => item.textContent ?? "");
  // The phone on a forehead: upright, then tipped 50 degrees either way.
  const upright = () => fake.tilt(90, 0);
  const down = () => fake.tilt(140, 0);
  const up = () => fake.tilt(40, 0);
  return { ...fake, root, el, listed, upright, down, up };
}

/** A wake lock that is granted, and remembers what became of each lock. */
function grantedLock() {
  const releases: ReturnType<typeof vi.fn>[] = [];
  const request = vi.fn<(type: string) => Promise<{ release: () => Promise<void> }>>(() => {
    const release = vi.fn(() => Promise.resolve());
    releases.push(release);
    return Promise.resolve({ release });
  });
  return { request, releases };
}

/** A mounted round whose whole document is `documentElement`. */
function mountDocument(documentElement: object, requestPermission?: () => Promise<string>) {
  const page = mount(requestPermission);
  Object.assign(page.win.document, { documentElement });
  return page;
}

/** Plays a whole round with the buttons on a phone that will not stay awake. */
async function playsNormally({ root, el, listed }: ReturnType<typeof mount>) {
  await wait(3100);
  expect(root.dataset.screen).toBe("word");
  const word = el("word").textContent!;
  el("correct").click();
  expect(root.dataset.flash).toBe("green");
  await wait(700);
  expect(el("word").textContent).not.toBe(word);
  expect(root.textContent).not.toMatch(/error|wake|awake|refused|denied/i);
  await wait(61_000);
  expect(el("score").textContent).toContain("1 correct");
  expect(listed()).toHaveLength(2);
}

describe("play-round", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("AC-5: a tilt down then up records one correct and one pass", async () => {
    const { root, el, listed, upright, down, up } = mount();
    el("start").click();
    await wait(3100);

    const first = el("word").textContent!;
    upright();
    down();
    expect(root.dataset.flash).toBe("green");
    expect(el("status").textContent).toBe("Tilt on");
    await wait(700);
    const second = el("word").textContent!;
    // Not upright since the last answer, so this is not another one.
    up();
    expect(root.dataset.flash).toBeUndefined();
    upright();
    up();
    expect(root.dataset.flash).toBe("red");

    await wait(61_000);
    expect(el("score").textContent).toContain("1 correct");
    expect(listed()).toHaveLength(3);
    expect(listed()[0]).toBe(`${first} · Correct`);
    expect(listed()[1]).toBe(`${second} · Passed`);
    expect(listed()[2]).toContain("Time ran out");
  });

  it("AC-5: tilts during the countdown record nothing", async () => {
    const { root, el, listed, upright, down, up } = mount();
    el("start").click();
    await wait(500);
    expect(root.dataset.screen).toBe("countdown");
    for (const move of [upright, down, upright, up, upright]) move();
    expect(root.dataset.flash).toBeUndefined();
    await wait(2600);
    expect(root.dataset.screen).toBe("word");
    // Upright in the countdown does not count: it has to be upright again.
    down();
    expect(root.dataset.flash).toBeUndefined();
    upright();
    down();
    expect(root.dataset.flash).toBe("green");
    await wait(61_000);
    expect(listed()).toHaveLength(2);
  });

  it("AC-5: the countdown waits for permission, asked once in the Start tap", async () => {
    let grant!: (answer: string) => void;
    const ask = vi.fn(() => new Promise<string>((resolve) => (grant = resolve)));
    const { root, el, upright, down } = mount(ask);
    el("start").click();
    expect(ask).toHaveBeenCalledTimes(1);
    expect((el("start") as HTMLButtonElement).disabled).toBe(true);
    await wait(10_000);
    expect(root.dataset.screen).toBe("ready");
    grant("granted");
    await wait(100);
    expect(root.dataset.screen).toBe("countdown");

    await wait(3000);
    upright();
    await wait(61_000);
    el("again").click();
    await wait(3100);
    expect(ask).toHaveBeenCalledTimes(1);
    // A new round starts unarmed, even though the last one ended upright.
    down();
    expect(root.dataset.flash).toBeUndefined();
    upright();
    down();
    expect(root.dataset.flash).toBe("green");
  });

  it.each([
    ["rejects", () => Promise.reject(new Error("NotAllowedError"))],
    [
      "throws",
      () => {
        throw new Error("NotAllowedError");
      },
    ],
  ])("AC-7: the round plays normally when the wake lock request %s", async (_, refuse) => {
    const page = mount();
    const request = vi.fn(refuse);
    page.navigator.wakeLock = { request };
    page.el("start").click();
    expect(request).toHaveBeenCalledWith("screen");
    await playsNormally(page);
  });

  it("AC-7: the round plays normally on a phone with no wake lock", async () => {
    const page = mount();
    const lookedFor = vi.fn(() => undefined);
    Object.defineProperty(page.navigator, "wakeLock", { get: lookedFor });
    page.el("start").click();
    expect(lookedFor).toHaveBeenCalled();
    await playsNormally(page);
  });

  it("AC-7: a phone that allows it is kept awake from Start until the score", async () => {
    const page = mount();
    const { request, releases } = grantedLock();
    page.navigator.wakeLock = { request };
    page.el("start").click();
    // Asked inside the tap, before anything is awaited.
    expect(request).toHaveBeenCalledWith("screen");
    await wait(3100);
    expect(releases).toHaveLength(1);
    expect(releases[0]).not.toHaveBeenCalled();
    await wait(61_000);
    expect(page.root.dataset.screen).toBe("score");
    expect(releases[0]).toHaveBeenCalled();

    page.el("again").click();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("AC-7: Resume asks to stay awake again", async () => {
    const page = mount();
    const { request } = grantedLock();
    page.navigator.wakeLock = { request };
    page.el("start").click();
    await wait(3100);
    expect(request).toHaveBeenCalledTimes(1);
    page.hide();
    page.show();
    page.el("resume").click();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("AC-7: a lock that arrives after the score is released", async () => {
    const page = mount();
    const release = vi.fn(() => Promise.resolve());
    let grant!: (lock: { release: typeof release }) => void;
    const request = vi.fn(() => new Promise((resolve) => (grant = resolve)));
    page.navigator.wakeLock = { request };
    page.el("start").click();
    await wait(64_000);
    expect(page.root.dataset.screen).toBe("score");
    expect(request).toHaveBeenCalled();
    grant({ release });
    await wait(0);
    expect(release).toHaveBeenCalled();
  });

  it("AC-12: Start asks for full screen once, in the tap, after the tilt permission", async () => {
    const ask = vi.fn(() => new Promise<string>(() => {}));
    const requestFullscreen = vi.fn<(options?: unknown) => Promise<void>>(() => Promise.resolve());
    const documentElement = { requestFullscreen };
    const { el } = mountDocument(documentElement, ask);
    expect(requestFullscreen).not.toHaveBeenCalled(); // not before the tap
    el("start").click();
    el("start").click();
    // Permission is still unanswered and nothing was awaited, so this was in the tap.
    expect(requestFullscreen).toHaveBeenCalledExactlyOnceWith({ navigationUI: "hide" });
    expect(requestFullscreen.mock.contexts[0]).toBe(documentElement);
    expect(ask).toHaveBeenCalledBefore(requestFullscreen);
  });

  it("AC-12: Resume and Play again each ask for full screen once more, in the tap", async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve());
    const { el, hide, show } = mountDocument({ requestFullscreen });
    el("start").click();
    await wait(3100);
    hide();
    show();
    expect(requestFullscreen).toHaveBeenCalledTimes(1); // coming back is not a tap
    el("resume").click();
    expect(requestFullscreen).toHaveBeenCalledTimes(2);
    await wait(70_000);
    el("again").click();
    expect(requestFullscreen).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["rejects", () => Promise.reject(new TypeError("refused"))],
    [
      "throws",
      (): Promise<void> => {
        throw new TypeError("refused");
      },
    ],
  ])("AC-12: the round plays normally when the full screen request %s", async (_, refuse) => {
    // A click listener's error does not reach click(): the DOM reports it on the window.
    const errors = vi.fn();
    window.addEventListener("error", errors);
    onTestFinished(() => window.removeEventListener("error", errors));
    const requestFullscreen = vi.fn(refuse);
    const page = mountDocument({ requestFullscreen });
    page.el("start").click();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    await playsNormally(page);
    expect(errors).not.toHaveBeenCalled();
  });

  it("AC-12: the round plays normally in a browser with no full screen", async () => {
    const errors = vi.fn();
    window.addEventListener("error", errors);
    onTestFinished(() => window.removeEventListener("error", errors));
    const lookedFor = vi.fn(() => undefined);
    const page = mountDocument(Object.defineProperty({}, "requestFullscreen", { get: lookedFor }));
    page.el("start").click();
    expect(lookedFor).toHaveBeenCalled();
    await playsNormally(page);
    expect(errors).not.toHaveBeenCalled();
  });
});
