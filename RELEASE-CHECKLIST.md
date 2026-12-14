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
- [x] Brand positioning first-pass coverage: 353/353 records now have targeted review notes (batch 11: 22 new, eight matched STR rows and 14 official product/positioning records, some with partial evidence). This is coverage, not confirmation of all market tiers. Policy and other unresolved cases remain; see two-axis QA gate and batches 6–11 below.
- [ ] Two-axis brand guide: market tier and multi-label accommodation type split implemented (commits 48e28e2 and bcbb7af); classification and mock-DOM regression checks pass. Product tags derived conservatively from existing reviewed type fields; review provisional tags, 55 unresolved/multi-scale market assignments (as of batch 11), and mobile/desktop interaction before release. See taxonomy note below.
- [ ] Create final v1.0.0 tag and release.

Run `node scripts/validate-data.mjs` before each release. Do not treat an inaccessible or blocked source as proof of cancellation. Opening dates are subject to change.

## Batch 6 — Japan group brands (2026-12-14)
Data commit 012d9f1f54ce0d3311b0da29556db25ab67449db; four targeted records, no new brand or property records. STR HTML list checked without matching brand rows. 
- TRUNK: boutique lifestyle, retain lifestyle; https://www.trunk-base.com/en/about/ and https://www.tgn.co.jp/business/hotel/.
- Zentis: official upscale lifestyle/select-service, lifestyle → premium; first hotel Osaka in 2020, Japan origin confirmed; https://zentishotels.com/en/osaka/archive/202306274578/ and https://zentishotels.com/en/osaka/archive/202007153579/.
- The Prince Akatoki: official luxury, retain luxury; https://www.seibuprince.com/brands/the-prince-akatoki. No inferred brand-wide star rating.
- Policy: retain other/pending. Official current company listing https://www.princehotels.com/blog/about-us/ confirms brand affiliation; historical lifestyle positioning appears in indexed 2022 corporate overview https://www.staywellgroup.com/wp-content/uploads/2022/12/Staywell-Corporate-Overview_Online.pdf; direct PDF and screenshot failed, indexed-only evidence. No confirmation of current positioning or bookable hotels. Do not infer cancellation or operation.
- JSON parsed, brand count and unique IDs checked prior to update; full validator and browser smoke test not run in this turn.

## Batch 7 — Core luxury groups (2026-12-14)
Data commit 8343c3c397fce580494a0375002024b280628b52. 22 existing brands reviewed across 11 groups; no new brand or hotel records. 13 STR matches: Aman, Auberge Collection, Belmond Hotels (hotel-only scope), Capella, Dorchester Collection, Four Seasons, One & Only, Cordis, Eaton, Langham, Mandarin Oriental, New World, Rosewood. STR reference: https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales (February 2026).
- Cordis: official Upscale/full-service versus STR Luxury; retain luxury grouping for consistency with STR-based site grouping, explicitly distinguish official positioning and star-rating claim. Eaton: lifestyle → premium (STR Upscale), retain lifestyle as accommodation type. Ying’nFlo: official Upper Midscale/select-service; no confirmed STR row. https://www.langhamhospitalitygroup.com/en/media/latest-news/city-of-the-future-to-welcome-cordis-and-yingnflo/
- ATMA: official Ultra-luxury, sports and wellness, brand announced November 10, 2026; first project Miami scheduled completion 2031 (not an opening guarantee). Official PDF pages 1 and 3 visually inspected. https://www.aman.com/system/files/2026-11/ATMA-LAUNCH-PRESS-RELEASE.pdf
- Janu, Patina, Atlantis, Rare Finds, SIRO, EAST, Upper House: official product positioning recorded, independent STR not confirmed. Rare Finds spans boutique and luxury resorts; SIRO remains fitness/recovery lifestyle; EAST deliberately differentiates from conventional luxury. Sources stored per brand in data/brands.json.
- Rosewood official Ultra-luxury and New World Upper Upscale supported by official indexed text (direct group page returned limited text) plus independently verified STR rows; Asaya and Carlyle & Co. are non-hotel offerings. No new brand cards for those offerings.
- JSON parse, 353 total brands and unique brand IDs verified before write. Full validator, live browser smoke test, individual property eligibility and deployment status not verified in this turn. RC2 remains.

