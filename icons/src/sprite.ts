// Writes a project's icons as one SVG sprite: a <symbol> per icon,
// used as <svg class="icon"><use href="icons.svg#search"/></svg>.

import type { Icon } from './sources.ts';

/** The icon's box, trimmed evenly around its centre so the drawing
 * fills it. fill is the style's measured share (families.ts FILL). */
export function trim([w, h]: Icon, fill: number): number[] {
  const side = Math.max(w, h) * fill;
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return [r((w - side) / 2), r((h - side) / 2), r(side), r(side)];
}

/** The body redrawn with one stroke width, in viewBox units. */
export function restroke(body: string, width: number): string {
  const w = Math.round(width * 1000) / 1000;
  return `<g stroke-width="${w}">` +
    body.replace(/\s*stroke-width="[^"]*"/g, '') + '</g>';
}

export interface SymbolIcon {
  id: string;
  icon: Icon;
  viewBox: number[];
  body: string;
}

/** Breaks a line at spaces so no line passes 80 characters. Path data
 * and attribute lists allow a line break wherever they allow a space.
 * Path data packed without spaces breaks before a minus sign or a
 * command letter that follows a number, which also starts a new
 * number or command. */
export function wrap(line: string, width = 80): string[] {
  const out: string[] = [];
  let rest = line;
  while (rest.length > width) {
    let cut = rest.lastIndexOf(' ', width);
    if (cut > 0) {
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut + 1);
      continue;
    }
    cut = -1;
    for (let i = width; i > 0; i--) {
      if (/[-a-zA-Z]/.test(rest[i]) && /[\d.]/.test(rest[i - 1])) {
        cut = i;
        break;
      }
    }
    if (cut < 0) break;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  out.push(rest);
  return out;
}

export function spriteSvg(header: string[], symbols: SymbolIcon[]) {
  const lines = [
    '<svg xmlns="http://www.w3.org/2000/svg">',
    '<!--',
    ...header.map((h) => `  ${h}`),
    '-->',
  ];
  for (const s of symbols) {
    const open = `<symbol id="${s.id}" viewBox="${s.viewBox.join(' ')}"` +
      ' fill="currentColor">';
    lines.push(...wrap(open), ...wrap(s.body.replace(/\s+/g, ' ')),
      '</symbol>');
  }
  lines.push('</svg>', '');
  return lines.join('\n');
}
