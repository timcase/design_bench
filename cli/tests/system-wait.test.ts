import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stylesheetsSettled } from '../system/wait.js';

test('a failed link that never fires again still settles', async () => {
  const dead = { sheet: null };
  const ok = { sheet: {} };
  await stylesheetsSettled([dead, ok], 20);
});

test('a link settles early when its load event fires', async () => {
  const l: { sheet: null; onload?: () => void } = { sheet: null };
  const p = stylesheetsSettled([l], 5000);
  l.onload!();
  await p;
});
