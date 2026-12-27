import { describe, expect, it } from "vitest";
import { createRound } from "../src/round.js";

const DECK = ["Apple", "Banana", "Cherry", "Damson", "Elder"];
const MADE = 1000; // when the round is created
const FIRST = MADE + 3000; // the countdown ends and the clock starts
const END = FIRST + 60_000;

type Round = ReturnType<typeof createRound>;

const newRound = (random = () => 0) => createRound(DECK, 60, MADE, random);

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
});
