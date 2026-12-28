// The rules of the stored game, for the worker only. Page code never imports this: a shared chunk
// would put an `import` in `sw.js`, which is a classic script.

/** A build's files by address, each with its fingerprint. `name` changes when any of them does. */
export interface Version {
  name: string;
  files: Record<string, string>;
}

/**
 * Stores the whole version or none of it. `/` is put last, so a cache that has it is complete, and
 * the caches stay in the order they were stored.
 */
export async function store(
  { name, files }: Version,
  caches: CacheStorage,
  download: typeof fetch,
): Promise<void> {
  // Every file first: a failed download leaves an earlier copy of this version alone.
  const answers = await Promise.all(
    Object.entries(files).map(async ([path, integrity]) => {
      // The browser fails the download when the file doesn't match its fingerprint.
      const answer = await download(path, { integrity, cache: "no-cache" });
      if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
      return [path, answer] as const;
    }),
  );
  try {
    await caches.delete(name);
    const cache = await caches.open(name);
    const put = ([path, answer]: (typeof answers)[number]) => cache.put(path, answer);
    await Promise.all(answers.filter(([path]) => path !== "/").map(put));
    await Promise.all(answers.filter(([path]) => path === "/").map(put));
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}

/** `store` puts `/` last, so this finds something only in a whole version. */
function wholeMark(name: string, caches: CacheStorage): Promise<Response | undefined> {
  return caches.match("/", { cacheName: name, ignoreVary: true });
}

/** Stores the version again when `/` is asked for and the browser has cleared it. Never rejects. */
export async function restore(
  version: Version,
  request: Request,
  caches: CacheStorage,
  download: typeof fetch,
): Promise<void> {
  try {
    if (new URL(request.url).pathname !== "/") return;
    if (await wholeMark(version.name, caches)) return;
    await store(version, caches, download);
  } catch {
    // Offline, or the site has moved on: a later visit tries again.
  }
}

/** Keeps this version and the newest other whole one, for pages still open. Deletes the rest. */
export async function removeOld({ name }: Version, caches: CacheStorage): Promise<void> {
  const others = (await caches.keys()).filter((key) => key !== name);
  const whole = await Promise.all(others.map((key) => wholeMark(key, caches)));
  const before = others.filter((_, index) => whole[index]).at(-1);
  await Promise.all(others.filter((key) => key !== before).map((key) => caches.delete(key)));
}

/** Only plain reads of this site. The store leaves every other request alone. */
export function isOwnRead({ method, url }: Request, origin: string): boolean {
  return method === "GET" && new URL(url).origin === origin;
}

/** The stored file, this version's first, whatever the query, or else the network's. */
export async function answer(
  { name }: Version,
  request: Request,
  caches: CacheStorage,
  download: typeof fetch,
): Promise<Response> {
  try {
    const path = new URL(request.url).pathname;
    // A page of the version before asks for files that only that version's cache has.
    const stored =
      (await caches.match(path, { cacheName: name, ignoreVary: true })) ??
      (await caches.match(path, { ignoreVary: true }));
    if (stored) return stored;
  } catch {
    // A store that fails is the same as an empty one.
  }
  return download(request);
}
