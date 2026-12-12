// Line widths by role, in px, from the project's "lines:" choice. See
// borders_decisions.md ("Roles").

/** Outline width for each choice. Emphasis is always 1px more. */
export const LINES = { thin: 1, bold: 2, heavy: 3 } as const;

export type Lines = keyof typeof LINES;

/** Dividers repeat, so they stay quiet whatever the outline. */
export const DIVIDER = 1;

/** WCAG 2.4.13 asks for at least 2px. Same for every project. */
export const FOCUS = 2;
export const FOCUS_OFFSET = 2;

export interface Widths {
  outline: number;
  emphasis: number;
  divider: number;
  focus: number;
  focusOffset: number;
}

export function widths(lines: Lines): Widths {
  const outline = LINES[lines];
  return {
    outline,
    emphasis: outline + 1,
    divider: DIVIDER,
    focus: FOCUS,
    focusOffset: FOCUS_OFFSET,
  };
}
