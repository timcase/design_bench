// The one place a tool is registered: what it reads, which CSS files it
// writes (in page link order) and how to build it.

import {
  type ProjectDirs, type ToolName, cacheDir, readConfig,
} from '../../core/src/project.ts';
import { buildProject as borders } from '../../atoms/borders/src/build.ts';
import { parseProject as parseBorders }
  from '../../atoms/borders/src/project.ts';
import { buildColor } from '../../atoms/color/src/build.ts';
import { buildProject as elevation } from '../../atoms/elevation/src/build.ts';
import { parseProject as parseElevation }
  from '../../atoms/elevation/src/project.ts';
import { buildProject as icons } from '../../atoms/icons/src/build.ts';
import { parseProject as parseIcons } from '../../atoms/icons/src/project.ts';
import { defaultDirs, Sources } from '../../atoms/icons/src/sources.ts';
import { buildProject as imagery } from '../../atoms/imagery/src/build.ts';
import { parseProject as parseImagery }
  from '../../atoms/imagery/src/project.ts';
import { buildProject as layout } from '../../atoms/layout/src/build.ts';
import { parseProject as parseLayout } from '../../atoms/layout/src/project.ts';
import { buildProject as motion } from '../../atoms/motion/src/build.ts';
import { parseProject as parseMotion } from '../../atoms/motion/src/project.ts';
import { buildProject as radius } from '../../atoms/radius/src/build.ts';
import { parseProject as parseRadius } from '../../atoms/radius/src/project.ts';
import { buildProject as sizing } from '../../atoms/sizing/src/build.ts';
import { parseProject as parseSizing } from '../../atoms/sizing/src/project.ts';
import { buildProject as spacing } from '../../atoms/spacing/src/build.ts';
import { parseProject as parseSpacing }
  from '../../atoms/spacing/src/project.ts';
import { buildProject as typography }
  from '../../atoms/typography/src/build.ts';
import { parseProject as parseTypography }
  from '../../atoms/typography/src/project.ts';

export interface Tool {
  name: ToolName;
  /** Tools whose configs or outputs this one depends on. */
  reads: ToolName[];
  /** site/stylesheets/<tool>/ files, in the order the page links them. */
  css: string[];
  /** css files that link before every other tool's (fonts.css). */
  cssFirst?: string[];
  /** Builds into site/stylesheets/; resolves to notes and warnings to print. */
  build(dirs: ProjectDirs): Promise<string[]>;
}

const text = (d: ProjectDirs, t: ToolName) => readConfig(d.configDir, t);

let sources: Sources | undefined;

export const REGISTRY: Tool[] = [
  {
    name: 'color',
    reads: [],
    css: ['tokens.css', 'semantic.css'],
    async build(d) {
      const { warnings, notes } = buildColor(d, {
        minimums: process.env.STATUS_MINIMUMS !== 'off',
      });
      return [...warnings, ...notes];
    },
  },
  {
    name: 'typography',
    reads: ['color'],
    css: ['fonts.css', 'tokens.css', 'semantic.css', 'base.css'],
    cssFirst: ['fonts.css'],
    async build(d) {
      const p = parseTypography(d.name, text(d, 'typography'));
      const { warnings } = await typography(p, d, {
        cacheDir: cacheDir('fonts'),
      });
      return warnings;
    },
  },
  {
    name: 'spacing',
    reads: ['typography'],
    css: ['tokens.css'],
    async build(d) {
      return spacing(parseSpacing(d.name, text(d, 'spacing')), d).notes;
    },
  },
  {
    name: 'sizing',
    reads: ['typography'],
    css: ['tokens.css'],
    async build(d) {
      sizing(parseSizing(d.name, text(d, 'sizing')), d);
      return [];
    },
  },
  {
    name: 'radius',
    reads: ['sizing', 'typography'],
    css: ['tokens.css'],
    async build(d) {
      radius(parseRadius(d.name, text(d, 'radius')), d);
      return [];
    },
  },
  {
    name: 'borders',
    reads: [],
    css: ['tokens.css'],
    async build(d) {
      borders(parseBorders(d.name, text(d, 'borders')), d);
      return [];
    },
  },
  {
    name: 'elevation',
    reads: ['borders'],
    css: ['tokens.css'],
    async build(d) {
      return elevation(parseElevation(d.name, text(d, 'elevation')), d)
        .warnings;
    },
  },
  {
    name: 'motion',
    reads: [],
    css: ['tokens.css'],
    async build(d) {
      motion(parseMotion(d.name, text(d, 'motion')), d);
      return [];
    },
  },
  {
    name: 'icons',
    reads: ['borders'],
    css: ['tokens.css', 'icons.css'],
    async build(d) {
      sources ??= new Sources(defaultDirs());
      const p = parseIcons(d.name, text(d, 'icons'));
      const out = await icons(p, d, sources);
      return [
        `${out.family.name}, ${out.style.label} (lines: ${out.lines}), ` +
          `${out.count} icons` + (out.redraw ? ', strokes redrawn' : ''),
        ...out.warnings,
      ];
    },
  },
  {
    name: 'imagery',
    reads: ['color', 'borders', 'elevation'],
    css: ['tokens.css', 'imagery.css'],
    async build(d) {
      return imagery(parseImagery(d.name, text(d, 'imagery')), d).warnings;
    },
  },
  {
    name: 'layout',
    reads: [],
    css: ['tokens.css', 'layout.css'],
    async build(d) {
      layout(parseLayout(d.name, text(d, 'layout')), d);
      return [];
    },
  },
];

/**
 * Every CSS file as `<tool>/<file>` in the order the system page links
 * them: each tool's `cssFirst` files, then the rest in registry order.
 */
export function cssOrder(tools: Tool[] = REGISTRY): string[] {
  const path = (t: Tool, f: string) => `${t.name}/${f}`;
  const first = tools.flatMap((t) => (t.cssFirst ?? []).map((f) => path(t, f)));
  const rest = tools.flatMap((t) => t.css
    .filter((f) => !(t.cssFirst ?? []).includes(f))
    .map((f) => path(t, f)));
  return [...first, ...rest];
}
