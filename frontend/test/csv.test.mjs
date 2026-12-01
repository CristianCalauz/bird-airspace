import assert from 'node:assert/strict';
import test from 'node:test';
import { csvDataUrl, csvText } from '../src/csv.ts';

test('escapes archive labels as single text cells', () => {
  assert.equal(csvText('Paqe, called "Peace"'), '"Paqe, called ""Peace"""');
  assert.equal(csvText(' =1+1'), '"\' =1+1"');
});

test('keeps UTF-8 names and CSV line endings in the download', () => {
  const csv = '\uFEFFtrack,bird\r\nkosova-2017/ana,"Ana · Autumn 2017"\r\n';
  assert.equal(decodeURIComponent(csvDataUrl(csv).split(',')[1]), csv);
});
