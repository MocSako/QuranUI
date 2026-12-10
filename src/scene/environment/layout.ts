import * as THREE from "three";

/** Warm haze — golden hour air. */
export const HAZE = "#f0c090";

/**
 * Balcony overlook layout.
 *
 * Gallery (rug, stand, columns, rail) stays at y = 0.
 * Everything past the rail drops to COURT_Y so the Kaaba reads as
 * downstairs — you look slightly onto its roof, not straight at its face.
 *
 * Y/Z chosen so the Kaaba top still lands in the strip above the book
 * under the seated 24° camera.
 */
/** How far below the balcony the mataf sits. */
export const COURT_Y = -1.15;

export const BAND = {
  gallery: { z: 0, y: 0, scale: 1 },
  court: { z: -6.4, y: COURT_Y, scale: 1 },
  // Forward of the arcade so the cube stays readable between the piers.
  kaaba: { z: -5.2, y: COURT_Y, scale: 1 },
  arcade: { z: -11.2, y: COURT_Y, scale: 0.92 },
  minarets: { z: -12.2, y: COURT_Y, scale: 0.8 },
  skyline: { z: -16.5, y: COURT_Y - 0.4, scale: 0.7 },
} as const;

export const SUN_DIR = new THREE.Vector3(-0.72, 0.22, -0.66).normalize();
export const SUN_COLOR = new THREE.Color("#ffd4a0");
export const SKY_AMBIENT = new THREE.Color("#ffe2b8");
export const GROUND_AMBIENT = new THREE.Color("#c49a6c");

/** Gallery framing — cropped like the photo’s columns. */
export const GALLERY = {
  pierX: 2.25,
  pierZ: 1.25,
  pierH: 4.2,
  pierR: 0.36,
  railZ: -1.5,
  railW: 3.8,
  /** Total height to the top handrail (stone screen + two slender upper rails). */
  railH: 0.72,
  /** Height of the carved stone balustrade cap below the upper rails. */
  screenH: 0.48,
  floorY: 0,
  /** Gallery marble ends at the rail — no beige field spilling into the court. */
  floorDepth: 4.2,
  floorWidth: 5.2,
} as const;

/** Sunken mataf. */
export const COURT = {
  width: 20,
  depth: 14,
  kaabaSize: 1.6,
  kaabaH: 2.35,
  hijrR: 1.35,
  maqamOffset: 0.95,
} as const;

/** Riwaq wall on the sunken court, facing the balcony. */
export const ARCADE = {
  bay: 1.35,
  bays: 15,
  storeyH: 1.85,
  archW: 0.95,
  archH: 1.45,
  domeR: 0.38,
} as const;

export const MINARETS = [
  { x: -4.6, z: 0.2, h: 11.5 },
  { x: 4.4, z: 0.0, h: 11.0 },
  { x: -7.8, z: 1.5, h: 8.4 },
  { x: 8.0, z: 1.3, h: 8.0 },
] as const;

/**
 * Tawaf rings — kept tight around the Kaaba so dots never reach the rug.
 * Rug far edge ≈ z −3; Kaaba at z −6.6 ⇒ max radius ≈ 2.6 keeps clearance.
 */
export const TAWAF_RADIUS = 1.95;
