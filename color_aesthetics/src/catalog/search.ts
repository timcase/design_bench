// Search and filtering over the catalog. Pure functions, no DOM.
//
// Semantics:
//   - Search: every whitespace-separated token must appear somewhere in
//     the aesthetic's text (name, description, tags, family, and the
//     characteristic terms in both source and plain-language form).
//   - Filters: values selected within one characteristic are OR-ed;
//     different characteristics are AND-ed.
//   - A profile matches a characteristic filter when any of its
//     accepted values is selected. Profiles hold ranges, so "Low–medium"
//     chroma matches both "Low" and "Medium".
//   - Hue family filters use the base families a term maps to: "gold"
//     matches Yellow; "Multicolor" matches every hue. Selecting
//     "Neutral" matches profiles with a neutral or achromatic term.

import { aesthetics, getFamily } from '../data/catalog';
import { arcFor } from '../model/hues';
import { getProfile } from '../model/profile';
import { infoFor, labelFor, scales } from '../model/scales';
import type {
  Aesthetic,
  AestheticProfile,
  BaseHue,
  ChromaLevel,
  ContrastLevel,
  LightnessLevel,
  Temperature,
} from '../model/types';

export type HueFilterValue = BaseHue | 'neutral';

export interface CatalogFilters {
  families: string[];
  temperature: Temperature[];
  chroma: ChromaLevel[];
  lightness: LightnessLevel[];
  contrast: ContrastLevel[];
  hueFamily: HueFilterValue[];
}

export interface CatalogQuery {
  text: string;
  filters: CatalogFilters;
}

export const emptyFilters = (): CatalogFilters => ({
  families: [],
  temperature: [],
  chroma: [],
  lightness: [],
  contrast: [],
  hueFamily: [],
});

export function activeFilterCount(f: CatalogFilters): number {
  return Object.values(f).reduce((n, list) => n + list.length, 0);
}

/** Base hue families and neutral flag a profile covers. */
export function profileHueValues(p: AestheticProfile): HueFilterValue[] {
  const out: HueFilterValue[] = [...p.hueFamily.hues];
  if (p.hueFamily.entries.some((e) => e.kind === 'neutral')) {
    out.push('neutral');
  }
  return out;
}

export function searchText(a: Aesthetic, p: AestheticProfile): string {
  const parts: string[] = [
    a.name,
    a.description,
    ...a.tags,
    getFamily(a.familyId)?.name ?? '',
  ];
  for (const key of Object.keys(scales) as (keyof typeof scales)[]) {
    const c = p[key];
    parts.push(c.source);
    const name = infoFor(key).name;
    for (const v of c.accepted) parts.push(`${labelFor(key, v)} ${name}`);
  }
  parts.push(p.hueFamily.source);
  for (const h of p.hueFamily.hues) parts.push(arcFor(h).label);
  if (p.chroma.accentsOnly) parts.push('accents');
  return parts.join(' ').toLowerCase().replace(/[–-]/g, ' ');
}

function intersects<T>(selected: T[], values: readonly T[]): boolean {
  return selected.length === 0 || selected.some((v) => values.includes(v));
}

export function matches(
  a: Aesthetic,
  p: AestheticProfile,
  q: CatalogQuery,
): boolean {
  const f = q.filters;
  if (f.families.length && !f.families.includes(a.familyId)) return false;
  if (!intersects(f.temperature, p.temperature.accepted)) return false;
  if (!intersects(f.chroma, p.chroma.accepted)) return false;
  if (!intersects(f.lightness, p.lightness.accepted)) return false;
  if (!intersects(f.contrast, p.contrast.accepted)) return false;
  if (!intersects(f.hueFamily, profileHueValues(p))) return false;

  const tokens = q.text
    .toLowerCase()
    .replace(/[–-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = searchText(a, p);
  return tokens.every((t) => haystack.includes(t));
}

export function filterCatalog(
  q: CatalogQuery,
  list: Aesthetic[] = aesthetics,
): Aesthetic[] {
  return list.filter((a) => matches(a, getProfile(a.id), q));
}
