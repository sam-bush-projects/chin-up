import { describe, expect, it } from "vitest";
import { createRound } from "../src/round.js";

const DECK = ["Apple", "Banana", "Cherry", "Damson", "Elder"];
const MADE = 1000; // when the round is created
const FIRST = MADE + 3000; // the countdown ends and the clock starts
const END = FIRST + 60_000;

type Round = ReturnType<typeof createRound>;

const newRound = (random = () => 0) => createRound(DECK, 60, MADE, random);
const limited = (passes: number) => createRound(DECK, 60, MADE, () => 0, passes);

function wordAt(round: Round, now: number): string {
  const view = round.at(now);
  if (view.phase !== "word") throw new Error(`expected a word, got ${view.phase}`);
  return view.word;
}

function scoreAt(round: Round, now: number) {
  const view = round.at(now);
  if (view.phase !== "score") throw new Error(`expected the score, got ${view.phase}`);
  return { correct: view.correct, seen: view.seen };
}

/** Answers every word 600 ms apart and returns the words in the order shown. */
const playAll = (round: Round) =>
  DECK.map((_, i) => {
    const now = FIRST + i * 600;
    const word = wordAt(round, now);
    expect(round.answer("correct", now)).toBe(true);
    return word;
  });

describe("play-round", () => {
  it("AC-1: each word shows exactly once and the round ends before the clock does", () => {
    const round = newRound();
    expect(round.at(FIRST - 1).phase).toBe("countdown");
    expect(round.answer("correct", FIRST - 1)).toBe(false);
    const shown = playAll(round);
    expect([...shown].sort()).toEqual(DECK);
    const lastFlashEnds = FIRST + DECK.length * 600;
    expect(wordAt(round, lastFlashEnds - 1)).toBe(shown.at(-1));
    expect(scoreAt(round, lastFlashEnds)).toEqual({
      correct: 5,
      seen: shown.map((word) => ({ word, mark: "correct" })),
    });
  });

  it("AC-1: the order of the words depends on the shuffle", () => {
    expect(playAll(newRound(() => 0))).not.toEqual(playAll(newRound(() => 0.999)));
  });

  it("AC-2: the round ends at 60 seconds, the word showing is marked, later answers do nothing", () => {
    const round = newRound();
    const word = wordAt(round, END - 1);
    const score = { correct: 0, seen: [{ word, mark: "time" }] };
    expect(scoreAt(round, END)).toEqual(score);
    expect(round.answer("correct", END)).toBe(false);
    expect(round.answer("pass", END + 5000)).toBe(false);
    expect(scoreAt(round, END + 5000)).toEqual(score);
  });

  it("AC-2: an answer at the end is refused even when the timer is late", () => {
    const round = newRound();
    const word = wordAt(round, FIRST);
    expect(round.answer("correct", END)).toBe(false);
    expect(scoreAt(round, END + 1)).toEqual({ correct: 0, seen: [{ word, mark: "time" }] });
  });

  it("AC-2: time running out during a flash adds no unanswered word", () => {
    const round = newRound();
    const word = wordAt(round, END - 200);
    expect(round.answer("correct", END - 200)).toBe(true);
    expect(scoreAt(round, END)).toEqual({ correct: 1, seen: [{ word, mark: "correct" }] });
  });

  it("AC-3: a second answer within 0.6 seconds of the first does not count", () => {
    const round = newRound();
    const first = wordAt(round, FIRST + 1000);
    expect(round.answer("correct", FIRST + 1000)).toBe(true);
    expect(round.answer("pass", FIRST + 1599)).toBe(false);
    expect(wordAt(round, FIRST + 1599)).toBe(first);
    const second = wordAt(round, FIRST + 1600);
    expect(second).not.toBe(first);
    expect(round.answer("pass", FIRST + 1600)).toBe(true);
    const third = wordAt(round, FIRST + 2200);
    expect(scoreAt(round, END)).toEqual({
      correct: 1,
      seen: [
        { word: first, mark: "correct" },
        { word: second, mark: "pass" },
        { word: third, mark: "time" },
      ],
    });
  });

  it("AC-3: an answer does not count for a word the page has not been given", () => {
    const round = newRound();
    expect(round.at(FIRST - 50).phase).toBe("countdown");
    expect(round.answer("correct", FIRST + 50)).toBe(false);
    const first = wordAt(round, FIRST + 100);
    expect(round.answer("correct", FIRST + 100)).toBe(true);
    // The flash is over, but at() has not handed out the next word yet.
    expect(round.answer("pass", FIRST + 750)).toBe(false);
    const second = wordAt(round, FIRST + 800);
    expect(second).not.toBe(first);
    expect(round.answer("pass", FIRST + 800)).toBe(true);
    expect(scoreAt(round, END).seen.slice(0, 2)).toEqual([
      { word: first, mark: "correct" },
      { word: second, mark: "pass" },
    ]);
  });

  it("AC-6: after 30 seconds hidden, the same word returns with 40 seconds left", () => {
    const round = newRound();
    const word = wordAt(round, FIRST + 20_000);
    round.pause(FIRST + 20_000);
    expect(round.at(FIRST + 20_000)).toEqual({ phase: "paused" });
    expect(round.answer("correct", FIRST + 25_000)).toBe(false);
    // Longer than the time that was left.
    expect(round.at(END + 5000)).toEqual({ phase: "paused" });

    const back = END + 10_000;
    round.resume(back);
    expect(round.at(back)).toEqual({ phase: "countdown", count: 3 });
    expect(round.answer("correct", back + 2999)).toBe(false);
    expect(round.at(back + 3000)).toEqual({
      phase: "word",
      word,
      secondsLeft: 40,
      flash: null,
      refused: false,
    });
    expect(wordAt(round, back + 3000 + 39_999)).toBe(word);
    expect(scoreAt(round, back + 3000 + 40_000)).toEqual({
      correct: 0,
      seen: [{ word, mark: "time" }],
    });
  });

  it("AC-6: a second pause does not change the time left", () => {
    const round = newRound();
    wordAt(round, FIRST + 20_000);
    round.pause(FIRST + 20_000);
    round.pause(FIRST + 45_000);
    round.resume(END);
    expect(round.at(END + 3000)).toMatchObject({ phase: "word", secondsLeft: 40 });
  });

  it("AC-6: a pause in the countdown keeps the full time", () => {
    const round = newRound();
    round.pause(MADE + 1000);
    round.resume(END);
    expect(round.at(END)).toEqual({ phase: "countdown", count: 3 });
    expect(round.at(END + 3000)).toMatchObject({ phase: "word", secondsLeft: 60 });
  });

  it("AC-6: a pause during a flash keeps the answer and moves to the next word", () => {
    const round = newRound();
    const first = wordAt(round, FIRST + 1000);
    expect(round.answer("correct", FIRST + 1000)).toBe(true);
    round.pause(FIRST + 1200);
    round.resume(END);
    const view = round.at(END + 3000);
    expect(view).toMatchObject({ phase: "word", secondsLeft: 59, flash: null });
    const second = wordAt(round, END + 3000);
    expect(second).not.toBe(first);
    expect(scoreAt(round, END + 100_000)).toEqual({
      correct: 1,
      seen: [
        { word: first, mark: "correct" },
        { word: second, mark: "time" },
      ],
    });
  });

  it("AC-6: a pause during the last word's flash goes to the score", () => {
    const round = newRound();
    const shown = DECK.map((_, i) => {
      const word = wordAt(round, FIRST + i * 600);
      round.answer("correct", FIRST + i * 600);
      return word;
    });
    const now = FIRST + (DECK.length - 1) * 600 + 200;
    round.pause(now);
    expect(scoreAt(round, now)).toEqual({
      correct: 5,
      seen: shown.map((word) => ({ word, mark: "correct" })),
    });
  });

  it("AC-6: a pause during a flash that outlasts the clock goes to the score", () => {
    const round = newRound();
    const word = wordAt(round, END - 200);
    round.answer("correct", END - 200);
    round.pause(END - 50);
    expect(scoreAt(round, END - 50)).toEqual({ correct: 1, seen: [{ word, mark: "correct" }] });
  });

  it("AC-6: pause and resume do nothing once the round is over", () => {
    const round = newRound();
    wordAt(round, FIRST);
    const score = scoreAt(round, END);
    round.pause(END + 100);
    expect(scoreAt(round, END + 100)).toEqual(score);
    round.resume(END + 200);
    expect(scoreAt(round, END + 200)).toEqual(score);
  });

  it("AC-8: with 3 passes, a fourth is refused and the word stays", () => {
    const round = limited(3);
    const passed = [0, 1, 2].map((i) => {
      const now = FIRST + i * 600;
      const word = wordAt(round, now);
      expect(round.answer("pass", now)).toBe(true);
      // Using the last pass is not yet a refused one.
      expect(round.at(now)).toMatchObject({ flash: "pass", refused: false });
      return word;
    });
    const now = FIRST + 1800;
    const word = wordAt(round, now);
    expect(round.at(now)).toMatchObject({ refused: false });
    expect(round.answer("pass", now)).toBe(false);
    expect(round.at(now)).toMatchObject({ phase: "word", word, flash: null, refused: true });
    expect(round.at(now + 5000)).toMatchObject({ word, flash: null, refused: true });

    // No flash and no lock, so Correct counts straight away.
    expect(round.answer("correct", now + 5000)).toBe(true);
    const next = wordAt(round, now + 5600);
    expect(next).not.toBe(word);
    expect(round.at(now + 5600)).toMatchObject({ refused: false });
    expect(round.answer("pass", now + 5600)).toBe(false);
    expect(scoreAt(round, END)).toEqual({
      correct: 1,
      seen: [
        ...passed.map((shown) => ({ word: shown, mark: "pass" })),
        { word, mark: "correct" },
        { word: next, mark: "time" },
      ],
    });
  });

  it("AC-8: with passes set to none, the first pass is refused", () => {
    const round = limited(0);
    const word = wordAt(round, FIRST);
    expect(round.at(FIRST)).toMatchObject({ refused: false });
    expect(round.answer("pass", FIRST)).toBe(false);
    expect(round.at(FIRST)).toMatchObject({ phase: "word", word, flash: null, refused: true });
    expect(scoreAt(round, END)).toEqual({ correct: 0, seen: [{ word, mark: "time" }] });
  });

  it("AC-8: correct answers use no passes", () => {
    const round = limited(3);
    (["correct", "pass", "pass", "pass"] as const).forEach((result, i) => {
      const now = FIRST + i * 600;
      wordAt(round, now);
      expect(round.answer(result, now)).toBe(true);
    });
    wordAt(round, FIRST + 2400);
    expect(round.answer("pass", FIRST + 2400)).toBe(false);
  });

  it("AC-8: a pass ignored for another reason uses no pass and is not refused", () => {
    const round = limited(1);
    expect(round.answer("pass", FIRST - 100)).toBe(false); // countdown
    expect(round.answer("pass", FIRST + 50)).toBe(false); // word not given yet
    expect(round.at(FIRST + 100)).toMatchObject({ refused: false });
    round.pause(FIRST + 100);
    expect(round.answer("pass", FIRST + 200)).toBe(false); // paused
    round.resume(FIRST + 1000);
    const go = FIRST + 4000;
    wordAt(round, go);
    expect(round.at(go)).toMatchObject({ refused: false });
    expect(round.answer("correct", go)).toBe(true);
    expect(round.answer("pass", go + 100)).toBe(false); // flash
    expect(round.at(go + 100)).toMatchObject({ flash: "correct", refused: false });
    wordAt(round, go + 600);
    expect(round.at(go + 600)).toMatchObject({ refused: false });
    // The one pass is still there.
    expect(round.answer("pass", go + 600)).toBe(true);
  });

  it("AC-8: a pause clears the refusal", () => {
    const round = limited(0);
    const word = wordAt(round, FIRST);
    round.answer("pass", FIRST);
    expect(round.at(FIRST)).toMatchObject({ refused: true });
    round.pause(FIRST + 100);
    round.resume(FIRST + 200);
    expect(round.at(FIRST + 3200)).toMatchObject({ phase: "word", word, refused: false });
  });
});
