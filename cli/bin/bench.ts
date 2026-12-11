#!/usr/bin/env node
// Repo-root dev mode: node cli/bin/bench.ts [system <example>]
import { bench } from '../src/commands/bench.ts';

process.exit(await bench(process.argv.slice(2)));
