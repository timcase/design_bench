import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { aesthetics, families } from '../src/data/catalog';

type SourceItem = [string, string, string[], string[]];
type SourceFamily = { name: string; items: SourceItem[] };

/** Reads the catalog literal embedded in the original reference HTML. */
function loadReferenceCatalog(): SourceFamily[] {
  const html = readFileSync(
    resolve(__dirname, '../color-aesthetics.html'),
    'utf8',
  );
  const start = html.indexOf('const families=[');
  const end = html.indexOf('];', start);
  const literal = html.slice(start + 'const families='.length, end + 1);
  // The literal is plain array/object/string data from a local file.
  return new Function(`return ${literal}`)() as SourceFamily[];
}

const reference = loadReferenceCatalog();

describe('catalog', () => {
  it('contains all 28 aesthetics, numbered 1–28', () => {
    expect(aesthetics).toHaveLength(28);
    expect(aesthetics.map((a) => a.number)).toEqual(
      Array.from({ length: 28 }, (_, i) => i + 1),
    );
    expect(new Set(aesthetics.map((a) => a.id)).size).toBe(28);
  });

  it('has the seven original families with four aesthetics each', () => {
    expect(families.map((f) => f.name)).toEqual(reference.map((f) => f.name));
    for (const f of families) {
      expect(aesthetics.filter((a) => a.familyId === f.id)).toHaveLength(4);
    }
  });

  it('assigns every aesthetic to its original family', () => {
    reference.forEach((rf, fi) => {
      const ours = aesthetics.filter((a) => a.familyId === families[fi].id);
      expect(ours.map((a) => a.name)).toEqual(rf.items.map((it) => it[0]));
    });
  });

  it('preserves names, descriptions, palettes and tags verbatim', () => {
    const flat = reference.flatMap((f) => f.items);
    flat.forEach(([name, description, palette, tags], i) => {
      const a = aesthetics[i];
      expect(a.name).toBe(name);
      expect(a.description).toBe(description);
      expect(a.palette).toEqual(palette);
      expect(a.tags).toEqual(tags);
    });
  });

  it('uses valid hex colors in every representative palette', () => {
    for (const a of aesthetics) {
      expect(a.palette.length).toBeGreaterThanOrEqual(4);
      for (const hex of a.palette) expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('gives every aesthetic a recognizability statement', () => {
    for (const a of aesthetics) expect(a.signature.length).toBeGreaterThan(20);
  });
});
