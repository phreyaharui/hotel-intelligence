# Hotel Intelligence — V1.0 RC2

Release candidate, not a final release.

- 344 in-scope hotels in 65 markets; 267 official-source records.
- 74 groups, 353 brands/series, 160 history entries, 8 alliances.
- Two out-of-scope records retained separately.
- 10 first-level administrative divisions remain unfilled (including markets without directly comparable first-level administrative divisions).

## Release gates
- [x] Data integrity and headline count checks (simulated against repository data).
- [x] Shared navigation and version identifiers.
- [x] Creator attribution.
- [x] GitHub Actions successful run (49229903034).
- [x] Public GitHub Pages HTTP and RC2 version checks (49225530465; second run 49229903136 step also completed).
- [ ] Mobile/desktop browser visual and interaction smoke test.
- [x] Initial primary-source URL audit: 404 checked; 323 reachable, 79 access/network issues, 2 HTTP 404/410 (49225530465).
- [x] Replace two reported missing primary links (Regent Kyoto and Accor/Ennismore; commits 0c89f16b and 7d0a6d8f).
- [x] Second source audit 49229903136 completed: 325 reachable, 79 access/network issues (403:59, 429:6, 500:4, network:10), zero HTTP 404/410. Access issues remain maintenance items; HTTP success alone does not establish factual accuracy.
- [ ] Incremental access-content review: 25 of the original 79 access/network URLs have been reviewed via web retrieval on 2026-12-14 (10 first-batch content findings, 10 second-batch direct page findings, 5 indexed-only findings still requiring direct-access review); 54 remain untouched. This does not change the original runner HTTP results. See SOURCE-REVIEW-2026-12-14.md.
- [ ] Brand positioning audit: 353 entries structurally screened; 224 have targeted positioning review records (batch 5: 45 new, 16 matched STR rows including aggregate-scope matches, 29 official product/position only). 129 lack targeted review records. Japanese/Korean unresolved entries: Take and Give Needs (T&G) / TRUNK; Palace Hotel Group / Zentis; Seibu Prince Hotels Worldwide / The Prince Akatoki; Seibu Prince Hotels Worldwide / Policy. Independent scales and official market positioning remain separate; no individual-hotel verification. See BRAND-POSITIONING-AUDIT-BATCH5-2026-12-14.md and earlier audit notes.
- [ ] Create final v1.0.0 tag and release.

Run `node scripts/validate-data.mjs` before each release. Do not treat an inaccessible or blocked source as proof of cancellation. Opening dates are subject to change.
