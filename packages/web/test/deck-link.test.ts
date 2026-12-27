import { deflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { packDeck, seal, unpackDeck } from "../src/deck-link.js";
import { fakeStorage } from "./fake-window.js";
import { openApp } from "./open-app.js";

const DAMAGED = "This link is damaged or incomplete. Ask for a new one.";
const DECK = {
  name: "Fête 🎉 Ünïcode",
  cards: ["Crème brûlée", "👨‍👩‍👧‍👦 👍🏽 🏳️‍🌈", "Привет мир", "こんにちは 世界", "مرحبا بالعالم", "שלום"],
};
const KINDS = [
  { kind: "compressed", format: 1 },
  { kind: "uncompressed", format: 2 },
];

/** Packs as a browser that can, or can't, compress. The format digit says which it did. */
async function pack(deck: typeof DECK, format: number) {
  if (format === 2) vi.stubGlobal("CompressionStream", undefined);
  const packed = await packDeck(deck);
  expect(packed.split(".")[0]).toBe(String(format));
  return packed;
}

/** A link made by hand, with a valid checksum, so only what is in it can be wrong. */
const craft = (format: number, text: string) =>
  seal(format, (format === 1 ? deflateSync(text) : Buffer.from(text)).toString("base64url"));
const FIVE = "Farm\nCat\nDog\nHorse\nRabbit\nGoldfish";
// `readDeck` drops blank lines, so only the size limit can refuse these.
const padded = (blanks: number) => FIVE + "\n".repeat(blanks);

describe("share-deck", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it.each(KINDS)("AC-1: a deck is identical after packing, $kind", async ({ format }) => {
    expect(await unpackDeck(await pack(DECK, format))).toEqual(DECK);
  });

  it.each(KINDS)("AC-1: the biggest allowed deck opens, $kind", async ({ format }) => {
    const biggest = {
      name: "🎲".repeat(40),
      cards: Array.from({ length: 200 }, (_, i) => String.fromCodePoint(0x1f300 + i).repeat(60)),
    };
    expect(await unpackDeck(await pack(biggest, format))).toEqual(biggest);
  });

  it.each(KINDS)("AC-3: a $kind link cut anywhere or altered is refused", async ({ format }) => {
    const packed = await pack(DECK, format);
    for (let at = 0; at < packed.length; at++) {
      const other = packed[at] === "A" ? "B" : "A";
      expect([at, await unpackDeck(packed.slice(0, at))]).toEqual([at, null]);
      const altered = packed.slice(0, at) + other + packed.slice(at + 1);
      expect([at, await unpackDeck(altered)]).toEqual([at, null]);
    }
  });

  it.each(KINDS)("AC-3: a $kind link made by hand opens under 64 KB", async ({ format }) => {
    const deck = { name: "Farm", cards: FIVE.split("\n").slice(1) };
    expect(await unpackDeck(craft(format, padded(60_000)))).toEqual(deck);
  });

  it.each([
    ["in an unknown format", () => `deck=${craft(9, FIVE)}`],
    ["with 4 cards, compressed", () => `deck=${craft(1, "Farm\nCat\nDog\nHorse\nRabbit")}`],
    ["with 4 cards, uncompressed", () => `deck=${craft(2, "Farm\nCat\nDog\nHorse\nRabbit")}`],
    ["over 64 KB, compressed", () => `deck=${craft(1, padded(70_000))}`],
    ["over 64 KB, uncompressed", () => `deck=${craft(2, padded(70_000))}`],
    ["cut inside #deck=", () => "dec"],
    ["cut short", () => `deck=${craft(1, FIVE).slice(0, -3)}`],
  ])("AC-3: a link %s shows the damaged message and stores nothing", async (_, hash) => {
    const storage = fakeStorage();
    const { root } = openApp(`?decks#${hash()}`, storage);
    await vi.waitFor(() => expect(root.textContent).toContain(DAMAGED));
    expect(root.querySelector("#save")).toBeNull();
    expect(storage.getItem("chin-up-decks")).toBeNull();
  });
});
