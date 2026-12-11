import type { Livery, LiveryPattern, TailArt } from '../game/types';

export const DEFAULT_LIVERY: Livery = { pattern: 'classic', secondary: '#141517', tailArt: 'code' };

export const PATTERNS: { id: LiveryPattern; name: string }[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'cheatline', name: 'Cheatline' },
  { id: 'bellyband', name: 'Belly' },
  { id: 'split', name: 'Swoosh' },
  { id: 'full', name: 'Full colour' },
];

/** Tail symbols as 24×24 SVG paths, so the 2D preview and the 3D texture draw the same shape. */
export const TAIL_ART: { id: TailArt; name: string; path?: string }[] = [
  { id: 'none', name: 'Plain' },
  { id: 'code', name: 'Code' },
  { id: 'star', name: 'Star', path: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z' },
  { id: 'bird', name: 'Bird', path: 'M2 13c4-1 6-4 8-8 1 3 0 5-1 7 3-1 6-1 10-4-1 4-4 7-8 8l3 4c-3 0-5-1-7-3-2 0-3-1-5-4z' },
  { id: 'sun', name: 'Sun', path: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3.5 5 5 3.5l2.8 2.8-1.5 1.5zM16.2 17.7l1.5-1.5 2.8 2.8-1.5 1.5zM3.5 19l2.8-2.8 1.5 1.5L5 20.5zM16.2 6.3 19 3.5l1.5 1.5-2.8 2.8z' },
  { id: 'wave', name: 'Wave', path: 'M1 9c3-3 5-3 8 0s5 3 8 0 5-3 6-1v4c-1-2-3-2-6 1s-5 3-8 0-5-3-8 0zM1 16c3-3 5-3 8 0s5 3 8 0 5-3 6-1v4c-1-2-3-2-6 1s-5 3-8 0-5-3-8 0z' },
  { id: 'bolt', name: 'Bolt', path: 'M14 1 4 14h7l-2 9 11-14h-7z' },
  { id: 'leaf', name: 'Leaf', path: 'M20 3C9 3 3 9 4 18l-2 3 1.5 1L6 19c9 1 15-5 14-16z' },
  { id: 'crown', name: 'Crown', path: 'M2 7l5 4 5-7 5 7 5-4-2 12H4z' },
];

export const SECONDARY_COLOURS = ['#141517', '#ffffff', '#ffc400', '#c8102e', '#1d5fbf', '#2f8a3e', '#b8860b', '#7b3fb8', '#ff6fae', '#22c7b0'];

/** The colours each part of the plane ends up with. */
export function liveryColours(primary: string, l: Livery): { body: string; wing: string; fin: string; art: string; engine: string; band: string } {
  const full = l.pattern === 'full';
  const fin = full ? l.secondary : primary;
  let art = fin === l.secondary ? primary : l.secondary;
  if (art.toLowerCase() === fin.toLowerCase()) art = '#ffffff';
  return {
    body: full ? primary : '#f4f2ec',
    wing: full ? primary : '#cfccc4',
    fin,
    art,
    engine: l.secondary,
    band: primary,
  };
}

/** Draw the tail art into a 2D canvas context (used for the 3D tail texture). */
export function drawTailArt(ctx: CanvasRenderingContext2D, size: number, art: TailArt, colour: string, code: string): void {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = colour;
  if (art === 'code') {
    ctx.font = `900 ${Math.round(size * 0.52)}px Overpass, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, size / 2, size * 0.56);
    return;
  }
  const path = TAIL_ART.find((t) => t.id === art)?.path;
  if (!path) return;
  ctx.save();
  ctx.translate(size * 0.12, size * 0.12);
  ctx.scale((size * 0.76) / 24, (size * 0.76) / 24);
  ctx.fill(new Path2D(path));
  ctx.restore();
}

/** Side-view SVG of a plane wearing the livery, for the editor preview. */
export function liveryPreview(primary: string, l: Livery, code: string): SVGSVGElement {
  const c = liveryColours(primary, l);
  const fuselage = 'M24 45 Q22 34 40 34 L196 34 Q222 34 234 45 Q222 56 196 56 L40 56 Q22 56 24 45Z';
  const windows = Array.from({ length: 17 }, (_, i) => `<circle cx="${64 + i * 8}" cy="41" r="1.7" fill="#2a2f3a"/>`).join('');
  let band = '';
  if (l.pattern === 'cheatline') band = `<rect x="0" y="38" width="240" height="6.5" fill="${c.band}"/><rect x="0" y="46.5" width="240" height="2" fill="${l.secondary}"/>`;
  if (l.pattern === 'bellyband') band = `<rect x="0" y="46" width="240" height="12" fill="${c.band}"/>`;
  if (l.pattern === 'split') band = `<polygon points="0,0 150,0 105,90 0,90" fill="${c.band}"/><polygon points="150,0 158,0 113,90 105,90" fill="${l.secondary}"/>`;
  const artPath = TAIL_ART.find((t) => t.id === l.tailArt)?.path;
  const art = l.tailArt === 'code'
    ? `<text x="27" y="27" font-family="Overpass, sans-serif" font-weight="900" font-size="14" text-anchor="middle" fill="${c.art}">${code}</text>`
    : artPath
      ? `<g transform="translate(17 10) scale(0.72)"><path d="${artPath}" fill="${c.art}"/></g>`
      : '';
  const svg = `<svg class="livery-svg" viewBox="0 0 240 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Livery preview">
    <defs><clipPath id="fus"><path d="${fuselage}"/></clipPath></defs>
    <ellipse cx="125" cy="84" rx="95" ry="3" fill="rgba(0,0,0,.15)"/>
    <path d="M22 38 L8 4 L36 4 L62 36Z" fill="${c.fin}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>
    ${art}
    <path d="${fuselage}" fill="${c.body}" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>
    <g clip-path="url(#fus)">${band}</g>
    ${windows}
    <path d="M214 38 Q224 39 228 44 L216 44Z" fill="#2a2f3a"/>
    <path d="M20 46 L4 46 L10 40 L40 40Z" fill="${c.fin}"/>
    <path d="M104 52 L152 52 L126 74 L114 74Z" fill="${c.wing}" stroke="rgba(0,0,0,.3)" stroke-width="1"/>
    <rect x="110" y="60" width="30" height="11" rx="5.5" fill="${c.engine}" stroke="rgba(0,0,0,.3)" stroke-width="1"/>
  </svg>`;
  const wrap = document.createElement('div');
  wrap.innerHTML = svg;
  return wrap.firstElementChild as SVGSVGElement;
}
