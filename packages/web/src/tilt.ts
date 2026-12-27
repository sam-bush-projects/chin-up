/** Tilt maths. No DOM, so the game can reuse it. */
export type Result = "correct" | "pass";

const RAD = Math.PI / 180;
const FIRE_AT = 45;
const REARM_WITHIN = 25;

/** Degrees the screen faces: 0 upright, +90 ceiling, -90 floor. */
export function facingAngle(beta: number | null, gamma: number | null): number | null {
  if (beta === null || gamma === null) return null;
  return Math.asin(Math.cos(beta * RAD) * Math.cos(gamma * RAD)) / RAD;
}

/** Fires once per tilt, and only after the phone has been near upright. */
export function createDetector(): (angle: number | null) => Result | null {
  let armed = false;
  return (angle) => {
    if (angle === null) return null;
    if (!armed) {
      armed = Math.abs(angle) <= REARM_WITHIN;
      return null;
    }
    if (Math.abs(angle) < FIRE_AT) return null;
    armed = false;
    return angle < 0 ? "correct" : "pass";
  };
}
