import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { openApp } from "./open-app.js";

const SITE = "https://chinup.test";
const FONT = "/fonts/archivo.woff2";
const temp = mkdtempSync(join(tmpdir(), "offline-"));
const [A, B] = [join(temp, "a"), join(temp, "b")];

beforeAll(async () => {
  const root = join(import.meta.dirname, "..");
  const publicDir = join(temp, "public");
  cpSync(join(root, "public"), publicDir, { recursive: true });
  const font = readFileSync(join(publicDir, FONT));
  font[font.length - 1]! ^= 1;
  writeFileSync(join(publicDir, FONT), font);
  // Vitest's NODE_ENV is "test", which would not be the real build.
  vi.stubEnv("NODE_ENV", "production");
  await build({ root, logLevel: "silent", build: { outDir: A } });
  await build({ root, publicDir, logLevel: "silent", build: { outDir: B } });
  vi.unstubAllEnvs();
}, 60_000);
afterAll(() => rmSync(temp, { recursive: true, force: true }));

const read = (dir: string, path: string) =>
  readFileSync(join(dir, path === "/" ? "index.html" : path));
const sha = (bytes: Buffer) => `sha256-${createHash("sha256").update(bytes).digest("base64")}`;
const href = (input: string | { url: string }) =>
  new URL(typeof input === "string" ? input : input.url, SITE).href;

function workerCode(dir: string) {
  expect(existsSync(join(dir, "sw.js")), "the build has no sw.js").toBe(true);
  return readFileSync(join(dir, "sw.js"), "utf8");
}
/** The list of files to store, from the first line of the built worker. */
function version(dir: string) {
  const line = /^self\.VERSION = (.*);$/m.exec(workerCode(dir));
  expect(line, "sw.js has no self.VERSION line").not.toBeNull();
  return JSON.parse(line![1]!) as { name: string; files: Record<string, string> };
}

type Answer = { ok: boolean; body: Buffer; clone(): Answer };
type Stored = Map<string, Answer>;

