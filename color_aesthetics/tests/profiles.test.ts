import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { aesthetics } from '../src/data/catalog';
import { profileData } from '../src/data/profiles';
import { baseHues } from '../src/model/hues';
import { buildProfile, parseScaleTerm, profiles } from '../src/model/profile';
import { scales, type ScaleKey } from '../src/model/scales';

/** Parses the three tables in the characteristics markdown by row number. */
function loadReferenceTables(): Map<number, string[]> {
  const md = readFileSync(
    resolve(__dirname, '../color-aesthetics-characteristics.md'),
    'utf8',
  );
  const rows = new Map<number, string[]>();
  for (const line of md.split('\n')) {
    const m = line.match(/^\| (\d+)\. ([^|]+)\|(.*)\|$/);
    if (!m) continue;
    const n = Number(m[1]);
    const cells = m[3].split('|').map((c) => c.trim());
    rows.set(n, [...(rows.get(n) ?? []), ...cells]);
  }
  return rows;
}

const scaleKeys = Object.keys(scales) as ScaleKey[];

describe('profiles', () => {
  it('exist for all 28 aesthetics in catalog order', () => {
    expect(profiles.map((p) => p.aestheticId)).toEqual(
      aesthetics.map((a) => a.id),
    );
  });

  it('preserve every source cell verbatim from the markdown', () => {
    const tables = loadReferenceTables();
    expect(tables.size).toBe(28);
    for (const a of aesthetics) {
      const cells = tables.get(a.number);
      const s = profileData[a.number - 1].source;
      expect([
        s.temperature,
        s.chroma,
        s.lightness,
        s.hueFamily,
        s.contrast,
        s.hueDiversity,
        s.hueHarmony,
        s.neutralDominance,
        s.accentStrategy,
      ]).toEqual(cells);
    }
  });

  it('parse into valid characteristic values', () => {
    for (const p of profiles) {
      for (const key of scaleKeys) {
        const c = p[key];
        const valid = scales[key].map((v) => v.value);
        expect(c.accepted.length).toBeGreaterThan(0);
        for (const v of c.accepted) expect(valid).toContain(v);
        expect(c.accepted).toContain(c.preferred);
      }
      for (const h of p.hueFamily.hues) expect(baseHues).toContain(h);
      expect(p.hueFamily.entries.length).toBeGreaterThan(0);
    }
  });

  it('expand ranges and alternatives as documented', () => {
    expect(parseScaleTerm('chroma', 'Low–medium').accepted).toEqual([
      'low',
      'medium',
    ]);
    expect(parseScaleTerm('chroma', 'Very low–low').accepted).toEqual([
      'very-low',
      'low',
    ]);
    expect(parseScaleTerm('temperature', 'Warm–neutral')).toEqual({
      accepted: ['warm', 'neutral'],
      preferred: 'warm',
    });
    expect(parseScaleTerm('lightness', 'Dark–mixed').accepted).toEqual([
      'dark',
      'mixed',
    ]);
    expect(parseScaleTerm('hueHarmony', 'Primary / triadic').accepted).toEqual([
      'primary',
      'triadic',
    ]);
    expect(() => parseScaleTerm('chroma', 'Loud')).toThrow();
  });

  it('record qualifiers and descriptor constraints', () => {
    const byId = (id: string) => profiles.find((p) => p.aestheticId === id)!;
    expect(byId('swiss').chroma.accentsOnly).toBe(true);
    expect(byId('swiss').chroma.accepted).toEqual(['high']);
    expect(byId('minimalist').contrast.tonal).toBe(true);
    expect(byId('minimalist').hueFamily.achromaticOnly).toBe(true);
    const gold = byId('luxury').hueFamily.entries.find(
      (e) => e.term === 'gold',
    );
    expect(gold?.hues).toEqual(['yellow']);
    expect(gold?.constraints.chromaMax).toBe('medium');
    const multi = byId('pop').hueFamily;
    expect(multi.hues).toHaveLength(8);
    expect(byId('bold').hueFamily.entries.some((e) => e.nearBlackAnchor)).toBe(
      true,
    );
  });

  it('are editable as data: a preferred override changes the default', () => {
    const base = profileData.find((p) => p.aestheticId === 'corporate')!;
    const edited = buildProfile({
      ...base,
      preferred: { chroma: 'medium' },
    });
    expect(edited.chroma.preferred).toBe('medium');
    expect(() =>
      buildProfile({ ...base, preferred: { chroma: 'very-high' } }),
    ).toThrow();
  });
});
