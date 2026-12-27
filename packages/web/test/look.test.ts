import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { build } from "vite";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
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

/** Where the public site is served. */
const SITE = "https://chinup.samuelbush.me/";

/** The width and height in a PNG file's header. */
function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  // The signature, then the IHDR chunk, which starts with the width and height.
  expect(bytes.subarray(0, 8).toString("hex"), `${file} is a PNG`).toBe("89504e470d0a1a0a");
  expect(bytes.subarray(12, 16).toString("latin1")).toBe("IHDR");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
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

  describe("in the built site", () => {
    let out = "";

    // A real build, public/ files and all: what the public site serves.
    beforeAll(async () => {
      out = mkdtempSync(join(tmpdir(), "chin-up-look-"));
      // Vitest's NODE_ENV is "test", which would not be the real build.
      vi.stubEnv("NODE_ENV", "production");
      try {
        await build({
          root: join(import.meta.dirname, ".."),
          mode: "public",
          logLevel: "silent",
          build: { outDir: out, emptyOutDir: true },
        });
      } finally {
        vi.unstubAllEnvs();
      }
    }, 60_000);

    afterAll(() => {
      rmSync(out, { recursive: true, force: true });
    });

    /** The built page. Its link tags are renamed, or happy-dom tries to load them. */
    function page() {
      const html = readFileSync(join(out, "index.html"), "utf8");
      const inert = html.replace(/<link\b([^>]*?)\/?>/g, "<x-link$1></x-link>");
      return new DOMParser().parseFromString(inert, "text/html");
    }

    /** The content of the page's one meta tag with this name or property. */
    function meta(key: string): string {
      const tags = page().querySelectorAll(`meta[property="${key}"], meta[name="${key}"]`);
      expect(tags.length, `${key} tags`).toBe(1);
      return tags[0]!.getAttribute("content")?.trim() ?? "";
    }

    /** The address of the page's one link tag of this kind. */
    function linked(rel: string): URL {
      const tags = page().querySelectorAll(`x-link[rel="${rel}"]`);
      expect(tags.length, `${rel} links`).toBe(1);
      const href = tags[0]!.getAttribute("href");
      expect(href, `${rel} href`).toBeTruthy();
      return new URL(href!, SITE);
    }

    /** The built file that the site serves at this address. */
    function served(address: URL): string {
      expect(address.href.startsWith(SITE), `${address.href} is on the site`).toBe(true);
      const file = join(out, decodeURIComponent(address.pathname));
      expect(existsSync(file), `${address.pathname} is in the build`).toBe(true);
      return file;
    }

    it("AC-7: the page names a 180 px iPhone icon, and the file is that size", () => {
      expect(pngSize(served(linked("apple-touch-icon")))).toEqual({ width: 180, height: 180 });
      expect(meta("apple-mobile-web-app-title")).toBe("Chin Up");
    });

    it("AC-7: the manifest names Chin Up, with 192 px and 512 px icons of those sizes", () => {
      const address = linked("manifest");
      const manifest = JSON.parse(readFileSync(served(address), "utf8")) as {
        name?: string;
        short_name?: string;
        icons?: { src: string; sizes: string }[];
      };
      expect(manifest.name).toBe("Chin Up");
      // The name under the icon, when there is one.
      expect(manifest.short_name ?? "Chin Up").toBe("Chin Up");

      const sizes = new Set<string>();
      for (const icon of manifest.icons ?? []) {
        // An icon's path starts from the manifest, not from the page.
        const { width, height } = pngSize(served(new URL(icon.src, address)));
        expect(icon.sizes, icon.src).toBe(`${width}x${height}`);
        sizes.add(icon.sizes);
      }
      expect([...sizes]).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    });

    it("AC-8: a texted link has the title Chin Up and a description", () => {
      expect(meta("og:title")).toBe("Chin Up");
      expect(meta("og:description")).not.toBe("");
    });

    it("AC-8: the link picture is on the public site, in the build, at 1200 x 630", () => {
      const address = meta("og:image");
      // A full address: apps that read the tag don't resolve a relative one.
      expect(address.startsWith(SITE), address).toBe(true);
      expect(pngSize(served(new URL(address)))).toEqual({ width: 1200, height: 630 });
    });
  });
});
