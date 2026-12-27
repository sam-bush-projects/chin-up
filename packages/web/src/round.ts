/** Round rules: word order, countdown, clock, answers and score. No DOM. */
import type { Result } from "./tilt.js";

export type Mark = Result | "time";

export type View =
  | { phase: "countdown"; count: number }
  | { phase: "word"; word: string; secondsLeft: number; flash: Result | null }
  | { phase: "score"; correct: number; seen: { word: string; mark: Mark }[] };

const COUNTDOWN_MS = 3000;
const FLASH_MS = 600;

function shuffle(deck: readonly string[], random: () => number): string[] {
  const words = [...deck];
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [words[i], words[j]] = [words[j]!, words[i]!];
  }
  return words;
}

/** Every `now` is in milliseconds on one clock, and never goes back. */
export function createRound(
  deck: readonly string[],
  seconds: number,
  now: number,
  random: () => number = Math.random,
) {
  const words = shuffle(deck, random);
  const start = now + COUNTDOWN_MS;
  const end = start + seconds * 1000;
  const seen: { word: string; mark: Mark }[] = [];
  let index = 0;
  let flash: { result: Result; until: number } | null = null;
  let over = false;

  // Catches up to `now`, so a late timer changes nothing.
  const advance = (now: number) => {
    if (over) return;
    // A flash that lasts until the end or later never shows the next word.
    if (flash && now >= flash.until && flash.until < end) {
      flash = null;
      index++;
    }
    if (index === words.length) {
      over = true;
    } else if (now >= end) {
      if (!flash) seen.push({ word: words[index]!, mark: "time" });
      over = true;
    }
  };

  return {
    at(now: number): View {
      advance(now);
      if (over) {
        const correct = seen.filter(({ mark }) => mark === "correct").length;
        return { phase: "score", correct, seen };
      }
      if (now < start) return { phase: "countdown", count: Math.ceil((start - now) / 1000) };
      const secondsLeft = Math.ceil((end - now) / 1000);
      return { phase: "word", word: words[index]!, secondsLeft, flash: flash?.result ?? null };
    },

    /** False when the answer is ignored. */
    answer(result: Result, now: number): boolean {
      advance(now);
      // An answer exactly when the countdown ends counts; one exactly at the end does not.
      if (over || now < start || flash) return false;
      seen.push({ word: words[index]!, mark: result });
      flash = { result, until: now + FLASH_MS };
      return true;
    },
  };
}
