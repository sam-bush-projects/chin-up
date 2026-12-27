import { describe, expect, it, vi } from "vitest";
import { unpackDeck } from "../src/deck-link.js";
import { fakeStorage } from "./fake-window.js";
import { openApp } from "./open-app.js";

const KEY = "chin-up-decks";
const CARDS = ["<img src=x onerror=alert(1)>", "Crème brûlée", "Lighthouse", "こんにちは", "🎉"];
const DECK = { id: "a", name: "Odd things", cards: CARDS };
const OWN = { id: "b", name: "Odd things", cards: ["Cat", "Dog", "Horse", "Rabbit", "Goldfish"] };
const LINK = /^https:\/\/chinup\.test\/\?decks#deck=./;
const NOTE = "This link is long. Some apps may cut it off.";
const BARN = { name: "Barn", cards: [...OWN.cards, "Goat"] };
// Varied cards, so compressing can't bring the link under 2,000 characters.
const LONG = {
  id: "l",
  name: "Long one",
  cards: Array.from({ length: 200 }, (_, card) =>
    Array.from({ length: 8 }, (_, part) =>
      (Math.imul(card * 8 + part + 1, 2654435761) >>> 0).toString(36),
    )
      .join("")
      .slice(0, 60),
  ),
};

function phone(...decks: (typeof DECK)[]) {
  const storage = fakeStorage();
  storage.setItem(KEY, JSON.stringify(decks));
  return storage;
}

