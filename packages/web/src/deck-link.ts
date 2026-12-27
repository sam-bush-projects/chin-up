/** A deck packed into a link, and the link handed on. */
import { readDeck } from "./deck.js";
import type { Deck } from "./deck.js";

// The most a link may unpack to, so a hostile one can't fill the phone's memory.
const LIMIT = 64 * 1024;

/** `<format>.<data>.<checksum>`. The checksum (FNV-1a) catches a cut link; it is not security. */
export function seal(format: number, data: string): string {
  const body = `${format}.${data}`;
  let hash = 0x811c9dc5;
  for (let at = 0; at < body.length; at++) {
    hash = Math.imul(hash ^ body.charCodeAt(at), 0x01000193) >>> 0;
  }
  return `${body}.${hash.toString(36)}`;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

/** Runs bytes through a compression stream. `null`, and it stops, once the result passes `limit`. */
async function through(
  stream: CompressionStream | DecompressionStream,
  bytes: Uint8Array<ArrayBuffer>,
  limit = Infinity,
) {
  const writer = stream.writable.getWriter();
  // A piece at a time: a browser unpacks each write whole, up to 1,000 times its size.
  const feed = async () => {
    for (let at = 0; at < bytes.length; at += 512) await writer.write(bytes.subarray(at, at + 512));
    await writer.close();
  };
  // Bad data fails the reading below too, which is where it is handled.
  feed().catch(() => {});
  const reader = stream.readable.getReader();
  const all: number[] = [];
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    for (const byte of next.value as Uint8Array) all.push(byte);
    if (all.length > limit) {
      await reader.cancel();
      return null;
    }
  }
  return new Uint8Array(all);
}

/** Format 1 is compressed, format 2 is for a browser that can't compress. */
export async function packDeck({ name, cards }: Deck): Promise<string> {
  const bytes = new TextEncoder().encode([name, ...cards].join("\n"));
  if (!globalThis.CompressionStream) return seal(2, toBase64(bytes));
  const small = await through(new CompressionStream("deflate"), bytes);
  return seal(1, toBase64(small!));
}

/** `null` for a link that is damaged, too big or breaks a deck rule. */
export async function unpackDeck(packed: string): Promise<Deck | null> {
  const [format = "", data = ""] = packed.split(".");
  if (packed !== seal(Number(format), data) || (format !== "1" && format !== "2")) return null;
  try {
    const raw = fromBase64(data);
    const bytes =
      format === "1" ? await through(new DecompressionStream("deflate"), raw, LIMIT) : raw;
    if (!bytes || bytes.length > LIMIT) return null;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const [name = "", ...cards] = text.split("\n");
    const read = readDeck(name, cards.join("\n"));
    return "deck" in read ? read.deck : null;
  } catch {
    return null;
  }
}

export async function deckLink(win: Window, deck: Deck): Promise<string> {
  const { origin, pathname } = win.location;
  return `${origin}${pathname}?decks#deck=${await packDeck(deck)}`;
}

/** Some apps may cut off a link this long. */
export const isLong = (link: string) => link.length > 2000;

/** Opens the share sheet, or copies the link. Call it inside a tap, with no `await` before. */
export async function shareLink(win: Window, name: string, link: string) {
  if (typeof win.navigator.share === "function") {
    try {
      await win.navigator.share({ title: name, url: link });
      return "shared";
    } catch (error) {
      // The player closed the sheet.
      if ((error as Error).name === "AbortError") return "shared";
    }
  }
  try {
    await win.navigator.clipboard.writeText(link);
    return "copied";
  } catch {
    return "failed";
  }
}
