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
 * Balustrade panel with stepped angular fretwork cutouts, modeled after the
 * low carved stone gallery screen. Reused once across all bays.
 */
export function balustradeShape(width: number, height: number): THREE.Shape {
  const hx = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hx, 0);
  shape.lineTo(hx, 0);
  shape.lineTo(hx, height);
  shape.lineTo(-hx, height);
  shape.closePath();

  const rectHole = (x0: number, y0: number, x1: number, y1: number) => {
    const h = new THREE.Path();
    h.moveTo(x0, y0);
    h.lineTo(x1, y0);
    h.lineTo(x1, y1);
    h.lineTo(x0, y1);
    h.closePath();
    shape.holes.push(h);
  };

  // Two geometric fretwork cells per bay with stepped L-cutouts around a center opening.
  const padX = width * 0.08;
  const padY = height * 0.14;
  const cells = 2;
  const gapX = width * 0.06;
  const cellW = (width - padX * 2 - gapX * (cells - 1)) / cells;
  const cellH = height - padY * 2;
  const bar = Math.min(cellW, cellH) * 0.17;

  for (let i = 0; i < cells; i++) {
    const x0 = -hx + padX + i * (cellW + gapX);
    const y0 = padY;
    const x1 = x0 + cellW;
    const y1 = y0 + cellH;
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    const innerW = cellW * 0.24;
    const innerH = cellH * 0.28;

    rectHole(mx - innerW / 2, my - innerH / 2, mx + innerW / 2, my + innerH / 2);
    rectHole(x0, my + bar * 0.45, mx - bar * 0.45, y1);
    rectHole(mx + bar * 0.45, my + bar * 0.45, x1, y1);
    rectHole(x0, y0, mx - bar * 0.45, my - bar * 0.45);
    rectHole(mx + bar * 0.45, y0, x1, my - bar * 0.45);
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
