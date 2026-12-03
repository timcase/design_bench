// Builds one project: reads its typography scale, works out the
// spacing scale and writes dist/<name>/tokens.css.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tokensCss } from './css.ts';
import { parseTypeScale, type Project } from './project.ts';
import { buildScale, fmt, type RatioEnd, type Scale } from './scale.ts';

export interface BuildOptions {
  distDir: URL;
  typographyDir: URL;
}

export function buildProject(
  project: Project,
  opts: BuildOptions,
): { scale: Scale; notes: string[] } {
  const file = new URL(
    `projects/${project.typography}.yaml`,
    opts.typographyDir,
  );
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    throw new Error(
      `no typography project ${project.typography} ` +
        `(no projects/${project.typography}.yaml file)`,
    );
  }
  const scale = buildScale(project, parseTypeScale(text));

  const dir = new URL(`${project.name}/`, opts.distDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('tokens.css', dir), tokensCss(project, scale));

  const notes: string[] = [];
  const note = (where: string, r: RatioEnd) => {
    if (r.adjustedFrom === undefined) return;
    const how = r.value > r.adjustedFrom ? 'raised' : 'lowered';
    notes.push(
      `spacing ratio at ${where} ${how} from ${fmt(r.adjustedFrom)} ` +
        `to ${fmt(r.value)} (limits: 1.3–1.6, at least the type ratio)`,
    );
  };
  note('360px', scale.ratio.mobile);
  note('1240px', scale.ratio.desktop);
  return { scale, notes };
}
