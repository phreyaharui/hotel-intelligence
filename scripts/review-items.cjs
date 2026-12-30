'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');

const regions = {
  taiwan: '台灣', japan: '日本', korea: '韓國', china: '中國', asia: '亞洲其他地區',
  europe: '歐洲', mea: '中東與非洲', americas: '美洲', oceania: '大洋洲'
};
const scopes = {};
for (const [key, name] of Object.entries(regions)) {
  scopes[key] = name + '開幕';
  scopes['booking-' + key] = name + '訂房';
}
Object.assign(scopes, {
  groups: '飯店集團', brands: '飯店品牌', alliances: '飯店聯盟', memberships: '會員制度'
});

const load = file => JSON.parse(readFileSync(join(__dirname, '..', file), 'utf8'));
const keyFor = (...parts) => createHash('sha256')
  .update(JSON.stringify(parts).normalize('NFC').toLowerCase()).digest('hex').slice(0, 16);

// Include nested evidence (e.g. ownership, history, supporting sources) once.
function sources(data) {
  const urls = new Set();
  function visit(value) {
    if (typeof value === 'string' && /^https:\/\/\S+$/i.test(value)) urls.add(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  }
  visit(data);
  return [...urls];
}

function hotels(region, reservations) {
  const file = 'data/' + region + '.json';
  return load(file).filter(h => !h.outOfScope && (!reservations || h.row[4] === '2027' || h.booking))
    .map(h => {
      const { booking, bookingStatus, ...opening } = h;
      const [label, market, , , year, , source] = h.row;
      // Append renames to previousNames. Keep the oldest name first for a stable key.
      const id = keyFor(market, h.previousNames?.[0] || label);
      const item = { id, label, file, year };
      if (!reservations) {
        return { ...item, data: opening, urls: sources(opening), checked: h.checked,
          priority: h.risk ? 0 : year === '2027' ? 1 : 2 };
      }
      // A new opening review alone must never advance a reservation review.
      const data = { booking, bookingStatus, source, links: h.links, year, timing: h.row[5] };
      return { ...item, data, urls: sources(data), checked: booking?.checked,
        status: booking?.status || 'unknown', priority: booking?.status === 'open' ? 1 : 0 };
    });
}

function read(scope) {
  if (!Object.hasOwn(scopes, scope)) throw new Error('Unknown review scope: ' + scope);
  if (Object.hasOwn(regions, scope)) return hotels(scope, false);
  if (scope.startsWith('booking-')) return hotels(scope.slice(8), true);
  const file = scope === 'memberships' ? 'data/memberships.json' : 'data/brands.json';
  const content = load(file);
  const item = data => ({
    id: data.id || keyFor(data.name), label: data.name, file, data, urls: sources(data)
  });
  if (scope === 'memberships') return content.map(plan => ({ ...item(plan), checked: plan.checked }));
  if (scope === 'alliances') return content.alliances.map(item);
  if (scope === 'groups') return content.groups.map(({ brands, ...group }) =>
    item({ ...group, brandIds: brands.map(b => b.id).sort() }));
  // A field-specific positioning check does not certify the entire brand profile.
  return content.groups.flatMap(group => group.brands.map(brand => ({
    ...item({ ...brand, groupId: group.id }),
    priority: brand.positioningReviewStatus === 'unresolved' ? 0 : 1
  })));
}

function scopeLabel(name, items) {
  const tracked = items.filter(x => x.status && x.year === '2027');
  if (tracked.length) {
    const sum = status => tracked.filter(x => x.status === status).length;
    name += '（2027 年 ' + tracked.length + ' 間，' + sum('open') + ' 間開放）';
  }
  return name;
}

module.exports = { scopes, read, scopeLabel };
