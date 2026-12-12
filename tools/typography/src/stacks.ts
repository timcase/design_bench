// Fallback candidates from Modern Font Stacks
// (https://modernfontstacks.com/), one per category. Generic keywords
// such as system-ui and ui-rounded are left out of `fonts`; `generic`
// ends every stack.

export interface Stack {
  fonts: string[];
  generic: string;
}

export const STACKS: Record<string, Stack> = {
  'system-ui': { fonts: [], generic: 'sans-serif' },
  transitional: {
    fonts: ['Charter', 'Bitstream Charter', 'Sitka Text', 'Cambria'],
    generic: 'serif',
  },
  'old-style': {
    fonts: ['Iowan Old Style', 'Palatino Linotype', 'URW Palladio L', 'P052'],
    generic: 'serif',
  },
  humanist: {
    fonts: [
      'Seravek',
      'Gill Sans Nova',
      'Ubuntu',
      'Calibri',
      'DejaVu Sans',
      'source-sans-pro',
    ],
    generic: 'sans-serif',
  },
  'geometric-humanist': {
    fonts: ['Avenir', 'Montserrat', 'Corbel', 'URW Gothic', 'source-sans-pro'],
    generic: 'sans-serif',
  },
  'classical-humanist': {
    fonts: ['Optima', 'Candara', 'Noto Sans', 'source-sans-pro'],
    generic: 'sans-serif',
  },
  'neo-grotesque': {
    fonts: [
      'Inter',
      'Roboto',
      'Helvetica Neue',
      'Arial Nova',
      'Nimbus Sans',
      'Arial',
    ],
    generic: 'sans-serif',
  },
  'monospace-slab-serif': {
    fonts: ['Nimbus Mono PS', 'Courier New'],
    generic: 'monospace',
  },
  'monospace-code': {
    fonts: [
      'Cascadia Code',
      'Source Code Pro',
      'Menlo',
      'Consolas',
      'DejaVu Sans Mono',
    ],
    generic: 'monospace',
  },
  industrial: {
    fonts: [
      'Bahnschrift',
      'DIN Alternate',
      'Franklin Gothic Medium',
      'Nimbus Sans Narrow',
      'sans-serif-condensed',
    ],
    generic: 'sans-serif',
  },
  'rounded-sans': {
    fonts: [
      'Hiragino Maru Gothic ProN',
      'Quicksand',
      'Comfortaa',
      'Manjari',
      'Arial Rounded MT',
      'Arial Rounded MT Bold',
      'Calibri',
      'source-sans-pro',
    ],
    generic: 'sans-serif',
  },
  'slab-serif': {
    fonts: ['Rockwell', 'Rockwell Nova', 'Roboto Slab', 'DejaVu Serif',
      'Sitka Small'],
    generic: 'serif',
  },
  antique: {
    fonts: [
      'Superclarendon',
      'Bookman Old Style',
      'URW Bookman',
      'URW Bookman L',
      'Georgia Pro',
      'Georgia',
    ],
    generic: 'serif',
  },
  didone: {
    fonts: [
      'Didot',
      'Bodoni MT',
      'Noto Serif Display',
      'URW Palladio L',
      'P052',
      'Sylfaen',
    ],
    generic: 'serif',
  },
  handwritten: {
    fonts: ['Segoe Print', 'Bradley Hand', 'Chilanka', 'TSCu_Comic', 'casual'],
    generic: 'cursive',
  },
};
