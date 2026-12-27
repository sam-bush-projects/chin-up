// The rules of the stored game, for the worker only. Page code never imports this: a shared chunk
// would put an `import` in `sw.js`, which is a classic script.

/** A build's files by address, each with its fingerprint. `name` changes when any of them does. */
export interface Version {
  name: string;
  files: Record<string, string>;
}

/** Stores the whole version or none of it. */
export async function store(
  { name, files }: Version,
  caches: CacheStorage,
  download: typeof fetch,
): Promise<void> {
  try {
    const cache = await caches.open(name);
    const answers = await Promise.all(
      Object.entries(files).map(async ([path, integrity]) => {
        // The browser fails the download when the file doesn't match its fingerprint.
        const answer = await download(path, { integrity, cache: "no-cache" });
        if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
        return [path, answer] as const;
      }),
    );
    await Promise.all(answers.map(([path, answer]) => cache.put(path, answer)));
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}

/** Deletes every version but this one. */
export async function removeOthers({ name }: Version, caches: CacheStorage): Promise<void> {
  const others = (await caches.keys()).filter((key) => key !== name);
  await Promise.all(others.map((key) => caches.delete(key)));
}

/** Only plain reads of this site. The store leaves every other request alone. */
export function isOwnRead({ method, url }: Request, origin: string): boolean {
  return method === "GET" && new URL(url).origin === origin;
}

/** The stored file, whatever the query, or else the network's. */
export async function answer(
  { name }: Version,
  request: Request,
  caches: CacheStorage,
  download: typeof fetch,
): Promise<Response> {
  try {
    const path = new URL(request.url).pathname;
    const stored = await caches.match(path, { cacheName: name, ignoreVary: true });
    if (stored) return stored;
  } catch {
    // A store that fails is the same as an empty one.
  }
  return download(request);
}
