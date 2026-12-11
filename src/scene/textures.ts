import * as THREE from "three";

/** Warm brown, the default finish: carved recess, base, grain highlight. */
export const WOOD = { recess: "#3f2516", base: "#7b4a2a", highlight: "#a0673c" } as const;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return [c, ctx];
}

function texture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Grain and a carved groove for the extruded board faces. The fretwork is
 * cut in the geometry, so this map stays opaque.
 */
export function woodBoardTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 768;
  const [c, ctx] = canvas(W, H);
  const rnd = random(4211);

  ctx.fillStyle = WOOD.base;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    const y0 = rnd() * H;
    ctx.strokeStyle = rnd() > 0.5 ? WOOD.highlight : WOOD.recess;
    ctx.globalAlpha = 0.08 + rnd() * 0.14;
    ctx.lineWidth = 0.6 + rnd() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= W; x += 32) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.006 + i) * 6 + Math.sin(x * 0.021 + i * 3) * 2);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = WOOD.recess;
  ctx.lineWidth = 7;
  ctx.strokeRect(70, 52, W - 140, H - 104);
  ctx.strokeStyle = WOOD.highlight;
  ctx.lineWidth = 2;
  ctx.strokeRect(78, 60, W - 156, H - 120);

  return texture(c);
}

/** The visible stack of page edges, one fine line per few leaves. */
export function pageEdgeTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(64, 512);
  const rnd = random(77);
  ctx.fillStyle = "#e6d8b6";
  ctx.fillRect(0, 0, 64, 512);
  for (let y = 0; y < 512; y += 2 + Math.floor(rnd() * 2)) {
    ctx.fillStyle = `rgba(120,96,60,${0.12 + rnd() * 0.18})`;
    ctx.fillRect(0, y, 64, 1);
  }
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const KILIM = {
  field: "#6e241c",
  border: "#e4d2a4",
  indigo: "#1c3a4c",
  saffron: "#c4a15a",
  ink: "#2a1a14",
  cream: "#f3e6c8",
} as const;

function softMap(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = texture(c);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

function diamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke?: string,
  line = 1.5,
): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/**
 * One red banded kilim for the floor: madder field, rows of small diamonds,
 * cream border, fringe on the near edge. Clamp-wrapped so the border appears once.
 */
