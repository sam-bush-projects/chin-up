import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { packDeck } from "../src/deck-link.js";
import { openApp } from "./open-app.js";

const HOST = "static.cloudflareinsights.com";
const TOKEN = "986eb7ee16224a3f870da460027de24c";
const WORDS = "Cat\nDog\nHorse\nRabbit\nGoat";
const NOTE = [
  "Chin Up has no accounts, ads or cookies.",
  "Your decks stay on your phone. We never see them. A link you share holds the whole deck, so anyone who has the link can read it, and so can the app you send it with.",
  "Tilt is read on your phone during a round. It is never sent anywhere.",
  "Visits to the deck list are counted with Cloudflare Web Analytics. It tells us the country, the type of device, the browser and system, the site you came from, how the page was opened (such as a link, a reload, the back button or a saved copy), how fast it loaded and answered your taps, which part of it was largest, moved or was tapped, and how much memory it used. It uses no cookies, and Cloudflare says it doesn't store your IP address with the counts.",
  "Hosting is by Cloudflare, which handles every request to the site, as any web host does.",
];

const scripts = () => Array.from(document.head.querySelectorAll("script"));
const clearScripts = () => scripts().forEach((script) => script.remove());
/** Time for a counter that is added late. */
const later = () => new Promise((done) => setTimeout(done, 20));
const links = (root: HTMLElement) => Array.from(root.querySelectorAll("a"));
const addressOf = (link: HTMLAnchorElement) => {
  const url = new URL(link.getAttribute("href")!, "https://chinup.test/");
  return url.pathname + url.search;
};

/** A public build's counter is on the deck list: without this, "no counter" proves nothing. */
async function expectCounted() {
  clearScripts();
  vi.stubEnv("MODE", "public");
  openApp("/");
  await vi.waitFor(() => expect(scripts(), "the deck list is not counted").toHaveLength(1));
  clearScripts();
}

describe("visit-counts", () => {
  beforeEach(clearScripts);
  afterEach(() => void vi.unstubAllEnvs());

  it("AC-1: a Privacy link ends the deck list and opens the note, with a link back", () => {
    const list = openApp("/");
    const privacy = links(list.root).find((link) => link.textContent === "Privacy");
    expect(privacy, "no Privacy link").toBeDefined();
    expect(list.root.textContent.endsWith("Privacy")).toBe(true);
    expect(addressOf(privacy!)).toBe("/?privacy");

    const { root } = openApp(addressOf(privacy!));
    expect(root.dataset.screen).toBe("privacy");
    expect(root.querySelector("h1")?.textContent).toBe("Privacy");
    const paragraphs = Array.from(root.querySelectorAll("p"))
      .filter((p) => p.textContent !== p.querySelector("a")?.textContent)
      .map((p) => p.textContent);
    expect(paragraphs).toEqual(NOTE);
    const leads = Array.from(root.querySelectorAll("p strong"), (lead) => lead.textContent);
    expect(leads).toEqual(["Your decks", "Tilt", "Visits", "Hosting"]);
    const back = links(root).find((link) => addressOf(link) === "/?decks");
    expect(back, "no link back").toBeDefined();
    expect(openApp(addressOf(back!)).root.dataset.screen).toBe("decks");
  });

  it.each(["/", "/?decks"])(
    "AC-2: a public build adds the counter once at %s, after the list, and works without it",
    async (address) => {
      vi.stubEnv("MODE", "public");
      const changes: MutationRecord[] = [];
      const observer = new MutationObserver((records) => void changes.push(...records));
      observer.observe(document.documentElement, { childList: true, subtree: true });
      const app = openApp(address);
      await vi.waitFor(() => expect(scripts()).toHaveLength(1));
      changes.push(...observer.takeRecords());
      observer.disconnect();

      const added = changes.flatMap((change) => Array.from(change.addedNodes));
      const [counter] = scripts() as [HTMLScriptElement];
      const listAt = added.indexOf(app.el("decks"));
      expect(listAt).toBeGreaterThanOrEqual(0);
      expect(added.indexOf(counter)).toBeGreaterThan(listAt);
      expect(counter.getAttribute("src")).toBe(`https://${HOST}/beacon.min.js`);
      expect(counter.type).toBe("module");
      expect(JSON.parse(counter.getAttribute("data-cf-beacon")!)).toEqual({
        token: TOKEN,
        spa: false,
      });

      counter.dispatchEvent(new Event("error"));
      app.write("Barn", WORDS);
      expect(app.named("Barn")).toBeDefined();
      await later();
      expect(scripts()).toHaveLength(1);
    },
  );

  it.each(["/?round", "/?round&deck=food", "/?round&deck=gone", "/?tilt", "/?privacy"])(
    "AC-3: a public build does not add the counter at %s",
    async (address) => {
      await expectCounted();
      openApp(address);
      await later();
      expect(scripts()).toEqual([]);
    },
  );

  it.each([
    ["/?decks", "save"],
    ["/?decks", "discard"],
    ["/", "save"],
  ])(
    "AC-3: a shared deck opened at %s is not counted, also after %s shows the list",
    async (page, button) => {
      await expectCounted();
      const deck = { name: "Barn", cards: WORDS.split("\n") };
      const app = openApp(`${page}#deck=${await packDeck(deck)}`);
      await vi.waitFor(() => expect(app.el(button)).not.toBeNull());
      await later();
      expect(scripts()).toEqual([]);
      app.el(button).click();
      expect(app.root.dataset.screen).toBe("decks");
      await later();
      expect(scripts()).toEqual([]);
    },
  );

  it("AC-3: a build that is not public does not add the counter to the deck list", async () => {
    await expectCounted();
    vi.unstubAllEnvs();
    openApp("/");
    await later();
    expect(scripts()).toEqual([]);
  });

  describe("built files", () => {
    const temp = mkdtempSync(join(tmpdir(), "visit-counts-"));
    const [plain, open] = [join(temp, "plain"), join(temp, "public")];

    beforeAll(async () => {
      const root = join(import.meta.dirname, "..");
      // Vitest's NODE_ENV is "test", which would not be the real build.
      vi.stubEnv("NODE_ENV", "production");
      const site = (outDir: string, options: object = {}) =>
        build({ root, logLevel: "silent", build: { outDir }, ...options });
      await Promise.all([site(plain), site(open, { mode: "public" })]);
      vi.unstubAllEnvs();
    }, 60_000);
    afterAll(() => rmSync(temp, { recursive: true, force: true }));

    /** Every file of a build, as one text. */
    const text = (dir: string) =>
      readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => readFileSync(join(entry.parentPath, entry.name), "utf8"))
        .join("\n");

    it("AC-4: only the public build holds the counter's address and token", () => {
      for (const value of [HOST, TOKEN]) {
        expect(text(open), "the public build").toContain(value);
        expect(text(plain), "the test build").not.toContain(value);
      }
    });

    it("AC-4: both builds limit the referrer to the site's name", () => {
      for (const dir of [plain, open]) {
        // Without the tags happy-dom would try to load.
        const html = readFileSync(join(dir, "index.html"), "utf8").replace(
          /<(link|script)\b[^>]*>/g,
          "",
        );
        const page = new DOMParser().parseFromString(html, "text/html");
        const referrer = page.querySelector('meta[name="referrer"]');
        expect(referrer?.getAttribute("content"), dir).toBe("strict-origin");
      }
    });
  });
});
