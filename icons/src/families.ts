// Candidate icon families for the comparison bench, and the concepts
// each one is asked to draw. A family is one design (one geometry);
// its styles are the weights and fills it was drawn in. Names are the
// family's own names for each concept; null means it has none.

// Two kinds of icon. Interface icons are the verbs and places every
// app shares (search, close, settings); a family must have them all.
// Domain icons are the nouns of one project's subject (a bird, a
// portfolio) that mark what a thing is: category chips, list rows, map
// pins, badges. Each project lists its own.
export type Kind = 'interface' | 'domain';

export interface Concept {
  id: string;
  label: string;
  kind: Kind;
  // For domain icons: the project whose subject they come from.
  project?: 'corpo' | 'playground';
}

const ui = (id: string, label: string): Concept =>
  ({ id, label, kind: 'interface' });
const corpo = (id: string, label: string): Concept =>
  ({ id, label, kind: 'domain', project: 'corpo' });
const play = (id: string, label: string): Concept =>
  ({ id, label, kind: 'domain', project: 'playground' });

export const CONCEPTS: Concept[] = [
  ui('home', 'Home'), ui('search', 'Search'), ui('settings', 'Settings'),
  ui('user', 'User'), ui('bell', 'Notifications'), ui('close', 'Close'),
  ui('check', 'Check'), ui('plus', 'Add'), ui('trash', 'Delete'),
  ui('edit', 'Edit'), ui('download', 'Download'), ui('filter', 'Filter'),
  ui('calendar', 'Calendar'), ui('chevron', 'Expand'),
  ui('arrow', 'Next'), ui('star', 'Star'), ui('heart', 'Favourite'),
  ui('lock', 'Locked'), ui('camera', 'Camera'), ui('map', 'Map'),
  // Stands in for a broken or missing picture (see ../imagery).
  ui('image', 'Image'),
  corpo('chart', 'Equities'), corpo('dollar', 'Cash'),
  corpo('briefcase', 'Mandate'), corpo('document', 'Report'),
  play('leaf', 'Plants'), play('paw', 'Mammals'), play('bird', 'Birds'),
  play('tree', 'Trees'), play('bug', 'Bugs'), play('sun', 'Weather'),
  play('trophy', 'Trophy'), play('sparkle', 'Rare find'),
];

// The icons that tell families apart fastest, like a typeface's test
// letters, with what each one shows.
export const TELL: { id: string; shows: string }[] = [
  { id: 'settings', shows: 'detail, small sizes' },
  { id: 'bell', shows: 'curves, silhouette' },
  { id: 'star', shows: 'corners: points or rounded joins' },
  { id: 'close', shows: 'pen: weight and line ends' },
  { id: 'calendar', shows: 'box corners, inner detail' },
  { id: 'bird', shows: 'voice: drawing a living thing' },
  { id: 'trophy', shows: 'how hard shapes are simplified' },
  { id: 'heart', shows: 'curve personality' },
];

export type Source =
  | { kind: 'iconify'; prefix: string }
  | { kind: 'font-awesome' }
  | { kind: 'streamline-download' };

export interface Style {
  id: string;
  label: string;
  // Names to try, in order, for a concept's base name.
  names: (base: string) => string[];
  // Iconify set to read this style from, when not the family's.
  prefix?: string;
  // Font Awesome folder, or Streamline download weight.
  dir?: string;
}

export interface Family {
  id: string;
  name: string;
  vendor: string;
  owned: boolean;
  licence: string;
  source: Source;
  // A first read of the three traits; to be argued over on the bench.
  traits: { corners: string; fill: string; detail: string };
  styles: Style[];
  // Which style goes with each "lines:" choice from the borders tool.
  pen: { thin: string; bold: string; heavy: string };
  names: Record<string, string | null>;
  note?: string;
}

const same = (n: string) => [n];
const suffix = (s: string) => (n: string) => [n + s];

