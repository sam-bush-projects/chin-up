/** Tells an iPhone player how to lose the address bar: Safari only lets videos go full screen. */
import { loadDecks } from "./deck-store.js";
import { el } from "./el.js";

/** `null` except on an iPhone with the page open in the browser. */
export function iphoneTip(win: Window): HTMLElement | null {
  // An iPad has full screen.
  if (!/iPhone|iPod/.test(win.navigator.userAgent)) return null;
  const { standalone } = win.navigator as Navigator & { standalone?: boolean };
  if (standalone === true || win.matchMedia?.("(display-mode: standalone)").matches) return null;
  const tip = el(
    "p",
    "tip",
    "iPhone tip: to hide the address bar, tap Share (it may be under •••), then Add to Home Screen.",
  );
  // The Home Screen app has its own storage.
  if (loadDecks(win)?.length) {
    tip.append(el("span", "", "Decks you saved here won't move with it."));
  }
  return tip;
}
