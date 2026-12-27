import { createRound, type Mark } from "./round.js";
import type { Result } from "./tilt.js";

const SECONDS = 60;
const TICK_MS = 100;
const MARKS: Record<Mark, string> = { correct: "Correct", pass: "Passed", time: "Time ran out" };

function el(tag: string, id: string, ...children: (Node | string)[]): HTMLElement {
  const node = document.createElement(tag);
  if (id) node.id = id;
  node.append(...children);
  return node;
}

/** One round: ready, countdown, words and score. */
export function mountRound(
  root: HTMLElement,
  win: Window & typeof globalThis,
  { deck, random }: { deck: readonly string[]; random?: () => number },
): void {
  let round: ReturnType<typeof createRound>;
  let timer: number | undefined;

  const show = (screen: string, ...children: Node[]) => {
    root.dataset.screen = screen;
    root.replaceChildren(...children);
  };

  // Built once, so a tick never replaces a button while it is being tapped.
  const info = el("p", "");
  const word = el("main", "word");
  const correct = el("button", "correct", "Correct");
  const pass = el("button", "pass", "Pass");
  const play = [el("header", "bar", info), word, el("footer", "answers", correct, pass)];

  const tick = () => {
    win.clearTimeout(timer);
    const view = round.at(performance.now());
    if (view.phase !== "word" || !view.flash) delete root.dataset.flash;
    if (view.phase === "score") {
      const items = view.seen.map((entry) => el("li", "", `${entry.word} · ${MARKS[entry.mark]}`));
      const again = el("button", "again", "Play again");
      again.addEventListener("click", begin);
      show(
        "score",
        el("h1", "score", `${view.correct} correct`),
        el("ul", "seen", ...items),
        again,
      );
      return;
    }
    root.dataset.screen = view.phase;
    info.textContent = view.phase === "word" ? `${view.secondsLeft} s` : "Get ready";
    word.textContent = view.phase === "word" ? view.word : String(view.count);
    timer = win.setTimeout(tick, TICK_MS);
  };

  const begin = () => {
    round = createRound(deck, SECONDS, performance.now(), random);
    show("countdown", ...play);
    tick();
  };

  const answer = (result: Result) => {
    if (round.answer(result, performance.now())) {
      // Removing the flash and forcing a reflow restarts the animation.
      delete root.dataset.flash;
      void root.offsetWidth;
      root.dataset.flash = result === "correct" ? "green" : "red";
    }
    tick();
  };
  correct.addEventListener("click", () => answer("correct"));
  pass.addEventListener("click", () => answer("pass"));

  const start = el("button", "start", "Start");
  start.addEventListener("click", begin);
  show("ready", el("h1", "", "Chin Up"), start);
}