const FA_NAMES = {
  home: 'house', search: 'magnifying-glass', settings: 'gear',
  user: 'user', bell: 'bell', close: 'xmark', check: 'check',
  plus: 'plus', trash: 'trash-can', edit: 'pen', download: 'download',
  filter: 'filter', calendar: 'calendar', chevron: 'chevron-down',
  arrow: 'arrow-right', star: 'star', heart: 'heart', lock: 'lock',
  chart: 'chart-line', dollar: 'dollar-sign', briefcase: 'briefcase',
  document: 'file-lines', leaf: 'leaf', paw: 'paw', bird: 'bird',
  tree: 'tree', bug: 'bug', sun: 'sun', camera: 'camera', map: 'map',
  trophy: 'trophy', sparkle: 'sparkles',
  image: 'image',
};

const MATERIAL_NAMES = {
  home: 'home', search: 'search', settings: 'settings', user: 'person',
  bell: 'notifications', close: 'close', check: 'check', plus: 'add',
  trash: 'delete', edit: 'edit', download: 'download',
  filter: 'filter-alt', calendar: 'calendar-month',
  chevron: 'expand-more', arrow: 'arrow-forward', star: 'star',
  heart: 'favorite', lock: 'lock', chart: 'show-chart',
  dollar: 'attach-money', briefcase: 'work', document: 'description',
  leaf: 'eco', paw: 'pets', bird: 'owl', tree: 'park',
  bug: 'pest-control', sun: 'sunny', camera: 'photo-camera', map: 'map',
  trophy: 'trophy', sparkle: 'auto-awesome',
  image: 'image',
};

// Material Symbols: "-outline" exists only where it differs from the
// filled drawing, so fall back to the plain name.
function material(id: string, name: string, corners: string, v: string,
  note: string): Family {
  return {
    id, name, vendor: 'Google', owned: false, licence: 'Apache-2.0',
    source: { kind: 'iconify', prefix: 'material-symbols' },
    traits: { corners, fill: 'outline, solid', detail: 'minimal' },
    styles: [
      { id: 'light', label: 'outline 300', prefix: 'material-symbols-light',
        names: (n) => [`${n}-outline${v}`, `${n}${v}`] },
      { id: 'outline', label: 'outline 400',
        names: (n) => [`${n}-outline${v}`, `${n}${v}`] },
      { id: 'filled', label: 'filled 400', names: (n) => [`${n}${v}`] },
    ],
    pen: { thin: 'light', bold: 'outline', heavy: 'filled' },
    names: MATERIAL_NAMES,
    note,
  };
}

// Streamline's free sets on Iconify are partial: the full families
// are in the paid library.
function streamlineFree(id: string, name: string, prefix: string,
  corners: string, names: Record<string, string | null>): Family {
  return {
    id, name, vendor: 'Streamline', owned: false, licence: 'CC-BY-4.0',
    source: { kind: 'iconify', prefix },
    traits: { corners, fill: 'outline, solid', detail: 'medium' },
    styles: [
      { id: 'line', label: 'line', names: same },
      { id: 'solid', label: 'solid', names: suffix('-solid') },
    ],
    pen: { thin: 'line', bold: 'line', heavy: 'solid' },
    names,
    note: 'Free subset (1,500 icons) on Iconify; gaps may be filled in ' +
      'the paid library. CC BY needs attribution.',
  };
}

