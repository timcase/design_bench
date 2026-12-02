import { converter } from 'culori';
import { describe, expect, it } from 'vitest';
import { ROLES } from '../src/color/analyze';
import {
  generateCandidates,
  generatePalette,
  roleDistance,
  selectCombinations,
} from '../src/generator/generate';
import {
  defaultSettings,
  roleHex,
  type GenerationSettings,
  type Palette,
  type ResolvedCharacteristics,
} from '../src/generator/types';
import { relativeChroma } from '../src/color/space';
import { familiesOf } from '../src/model/hues';
import { generationProfiles, getGenerationProfile } from '../src/model/profile';

const toRgb = (hex: string) => converter('rgb')(hex)!;
const SEEDS = ['alpha', 'b7k2', 'seed-3', '42'];
const settings = (s: Partial<GenerationSettings> = {}) => ({
  ...defaultSettings,
  ...s,
});
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const gen = (id: string, s: Partial<GenerationSettings> = {}) =>
  SEEDS.flatMap((seed) =>
    generateCandidates(getGenerationProfile(id), settings(s), seed),
  );
const all: Palette[] = generationProfiles.flatMap((p) =>
  SEEDS.flatMap((seed) => generateCandidates(p, defaultSettings, seed)),
);
const hexes = (p: Palette) => ROLES.map((r) => roleHex(p, r));

describe('determinism and reproducibility', () => {
  it('gives identical palettes for the same profile, settings and seed', () => {
    for (const p of generationProfiles) {
      const a = generateCandidates(p, defaultSettings, 'repeat');
      const b = generateCandidates(p, defaultSettings, 'repeat');
      expect(a.map(hexes)).toEqual(b.map(hexes));
      expect(a.map((x) => x.resolved)).toEqual(b.map((x) => x.resolved));
    }
  });

  it('gives different palettes for different seeds', () => {
    const p = getGenerationProfile('playful');
    const a = generateCandidates(p, defaultSettings, 'one');
    const b = generateCandidates(p, defaultSettings, 'two');
    expect(a.map(hexes)).not.toEqual(b.map(hexes));
  });

  it('records version, seed and settings on each palette', () => {
    const s = settings({ chroma: 'high' });
    const [c] = generateCandidates(getGenerationProfile('fresh'), s, 'rec');
    expect(c.version).toBe(3);
    expect(c.seed).toBe('rec');
    expect(c.settings).toEqual(s);
  });
});

