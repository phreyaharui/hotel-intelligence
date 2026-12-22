'use strict';
// Offline review queue. All writes are explicit and limited to maintenance files.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');

function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
function day(value) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().startsWith(value);
}
const taipeiDay = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date());
const digest = item => createHash('sha256').update(JSON.stringify([item.data, item.urls])).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
function save(file, body) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, body, { flag: 'wx' });
  fs.renameSync(tmp, file);
}

function validate(entry, today, key) {
  requireThat(['done', 'issue'].includes(entry.state) && day(entry.date) && entry.date <= today
    && (!entry.lastDone || day(entry.lastDone) && entry.lastDone <= entry.date)
    && (entry.due === undefined || day(entry.due) && entry.due >= entry.date)
    && /^[\da-f]{64}$/.test(entry.hash) && typeof entry.note === 'string'
    && !/[\u0000-\u001f]/.test(entry.note) && entry.note.length <= 180
    && (entry.state !== 'issue' || entry.note.trim())
    && Array.isArray(entry.sources) && (entry.state !== 'done' || entry.sources.length)
    && entry.sources.every(url => typeof url === 'string' && /^https:\/\/[^\s]+$/i.test(url)),
    'Invalid review ' + key + ' (check dates, source and note)');
}

// No age-based field is saved in the snapshot. Time alone never dirties the tree.
function inspect(item, entry, today) {
  const changed = !!entry && entry.hash !== digest(item);
  const issue = entry?.state === 'issue';
  const checked = [item.checked, entry?.lastDone, entry?.state === 'done' && entry.date].filter(Boolean).sort().at(-1);
  const due = changed || (entry?.due ? entry.due <= today :
    issue || !checked || checked.slice(0, 7) < today.slice(0, 7));
  const reason = changed ? '資料已變' : issue ? '待釐清' : !checked ? '無整筆日期'
    : due ? '到期' : '已記錄';
  return { ...item, entry, checked, issue, changed, due, reason };
}
function compare(a, b) {
  return Number(b.changed) - Number(a.changed) || Number(b.issue) - Number(a.issue)
    || Number(b.due) - Number(a.due) || (a.priority ?? 1) - (b.priority ?? 1)
    || (a.checked || '').localeCompare(b.checked || '') || a.id.localeCompare(b.id);
}
function snapshot(scope, name, items) {
  const dates = items.map(x => x.checked).filter(Boolean).sort();
  const count = key => items.filter(x => x[key]).length;
  const parts = [name, '`' + scope + '`', items.length, dates.length, dates.at(-1) || '—',
    count('issue'), count('changed')];
  return '| ' + parts.join(' | ') + ' |';
}

