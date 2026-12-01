// cardpng.js — raster + file export for verdict cards.
//
// The PNG is drawn straight onto a canvas from the same scene the SVG preview
// uses (sharecard.js), not by rasterising an SVG image: an SVG loaded through
// <img> cannot fetch webfonts, and canvas text gives correct Arabic shaping and
// RTL when ctx.direction is set. Fonts are the OFL files in app/fonts/, loaded
// with the FontFace API before anything is measured or drawn.

import {
  buildCardScene, sceneToSVG, setMeasurer, fontCss, stampParts, cardFileName, cardUrl, C,
} from './sharecard.js';

const FONT_FILES = [
  ['Fraunces', 600, 'Fraunces-600.ttf'], ['Fraunces', 700, 'Fraunces-700.ttf'],
  ['El Messiri', 600, 'ElMessiri-600.ttf'], ['El Messiri', 700, 'ElMessiri-700.ttf'],
  ['IBM Plex Sans', 400, 'PlexSans-400.ttf'], ['IBM Plex Sans', 600, 'PlexSans-600.ttf'], ['IBM Plex Sans', 700, 'PlexSans-700.ttf'],
  ['IBM Plex Sans Arabic', 400, 'PlexSansArabic-400.ttf'], ['IBM Plex Sans Arabic', 600, 'PlexSansArabic-600.ttf'], ['IBM Plex Sans Arabic', 700, 'PlexSansArabic-700.ttf'],
];
const fontUrl = (file) => new URL(`./fonts/${file}`, import.meta.url).href;

let fontsPromise = null;
/** Load the card fonts and install the canvas measurer. Resolves once; rejects if a font fails. */
export function ensureCardFonts() {
  if (!fontsPromise) {
    fontsPromise = (async () => {
      const faces = FONT_FILES.map(([fam, weight, file]) => new FontFace(fam, `url(${fontUrl(file)})`, { weight: String(weight) }));
      await Promise.all(faces.map((f) => f.load()));
      for (const f of faces) document.fonts.add(f);
      installMeasurer();
    })().catch((e) => { fontsPromise = null; throw e; });
  }
  return fontsPromise;
}

let mctx = null;
function installMeasurer() {
  const c = document.createElement('canvas');
  mctx = c.getContext('2d');
  const cache = new Map();
  setMeasurer((text, fam, weight, size, ls = 0) => {
    const k = `${fam}|${weight}|${size}|${ls}|${text}`;
    let w = cache.get(k);
    if (w === undefined) {
      mctx.font = `${weight} ${size}px ${fontCss(fam)}`;
      mctx.direction = /[؀-ۿ]/.test(text) ? 'rtl' : 'ltr';
      w = mctx.measureText(text).width + ls * [...text].length;
      cache.set(k, w);
    }
    return w;
  });
}

function drawText(ctx, op) {
  ctx.font = `${op.italic ? 'italic ' : ''}${op.weight} ${op.size}px ${fontCss(op.fam)}`;
  ctx.fillStyle = op.color;
  ctx.direction = op.dir;
  ctx.textBaseline = 'alphabetic';
  if (op.ls) {
    // letter-spaced Latin caps: place glyph by glyph (ctx.letterSpacing is not in every browser)
    const chars = [...op.text];
    const widths = chars.map((ch) => ctx.measureText(ch).width + op.ls);
    const total = widths.reduce((a, b) => a + b, 0) - op.ls;
    let x = op.align === 'left' ? op.x : op.align === 'right' ? op.x - total : op.x - total / 2;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, x, op.y); x += widths[i]; });
    return;
  }
  ctx.textAlign = op.align;
  ctx.fillText(op.text, op.x, op.y);
}

function drawStamp(ctx, op) {
  const { r, wordSize, subSize, d } = stampParts(op);
  ctx.save();
  ctx.translate(op.cx, op.cy);
  ctx.rotate((op.rot * Math.PI) / 180);
  ctx.globalAlpha = 0.94;
  ctx.strokeStyle = op.color;
  const ring = (rad, w, alpha, dx = 0, dy = 0) => {
    ctx.globalAlpha = alpha; ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(dx, dy, rad, 0, Math.PI * 2); ctx.stroke();
  };
  ring(r, d * 0.024, 0.94);
  ring(r, d * 0.024, 0.3 * 0.94, d * 0.012, d * 0.008);
  ring(r - d * 0.055, d * 0.012, 0.94);
  ctx.globalAlpha = 0.94;
  drawText(ctx, { text: op.word, x: 0, y: wordSize * 0.2 - d * 0.02, fam: op.fam, weight: 700, size: wordSize, color: op.color, align: 'center', dir: op.dir });
  drawText(ctx, { text: op.sub, x: 0, y: d * 0.15, fam: op.subFam, weight: 700, size: subSize, color: op.color, align: 'center', dir: op.dir, ls: op.rtl ? 0 : d * 0.008 });
  ctx.restore();
}

