import * as THREE from "three";
import { SUN_DIR } from "./layout";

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
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** White marble with soft grey veining for the gallery floor and columns. */
export function marbleTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const [c, ctx] = canvas(W, H);
  const rnd = random(3311);

  ctx.fillStyle = "#f2ebe0";
  ctx.fillRect(0, 0, W, H);

  // Soft tonal patches.
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 40 + rnd() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(210,200,188,${0.08 + rnd() * 0.12})`);
    g.addColorStop(1, "rgba(210,200,188,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Veins.
  for (let i = 0; i < 28; i++) {
    let x = rnd() * W;
    let y = rnd() * H;
    ctx.strokeStyle = rnd() > 0.4 ? `rgba(150,140,128,${0.18 + rnd() * 0.25})` : `rgba(180,170,158,${0.12 + rnd() * 0.18})`;
    ctx.lineWidth = 0.6 + rnd() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 8 + Math.floor(rnd() * 14);
    for (let s = 0; s < segs; s++) {
      x += (rnd() - 0.45) * 90;
      y += (rnd() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Fine grit.
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = `rgba(120,110,100,${0.02 + rnd() * 0.05})`;
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd(), 1);
  }

  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
}

/**
 * Mataf court marble with long arch shadows baked along the sun direction.
 * UV 0.5,0.5 is the court centre under the Kaaba.
 */
export function courtTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const [c, ctx] = canvas(W, H);
  const rnd = random(5521);

  ctx.fillStyle = "#e6ddd0";
  ctx.fillRect(0, 0, W, H);

  // Concentric marble rings around the Kaaba.
  const cx = W / 2;
  const cy = H / 2;
  for (let r = 40; r < 480; r += 28) {
    ctx.strokeStyle = `rgba(190,180,168,${0.15 + (r % 56 === 0 ? 0.12 : 0)})`;
    ctx.lineWidth = r % 56 === 0 ? 2.5 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle tile grid.
  ctx.strokeStyle = "rgba(170,160,148,0.12)";
  ctx.lineWidth = 1;
  for (let i = 0; i < W; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(W, i);
    ctx.stroke();
  }

  // Baked arch shadows: soft elongated blobs cast by the far arcade,
  // stretched along the sun's ground projection.
  const sunX = SUN_DIR.x;
  const sunZ = SUN_DIR.z;
  const len = Math.hypot(sunX, sunZ) || 1;
  const dx = (sunX / len) * 90;
  const dy = (sunZ / len) * 90;

  for (let i = -8; i <= 8; i++) {
    if (Math.abs(i) < 2) continue;
    const bx = cx + i * 48;
    const by = cy + 320;
    const g = ctx.createLinearGradient(bx, by, bx + dx * 2.2, by + dy * 2.2);
    g.addColorStop(0, "rgba(90,70,50,0.22)");
    g.addColorStop(0.55, "rgba(90,70,50,0.1)");
    g.addColorStop(1, "rgba(90,70,50,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(bx + dx, by + dy, 18, 70, Math.atan2(dy, dx), 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft grit.
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(100,90,80,${0.02 + rnd() * 0.04})`;
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd(), 1);
  }

  const t = texture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Black kiswah with a gold hizam arabesque band (no imitation script). */
