import { el } from "./el.js";
import { lineHeight, sizeWord } from "./word-size.js";

/**
 * Draws the word as large as its box. `probe` is a hidden element, in the word's font, that text is
 * measured in. Sizes are layout sizes, because the page can be turned by a transform.
 */
export function createWordFit(word: HTMLElement, probe: HTMLElement) {
  let text = "";
  let drawn = "";

  const measure = (line: string, size: number, stretch: number) => {
    probe.textContent = line;
    probe.style.fontSize = `${size}px`;
    probe.style.fontStretch = `${stretch}%`;
    return probe.offsetWidth;
  };

  const fit = () => {
    if (!word.isConnected) return;
    const { clientWidth: width, clientHeight: height } = word;
    const key = JSON.stringify([text, width, height]);
    if (key === drawn) return;
    drawn = key;
    if (!width || !height) {
      word.textContent = text;
      return;
    }
    const found = sizeWord(text, { width, height }, measure);
    word.style.fontSize = `${found.size}px`;
    word.style.fontStretch = `${found.stretch}%`;
    word.style.lineHeight = String(lineHeight(text));
    // A space between the lines, so the element's text is still the card.
    word.replaceChildren(
      ...found.lines.flatMap((line, at) => [...(at ? [" "] : []), el("span", "", line)]),
    );
  };

  return {
    /** Call it on every tick: it also picks up a resized window. */
    show(next: string) {
      text = next;
      fit();
    },
    /** After a font has loaded: the same text now has another width. */
    refit() {
      drawn = "";
      fit();
    },
  };
}
