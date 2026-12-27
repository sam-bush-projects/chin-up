/** How big the word on the screen can be. No DOM: the caller measures the text. */

export interface Space {
  width: number;
  height: number;
}

/** The width of a line at a font size, at a font stretch in percent. */
export type Measure = (line: string, size: number, stretch: number) => number;

const NARROWEST = 62;
const WIDEST = 125;

/** Capitals can sit close together. Accents, emoji and what hangs below them, like Q's tail, can't. */
export const lineHeight = (text: string): number =>
  /[^ -~]/.test(text) ? 1.2 : /[q,;()[\]{}@_|]/i.test(text) ? 1.1 : 0.8;

/** The highest number from `low` to `high` that passes, or `low`. Passing must stop only once. */
function highest(low: number, high: number, passes: (n: number) => boolean): number {
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (passes(middle)) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Fills each line with as many words as the limit allows. A word is never cut. */
function wrap(words: string[], limit: number, width: (line: string) => number): string[] {
  const lines = [words[0]!];
  for (const word of words.slice(1)) {
    const longer = `${lines.at(-1)} ${word}`;
    if (width(longer) <= limit) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** The largest whole size at which all of the text fits, its lines and its font stretch. */
export function sizeWord(
  text: string,
  space: Space,
  measure: Measure,
): { size: number; lines: string[]; stretch: number } {
  const words = text.split(" ");
  const height = lineHeight(text);
  const narrow = (size: number) => (line: string) => measure(line, size, NARROWEST);
  const rows = (size: number) => Math.floor(space.height / (size * height));

  const size = highest(0, Math.floor(space.height / height), (n) => {
    const width = narrow(n);
    return (
      words.every((word) => width(word) <= space.width) &&
      wrap(words, space.width, width).length <= rows(n)
    );
  });

  // Of the breaks that fit, the ones with the shortest widest line can be stretched the most.
  const width = narrow(size);
  const longest = Math.max(...words.map(width));
  const limits = words
    .flatMap((_, from) =>
      words.slice(from).map((__, to) => width(words.slice(from, from + to + 1).join(" "))),
    )
    .filter((limit) => limit >= longest && limit <= space.width)
    .sort((a, b) => a - b);
  const best = highest(0, limits.length - 1, (n) => {
    return wrap(words, limits[limits.length - 1 - n]!, width).length <= rows(size);
  });
  const lines = wrap(words, limits[limits.length - 1 - best] ?? space.width, width);

  const stretch = highest(NARROWEST, WIDEST, (n) =>
    lines.every((line) => measure(line, size, n) <= space.width),
  );
  return { size, lines, stretch };
}