/** Draw a scene onto a 2d context at the given scale. */
export function drawScene(ctx, scene, scale = 1) {
  ctx.save();
  ctx.scale(scale, scale);
  for (const op of scene.ops) {
    if (op.k === 'rect') {
      if (op.fill) { ctx.fillStyle = op.fill; ctx.fillRect(op.x, op.y, op.w, op.h); }
      if (op.stroke) { ctx.strokeStyle = op.stroke; ctx.lineWidth = op.sw; ctx.strokeRect(op.x, op.y, op.w, op.h); }
    } else if (op.k === 'line') {
      ctx.strokeStyle = op.stroke; ctx.lineWidth = op.sw; ctx.lineCap = op.cap || 'butt';
      ctx.setLineDash(op.dash || []);
      ctx.beginPath(); ctx.moveTo(op.x1, op.y1); ctx.lineTo(op.x2, op.y2); ctx.stroke();
      ctx.setLineDash([]); ctx.lineCap = 'butt';
    } else if (op.k === 'path') {
      ctx.save(); ctx.translate(op.x, op.y); ctx.scale(op.scale, op.scale);
      ctx.strokeStyle = op.stroke; ctx.lineWidth = op.sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(op.d));
      ctx.restore();
    } else if (op.k === 'text') {
      drawText(ctx, op);
    } else if (op.k === 'stamp') {
      drawStamp(ctx, op);
    } else if (op.k === 'qr') {
      ctx.fillStyle = C.surface; ctx.fillRect(op.x, op.y, op.box, op.box);
      ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.strokeRect(op.x, op.y, op.box, op.box);
      ctx.fillStyle = C.ink;
      for (const [c, r] of op.cells) ctx.fillRect(op.ox + c * op.cell, op.oy + r * op.cell, op.cell, op.cell);
    }
  }
  ctx.restore();
}

/** Build the scene with real font metrics (fonts must be loaded first). */
export async function sceneFor(card) {
  await ensureCardFonts();
  return buildCardScene(card.params || card);
}

export async function renderCardCanvas(card, { scale = 1 } = {}) {
  const scene = await sceneFor(card);
  const canvas = document.createElement('canvas');
  canvas.width = scene.W * scale; canvas.height = scene.H * scale;
  drawScene(canvas.getContext('2d'), scene, scale);
  return { canvas, scene };
}

/** card -> PNG Blob. scale 1 = exact 1080 px wide; 2 = retina. Verifies the decoded size. */
export async function renderCardPNG(card, { scale = 1 } = {}) {
  const { canvas, scene } = await renderCardCanvas(card, { scale });
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob || blob.type !== 'image/png') throw new Error('PNG encoding failed');
  const bmp = await createImageBitmap(blob);
  const ok = bmp.width === scene.W * scale && bmp.height === scene.H * scale;
  bmp.close?.();
  if (!ok) throw new Error('PNG size mismatch');
  return blob;
}

// ── SVG with fonts embedded ──────────────────────────────────────────────────
async function fontDataUrl(file) {
  const buf = await (await fetch(fontUrl(file))).arrayBuffer();
  let bin = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:font/ttf;base64,${btoa(bin)}`;
}
export async function renderCardSVG(card) {
  const scene = await sceneFor(card);
  const used = new Set();
  const note = (op) => used.add(`${op.fam}|${op.weight}`);
  for (const op of scene.ops) {
    if (op.k === 'text') note(op);
    if (op.k === 'stamp') { note({ fam: op.fam, weight: 700 }); note({ fam: op.subFam, weight: 700 }); }
  }
  let css = '';
  for (const [fam, weight, file] of FONT_FILES) {
    if (used.has(`${fam}|${weight}`)) css += `@font-face{font-family:"${fam}";font-weight:${weight};src:url(${await fontDataUrl(file)}) format("truetype");}`;
  }
  return sceneToSVG(scene, { defs: `<defs><style>${css}</style></defs>` });
}

// ── delivery ────────────────────────────────────────────────────────────────
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener'; a.style.display = 'none';
  document.body.append(a);               // Android Chrome ignores clicks on detached anchors in some builds
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 10000);
}
export async function downloadPNG(card, { scale = 1 } = {}) {
  const blob = await renderCardPNG(card, { scale });
  saveBlob(blob, cardFileName(card.params || card, 'png'));
  return blob;
}
export async function downloadSVG(card) {
  const svg = await renderCardSVG(card);
  saveBlob(new Blob([svg], { type: 'image/svg+xml' }), cardFileName(card.params || card, 'svg'));
}
export async function downloadAll(cards) {
  for (const c of cards) { await downloadPNG(c); await new Promise((r) => setTimeout(r, 350)); }
}

export async function copyLink(params) {
  const url = cardUrl(params);
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); return true; }
  } catch (_) { /* fall through to the textarea path */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (_) { return false; }
}

/**
 * Native share with the PNG where the browser allows files, else share the
 * link, else copy the link, else download the PNG. Returns which path ran:
 * 'shared-file' | 'shared-link' | 'copied' | 'downloaded' | 'cancelled'.
 */
export async function shareCard(card, { title = 'Proverb Court' } = {}) {
  const params = card.params || card;
  const url = cardUrl(params);
  const blob = await renderCardPNG(card);
  const file = new File([blob], cardFileName(params, 'png'), { type: 'image/png' });
  if (typeof navigator.share === 'function') {
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title, text: url }); return 'shared-file'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    try { await navigator.share({ title, url }); return 'shared-link'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  if (await copyLink(params)) return 'copied';
  saveBlob(blob, file.name);
  return 'downloaded';
}
