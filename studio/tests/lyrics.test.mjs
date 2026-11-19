import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLyrics, syllables, estimateTimings, alignToTranscript, tidy, toSrt } from '../scripts/lib/lyrics.mjs';
import { validateCaptions } from '../scripts/lib/validate.mjs';

test('syllabes françaises approximatives', () => {
  assert.equal(syllables('table'), 1);
  assert.equal(syllables('malheurs'), 2);
  assert.equal(syllables('84'), 2);
  assert.ok(syllables('histoire') >= 2);
});

test('sections, ad-libs, mots collés', () => {
  const l = parseLyrics('[Refrain]\nJ\'rends pas fier (Parle pas)\n\n8-4 City');
  assert.equal(l.length, 2);
  assert.equal(l[0].section, 'Refrain');
  assert.deepEqual(l[0].words.map((w) => w.adlib), [false, false, false, true, true]);
  assert.equal(l[1].words[0].text, '8-4');
});

test('estimation : croissante, sans chevauchement, valide', () => {
  const lines = estimateTimings(parseLyrics('un deux trois\nquatre cinq six sept\nhuit'), { start: 1 });
  const v = validateCaptions({ lines });
  assert.ok(v.ok, v.errors.join());
  assert.equal(lines[0].start, 1);
  assert.ok(lines[1].start > lines[0].end);
});

test('estimation étirée sur la durée de l\'audio', () => {
  const lines = estimateTimings(parseLyrics('a b c\nd e f'), { start: 1, total: 30 });
  assert.ok(Math.abs(lines.at(-1).end - 28) < 0.01);
});

test('alignement sur une transcription imparfaite', () => {
  const lines = parseLyrics('le soleil se lève\nsur la ville');
  const tr = [
    { word: 'euh', start: 0.2, end: 0.4 }, { word: 'le', start: 1, end: 1.1 }, { word: 'soleil', start: 1.1, end: 1.6 },
    { word: 'se', start: 1.6, end: 1.7 }, { word: 'lèvent', start: 1.7, end: 2.2 },
    { word: 'sur', start: 3, end: 3.2 }, { word: 'ville', start: 3.5, end: 4 },
  ];
  const { lines: out, coverage } = alignToTranscript(lines, tr);
  assert.ok(coverage > 0.8);
  assert.equal(out[0].start, 1);
  assert.equal(out[1].end, 4);
  const la = out[1].words[1];
  assert.ok(la.interpolated && la.start >= 3.2 && la.end <= 3.5 + 1e-9);
});

test('tidy : durée minimale sans déborder sur la ligne suivante', () => {
  const l = tidy([{ id: 'a', start: 0, end: 0.1, words: [] }, { id: 'b', start: 0.3, end: 1, words: [] }]);
  assert.ok(l[0].end <= 0.25 + 1e-9);
});

test('validation : chevauchement et dépassement audio détectés', () => {
  const v = validateCaptions({ lines: [{ id: 'a', start: 0, end: 2, words: [] }, { id: 'b', start: 1, end: 5, words: [] }] }, { audioDuration: 4 });
  assert.equal(v.ok, false);
  assert.equal(v.errors.length, 2);
});

test('SRT', () => {
  assert.match(toSrt([{ start: 61.5, end: 62, text: 'x' }]), /00:01:01,500 --> 00:01:02,000/);
});
