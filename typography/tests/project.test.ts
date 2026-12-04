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

  it('reads a monospace face and its settings', () => {
    const q = parseProject(
      'x',
      'monospace:\n  Space Mono:\n    fallback: monospace-code\n',
    );
    expect(q.monospace).toBe('Space Mono');
    expect(q.faces).toEqual([]);
    expect(q.fallback['Space Mono']).toBe('monospace-code');
  });

  it('reads italic variants', () => {
    const q = parseProject('x', 'italics:\n  Caption: Body M\n');
    expect(q.italic.Caption).toBe('Body M');
  });

  it('reads project-wide overrides', () => {
    const q = parseProject('x', 'numerals: tabular everywhere\nbold: 600');
    expect(q.overrides.numerals).toBe('everywhere');
    expect(q.overrides.bold).toBe(600);
  });

  it("reads each style's step, weight and overrides", () => {
    const q = parseProject(
      'x',
      [
        'styles:',
        '  Display L:',
        '    step: +5',
        '    weight: 700',
        '    letterspacing: -0.02',
        '  Body M:',
        '    step: 0',
        '    weight: 400',
        '    lineheight: 1.6',
        '  Label M:',
        '    step: 0',
        '    weight: 500',
        '    muted: yes',
        '  Label S:',
        '    step: -1',
        '    weight: 500',
        '    muted: no',
        '  Body S:',
        '    step: -1',
        '    weight: 400',
      ].join('\n'),
    );
    expect(q.styles['Display L']).toEqual({ step: 5, weight: 700 });
    expect(q.styles['Body S']).toEqual({ step: -1, weight: 400 });
    expect(q.overrides.letterspacing).toEqual({ 'Display L': -0.02 });
    expect(q.overrides.lineheight).toEqual({ 'Body M': 1.6 });
    expect(q.overrides.muted).toEqual(['Label M']);
  });

  it('rejects a style on one line', () => {
    expect(() => parseProject('x', 'styles:\n  Body M: 0 400\n')).toThrow(
      /styles\.Body M: expected settings indented under the style/,
    );
  });

  it('rejects a style without its step or weight', () => {
    const run = () =>
      parseProject('x', 'styles:\n  Body M:\n    step: 0\n    muted: yes\n');
    expect(run).toThrow(/styles\.Body M\.weight: missing/);
  });

  it('rejects an unknown key under a style', () => {
    expect(() =>
      parseProject('x', 'styles:\n  Body M:\n    step: 0\n    size: 16\n'),
    ).toThrow(/styles\.Body M\.size: unknown key/);
  });

  it('points the old top-level overrides at styles', () => {
    for (const key of ['lineheight', 'letterspacing', 'muted']) {
      expect(() => parseProject('x', `${key}: {}`)).toThrow(
        new RegExp(`${key}: now set per style, under styles`),
      );
    }
  });
  it('takes yes and no as booleans too', () => {
    const q = parseProject('x', 'faces:\n  Inter:\n    static: true\n');
    expect(q.static.Inter).toBe(true);
  });

  it('leaves unanswered decisions empty', () => {
    const q = parseProject('x', '# nothing\n\n');
    expect(q.palette).toBeNull();
    expect(q.monospace).toBeNull();
    expect(q.minimumOk).toBeUndefined();
    expect(q.faces).toEqual([]);
  });

  it('rejects an unknown style with where it is', () => {
    const run = () =>
      parseProject(
        'x',
        'tier: default\nstyles:\n  Body Q:\n    step: 0\n    weight: 400\n',
      );
    expect(run).toThrow(ProjectError);
    try {
      run();
    } catch (e) {
      expect((e as ProjectError).path).toBe('styles.Body Q');
    }
  });

  it('rejects an unknown key by name', () => {
    expect(() => parseProject('x', 'colour: red')).toThrow(/colour/);
    expect(() =>
      parseProject('x', 'faces:\n  Inter:\n    fallbak: neo-grotesque\n'),
    ).toThrow(/faces\.Inter\.fallbak/);
  });

  it('rejects more than one monospace face', () => {
    expect(() =>
      parseProject('x', 'monospace:\n  A:\n    fallback: x\n  B:\n'),
    ).toThrow(/none or one face/);
  });

  it('reports YAML syntax errors', () => {
    expect(() => parseProject('x', 'styles:\n  Body M: [0 400\n')).toThrow(
      ProjectError,
    );
  });
});

describe('projectFiles', () => {
  it('finds *.yaml files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'typo-'));
    writeFileSync(join(dir, 'eco_critter.yaml'), ECO);
    writeFileSync(join(dir, 'notes.md'), '');
    const found = projectFiles(pathToFileURL(dir + '/'));
    expect(found.map((f) => f.name)).toEqual(['eco_critter']);
  });
});

describe('review fixes', () => {
  it('rejects empty numbers', () => {
    expect(() => parseProject('x', 'bold: ""')).toThrow(ProjectError);
    expect(() =>
      parseProject('x', 'styles:\n  Body M:\n    step: 0\n    weight: ""\n'),
    ).toThrow(ProjectError);
  });

  it('rejects a zero base or ratio', () => {
    expect(() => parseProject('x', 'scale: 18px 0')).toThrow(ProjectError);
    expect(() => parseProject('x', 'scale mobile: 0px 1.2')).toThrow(
      ProjectError,
    );
  });

  it('rejects variant names that cannot be class names', () => {
    expect(() => parseProject('x', 'italics:\n  Pull Quote: Body M\n')).toThrow(
      ProjectError,
    );
  });
});
