import { el } from "./el.js";
import { goFullScreen } from "./full-screen.js";
import { startTilt } from "./permission.js";
import { createRound, type Mark } from "./round.js";
import { createDetector, facingAngle, type Result } from "./tilt.js";
import { createWakeLock } from "./wake-lock.js";
import { createDirection } from "./word-direction.js";

const SECONDS = 60;
const TICK_MS = 100;
const MARKS: Record<Mark, string> = { correct: "Correct", pass: "Passed", time: "Time ran out" };

/** One round: ready, countdown, words, pause and score. */
export function mountRound(
  root: HTMLElement,
  win: Window & typeof globalThis,
  { deck, random }: { deck: readonly string[]; random?: () => number },
): void {
  let round: ReturnType<typeof createRound>;
  let timer: number | undefined;
  let detect = createDetector();
  const wakeLock = createWakeLock(win);
  const direction = createDirection();

  // Every screen but ready is held sideways.
  const turn = (beta?: number, gamma?: number) => {
    const way = direction(win.innerHeight > win.innerWidth, beta, gamma);
    if (root.dataset.screen !== "ready") root.dataset.turn = way;
  };
  win.addEventListener("resize", () => turn());

  const show = (screen: string, ...children: Node[]) => {
    root.dataset.screen = screen;
    root.replaceChildren(...children);
    turn();
  };

  // Built once, so a tick never replaces a button while it is being tapped.
  const status = el("p", "status");
  const info = el("p", "");
  const word = el("main", "word");
  const correct = el("button", "correct", "Correct");
  const pass = el("button", "pass", "Pass");
  const play = [el("header", "bar", status, info), word, el("footer", "answers", correct, pass)];

  const tick = () => {
    win.clearTimeout(timer);
    const view = round.at(performance.now());
    if (view.phase !== "word" || !view.flash) delete root.dataset.flash;
    if (view.phase === "paused") {
      const resume = el("button", "resume", "Resume");
      resume.addEventListener("click", () => {
        wakeLock.on();
        goFullScreen(win);
        round.resume(performance.now());
        show("countdown", ...play);
        tick();
      });
      show("paused", resume);
      return;
    }
    if (view.phase === "score") {
      wakeLock.off();
      const items = view.seen.map((entry) => el("li", "", `${entry.word} · ${MARKS[entry.mark]}`));
      const again = el("button", "again", "Play again");
      again.addEventListener("click", () => {
        wakeLock.on();
        goFullScreen(win);
        begin();
      });
      show(
        "score",
        el("h1", "score", `${view.correct} correct`),
        el("ul", "seen", ...items),
        again,
      );
      return;
    }
    // Each word screen after a countdown needs the phone upright again.
    if (view.phase === "word" && root.dataset.screen !== "word") detect = createDetector();
    root.dataset.screen = view.phase;
    info.textContent = view.phase === "word" ? `${view.secondsLeft} s` : "Get ready";
    word.textContent = view.phase === "word" ? view.word : String(view.count);
    timer = win.setTimeout(tick, TICK_MS);
  };

  const begin = () => {
    round = createRound(deck, SECONDS, performance.now(), random);
    if (win.document.hidden) round.pause(performance.now());
    show("countdown", ...play);
    tick();
  };

  win.document.addEventListener("visibilitychange", () => {
    const { screen } = root.dataset;
    if (!win.document.hidden || (screen !== "countdown" && screen !== "word")) return;
    round.pause(performance.now());
    tick();
  });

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
  const reading = (beta: number, gamma: number) => {
    turn(beta, gamma);
    if (root.dataset.screen !== "word") return;
    const result = detect(facingAngle(beta, gamma));
    if (result) answer(result);
  };
  start.addEventListener("click", () => {
    (start as HTMLButtonElement).disabled = true; // one listener, however often it is tapped
    // All ask inside the tap, so await nothing before them. Tilt first: full screen would lose its tap.
    const tilting = startTilt(win, (text) => (status.textContent = text), reading);
    wakeLock.on();
    goFullScreen(win);
    void tilting.then(begin);
  });
  show("ready", el("h1", "", "Chin Up"), start);
}
