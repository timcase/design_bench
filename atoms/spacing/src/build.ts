// Builds one project: reads its typography scale, works out the
// spacing scale and writes site/stylesheets/spacing/tokens.css.

import { writeFileSync } from 'node:fs';
import {
  type ProjectDirs, readConfig, toolOut,
} from '../../../core/src/project.ts';
import { tokensCss } from './css.ts';
import { parseTypeScale, type Project } from './project.ts';
import { buildScale, fmt, type RatioEnd, type Scale } from './scale.ts';

export function buildProject(
  project: Project,
  dirs: ProjectDirs,
): { scale: Scale; notes: string[] } {
  const typography = readConfig(dirs.configDir, 'typography');
  const scale = buildScale(project, parseTypeScale(typography));
  const out = toolOut(dirs, 'spacing');
  writeFileSync(new URL('tokens.css', out), tokensCss(project, scale));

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
