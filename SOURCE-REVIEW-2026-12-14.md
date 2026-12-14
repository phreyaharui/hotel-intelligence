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

10 of 79 reviewed for official content; remaining 69 pending content review. Hyatt-related hostnames accounted for 15 of 79 original access/network results; Nobu accounted for seven. Prioritize official project announcements, then corporate history sources. Re-audit changed/new primary URLs separately. Do not relabel 403 as 200 without a new runner result.