## Batch 8 — Minor, Banyan, Shangri-La and IHCL (2026-12-14)
Data commit 4d524275a6b9df7aa96e11fad3d9aadd035e3b5a. 39 existing brand records, 23 STR matches and 16 official-only records. No new brand or hotel entries. STR source https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales (February 2026 reference used in previous batches).
- Minor: 12 brands, 7 STR matches (Anantara Luxury; Avani, NH, Oaks Upscale; NH Collection, nhow, Tivoli Upper Upscale). Official luxury/premium/select groupings separately recorded, particularly Tivoli (official Luxury) and NH/Oaks (official Select). https://www.minorhotels.com/en/brands
- Banyan: 11 records, 7 STR matches (Angsana, Banyan Tree, Garrya Luxury; Cassia, Dhawa, Homm Upper Upscale; Folio Upscale). Cassia retains hotel residence product category, separate from STR; Homm official comparatively affordable and Folio functional. Escape, Veya and Heritage Collection are extensions; no inferred independent scales. Newmark portfolio heterogeneous; transaction ownership and completion not checked in this batch. https://www.groupbanyan.com/hotels-and-resorts
- Shangri-La: 5 records, 3 STR matches (Shangri-La Luxury; Hotel Jen and Traders Hotel Upscale). Signatures official ultra-luxury; Kerry retains premium editorial category with official luxury experience and five-star positioning noted, no independent STR match confirmed. https://www.shangri-la.com/brand/
- IHCL: 11 records, 6 STR matches (Taj and Tree of Life Luxury; Gateway and IHCL SeleQtions Upscale; Vivanta Upper Upscale; Ginger Midscale). Tree of Life sits in official Select Service business despite STR Luxury, explicitly separated. amã premium homestays, not conventional hotel inventory. Clarks marketing/distribution partnership, not ownership. https://www.ihcltata.com/press-room/ihcl-announces-select-service-business-organisation-to-accelerate-growth-across-ginger-tree-of-life-ama-stays-trails-and-qmin
- Verified JSON parses, unchanged count of 353 unique brand IDs and 289 positioning-source records before write. Individual hotel eligibility, full validator, live browser and deployment verification not performed in this batch. RC2 remains.

## Batch 9 — Luxury groups and distinctive brands (2026-12-14)
Data commit 6854949ba4a26db7690875e0edb25eb654478be5. 24 existing records; 12 exact STR brand/affiliation matches, 12 official positioning/product records without independent STR matches recorded. No hotel or brand count changes. STR HTML reference https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales (updated February 2026).
- Kempinski, Bristoria, NUO: official Key International brands https://keyhotels.com.cn/brands/; Kempinski STR Luxury, Bristoria official Upper Upscale, NUO official Chinese luxury/five-star. Joint-venture operation is not equivalent to ownership. No independent STR recorded for Bristoria or NUO.
- The Lux Collective: LUX* STR Luxury; SALT, SOCIO and Tamassa retain product-based classifications. https://www.theluxcollective.com/en/development/our-hotel-brands
- Starwood: 1 Hotel STR Luxury, Baccarat official luxury; Treehouse lifestyle and SH Collection distinctive portfolio retain editorial categories. https://www.starwoodhotels.com/our-company/our-brands . Current entity is SH Hotels & Resorts renamed in 2025, distinct from the acquired historical Starwood group. https://www.starwoodhotels.com/press-release/sh-hotels-resorts-becomes-starwood-hotels-marking-decade-transformation-and-growth
- Emaar: Address STR Luxury, Vida Upper Upscale, Rove Upper Midscale; Armani and Palace official product descriptions, retained prior editorial classifications. STR Palace Hotels is unrelated to Emaar; excluded homonym. Armani trademark ownership not rechecked. https://www.emaarhospitality.com/en/hotels-and-resorts/ ; https://www.rovehotels.com/en/development/
- Oberoi STR Luxury; Trident moved from luxury to premium per STR Upper Upscale, with official five-star positioning preserved separately. https://www.oberoihotels.com/en/about-us/
- COMO Metropolitan and Uma official product differentiation https://www.comohotels.com/about ; STR COMO Luxury aggregate not transferred to subseries.
- Peninsula, Oetker, Nobu, Jumeirah STR Luxury; historical awards and hotel-specific star ratings not extrapolated. Official source references saved per brand.
- JSON parsed, 353 unique brand IDs and 313 positioning-source records checked before write. Full validator, browser and deployment verification not performed; no new property-level eligibility or ownership audit. RC2 remains.

