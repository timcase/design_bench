// The motion values each setting picks, and the fixed rules every
// project shares. See motion_decisions.md for why.

export const MOTIONS = ['subtle', 'expressive'] as const;
export type Motion = (typeof MOTIONS)[number];

/** Exits take two thirds of the entrance, for every project. */
export const EXIT = 2 / 3;

/** Under prefers-reduced-motion every fade takes this long. */
export const REDUCED_MS = 100;

/** Curves shared by every project. */
export const EASE_EXIT = 'cubic-bezier(.4, 0, 1, 1)';
export const EASE_MOVE = 'cubic-bezier(.4, 0, .2, 1)';

export interface Setting {
  /** Role durations in ms: hover and press, menus, dialogs. */
  fast: number;
  mid: number;
  slow: number;
  /** Entrances: opacity, and movement unless pop says otherwise. */
  easeEnter: string;
  /** A spring for entrance movement, or none. */
  spring?: { stiffness: number; damping: number };
  /** px that menus and popovers travel; toasts and dialogs go twice. */
  distance: number;
  /** Scale that entrances grow from. */
  scale: number;
  /** Scale of a pressed button. */
  pressScale: number;
  /** ms between list items arriving. */
  stagger: number;
}

export const SETTINGS: Record<Motion, Setting> = {
  subtle: {
    fast: 100,
    mid: 150,
    slow: 200,
    easeEnter: 'cubic-bezier(0, 0, .2, 1)',
    distance: 4,
    scale: 0.98,
    pressScale: 1,
    stagger: 0,
  },
  expressive: {
    fast: 150,
    mid: 250,
    slow: 400,
    easeEnter: 'cubic-bezier(.05, .7, .1, 1)',
    spring: { stiffness: 300, damping: 18 },
    distance: 14,
    scale: 0.88,
    pressScale: 0.94,
    stagger: 30,
  },
};

/**
 * A spring as a CSS linear() easing. Mass 1, starting at rest; the
 * spring settles when it is within 0.1% of the target and nearly
 * still, which also gives its duration, rounded up to 10ms.
 */
export function spring(stiffness: number, damping: number) {
  const dt = 1 / 1000;
  let x = 0;
  let v = 0;
  let t = 0;
  const pts: [number, number][] = [[0, 0]];
  while (t < 3) {
    v += (-stiffness * (x - 1) - damping * v) * dt;
    x += v * dt;
    t += dt;
    pts.push([t, x]);
    if (Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01) break;
  }
  const step = Math.max(1, Math.floor(pts.length / 40));
  const stops: string[] = ['0'];
  for (let i = step; i < pts.length - 1; i += step) {
    const [pt, px] = pts[i];
    stops.push(`${round(px, 3)} ${round((pt / t) * 100, 1)}%`);
  }
  stops.push('1');
  const peak = Math.max(...pts.map((p) => p[1]));
  return {
    easing: `linear(${stops.join(', ')})`,
    ms: Math.ceil((t * 1000) / 10) * 10,
    overshoot: peak - 1,
  };
}

function round(n: number, places: number): number {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

export interface Role {
  /** Entrance: opacity and colour. */
  enter: number;
  /** Entrance movement: translate and scale. */
  move: number;
  /** Exit. */
  exit: number;
}

export interface Tokens {
  fast: Role;
  mid: Role;
  slow: Role;
  easeEnter: string;
  easeExit: string;
  easeMove: string;
  easePop: string;
  distance: number;
  scale: number;
  pressScale: number;
  stagger: number;
}

/** Everything a setting decides, with the fixed rules applied. */
export function tokens(motion: Motion): Tokens {
  const s = SETTINGS[motion];
  const sp = s.spring && spring(s.spring.stiffness, s.spring.damping);
  // A spring sets its own duration; it never ends before the fade.
  const role = (ms: number): Role => ({
    enter: ms,
    move: sp ? Math.max(ms, sp.ms) : ms,
    exit: Math.round(ms * EXIT),
  });
  return {
    fast: role(s.fast),
    mid: role(s.mid),
    slow: role(s.slow),
    easeEnter: s.easeEnter,
    easeExit: EASE_EXIT,
    easeMove: EASE_MOVE,
    easePop: sp ? sp.easing : s.easeEnter,
    distance: s.distance,
    scale: s.scale,
    pressScale: s.pressScale,
    stagger: s.stagger,
  };
}
