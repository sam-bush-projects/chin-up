import { el } from "./el.js";

/** A paragraph of the note, with its lead-in in bold. */
const part = (lead: string, text: string) => el("p", "", el("strong", "", lead), text);

/** The privacy note. */
export function mountPrivacy(root: HTMLElement): void {
  const back = el("a", "", "Decks");
  back.setAttribute("href", "?decks");
  root.dataset.screen = "privacy";
  root.replaceChildren(
    el("h1", "", "Privacy"),
    el("p", "", "Chin Up has no accounts, ads or cookies."),
    part(
      "Your decks",
      " stay on your phone. We never see them. A link you share holds the whole deck, so anyone who has the link can read it, and so can the app you send it with.",
    ),
    part("Tilt", " is read on your phone during a round. It is never sent anywhere."),
    part(
      "Visits",
      " to the deck list are counted with Cloudflare Web Analytics. It tells us the country, the type of device, the browser and system, the site you came from, how the page was opened (such as a link, a reload, the back button or a saved copy), how fast it loaded and answered your taps, which part of it was largest, moved or was tapped, and how much memory it used. It uses no cookies, and Cloudflare says it doesn't store your IP address with the counts.",
    ),
    part(
      "Hosting",
      " is by Cloudflare, which handles every request to the site, as any web host does.",
    ),
    back,
  );
}
