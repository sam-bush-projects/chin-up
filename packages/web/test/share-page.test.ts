import { describe, expect, it, vi } from "vitest";
import { unpackDeck } from "../src/deck-link.js";
import { fakeStorage } from "./fake-window.js";
import { openApp } from "./open-app.js";

const KEY = "chin-up-decks";
const CARDS = ["<img src=x onerror=alert(1)>", "Crème brûlée", "Lighthouse", "こんにちは", "🎉"];
const DECK = { id: "a", name: "Odd things", cards: CARDS };
const OWN = { id: "b", name: "Odd things", cards: ["Cat", "Dog", "Horse", "Rabbit", "Goldfish"] };
const LINK = /^https:\/\/chinup\.test\/\?decks#deck=./;

function phone(...decks: (typeof DECK)[]) {
  const storage = fakeStorage();
  storage.setItem(KEY, JSON.stringify(decks));
  return storage;
}

/** The deck list with DECK on it, once its Share button is ready. */
async function sender(navigator: object) {
  const app = openApp("?decks", phone(DECK));
  Object.assign(app.navigator, navigator);
  const button = () => app.named(DECK.name).querySelector<HTMLButtonElement>(".share")!;
  expect(button().disabled).toBe(true);
  await vi.waitFor(() => expect(button().disabled).toBe(false));
  return app;
}

/** The link that Share hands to the phone's share sheet. */
async function sharedLink() {
  const share = vi.fn<(data: { url: string }) => Promise<void>>(async () => {});
  (await sender({ share })).press(DECK.name, "share");
  return share.mock.calls[0]![0].url;
}

/** Another phone opens the link and sees the preview. */
async function receive(storage = phone(OWN), manager?: object) {
  const app = openApp(await sharedLink(), storage, manager);
  await vi.waitFor(() => expect(app.root.querySelector("#save")).not.toBeNull());
  return { ...app, storage };
}

describe("share-deck", () => {
  it("AC-2: the preview shows every card; Save adds one deck and clears the address", async () => {
    const persist = vi.fn(async () => true);
    const app = await receive(phone(OWN), { persist, persisted: async () => false });
    expect(app.root.dataset.screen).toBe("shared");
    for (const text of [DECK.name, "5 cards", ...CARDS]) {
      expect(app.root.textContent).toContain(text);
    }
    expect(document.querySelector("img")).toBeNull();
    app.resize(390, 844);
    app.tilt(90, 0);
    expect(app.root.dataset.turn).toBeUndefined();
    expect(app.storage.getItem(KEY)).toBe(JSON.stringify([OWN]));
    expect(persist).not.toHaveBeenCalled();

    app.el("save").click();
    await vi.waitFor(() => expect(app.root.dataset.screen).toBe("decks"));
    expect(JSON.parse(app.storage.getItem(KEY)!)).toEqual([
      OWN,
      { id: expect.any(String), name: DECK.name, cards: CARDS },
    ]);
    expect([app.win.location.search, app.win.location.hash]).toEqual(["?decks", ""]);
    expect(persist).toHaveBeenCalledOnce();
  });

  it("AC-2: Don't save stores nothing and clears the address", async () => {
    const app = await receive();
    app.el("discard").click();
    await vi.waitFor(() => expect(app.root.dataset.screen).toBe("decks"));
    expect(app.storage.getItem(KEY)).toBe(JSON.stringify([OWN]));
    expect(app.win.location.hash).toBe("");
  });

  it("AC-2: a save the phone refuses says so and keeps the preview", async () => {
    const storage = phone(OWN);
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    const app = await receive(storage);
    app.el("save").click();
    await vi.waitFor(() => expect(app.root.textContent).toContain("Couldn't save on this phone"));
    expect(app.root.dataset.screen).toBe("shared");
    expect(app.root.textContent).toContain("Lighthouse");
  });

  it("AC-2: a link opened in a tab already showing the app reloads it", () => {
    const app = openApp("?decks", phone());
    app.win.dispatchEvent(new Event("hashchange"));
    expect(app.win.location.reload).not.toHaveBeenCalled();
    app.win.location.hash = "deck=anything";
    app.win.dispatchEvent(new Event("hashchange"));
    expect(app.win.location.reload).toHaveBeenCalledOnce();
  });

  const refusal = (name: string) => async () => {
    throw new DOMException("no", name);
  };

  it.each([
    { when: "there is no share sheet", result: "copied" },
    { when: "there is no clipboard either", clipboard: "missing", result: "shown" },
    { when: "copying is refused", clipboard: "refused", result: "shown" },
    { when: "the share sheet fails", share: "NotAllowedError", result: "copied" },
    { when: "the share sheet is closed", share: "AbortError", result: "nothing" },
  ])("AC-4: when $when, the link is $result", async ({ share, clipboard, result }) => {
    const writeText = vi.fn<(link: string) => Promise<void>>(
      clipboard === "refused" ? refusal("NotAllowedError") : async () => {},
    );
    const app = await sender({
      share: share && vi.fn(refusal(share)),
      clipboard: clipboard === "missing" ? undefined : { writeText },
    });
    expect(app.named("Sample deck").querySelector(".share")).toBeNull();
    app.press(DECK.name, "share");
    const shown = () => app.root.querySelector<HTMLInputElement>("input#link");
    const message = () => app.el("message").textContent;

    if (result === "copied") {
      await vi.waitFor(() => expect(message()).toBe("Link copied"));
      const link = writeText.mock.calls[0]![0];
      expect(link).toMatch(LINK);
      expect(await unpackDeck(link.split("#deck=")[1]!)).toEqual({ name: DECK.name, cards: CARDS });
    } else if (result === "shown") {
      await vi.waitFor(() => expect(shown()?.value).toMatch(LINK));
      expect(shown()!.readOnly).toBe(true);
      expect(message()).not.toContain("Link copied");
    } else {
      await new Promise((done) => setTimeout(done, 50));
      expect(writeText).not.toHaveBeenCalled();
      expect(message()).toBe("");
      expect(shown()).toBeNull();
    }
  });

  it("AC-4: the share sheet opens inside the tap, with the link ready", async () => {
    const share = vi.fn<(data: { url: string }) => Promise<void>>(async () => {});
    const app = await sender({ share });
    app.press(DECK.name, "share");
    // No await since the tap: a phone refuses a share sheet opened later.
    expect(share).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ url: expect.stringMatching(LINK) }),
    );
  });
});
