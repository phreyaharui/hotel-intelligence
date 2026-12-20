'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), vm = require('node:vm');
const env = {URL};
vm.runInNewContext(fs.readFileSync('source-links.js','utf8'),env);
const expected = 'https://example.org/research?x=1&lang=zh-TW#section';
assert.equal(env.sourceAddress(expected), expected);
for (const value of ['http://example.org','//example.org','https://user@example.org','https://127.0.0.1','file:///example','data:,example','',null]) {
  assert.equal(env.sourceAddress(value), '');
}
console.log('Source link checks passed');
