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

/**
 * Black silk kiswah with subtle vertical drapery folds and a quiet antique-gold
 * hizam band (no door — the single door is mounted separately; no imitation script).
 */
export function kiswahTexture(): THREE.CanvasTexture {
  const W = 768;
  const H = 1024;
  const [c, ctx] = canvas(W, H);
  const rnd = random(8811);

  ctx.fillStyle = "#11100e";
  ctx.fillRect(0, 0, W, H);

  // Broad vertical cloth folds that register from the balcony.
  for (let x = 0; x < W; x++) {
    const wave =
      Math.sin((x / W) * Math.PI * 12) * 0.5 +
      Math.sin((x / W) * Math.PI * 28 + 1.1) * 0.25;
    if (wave > 0) {
      ctx.fillStyle = `rgba(52,48,44,${wave * 0.16})`;
      ctx.fillRect(x, 0, 1, H);
    } else {
      ctx.fillStyle = `rgba(0,0,0,${-wave * 0.28})`;
      ctx.fillRect(x, 0, 1, H);
    }
  }

  // Fine woven silk grain visible up close in Walk mode.
  for (let x = 0; x < W; x += 2) {
    ctx.fillStyle = `rgba(38,34,30,${0.05 + rnd() * 0.08})`;
    ctx.fillRect(x, 0, 1, H);
  }
  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle = `rgba(28,25,22,${0.03 + rnd() * 0.04})`;
    ctx.fillRect(0, y, W, 1);
  }

  // Quiet antique-gold hizam band around the upper third.
  const bandY = H * 0.25;
  const bandH = H * 0.085;
  ctx.fillStyle = "#171410";
  ctx.fillRect(0, bandY, W, bandH);

  // Double gold framing lines above and below the band.
  ctx.fillStyle = "#9c8044";
  ctx.fillRect(0, bandY, W, 3);
  ctx.fillRect(0, bandY + 6, W, 1.5);
  ctx.fillRect(0, bandY + bandH - 7.5, W, 1.5);
  ctx.fillRect(0, bandY + bandH - 3, W, 3);

  // Restrained geometric cartouches inside the hizam (no imitation script).
  const cartouches = 6;
  const cellW = W / cartouches;
  ctx.strokeStyle = "rgba(182,150,82,0.72)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < cartouches; i++) {
    const x0 = i * cellW + 8;
    const y0 = bandY + 12;
    const cw = cellW - 16;
    const ch = bandH - 24;
    ctx.strokeRect(x0, y0, cw, ch);

    // Subtle embroidered filigree lines inside each cartouche.
    ctx.fillStyle = "rgba(176,144,78,0.22)";
    ctx.fillRect(x0 + 4, y0 + 4, cw - 8, ch - 8);
    const cy = y0 + ch / 2;
    ctx.beginPath();
    ctx.moveTo(x0 + 10, cy);
    ctx.lineTo(x0 + cw - 10, cy);
    ctx.stroke();
    for (let dx = 18; dx < cw - 14; dx += 20) {
      ctx.beginPath();
      ctx.moveTo(x0 + dx, cy - 8);
      ctx.lineTo(x0 + dx + 6, cy);
      ctx.lineTo(x0 + dx, cy + 8);
      ctx.lineTo(x0 + dx - 6, cy);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Subtle embroidered medallions (qandil) spaced below the hizam.
  ctx.strokeStyle = "rgba(164,134,72,0.48)";
  ctx.fillStyle = "rgba(154,124,66,0.16)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const cx = (i + 0.5) * (W / 4);
    const cy = bandY + bandH + 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const t = texture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Matching bump map for kiswah drapery folds, silk weave, and hizam embroidery relief. */
export function kiswahBumpTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const [c, ctx] = canvas(W, H);
  const rnd = random(8812);

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, W, H);

  for (let x = 0; x < W; x++) {
    const wave =
      Math.sin((x / W) * Math.PI * 12) * 0.6 +
      Math.sin((x / W) * Math.PI * 28 + 1.1) * 0.25;
    const v = Math.round(128 + wave * 42);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, H);
  }

  for (let y = 0; y < H; y += 2) {
    const v = Math.round(120 + rnd() * 16);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(0, y, W, 1);
  }

  const bandY = H * 0.25;
  const bandH = H * 0.085;
  ctx.fillStyle = "rgba(210,210,210,0.45)";
  ctx.fillRect(0, bandY, W, bandH);

  const t = texture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Dedicated antique-gold relief texture for the single raised Kaaba door (no imitation script). */
export function kaabaDoorTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const [c, ctx] = canvas(W, H);

  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, "#4e3c1b");
  bg.addColorStop(0.25, "#94783c");
  bg.addColorStop(0.5, "#b59650");
  bg.addColorStop(0.75, "#94783c");
  bg.addColorStop(1, "#4e3c1b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Recessed outer border and center seam between the two door leaves.
  ctx.strokeStyle = "#2b200c";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.beginPath();
  ctx.moveTo(W / 2, 12);
  ctx.lineTo(W / 2, H - 12);
  ctx.stroke();

  // Stacked geometric relief panels on each leaf.
  ctx.strokeStyle = "rgba(42,30,10,0.65)";
  ctx.lineWidth = 2;
  const rows = [0.06, 0.24, 0.44, 0.66, 0.82];
  const heights = [0.14, 0.16, 0.18, 0.12, 0.11];
  for (let r = 0; r < rows.length; r++) {
    const y = H * rows[r];
    const h = H * heights[r];
    ctx.strokeRect(20, y, W / 2 - 28, h);
    ctx.strokeRect(W / 2 + 8, y, W / 2 - 28, h);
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
