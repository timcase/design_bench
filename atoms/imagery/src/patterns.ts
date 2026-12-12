// Tiles for the abstract patterns: black on transparent, used as a
// CSS mask so the colour comes from the palette at run time. Each tile
// is 48 units, drawn for 48px, and repeats without a seam.

const SIZE = 48;

const svg = (body: string[]) =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"`,
    `  width="${SIZE}" height="${SIZE}">`,
    ...body,
    '</svg>',
    '',
  ].join('\n');

/** Path data wrapped so no line passes 80 characters. */
function wrap(points: string[], indent: string): string[] {
  const lines: string[] = [];
  let line = indent;
  for (const p of points) {
    if (line.length + p.length + 1 > 78) {
      lines.push(line.trimEnd());
      line = indent;
    }
    line += `${p} `;
  }
  lines.push(line.trimEnd());
  return lines;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Six wavy lines, like a map's contours; phases are fixed. */
function contour(strokePx: number): string[] {
  const phases = [0, 1.3, 2.1, 3.4, 4.2, 5.5];
  const body: string[] = [
    `<g fill="none" stroke="#000" stroke-width="${strokePx}">`,
  ];
  phases.forEach((phi, i) => {
    const base = 4 + i * 8;
    const points: string[] = [];
    for (let x = 0; x <= SIZE; x += 4) {
      const t = (2 * Math.PI * x) / SIZE;
      const y =
        base + 2.5 * Math.sin(t + phi) + 1.2 * Math.sin(2 * t + 2 * phi);
      points.push(`${x === 0 ? 'M' : 'L'}${x},${round(y)}`);
    }
    body.push('  <path d="', ...wrap(points, '    '), '  "/>');
  });
  body.push('</g>');
  return body;
}

export function patternSvg(
  kind: 'grid' | 'dots' | 'contour',
  strokePx: number,
): string {
  if (kind === 'contour') return svg(contour(strokePx));
  if (kind === 'grid') {
    return svg([
      `<path d="M0,${SIZE / 2} H${SIZE} M${SIZE / 2},0 V${SIZE}"`,
      `  fill="none" stroke="#000"`,
      `  stroke-width="${strokePx}"/>`,
    ]);
  }
  return svg([
    `<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${strokePx * 1.5}"/>`,
  ]);
}

/** A fine noise tile for grain: grey speckles at low opacity. */
export function grainSvg(): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">',
    '  <filter id="g">',
    '    <feTurbulence type="fractalNoise" baseFrequency="0.9"',
    '      numOctaves="2" stitchTiles="stitch"/>',
    '    <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5',
    '      0 0 0 0 0.5  0 0 0 0.6 0"/>',
    '  </filter>',
    '  <rect width="100%" height="100%" filter="url(#g)"/>',
    '</svg>',
    '',
  ].join('\n');
}
