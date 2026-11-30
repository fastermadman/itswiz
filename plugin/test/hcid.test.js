'use strict';
// #326: Hold Course id with fallback (hold-course#86).
const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('./_bootstrap.js');

test('prefers the new id', () => assert.equal(m.findHcId(() => true), 'its-hold-course'));
test('falls back to the old id', () => assert.equal(m.findHcId((id) => id === 'hold-course'), 'hold-course'));
test('null when neither is installed', () => assert.equal(m.findHcId(() => false), null));
test('plugin dir per config folder', () => {
  assert.equal(m.hcPluginDir('its-hold-course'), '.obsidian/plugins/its-hold-course');
  assert.equal(m.hcPluginDir('hold-course', '.obsidian-onyx'), '.obsidian-onyx/plugins/hold-course');
});
