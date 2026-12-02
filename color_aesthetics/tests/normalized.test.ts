import { describe, expect, it } from 'vitest';
import { aesthetics } from '../src/data/catalog';
import {
  GENERATION_PROFILE_VERSION,
  normalized,
} from '../src/data/normalizedProfiles';
import { profileData } from '../src/data/profiles';
import {
  generationProfiles,
  getGenerationProfile,
  getProfile,
} from '../src/model/profile';

describe('normalized generation profiles', () => {
  it('exist for all 28 aesthetics at the current version', () => {
    expect(generationProfiles).toHaveLength(28);
    for (const a of aesthetics) {
      expect(getGenerationProfile(a.id).version).toBe(
        GENERATION_PROFILE_VERSION,
      );
    }
  });

  it('document every correction against the verbatim source cell', () => {
    for (const [id, entry] of Object.entries(normalized)) {
      const source = profileData.find((p) => p.aestheticId === id)!.source;
      for (const c of entry.corrections ?? []) {
        expect(source[c.characteristic]).toBe(c.source);
        expect(c.normalized).not.toBe(c.source);
        expect(c.rationale.length).toBeGreaterThan(40);
        expect(['profile', 'measurement', 'reference', 'ambiguous']).toContain(
          c.class,
        );
      }
    }
  });

  it('applies exactly the corrections listed in the taxonomy audit', () => {
    const list = Object.entries(normalized).flatMap(([id, e]) =>
      (e.corrections ?? []).map((c) => `${id}.${c.characteristic}`),
    );
    expect(list.sort()).toEqual(
      [
        'artdeco.hueFamily',
        'bold.temperature',
        'fresh.hueHarmony',
        'heritage.hueFamily',
        'neobrutalist.temperature',
        'pastel.hueFamily',
        'synthwave.hueDiversity',
      ].sort(),
    );
  });

  it('leaves the source profiles untouched', () => {
    expect(getProfile('bold').temperature.source).toBe('Mixed');
    expect(getGenerationProfile('bold').temperature.accepted).toEqual(['warm']);
    expect(getProfile('pastel').hueFamily.hues).not.toContain('yellow');
    expect(getGenerationProfile('pastel').hueFamily.hues).toContain('yellow');
  });

  it('reserves bold field color for Pop and Neo-Brutalist', () => {
    const bold = generationProfiles
      .filter((p) => p.fieldColor === 'bold')
      .map((p) => p.aestheticId);
    expect(bold.sort()).toEqual(['neobrutalist', 'pop']);
    for (const p of generationProfiles) {
      expect(p.fieldColorRationale.length).toBeGreaterThan(10);
    }
  });

  it('gives every aesthetic an explicit treatment with a rationale', () => {
    for (const p of generationProfiles) {
      expect(p.treatment.accepted.length).toBeGreaterThan(0);
      expect(p.treatmentRationale.length).toBeGreaterThan(5);
    }
  });

  it('uses composition weights that sum to one', () => {
    for (const p of generationProfiles) {
      const sum = Object.values(p.composition).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 9);
      for (const w of Object.values(p.composition)) {
        expect(w).toBeGreaterThan(0);
      }
    }
    expect(getGenerationProfile('pop').composition.canvas).toBeCloseTo(0.3);
    expect(getGenerationProfile('corporate').composition.canvas).toBeCloseTo(
      0.4,
    );
  });
});
