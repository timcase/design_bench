// Builds structured AestheticProfiles from the verbatim table cells.
//
// Term grammar used by the reference tables:
//   "A–B"   an en-dash range on an ordinal axis; every value between
//           A and B is accepted. Off-axis values (temperature "mixed",
//           lightness "mixed") are accepted as listed.
//   "A / B" alternatives; each is accepted.
//   "A, B"  a list (hue family only).
// Qualifiers: chroma "... accents" sets accentsOnly; contrast "... tonal"
// sets tonal. The first-listed term is the preferred (default) value.

import {
  defaultComposition,
  GENERATION_PROFILE_VERSION,
  normalized,
  type NormalizedEntry,
} from '../data/normalizedProfiles';
import { profileData, type ProfileData } from '../data/profiles';
import { hueVocabulary } from './hues';
import { ordinalAxes, scales, treatmentScale, type ScaleKey } from './scales';
import type {
  AestheticProfile,
  BaseHue,
  Characteristic,
  CompositionWeights,
  GenerationProfile,
  HueFamilyCharacteristic,
  PaletteRole,
  Treatment,
  HueFamilyEntry,
} from './types';

const termAliases: Record<string, string> = {
  'very low': 'very-low',
  'very high': 'very-high',
};

function normalizeTerm(raw: string): string {
  const t = raw.trim().toLowerCase();
  return termAliases[t] ?? t;
}

/** Parses an ordinal or categorical cell into accepted values. */
export function parseScaleTerm(
  key: ScaleKey,
  source: string,
): { accepted: string[]; preferred: string } {
  const valid = new Set(scales[key].map((v) => v.value));
  const axis = ordinalAxes[key];
  const accepted: string[] = [];
  const add = (v: string) => {
    if (!valid.has(v)) {
      throw new Error(`Unknown ${key} term "${v}" in "${source}"`);
    }
    if (!accepted.includes(v)) accepted.push(v);
  };

  for (const alt of source.split('/')) {
    const parts = alt.split('–').map(normalizeTerm);
    if (parts.length === 1) {
      add(parts[0]);
    } else if (parts.length === 2) {
      const [a, b] = parts;
      const ia = axis?.indexOf(a) ?? -1;
      const ib = axis?.indexOf(b) ?? -1;
      if (axis && ia >= 0 && ib >= 0) {
        const [lo, hi] = ia <= ib ? [ia, ib] : [ib, ia];
        // Keep the first-listed endpoint first so it stays preferred.
        add(a);
        for (let i = lo; i <= hi; i++) add(axis[i]);
      } else {
        add(a);
        add(b);
      }
    } else {
      throw new Error(`Cannot parse ${key} "${source}"`);
    }
  }
  return { accepted, preferred: accepted[0] };
}

function characteristic<T extends string>(
  key: ScaleKey,
  source: string,
  override?: string,
): Characteristic<T> {
  const { accepted, preferred } = parseScaleTerm(key, source);
  if (override !== undefined && !accepted.includes(override)) {
    throw new Error(`Preferred ${key} "${override}" is not accepted`);
  }
  return {
    source,
    accepted: accepted as T[],
    preferred: (override ?? preferred) as T,
  };
}

export function parseHueFamily(source: string): HueFamilyCharacteristic {
  const entries: HueFamilyEntry[] = source.split(',').map((raw) => {
    const term = raw.trim().toLowerCase();
    const template = hueVocabulary[term];
    if (!template) throw new Error(`Unknown hue term "${term}"`);
    return { term, ...template, hues: [...template.hues] };
  });
  const hues: BaseHue[] = [];
  for (const e of entries) {
    for (const h of e.hues) if (!hues.includes(h)) hues.push(h);
  }
  return { source, entries, hues, achromaticOnly: hues.length === 0 };
}

