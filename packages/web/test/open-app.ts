import { vi } from "vitest";
import { mountApp } from "../src/app.js";
import { fakeStorage, fakeWindow } from "./fake-window.js";

/**
 * Opens the app at an address, "?decks" or a full link. "blocked" is a phone where reading `localStorage` throws.
 * `manager` is the phone's `navigator.storage`, missing when left out.
 * `serviceWorker` reads `navigator.serviceWorker`, which is missing when left out.
 */
export function openApp(
  search: string,
  storage: ReturnType<typeof fakeStorage> | "blocked" = fakeStorage(),
  manager?: object,
  serviceWorker?: () => unknown,
) {
  const fake = fakeWindow(undefined, storage === "blocked" ? fakeStorage() : storage);
  const location = Object.assign(new URL(search, "https://chinup.test/"), { reload: vi.fn() });
  const history = {
    replaceState: (_state: unknown, _title: string, url: string) => {
      location.href = new URL(url, location.href).href;
    },
  };
  Object.assign(fake.win, { location, history });
  fake.navigator.storage = manager;
  if (serviceWorker) {
    Object.defineProperty(fake.navigator, "serviceWorker", { get: serviceWorker });
  }
  if (storage === "blocked") {
    Object.defineProperty(fake.win, "localStorage", {
      get: () => {
        throw new Error("blocked");
      },
    });
  }
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  mountApp(root, fake.win);
  const el = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const write = (name: string, text: string) => {
    if (root.dataset.screen === "decks") el("new").click();
    el<HTMLInputElement>("name").value = name;
    el<HTMLTextAreaElement>("words").value = text;
    el("save").click();
  };
  /** The list entry that shows this text, and the address its Play link opens. */
  const entry = (text: string) => {
    const item = Array.from(el("decks").children).find((li) => li.textContent?.includes(text))!;
    const href = item.querySelector("a")!.getAttribute("href")!;
    return { item, search: new URL(href, "https://chinup.test/").search };
  };
  /** The player's deck, or a starter deck, with exactly this name. */
  const named = (name: string) =>
    Array.from(el("decks").children).find((li) => li.querySelector("h2")?.textContent === name)!;
  /** Taps a deck's Edit, Copy, Delete or Share button. */
  const press = (name: string, button: "edit" | "copy" | "delete" | "share") =>
    named(name).querySelector<HTMLButtonElement>(`.${button}`)!.click();
  return { ...fake, root, el, write, entry, named, press };
}

/** Starts a round and marks `count` words correct, returning them. Needs fake timers. */
export async function play({ root, el }: ReturnType<typeof openApp>, count: number) {
  el("start").click();
  await vi.advanceTimersByTimeAsync(4000);
  const words: string[] = [];
  while (root.dataset.screen === "word" && words.length < count) {
    words.push(el("word").textContent!);
    el("correct").click();
    await vi.advanceTimersByTimeAsync(700);
  }
  return words;
}
