import { describe, expect, it } from 'vitest';
import { parseProject } from '../src/project.ts';
import { MissingDecisionError, resolveSystem } from '../src/system.ts';
import { ECO, ECO_FACTS, facts } from './helpers.ts';

const eco = (text = ECO) => parseProject('eco_critter', text);
const without = (key: string) =>
  ECO.split('\n')
    .filter((l) => !l.startsWith(key))
    .join('\n');

/** The problems resolveSystem reports for a project. */
function problems(text: string, f = ECO_FACTS): string[] {
  try {
    resolveSystem(eco(text), f);
  } catch (e) {
    if (e instanceof MissingDecisionError) return e.missing;
    throw e;
  }
  return [];
}

describe('resolveSystem on Eco-Critter', () => {
  const s = resolveSystem(eco(), ECO_FACTS);
  const face = (name: string) => s.faces.find((f) => f.family === name)!;

  it('derives weights from the styles plus bold', () => {
    expect(face('Inter').weights).toEqual([400, 500, 700]);
    expect(face('Bricolage Grotesque').weights).toEqual([400, 700]);
  });

  it('sets line heights by family', () => {
    expect(s.lineHeights).toEqual([1.1, 1.2, 1.4, 1.5]);
    const display = s.styles.find((x) => x.name === 'Display L')!;
    expect(display.lineHeight).toBe(1.1);
  });

  it('reports the smallest used size', () => {
    expect(s.smallest.mobile).toBeCloseTo(12.8, 2);
    expect(s.smallest.desktop).toBeCloseTo(12, 2);
  });

  it('answers the font checks from the file', () => {
    expect(face('Bricolage Grotesque').static).toBe(false);
    expect(face('Bricolage Grotesque').italic).toBe('blocked');
    expect(face('Inter').italic).toBe('real');
    expect(face('Inter').token).toBe('--font-neo-grotesque');
  });

  it('uses tabular figures in data contexts by default', () => {
    expect(s.numerals).toBe('data');
    const t = resolveSystem(
      eco(ECO + 'numerals: tabular everywhere\n'),
      ECO_FACTS,
    );
    expect(t.numerals).toBe('everywhere');
  });
});

describe('missing decisions', () => {
  it('asks for the static check when a face uses two weights', () => {
    expect(problems(without('static Bricolage'))).toEqual([
      expect.stringContaining('static Bricolage Grotesque'),
    ]);
  });

  it('asks for the fake italic check for a face without italics', () => {
    expect(problems(without('fake italic'))).toEqual([
      expect.stringContaining('fake italic Bricolage Grotesque'),
    ]);
  });

  it('asks for every style in the tier', () => {
    expect(problems(without('style Label S'))).toEqual([
      expect.stringContaining('style Label S'),
    ]);
  });

  it('rejects a style outside the tier', () => {
    expect(problems(ECO + 'style Title M: 1 500\n')).toEqual([
      expect.stringContaining('Title M'),
    ]);
  });

  it('rejects an italic variant whose face cannot render italics', () => {
    expect(problems(ECO + 'italic Caption: Headline S\n')).toEqual([
      expect.stringContaining('Caption'),
    ]);
  });

  it('asks to confirm the minimum size', () => {
    expect(problems(without('minimum size'))).toEqual([
      expect.stringContaining('minimum size'),
    ]);
  });

  it('asks which face a family uses when there are two faces', () => {
    expect(problems(without('family Body'))).toEqual([
      expect.stringContaining('family Body'),
    ]);
  });

  it('reports every missing decision at once', () => {
    const text = without('minimum size')
      .split('\n')
      .filter((l) => !l.startsWith('tier'))
      .join('\n');
    expect(problems(text).length).toBeGreaterThanOrEqual(2);
  });

  it('rejects two faces in the same fallback category', () => {
    const text = ECO.replace(
      'fallback Bricolage Grotesque: rounded-sans',
      'fallback Bricolage Grotesque: neo-grotesque',
    );
    expect(problems(text)).toEqual([
      expect.stringMatching(/Bricolage Grotesque.*Inter|Inter.*Bricolage/),
    ]);
  });

  it('rejects a weight the face cannot provide', () => {
    const f = new Map(ECO_FACTS);
    f.set(
      'Inter',
      facts('Inter', { axes: { wght: { min: 300, max: 800 } }, italic: true }),
    );
    const text = ECO.replace('style Body M: 0 400', 'style Body M: 0 900');
    expect(problems(text, f)).toEqual([
      expect.stringMatching(/Body M.*Inter.*300.*800/),
    ]);
  });
});

describe('review fixes', () => {
  const ONE_FACE = `face: Inter
monospace: none
fallback Inter: neo-grotesque
scale: 16px 1.2
scale mobile: 16px 1.125
steps: -2 +3
tier: minimum
style Headline L: +3 700
style Headline M: +2 600
style Body M: 0 400
style Body S: -1 400
style Label M: 0 500
minimum size: ok
`;
  const oneFace = (extra: string) => {
    try {
      resolveSystem(parseProject('x', ONE_FACE + extra), ECO_FACTS);
    } catch (e) {
      if (e instanceof MissingDecisionError) return e.missing;
      throw e;
    }
    return [];
  };

  it('rejects a bold weight the body face cannot provide', () => {
    const f = new Map(ECO_FACTS);
    f.set(
      'Inter',
      facts('Inter', { axes: { wght: { min: 300, max: 800 } }, italic: true }),
    );
    expect(problems(ECO + 'bold: 900\n', f)).toEqual([
      expect.stringMatching(/bold.*Inter.*300-800/),
    ]);
  });

  it('reports font checks alongside unrelated missing decisions', () => {
    const text = without('minimum size')
      .split('\n')
      .filter((l) => !l.startsWith('static Bricolage'))
      .join('\n');
    expect(problems(text)).toEqual([
      expect.stringContaining('minimum size'),
      expect.stringContaining('static Bricolage Grotesque'),
    ]);
  });

  it('rejects a family line naming an unknown face with one face', () => {
    expect(oneFace('family Body: Intr\n')).toEqual([
      expect.stringContaining('family Body'),
    ]);
  });

  it('keeps the only face as the body face', () => {
    expect(oneFace('family Body: Space Mono\n')).toEqual([
      expect.stringContaining('family Body'),
    ]);
  });
});
