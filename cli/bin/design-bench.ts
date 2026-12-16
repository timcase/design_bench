#!/usr/bin/env node
const COMMANDS = ['init', 'scaffold', 'build', 'dev', 'samples', 'fetch',
  'gallery'];
const usage = `Usage: design-bench <${COMMANDS.join(' | ')}>`;

const cmd = process.argv[2];
if (cmd === undefined || cmd === '--help' || cmd === '-h') {
  console.log(usage);
  process.exit(cmd === undefined ? 1 : 0);
}
if (cmd === 'scaffold') {
  const { scaffold } = await import('../src/commands/scaffold.ts');
  process.exit(await scaffold(process.argv.slice(3)));
}
if (cmd === 'build') {
  const { build } = await import('../src/commands/build.ts');
  process.exit(await build(process.argv.slice(3)));
}
if (cmd === 'dev') {
  const { dev } = await import('../src/commands/dev.ts');
  process.exit(await dev(process.argv.slice(3)));
}
if (cmd === 'init') {
  const { initCommand } = await import('../src/commands/init.ts');
  process.exit(initCommand(process.argv.slice(3)));
}
if (cmd === 'samples') {
  const { samples } = await import('../src/commands/samples.ts');
  process.exit(samples(process.argv.slice(3)));
}
if (cmd === 'fetch') {
  const { fetch } = await import('../src/commands/fetch.ts');
  process.exit(await fetch(process.argv.slice(3)));
}
if (cmd === 'gallery') {
  const { gallery } = await import('../src/commands/gallery.ts');
  process.exit(await gallery(process.argv.slice(3)));
}
console.error(`Unknown command: ${cmd}`);
console.error(usage);
process.exit(1);