export function floorKilimTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1152;
  const [c, ctx] = canvas(W, H);
  const rnd = random(9103);
  const fringe = 48;
  const border = 56;
  const inner = border + 18;

  ctx.fillStyle = KILIM.ink;
  ctx.fillRect(0, 0, W, H);

  // Fringe along the near edge (texture bottom → world +Z after the floor rotation).
  for (let x = border; x < W - border; x += 7) {
    const wobble = (rnd() - 0.5) * 3;
    ctx.strokeStyle = rnd() > 0.35 ? KILIM.border : KILIM.saffron;
    ctx.globalAlpha = 0.75 + rnd() * 0.25;
    ctx.lineWidth = 1.4 + rnd();
    ctx.beginPath();
    ctx.moveTo(x + wobble, H - 4);
    ctx.lineTo(x + wobble + (rnd() - 0.5) * 2, H - fringe + 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = KILIM.border;
  ctx.fillRect(0, 0, W, H - fringe);
  ctx.fillStyle = KILIM.field;
  ctx.fillRect(border, border, W - border * 2, H - fringe - border * 2);

  // Inner guard stripe.
  ctx.strokeStyle = KILIM.indigo;
  ctx.lineWidth = 5;
  ctx.strokeRect(inner, inner, W - inner * 2, H - fringe - inner * 2);
  ctx.strokeStyle = KILIM.saffron;
  ctx.lineWidth = 2;
  ctx.strokeRect(inner + 8, inner + 8, W - (inner + 8) * 2, H - fringe - (inner + 8) * 2);

  const fieldTop = inner + 16;
  const fieldBot = H - fringe - inner - 16;
  const fieldLeft = inner + 16;
  const fieldRight = W - inner - 16;
  const rowH = 36;
  let row = 0;
  for (let y = fieldTop + 20; y < fieldBot - 12; y += rowH) {
    const odd = row % 2 === 1;
    const step = 44;
    const start = fieldLeft + (odd ? step / 2 : 0) + 8;
    for (let x = start; x < fieldRight - 8; x += step) {
      const ink = odd ? KILIM.indigo : KILIM.saffron;
      const fill = odd ? KILIM.cream : KILIM.indigo;
      diamond(ctx, x, y, 9 + (rnd() - 0.5) * 1.5, fill, ink, 1.2);
      if (rnd() > 0.55) {
        ctx.fillStyle = KILIM.saffron;
        ctx.beginPath();
        ctx.arc(x + step * 0.45, y + 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Thin weft band between motif rows.
    ctx.strokeStyle = KILIM.ink;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fieldLeft, y + rowH * 0.5);
    ctx.lineTo(fieldRight, y + rowH * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
    row += 1;
  }

  // Soft weave noise so the field is not flat paint.
  for (let i = 0; i < 900; i++) {
    const x = fieldLeft + rnd() * (fieldRight - fieldLeft);
    const y = fieldTop + rnd() * (fieldBot - fieldTop);
    ctx.fillStyle = rnd() > 0.5 ? KILIM.ink : KILIM.saffron;
    ctx.globalAlpha = 0.04 + rnd() * 0.06;
    ctx.fillRect(x, y, 1 + rnd() * 2, 1);
  }
  ctx.globalAlpha = 1;

  const t = softMap(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** A soft contact shadow under an object resting on another. */
export function contactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,0.85)");
  g.addColorStop(0.55, "rgba(0,0,0,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return texture(c);
}

/** Dark brown leather front cover with a fine gold border and centered title. */
export function frontCoverTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1440;
  const [c, ctx] = canvas(W, H);
  const rnd = random(5501);

  // Rich dark brown leather base with subtle vignette.
  ctx.fillStyle = "#2a1511";
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.48, H * 0.62);
  glow.addColorStop(0, "rgba(86, 46, 32, 0.28)");
  glow.addColorStop(1, "rgba(14, 6, 4, 0.35)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle leather grain.
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.fillStyle = rnd() > 0.5 ? "#3c1f18" : "#180b08";
    ctx.globalAlpha = 0.06 + rnd() * 0.08;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Fine gold double border.
  const gold = "#d6b05c";
  const goldSoft = "rgba(214, 176, 92, 0.55)";
  const pad = 74;
  const inner = pad + 18;

  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

  ctx.strokeStyle = goldSoft;
  ctx.lineWidth = 2;
  ctx.strokeRect(inner, inner, W - inner * 2, H - inner * 2);

  // Small gold corner diamonds inside the outer border.
  const corners: Array<[number, number]> = [
    [inner + 14, inner + 14],
    [W - inner - 14, inner + 14],
    [inner + 14, H - inner - 14],
    [W - inner - 14, H - inner - 14],
  ];
  for (const [cx, cy] of corners) {
    diamond(ctx, cx, cy, 7, gold);
  }

  // Fine decorative rules above and below the title.
  const midX = W / 2;
  const titleY = H * 0.46;
  ctx.strokeStyle = goldSoft;
  ctx.lineWidth = 2;
  for (const dy of [-115, 135]) {
    ctx.beginPath();
    ctx.moveTo(midX - 180, titleY + dy);
    ctx.lineTo(midX + 180, titleY + dy);
    ctx.stroke();
    diamond(ctx, midX, titleY + dy, 6, gold);
  }

  // Centered gold title.
  ctx.fillStyle = "#e6c77a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '500 54px Georgia, "Times New Roman", serif';
  ctx.fillText("THE HOLY", midX, titleY - 34);
  ctx.font = '600 108px Georgia, "Times New Roman", serif';
  ctx.fillText("QURAN", midX, titleY + 50);

  return texture(c);
}
