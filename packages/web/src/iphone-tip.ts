/** Tells an iPhone player how to lose the address bar: Safari only lets videos go full screen. */
import { loadDecks } from "./deck-store.js";
import { el } from "./el.js";

/** The words with the Share icon in front of one, which `round.css` draws. */
function withShare(after: string): (string | HTMLElement)[] {
  const share = el("span", "", "Share");
  share.className = "share";
  return ["iPhone tip: to hide the address bar, tap ", share, after];
}

/** The first line: the way to Add to Home Screen differs per browser. */
function steps(userAgent: string): (string | HTMLElement)[] {
  // Browsers inside other apps can't add to the Home Screen. Unnamed ones lack `Safari/`.
  if (/FBAN|FBAV|FB_IAB|Instagram/.test(userAgent) || !userAgent.includes("Safari/")) {
    return [
      "iPhone tip: this page is open inside another app. To hide the address bar, tap •••, then Open in external browser.",
    ];
  }
  if (userAgent.includes("CriOS/")) {
    return withShare(" in the address bar (not •••), then scroll down to Add to Home Screen.");
  }
  return withShare(" (it may be under •••), then scroll down to Add to Home Screen.");
}

/** `null` except on an iPhone with the page open in the browser. */
export function iphoneTip(win: Window): HTMLElement | null {
  // An iPad has full screen.
  if (!/iPhone|iPod/.test(win.navigator.userAgent)) return null;
  const { standalone } = win.navigator as Navigator & { standalone?: boolean };
  if (standalone === true || win.matchMedia?.("(display-mode: standalone)").matches) return null;
  const tip = el("p", "tip", ...steps(win.navigator.userAgent));
  // The Home Screen app has its own storage.
  if (loadDecks(win)?.length) {
    tip.append(el("span", "", "Decks you saved here won't move with it."));
  }
  return tip;
}