## Brand guide two-axis taxonomy (2026-12-14)
- View-level change only; data/brands.json and opening inventory unchanged. 353 brand records, 74 groups; 313 targeted positioning review records, 40 without. Original categories, sources and audit history retained.
- Market display counts: Ultra Luxury 6, Luxury 100, Upper Upscale 56, Upscale 54, Upper Midscale 26, Midscale 20, Economy 3, unresolved/multi-scale 88. Ultra Luxury is an editorial distinction and not an STR scale. 88 is not an unreviewed-brand count; includes 40 unreviewed plus 48 reviewed without a reliably assigned single tier. Explicit source scope exceptions for Mitsui Garden and Hotel Okura. STR and original positioning fields shown independently, including differences and notes.
- 12 multi-label product-type filters; 280 existing brands match at least one tag based on reviewed accommodationType text. This is a preliminary derived index, not a new source verification. 73 have no normalized tag, which does not imply no accommodation product. No assignment from unreviewed descriptions. Filter intersection supported; existing group/market/brand disclosure behavior and country tags retained.
- Tested 11 named classification cases and total/unique ID counts; executed saved brands.js in a mock DOM: 353 entries each once, 8 market and 12 product options, 14 results for Luxury + Lifestyle, EDITION included, alliances hidden during filters, Cassia search shows evidence. No actual browser, full validator or new deployment verified in this turn. RC2 remains.

## Batch 10 — Independent luxury and boutique groups (2026-12-14)
Data commit 33d6e445c5b48a365abf57df140b4b2a0762915c. 18 existing brand/series records reviewed; five exact STR matches (Montage, Pendry, The Leela, Firmdale, Red Carnation — all Luxury). STR February 2026 HTML https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales . Other records have official product/positioning evidence, no independently confirmed STR row recorded; Cheval Blanc and Maxx Royal retain editorial Luxury with caveats. Sources stored per brand. No new hotel or brand entries.
- Montage official Ultra-luxury vs Pendry Luxury, both STR Luxury: https://www.montageinternational.com/ .
- Murwab is Katara's operating platform specializing in upscale hotels/brands, not one independently benchmarked hotel brand. Retained pending group-relationship review, no singular market classification. https://www.katarahospitality.com/subsidiaries/
- Brach and Nolinski both Evok luxury portfolio, distinct lifestyle/design positioning; no inferred independent STR. https://www.evokcollection.com/press/evok-collection-press-kit/
- Updated mock-DOM rendering checked 353 unique entries; named market cases Montage ultra, Pendry luxury, Murwab unresolved passed. Current market grouping: Ultra Luxury 7, Luxury 116, Upper Upscale 56, Upscale 54, Upper Midscale 26, Midscale 20, Economy 3, unresolved/multi-scale 71. 297 entries have derived accommodation tags, not independent source verification of each tag. Full validator, real browser, deployment and individual property eligibility not checked in this batch. RC2 remains.

## Batch 11 — Remaining 22 brands and specialty portfolios (2026-12-14)
Data commit 0cb5d2ad120e75d1bb50da9597a6342927ee6f4c. First-pass targeted review coverage 353/353. Eight independent STR row matches: Baglioni, Palace Resort, The Chedi, Singita, Corinthia, Aethos, Fasano (Luxury), art'otel (Upper Upscale). Reference: https://www.costar.com/products/str-benchmark/resources/guidelines/str-chain-scales (February 2026). Fourteen other records contain official product/positioning evidence with limitations, not independently confirmed STR tiers. Sources and notes per record.
- Palace Resorts luxury/all-inclusive; Moon Palace family all-inclusive with independent market tier unresolved; Le Blanc adults-only Five Diamond, editorial Luxury only. https://www.thepalacecompany.com/press-room/palazzo-firenze-new-design
- Chedi current brand website https://www.chedihotels.com/ and corporate identity https://chedihospitality.com/about/; old GHM company-profile page inaccessible in this review. Corporate rename and relationship history still require separate audit. Sukhothai corporate directory includes Auberge Discovery Bay, not automatically another same-name luxury hotel. https://www.sukhothai.com/
- &Beyond direct lodging page yielded iframe only; indexed official lodging evidence retained with partial-access caveat. https://www.andbeyond.com/our-lodges/ . Vestige and Les Sources lack a defensible single market tier. Arena self-catering apartments are not necessarily serviced apartments; campsites not automatically hotel inventory.
- Current derived market distribution: Ultra Luxury 7, Luxury 131, Upper Upscale 57, Upscale 54, Upper Midscale 26, Midscale 20, Economy 3, unresolved/multi-scale 55. 318 records have at least one normalized product tag; 35 do not. Tested 353 unique records and mock-DOM rendering, and named cases Palace Resorts, Moon Palace Resorts and art’otel. No new brand or property entries. Full validator, live browser, current deployment, historical group relationships and property-level eligibility not checked in this batch. RC2 remains.
