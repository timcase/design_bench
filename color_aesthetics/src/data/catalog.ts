// The 28 aesthetics, transcribed from color-aesthetics.html. Names,
// families, descriptions, palettes and tags are verbatim; tests compare
// them against the original file. `signature` is new, authored content.

import type { Aesthetic, Family } from '../model/types';

export const families: Family[] = [
  { id: 'restrained', name: 'Restrained & Minimal' },
  { id: 'professional', name: 'Professional & Institutional' },
  { id: 'natural', name: 'Natural & Restorative' },
  { id: 'luxurious', name: 'Luxurious & Atmospheric' },
  { id: 'playful', name: 'Playful & Expressive' },
  { id: 'historical', name: 'Historical & Nostalgic' },
  { id: 'contemporary', name: 'Contemporary & Experimental' },
];

type Row = [
  id: string,
  familyId: string,
  name: string,
  description: string,
  palette: string[],
  tags: string[],
  signature: string,
];

const rows: Row[] = [
  [
    'minimalist',
    'restrained',
    'Minimalist',
    'Clean, neutral, functional, unobtrusive. Achromatic or ' +
      'near-achromatic palettes with one restrained accent.',
    ['#F7F7F5', '#DEDFDC', '#898C8A', '#252827'],
    ['neutral', 'restrained', 'functional'],
    'Almost everything is gray. Character comes from the steps between ' +
      'light and dark, not from hue.',
  ],
  [
    'scandinavian',
    'restrained',
    'Scandinavian',
    'Airy, cozy, natural, approachable. Warm whites, soft grays, pale ' +
      'woods, muted earth tones.',
    ['#F7F5F0', '#DDD8CD', '#A8A295', '#57554E'],
    ['warm', 'muted', 'airy'],
    'Light, slightly warm neutrals with gentle steps between them. ' +
      'Nothing is saturated and nothing is very dark.',
  ],
  [
    'japandi',
    'restrained',
    'Japandi',
    'Meditative, balanced, organic, refined. Desaturated greens, stone, ' +
      'sand, charcoal, warm neutrals.',
    ['#EDE7DA', '#B9B2A2', '#7B8877', '#414D43'],
    ['natural', 'muted', 'balanced'],
    'Warm stone neutrals paired with a single muted green, with ' +
      'charcoal as the deepest note.',
  ],
  [
    'swiss',
    'restrained',
    'Swiss / International',
    'Rational, precise, systematic, confident. Black and white with ' +
      'intentional primary-color accents.',
    ['#FFFFFF', '#111111', '#E53935', '#F2D335'],
    ['graphic', 'high contrast', 'systematic'],
    'Pure black and white do most of the work. A few saturated ' +
      'primaries appear as deliberate, flat accents.',
  ],
  [
    'corporate',
    'professional',
    'Corporate',
    'Dependable, structured, competent, trustworthy. Navy, slate, ' +
      'blue-gray, restrained accent colors.',
    ['#142C48', '#355B7C', '#91A9B9', '#E9F0F3'],
    ['cool', 'trustworthy', 'restrained'],
    'A family of related blues, from navy to pale blue-gray, with ' +
      'little else competing for attention.',
  ],
  [
    'heritage',
    'professional',
    'Heritage / Traditional',
    'Established, timeless, prestigious, enduring. Deep forest green, ' +
      'burgundy, navy, parchment, antique gold.',
    ['#142F2C', '#34685C', '#B49B68', '#F2EDE3'],
    ['classic', 'prestigious', 'deep'],
    'Deep, slightly muted traditional colors set against parchment, ' +
      'with antique gold as the bridge.',
  ],
  [
    'clinical',
    'professional',
    'Clinical / Scientific',
    'Precise, hygienic, evidence-based, reassuring. Cool blues, cyan, ' +
      'white, restrained teal.',
    ['#1F3546', '#467B91', '#B5D1D9', '#F4F8F8'],
    ['cool', 'clean', 'precise'],
    'Cool whites and blue-cyans with crisp separation. Nothing is warm.',
  ],
  [
    'industrial',
    'professional',
    'Industrial / Utilitarian',
    'Practical, durable, mechanical, no-nonsense. Steel, concrete gray, ' +
      'dark slate, muted safety colors.',
    ['#273744', '#677F89', '#B8C2C3', '#E8E8E3'],
    ['utilitarian', 'gray', 'muted'],
    'Steel and concrete grays with a faint blue cast, sitting in the ' +
      'middle of the lightness range.',
  ],
  [
    'calm',
    'natural',
    'Calm / Serene',
    'Peaceful, quiet, gentle, soothing. Low-chroma blue-greens, pale ' +
      'neutrals, subtle tonal transitions.',
    ['#F3F7F5', '#C7DFD9', '#91B6AF', '#557D7A'],
    ['calm', 'soft', 'cool'],
    'Soft blue-greens stepping gently from pale to mid-tone, with no ' +
      'harsh jumps.',
  ],
  [
    'earthy',
    'natural',
    'Earthy / Organic',
    'Grounded, authentic, sustainable, tactile. Olive, moss, soil brown, ' +
      'ochre, clay.',
    ['#244535', '#66805B', '#B4A276', '#E8DDC5'],
    ['earth', 'green', 'natural'],
    'Muted greens and ochres that read as natural materials such as ' +
      'moss, soil and clay.',
  ],
  [
    'warm',
    'natural',
    'Warm / Comforting',
    'Welcoming, intimate, familiar, nurturing. Cream, peach, terracotta, ' +
      'caramel, warm brown.',
    ['#F9EBD8', '#E9BFA4', '#C57962', '#8A6756'],
    ['warm', 'cozy', 'terracotta'],
    'Cream, peach and terracotta. Every color leans toward orange and ' +
      'stays soft.',
  ],
  [
    'fresh',
    'natural',
    'Fresh / Vital',
    'Healthy, optimistic, clean, rejuvenating. Mint, aqua, citrus, ' +
      'bright whites, fresh greens.',
    ['#F6FAF5', '#BCE5C9', '#69C8BB', '#F3D67A'],
    ['fresh', 'mint', 'optimistic'],
    'Bright whites with clear mint and aqua, lifted by a citrus accent.',
  ],
  [
    'luxury',
    'luxurious',
    'Luxury / Opulent',
    'Exclusive, sumptuous, prestigious, indulgent. Black, gold, ' +
      'champagne, deep jewel tones.',
    ['#151515', '#3E3933', '#B69A65', '#F1E9DB'],
    ['luxury', 'gold', 'dramatic'],
    'Near-black grounds and warm darks with gold and champagne as the ' +
      'only light notes.',
  ],
  [
    'understated',
    'luxurious',
    'Understated Elegance',
    'Tasteful, discreet, mature, refined. Tonal neutrals, subtle warmth, ' +
      'very restrained accents.',
    ['#F6F1E8', '#D4C4AE', '#978B80', '#443F3B'],
    ['elegant', 'neutral', 'restrained'],
    'Tonal warm neutrals from ivory to umber. The restraint itself is ' +
      'the signal.',
  ],
  [
    'moody',
    'luxurious',
    'Moody / Cinematic',
    'Immersive, dramatic, introspective, mysterious. Midnight blue, ' +
      'plum, deep violet, shadowed neutrals.',
    ['#11182B', '#343D65', '#6D5C91', '#B5A6C9'],
    ['dark', 'violet', 'atmospheric'],
    'Dark blues and violets dominate, and lighter tones appear like ' +
      'light in a shadowed room.',
  ],
  [
    'romantic',
    'luxurious',
    'Romantic / Delicate',
    'Intimate, graceful, sentimental, soft. Dusty rose, mauve, blush, ' +
      'wine, creamy whites.',
    ['#271C2A', '#6C3C50', '#B77A87', '#EBD2D3'],
    ['romantic', 'rose', 'soft'],
    'Dusty pinks and mauves, softened toward gray, with wine as the ' +
      'deepest tone.',
  ],
  [
    'playful',
    'playful',
    'Playful / Whimsical',
    'Fun, imaginative, cheerful, spontaneous. Bright multicolor ' +
      'palettes, lively contrasts, unexpected combinations.',
    ['#FF623E', '#FFD34F', '#27BEB5', '#6250D8'],
    ['playful', 'bright', 'multicolor'],
    'Several bright, clearly different hues used together, with ' +
      'neutrals in a supporting role.',
  ],
  [
    'pastel',
    'playful',
    'Pastel / Dreamy',
    'Gentle, innocent, sweet, imaginative. Lavender, baby blue, pale ' +
      'pink, mint, soft yellow.',
    ['#F6B8D1', '#B8C9F0', '#BCE9D5', '#FFE5A9'],
    ['pastel', 'dreamy', 'light'],
    'Many hues, all of them pale and of similar lightness, so nothing ' +
      'feels heavy.',
  ],
  [
    'pop',
    'playful',
    'Pop / Vibrant',
    'Loud, exuberant, attention-grabbing, youthful. Highly saturated ' +
      'pink, yellow, cyan, violet.',
    ['#FF3366', '#FFCF00', '#00C2FF', '#7D39EB'],
    ['vibrant', 'saturated', 'multicolor'],
    'Maximum saturation across several far-apart hues, with almost no ' +
      'neutrals.',
  ],
  [
    'bold',
    'playful',
    'Bold / Provocative',
    'Rebellious, assertive, confrontational, unconventional. Stark ' +
      'contrast, black, acid yellow, intense red.',
    ['#111111', '#F5F0E6', '#F13C2F', '#D4F000'],
    ['bold', 'graphic', 'high contrast'],
    'Black against off-white, punctured by one or two intense, clashing ' +
      'accents.',
  ],
  [
    'midcentury',
    'historical',
    'Mid-Century Retro',
    'Nostalgic, optimistic, characterful. Mustard, burnt orange, ' +
      'avocado, muted turquoise.',
    ['#D4A34C', '#C16E46', '#737D54', '#51495A'],
    ['retro', 'mustard', 'warm'],
    'Mustard, burnt orange and avocado at mid-tone, warm and a little ' +
      'faded.',
  ],
  [
    'artdeco',
    'historical',
    'Art Deco',
    'Glamorous, geometric, theatrical, sophisticated. Gold, emerald, ' +
      'burgundy, midnight blue, ivory.',
    ['#142C37', '#B39458', '#E1CC9F', '#6E3B40'],
    ['vintage', 'glamorous', 'gold'],
    'Gold and ivory set against deep jewel-like darks.',
  ],
  [
    'vintageprint',
    'historical',
    'Vintage Print / Editorial',
    'Literary, nostalgic, crafted, authentic. Paper cream, ink black, ' +
      'faded vermilion, muted blue.',
    ['#F5E7D0', '#B55A44', '#4B7880', '#302D37'],
    ['editorial', 'ink', 'paper'],
    'Paper and ink first, then faded print colors: a vermilion and a ' +
      'muted blue.',
  ],
  [
    'synthwave',
    'historical',
    'Synthwave / 1980s Retro',
    'Nostalgic, electric, nocturnal, futuristic. Neon magenta, cyan, ' +
      'purple, deep indigo.',
    ['#18152F', '#FF4F9A', '#29D9E8', '#9E5CFF'],
    ['neon', 'retro', 'dark'],
    'Glowing magenta, violet and cyan on a deep indigo night.',
  ],
  [
    'hightech',
    'contemporary',
    'High-Tech / Futuristic',
    'Advanced, intelligent, precise, innovative. Electric blue, cyan, ' +
      'deep navy, luminous accents.',
    ['#0C1630', '#2458F5', '#00CFFF', '#E0F8FF'],
    ['tech', 'electric', 'cool'],
    'Deep navy lit by electric blue and cyan. Cool, clean and luminous.',
  ],
  [
    'cyberpunk',
    'contemporary',
    'Cyberpunk / Neon',
    'Underground, rebellious, intense, synthetic. Near-black ' +
      'backgrounds, acid green, neon pink, electric cyan.',
    ['#080B10', '#263C35', '#B6FF35', '#E3E9E5'],
    ['neon', 'dark', 'rebellious'],
    'Near-black with acid, synthetic neons that look like they emit ' +
      'light.',
  ],
  [
    'iridescent',
    'contemporary',
    'Iridescent / Ethereal',
    'Fluid, luminous, otherworldly, experimental. Shifting pastels, ' +
      'pearlescent colors, soft spectral gradients.',
    ['#F3F1E9', '#A7D4D2', '#D5B4E9', '#FAAA9E'],
    ['iridescent', 'pastel', 'luminous'],
    'Pale, pearly hues that drift around the color wheel at nearly the ' +
      'same lightness.',
  ],
  [
    'neobrutalist',
    'contemporary',
    'Neo-Brutalist',
    'Raw, unapologetic, disruptive, graphic. Hard black outlines, vivid ' +
      'flat colors, extreme contrast.',
    ['#111111', '#FF5A1F', '#C8FF00', '#F1EEE5'],
    ['brutalist', 'bold', 'graphic'],
    'Flat, vivid, slightly off-key colors beside black and off-white, ' +
      'with no softening.',
  ],
];

export const aesthetics: Aesthetic[] = rows.map((r, i) => ({
  id: r[0],
  number: i + 1,
  familyId: r[1],
  name: r[2],
  description: r[3],
  palette: r[4],
  tags: r[5],
  signature: r[6],
}));

export function getAesthetic(id: string): Aesthetic | undefined {
  return aesthetics.find((a) => a.id === id);
}

export function getFamily(id: string): Family | undefined {
  return families.find((f) => f.id === id);
}