export function buildProfile(data: ProfileData): AestheticProfile {
  const s = data.source;
  const p = data.preferred ?? {};
  const chromaSource = s.chroma.replace(/\s+accents$/i, '');
  const contrastSource = s.contrast.replace(/\s+tonal$/i, '');
  const chroma = characteristic<AestheticProfile['chroma']['preferred']>(
    'chroma',
    chromaSource,
    p.chroma,
  );
  const contrast = characteristic<AestheticProfile['contrast']['preferred']>(
    'contrast',
    contrastSource,
    p.contrast,
  );

  return {
    aestheticId: data.aestheticId,
    temperature: characteristic('temperature', s.temperature, p.temperature),
    chroma: {
      ...chroma,
      source: s.chroma,
      accentsOnly: chromaSource !== s.chroma,
    },
    lightness: characteristic('lightness', s.lightness, p.lightness),
    hueFamily: parseHueFamily(s.hueFamily),
    contrast: {
      ...contrast,
      source: s.contrast,
      tonal: contrastSource !== s.contrast,
    },
    hueDiversity: characteristic(
      'hueDiversity',
      s.hueDiversity,
      p.hueDiversity,
    ),
    hueHarmony: characteristic('hueHarmony', s.hueHarmony, p.hueHarmony),
    neutralDominance: characteristic(
      'neutralDominance',
      s.neutralDominance,
      p.neutralDominance,
    ),
    accentStrategy: characteristic(
      'accentStrategy',
      s.accentStrategy,
      p.accentStrategy,
    ),
  };
}

export const profiles: AestheticProfile[] = profileData.map(buildProfile);

export function getProfile(aestheticId: string): AestheticProfile {
  const p = profiles.find((x) => x.aestheticId === aestheticId);
  if (!p) throw new Error(`No profile for ${aestheticId}`);
  return p;
}

// ---------------------------------------------------------------------
// Generation profiles (version 2)
// ---------------------------------------------------------------------

function parseTreatment(source: string): Characteristic<Treatment> {
  const valid = treatmentScale.map((t) => t.value) as string[];
  const accepted = source.split('/').map(normalizeTerm);
  for (const t of accepted) {
    if (!valid.includes(t)) {
      throw new Error(`Unknown treatment "${t}" in "${source}"`);
    }
  }
  return {
    source,
    accepted: accepted as Treatment[],
    preferred: accepted[0] as Treatment,
  };
}

/** Normalizes composition weights so they sum to 1. */
export function buildComposition(
  overrides?: Partial<Record<PaletteRole, number>>,
): CompositionWeights {
  const merged = { ...defaultComposition, ...(overrides ?? {}) };
  const roles = Object.keys(defaultComposition) as PaletteRole[];
  const total = roles.reduce((s, r) => s + merged[r], 0);
  return Object.fromEntries(
    roles.map((r) => [r, merged[r] / total]),
  ) as CompositionWeights;
}

export function buildGenerationProfile(
  data: ProfileData,
  entry: NormalizedEntry,
): GenerationProfile {
  const corrections = entry.corrections ?? [];
  const source = { ...data.source };
  for (const c of corrections) {
    if (source[c.characteristic] !== c.source) {
      throw new Error(
        `Correction for ${data.aestheticId}.${c.characteristic} expects ` +
          `"${c.source}" but the source is "${source[c.characteristic]}"`,
      );
    }
    source[c.characteristic] = c.normalized;
  }
  const base = buildProfile({ ...data, source });
  const { rationale: _r, ...weights } = entry.composition ?? {
    rationale: '',
  };
  void _r;
  return {
    ...base,
    version: GENERATION_PROFILE_VERSION,
    treatment: parseTreatment(entry.treatment),
    treatmentRationale: entry.treatmentRationale,
    fieldColor: entry.fieldColor?.value ?? 'soft',
    fieldColorRationale:
      entry.fieldColor?.rationale ??
      'Default: soft colored fields keep large areas calm.',
    composition: buildComposition(weights),
    corrections,
  };
}

export const generationProfiles: GenerationProfile[] = profileData.map((d) => {
  const entry = normalized[d.aestheticId];
  if (!entry) throw new Error(`No normalized entry for ${d.aestheticId}`);
  return buildGenerationProfile(d, entry);
});

export function getGenerationProfile(aestheticId: string): GenerationProfile {
  const p = generationProfiles.find((x) => x.aestheticId === aestheticId);
  if (!p) throw new Error(`No generation profile for ${aestheticId}`);
  return p;
}
