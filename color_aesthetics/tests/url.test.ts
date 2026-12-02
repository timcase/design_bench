import { describe, expect, it } from 'vitest';
import { generateCandidates } from '../src/generator/generate';
import { defaultSettings, roleHexes } from '../src/generator/types';
import { getGenerationProfile } from '../src/model/profile';
import { detailHash, parseRoute } from '../src/ui/state';

describe('URL reproducibility', () => {
  const state = {
    settings: { ...defaultSettings, chroma: 'high' as const },
    seed: 'abc123',
    selected: 2,
  };

  it('writes the generator version, seed, pinned settings and pick', () => {
    const hash = detailHash('fresh', state);
    expect(hash).toBe('#/aesthetic/fresh?gen=3&seed=abc123&chroma=high&pick=2');
  });

  it('round-trips and reproduces the same palettes', () => {
    const route = parseRoute(detailHash('fresh', state));
    if (route.view !== 'detail') throw new Error('expected detail');
    expect(route.generator.linkVersion).toBe(3);
    expect(route.generator.settings).toEqual(state.settings);
    const p = getGenerationProfile('fresh');
    const a = generateCandidates(p, state.settings, state.seed);
    const b = generateCandidates(
      p,
      route.generator.settings,
      route.generator.seed!,
    );
    expect(a.map(roleHexes)).toEqual(b.map(roleHexes));
  });

  it('round-trips a pinned hue diversity', () => {
    const g = {
      ...state,
      settings: { ...state.settings, hueDiversity: 'diverse' as const },
    };
    const hash = detailHash('fresh', g);
    expect(hash).toContain('hueDiversity=diverse');
    const route = parseRoute(hash);
    if (route.view !== 'detail') throw new Error('expected detail');
    expect(route.generator.settings.hueDiversity).toBe('diverse');
    expect(
      parseRoute('#/aesthetic/fresh?gen=3&seed=x&hueDiversity=lots'),
    ).toMatchObject({ generator: { settings: { hueDiversity: 'profile' } } });
  });

  it('marks v1-era links that carry no version', () => {
    const route = parseRoute('#/aesthetic/fresh?seed=abc123');
    if (route.view !== 'detail') throw new Error('expected detail');
    expect(route.generator.linkVersion).toBeUndefined();
  });

  it('drops invalid setting values', () => {
    const route = parseRoute('#/aesthetic/fresh?gen=3&seed=x&chroma=loud');
    if (route.view !== 'detail') throw new Error('expected detail');
    expect(route.generator.settings.chroma).toBe('profile');
  });
});
