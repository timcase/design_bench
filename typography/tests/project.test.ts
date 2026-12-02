import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ProjectError, parseProject, projectFiles } from '../src/project.ts';
import { ECO } from './helpers.ts';

describe('parseProject', () => {
  const p = parseProject('eco_critter', ECO);

  it('reads faces, scale and steps', () => {
    expect(p.faces).toEqual(['Bricolage Grotesque', 'Inter']);
    expect(p.monospace).toBeNull();
    expect(p.scale).toEqual({ base: 18, ratio: 1.5 });
    expect(p.mobile).toEqual({ base: 16, ratio: 1.25 });
    expect(p.steps).toEqual({ low: -1, high: 5 });
    expect(p.palette).toBe('playground');
  });

  it('reads tier, styles and checks', () => {
    expect(p.tier).toBe('default');
    expect(p.family.Body).toBe('Inter');
    expect(p.fallback.Inter).toBe('neo-grotesque');
    expect(p.styles['Label S']).toEqual({ step: -1, weight: 500 });
    expect(p.minimumOk).toBe(true);
    expect(p.static['Bricolage Grotesque']).toBe(false);
    expect(p.fakeItalic['Bricolage Grotesque']).toBe('blocked');
  });

  it('reads italic variants', () => {
    const q = parseProject('x', 'italic Caption: Body M\n');
    expect(q.italic.Caption).toBe('Body M');
  });

  it('reads overrides', () => {
    const q = parseProject(
      'x',
      [
        'numerals: tabular everywhere',
        'muted: Label M, Label S',
        'lineheight Body M: 1.6',
        'letterspacing Display L: -0.02',
        'bold: 600',
      ].join('\n'),
    );
    expect(q.overrides.numerals).toBe('everywhere');
    expect(q.overrides.muted).toEqual(['Label M', 'Label S']);
    expect(q.overrides.lineheight['Body M']).toBe(1.6);
    expect(q.overrides.letterspacing['Display L']).toBe(-0.02);
    expect(q.overrides.bold).toBe(600);
  });

  it('leaves unanswered decisions empty', () => {
    const q = parseProject('x', '# nothing\n\n');
    expect(q.palette).toBeNull();
    expect(q.monospace).toBeUndefined();
    expect(q.minimumOk).toBeUndefined();
    expect(q.faces).toEqual([]);
  });

  it('rejects an unknown style with its line number', () => {
    const run = () => parseProject('x', 'tier: default\nstyle Body Q: 0 400');
    expect(run).toThrow(ProjectError);
    try {
      run();
    } catch (e) {
      expect((e as ProjectError).line).toBe(2);
    }
  });

  it('rejects an unknown key by name', () => {
    expect(() => parseProject('x', 'colour: red')).toThrow(/colour/);
  });
});

describe('projectFiles', () => {
  it('finds *_typography files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'typo-'));
    writeFileSync(join(dir, 'eco_critter_typography'), ECO);
    writeFileSync(join(dir, 'notes.md'), '');
    const found = projectFiles(pathToFileURL(dir + '/'));
    expect(found.map((f) => f.name)).toEqual(['eco_critter']);
  });
});

describe('review fixes', () => {
  it('rejects empty numbers', () => {
    expect(() => parseProject('x', 'bold:')).toThrow(ProjectError);
    expect(() => parseProject('x', 'lineheight Body M:')).toThrow(
      ProjectError,
    );
  });

  it('rejects a zero base or ratio', () => {
    expect(() => parseProject('x', 'scale: 18px 0')).toThrow(ProjectError);
    expect(() => parseProject('x', 'scale mobile: 0px 1.2')).toThrow(
      ProjectError,
    );
  });

  it('rejects variant names that cannot be class names', () => {
    expect(() => parseProject('x', 'italic Pull Quote: Body M')).toThrow(
      ProjectError,
    );
  });
});