export const FAMILIES: Family[] = [
  {
    id: 'fa-classic', name: 'Font Awesome Classic', vendor: 'Font Awesome',
    owned: true, licence: 'Commercial (Pro 6.5.1)',
    source: { kind: 'font-awesome' },
    traits: { corners: 'rounded', fill: 'outline, solid, duotone',
      detail: 'medium' },
    styles: [
      { id: 'thin', label: 'thin', dir: 'thin', names: same },
      { id: 'light', label: 'light', dir: 'light', names: same },
      { id: 'regular', label: 'regular', dir: 'regular', names: same },
      { id: 'solid', label: 'solid', dir: 'solid', names: same },
      { id: 'duotone', label: 'duotone', dir: 'duotone', names: same },
    ],
    pen: { thin: 'light', bold: 'regular', heavy: 'solid' },
    names: FA_NAMES,
    note: 'Your Pro download. Every icon in every weight.',
  },
  {
    id: 'fa-sharp', name: 'Font Awesome Sharp', vendor: 'Font Awesome',
    owned: true, licence: 'Commercial (Pro 6.5.1)',
    source: { kind: 'font-awesome' },
    traits: { corners: 'sharp', fill: 'outline, solid', detail: 'medium' },
    styles: [
      { id: 'thin', label: 'thin', dir: 'sharp-thin', names: same },
      { id: 'light', label: 'light', dir: 'sharp-light', names: same },
      { id: 'regular', label: 'regular', dir: 'sharp-regular', names: same },
      { id: 'solid', label: 'solid', dir: 'sharp-solid', names: same },
    ],
    pen: { thin: 'light', bold: 'regular', heavy: 'solid' },
    names: FA_NAMES,
    note: 'Your Pro download. Same icons as Classic, square corners.',
  },
  {
    id: 'streamline-download', name: 'Streamline (your download)',
    vendor: 'Streamline', owned: true, licence: 'Commercial',
    source: { kind: 'streamline-download' },
    traits: { corners: 'rounded', fill: 'outline, solid',
      detail: 'medium' },
    styles: [
      { id: 'light', label: 'light (1px)', dir: 'light', names: same },
      { id: 'regular', label: 'regular (1.5px)', dir: 'regular',
        names: same },
      { id: 'bold', label: 'bold (solid)', dir: 'bold', names: same },
    ],
    pen: { thin: 'light', bold: 'regular', heavy: 'bold' },
    names: {
      home: 'house', search: 'search', settings: 'cog', user: null,
      bell: 'alarm-bell', close: 'close', check: 'check', plus: 'add',
      trash: 'bin', edit: 'pencil', download: null, filter: 'filter',
      calendar: 'calendar', chevron: 'keyboard-arrow-down',
      arrow: 'keyboard-arrow-right', star: null, heart: null,
      lock: 'lock', chart: 'graph-stats', dollar: null, briefcase: null,
      document: null, leaf: null, paw: null, bird: null, tree: null,
      bug: null, sun: null, camera: null, map: null, trophy: null,
      sparkle: null,
      image: null,
    },
    note: 'The 38 zips on the NAS: project downloads, not the whole ' +
      'library, and the weights hold different icons.',
  },
  {
    id: 'phosphor', name: 'Phosphor', vendor: 'Phosphor', owned: false,
    licence: 'MIT', source: { kind: 'iconify', prefix: 'ph' },
    traits: { corners: 'rounded', fill: 'outline, solid, duotone',
      detail: 'minimal' },
    styles: [
      { id: 'thin', label: 'thin', names: suffix('-thin') },
      { id: 'light', label: 'light', names: suffix('-light') },
      { id: 'regular', label: 'regular', names: same },
      { id: 'bold', label: 'bold', names: suffix('-bold') },
      { id: 'fill', label: 'fill', names: suffix('-fill') },
      { id: 'duotone', label: 'duotone', names: suffix('-duotone') },
    ],
    pen: { thin: 'regular', bold: 'bold', heavy: 'fill' },
    names: {
      home: 'house', search: 'magnifying-glass', settings: 'gear',
      user: 'user', bell: 'bell', close: 'x', check: 'check',
      plus: 'plus', trash: 'trash', edit: 'pencil-simple',
      download: 'download-simple', filter: 'funnel',
      calendar: 'calendar-blank', chevron: 'caret-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart', lock: 'lock',
      chart: 'chart-line-up', dollar: 'currency-dollar',
      briefcase: 'briefcase', document: 'file-text', leaf: 'leaf',
      paw: 'paw-print', bird: 'bird', tree: 'tree', bug: 'bug',
      sun: 'sun', camera: 'camera', map: 'map-trifold',
      trophy: 'trophy', sparkle: 'sparkle',
      image: 'image',
    },
    note: 'Six drawn weights for every icon.',
  },
  material('material-outlined', 'Material Symbols Outlined', 'squared',
    '', 'A variable font; Iconify has weights 300 and 400 only.'),
  material('material-rounded', 'Material Symbols Rounded', 'rounded',
    '-rounded', 'A variable font; Iconify has weights 300 and 400 only.'),
  material('material-sharp', 'Material Symbols Sharp', 'sharp',
    '-sharp', 'A variable font; Iconify has weights 300 and 400 only.'),
  {
    id: 'solar', name: 'Solar', vendor: '480 Design', owned: false,
    licence: 'CC-BY-4.0', source: { kind: 'iconify', prefix: 'solar' },
    traits: { corners: 'soft', fill: 'outline, solid, duotone',
      detail: 'medium' },
    styles: [
      { id: 'linear', label: 'linear', names: suffix('-linear') },
      { id: 'line-duotone', label: 'line duotone',
        names: suffix('-line-duotone') },
      { id: 'broken', label: 'broken', names: suffix('-broken') },
      { id: 'bold-duotone', label: 'bold duotone',
        names: suffix('-bold-duotone') },
      { id: 'bold', label: 'bold', names: suffix('-bold') },
    ],
    pen: { thin: 'linear', bold: 'bold-duotone', heavy: 'bold' },
    names: {
      home: 'home-2', search: 'magnifer', settings: 'settings',
      user: 'user', bell: 'bell', close: 'close', check: 'check',
      plus: 'add',
      trash: 'trash-bin-trash', edit: 'pen-2', download: 'download',
      filter: 'filter', calendar: 'calendar', chevron: 'alt-arrow-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart', lock: 'lock',
      chart: 'chart-2', dollar: 'dollar', briefcase: 'case',
      document: 'document-text', leaf: 'leaf', paw: 'paw', bird: 'bird',
      tree: 'tree', bug: 'bug', sun: 'sun', camera: 'camera', map: 'map',
      trophy: 'cup-star', sparkle: 'stars',
      image: 'gallery',
    },
    note: 'CC BY needs attribution.',
  },
  {
    id: 'mingcute', name: 'MingCute', vendor: 'MingCute', owned: false,
    licence: 'Apache-2.0', source: { kind: 'iconify', prefix: 'mingcute' },
    traits: { corners: 'soft', fill: 'outline, solid', detail: 'minimal' },
    styles: [
      { id: 'line', label: 'line', names: suffix('-line') },
      { id: 'fill', label: 'fill', names: suffix('-fill') },
    ],
    pen: { thin: 'line', bold: 'line', heavy: 'fill' },
    names: {
      home: 'home-1', search: 'search', settings: 'settings-1',
      user: 'user-3', bell: 'notification', close: 'close',
      check: 'check', plus: 'add', trash: 'delete-2', edit: 'edit-2',
      download: 'download-2', filter: 'filter', calendar: 'calendar',
      chevron: 'down', arrow: 'arrow-right', star: 'star',
      heart: 'heart', lock: 'lock', chart: 'chart-line', dollar: 'coin',
      briefcase: 'briefcase', document: 'document', leaf: 'leaf',
      paw: 'paw', bird: 'bird', tree: 'tree', bug: 'bug', sun: 'sun',
      camera: 'camera', map: 'map', trophy: 'trophy',
      sparkle: 'sparkles',
      image: 'gallery',
    },
  },
  {
    id: 'tabler', name: 'Tabler', vendor: 'Tabler', owned: false,
    licence: 'MIT', source: { kind: 'iconify', prefix: 'tabler' },
    traits: { corners: 'rounded', fill: 'outline', detail: 'minimal' },
    styles: [
      { id: 'outline', label: 'outline', names: same },
      { id: 'filled', label: 'filled', names: suffix('-filled') },
    ],
    pen: { thin: 'outline', bold: 'outline', heavy: 'filled' },
    names: {
      home: 'home', search: 'search', settings: 'settings', user: 'user',
      bell: 'bell', close: 'x', check: 'check', plus: 'plus',
      trash: 'trash', edit: 'pencil', download: 'download',
      filter: 'filter', calendar: 'calendar', chevron: 'chevron-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart', lock: 'lock',
      chart: 'chart-line', dollar: 'currency-dollar',
      briefcase: 'briefcase', document: 'file-text', leaf: 'leaf',
      paw: 'paw', bird: 'feather', tree: 'tree', bug: 'bug', sun: 'sun',
      camera: 'camera', map: 'map', trophy: 'trophy',
      sparkle: 'sparkles',
      image: 'photo',
    },
    note: 'Stroke can be changed. Filled covers only some icons.',
  },
  {
    id: 'lucide', name: 'Lucide', vendor: 'Lucide', owned: false,
    licence: 'ISC', source: { kind: 'iconify', prefix: 'lucide' },
    traits: { corners: 'rounded', fill: 'outline', detail: 'minimal' },
    styles: [{ id: 'outline', label: 'outline', names: same }],
    pen: { thin: 'outline', bold: 'outline', heavy: 'outline' },
    names: {
      home: 'house', search: 'search', settings: 'settings', user: 'user',
      bell: 'bell', close: 'x', check: 'check', plus: 'plus',
      trash: 'trash-2', edit: 'pencil', download: 'download',
      filter: 'funnel', calendar: 'calendar', chevron: 'chevron-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart', lock: 'lock',
      chart: 'chart-line', dollar: 'dollar-sign', briefcase: 'briefcase',
      document: 'file-text', leaf: 'leaf', paw: 'paw-print',
      bird: 'bird', tree: 'tree-pine', bug: 'bug', sun: 'sun',
      camera: 'camera', map: 'map', trophy: 'trophy',
      sparkle: 'sparkles',
      image: 'image',
    },
    note: 'Stroke can be changed; one style.',
  },
  {
    id: 'iconoir', name: 'Iconoir', vendor: 'Iconoir', owned: false,
    licence: 'MIT', source: { kind: 'iconify', prefix: 'iconoir' },
    traits: { corners: 'rounded', fill: 'outline', detail: 'minimal' },
    styles: [
      { id: 'regular', label: 'regular', names: same },
      { id: 'solid', label: 'solid', names: suffix('-solid') },
    ],
    pen: { thin: 'regular', bold: 'regular', heavy: 'solid' },
    names: {
      home: 'home', search: 'search', settings: 'settings', user: 'user',
      bell: 'bell', close: 'xmark', check: 'check', plus: 'plus',
      trash: 'trash', edit: 'edit-pencil', download: 'download',
      filter: 'filter', calendar: 'calendar', chevron: 'nav-arrow-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart', lock: 'lock',
      chart: 'graph-up', dollar: 'dollar', briefcase: 'suitcase',
      document: 'page', leaf: 'leaf', paw: null, bird: null,
      tree: 'pine-tree', bug: 'bug', sun: 'sun-light', camera: 'camera',
      map: 'map', trophy: 'trophy', sparkle: 'sparks',
      image: 'media-image',
    },
    note: 'Stroke can be changed. Solid covers only some icons.',
  },
  {
    id: 'carbon', name: 'IBM Carbon', vendor: 'IBM', owned: false,
    licence: 'Apache-2.0', source: { kind: 'iconify', prefix: 'carbon' },
    traits: { corners: 'sharp', fill: 'outline', detail: 'minimal' },
    styles: [{ id: 'regular', label: 'regular', names: same }],
    pen: { thin: 'regular', bold: 'regular', heavy: 'regular' },
    names: {
      home: 'home', search: 'search', settings: 'settings', user: 'user',
      bell: 'notification', close: 'close', check: 'checkmark',
      plus: 'add', trash: 'trash-can', edit: 'edit',
      download: 'download', filter: 'filter', calendar: 'calendar',
      chevron: 'chevron-down', arrow: 'arrow-right', star: 'star',
      heart: 'favorite', lock: 'locked', chart: 'chart-line',
      dollar: 'currency-dollar', briefcase: 'portfolio',
      document: 'document', leaf: 'sprout', paw: null, bird: null,
      tree: 'tree', bug: 'bee', sun: 'sun', camera: 'camera', map: 'map',
      trophy: 'trophy', sparkle: 'magic-wand',
      image: 'image',
    },
    note: 'Drawn on a 32 grid for enterprise data apps.',
  },
  {
    id: 'fluent', name: 'Fluent UI System', vendor: 'Microsoft',
    owned: false, licence: 'MIT',
    source: { kind: 'iconify', prefix: 'fluent' },
    traits: { corners: 'rounded', fill: 'outline, solid',
      detail: 'minimal' },
    styles: [
      { id: 'regular', label: 'regular 24', names: suffix('-24-regular') },
      { id: 'filled', label: 'filled 24', names: suffix('-24-filled') },
    ],
    pen: { thin: 'regular', bold: 'regular', heavy: 'filled' },
    names: {
      home: 'home', search: 'search', settings: 'settings',
      user: 'person', bell: 'alert', close: 'dismiss',
      check: 'checkmark', plus: 'add', trash: 'delete', edit: 'edit',
      download: 'arrow-download', filter: 'filter',
      calendar: 'calendar', chevron: 'chevron-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart',
      lock: 'lock-closed', chart: 'data-trending', dollar: 'money',
      briefcase: 'briefcase', document: 'document-text',
      leaf: 'leaf-one', paw: 'animal-paw-print', bird: null,
      tree: 'tree-evergreen', bug: 'bug', sun: 'weather-sunny',
      camera: 'camera', map: 'map', trophy: 'trophy',
      sparkle: 'sparkle',
      image: 'image',
    },
    note: 'Redrawn at 16, 20, 24, 28, 32 and 48; this shows 24.',
  },
  {
    id: 'heroicons', name: 'Heroicons', vendor: 'Tailwind Labs',
    owned: false, licence: 'MIT',
    source: { kind: 'iconify', prefix: 'heroicons' },
    traits: { corners: 'rounded', fill: 'outline, solid',
      detail: 'minimal' },
    styles: [
      { id: 'outline', label: 'outline 24', names: same },
      { id: 'solid', label: 'solid 24', names: suffix('-solid') },
      { id: 'mini', label: 'mini 20', names: suffix('-20-solid') },
    ],
    pen: { thin: 'outline', bold: 'outline', heavy: 'solid' },
    names: {
      home: 'home', search: 'magnifying-glass', settings: 'cog-6-tooth',
      user: 'user', bell: 'bell', close: 'x-mark', check: 'check',
      plus: 'plus', trash: 'trash', edit: 'pencil',
      download: 'arrow-down-tray', filter: 'funnel',
      calendar: 'calendar', chevron: 'chevron-down',
      arrow: 'arrow-right', star: 'star', heart: 'heart',
      lock: 'lock-closed', chart: 'presentation-chart-line',
      dollar: 'currency-dollar', briefcase: 'briefcase',
      document: 'document-text', leaf: null, paw: null, bird: null,
      tree: null, bug: 'bug-ant', sun: 'sun', camera: 'camera',
      map: 'map', trophy: 'trophy', sparkle: 'sparkles',
      image: 'photo',
    },
    note: 'About 320 icons.',
  },
  {
    id: 'hugeicons', name: 'Hugeicons', vendor: 'Hugeicons',
    owned: false, licence: 'MIT',
    source: { kind: 'iconify', prefix: 'hugeicons' },
    traits: { corners: 'rounded', fill: 'outline', detail: 'medium' },
    styles: [{ id: 'stroke', label: 'stroke rounded', names: same }],
    pen: { thin: 'stroke', bold: 'stroke', heavy: 'stroke' },
    names: {
      home: 'home-01', search: 'search-01', settings: 'settings-01',
      user: 'user', bell: 'notification-01', close: 'cancel-01',
      check: 'tick-02', plus: 'add-01', trash: 'delete-02',
      edit: 'pencil-edit-01', download: 'download-01', filter: 'filter',
      calendar: 'calendar-03', chevron: 'arrow-down-01',
      arrow: 'arrow-right-01', star: 'star', heart: 'favourite',
      lock: 'lock', chart: 'chart-up', dollar: 'dollar-circle',
      briefcase: 'briefcase-01', document: 'file-01', leaf: 'leaf-01',
      paw: 'paw-print', bird: 'bird', tree: 'tree-01', bug: 'bug-01',
      sun: 'sun-01', camera: 'camera-01', map: 'maps', trophy: 'award-01',
      sparkle: 'sparkles',
      image: 'image-01',
    },
    note: 'Free set is one style; Pro adds solid, duotone and more.',
  },
  streamlineFree('streamline-plump', 'Streamline Plump (free)',
    'streamline-plump', 'soft, chunky', {
      home: 'home-1', search: 'search-visual', settings: 'cog',
      user: null, bell: 'bell', close: null,
      check: 'check-thick', plus: null, trash: 'recycle-bin-2',
      edit: 'pen-1', download: 'download-box-2', filter: 'filter-1',
      calendar: 'calendar-mark', chevron: null,
      arrow: 'arrow-right-circle-1', star: 'star-circle', heart: null,
      lock: 'padlock-key', chart: 'graph-dot', dollar: 'dollar-coin',
      briefcase: 'bag-suitcase-4', document: 'description', leaf: null,
      paw: 'pet-paw', bird: null, tree: 'tree-1', bug: 'bug',
      sun: 'sun', camera: 'camera-1', map: 'map-fold',
      trophy: 'star-medal', sparkle: 'magic-wand-1',
      image: 'gallery-2',
    }),
  streamlineFree('streamline-sharp', 'Streamline Sharp (free)',
    'streamline-sharp', 'sharp', {
      home: 'home-1', search: 'magnifying-glass', settings: 'cog',
      user: null, bell: 'bell-notification', close: 'delete-2',
      check: 'check', plus: null, trash: 'recycle-bin-2', edit: 'pen-1',
      download: 'download-box-1', filter: 'filter-2',
      calendar: 'calendar-mark', chevron: null, arrow: null,
      star: 'star-2', heart: null, lock: 'padlock-square-1',
      chart: 'graph-dot', dollar: 'bag-dollar', briefcase: null,
      document: 'new-file', leaf: 'leaf', paw: 'pets-allowed',
      bird: null, tree: 'tree-3', bug: 'bug', sun: 'sun', camera: null,
      map: 'map-search', trophy: 'trophy', sparkle: 'magic-wand-2',
      image: null,
    }),
  streamlineFree('streamline-flex', 'Streamline Flex (free)',
    'streamline-flex', 'rounded', {
      home: 'home-2', search: 'magnifying-glass', settings: 'cog',
      user: 'user-circle-single', bell: 'bell', close: null,
      check: 'check-square', plus: null, trash: 'recycle-bin',
      edit: 'pen-1', download: 'download-tray', filter: 'filter-2',
      calendar: 'blank-calendar', chevron: null, arrow: null,
      star: 'star-circle', heart: 'heart', lock: 'padlock-square-1',
      chart: 'graph-dot', dollar: null, briefcase: 'bag-suitcase-4',
      document: 'new-file', leaf: null, paw: 'pet-paw', bird: null,
      tree: 'pine-tree', bug: null, sun: 'sun', camera: 'camera-1',
      map: 'map-location', trophy: 'trophy', sparkle: 'magic-wand-1',
      image: 'gallery',
    }),
];