/** The deck list with this deck on it, once its Share button is ready. */
async function sender(navigator: object, deck = DECK, address = "?decks") {
  const app = openApp(address, phone(deck));
  Object.assign(app.navigator, navigator);
  const button = () => app.named(deck.name).querySelector<HTMLButtonElement>(".share")!;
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

const shareSheet = () => vi.fn<(data: { url: string }) => Promise<void>>(async () => {});
const clipboard = () => vi.fn<(link: string) => Promise<void>>(async () => {});
const settle = () => new Promise((done) => setTimeout(done, 50));
const stored = (storage: ReturnType<typeof fakeStorage>) =>
  JSON.parse(storage.getItem(KEY)!) as (typeof DECK)[];
const unpack = (link: string) => unpackDeck(link.split("#deck=")[1]!);

/** A phone with no decks, just after a new one is saved. */
function savedNew(storage = phone()) {
  const app = openApp("?decks", storage);
  app.write(BARN.name, BARN.cards.join("\n"));
  return { ...app, storage };
}

const backupButton = (app: ReturnType<typeof openApp>) =>
  app.root.querySelector<HTMLButtonElement>("#backup");

/** The backup button just after a save, once its link is ready. */
async function backup(app: ReturnType<typeof openApp>) {
  expect(backupButton(app)?.textContent).toBe("Keep a backup link");
  const button = backupButton(app)!;
  expect(button.disabled).toBe(true);
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  return button;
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

  it.each(["shared", "copied", "failed"])(
    "AC-6: a long link that is %s shows the note and still opens",
    async (result) => {
      const share = shareSheet();
      const writeText = result === "copied" ? clipboard() : vi.fn(refusal("NotAllowedError"));
      const navigator = result === "shared" ? { share } : { clipboard: { writeText } };
      const app = await sender(navigator, LONG);
      app.press(LONG.name, "share");
      await vi.waitFor(() =>
        expect(app.root.querySelector("#message #long-link")?.textContent).toBe(NOTE),
      );

      const field = app.root.querySelector<HTMLInputElement>("input#link");
      if (result === "copied") expect(app.el("message").textContent).toContain("Link copied");
      if (result === "failed") expect(field).not.toBeNull();
      const link =
        result === "shared"
          ? share.mock.calls[0]![0].url
          : result === "copied"
            ? writeText.mock.calls[0]![0]
            : field!.value;
      expect(link.length).toBeGreaterThan(2000);

      const opened = openApp(link, phone());
      await vi.waitFor(() => expect(opened.root.querySelector("#save")).not.toBeNull());
      expect(Array.from(opened.root.querySelectorAll("#cards li"), (li) => li.textContent)).toEqual(
        LONG.cards,
      );
    },
  );

  it("AC-6: the note starts at 2,001 characters, address included, not at 2,000", async () => {
    const tap = async (address: string) => {
      const writeText = clipboard();
      const app = await sender({ clipboard: { writeText } }, DECK, address);
      app.press(DECK.name, "share");
      await vi.waitFor(() => expect(app.el("message").textContent).toContain("Link copied"));
      await settle();
      return { app, length: writeText.mock.calls[0]![0].length };
    };
    // A longer path makes the same deck's link longer by as much.
    const short = await tap("?decks");
    expect(short.app.root.querySelector("#long-link")).toBeNull();
    const padded = (length: number) => `/${"p".repeat(length - short.length)}?decks`;

    const under = await tap(padded(2000));
    expect(under.length).toBe(2000);
    expect(under.app.root.querySelector("#long-link")).toBeNull();

    const over = await tap(padded(2001));
    expect(over.length).toBe(2001);
    expect(over.app.el("long-link")?.textContent).toBe(NOTE);
  });

  it("AC-6: the next tap clears the note", async () => {
    const app = openApp("?decks", phone(LONG, DECK));
    Object.assign(app.navigator, { share: shareSheet() });
    const tap = async (name: string) => {
      const button = app.named(name).querySelector<HTMLButtonElement>(".share")!;
      await vi.waitFor(() => expect(button.disabled).toBe(false));
      button.click();
      await settle();
    };
    await tap(LONG.name);
    expect(app.el("message").textContent).toBe(NOTE);
    await tap(DECK.name);
    expect(app.el("message").textContent).toBe("");
  });

  it.each([
    {
      after: "a new deck",
      save: async () => savedNew(),
      deck: BARN,
    },
    {
      after: "an edit",
      save: async () => {
        const app = openApp("?decks", phone(OWN));
        app.press(OWN.name, "edit");
        app.write(BARN.name, BARN.cards.join("\n"));
        return app;
      },
      deck: BARN,
    },
    {
      after: "a copy",
      save: async () => {
        const app = openApp("?decks", phone(OWN));
        app.press(OWN.name, "copy");
        return app;
      },
      deck: { name: `${OWN.name} copy`, cards: OWN.cards },
    },
    {
      after: "saving a shared link",
      save: async () => {
        const app = await receive();
        app.el("save").click();
        return app;
      },
      deck: { name: DECK.name, cards: CARDS },
    },
  ])("AC-7: after $after, the backup button shares the deck as saved", async ({ save, deck }) => {
    const app = await save();
    const share = shareSheet();
    Object.assign(app.navigator, { share });
    const button = await backup(app);
    const position = button.compareDocumentPosition(app.el("decks"));
    expect(position).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    button.click();
    // No await since the tap: a phone refuses a share sheet opened later.
    expect(share).toHaveBeenCalledOnce();
    const link = share.mock.calls[0]![0].url;
    expect(link).toMatch(LINK);
    expect(await unpack(link)).toEqual(deck);
  });

  it.each(["copied", "shown"])(
    "AC-7: with no share sheet, the backup link is %s, as with Share",
    async (result) => {
      const writeText = result === "copied" ? clipboard() : vi.fn(refusal("NotAllowedError"));
      const app = savedNew();
      Object.assign(app.navigator, { clipboard: { writeText } });
      (await backup(app)).click();
      if (result === "copied") {
        await vi.waitFor(() => expect(app.el("message").textContent).toBe("Link copied"));
        expect(await unpack(writeText.mock.calls[0]![0])).toEqual(BARN);
      } else {
        await vi.waitFor(() => expect(app.root.querySelector("input#link")).not.toBeNull());
        expect(await unpack(app.el<HTMLInputElement>("link").value)).toEqual(BARN);
      }
    },
  );

  it("AC-7: ignoring the backup button leaves the deck saved, and a reload drops it", async () => {
    const share = shareSheet();
    const app = savedNew();
    Object.assign(app.navigator, { share });
    await backup(app);
    expect(share).not.toHaveBeenCalled();
    expect(stored(app.storage)).toEqual([{ id: expect.any(String), ...BARN }]);

    const reopened = openApp("?decks", app.storage);
    expect(reopened.named(BARN.name)).toBeDefined();
    expect(backupButton(reopened)).toBeNull();
  });

  it.each(["Cancel", "a delete", "a refused save"])(
    "AC-7: the backup button is gone after %s",
    async (then) => {
      const app = savedNew();
      await backup(app);
      if (then === "Cancel") {
        app.el("new").click();
        app.el("cancel").click();
      } else if (then === "a delete") {
        app.win.confirm = () => true;
        app.press(BARN.name, "delete");
        expect(stored(app.storage)).toEqual([]);
      } else {
        app.storage.setItem = () => {
          throw new Error("QuotaExceededError");
        };
        app.press(BARN.name, "copy");
        expect(app.el("message").textContent).toBe("Couldn't save on this phone");
      }
      expect(app.root.dataset.screen).toBe("decks");
      expect(backupButton(app)).toBeNull();
    },
  );
});
