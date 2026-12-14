# Incremental source content review — 2026-12-14

Baseline: source-audit artifact 16724826126, run 49229903136, audited commit 30055509. Original runner results: 325 reachable, 79 review_access (59 HTTP 403, 6 HTTP 429, 4 HTTP 500, 10 network), no 404/410. These historical results must not be overwritten. The source list has changed since that audit.

Method: retrieve indexed official page content through web search/retrieval, not a repeat runner HTTP audit. Findings confirm official page content is retrievable, not that direct runner requests now succeed or that all hotel opening details remain current. Original URLs retained. No hotel removed.

| Source | Original HTTP | Content review | URL |
|---|---|---|---|
| Andaz Hiroshima | 403 | Official content found | https://newsroom.hyatt.com/102725-Hyatt-Announces-Plans-for-Andaz-Hiroshima |
| Andaz Hong Kong | 403 | Official content found | https://newsroom.hyatt.com/102725-Hyatt-Announces-Plans-for-First-Andaz-Hotel-in-Hong-Kong |
| Alila Sengokuhara Hakone | 403 | Official content found | https://newsroom.hyatt.com/Introducing_Alila_Sengokuhara_Hakone_A_Mindful_Mountain_Retreat_for_Japans_Onsen_Country |
| Park Hyatt Lisbon | 403 | Official content found | https://newsroom.hyatt.com/parkhyattlisbon |
| Park Hyatt Comporta | 403 | Official content found | https://newsroom.hyatt.com/parkhyattcomporta |
| Magna | 403 | Official content found | https://newsroom.hyatt.com/2024-09-30-Hyatt-Announces-Plans-for-Two-Hotels-in-Magna%2C-NEOMs-Luxury-Coastal-Destination |
| Mexico openings | 403 | Official content found | https://newsroom.hyatt.com/MexicoOpenings2026 |
| Nobu Danang | 403 | Official content found | https://www.nobuhotels.com/hotel-collection/nobu-hotel-danang/ |
| Nobu Algarve | 403 | Official content found | https://www.nobuhotels.com/hotel-collection/algarve/ |
| Nobu Sofia | 403 | Official content found | https://www.nobuhotels.com/hotel-collection/sofia/ |

Batch 1: 10 of 79 reviewed for official content. Hyatt-related hostnames accounted for 15 of 79 original access/network results; Nobu accounted for seven. Prioritize official project announcements, then corporate history sources. Re-audit changed/new primary URLs separately. Do not relabel 403 as 200 without a new runner result.

## Batch 2 — 2026-12-14

Matched 15 exact original URLs against the archived source-audit.json. Ten yielded direct official page text; five yielded only official search-index evidence (direct retrieval failed). Indexed evidence is weaker, may be stale, and does not resolve direct access. No historical runner HTTP status was changed.

| Source | Original HTTP | Content review | URL |
|---|---|---|---|
| Dorchester Tokyo | 403 | Direct official content; 2028/2029 conflict | https://media.dorchestercollection.com/tokyo/?lang=eng |
| Hotel Principe di Savoia | 403 | Direct official content; closure Jan 2027, reopen 2029 | https://media.dorchestercollection.com/dorchester-collection-announces-the-restoration-of-hotel-principe-di-savoia-milan/?lang=eng |
| The Alba | 403 | Direct official content; 2028 | https://media.dorchestercollection.com/the-alba/?lang=eng |
| Dorchester about | 403 | Direct official content | https://www.dorchestercollection.com/about-us |
| Dorchester portfolio | 403 | Direct official content | https://www.dorchestercollection.com/our-hotels |
| Rosewood Seoul | 403 | Official search index only; direct retrieval failed; conflicting years | https://www.rosewoodhotels.com/sc/seoul |
| Rosewood Ningbo | network | Official search index only; direct retrieval failed; alternate mobile page has outdated 2024 text | https://www.rosewoodhotels.com/en/ningbo |
| Anantara Dragon Seseh | 403 | Direct official content; 2028 | https://www.anantara.com/en/dragon-seseh-bali |
| Dukes London | network | Official search index only; direct retrieval failed; Q2 2027 corroborated by other indexed release | https://media.minorhotels.com/en-GLO/272679-minor-hotels-to-bring-minor-reserve-collection-to-the-uk-with-reimagining-of-london-s-iconic-dukes/ |
| Minor 2027 openings | network | Official search index only; direct retrieval failed | https://media.minorhotels.com/en-GLO/274283-new-minor-hotels-openings-in-2027/ |
| Hotel Palace Portoroz | 403 | Direct official content | https://www.minorhotels.com/en/destinations/slovenia/portoroz/hotel-palace-portoroz-minor-reserve-collection |
| Minor brands | 403 | Direct official content | https://www.minorhotels.com/en/brands |
| Swire group | 500 | Direct official content | https://www.swirehotels.com/en/our-story/who-we-are/ |
| Upper House rebrand | 500 | Direct official content; 15 Oct 2025 | https://www.swirehotels.com/en/our-story/media/press-release/sh/2025/uh-rebrand/ |
| Swire/The Set alliance | 500 | Official search index only; direct retrieval failed; historic 2022 announcement | https://www.swirehotels.com/en/our-story/media/press-release/sh/2022/the-house-collective-joins-with-luxury-hospitality-group-the-set-collection-as-inaugural-partner/ |

Cumulative: 25 of 79 reviewed (10 batch-1 official-content findings, 10 batch-2 direct official page findings, 5 batch-2 indexed-only findings); 54 not yet reviewed. The five indexed-only URLs still need direct-access/content rechecking. Updated three hotel records: Anantara Dragon Seseh to 2028, Rosewood Seoul to TBA with conflicting 2027/2028 evidence, and Tokyo Dorchester TBA retained with developer schedule and conflicting brand dates. All original primary URLs retained.
