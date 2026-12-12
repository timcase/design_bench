// The radius of each role as a share of the control height. See
// radius_decisions.md ("Size").

export const ROLES = ['detail', 'control', 'container'] as const;
export type Role = (typeof ROLES)[number];

/** A share of the control height, or 'pill' for fully round ends. */
export type Share = number | 'pill';

export const ROUNDNESS = {
  none: { detail: 0, control: 0, container: 0 },
  small: { detail: 1 / 16, control: 1 / 8, container: 3 / 16 },
  medium: { detail: 1 / 10, control: 1 / 5, container: 3 / 10 },
  large: { detail: 1 / 6, control: 1 / 3, container: 1 / 2 },
  full: { detail: 'pill', control: 'pill', container: 1 / 2 },
} as const satisfies Record<string, Record<Role, Share>>;

export type Roundness = keyof typeof ROUNDNESS;

/** What a pill radius is written as: larger than any element. */
export const PILL = '999px';

/** A number with up to 4 decimals and no trailing zeros. */
export const fmt = (n: number) => String(Number(n.toFixed(4)));

/** The radius in px for a control height, or 'pill'. */
export function radiusPx(share: Share, controlHeight: number) {
  return share === 'pill' ? 'pill' : Math.round(controlHeight * share);
}