describe('gamut-safe output', () => {
  it('maps every color into sRGB without clipping', () => {
    for (const c of all) {
      for (const s of c.colors) {
        expect(s.hex).toMatch(/^#[0-9A-F]{6}$/);
        const rgb = toRgb(s.hex);
        for (const ch of [rgb.r, rgb.g, rgb.b]) {
          expect(ch).toBeGreaterThanOrEqual(0);
          expect(ch).toBeLessThanOrEqual(1);
        }
        // Mapping keeps lightness and only removes chroma.
        expect(Math.abs(s.oklch.l - s.target.l)).toBeLessThan(0.012);
        expect(s.oklch.c).toBeLessThanOrEqual(s.target.c + 0.006);
      }
    }
  });
});

describe('palette roles', () => {
  it('assigns all six roles to existing colors', () => {
    for (const c of all) {
      for (const r of ROLES) {
        expect(c.roles[r]).toBeGreaterThanOrEqual(0);
        expect(c.roles[r]).toBeLessThan(c.colors.length);
      }
      expect(c.colors.length).toBeGreaterThanOrEqual(3);
      expect(c.colors.length).toBeLessThanOrEqual(6);
      const sum = ROLES.reduce((s, r) => s + c.weights[r], 0);
      expect(sum).toBeCloseTo(1, 6);
    }
  });

  it('puts the canvas at the resolved side and the foreground opposite', () => {
    for (const c of all) {
      const canvas = c.colors[c.roles.canvas].oklch.l;
      const fg = c.colors[c.roles.foreground].oklch.l;
      if (c.resolved.polarity === 'light') {
        expect(canvas).toBeGreaterThan(0.85);
        expect(fg).toBeLessThan(canvas);
      } else {
        expect(canvas).toBeLessThan(0.25);
        expect(fg).toBeGreaterThan(canvas);
      }
    }
  });

  const base = (over: Partial<ResolvedCharacteristics>) =>
    ({
      temperature: 'neutral',
      chroma: 'very-low',
      lightness: 'light',
      contrast: 'high',
      dominantHue: null,
      hueDiversity: 'monochromatic',
      hueHarmony: 'achromatic',
      neutralDominance: 'very-high',
      accentStrategy: 'none',
      treatment: 'muted',
      polarity: 'light',
      ...over,
    }) as ResolvedCharacteristics;

  it('shares colors between roles when the composition calls for it', () => {
    const p = getGenerationProfile('minimalist');
    const none = generatePalette(p, defaultSettings, 's', 0, base({}));
    expect(none.roles.accent).toBe(none.roles.primary);
  });

  it('keeps colored surfaces soft unless the profile asks for bold', () => {
    // Version 3 (review fix 2): medium neutral dominance colors the
    // surface with a pale tint of the primary hue, not the primary.
    const r = base({
      neutralDominance: 'medium',
      accentStrategy: 'restrained',
      chroma: 'very-high',
      dominantHue: 'yellow',
      hueHarmony: 'analogous',
      hueDiversity: 'limited',
      treatment: 'clear',
    });
    for (const seed of SEEDS) {
      const soft = generatePalette(
        getGenerationProfile('pastel'),
        defaultSettings,
        seed,
        0,
        r,
      );
      expect(soft.roles.surface).not.toBe(soft.roles.primary);
      const s = soft.colors[soft.roles.surface].oklch;
      expect(relativeChroma(s)).toBeLessThanOrEqual(0.36);
      expect(
        Math.abs(s.l - soft.colors[soft.roles.canvas].oklch.l),
      ).toBeLessThan(0.1);
    }
  });

  it('orders measured neutral use by neutral dominance', () => {
    const p = getGenerationProfile('playful');
    const share = (nd: ResolvedCharacteristics['neutralDominance']) =>
      mean(
        SEEDS.map(
          (seed) =>
            generatePalette(
              p,
              defaultSettings,
              seed,
              0,
              base({
                temperature: 'mixed',
                chroma: 'high',
                dominantHue: 'yellow',
                hueDiversity: 'diverse',
                hueHarmony: 'triadic',
                neutralDominance: nd,
                accentStrategy: 'multiple',
                treatment: 'clear',
              }),
            ).measurement.neutralShare,
        ),
      );
    expect(share('very-high')).toBeGreaterThan(share('high'));
    expect(share('high')).toBeGreaterThan(share('medium'));
    expect(share('medium')).toBeGreaterThan(share('low'));
  });
});

describe('regressions from the v1 analysis', () => {
  const mediumIds = [
    'industrial',
    'midcentury',
    'japandi',
    'heritage',
    'earthy',
    'warm',
    'artdeco',
  ];

  it('never produces a neutral mid-gray canvas', () => {
    for (const c of all) expect(c.measurement.drabCanvas).toBe(false);
  });

  it('keeps "medium" lightness in the tones, not the canvas', () => {
    for (const id of mediumIds) {
      const medium = gen(id).filter((c) => c.resolved.lightness === 'medium');
      if (!medium.length) continue;
      const inRange = medium.filter(
        (c) => c.measurement.toneL >= 0.4 && c.measurement.toneL <= 0.75,
      );
      expect(inRange.length / medium.length).toBeGreaterThan(0.75);
    }
  });

  it('produces no olive or brown shades under clear or muted treatment', () => {
    for (const c of all) {
      const t = c.resolved.treatment;
      if (t === 'clear' || t === 'muted') {
        expect(c.measurement.lightHueShades).toBe(0);
      }
    }
    for (const id of ['playful', 'swiss', 'bold']) {
      for (const c of gen(id)) expect(c.measurement.lightHueShades).toBe(0);
    }
  });

  it('still allows intended shades under earthy and deep treatment', () => {
    const shades = (id: string) =>
      gen(id).reduce((s, c) => s + c.measurement.lightHueShades, 0);
    expect(shades('earthy') + shades('midcentury')).toBeGreaterThan(0);
  });

  it('does not force extra hues on monochromatic profiles', () => {
    for (const c of gen('industrial')) {
      if (c.resolved.hueHarmony === 'monochromatic') {
        expect(c.hues.length).toBeLessThanOrEqual(1);
        expect(c.measurement.hueClusters.length).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('regressions from the independent review (version 3)', () => {
  it('keeps text at 4.5:1 or better on canvas and surface', () => {
    for (const c of all) {
      expect(c.measurement.canvasForegroundRatio).toBeGreaterThanOrEqual(4.5);
      expect(c.measurement.surfaceForegroundRatio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('uses dark canvases only where lightness accepts Dark or Mixed', () => {
    for (const c of all) {
      const p = getGenerationProfile(c.aestheticId);
      const allowsDark = p.lightness.accepted.some(
        (v) => v === 'dark' || v === 'mixed',
      );
      if (!allowsDark) expect(c.resolved.polarity).toBe('light');
    }
    for (const id of ['japandi', 'romantic', 'understated', 'warm']) {
      for (const c of gen(id)) expect(c.resolved.polarity).toBe('light');
    }
  });

  it('starts on the canvas side of the preferred lightness', () => {
    for (const p of generationProfiles) {
      for (const seed of SEEDS) {
        const [c] = generateCandidates(p, defaultSettings, seed);
        const side = p.lightness.preferred === 'dark' ? 'dark' : 'light';
        expect(c.resolved.polarity).toBe(side);
      }
    }
  });

  it('offers the other canvas side as at most one optional variant', () => {
    for (const p of generationProfiles) {
      for (const seed of SEEDS) {
        const cs = generateCandidates(p, defaultSettings, seed);
        const home = cs[0].resolved.polarity;
        const away = cs.filter((c) => c.resolved.polarity !== home);
        expect(away.length).toBeLessThanOrEqual(1);
      }
    }
  });

  it('reserves strongly colored fields for bold profiles', () => {
    for (const c of all) {
      if (getGenerationProfile(c.aestheticId).fieldColor === 'bold') continue;
      for (const role of ['canvas', 'surface'] as const) {
        const o = c.colors[c.roles[role]].oklch;
        expect(relativeChroma(o)).toBeLessThanOrEqual(0.38);
      }
    }
  });
});

describe('candidate selection', () => {
  it('never repeats settings when enough combinations exist', () => {
    for (const p of generationProfiles) {
      for (const seed of SEEDS) {
        const { combos, available } = selectCombinations(
          p,
          defaultSettings,
          seed,
          4,
        );
        if (available < 4) continue;
        const keys = combos.map((c) => JSON.stringify(c));
        expect(new Set(keys).size).toBe(4);
      }
    }
  });

  it('starts with the preferred values', () => {
    for (const p of generationProfiles) {
      const [c] = generateCandidates(p, defaultSettings, 'pref');
      expect(c.resolved.chroma).toBe(p.chroma.preferred);
      expect(c.resolved.treatment).toBe(p.treatment.preferred);
    }
  });

  it('samples only accepted values when controls are on Profile', () => {
    for (const c of all) {
      const p = getGenerationProfile(c.aestheticId);
      expect(p.temperature.accepted).toContain(c.resolved.temperature);
      expect(p.chroma.accepted).toContain(c.resolved.chroma);
      expect(p.lightness.accepted).toContain(c.resolved.lightness);
      expect(p.contrast.accepted).toContain(c.resolved.contrast);
      expect(p.treatment.accepted).toContain(c.resolved.treatment);
      expect(p.hueHarmony.accepted).toContain(c.resolved.hueHarmony);
      if (c.resolved.dominantHue && p.hueFamily.hues.length) {
        expect(p.hueFamily.hues).toContain(c.resolved.dominantHue);
      }
    }
  });

  it('never returns literally identical candidates', () => {
    // Distance thresholds are diagnostics until validated against
    // perception (review decision 4); see docs/evaluation.md.
    for (const p of generationProfiles) {
      const cs = generateCandidates(p, defaultSettings, 'div');
      for (let i = 0; i < cs.length; i++) {
        for (let j = i + 1; j < cs.length; j++) {
          expect(roleDistance(cs[i], cs[j])).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('adjustable characteristics', () => {
  it('chroma raises the saturation of the color roles', () => {
    for (const id of ['corporate', 'earthy', 'playful']) {
      const m = (cs: Palette[]) =>
        mean(cs.map((c) => c.measurement.maxRelativeChroma));
      expect(m(gen(id, { chroma: 'very-high' }))).toBeGreaterThan(
        m(gen(id, { chroma: 'low' })) + 0.3,
      );
    }
  });

  it('lightness moves the canvas between dark and light', () => {
    for (const id of ['scandinavian', 'moody', 'pop']) {
      const canvas = (cs: Palette[]) =>
        mean(cs.map((c) => c.colors[c.roles.canvas].oklch.l));
      expect(
        canvas(gen(id, { lightness: 'light' })) -
          canvas(gen(id, { lightness: 'dark' })),
      ).toBeGreaterThan(0.6);
    }
  });

  it('contrast raises the canvas-to-text ratio above the floor', () => {
    for (const id of ['calm', 'swiss', 'synthwave']) {
      const ratio = (cs: Palette[]) =>
        mean(cs.map((c) => c.measurement.canvasForegroundRatio));
      const low = gen(id, { contrast: 'low' });
      expect(ratio(gen(id, { contrast: 'extreme' }))).toBeGreaterThan(
        ratio(low) + 7,
      );
      for (const c of low) {
        expect(c.measurement.textContrastMin).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('temperature shifts field warmth', () => {
    for (const id of ['scandinavian', 'minimalist', 'clinical']) {
      const w = (cs: Palette[]) =>
        mean(cs.map((c) => c.measurement.fieldWarmth));
      expect(w(gen(id, { temperature: 'warm' }))).toBeGreaterThan(
        w(gen(id, { temperature: 'cool' })) + 0.1,
      );
    }
  });

  it('hue diversity sets the number of distinct hues', () => {
    const clusters = (cs: Palette[]) =>
      mean(cs.map((c) => c.measurement.hueClusters.length));
    for (const id of ['playful', 'pastel', 'pop']) {
      const mono = gen(id, { hueDiversity: 'monochromatic' });
      const diverse = gen(id, { hueDiversity: 'diverse' });
      for (const c of mono) {
        expect(c.resolved.hueDiversity).toBe('monochromatic');
        expect(c.measurement.hueClusters.length).toBeLessThanOrEqual(1);
      }
      for (const c of diverse) expect(c.resolved.hueDiversity).toBe('diverse');
      expect(clusters(diverse)).toBeGreaterThan(clusters(mono) + 1);
    }
    const playful = gen('playful', { hueDiversity: 'diverse' });
    expect(playful.every((c) => c.hues.length === 3)).toBe(true);
  });

  it('reports when a profile cannot take the pinned hue diversity', () => {
    // Industrial accepts only monochromatic harmony.
    for (const c of gen('industrial', { hueDiversity: 'diverse' })) {
      expect(c.hues.length).toBe(1);
      expect(c.notes.join(' ')).toMatch(/cannot apply/);
    }
  });

  it('leaves profile-mode output untouched by the new control', () => {
    const p = getGenerationProfile('earthy');
    const a = generateCandidates(p, defaultSettings, 'same');
    const b = generateCandidates(
      p,
      { ...defaultSettings, hueDiversity: 'profile' },
      'same',
    );
    expect(a.map(hexes)).toEqual(b.map(hexes));
  });

  it('dominant hue sets the primary color family', () => {
    for (const hue of ['blue', 'pink', 'green'] as const) {
      for (const c of gen('pop', { dominantHue: hue })) {
        expect(c.resolved.dominantHue).toBe(hue);
        expect(familiesOf(c.colors[c.roles.primary].oklch.h)).toContain(hue);
      }
    }
  });
});
