// Stavekontrol (#333), tør kørsel over mapper: kun rapport, ingen note ændres (heller ikke Ă-reglerne).
// Kun .md-filer under en MD/-mappe; dot-mapper (.obsidian, .stversions) springes over.
//
//   node plugin/scripts/spellcheck.js ~/ViaVault [--ordbog ~/ViaVault/itswiz-ordbog.txt] > rapport.md
//
// Til sidst et tælletrin: hyppigste ukendte ord, fejlmønstre og navneforslag til brugerordbogen.

const fs = require('node:fs');
const path = require('node:path');
const p = require('../test/_bootstrap.js'); // samme 'obsidian'-attrap som testene

const args = process.argv.slice(2);
const oi = args.indexOf('--ordbog');
const dict = oi >= 0 ? p.parseUserDict(fs.readFileSync(args.splice(oi, 2)[1], 'utf8')) : new Set();
const files = args.flatMap((d) => fs.readdirSync(d, { recursive: true }).map((f) => path.join(d, f)))
  .filter((f) => f.endsWith('.md') && f.split(path.sep).includes('MD') && !f.split(path.sep).some((s) => s.startsWith('.')));

const check = async (w) => p.parseHunspell(await p.runHunspell(w), w);

(async () => {
  const freq = new Map(); // ord → {n, notes:Set}
  const cats = { a: 0, b: 0, c: 0 };
  const folders = new Map();
  let skipped = 0, ms = 0, mojibake = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    const t0 = Date.now();
    const r = await p.spellcheckText(text, check, dict);
    const dt = Date.now() - t0;
    ms += dt;
    mojibake += p.fixMojibake(text).count;
    const dir = path.dirname(f).split(`${path.sep}MD`)[0] + '/MD';
    folders.set(dir, (folders.get(dir) ?? 0) + 1);
    console.log(p.formatSpellReport(f, r, dt));
    if (r.skipped) { skipped++; continue; }
    for (const x of r.findings) {
      cats[x.category]++;
      const e = freq.get(x.word) ?? { n: 0, notes: new Set(), cat: x.category, s: x.suggestion };
      e.n++; e.notes.add(f); freq.set(x.word, e);
    }
  }
  const top = [...freq].sort((a, b) => b[1].n - a[1].n);
  console.log(`# Tælletrin\n\n${files.length} noter i ${folders.size} mapper, ${skipped} sprunget over (ikke dansk), i alt ${ms} ms (${Math.round(ms / files.length)} ms/note)`);
  console.log(`Fund: a entydig ${cats.a}, b tabt ø ${cats.b}, c usikker ${cats.c}; Ă-mønstre der ville blive auto-rettet: ${mojibake}\n`);
  console.log('## Mapper\n' + [...folders].map(([d, n]) => `${n}\t${d}`).join('\n'));
  console.log('\n## Hyppigste ukendte ord (top 60)\n' + top.slice(0, 60).map(([w, e]) => `${e.n}\t${e.notes.size} noter\t${w} → ${e.s || '?'}\t${e.cat}`).join('\n'));
  console.log('\n## Forslag til brugerordbog (stort begyndelsesbogstav, kategori c, i ≥3 noter)\n' +
    top.filter(([w, e]) => /^\p{Lu}\p{Ll}/u.test(w) && e.cat === 'c' && e.notes.size >= 3).map(([w]) => w).join('\n'));
})();
