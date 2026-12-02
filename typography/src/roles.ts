// The role vocabulary from roles.md: five families in three sizes, and
// the three tiers a project chooses from.

export type Family = 'Display' | 'Headline' | 'Title' | 'Body' | 'Label';
export type Size = 'L' | 'M' | 'S';
export type StyleName = `${Family} ${Size}`;
export type Tier = 'minimum' | 'default' | 'maximum';

export const FAMILIES: Family[] = [
  'Display',
  'Headline',
  'Title',
  'Body',
  'Label',
];
const SIZES: Size[] = ['L', 'M', 'S'];

const all = (family: Family): StyleName[] =>
  SIZES.map((s) => `${family} ${s}` as StyleName);

export const TIERS: Record<Tier, StyleName[]> = {
  maximum: FAMILIES.flatMap(all),
  default: [
    'Display L',
    'Display M',
    'Headline L',
    'Headline M',
    'Headline S',
    'Body M',
    'Body S',
    'Label M',
    'Label S',
  ],
  minimum: ['Headline L', 'Headline M', 'Body M', 'Body S', 'Label M'],
};

/** Line height for every style in a family. */
export const FAMILY_LINE_HEIGHT: Record<Family, number> = {
  Display: 1.1,
  Headline: 1.2,
  Title: 1.3,
  Label: 1.4,
  Body: 1.5,
};

export function familyOf(style: StyleName): Family {
  return style.split(' ')[0] as Family;
}

export function isStyleName(text: string): text is StyleName {
  return (TIERS.maximum as string[]).includes(text);
}

export function styleSlug(style: StyleName): string {
  return style.toLowerCase().replace(' ', '-');
}
