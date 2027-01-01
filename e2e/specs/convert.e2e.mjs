// A .docx dropped into a RAW folder becomes a note in the MD folder next to it (#339).
import { browser, expect } from '@wdio/globals';
import fs from 'node:fs';
import path from 'node:path';

const docx = fs.readFileSync(path.resolve(import.meta.dirname, '../fixtures/sample.docx')).toString('base64');
const RAW = 'Courses/Demo/RAW/Week 1';
const NOTE = 'Courses/Demo/MD/Week 1/sample.md';

const read = p => browser.executeObsidian(async ({ app }, f) =>
  (await app.vault.adapter.exists(f)) ? app.vault.adapter.read(f) : null, p);

describe('file conversion', () => {
  before(async () => {
    await browser.executeObsidian(async ({ app }) => {
      const p = app.plugins.plugins.itswiz;
      await p.saveData({ settings: { enableConversion: true, foldersAsked: true } });
      await app.plugins.disablePlugin('itswiz');
      await app.plugins.enablePlugin('itswiz');
    });
  });

  it('converts a .docx dropped into a RAW folder', async () => {
    await browser.executeObsidian(async ({ app }, dir, b64) => {
      let folder = '';
      for (const part of dir.split('/')) {
        folder = folder ? `${folder}/${part}` : part;
        if (!app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);
      }
      await app.vault.createBinary(`${dir}/sample.docx`, Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer);
    }, RAW, docx);

    await browser.waitUntil(async () => (await read(NOTE)) !== null, { timeout: 20000, timeoutMsg: `${NOTE} was not written` });
    const note = await read(NOTE);
    expect(note).toContain('type: material');
    expect(note).toContain('converter: office-text');
    expect(note).toContain('# Sample heading');
    expect(note).toContain('A paragraph with **bold words**.');
    expect(await read('Courses/Demo/MD/Week 1/_attachments/sample (copy).docx')).not.toBeNull();
  });
});
