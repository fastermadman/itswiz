'use strict';

// #333: stavekontrol. Hunspell er mocket med en lille ordliste; den rigtige binær prøves live.

const test = require('node:test');
const assert = require('node:assert');
const p = require('./_bootstrap.js');

const known = new Set(['spørg', 'så', 'efter', 'de', 'tre', 'og', 'samlet', 'klassens', 'når', 'nar', 'det', 'er', 'en', 'god', 'dag', 'hvad', 'søster']);
const sugg = { samiet: ['samlet'], kiassens: ['klassens'], Huad: ['Hvad', 'Hund'] };
const check = {
  unknown: async (words) => new Set(words.filter((w) => !known.has(w.toLowerCase()))),
  suggest: async (words) => new Map(words.map((w) => [w, sugg[w] ?? []])),
};

test('mojibake: Ă-mønstre rettes, lange først', () => {
  assert.deepStrictEqual(p.fixMojibake('Ărhus, pĂ¥, sĂ¸, vĂ¦re'), { text: 'Århus, på, sø, være', count: 4 });
  assert.deepStrictEqual(p.fixMojibake('intet her'), { text: 'intet her', count: 0 });
});

test('segmentering springer frontmatter, kode, links, citater over', () => {
  const t = '---\ntitle: Fejlx\n---\nen `kodex` [[Linkx]] [tekstx](http://x.dk) https://y.dk god\n```\nkodeblokx\n```\n> citatx\ndag';
  assert.deepStrictEqual(p.spellSegments(t), [{ line: 4, words: ['god'] }, { line: 9, words: ['dag'] }]);
});

test('tabt ø: varianter', () => {
  assert.deepStrictEqual(p.lostOVariants('Sporg'), ['Spørg']);
  assert.deepStrictEqual(p.lostOVariants('söster').sort(), ['søster']);
  assert.deepStrictEqual(p.lostOVariants('dag'), []);
});

test('parseHunspell læser *, & og #', () => {
  const m = p.parseHunspell('@(#) header\n*\n\n& samiet 2 0: samlet, samme\n\n# xyz 0\n\n', ['og', 'samiet', 'xyz']);
  assert.deepStrictEqual([...m.values()], [[], ['samlet', 'samme'], []]);
});

test('kategorier: tabt ø, entydig, flere forslag = kun rapport', async () => {
  const r = await p.spellcheckText('Sporg så efter de tre og det er en god dag\nsamiet og kiassens det er en god dag\nHuad det er en god dag\n' + 'det er en god dag og så\n'.repeat(5), check);
  assert.deepStrictEqual(r.findings.map((f) => [f.line, f.word, f.suggestion, f.category]), [
    [1, 'Sporg', 'Spørg', 'b'], [2, 'samiet', 'samlet', 'a'], [2, 'kiassens', 'klassens', 'a'], [3, 'Huad', 'Hvad / Hund', 'c'],
  ]);
});

test('sprogtjek: note over 15 % ukendt springes over; fremmed linje springes over', async () => {
  const no = await p.spellcheckText('Det var ikke noen fortelling i begynnelsen', check);
  assert.match(no.skipped, /ikke dansk/);
  const t = 'det er en god dag og så\n'.repeat(10) + 'the quick brown fox jumps\n';
  const r = await p.spellcheckText(t, check);
  assert.strictEqual(r.skipped, null);
  assert.strictEqual(r.skippedLines, 1);
  assert.deepStrictEqual(r.findings, []);
});

test('brugerordbog fjerner navne', async () => {
  const dict = p.parseUserDict('# navne\nOlrik\n\n');
  const r = await p.spellcheckText('det er en god dag og Olrik', check, dict);
  assert.deepStrictEqual(r.findings, []);
});

test('rapportformat', () => {
  const s = p.formatSpellReport('a.md', { skipped: null, findings: [{ line: 3, word: 'Sporg', suggestion: 'Spørg', category: 'b' }], skippedLines: 0, words: 10, unknown: 1 }, 12);
  assert.strictEqual(s, '## a.md  (12 ms, 10 ord, 1 ukendte)\n3\tSporg → Spørg\tb tabt ø\n');
});

test('2-bogstavsord, akkorder og dynamik springes over', () => {
  assert.deepStrictEqual(p.spellSegments('bl dk Gm Cmaj Fism fff sfz god dag'), [{ line: 1, words: ['god', 'dag'] }]);
});

test('tabt å i 2-bogstavsord: fast tabel, altid b', async () => {
  const r = await p.spellcheckText('Pa dag og sa god dag det er en god dag\n' + 'det er en god dag og så\n'.repeat(10), check);
  assert.deepStrictEqual(r.findings.map((f) => [f.word, f.suggestion, f.category]), [['Pa', 'På', 'b'], ['sa', 'så', 'b']]);
});

test('danske forkortelser godkendes med og uden punktum; bl.a. holdes samlet', async () => {
  assert.deepStrictEqual(p.spellSegments('bl.a. god dag')[0].words, ['bl.a.', 'god', 'dag']);
  const r = await p.spellcheckText('bl.a. evt pga. dvs Kap. god dag det er en god dag\n' + 'det er en god dag og så\n'.repeat(10), check);
  assert.deepStrictEqual(r.findings, []);
});

test('talesprog/nabosprog giver kun c', async () => {
  const sp = { ...check, suggest: async (w) => new Map(w.map((x) => [x, ['son']])) };
  const r = await p.spellcheckText('sån god dag det er en god dag\n' + 'det er en god dag og så\n'.repeat(10), sp);
  assert.deepStrictEqual(r.findings.map((f) => [f.word, f.category]), [['sån', 'c']]);
});

test('editDist1', () => {
  assert.ok(p.editDist1('orskellige', 'forskellige'));
  assert.ok(p.editDist1('samiet', 'samlet'));
  assert.ok(!p.editDist1('Zatmari', 'Maritza'));
  assert.ok(!p.editDist1('Babelsmyten', 'Skabelsesmyten'));
});

test('a kun ved afstand 1 og ikke for versaler; HTML-entiteter fjernes', async () => {
  const sp = { ...check, suggest: async (w) => new Map(w.map((x) => [x, [{ samiet: 'samlet', BUVM: 'BUM', Zatmari: 'Maritza' }[x]]])) };
  const r = await p.spellcheckText('samiet BUVM Zatmari &quot; god dag det er en god dag\n' + 'det er en god dag og så\n'.repeat(12), sp);
  assert.deepStrictEqual(r.findings.map((f) => [f.word, f.category]), [['samiet', 'a'], ['BUVM', 'c'], ['Zatmari', 'c']]);
});
