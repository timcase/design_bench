// Sample content shared by every project's blog and dashboard pages,
// so projects can be compared side by side.

export const ARTICLE = {
  kicker: 'Road test',
  title: 'Six hundred miles in a small electric hatchback',
  standfirst:
    'A week of motorways, mountain passes and city traffic, and what ' +
    'the range estimate gets right.',
  byline: 'By Sam Okafor · 12 November · 7 minute read',
  sections: [
    {
      heading: 'Charging on the way',
      paragraphs: [
        'The first surprise came at the second charging stop. The car ' +
          'had promised 210 miles and delivered 204, with the heater on ' +
          'and three people aboard. Over the week, the estimate was ' +
          '<em>never</em> more than eight miles optimistic.',
        'Charging is where the small battery earns its keep. From 10 to ' +
          '80 percent took 27 minutes on a 150 kW charger, long enough ' +
          'for coffee and not long enough for lunch. On slower chargers ' +
          'the curve flattens early, so plan stops around the fast ones.',
      ],
    },
    {
      heading: 'On the mountain roads',
      paragraphs: [
        'Regenerative braking makes descents almost relaxing. On the ' +
          'long pass the battery gained four percent, and the brakes ' +
          'stayed cool. <strong>The steering is light but precise</strong>, ' +
          'which suits narrow switchbacks better than wide motorways.',
      ],
      list: [
        'Range in mixed driving: 204 miles from a full charge',
        'Fastest charge: 10 to 80 percent in 27 minutes',
        'Boot space: 380 litres, 1,190 with the seats folded',
      ],
    },
  ],
  quote:
    'It is the first small electric car that never made me think about ' +
    'the battery.',
  caption: 'The test car at the top of the pass, 2,100 metres up.',
};

export const DASHBOARD = {
  title: 'Fleet overview',
  updated: 'Updated 07:42 today',
  metrics: [
    { label: 'Vehicles on the road', value: '1,284' },
    { label: 'Average range', value: '212 mi' },
    { label: 'Charging now', value: '96' },
    { label: 'Service due', value: '14' },
  ],
  filters: ['Region', 'Model', 'Status'],
  columns: [
    'Vehicle',
    'Model',
    'Status',
    'Last service',
    'Odometer',
    'Cost (USD)',
  ],
  numeric: [false, false, false, false, true, true],
  /** Status column: the label shown and its status color. */
  status: [
    ['On the road', 'success'],
    ['Charging', 'info'],
    ['On the road', 'success'],
    ['Service due', 'warning'],
    ['Charging', 'info'],
    ['On the road', 'success'],
  ] as const,
  rows: [
    ['EV-1021', 'Hatchback', '2026-10-04', '18,402', '1,240.00'],
    ['EV-1088', 'Hatchback', '2026-09-21', '22,917', '980.50'],
    ['EV-2003', 'Estate', '2026-11-02', '7,311', '312.75'],
    ['EV-2047', 'Estate', '2026-08-15', '31,006', '2,104.20'],
    ['EV-3110', 'Van', '2026-10-28', '44,590', '3,488.00'],
    ['EV-3172', 'Van', '2026-11-09', '1,204', '96.10'],
  ],
};
