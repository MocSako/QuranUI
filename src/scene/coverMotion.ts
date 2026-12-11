/**
 * Shared progress for the front cover opening. The book and the camera both read
 * `t` in the same frame, so the cover swing and the camera move read as one motion.
 */
export const coverMotion = { p: 0, t: 0 };

/** Real seconds for the cover to swing from closed to open. */
export const COVER_OPEN_SECONDS = 1.3;

export function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
