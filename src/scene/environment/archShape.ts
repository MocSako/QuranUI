import * as THREE from "three";

/**
 * Pointed Ottoman arch opening as a hole path, tip at the top.
 * Coordinate frame: origin at arch base centre, +Y up, width along X.
 */
export function pointedArchHole(cx: number, baseY: number, width: number, height: number): THREE.Path {
  const hx = width / 2;
  const spring = baseY + height * 0.55;
  const tip = baseY + height;
  const path = new THREE.Path();
  path.moveTo(cx - hx, baseY);
  path.lineTo(cx - hx, spring);
  path.quadraticCurveTo(cx - hx * 0.15, tip * 0.92 + baseY * 0.08, cx, tip);
  path.quadraticCurveTo(cx + hx * 0.15, tip * 0.92 + baseY * 0.08, cx + hx, spring);
  path.lineTo(cx + hx, baseY);
  path.closePath();
  return path;
}

/**
 * One arcade bay facade: a rectangular panel with a pointed arch cut out.
 * Extrude along Z for wall thickness.
 */
export function bayFacadeShape(width: number, height: number, archW: number, archH: number): THREE.Shape {
  const hx = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hx, 0);
  shape.lineTo(hx, 0);
  shape.lineTo(hx, height);
  shape.lineTo(-hx, height);
  shape.closePath();
  shape.holes.push(pointedArchHole(0, 0.08, archW, archH));
  return shape;
}

/**
 * Balustrade panel with a geometric mashrabiya-style lattice of square holes.
 */
export function balustradeShape(width: number, height: number): THREE.Shape {
  const hx = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hx, 0);
  shape.lineTo(hx, 0);
  shape.lineTo(hx, height);
  shape.lineTo(-hx, height);
  shape.closePath();

  const marginX = width * 0.12;
  const marginY = height * 0.18;
  const cols = 5;
  const rows = 3;
  const cellW = (width - marginX * 2) / cols;
  const cellH = (height - marginY * 2) / rows;
  const hole = Math.min(cellW, cellH) * 0.42;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = -hx + marginX + (col + 0.5) * cellW;
      const cy = marginY + (row + 0.5) * cellH;
      const h = new THREE.Path();
      const r = hole / 2;
      h.moveTo(cx - r, cy - r);
      h.lineTo(cx + r, cy - r);
      h.lineTo(cx + r, cy + r);
      h.lineTo(cx - r, cy + r);
      h.closePath();
      shape.holes.push(h);
    }
  }
  return shape;
}

/** Simple dome profile for LatheGeometry — points from base rim up to tip. */
export function domeProfile(radius: number, height: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * radius, Math.sin(a) * height));
  }
  return pts;
}

/** Minaret shaft profile for LatheGeometry. */
export function minaretProfile(height: number): THREE.Vector2[] {
  const h = height;
  return [
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.2, h * 0.08),
    new THREE.Vector2(0.18, h * 0.28),
    new THREE.Vector2(0.28, h * 0.3),
    new THREE.Vector2(0.28, h * 0.33),
    new THREE.Vector2(0.16, h * 0.35),
    new THREE.Vector2(0.14, h * 0.55),
    new THREE.Vector2(0.24, h * 0.57),
    new THREE.Vector2(0.24, h * 0.6),
    new THREE.Vector2(0.12, h * 0.62),
    new THREE.Vector2(0.1, h * 0.78),
    new THREE.Vector2(0.2, h * 0.8),
    new THREE.Vector2(0.2, h * 0.83),
    new THREE.Vector2(0.06, h * 0.85),
    new THREE.Vector2(0.04, h * 0.94),
    new THREE.Vector2(0.01, h),
  ];
}
