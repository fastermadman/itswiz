'use strict';

// #262: several files in one MinerU batch.

const test = require('node:test');
const assert = require('node:assert');
const { mineruBatch, MineruError } = require('./_bootstrap.js');

function item(name, ranges = null) {
  const it = { name, ranges, bytes: name, settled: null, value: null };
  it.resolve = (zips) => { it.settled ??= 'ok'; it.value ??= zips; };
  it.reject = (err) => { it.settled ??= 'error'; it.value ??= err; };
  return it;
}

// polls: one function (files) -> extract_result (or a throw) per GET; refuse: file names MinerU will not take.
function fakeIo(polls, { refuse = [], failUpload = [] } = {}) {
  const log = [];
  let files;
  return {
    log,
    request: async (method, path, body) => {
      if (method === 'POST') {
        log.push(`POST ${body.files.map((f) => f.name).join(',')}`);
        if (body.files.some((f) => refuse.includes(f.name))) return { code: -1, msg: 'no' };
        files = body.files;
        return { code: 0, data: { batch_id: 'b', file_urls: files.map((f) => `u:${f.data_id}`) } };
      }
      return { data: { extract_result: polls.shift()(files) } };
    },
    upload: async (url, bytes, name) => {
      if (failUpload.includes(name)) throw new Error('upload HTTP 500');
      log.push(`PUT ${name}`);
    },
    download: async (url) => { log.push(`GET ${url}`); return url; },
    sleep: async () => { log.push('sleep'); },
  };
}

const state = (states) => (files) => files.map((f) => ({
  data_id: f.data_id,
  state: states[f.name] ?? 'done',
  err_msg: 'broken file',
  full_zip_url: `zip:${f.data_id}`,
}));

test('one call for all files; each is settled as soon as it is done, a failed one alone', async () => {
  const [a, b, c] = [item('a.pdf'), item('b.pdf'), item('c.pdf')];
  const io = fakeIo([state({ 'b.pdf': 'running', 'c.pdf': 'failed' }), state({ 'c.pdf': 'failed' })]);
  await mineruBatch([a, b, c], io);
  assert.deepStrictEqual(io.log, ['POST a.pdf,b.pdf,c.pdf', 'PUT a.pdf', 'PUT b.pdf', 'PUT c.pdf', 'GET zip:itswiz-0-0', 'sleep', 'GET zip:itswiz-1-0']);
  assert.deepStrictEqual([a.settled, b.settled, c.settled], ['ok', 'ok', 'error']);
  assert.ok(c.value instanceof MineruError);
});

test('a split PDF gets its zips in page order', async () => {
  const big = item('big.pdf', ['1-100', '101-200', '201-201']);
  await mineruBatch([big], fakeIo([(files) => state({})(files).reverse()]));
  assert.deepStrictEqual(big.value, ['zip:itswiz-0-0', 'zip:itswiz-0-1', 'zip:itswiz-0-2']);
});

test('a refused batch is retried one file at a time', async () => {
  const [a, bad] = [item('a.pdf'), item('bad.pdf')];
  const io = fakeIo([state({})], { refuse: ['bad.pdf'] });
  await mineruBatch([a, bad], io);
  assert.deepStrictEqual([a.settled, bad.settled], ['ok', 'error']);
  assert.ok(bad.value instanceof MineruError);
});

test('a failed upload or a passing poll error does not stop the others', async () => {
  const [a, b] = [item('a.pdf'), item('b.pdf')];
  const down = () => { throw new Error('MinerU HTTP 502'); };
  await mineruBatch([a, b], fakeIo([down, down, state({})], { failUpload: ['a.pdf'] }));
  assert.deepStrictEqual([a.settled, b.settled], ['error', 'ok']);
  assert.ok(!(a.value instanceof MineruError)); // tried again at the next start
});

test('three poll errors in a row reject what is left, as transient', async () => {
  const a = item('a.pdf');
  const down = () => { throw new Error('MinerU HTTP 502'); };
  await mineruBatch([a], fakeIo([down, down, down]));
  assert.strictEqual(a.settled, 'error');
  assert.ok(!(a.value instanceof MineruError));
});
