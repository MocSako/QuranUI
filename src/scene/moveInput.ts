/**
 * Walk keys, shared by the keyboard listener and the on-screen pad.
 * The camera reads this every frame; it is not React state.
 */
const keyboard = new Set<string>();
const pad = new Set<string>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const fn of listeners) fn();
}

export function moveDown(code: string): boolean {
  return keyboard.has(code) || pad.has(code);
}

export function anyMoveKey(): boolean {
  return keyboard.size > 0 || pad.size > 0;
}

export function setPadKey(code: string, down: boolean): void {
  if (down) pad.add(code);
  else pad.delete(code);
  emit();
}

export function clearMoveInput(): void {
  keyboard.clear();
  pad.clear();
  emit();
}

export function subscribeMove(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function typingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

/** Records WASD, arrows, rise and lower. Ignores keys typed into a field. */
export function bindMoveKeys(): () => void {
  const down = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typingTarget(e.target)) return;
    if (!tracked(e.code)) return;
    keyboard.add(e.code);
    emit();
  };
  const up = (e: KeyboardEvent) => {
    if (!keyboard.delete(e.code)) return;
    emit();
  };
  const blur = () => {
    if (keyboard.size === 0) return;
    keyboard.clear();
    emit();
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
    keyboard.clear();
  };
}

function tracked(code: string): boolean {
  return (
    code === "KeyW" ||
    code === "KeyA" ||
    code === "KeyS" ||
    code === "KeyD" ||
    code === "KeyQ" ||
    code === "KeyE" ||
    code === "KeyC" ||
    code === "Space" ||
    code === "ArrowUp" ||
    code === "ArrowDown" ||
    code === "ArrowLeft" ||
    code === "ArrowRight" ||
    code === "ShiftLeft" ||
    code === "ShiftRight"
  );
}