/** The phone's cache storage. Like the real one, the query is part of an entry's address. */
function fakeCaches() {
  const all = new Map<string, Stored>();
  const full = { value: false };
  const find = (entries: Stored, key: string | { url: string }, ignoreSearch = false) => {
    const bare = (url: string) => (ignoreSearch ? url.split(/[?#]/)[0]! : url.split("#")[0]!);
    return [...entries].find(([url]) => bare(url) === bare(href(key)))?.[1].clone();
  };
  const open = async (name: string) => {
    const entries: Stored = all.get(name) ?? new Map();
    all.set(name, entries);
    return {
      put: async (key: string, answer: Answer) => {
        if (full.value) throw new Error("QuotaExceededError");
        entries.set(href(key), answer);
      },
      match: async (key: string, options?: { ignoreSearch?: boolean }) =>
        find(entries, key, options?.ignoreSearch),
    };
  };
  return {
    all,
    full,
    open,
    keys: async () => [...all.keys()],
    has: async (name: string) => all.has(name),
    delete: async (name: string) => all.delete(name),
    match: async (key: string, options?: { ignoreSearch?: boolean; cacheName?: string }) =>
      [...all]
        .filter(([name]) => !options?.cacheName || name === options.cacheName)
        .map(([, entries]) => find(entries, key, options?.ignoreSearch))
        .find(Boolean),
  };
}

/** Runs a build's `sw.js`, with that build's directory as the site. */
function worker(dir: string, caches = fakeCaches()) {
  const net = { offline: false, fail: "", stale: "" };
  const fetch = vi.fn(async (input: string | { url: string }, init?: { integrity?: string }) => {
    const path = new URL(href(input)).pathname;
    if (net.offline || path === net.fail) throw new TypeError("Failed to fetch");
    const from = path === net.stale ? A : dir;
    const found = path === "/" || existsSync(join(from, path));
    const body = found ? read(from, path) : Buffer.from("not found");
    // As browsers do, a file that doesn't match its fingerprint is a failed download.
    if (init?.integrity && init.integrity !== sha(body)) throw new TypeError("integrity");
    const answer = (): Answer => ({ ok: found, body, clone: answer });
    return answer();
  });
  const listeners = new Map<string, (event: object) => void>();
  const self = {
    addEventListener: (type: string, run: (event: object) => void) => void listeners.set(type, run),
    skipWaiting: vi.fn(async () => {}),
    location: new URL("/sw.js", SITE),
    caches,
    fetch,
  };
  new Function("self", "caches", "fetch", "location", workerCode(dir))(
    self,
    caches,
    fetch,
    self.location,
  );
  const lifecycle = async (type: string) => {
    const waits: Promise<unknown>[] = [];
    listeners.get(type)?.({ waitUntil: (wait: Promise<unknown>) => waits.push(wait) });
    await Promise.all(waits);
  };
  const install = async () => {
    expect(listeners.has("install"), "no install listener").toBe(true);
    await lifecycle("install");
    await lifecycle("activate");
  };
  /** The worker's answer, or `undefined` when it leaves the request to the browser. */
  const request = (address: string, method = "GET") => {
    let answer: Promise<Answer> | undefined;
    listeners.get("fetch")!({
      request: { url: new URL(address, SITE).href, method },
      respondWith: (response: Promise<Answer>) => void (answer = Promise.resolve(response)),
      waitUntil: () => {},
    });
    return answer;
  };
  return { caches, net, fetch, self, install, request };
}

describe("offline", () => {
  it("AC-1: the list names every file used, with its fingerprint, and changes with a file", () => {
    const { name, files } = version(A);
    const page = read(A, "/").toString();
    const used = ["/", ...[...page.matchAll(/(?:href|src)="(\/[^"]+)"/g)].map((m) => m[1]!)];
    for (const path of used.filter((path) => path.endsWith(".css"))) {
      const css = read(A, path).toString();
      used.push(...[...css.matchAll(/url\(["']?(\/[^"')]+)/g)].map((m) => m[1]!));
    }
    const manifest = JSON.parse(read(A, "/manifest.webmanifest").toString()) as {
      icons: { src: string }[];
    };
    used.push(...manifest.icons.map((icon) => icon.src));
    expect(used).toContain(FONT);
    // Exactly these: no link picture, licence, `_headers` or the worker itself.
    expect(Object.keys(files).sort()).toEqual([...new Set(used)].sort());
    for (const [path, print] of Object.entries(files)) expect(print).toBe(sha(read(A, path)));

    const changed = version(B);
    expect(changed.files).toEqual({ ...files, [FONT]: sha(read(B, FONT)) });
    expect(changed.files[FONT]).not.toBe(files[FONT]);
    expect(changed.name).not.toBe(name);
  });

  it("AC-2: with the files stored, every page opens from the store", async () => {
    const phone = worker(A);
    await phone.install();
    expect(phone.self.skipWaiting).toHaveBeenCalled();
    phone.net.offline = true;
    phone.fetch.mockClear();
    const pages = ["/", "/?decks", "/?round&deck=food", "/?tilt", "/?decks#deck=1.abc.def"];
    for (const address of pages) {
      expect((await phone.request(address))?.body, address).toEqual(read(A, "/"));
    }
    for (const path of Object.keys(version(A).files)) {
      expect((await phone.request(path))?.body, path).toEqual(read(A, path));
    }
    expect(phone.fetch).not.toHaveBeenCalled();
  });

  it.each(["fails to download", "doesn't match", "can't be stored"])(
    "AC-3: a file that %s drops the new version, and the earlier one still answers",
    async (problem) => {
      const before = worker(A);
      await before.install();
      const names = await before.caches.keys();
      const next = worker(B, before.caches);
      if (problem === "fails to download") next.net.fail = FONT;
      // The site halfway through publishing still serves the old font.
      if (problem === "doesn't match") next.net.stale = FONT;
      if (problem === "can't be stored") before.caches.full.value = true;
      await expect(next.install()).rejects.toThrow();
      expect(next.self.skipWaiting).not.toHaveBeenCalled();
      expect(await before.caches.keys()).toEqual(names);
      before.net.offline = true;
      expect((await before.request(FONT))?.body).toEqual(read(A, FONT));
    },
  );

  it("AC-5: only plain reads of this site are answered from the store", async () => {
    const phone = worker(A);
    await phone.install();
    const stored = () => [...phone.caches.all.values()].map((entries) => [...entries.keys()]);
    const before = stored();
    expect(phone.request("https://elsewhere.test/")).toBeUndefined();
    expect(phone.request(`https://elsewhere.test${FONT}`)).toBeUndefined();
    expect(phone.request("/", "POST")).toBeUndefined();
    expect((await phone.request("/"))?.body).toEqual(read(A, "/"));
    // A file that isn't stored, and a store that fails, both go to the network.
    expect((await phone.request("/link.png"))?.body).toEqual(read(A, "/link.png"));
    expect(stored()).toEqual(before);
    const broken = async () => {
      throw new Error("SecurityError");
    };
    Object.assign(phone.caches, { open: broken, match: broken, keys: broken, has: broken });
    expect((await phone.request(FONT))?.body).toEqual(read(A, FONT));
  });

  it("AC-5: the page registers the worker, and opens where the browser can't or won't", async () => {
    const open = (address: string, serviceWorker?: () => unknown) =>
      openApp(address, undefined, undefined, serviceWorker).root.dataset.screen;
    const register = vi.fn<(url: string) => Promise<object>>(async () => ({}));
    for (const address of ["/", "/?round", "/?tilt"]) {
      register.mockClear();
      open(address, () => ({ register }));
      await vi.waitFor(() => expect(register.mock.calls[0]?.[0], address).toBe("/sw.js"));
    }
    const refusals = [
      vi.fn(() => Promise.reject(new Error("SecurityError"))),
      vi.fn(() => {
        throw new Error("SecurityError");
      }),
    ];
    for (const refused of refusals) {
      expect(open("/", () => ({ register: refused }))).toBe("decks");
      await vi.waitFor(() => expect(refused).toHaveBeenCalled());
    }
    const blocked = vi.fn(() => {
      throw new Error("SecurityError");
    });
    expect(open("/", blocked)).toBe("decks");
    await vi.waitFor(() => expect(blocked).toHaveBeenCalled());
    expect(open("/")).toBe("decks");
    // Time for a rejection nobody catches to fail the run.
    await new Promise((done) => setTimeout(done, 20));
  });
});
