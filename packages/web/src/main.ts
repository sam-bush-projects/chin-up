import { mountPage } from "./page.js";
import { mountRound } from "./round-page.js";
import { SAMPLE_DECK } from "./sample-deck.js";

const root = document.getElementById("app")!;
// The tilt test keeps the main address until its live checks are recorded.
if (new URLSearchParams(window.location.search).has("round")) {
  mountRound(root, window, { deck: SAMPLE_DECK });
} else {
  mountPage(root, window);
}
