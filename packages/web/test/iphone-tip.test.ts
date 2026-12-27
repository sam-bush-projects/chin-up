import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mountRound } from "../src/round-page.js";
import { fakeStorage, fakeWindow } from "./fake-window.js";

const SAFARI_LINE =
  "iPhone tip: to hide the address bar, tap Share (it may be under •••), then scroll down to Add to Home Screen.";
const CHROME_LINE =
  "iPhone tip: to hide the address bar, tap Share in the address bar (not •••), then scroll down to Add to Home Screen.";
const APP_LINE =
  "iPhone tip: this page is open inside another app. To hide the address bar, tap •••, then Open in external browser.";
const SECOND = "Decks you saved here won't move with it.";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const WEBKIT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const CHROME = `${WEBKIT} CriOS/140.0.7339.101 Mobile/15E148 Safari/604.1`;
const FIREFOX = `${WEBKIT} FxiOS/143.0 Mobile/15E148 Safari/605.1.15`;
const MESSENGER = `${WEBKIT} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/523.0.0.36.109;FBBV/792041937;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.5;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5]`;
const UNNAMED_APP = `${WEBKIT} Mobile/15E148`;
const NAMED_APP_WITH_SAFARI = `${IPHONE} [FBAN/FBIOS;FBAV/523.0.0.36.109]`;
const IPAD = IPHONE.replace("iPhone; CPU iPhone OS", "iPad; CPU OS");
const ANDROID =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const DECK = { id: "a", name: "Barn", cards: ["Cat", "Dog"] };

type Phone = {
  userAgent: string;
  standalone?: boolean;
  /** The page's display mode is "standalone". */
  displayStandalone?: boolean;
  saved?: string | undefined;
};

/** The ready screen on this phone. */
function ready({ userAgent, standalone, displayStandalone, saved }: Phone) {
  const storage = fakeStorage();
  if (saved !== undefined && saved !== "blocked") storage.setItem("chin-up-decks", saved);
  const fake = fakeWindow(undefined, storage);
  Object.assign(fake.navigator, { userAgent, standalone });
  if (displayStandalone !== undefined) {
    const matchMedia = (query: string) => ({
      matches: displayStandalone && query === "(display-mode: standalone)",
    });
    Object.assign(fake.win, { matchMedia });
  }
  if (saved === "blocked") {
    Object.defineProperty(fake.win, "localStorage", {
      get: () => {
        throw new Error("blocked");
      },
    });
  }
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountRound(root, fake.win, { deck: DECK.cards });
  expect(root.dataset.screen).toBe("ready");
  return { root, tip: root.querySelector("#tip") };
}

describe("iphone-tip", () => {
  it("AC-1: the ready screen has the tip on an iPhone in the browser only", () => {
    const { root, tip } = ready({ userAgent: IPHONE });
    expect(tip?.textContent).toBe(SAFARI_LINE);
    expect(root.lastElementChild).toBe(tip);
    expect(ready({ userAgent: IPHONE, displayStandalone: false }).tip?.textContent).toBe(
      SAFARI_LINE,
    );

    expect(ready({ userAgent: ANDROID }).tip).toBeNull();
    expect(ready({ userAgent: IPAD }).tip).toBeNull();
    expect(ready({ userAgent: IPHONE, standalone: true }).tip).toBeNull();
    expect(ready({ userAgent: IPHONE, displayStandalone: true }).tip).toBeNull();
  });

  it("AC-2: the second line shows only when a saved deck can be read", () => {
    const { tip } = ready({ userAgent: IPHONE, saved: JSON.stringify([DECK]) });
    expect(tip?.textContent ?? "").toContain(SAFARI_LINE);
    expect(tip?.lastElementChild?.textContent).toBe(SECOND);

    for (const saved of [undefined, "[]", "not JSON", "blocked"]) {
      expect(ready({ userAgent: IPHONE, saved }).tip?.textContent, saved).toBe(SAFARI_LINE);
    }
  });

  it.each([
    ["Safari", IPHONE, SAFARI_LINE],
    ["Chrome", CHROME, CHROME_LINE],
    ["Firefox", FIREFOX, SAFARI_LINE],
  ])("AC-5: %s gets its own steps, with a Share icon", (_place, userAgent, line) => {
    const { tip } = ready({ userAgent });
    expect(tip?.textContent).toBe(line);
    expect(tip?.querySelector("span.share")?.textContent).toBe("Share");

    const saved = ready({ userAgent, saved: JSON.stringify([DECK]) }).tip;
    expect(saved?.lastElementChild?.textContent).toBe(SECOND);
    expect(saved?.textContent).toContain(line);
  });

  it.each([
    ["Messenger", MESSENGER],
    ["an app with no known name and no Safari/", UNNAMED_APP],
    ["a known app that says Safari/", NAMED_APP_WITH_SAFARI],
  ])("AC-5: inside another app (%s), the tip says to open the browser", (_place, userAgent) => {
    expect(ready({ userAgent }).tip?.textContent).toBe(APP_LINE);
  });

  it("AC-3: the page asks to open as an app from the Home Screen, named Chin Up", () => {
    const html = readFileSync(join(import.meta.dirname, "../index.html"), "utf8");
    // Without the stylesheet links, which happy-dom tries to load.
    const page = new DOMParser().parseFromString(html.replace(/<link[^>]*>/g, ""), "text/html");
    const meta = (name: string) =>
      page.head.querySelector(`meta[name="${name}"]`)?.getAttribute("content");
    expect(meta("apple-mobile-web-app-capable")).toBe("yes");
    expect(meta("apple-mobile-web-app-title")).toBe("Chin Up");
  });
});
