/** Round rules: word order, countdown, clock, answers and score. No DOM. */
import type { Result } from "./tilt.js";

export type Mark = Result | "time";

export type View =
  | { phase: "countdown"; count: number }
  | { phase: "word"; word: string; secondsLeft: number; flash: Result | null; refused: boolean }
  | { phase: "paused" }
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
  passes = Infinity,
  countdown = COUNTDOWN_MS,
) {
  const words = shuffle(deck, random);
  let start = now + countdown;
  let end = start + seconds * 1000;
  const seen: { word: string; mark: Mark }[] = [];
  let index = 0;
  let flash: { result: Result; until: number } | null = null;
  let over = false;
  // Milliseconds left on the clock while paused.
  let left: number | null = null;
  // The last word at() handed out to be answered.
  let given: number | null = null;
  // The word a pass was last refused on.
  let refusedOn: number | null = null;

  // Catches up to `now`, so a late timer changes nothing.
  const advance = (now: number) => {
    if (over || left !== null) return;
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
      if (left !== null) return { phase: "paused" };
      if (now < start) return { phase: "countdown", count: Math.ceil((start - now) / 1000) };
      const secondsLeft = Math.ceil((end - now) / 1000);
      if (!flash) given = index;
      return {
        phase: "word",
        word: words[index]!,
        secondsLeft,
        flash: flash?.result ?? null,
        refused: refusedOn === index,
      };
    },

    /** False when the answer is ignored. */
    answer(result: Result, now: number): boolean {
      advance(now);
      // An answer exactly when the countdown ends counts; one exactly at the end does not.
      if (over || left !== null || now < start || flash || given !== index) return false;
      if (result === "pass" && seen.filter(({ mark }) => mark === "pass").length >= passes) {
        refusedOn = index;
        return false;
      }
      seen.push({ word: words[index]!, mark: result });
      flash = { result, until: now + FLASH_MS };
      return true;
    },

    /** Stops the clock. An answer still flashing is kept, and its word is done. */
    pause(now: number): void {
      advance(now);
      if (over || left !== null) return;
      if (flash) {
        over = ++index === words.length || flash.until >= end;
        flash = null;
      }
      left = end - Math.max(now, start);
      refusedOn = null;
    },

    /** Counts down again, then carries on with the time that was left. */
    resume(now: number, countdown = COUNTDOWN_MS): void {
      if (over || left === null) return;
      start = now + countdown;
      end = start + left;
      left = null;
      given = null;
    },
  };
}
