// Writes every palette from the evaluation sample (same seeds and
// counts as evaluate.ts) to JSON, so generator versions can be compared
// palette by palette. The v1 snapshot in docs/baseline/ was written by
// the version-1 form of this script and is kept unchanged.
//
//   npx vite-node scripts/snapshot.ts -- <label>

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { aesthetics } from '../src/data/catalog';
import { generateCandidates } from '../src/generator/generate';
import { defaultSettings, roleHexes } from '../src/generator/types';
import { getGenerationProfile } from '../src/model/profile';

const label = process.argv.at(-1) ?? 'current';
export const SEEDS = Array.from({ length: 12 }, (_, i) => `eval-${i + 1}`);

const data = aesthetics.map((a) => ({
  id: a.id,
  reference: a.palette,
  sets: SEEDS.map((seed) => ({
    seed,
    candidates: generateCandidates(
      getGenerationProfile(a.id),
      defaultSettings,
      seed,
    ).map((c) => ({
      version: c.version,
      roles: roleHexes(c),
      colors: c.colors.map((s) => s.hex),
      resolved: c.resolved,
      conformance: Object.fromEntries(
        c.conformance.map((r) => [r.key, [r.target, r.measured, r.status]]),
      ),
      notes: c.notes,
    })),
  })),
}));

const path = resolve(__dirname, `../docs/baseline/${label}-palettes.json`);
writeFileSync(path, JSON.stringify(data));
console.log(`Wrote ${path}`);