export function kiswahTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 768;
  const [c, ctx] = canvas(W, H);
  const rnd = random(8811);

  ctx.fillStyle = "#12100e";
  ctx.fillRect(0, 0, W, H);

  // Soft vertical weave.
  for (let x = 0; x < W; x += 3) {
    ctx.fillStyle = `rgba(40,36,32,${0.08 + rnd() * 0.12})`;
    ctx.fillRect(x, 0, 1, H);
  }

  // Gold hizam band around mid-upper third.
  const bandY = H * 0.32;
  const bandH = H * 0.11;
  const gold = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
  gold.addColorStop(0, "#8a6a30");
  gold.addColorStop(0.2, "#d4b060");
  gold.addColorStop(0.5, "#f0d888");
  gold.addColorStop(0.8, "#d4b060");
  gold.addColorStop(1, "#8a6a30");
  ctx.fillStyle = gold;
  ctx.fillRect(0, bandY, W, bandH);

  // Abstract arabesque diamonds inside the band.
  ctx.strokeStyle = "rgba(60,40,10,0.45)";
  ctx.lineWidth = 1.4;
  const step = 36;
  for (let x = 18; x < W; x += step) {
    const cy = bandY + bandH / 2;
    ctx.beginPath();
    ctx.moveTo(x, cy - 14);
    ctx.lineTo(x + 12, cy);
    ctx.lineTo(x, cy + 14);
    ctx.lineTo(x - 12, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, cy, 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Thin gold border lines.
  ctx.strokeStyle = "#c4a35a";
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, W - 12, H - 12);

  // Door panel on the right third (front face UV).
  const doorX = W * 0.38;
  const doorY = H * 0.48;
  const doorW = W * 0.24;
  const doorH = H * 0.42;
  const doorGold = ctx.createLinearGradient(doorX, doorY, doorX + doorW, doorY);
  doorGold.addColorStop(0, "#6a5020");
  doorGold.addColorStop(0.5, "#c9a84e");
  doorGold.addColorStop(1, "#6a5020");
  ctx.fillStyle = doorGold;
  ctx.fillRect(doorX, doorY, doorW, doorH);
  ctx.strokeStyle = "#3a2a10";
  ctx.lineWidth = 2;
  ctx.strokeRect(doorX + 4, doorY + 4, doorW - 8, doorH - 8);
  // Door arabesque grid.
  ctx.strokeStyle = "rgba(40,28,8,0.35)";
  ctx.lineWidth = 1;
  for (let y = doorY + 16; y < doorY + doorH - 8; y += 22) {
    ctx.beginPath();
    ctx.moveTo(doorX + 10, y);
    ctx.lineTo(doorX + doorW - 10, y);
    ctx.stroke();
  }

  return texture(c);
}

/** Pale stone with a subtle girih relief for arcade spandrels. */
export function girihStoneTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const [c, ctx] = canvas(W, H);
  const rnd = random(2299);

  ctx.fillStyle = "#e4dccf";
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `rgba(180,170,155,${0.06 + rnd() * 0.1})`;
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 20 + rnd() * 60, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft girih-like star lattice.
  ctx.strokeStyle = "rgba(160,148,132,0.28)";
  ctx.lineWidth = 1.2;
  const step = 64;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const cx = x + step / 2;
      const cy = y + step / 2;
      const r = 18;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * 0.45;
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Soft hill silhouette card — warm taupe on opaque haze (no alpha flicker). */
export function hillTexture(seed = 4401): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const [c, ctx] = canvas(W, H);
  const rnd = random(seed);

  // Opaque haze base so MeshBasic never needs transparency / depth sorting.
  ctx.fillStyle = "#f0c090";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(196,154,108,0.15)");
  g.addColorStop(0.35, "rgba(168,130,96,0.7)");
  g.addColorStop(1, "rgba(140,108,80,0.95)");
  ctx.fillStyle = g;

  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H * 0.55);
  let x = 0;
  while (x < W) {
    const peak = H * (0.25 + rnd() * 0.35);
    const mid = x + 30 + rnd() * 50;
    ctx.quadraticCurveTo(mid, peak, x + 60 + rnd() * 40, H * (0.4 + rnd() * 0.2));
    x += 80;
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Tiny building nubs on the ridge.
  ctx.fillStyle = "rgba(120,100,80,0.5)";
  for (let i = 0; i < 40; i++) {
    const bx = rnd() * W;
    const by = H * (0.35 + rnd() * 0.25);
    const bw = 3 + rnd() * 6;
    const bh = 6 + rnd() * 14;
    ctx.fillRect(bx, by - bh, bw, bh);
  }

  const t = texture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Column capital / fluting stripe map. */
export function columnTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const [c, ctx] = canvas(W, H);
  const rnd = random(1199);

  ctx.fillStyle = "#efe6d8";
  ctx.fillRect(0, 0, W, H);

  // Vertical fluting.
  for (let x = 0; x < W; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, "rgba(180,168,150,0.35)");
    g.addColorStop(0.5, "rgba(255,250,240,0.2)");
    g.addColorStop(1, "rgba(160,148,130,0.3)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, H);
  }

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(140,130,115,${0.03 + rnd() * 0.05})`;
    ctx.fillRect(rnd() * W, rnd() * H, 1, 1);
  }

  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
