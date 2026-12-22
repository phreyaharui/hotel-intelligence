'use strict';
const assert = require('node:assert/strict');
const { scopes, read } = require('./review-items.cjs');

assert.throws(() => read('../data/taiwan'), /Unknown review scope/);
assert.throws(() => read('constructor'), /Unknown review scope/);
for (const scope of Object.keys(scopes)) {
  const items = read(scope);
  assert.equal(new Set(items.map(x => x.id)).size, items.length, scope + ' duplicate keys');
  for (const x of items) {
    assert.match(x.id, /^[A-Za-z0-9_.-]+$/);
    assert.ok(x.label && x.urls.length, scope + ':' + x.id);
    assert.equal(new Set(x.urls).size, x.urls.length);
    for (const url of x.urls) assert.equal(new URL(url).protocol, 'https:');
  }
  if (!scope.startsWith('booking-')) continue;
  const region = scope.slice(8);
  const active = require('../data/' + region + '.json').filter(x => !x.outOfScope);
  const openings = read(region);
  assert.equal(openings.length, active.length);
  const expected = active.filter(h => h.row[4] === '2027' || h.booking);
  assert.equal(items.length, expected.length);
  for (const h of active) {
    const x = openings.find(x => x.label === h.row[0] && x.data.row[1] === h.row[1]);
    assert.ok(x && x.urls.includes(h.row[6]));
    assert.equal(x.checked, h.checked);
    assert.ok(!('booking' in x.data) && !('bookingStatus' in x.data));
    const b = items.find(b => b.id === x.id);
    if (!expected.includes(h)) {
      assert.equal(b, undefined);
      continue;
    }
    assert.equal(b.year, h.row[4]);
    assert.equal(b.checked, h.booking?.checked);
    assert.equal(b.status, h.booking?.status || 'unknown');
    assert.ok(b.urls.includes(h.row[6]));
    if (h.booking?.url) assert.equal(b.urls[0], h.booking.url);
  }
}

const directory = require('../data/brands.json');
const groups = read('groups');
const brands = read('brands');
assert.equal(groups.length, directory.groups.length);
assert.equal(brands.length, directory.groups.flatMap(g => g.brands).length);
assert.equal(read('alliances').length, directory.alliances.length);
for (const group of groups) assert.ok(!('brands' in group.data));
for (const brand of brands) {
  assert.equal(brand.checked, undefined);
  assert.ok(groups.find(g => g.id === brand.data.groupId).data.brandIds.includes(brand.id));
}
for (const plan of read('memberships')) {
  assert.equal(plan.checked, plan.data.checked);
  for (const s of plan.data.sources) assert.ok(plan.urls.includes(s.url));
}
console.log('Hotel review scopes and independent reservation dates passed');
