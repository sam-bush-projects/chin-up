// The service worker: stores the game on the first visit and answers from the store after that.
import { answer, isOwnRead, removeOld, restore, store, type Version } from "./offline-store.js";

interface Waiting {
  waitUntil(work: Promise<unknown>): void;
}
interface Asking extends Waiting {
  request: Request;
  respondWith(response: Promise<Response>): void;
}

// What this file uses of the worker's `self`. The `WebWorker` lib clashes with `DOM`.
const worker = self as unknown as {
  /** Written by the build: see `vite.config.ts`. */
  VERSION: Version;
  location: { origin: string };
  caches: CacheStorage;
  fetch: typeof fetch;
  skipWaiting(): Promise<void>;
  addEventListener(type: "install" | "activate", run: (event: Waiting) => void): void;
  addEventListener(type: "fetch", run: (event: Asking) => void): void;
};
const download: typeof fetch = (input, init) => worker.fetch(input, init);

worker.addEventListener("install", (event) => {
  event.waitUntil(store(worker.VERSION, worker.caches, download).then(() => worker.skipWaiting()));
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(removeOld(worker.VERSION, worker.caches));
});

worker.addEventListener("fetch", (event) => {
  if (!isOwnRead(event.request, worker.location.origin)) return;
  event.respondWith(answer(worker.VERSION, event.request, worker.caches, download));
  event.waitUntil(restore(worker.VERSION, event.request, worker.caches, download));
});
