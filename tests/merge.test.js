'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { merge3 } = require('../merge.js');

test('merge3: identical edits collapse', () => assert.strictEqual(merge3('a', 'b', 'b'), 'b'));
test('merge3: only mine changed', () => assert.strictEqual(merge3('hello', 'hello world', 'hello'), 'hello world'));
test('merge3: only theirs changed', () => assert.strictEqual(merge3('hello', 'hello', 'oh hello'), 'oh hello'));
test('merge3: edits at both ends are both kept', () => assert.strictEqual(merge3('middle', 'start middle', 'middle end'), 'start middle end'));
test('merge3: different lines both applied', () => {
  const base = 'one\ntwo\nthree';
  const out = merge3(base, 'ONE\ntwo\nthree', 'one\ntwo\nTHREE');
  assert.strictEqual(out, 'ONE\ntwo\nTHREE');
});
test('merge3: clash on same line keeps both versions, loses neither', () => {
  const out = merge3('x\nold\ny', 'x\nmine\ny', 'x\ntheirs\ny');
  assert.ok(out.includes('mine') && out.includes('theirs'), out);
  assert.ok(!out.includes('old'));
});
test('merge3: empty base', () => {
  const out = merge3('', 'mine', 'theirs');
  assert.ok(out.includes('mine') && out.includes('theirs'));
});
test('merge3: deleting everything on one side', () => assert.strictEqual(merge3('abc', '', 'abc'), ''));
test('merge3: unicode / emoji survive', () => {
  const out = merge3('hi', 'hi 😀', 'नमस्ते hi');
  assert.ok(out.includes('😀') && out.includes('नमस्ते'));
});
test('merge3: huge inputs do not hang (size guard)', () => {
  const big = Array.from({ length: 3000 }, (_, i) => 'line' + i).join('\n');
  const t0 = Date.now();
  const out = merge3(big, big + '\nA', 'B\n' + big);
  assert.ok(Date.now() - t0 < 5000);
  assert.ok(out.includes('A') && out.includes('B'));
});
