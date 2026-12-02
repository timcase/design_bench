// Client-side state and hash routing. Catalog search and filters live in
// memory so returning from a detail view restores them. Generator
// settings and seed live in the URL so a palette can be reproduced.

import {
  emptyFilters,
  type CatalogFilters,
  type CatalogQuery,
} from '../catalog/search';
import {
  defaultSettings,
  GENERATOR_VERSION,
  type GenerationSettings,
} from '../generator/types';
import { baseHues } from '../model/hues';
import { scales } from '../model/scales';

export const catalogState: CatalogQuery & { scrollY: number } = {
  text: '',
  filters: emptyFilters(),
  scrollY: 0,
};

export function resetFilters(): void {
  catalogState.filters = emptyFilters();
}

export type FilterKey = keyof CatalogFilters;

export interface GeneratorState {
  settings: GenerationSettings;
  seed: string | null;
  selected: number;
  /** Generator version named in the URL; undefined for v1-era links. */
  linkVersion?: number;
}

export type PreviewMode = 'compare' | 'single';
export type PreviewDevice = 'desktop' | 'mobile';

export type Route =
  | { view: 'catalog' }
  | { view: 'detail'; id: string; generator: GeneratorState }
  | {
      view: 'preview';
      id: string;
      generator: GeneratorState;
      mode: PreviewMode;
      device: PreviewDevice;
    };

const settingKeys = Object.keys(
  defaultSettings,
) as (keyof GenerationSettings)[];

function validSetting(key: keyof GenerationSettings, v: string): boolean {
  if (v === 'profile') return true;
  if (key === 'dominantHue') return (baseHues as string[]).includes(v);
  return scales[key].some((s) => s.value === v);
}

export function parseRoute(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'aesthetic' && parts[1]) {
    const params = new URLSearchParams(query);
    const generator = parseGenerator(params);
    const id = decodeURIComponent(parts[1]);
    if (parts[2] === 'preview') {
      return {
        view: 'preview',
        id,
        generator,
        mode: params.get('mode') === 'single' ? 'single' : 'compare',
        device: params.get('device') === 'mobile' ? 'mobile' : 'desktop',
      };
    }
    return { view: 'detail', id, generator };
  }
  return { view: 'catalog' };
}

function parseGenerator(params: URLSearchParams): GeneratorState {
  const settings = { ...defaultSettings } as Record<string, string>;
  for (const k of settingKeys) {
    const v = params.get(k);
    if (v && validSetting(k, v)) settings[k] = v;
  }
  const pick = Number(params.get('pick') ?? 0) || 0;
  return {
    settings: settings as unknown as GenerationSettings,
    seed: params.get('seed'),
    selected: pick >= 0 && pick < 4 ? pick : 0,
    linkVersion: params.has('gen') ? Number(params.get('gen')) : undefined,
  };
}

export function detailHash(id: string, g?: GeneratorState): string {
  const base = `#/aesthetic/${encodeURIComponent(id)}`;
  if (!g || !g.seed) return base;
  return `${base}?${generatorParams(g).toString()}`;
}

/**
 * Website preview for the same aesthetic, seed, settings and pick. The
 * generator parameters are written exactly as for the detail view, so
 * moving between the two never loses state.
 */
export function previewHash(
  id: string,
  g: GeneratorState,
  mode: PreviewMode,
  device: PreviewDevice = 'desktop',
): string {
  const params = generatorParams(g);
  params.set('mode', mode);
  if (device !== 'desktop') params.set('device', device);
  return `#/aesthetic/${encodeURIComponent(id)}/preview?${params.toString()}`;
}

function generatorParams(g: GeneratorState): URLSearchParams {
  const params = new URLSearchParams();
  if (!g.seed) return params;
  params.set('gen', String(GENERATOR_VERSION));
  params.set('seed', g.seed);
  for (const k of settingKeys) {
    if (g.settings[k] !== 'profile') params.set(k, g.settings[k]);
  }
  if (g.selected) params.set('pick', String(g.selected));
  return params;
}

/** Updates the URL without adding a history entry. */
export function replaceHash(hash: string): void {
  if (location.hash !== hash) history.replaceState(null, '', hash);
}
