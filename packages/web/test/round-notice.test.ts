import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountRound } from "../src/round-page.js";
import { fakeWindow } from "./fake-window.js";

const DECK = ["Apple", "Banana", "Cherry", "Damson", "Elder"];
const TAPS = ["Start", "Resume", "Play again"] as const;
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const granted = () => Promise.resolve();

type Phone = {
  /** Missing on an iPhone, which has no full screen for pages. */
  requestFullscreen?: ((options?: unknown) => Promise<void>) | undefined;
  /** The page is in full screen already. */
  inFullScreen?: boolean;
  /** `navigator.standalone`, which an iPhone's Home Screen app sets. */
  standalone?: boolean;
  /** The one `display-mode` that matches. */
  displayMode?: "browser" | "standalone" | "fullscreen";
  requestPermission?: () => Promise<string>;
};

function mount({
  requestFullscreen,
  inFullScreen = false,
  standalone = false,
  displayMode = "browser",
  requestPermission,
}: Phone) {
  const fake = fakeWindow(requestPermission);
  const documentElement = requestFullscreen ? { requestFullscreen } : {};
  Object.assign(fake.win.document, {
    documentElement,
    fullscreenElement: inFullScreen ? documentElement : null,
  });
  Object.assign(fake.navigator, { standalone });
  Object.assign(fake.win, {
    matchMedia: (query: string) => ({ matches: query === `(display-mode: ${displayMode})` }),
  });
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountRound(root, fake.win, { deck: DECK, random: () => 0 });
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  return { ...fake, root, el };
}

type Page = ReturnType<typeof mount>;

/** Gets to the screen with this button, then taps it. */
async function tap({ el, hide, show }: Page, button: (typeof TAPS)[number]) {
  el("start").click();
  if (button === "Resume") {
    // Long enough for either countdown.
    await wait(6100);
    hide();
    show();
    el("resume").click();
  }
  if (button === "Play again") {
    await wait(70_000);
    el("again").click();
  }
  await wait(0);
}

/** The countdown has just begun: it starts at `seconds`, and the word shows when they are up. */
async function countsDownFrom({ root, el }: Page, seconds: number) {
  expect(root.dataset.screen).toBe("countdown");
  expect(el("word").textContent).toBe(String(seconds));
  await wait(seconds * 1000 - 100);
  expect(root.dataset.screen).toBe("countdown");
  expect(el("word").textContent).toBe("1");
  await wait(100);
  expect(root.dataset.screen).toBe("word");
  expect(DECK).toContain(el("word").textContent);
}

describe("play-round", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it.each(TAPS)("AC-13: %s taking the page into full screen counts down from 6", async (button) => {
    const page = mount({ requestFullscreen: vi.fn(granted) });
    await tap(page, button);
    await countsDownFrom(page, 6);
  });

  it.each(TAPS)("AC-13: %s in a page already in full screen counts down from 3", async (button) => {
    const page = mount({ requestFullscreen: vi.fn(granted), inFullScreen: true });
    await tap(page, button);
    await countsDownFrom(page, 3);
  });

  it.each(TAPS)("AC-13: %s in a browser with no full screen counts down from 3", async (button) => {
    const page = mount({});
    await tap(page, button);
    await countsDownFrom(page, 3);
  });

  it.each(TAPS)("AC-13: %s with full screen refused at once counts down from 3", async (button) => {
    const requestFullscreen = vi.fn((): Promise<void> => {
      throw new TypeError("refused");
    });
    const page = mount({ requestFullscreen });
    await tap(page, button);
    expect(requestFullscreen).toHaveBeenCalled();
    await countsDownFrom(page, 3);
  });

  it("AC-13: a refusal that arrives before the countdown begins leaves it at 3", async () => {
    let grant!: (answer: string) => void;
    const page = mount({
      requestFullscreen: () => Promise.reject(new TypeError("refused")),
      requestPermission: () => new Promise<string>((resolve) => (grant = resolve)),
    });
    page.el("start").click();
    await wait(1000);
    expect(page.root.dataset.screen).toBe("ready");
    grant("granted");
    await wait(0);
    await countsDownFrom(page, 3);
  });

  it("AC-13: a refusal that arrives after the countdown begins leaves it at 6", async () => {
    let refuse!: (reason: Error) => void;
    const page = mount({
      requestFullscreen: () => new Promise<void>((_, reject) => (refuse = reject)),
    });
    page.el("start").click();
    await wait(0);
    expect(page.el("word").textContent).toBe("6");
    refuse(new TypeError("refused"));
    await wait(5900);
    expect(page.root.dataset.screen).toBe("countdown");
    await wait(100);
    expect(page.root.dataset.screen).toBe("word");
  });

  it("AC-13: a browser that never answers the full screen request does not hang the round", async () => {
    const page = mount({ requestFullscreen: () => new Promise<void>(() => {}) });
    page.el("start").click();
    await wait(0);
    await countsDownFrom(page, 6);
  });

  it("AC-13: a browser page whose display mode is fullscreen is not taken for the app", async () => {
    const requestFullscreen = vi.fn(granted);
    const page = mount({ requestFullscreen, displayMode: "fullscreen" });
    await tap(page, "Start");
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    await countsDownFrom(page, 6);
  });

  describe.each([
    ["navigator.standalone", { standalone: true }],
    ["display-mode: standalone", { displayMode: "standalone" }],
  ] as const)("the Home Screen app, known by %s", (_, app) => {
    it.each(TAPS)("AC-14: %s never asks for full screen and counts down from 3", async (button) => {
      const requestFullscreen = vi.fn(granted);
      const page = mount({ requestFullscreen, ...app });
      await tap(page, button);
      await countsDownFrom(page, 3);
      expect(requestFullscreen).not.toHaveBeenCalled();
    });
  });
});
