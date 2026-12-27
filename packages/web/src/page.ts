import { goFullScreen } from "./full-screen.js";
import { startTilt } from "./permission.js";
import { createDetector, facingAngle, type Result } from "./tilt.js";
import { createDirection } from "./word-direction.js";

function el(tag: string, id: string, ...children: (Node | string)[]): HTMLElement {
  const node = document.createElement(tag);
  node.id = id;
  node.append(...children);
  return node;
}

/** The tilt test page. */
export function mountPage(root: HTMLElement, win: Window & typeof globalThis): void {
  const counts = { correct: 0, pass: 0 };
  const shown = { correct: el("span", "correct-count", "0"), pass: el("span", "pass-count", "0") };
  const status = el("p", "status", "Tap Start to use tilt");
  const angle = el("p", "angle", "Angle: none");
  const start = el("button", "start", "Start") as HTMLButtonElement;
  const correct = el("button", "correct", "Correct");
  const pass = el("button", "pass", "Pass");

  const record = (result: Result) => {
    shown[result].textContent = String(++counts[result]);
    // Removing the flash and forcing a reflow restarts the animation.
    delete root.dataset.flash;
    void root.offsetWidth;
    root.dataset.flash = result === "correct" ? "green" : "red";
  };
  const detect = createDetector();
  const direction = createDirection();
  const turn = (beta?: number, gamma?: number) => {
    root.dataset.turn = direction(win.innerHeight > win.innerWidth, beta, gamma);
  };
  win.addEventListener("resize", () => turn());

  correct.addEventListener("click", () => record("correct"));
  pass.addEventListener("click", () => record("pass"));
  start.addEventListener("click", () => {
    start.disabled = true; // one listener, however often it is tapped
    void startTilt(
      win,
      (text) => (status.textContent = text),
      (beta, gamma) => {
        turn(beta, gamma);
        const facing = facingAngle(beta, gamma);
        angle.textContent = `Angle: ${Math.round(facing ?? 0)}°`;
        const result = detect(facing);
        if (result) record(result);
      },
    );
    goFullScreen(win); // after the permission request, which would lose the tap
  });

  root.replaceChildren(
    el(
      "header",
      "bar",
      status,
      angle,
      el("p", "counts", "Correct ", shown.correct, " · Pass ", shown.pass),
      start,
    ),
    el("main", "word", "Penguin"),
    el("footer", "answers", correct, pass),
  );
  turn();
}
