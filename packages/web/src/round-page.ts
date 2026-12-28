import { el } from "./el.js";
import { goFullScreen } from "./full-screen.js";
import { iphoneTip } from "./iphone-tip.js";
import { startTilt } from "./permission.js";
import { createRound, type Mark } from "./round.js";
import { loadSettings, PASSES, saveSettings, TIMERS } from "./settings.js";
import { createDetector, facingAngle, type Result } from "./tilt.js";
import { createWakeLock } from "./wake-lock.js";
import { createDirection } from "./word-direction.js";
import { createWordFit } from "./word-fit.js";

const TICK_MS = 100;
// Chrome on Android covers the page with a notice as it enters full screen, so wait
// longer. `undefined` keeps the round's usual countdown.
const countdown = (entering: () => boolean) => (entering() ? 6000 : undefined);
const MARKS: Record<Mark, string> = { correct: "Correct", pass: "Passed", time: "Time ran out" };

/** One round: ready, countdown, words, pause and score. */
export function mountRound(
  root: HTMLElement,
  win: Window & typeof globalThis,
  {
    deck,
    name = "Chin Up",
    random,
  }: { deck: readonly string[]; name?: string; random?: () => number },
): void {
  let round: ReturnType<typeof createRound>;
  let timer: number | undefined;
  let detect = createDetector();
  const wakeLock = createWakeLock(win);
  const direction = createDirection();
  // Kept here too, so a change applies even when it can't be saved.
  let settings = loadSettings(win);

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
  const notice = el("p", "notice");
  const word = el("main", "word");
  const correct = el("button", "correct", "Correct");
  const pass = el("button", "pass", "Pass");
  const probe = el("span", "probe");
  probe.setAttribute("aria-hidden", "true");
  const play = [
    el("header", "bar", status, notice, info),
    word,
    el("footer", "answers", correct, pass),
    probe,
  ];
  const fitter = createWordFit(word, probe);
  win.document.fonts?.addEventListener("loadingdone", () => fitter.refit());

  const tick = () => {
    win.clearTimeout(timer);
    const view = round.at(performance.now());
    if (view.phase !== "word" || !view.flash) delete root.dataset.flash;
    if (view.phase === "paused") {
      const resume = el("button", "resume", "Resume");
      resume.addEventListener("click", () => {
        wakeLock.on();
        const entering = goFullScreen(win);
        round.resume(performance.now(), countdown(entering));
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
        begin(goFullScreen(win));
      });
      show(
        "score",
        el("h1", "score", `${view.correct} correct`),
        // The list is in two columns, so its wrapper is what scrolls.
        el("div", "results", el("ul", "seen", ...items)),
        again,
        toDecks,
      );
      return;
    }
    // Each word screen after a countdown needs the phone upright again.
    if (view.phase === "word" && root.dataset.screen !== "word") detect = createDetector();
    root.dataset.screen = view.phase;
    info.textContent = view.phase === "word" ? `${view.secondsLeft} s` : "Get ready";
    word.toggleAttribute("data-long", view.phase === "word" && Array.from(view.word).length > 20);
    notice.textContent = view.phase === "word" && view.refused ? "No passes left" : "";
    fitter.show(view.phase === "word" ? view.word : String(view.count));
    timer = win.setTimeout(tick, TICK_MS);
  };

  const begin = (entering: () => boolean) => {
    const { seconds, passes } = settings;
    const now = performance.now();
    round = createRound(deck, seconds, now, random, passes, countdown(entering));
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

  // Full screen hides the browser's Back.
  const toDecks = el("a", "to-decks", "Decks");
  toDecks.setAttribute("href", "?decks");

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
    const entering = goFullScreen(win);
    // A refusal that beats the permission answer still shortens the countdown.
    void tilting.then(() => begin(entering));
  });

  const select = (id: string, choices: readonly number[], name: (choice: number) => string) => {
    const node = el("select", id, ...choices.map((choice) => el("option", "", name(choice))));
    return node as HTMLSelectElement;
  };
  const timers = select("timer", TIMERS, (seconds) => `${seconds} seconds`);
  const passes = select("passes", PASSES, (count) =>
    count === Infinity ? "Unlimited" : count === 0 ? "None" : String(count),
  );
  timers.selectedIndex = TIMERS.indexOf(settings.seconds);
  passes.selectedIndex = PASSES.indexOf(settings.passes);
  const change = () => {
    settings = { seconds: TIMERS[timers.selectedIndex]!, passes: PASSES[passes.selectedIndex]! };
    saveSettings(win, settings);
  };
  timers.addEventListener("change", change);
  passes.addEventListener("change", change);

  const tip = iphoneTip(win);
  show(
    "ready",
    el("h1", "", name),
    el("label", "", "Timer", timers),
    el("label", "", "Passes", passes),
    start,
    toDecks,
    ...(tip ? [tip] : []),
  );
}