// How much of its box each style's drawing fills: the median height of
// its interface icons (stroke included) over the box's longer side.
// The build trims every icon's box by this, so the drawing fills it
// (see "Size next to text" in icons_decisions.md). Measured in the
// browser from bench/icons.json; measure again for a new family.
export const FILL: Record<string, Record<string, number>> = {
  'fa-classic': { thin: 0.889, light: 0.889, regular: 0.889,
    solid: 0.889, duotone: 0.889 },
  'fa-sharp': { thin: 0.938, light: 0.938, regular: 0.938,
    solid: 0.938 },
  'streamline-download': { light: 1, regular: 1, bold: 0.625 },
  phosphor: { thin: 0.75, light: 0.766, regular: 0.781, bold: 0.813,
    fill: 0.781, duotone: 0.781 },
  'material-outlined': { light: 0.658, outline: 0.75, filled: 0.75 },
  'material-rounded': { light: 0.644, outline: 0.732, filled: 0.732 },
  'material-sharp': { light: 0.658, outline: 0.75, filled: 0.75 },
  solar: { linear: 0.875, 'line-duotone': 0.875, broken: 0.875,
    'bold-duotone': 0.829, bold: 0.833 },
  mingcute: { line: 0.781, fill: 0.781 },
  tabler: { outline: 0.792, filled: 0.833 },
  lucide: { outline: 0.833 },
  iconoir: { regular: 0.81, solid: 0.813 },
  carbon: { regular: 0.813 },
  fluent: { regular: 0.792, filled: 0.792 },
  heroicons: { outline: 0.813, solid: 0.812, mini: 0.8 },
  hugeicons: { stroke: 0.813 },
  'streamline-plump': { line: 0.93, solid: 0.937 },
  'streamline-sharp': { line: 0.896, solid: 0.917 },
  'streamline-flex': { line: 0.964, solid: 0.964 },
};

// Families whose one line style is redrawn with the project's pen
// instead of switching to a drawn weight: the stroke is as wide as the
// border at 16px and scales with the icon.
export const REDRAW_STROKE = new Set(['lucide', 'tabler', 'iconoir',
  'hugeicons']);