function run(argv, adapter, root, today = taipeiDay()) {
  const { scopes, read } = adapter;
  const { positionals, values } = parseArgs({
    args: argv, allowPositionals: true, options: {
      limit: { type: 'string' }, all: { type: 'boolean' }, year: { type: 'string' },
      status: { type: 'string' }, round: { type: 'string' }, offset: { type: 'string' },
      note: { type: 'string' }, date: { type: 'string' },
      due: { type: 'string' }, source: { type: 'string', multiple: true }, data: { type: 'boolean' }
    }
  });
  const [cmd = 'summary', target, state] = positionals;
  const args = {
    next: ['year', 'status', 'all', 'limit', 'round'], alerts: ['limit'], show: ['data', 'limit', 'offset'],
    record: ['note', 'date', 'due', 'source'], summary: [], refresh: [], check: []
  };
  const single = ['record', 'show'].includes(cmd);
  const many = ['summary', 'refresh', 'check'].includes(cmd);
  const [scope, id, extra] = (target || '').split(':');
  requireThat(Object.hasOwn(args, cmd) && Object.keys(values).every(k => args[cmd].includes(k))
    && positionals.length <= (cmd === 'record' ? 3 : 2)
    && (many && target === undefined || Object.hasOwn(scopes, scope))
    && (cmd !== 'check' || !target) && (single ? id && extra === undefined : id === undefined),
    'Use summary [scope], next <scope>, show <scope:id>, record <scope:id> done|issue, alerts <scope>, refresh or check. See PROGRESS.md.');
  const limit = Number(values.limit ?? 5);
  requireThat(Number.isSafeInteger(limit) && limit > 0 && limit <= 100, 'Limit must be 1–100');
  const offset = Number(values.offset ?? 0);
  requireThat(Number.isSafeInteger(offset) && offset >= 0, 'Invalid offset');
  if (values.round !== undefined) {
    requireThat(day(values.round) && values.round <= today && !values.all, 'Invalid round date or conflicting --all');
  }
  const folder = path.join(root, '.github', 'review');
  const progress = path.join(root, 'PROGRESS.md');
  if (cmd === 'check' && fs.existsSync(folder)) {
    for (const file of fs.readdirSync(folder)) {
      if (file.endsWith('.json')) requireThat(Object.hasOwn(scopes, file.slice(0, -5)), 'Unknown review file ' + file);
    }
  }
  const lines = [], rows = new Map();
  let write;
  for (const key of scope ? [scope] : Object.keys(scopes)) {
    const file = path.join(folder, key + '.json');
    const stored = fs.existsSync(file) ? json(file) : {};
    requireThat(stored && typeof stored === 'object' && !Array.isArray(stored), 'Invalid ledger ' + file);
    const ledger = Object.assign(Object.create(null), stored);
    const raw = read(key);
    const byId = new Map(raw.map(x => [x.id, x]));
    requireThat(raw.length === byId.size, 'Duplicate ID in ' + key);
    for (const x of raw) {
      requireThat(/^[\w.-]+$/.test(x.id) && x.label && x.file && x.data !== undefined &&
        Array.isArray(x.urls) && x.urls.every(url => typeof url === 'string' && /^https:\/\/\S+$/i.test(url))
        && (!x.checked || day(x.checked) && x.checked <= today), 'Invalid item ' + key + ':' + x.id);
    }
    for (const [ref, entry] of Object.entries(ledger)) {
      requireThat(byId.has(ref), 'Removed or renamed item, reconcile ledger: ' + key + ':' + ref);
      validate(entry, today, key + ':' + ref);
      if (entry.hash === digest(byId.get(ref))) {
        requireThat(entry.sources.every(url => byId.get(ref).urls.includes(url)), 'Unmatched source ' + ref);
      }
    }
    if (single) requireThat(byId.has(id), 'Unknown item ' + target);
    if (cmd === 'record') {
      const item = byId.get(id);
      const sources = (values.source ?? []).map(number => {
        requireThat(/^[1-9]\d*$/.test(number) && item.urls[number - 1], 'Use a source number from show');
        return item.urls[number - 1];
      });
      const prior = ledger[id];
      const lastDone = prior?.state === 'done' ? prior.date : prior?.lastDone;
      const entry = { state, lastDone: state === 'issue' ? lastDone : undefined, date: values.date ?? today, due: values.due, note: (values.note ?? '').trim(),
        sources: [...new Set(sources)], hash: digest(item) };
      validate(entry, today, target);
      requireThat(entry.date >= (ledger[id]?.date || '') && entry.date >= (item.checked || ''), 'Date predates existing review');
      ledger[id] = entry;
      write = () => save(file, JSON.stringify(ledger, null, 2) + '\n');
      lines.push([target, state, entry.date].join(' '));
    }
    const items = raw.map(x => inspect(x, ledger[x.id], today));
    const name = adapter.scopeLabel?.(scopes[key], items) ?? scopes[key];
    rows.set(key, snapshot(key, name, items));
    if (cmd === 'summary') {
      lines.push(key + ' ' + scopes[key] + '  到期或待查 ' + items.filter(x => x.due).length + '/' + items.length);
    } else if (cmd === 'show') {
      const { data, urls, ...item } = items.find(x => x.id === id);
      lines.push(JSON.stringify({ ...item, totalSources: urls.length,
        sources: urls.slice(offset, offset + limit).map((u, i) => [offset + i + 1, u]),
        data: values.data ? data : undefined }, null, 2));
    } else if (cmd === 'next' || cmd === 'alerts') {
      let queue;
      if (cmd === 'next') {
        // A targeted second pass can start mid-month without discarding normal monthly dates.
        const include = x => values.round ? x.changed || !x.entry || x.entry.date < values.round ||
          (x.issue && x.due) || (x.entry.due && x.entry.due <= today) : values.all || x.due;
        queue = items.filter(x => include(x) && (!values.year || values.year === x.year)
          && (!values.status || values.status === x.status)).sort(compare);
      } else {
        const report = json(path.join(root, 'source-review.json'));
        const bad = new Map(report.results.filter(x =>
          ['blocked_destination', 'tls_review', 'changed_host', 'missing', 'review_access'].includes(x.status))
          .map(x => [x.url, x.status]));
        const flagged = x => [...new Set(x.urls.map(u => bad.get(u.split('#')[0])).filter(Boolean))];
        queue = items.filter(x => flagged(x).length).map(x => ({ ...x, reason: flagged(x).join(',') }));
        lines.push('連線報告 ' + report.checkedAt + '，僅供複查');
      }
      lines.push(key + ' ' + queue.length + ' 筆，列出 ' + Math.min(queue.length, limit));
      for (const x of queue.slice(0, limit)) {
        lines.push([key + ':' + x.id, x.label, x.year, x.status, x.checked || '—', x.reason,
          x.entry?.note].filter(Boolean).join(' · '));
      }
    }
  }

  if (['check', 'refresh', 'record'].includes(cmd)) {
    const old = fs.readFileSync(progress, 'utf8');
    const start = '<!-- review:start -->', end = '<!-- review:end -->';
    const [head, block] = old.split(start);
    const [previous, tail] = (block || '').split(end);
    requireThat(tail !== undefined && old.split(start).length === 2 && old.split(end).length === 2,
      'Invalid PROGRESS.md markers');
    const table = ['| 範圍 | 代碼 | 項目 | 有查核日 | 最晚查核日 | 待釐清 | 紀錄後有變動 |',
      '| --- | --- | ---: | ---: | --- | ---: | ---: |'];
    for (const key of Object.keys(scopes)) {
      const row = rows.get(key) || previous.split('\n').find(line => line.includes('| `' + key + '` |'));
      requireThat(row, 'Run refresh to initialize all scopes');
      table.push(row);
    }
    const next = head + start + '\n' + table.join('\n') + '\n' + end + tail;
    if (cmd === 'check') {
      if (old !== next) lines.push('::warning::PROGRESS.md needs refresh. Run node scripts/review.cjs refresh');
      if (process.env.GITHUB_STEP_SUMMARY && require.main === module) {
        fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## 查核紀錄\n\n' + table.join('\n') + '\n');
      }
      lines.push('Review checks passed (' + rows.size + ' scopes)');
    } else {
      if (write) write();
      if (next !== old) save(progress, next);
    }
  }
  return lines.join('\n');
}

if (require.main === module) {
  try {
    const result = run(process.argv.slice(2), require('./review-items.cjs'), path.join(__dirname, '..'));
    if (result) console.log(result);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { run };
