// What each level looks like for each depth. See elevation_decisions.md
// ("Depth", "Hard shadows" and "Decided for you").

export const DEPTHS = ['outlined', 'filled', 'soft', 'hard'] as const;
export type Depth = (typeof DEPTHS)[number];

export const HARD_SHADOWS = ['down', 'diagonal'] as const;
export type HardShadows = (typeof HARD_SHADOWS)[number];

/** A shadow that draws nothing. Never "none": tokens must stay valid
 *  in a list with an inset selected border. */
export const FLAT = '0 0 #0000';

/** One fixed soft ramp for every project: an ambient layer that hugs
 *  the edge and a key layer that falls straight down, blur twice the
 *  drop. Index 1 to 4. */
const SOFT: [number, number, number][] = [
  // [ambient blur, key drop, key blur]
  [0, 0, 0],
  [1, 1, 3],
  [2, 3, 6],
  [4, 8, 16],
  [8, 16, 32],
];

export function soft(step: 1 | 2 | 3 | 4): string {
  const [amb, drop, blur] = SOFT[step];
  return (
    `0 0 ${amb}px var(--shadow-ambient), ` +
    `0 ${drop}px ${blur}px var(--shadow-key)`
  );
}

/** Hard offsets follow the border width, so shadows and lines look
 *  drawn with the same pen: resting is the outline plus 2px, raised
 *  half as much again, overlay double. */
export function hardOffsets(outline: number): {
  resting: number;
  raised: number;
  overlay: number;
} {
  const resting = outline + 2;
  return {
    resting,
    raised: Math.round(resting * 1.5),
    overlay: resting * 2,
  };
}

function hard(offset: number, dir: HardShadows): string {
  const x = dir === 'diagonal' ? offset : 0;
  return `${px(x)} ${offset}px 0 0 var(--shadow-ink)`;
}

const px = (n: number) => (n === 0 ? '0' : `${n}px`);

export interface Level {
  surface: string;
  border?: string;
  shadow: string;
  shift?: string;
}

export interface Levels {
  resting: Level;
  /** A selected resting card: listed after its inset border. */
  selected: Level;
  raised: Level;
  pressed: Level;
  floating: Level;
  overlay: Level;
}

const PAGE = 'var(--background)';
const UP_1 = 'light-dark(var(--background), var(--surface-1))';
const UP_2 = 'light-dark(var(--background), var(--surface-2))';

export function levels(
  depth: Depth,
  dir: HardShadows,
  outline: number,
): Levels {
  const floating: Level = {
    surface: UP_1,
    border: 'var(--border)',
    shadow: soft(3),
  };
  const overlay: Level = {
    surface: UP_2,
    border: 'var(--border)',
    shadow: soft(4),
  };

  if (depth === 'hard') {
    const o = hardOffsets(outline);
    const lift = o.raised - o.resting;
    const x = (n: number) => px(dir === 'diagonal' ? n : 0);
    const ink = 'var(--shadow-ink)';
    return {
      resting: { surface: PAGE, border: ink, shadow: hard(o.resting, dir) },
      // A selected card stays raised: under a coloured outline a
      // resting ledge reads as a stray line, and the card looks flat.
      selected: {
        surface: PAGE,
        shadow: hard(o.raised, dir),
        shift: `${x(-lift)} ${px(-lift)}`,
      },
      raised: {
        surface: UP_1,
        shadow: hard(o.raised, dir),
        shift: `${x(-lift)} ${px(-lift)}`,
      },
      pressed: {
        surface: PAGE,
        shadow: FLAT,
        shift: `${x(o.resting)} ${px(o.resting)}`,
      },
      floating: { surface: UP_1, border: ink, shadow: hard(o.raised, dir) },
      overlay: { surface: UP_2, border: ink, shadow: hard(o.overlay, dir) },
    };
  }

  const resting: Record<Exclude<Depth, 'hard'>, Level> = {
    outlined: { surface: PAGE, border: 'var(--border)', shadow: FLAT },
    filled: { surface: 'var(--surface-1)', border: 'transparent',
      shadow: FLAT },
    soft: { surface: UP_1, border: 'transparent', shadow: soft(1) },
  };
  const raised: Record<Exclude<Depth, 'hard'>, Level> = {
    outlined: { surface: UP_1, shadow: soft(2), shift: '0 0' },
    filled: { surface: 'var(--surface-2)', shadow: soft(2), shift: '0 0' },
    soft: { surface: UP_2, shadow: soft(3), shift: '0 -1px' },
  };
  const rest = resting[depth];
  return {
    resting: rest,
    selected: { surface: rest.surface, shadow: rest.shadow, shift: '0 0' },
    raised: raised[depth],
    pressed: { surface: rest.surface, shadow: rest.shadow, shift: '0 0' },
    floating,
    overlay,
  };
}
