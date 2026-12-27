import { vi } from "vitest";
import { mountApp } from "../src/app.js";
import { fakeStorage, fakeWindow } from "./fake-window.js";

/** Opens the app at an address. "blocked" is a phone where reading `localStorage` throws. */
export function openApp(
  search: string,
  storage: ReturnType<typeof fakeStorage> | "blocked" = fakeStorage(),
) {
  const fake = fakeWindow(undefined, storage === "blocked" ? fakeStorage() : storage);
  Object.assign(fake.win, { location: { search } });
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
  return { ...fake, root, el, write, entry };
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
