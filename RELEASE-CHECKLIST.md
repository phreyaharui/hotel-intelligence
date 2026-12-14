# Hotel Intelligence — V1.0 RC2

Release candidate, not a final release.

- 344 in-scope hotels in 65 markets; 266 official-source records.
- 69 groups, 316 brands, 106 history entries, 8 alliances.
- Two out-of-scope records retained separately.
- 15 first-level administrative divisions remain unconfirmed.

## Release gates
- [x] Data integrity and headline count checks (simulated against repository data).
- [x] Shared navigation and version identifiers.
- [x] Creator attribution.
- [ ] GitHub Actions successful run.
- [ ] Public GitHub Pages deployment and mobile/desktop smoke test.
- [ ] Source URL availability review (HTTP success alone does not establish factual accuracy).
- [ ] Create final v1.0.0 tag and release.

Run `node scripts/validate-data.mjs` before each release. Do not treat an inaccessible or blocked source as proof of cancellation. Opening dates are subject to change.
