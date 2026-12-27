import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountRound } from "../src/round-page.js";
import { STARTER_DECKS } from "../src/starter-decks.js";
import { fakeStorage, fakeWindow } from "./fake-window.js";
import { openApp } from "./open-app.js";

const SRC = join(import.meta.dirname, "../src");
const PUBLIC = join(import.meta.dirname, "../public");

/** Every stylesheet's text, without comments. */
const SHEETS = readdirSync(SRC)
  .filter((file) => file.endsWith(".css"))
  .map((file) => readFileSync(join(SRC, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""));
const CSS = SHEETS.join("\n");

/** The hex colour a custom property in style.css holds. */
function colour(name: string): string {
  const style = readFileSync(join(SRC, "style.css"), "utf8");
  const found = [...style.matchAll(new RegExp(`--${name}\\s*:\\s*(#[0-9a-f]+)\\b`, "gi"))];
  expect(found, `--${name} in style.css`).toHaveLength(1);
  const hex = found[0]![1]!.slice(1).toLowerCase();
  return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex}`;
}

/** WCAG 2 contrast between two `#rrggbb` colours. */
function contrast(one: string, two: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
}

/** The declarations of every rule whose selector matches. */
function rules(selector: RegExp): string {
  return [...CSS.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .filter((rule) => selector.test(rule[1]!.trim()))
    .map((rule) => rule[2])
    .join(";");
}

describe("look", () => {
  it("AC-2: the style's colours are the portfolio's", () => {
    expect(colour("page")).toBe("#18181c");
    expect(colour("panel")).toBe("#2b2b30");
    expect(colour("gold")).toBe("#eece1a");
    expect(colour("text")).toBe("#ffffff");
    expect(colour("muted")).toBe("#d8d8dc");
    expect(colour("on-gold")).toBe("#222222");
  });

  it("AC-2: text is at least 4.5:1 on every background it is drawn on", () => {
    const pairs = [
      ...["text", "muted", "gold"].flatMap((text) => [
        [text, "page"],
        [text, "panel"],
      ]),
      ["on-gold", "gold"],
      // The bar's text during a flash.
      ["text", "green"],
      ["text", "red"],
    ] as const;
    for (const [text, background] of pairs) {
      const ratio = contrast(colour(text!), colour(background!));
      expect(ratio, `${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("AC-2: the huge word is at least 3:1 on its own background, on green and on red", () => {
    expect(contrast(colour("gold"), colour("page"))).toBeGreaterThanOrEqual(3);
    expect(contrast(colour("text"), colour("green"))).toBeGreaterThanOrEqual(3);
    expect(contrast(colour("text"), colour("red"))).toBeGreaterThanOrEqual(3);
    // Those are the colours the word and the flashes really use.
    expect(rules(/^(?!.*data-flash).*#word\b/)).toMatch(/(^|;)\s*color\s*:\s*var\(--gold\)/);
    expect(rules(/data-flash.*#word\b/)).toMatch(/(^|;)\s*color\s*:\s*var\(--text\)/);
    for (const flash of ["green", "red"]) {
      const frames = new RegExp(`@keyframes\\s+${flash}\\s*\\{[^{}]*\\{([^{}]*)\\}`).exec(CSS);
      expect(frames?.[1]).toContain(`var(--${flash})`);
    }
  });

  it("AC-3: every font comes from the site, with its licence, and never hides the text", () => {
    const faces = [...CSS.matchAll(/@font-face\s*\{([^{}]*)\}/g)].map((face) => face[1]!);
    expect(faces.length, "@font-face rules").toBeGreaterThan(0);
    // No stylesheet or font from another site.
    expect(CSS).not.toMatch(/@import|url\(\s*["']?(https?:)?\/\//);
    const rest = CSS.replace(/@font-face\s*\{[^{}]*\}/g, "");
    for (const face of faces) {
      const urls = [...face.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((url) => url[1]!);
      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) {
        expect(url).not.toMatch(/^([a-z]+:|\/\/)/i);
        // "/…" is served from public/; anything else is beside the stylesheet.
        const file = join(url.startsWith("/") ? PUBLIC : SRC, url);
        expect(existsSync(file), url).toBe(true);
        const licence = readFileSync(join(dirname(file), "OFL.txt"), "utf8");
        expect(licence).toMatch(/SIL Open Font License/i);
      }
      expect(face).toMatch(/font-display\s*:\s*swap/);
      const family = /font-family\s*:\s*["']?([^"';]+)/.exec(face)![1]!.trim();
      const uses = [...rest.matchAll(/(?:font|font-family|--[\w-]+)\s*:\s*([^;{}]+)/g)]
        .map((use) => use[1]!)
        .filter((value) => value.includes(family));
      expect(uses.length, `uses of ${family}`).toBeGreaterThan(0);
      for (const use of uses) expect(use).toMatch(/system-ui,\s*sans-serif/);
    }
  });

  const heading = ({ root }: ReturnType<typeof openApp>) => root.querySelector("h1")?.textContent;

  it("AC-5: the deck list's heading is Chin Up", () => {
    const app = openApp("?decks");
    expect(app.root.dataset.screen).toBe("decks");
    expect(heading(app)).toBe("Chin Up");
  });

  it("AC-5: Play is the first button on each deck, saved or starter", () => {
    const app = openApp("?decks");
    app.write("Pets", "Cat\nDog\nFish\nBird\nFrog");
    const decks = Array.from(app.el("decks").children);
    expect(decks).toHaveLength(1 + STARTER_DECKS.length);
    for (const deck of decks) {
      // Play is a link drawn as a button, so both count.
      const first = deck.querySelector("a, button")!;
      expect(first.textContent).toBe("Play");
      expect(first.classList.contains("play"), "class play").toBe(true);
    }
    const actions = (name: string) =>
      Array.from(app.named(name).querySelectorAll("a, button"), (action) => action.textContent);
    expect(actions("Pets")).toEqual(["Play", "Share", "Edit", "Copy", "Delete"]);
    expect(actions("Food")).toEqual(["Play", "Copy"]);
  });

  it("AC-5: the ready screen of /?round&deck=food is headed Food", () => {
    const app = openApp("?round&deck=food");
    expect(app.root.dataset.screen).toBe("ready");
    expect(heading(app)).toBe("Food");
  });

  it("AC-5: a saved deck's ready screen is headed with its name, as text and not HTML", () => {
    const storage = fakeStorage();
    const list = openApp("?decks", storage);
    const name = "<b>Mum's</b> pets & co";
    list.write(name, "Cat\nDog\nFish\nBird\nFrog");
    const app = openApp(list.entry(name).search, storage);
    expect(app.root.dataset.screen).toBe("ready");
    expect(heading(app)).toBe(name);
    expect(app.root.querySelector("h1")!.children).toHaveLength(0);
  });

  describe("in a round", () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.useRealTimers();
    });

    it("AC-3: the word's size is worked out again when the font loads", async () => {
      vi.useFakeTimers();
      // happy-dom does no layout: a narrow, tall space, so the word's width decides its size.
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(800);
      let letter = 0.6;
      const measured = vi
        .spyOn(HTMLElement.prototype, "offsetWidth", "get")
        .mockImplementation(function (this: HTMLElement) {
          const size = parseFloat(this.style.fontSize) || 100;
          const stretch = (parseFloat(this.style.fontStretch) || 100) / 100;
          return Array.from(this.textContent ?? "").length * letter * size * stretch;
        });
      const { win } = fakeWindow();
      const root = document.createElement("div");
      document.body.replaceChildren(root);
      mountRound(root, win, { deck: ["Penguin"], random: () => 0 });
      root.querySelector<HTMLElement>("#start")!.click();
      await vi.advanceTimersByTimeAsync(3500);
      expect(root.dataset.screen).toBe("word");
      const word = root.querySelector<HTMLElement>("#word")!;
      expect(word.textContent).toBe("Penguin");
      const before = word.style.fontSize;
      expect(before).toMatch(/^\d+px$/);

      // Ticks alone measure nothing.
      measured.mockClear();
      await vi.advanceTimersByTimeAsync(1000);
      expect(measured).not.toHaveBeenCalled();

      // The loaded font is twice as wide.
      letter = 1.2;
      win.document.fonts.dispatchEvent(new Event("loadingdone"));
      expect(measured).toHaveBeenCalled();
      expect(parseFloat(word.style.fontSize)).toBeLessThan(parseFloat(before));
      expect(word.textContent).toBe("Penguin");
    });
  });
});
