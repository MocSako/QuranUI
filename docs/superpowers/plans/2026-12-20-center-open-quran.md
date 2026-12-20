# Center the open Quran — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Quran opens directly in front of the reader, with the spine vertical at the horizontal center of the screen. No mouse correction is needed.

**Architecture:** The seated camera currently starts 10° to one side, so ±3° of mouse movement only reaches 7°–13°. Center the camera at 0° and keep the existing gentle movement. Ignore mouse positions recorded before the cover finishes opening so clicking off-center cannot pull the view sideways afterward.

**Tech Stack:** TypeScript, React Three Fiber, Three.js.

## Global constraints

- Keep the 24° elevation, existing portrait and landscape distances, and ±3° mouse range.
- Preserve the closed-cover shot, page focus, turns, reduced motion, and the book, rehal and Makkah geometry. No new dependencies or controls.

---

### Task 1: Center the seated camera and verify the spread

**Files:** Modify only `src/scene/CameraRig.tsx`. Read `src/turn/tuning.ts` for the existing `parallaxDeg` value.

**Interfaces:** Keep `seatedPose(aspect: number): Pose` and the existing `pointermove` listener. No state or API changes.

- [ ] **Reproduce the tilt.** Run `npm run dev` if needed. On desktop, open the Quran, then move the pointer to the left edge, center and right edge at mid-height. Let the camera settle each time. Compare the top and bottom of the spine against the screen center. Before the fix, the spine slopes the same way in all three views.

- [ ] **Remove the sideways angle.** In `seatedPose`, replace the return statement with:

```ts
return lookFrom(target, THREE.MathUtils.degToRad(24), 0, fitDistance(width, height, aspect));
```

- [ ] **Prevent drift on opening.** In `onMove`, replace the current reduced-motion guard with the following, retaining the mouse and fine-pointer checks:

```ts
const { coverState, reducedMotion } = useReader.getState();
if (coverState !== "open" || reducedMotion) return;
```

- [ ] **Verify desktop.** At 1029×797 and 1440×900, open by clicking off-center on the cover and hold the pointer still. The spine should settle on the centerline and stay there. Repeat the pointer sweep: opposite edges should now produce opposite, equally small angles (−3°, 0°, +3°). Compare the spine rather than page thickness, which varies through the book. Check the Kaaba remains visible behind the spread.

- [ ] **Verify phone and reading interactions.** At 390×844 and 375×667 with touch emulation, check that the spread opens centered without mouse input. Compare Al-Faatiha and a dense Al-Baqara spread for any new cropping. Focus each page, return to the spread, and turn a page. With reduced motion enabled, confirm mouse movement leaves the camera still.

- [ ] **Check the change.** Run `npm run typecheck` and `git diff --check -- src/scene/CameraRig.tsx`; expect both to exit 0. Review `git diff -- src/scene/CameraRig.tsx` and keep the welcome-dialog edits separate.
