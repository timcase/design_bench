// Same as `design-bench fetch`; kept for `npm run fetch` in this repo.
//
//   npm run fetch -- Inter "Space Mono"

import { fetch } from '../../../cli/src/commands/fetch.ts';

process.exit(await fetch(process.argv.slice(2)));
