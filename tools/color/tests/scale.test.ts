import { readdirSync } from 'node:fs';
import { converter, formatHex, wcagContrast, wcagLuminance } from 'culori';
import { describe, expect, it } from 'vitest';
import {
  STEPS,
  allFamilies,
  paletteCategories,
  parsePalette,
  readPalette,
  type Palette,
} from '../src/brand.ts';
import { compareScales } from '../src/compare.ts';
import { monotoneCubic } from '../src/interpolate.ts';
import { NAMES, WEAK_MATCH, nameColors } from '../src/names.ts';
import { STATUS, chooseStatus, hueDistance } from '../src/status.ts';
import {
  DEFAULT_RANGE,
  MAX_STEP,
  buildFamily,
  makeRange,
  type Context,
  type Mode,
  colorAtLuminance,
  snapStep,
  taper,
  warmth,
  tokenScale,
} from '../src/scale.ts';
import {
  DARK_LIFT,
  promisedPairs,
  refIn,
  resolve,
  semanticTokens,
  solidStep,
} from '../src/semantic.ts';

const EXAMPLES = new URL('../../../examples/', import.meta.url);
const exampleNames = readdirSync(EXAMPLES, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort();

const toOklab = converter('oklab');

// Every palette file, plus one with a soft white and black.
const SOFT = `
colors: ["#FF623E", "#27BEB5"]
white: "#FAFAF7"
black: "#121212"
roles: { primary: purple fixed, quiet: neutral }
`;
const NAVY = 'colors: [navy: "#142C48"]\n';
const DENIM = 'colors: [denim: "#355B7C"]\n';
const palettes: {
  name: string;
  palette: Palette;
  colors: Palette['colors'];
}[] = [
  ...exampleNames.map((name) => ({
    name,
    palette: readPalette(new URL(`${name}/config/color.yaml`, EXAMPLES)),
  })),
  { name: 'soft', palette: parsePalette(SOFT) },
].map((p) => ({ ...p, colors: p.palette.colors }));
const corpo = palettes.find((p) => p.name === 'corpo')!;
const corpoFamilies = allFamilies(corpo.palette)
  .flatMap((g) => g.specs)
  .map(buildFamily);
const allScales = palettes.flatMap((p) =>
  allFamilies(p.palette)
    .flatMap((g) => g.specs)
    .map(
      (spec) =>
        [`${p.name}/${spec.name}`, buildFamily(spec), p.palette] as const,
    ),
);
const MODES: Mode[] = ['light', 'dark'];
const lightCtx: Context = { range: DEFAULT_RANGE, mode: 'light' };

describe('monotoneCubic', () => {
  const f = monotoneCubic([0, 1, 2, 3], [0, 1, 1, 5]);

  it('passes through every knot', () => {
    expect([0, 1, 2, 3].map(f)).toEqual([0, 1, 1, 5]);
  });

  it('does not overshoot a flat segment', () => {
    for (let x = 1; x <= 2; x += 0.05) {
      expect(f(x)).toBeGreaterThanOrEqual(1 - 1e-9);
      expect(f(x)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('holds end values outside the knot range', () => {
    expect(f(-1)).toBe(0);
    expect(f(9)).toBe(5);
  });
});

describe('taper', () => {
  it('is 1 at the peak and 0 at white and black', () => {
    expect(taper(0.3, 0.3)).toBe(1);
    expect(taper(0, 0.3)).toBe(0);
    expect(taper(1, 0.3)).toBe(0);
  });
});

describe('snapStep', () => {
  const steps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  it('moves colors below 50 toward darker steps only', () => {
    expect(snapStep(23, steps)).toBe(30);
  });

  it('moves colors above 50 toward lighter steps only', () => {
    expect(snapStep(77, steps)).toBe(70);
  });

  it('allows a small move the other way within tolerance', () => {
    expect(snapStep(29.8, steps)).toBe(30);
    expect(snapStep(70.2, steps)).toBe(70);
  });

  it('gives up when no step is safe', () => {
    expect(snapStep(47, steps)).toBeNull();
  });
});

describe('corpo palette', () => {
  it('reads the four client colors', () => {
    expect(corpo.colors.map((c) => [c.name, c.hex])).toEqual([
      ['navy', '#142c48'],
      ['denim', '#355b7c'],
      ['fog', '#91a9b9'],
      ['mist', '#e9f0f3'],
    ]);
  });

  it('reproduces every anchor exactly at its own luminance', () => {
    for (const [, family] of allScales) {
      for (const a of family.anchors) {
        const c = colorAtLuminance(family, wcagLuminance(a.hex));
        expect(c.hex, family.spec.name).toBe(a.hex);
      }
    }
  });

  it('flags the near-identical client scales', () => {
    const scales = corpoFamilies.map((f) => ({
      name: f.spec.name,
      ...tokenScale(f, STEPS, lightCtx),
    }));
    const dupes = compareScales(scales)
      .filter((s) => s.duplicate)
      .map((s) => `${s.a}~${s.b}`);
    expect(dupes).toContain('fog~mist');
  });
});

describe.each(allScales)('%s scale', (_, family, palette) => {
  // tokens.css emits one static set of primitives (the light-mode
  // scale); dark mode reuses them by picking step 100 - n. That only
  // works if the dark scale is the light scale reversed.
  it('builds its dark scale as the light scale reversed', () => {
    const at = (mode: Mode) =>
      tokenScale(family, STEPS, { range: palette.range, mode });
    const light = at('light');
    const dark = at('dark');
    for (const w of dark.swatches) {
      const mirror = light.swatches.find((l) => l.step === MAX_STEP - w.step);
      expect(w.hex, `dark ${w.step}`).toBe(mirror!.hex);
    }
    expect(dark.placements.map((p) => p.step)).toEqual(
      light.placements.map((p) => (p.step === null ? null : MAX_STEP - p.step)),
    );
  });

  describe.each(MODES)('in %s mode', (mode) => {
    const ctx: Context = { range: palette.range, mode };
    const distance = palette.range.aaDistance;
    const { swatches, placements } = tokenScale(family, STEPS, ctx);

    it('starts at the background and ends at the far end', () => {
      const [bg, far] =
        mode === 'light'
          ? [palette.range.white, palette.range.black]
          : [palette.range.black, palette.range.white];
      expect(swatches[0].hex).toBe(bg);
      expect(swatches.at(-1)!.hex).toBe(far);
    });

    it('puts its anchor color exactly on a token step', () => {
      for (const p of placements) {
        expect(p.step, p.hex).not.toBeNull();
        const s = swatches.find((w) => w.step === p.step)!;
        expect(s.hex).toBe(p.hex);
        expect(s.anchor).toBe(true);
      }
    });

    it('meets 4.5:1 for every pair of steps far enough apart', () => {
      for (const a of swatches) {
        for (const b of swatches) {
          if (b.step - a.step >= distance) {
            expect(
              wcagContrast(a.hex, b.hex),
              `${a.step}/${b.step}`,
            ).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    });

    it('keeps adjacent steps at least half a step-gap apart', () => {
      for (let i = 1; i < swatches.length; i++) {
        const nominal = swatches[i].step - swatches[i - 1].step;
        const actual = swatches[i].position - swatches[i - 1].position;
        expect(actual, `step ${swatches[i].step}`).toBeGreaterThanOrEqual(
          nominal / 2,
        );
      }
    });

    it('gains contrast with the background at every step', () => {
      for (let i = 1; i < swatches.length; i++) {
        expect(swatches[i].contrast).toBeGreaterThan(swatches[i - 1].contrast);
      }
    });
  });
});

describe('warm hue drift', () => {
  it('turns yellow toward orange as it darkens', () => {
    const yellow = buildFamily({ name: 'y', anchors: ['#ffd34f'] });
    const base = yellow.anchors[0];
    expect(yellow.hue(base.u)).toBeCloseTo(base.h);
    expect(yellow.hue(0.7)).toBeLessThan(base.h - 15);
  });

  it('leaves blues alone', () => {
    const blue = buildFamily({ name: 'b', anchors: ['#142c48'] });
    expect(blue.hue(0.95)).toBeCloseTo(blue.anchors[0].h);
    expect(warmth(254)).toBe(0);
  });
});

describe('status colors', () => {
  const choices = Object.fromEntries(
    palettes.map((p) => [p.name, chooseStatus(p.colors.map((c) => c.hex))]),
  );

  it('keep every hue inside its readable range', () => {
    for (const list of Object.values(choices)) {
      for (const c of list) {
        const spec = STATUS.find((s) => s.name === c.name)!;
        expect(c.h).toBeGreaterThanOrEqual(spec.range[0]);
        expect(c.h).toBeLessThanOrEqual(spec.range[1]);
      }
    }
  });

  it('move away from a crowding palette color', () => {
    const red = choices.playground.find((c) => c.name === 'red')!;
    expect(red.h).toBeLessThan(27);
    expect(red.nearest!.distance).toBeGreaterThan(hueDistance(27, 34));
  });

  it('stay at the preferred hue when nothing crowds it', () => {
    const green = choices.corpo.find((c) => c.name === 'green')!;
    expect(green.h).toBe(149);
  });

  it('are more muted for a muted palette', () => {
    const s = (name: string) => choices[name].find((c) => c.name === 'red')!.s;
    expect(s('corpo')).toBeLessThan(s('playground'));
  });

  it('differ between palettes', () => {
    expect(choices.corpo).not.toEqual(choices.playground);
  });
});

describe('status minimum saturation', () => {
  it('keeps alarm roles saturated in a muted palette', () => {
    const corpo = chooseStatus(['#142c48', '#355b7c', '#91a9b9', '#e9f0f3']);
    for (const c of corpo) {
      const spec = STATUS.find((s) => s.name === c.name)!;
      expect(c.s).toBeGreaterThanOrEqual(spec.minS);
    }
    const s = (n: string) => corpo.find((c) => c.name === n)!.s;
    expect(s('amber')).toBeGreaterThan(s('blue'));
  });
});

describe('white and black', () => {
  it('default to pure white and black, 50 steps apart for AA', () => {
    expect(DEFAULT_RANGE.white).toBe('#ffffff');
    expect(DEFAULT_RANGE.black).toBe('#000000');
    expect(DEFAULT_RANGE.aaDistance).toBe(50);
  });

  it('come from the palette file and are not brand colors', () => {
    const soft = parsePalette(SOFT);
    expect(soft.range.white).toBe('#fafaf7');
    expect(soft.range.black).toBe('#121212');
    expect(soft.colors.map((c) => c.name)).toEqual(['coral', 'turquoise']);
  });

  it('need more steps between AA pairs when softer', () => {
    expect(parsePalette(SOFT).range.aaDistance).toBe(55);
    expect(makeRange('#f5f5f0', '#1a1a1a').aaDistance).toBe(55);
  });

  it('reject a pair that cannot reach 4.5:1', () => {
    expect(makeRange('#cccccc', '#444444').aaDistance).toBe(85);
    expect(() => makeRange('#bbbbbb', '#555555')).toThrow(/impossible/);
  });
});

describe('color names', () => {
  it('name the playground colors plainly', () => {
    const playground = palettes.find((p) => p.name === 'playground')!;
    expect(playground.colors.map((c) => c.name)).toEqual([
      'coral',
      'yellow',
      'turquoise',
      'violet',
    ]);
  });

  it('are unique and never a generated scale name', () => {
    const names = nameColors(['#1b2d50', '#1c2e52', '#1a2c4f', '#2b68cc']);
    const list = names.map((n) => n.name);
    expect(new Set(list).size).toBe(list.length);
    for (const reserved of ['red', 'green', 'amber', 'blue', 'purple']) {
      expect(NAMES.map(([n]) => n)).not.toContain(reserved);
    }
  });

  it('stay the same when a color changes slightly', () => {
    for (const hex of ['#142c48', '#355b7c', '#91a9b9', '#e9f0f3']) {
      const base = nameColors([hex])[0].name;
      for (const nudged of nudges(hex)) {
        expect(nameColors([nudged])[0].name, hex).toBe(base);
      }
    }
  });

  it('let a name in the palette file win', () => {
    const p = parsePalette('colors: [ocean: "#142C48", "#355B7C"]');
    expect(p.colors.map((c) => c.name)).toEqual(['ocean', 'denim']);
    expect(p.colors[0].match).toBeUndefined();
  });

  it('skip names already written in the palette file', () => {
    const p = parsePalette('colors: ["#142C48", navy: "#355B7C"]');
    const [first, second] = p.colors.map((c) => c.name);
    expect(second).toBe('navy');
    expect(first).not.toBe('navy');
  });

  it('reject a written name that clashes with a generated scale', () => {
    expect(() => parsePalette('colors: [blue: "#142C48"]')).toThrow(
      /generated scale/,
    );
    expect(() =>
      parsePalette('colors: [navy: "#142C48", navy: "#355B7C"]'),
    ).toThrow();
  });

  it('reject white and black as color names', () => {
    expect(() => parsePalette('colors: [white: "#FAFAF7"]')).toThrow(
      /palette key/,
    );
  });

  it('flag a poor match as weak', () => {
    const [far] = nameColors(['#00ff00']);
    expect(far.weak).toBe(far.distance > WEAK_MATCH);
    expect(nameColors(['#1b2d50'])[0].weak).toBe(false);
  });
});

/** The color 1% lighter and 1% darker in Oklab. */
function nudges(hex: string): string[] {
  const c = toOklab(hex)!;
  return [-0.01, 0.01].map((d) => formatHex({ ...c, l: c.l + d }));
}

/** Light-mode primitives and base steps, as tokens.css writes them. */
function primitivesOf(palette: Palette) {
  const primitives = new Map<string, string>();
  const bases = new Map<string, number>();
  for (const spec of allFamilies(palette).flatMap((g) => g.specs)) {
    const ctx: Context = { range: palette.range, mode: 'light' };
    const { swatches, placements } = tokenScale(buildFamily(spec), STEPS, ctx);
    for (const w of swatches) primitives.set(`${spec.name}-${w.step}`, w.hex);
    bases.set(spec.name, placements[0].step!);
  }
  return { primitives, bases };
}

describe.each(palettes)('$name semantic tokens', ({ palette }) => {
  const { primitives, bases } = primitivesOf(palette);
  const tokens = semanticTokens(palette, bases, paletteCategories(palette));
  const byName = new Map(tokens.map((t) => [t.name, t]));

  describe.each(MODES)('in %s mode', (mode) => {
    const hex = (name: string) =>
      resolve(refIn(byName.get(name)!, mode), primitives, palette);

    it('keeps every promised pair readable', () => {
      for (const { fg, bg, ratio } of promisedPairs(tokens)) {
        expect(
          wcagContrast(hex(fg), hex(bg)),
          `${fg} on ${bg}`,
        ).toBeGreaterThanOrEqual(ratio);
      }
    });

    it('uses white for the light page, a gray above black for dark', () => {
      if (mode === 'light') {
        expect(hex('background')).toBe(palette.range.white);
      } else {
        const lifted = `neutral-${MAX_STEP - DARK_LIFT}`;
        expect(refIn(byName.get('background')!, mode)).toBe(lifted);
        // Room below the page, so shadows built from black show.
        expect(
          wcagContrast(hex('background'), palette.range.black),
        ).toBeGreaterThan(1.1);
      }
    });
  });

  it('gives focus rings the primary color, or text without one', () => {
    const primary = palette.roles.find((r) => r.name === 'primary');
    const focus = byName.get('focus')!;
    if (primary) {
      expect(focus.light).toBe(byName.get('primary-text')!.light);
      expect(focus.dark).toBe(byName.get('primary-text')!.dark);
    } else {
      expect(focus.light).toBe(byName.get('text')!.light);
    }
  });

  it('fills each brand role with its base color when a label passes', () => {
    for (const role of palette.roles) {
      const solid = solidStep(bases.get(role.scale)!, palette.range.aaDistance);
      expect(byName.get(role.name)!.light).toBe(`${role.scale}-${solid.step}`);
    }
  });
});

describe('semantic roles', () => {
  it('moves a fill off the base only when neither label passes', () => {
    expect(solidStep(85, 50)).toEqual({ step: 85, label: 'white' });
    expect(solidStep(15, 50)).toEqual({ step: 15, label: 'black' });
    expect(solidStep(50, 50)).toEqual({ step: 50, label: 'white' });
    expect(solidStep(50, 55)).toEqual({ step: 55, label: 'white' });
    expect(solidStep(45, 55)).toEqual({ step: 45, label: 'black' });
  });

  it('keeps a fixed fill and its label in dark mode', () => {
    const soft = palettes.find((p) => p.name === 'soft')!.palette;
    const tokens = semanticTokens(soft, primitivesOf(soft).bases);
    const t = (n: string) => tokens.find((x) => x.name === n)!;
    expect(t('primary').dark).toBe(t('primary').light);
    expect(t('on-primary').dark).toBe(t('on-primary').light);
    expect(t('primary-text').dark).not.toBe(t('primary-text').light);
  });

  it('rejects role lines it cannot use', () => {
    expect(() => parsePalette(NAVY + 'roles: { primary: teal }')).toThrow(
      /unknown scale/,
    );
    expect(() => parsePalette(NAVY + 'roles: { primary: navy bold }')).toThrow(
      /cannot read/,
    );
    const p = parsePalette(NAVY + 'roles: { text: navy }');
    expect(() => semanticTokens(p, primitivesOf(p).bases)).toThrow(
      /already a semantic token/,
    );
  });
});

describe.each(palettes)('$name categories', ({ palette }) => {
  const { bases, primitives } = primitivesOf(palette);
  const categories = paletteCategories(palette);
  const tokens = semanticTokens(palette, bases, categories);
  const fill = (i: number) =>
    tokens.find((t) => t.name === `category-${i + 1}`)!;

  it('uses the brand colors, in file order', () => {
    expect(categories).toEqual(palette.colors.map((c) => c.name));
  });

  it('fills light mode with the brand color when a label passes', () => {
    palette.colors.forEach((c, i) => {
      const solid = solidStep(bases.get(c.name)!, palette.range.aaDistance);
      expect(fill(i).light).toBe(`${c.name}-${solid.step}`);
      if (solid.step === bases.get(c.name)) {
        expect(resolve(fill(i).light, primitives, palette)).toBe(c.hex);
      }
    });
  });
});

describe('category overrides', () => {
  it('uses a categories line as given', () => {
    const p = parsePalette(
      'colors: [navy: "#142C48", fog: "#91A9B9"]\ncategories: [fog, navy]',
    );
    expect(paletteCategories(p)).toEqual(['fog', 'navy']);
  });

  it('refuses status scales', () => {
    expect(() => parsePalette(NAVY + 'categories: [navy, amber]')).toThrow(
      /status color/,
    );
  });
});

describe('links and disabled text', () => {
  const tokensFor = (text: string) => {
    const p = parsePalette(text);
    return semanticTokens(p, primitivesOf(p).bases);
  };
  const t = (tokens: ReturnType<typeof tokensFor>, name: string) =>
    tokens.find((x) => x.name === name)!;

  it('colors links like primary text when there is a primary', () => {
    const tokens = tokensFor(DENIM + 'roles: { primary: denim }');
    expect(t(tokens, 'link')).toMatchObject({
      light: t(tokens, 'primary-text').light,
      dark: t(tokens, 'primary-text').dark,
    });
    expect(t(tokens, 'link-hover').light).toBe('denim-65');
  });

  it('colors links like body text without a primary', () => {
    const tokens = tokensFor(DENIM);
    expect(t(tokens, 'link').light).toBe(t(tokens, 'text').light);
  });

  it('keeps disabled text lighter than muted text', () => {
    const tokens = tokensFor(DENIM);
    const step = (ref: string) => Number(ref.split('-').at(-1));
    expect(step(t(tokens, 'text-disabled').light)).toBeLessThan(
      step(t(tokens, 'text-muted').light),
    );
  });
});

describe('palette files', () => {
  it('need a colors list', () => {
    expect(() => parsePalette('roles: { primary: navy }')).toThrow(
      /"colors" list/,
    );
  });

  it('reject keys they do not know', () => {
    expect(() => parsePalette(NAVY + 'primary: navy')).toThrow(
      /unknown palette key "primary"/,
    );
  });

  it('reject an unquoted hex, which YAML reads as a comment', () => {
    expect(() => parsePalette('colors:\n  - navy: #142C48')).toThrow(
      /quoted hex/,
    );
  });

  it('read white and black as the ends of every scale', () => {
    const p = parsePalette(NAVY + 'white: "#FAFAF7"');
    expect(p.range.white).toBe('#fafaf7');
    expect(p.range.black).toBe('#000000');
  });
});

describe('references by hex', () => {
  it('let a role name a brand color by its hex', () => {
    const p = parsePalette(
      'colors: ["#C44E0A"]\nroles: { primary: "#C44E0A fixed" }',
    );
    expect(p.roles).toEqual([
      { name: 'primary', scale: p.colors[0].name, fixed: true },
    ]);
  });

  it('let categories name brand colors by hex, in any case', () => {
    const p = parsePalette(NAVY + 'categories: ["#142c48"]');
    expect(paletteCategories(p)).toEqual(['navy']);
  });

  it('reject a hex that is not a brand color', () => {
    expect(() => parsePalette(NAVY + 'roles: { primary: "#000000" }')).toThrow(
      /not a brand color/,
    );
  });
});
