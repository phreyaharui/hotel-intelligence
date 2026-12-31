# Editorial scope — Hotel Intelligence

Approved 2026-12-14. Apply to future edits and incremental reviews; no blanket re-research of validated content.

## Group
Corporate foundation, ownership, acquisitions, alliances, management and franchise strategy, relationship between brands. Maintain dated sourced history entries. Distinguish asset ownership, corporate equity and brand management.

### Historical origin and current headquarters

The group country represents the documented historical origin of the hospitality business or its continuous corporate predecessor. It does not automatically follow a later acquisition, shareholder nationality, current domicile, or the first property. Record the present global corporate headquarters separately using operator statements or principal executive-office evidence; a regional office or legal registration alone is insufficient. Preserve uncertain facts and conflicting histories rather than guessing. A brand defaults to the historical group country unless documented independent origin or distinct historical joint-venture lineage warrants an exception. Keep the first property location independently recorded.

## Brand
Brand origins, positioning, service philosophy, design approach, development direction and industry influence. Include representative properties only when necessary to explain a brand milestone or characteristic. Maintain the existing minimum description length of 50 Chinese characters; prefer focused depth over a fixed long length. Avoid property-specific renovation chronologies, architect biographies, anecdotes, precise property ownership, detailed amenity inventories or duplicated group history. Preserve the distinction between a brand's origin and its current parent.

## Property
Building and design history, architects, former names, renovation and conversion timeline, local culture, unique stories and property-level ownership when documented. Preserve detailed research and citations for future dedicated property articles. Keep established historic properties out of the future-opening tracker unless independently eligible for tracking (e.g. a qualifying reopening or conversion). An independent Hotel Heritage section is a future option, not implemented by this editorial change.

### Independent hotels and alliances

Write a single hotel's background in its opening card using `profile`. Attribute the owner, operator, building history and local design only where documented. Keep individual hotels out of the group directory and omit guest reviews and ratings. For independent groups with multiple hotels, document the group's history and brand approach in the directory. Use the existing origin fields and minimum brand introduction length.

A marketing alliance does not establish ownership or a change of brand. Keep the property's identity in `row[3]`. For verified members, set `alliance` to the exact directory name and use `allianceCollection` for a named series within it. Cite the membership listing in the primary source or supplementary links. Check the particular hotel's luxury or five-star positioning separately.

See the [European property and affiliation review](audit/2026-12-17/europe-independent.md).

### Hotel openings eligible for inclusion

Include luxury hotels and resorts, or individual hotels explicitly positioned as five-star. Apply this rule to the openings tracker only. Retain the broader coverage of the brand directory.

- Check the property announcement and the official positioning of the exact brand or sub-brand. For an independent property, check its own positioning and the actual accommodation offered. For a non-luxury brand, require evidence specific to the hotel.
- Editorial exception approved 2026-12-30: exclude all Club Med properties, including Exclusive Collection, from the future-opening tracker. Retain its sourced brand information in the broader brand guide, without equating its proprietary Trident labels with independent hotel stars. Archive the opening record rather than imply cancellation.
- Exclude ordinary business hotels, including properties described only as premium, upscale, full-service or designed for meetings. Price, STR chain scale and the parent company alone do not establish eligibility. Airports and city centres can still have qualifying five-star or luxury hotels.
- A planned rating is a positioning statement until independently awarded. Distinguish a soft opening, project completion and hotel opening. Count hotels once, excluding separate residences from room totals. Leave the year as TBA if only construction dates are known.
- For each new listing record `scopeReview.basis` as `luxury`, `five-star` or `both`, plus `scopeReview.source` and `scopeReview.checked`. Keep unresolved proposals in the audit notes. Do not set a collection quota.

See the [17 December luxury openings review](audit/2026-12-17/luxury-openings.md).

## Hotel membership collection

Include active programmes with qualified accommodation earning (nights, room spend, or stay-related rewards), or concrete recurring member-only lodging benefits. A single tier or annual paid subscription may qualify. A cross-industry programme is eligible only if the official rules establish substantial hotel-specific earning, tier recognition, or recurring stay privileges; incidental partner promotions, general retail/dining points, fitness or social access alone, newsletter profiles and occasional offers do not qualify. Distinguish hotel-operated, lodging-specific booking platform, alliance and paid programmes; never describe a social club lounge as an executive hotel lounge. Check exact participating properties and dates, and do not extend temporary single-property schemes without official evidence. Archive rather than delete prior records and review evidence when a programme is excluded or publicly suspended; preserve the brand and alliance directory. See [2026-12-24 scope review](audit/2026-12-24/membership-scope.md).

## Evidence and maintenance
Retain research notes and original sources; distinguish verified evidence from uncertainty. Preserve existing brand IDs, classifications and references. Do not add or delete hotel opening records solely to support a brand narrative. Separate data validation, public deployment, browser tests and visual review.

## Public reservation channels

Use 飯店直訂 for direct reservations through a hotel, its brand, or its designated booking engine. Use 第三方 for third-party sellers and 飯店直訂／第三方 when both channels are confirmed. An external booking engine alone does not imply third-party distribution. Keep alliance membership information separate.

Omit seller names from public labels, booking notes, terms, action text, source captions and exported descriptions. Preserve original URLs and distinguish each channel's rates, availability and terms. For a third-party opening offer, use 第三方 as the channel with 開幕專案 in 'booking.offerType' so the offer dates retain their meaning.

## Traditional Chinese terminology
Use natural Taiwan hospitality industry phrasing, not literal English calques. Hotel Collection: 精選飯店系列／精選飯店品牌; luxury collection (generic): 奢華飯店精選系列; specialty stays: 特色住宿系列; lifestyle collection: 生活風格精選系列. Preserve established official brand names and original English. Use 匯集 when describing the act of bringing properties together. Do not replace legitimate terms such as 集合住宅. Editorial terminology does not alter brand category, chain scale, or ownership.

### Apartment and residential terminology (zh-TW)
- Serviced Apartment: 酒店式公寓（旅宿用途）；Aparthotel: 公寓式飯店；Extended Stay Hotel: 長住型飯店；Extended-stay suite hotel: 長住型套房飯店；Branded Residences: 品牌住宅。
- 服務式住宅可保留於住宅開發及管理業務的語境；若證據僅支持住宅銷售或居住用途，不因名稱將其視為可預訂酒店式公寓。酒店式公寓也不是旅館營業資格的證明。
- 保留原始英文品牌、產品定位及市場級距。長住、公寓式格局與住宅產權不是價格帶；不得互相代替。歷史查證紀錄保留原文。

## Reviewing existing hotels

Keep the English `formerName` independent from the opening label in `row[7]`. Use `previousNames` for renamed tracker entries whose saved favorites must follow the current name. Use `searchAliases` for additional local search terms.

Identify the investor or hotel lessee that bears the operating risk before and after the project. Distinguish that party from the landlord, management company and franchise brand. Compare the last established operation with the whole project, including any temporary name used after an acquisition. A historical transaction unrelated to the current project does not by itself establish a change.

Check who controls the hotel business through a transaction. Count documented common control or a continuing principal investor as continuity. Recheck the underlying investors even if the property company keeps its name. A minority investment or an unexercised option alone cannot establish a takeover.

For a new hotel built alongside an existing development, use `originalDevelopment` for the English project name and `developmentSources` for the evidence. Reserve `formerName` for a direct hotel predecessor. Distinguish the completion of phased works at an operating property from a reopening after a full closure.

Record the date and URLs in `ownerReview.checked` and `ownerReview.sources`. Record `ownerReview.continuity` as `same`, `changed` or `unverified`.

- Use 品牌轉換 when the same hotel investor or lessee adopts a different brand or joins a collection.
- Use 改裝重開 when a new investor or lessee takes over the former hotel and renovates it for a relaunch.
- Leave the label blank while ownership is unresolved or the transaction alone is known. Keep the predecessor searchable. Do not assign a development risk solely because ownership is unclear.
- Retain 翻修重開 for a renovation reopening under the existing brand. Do not infer a new build from a missing former name.

See the [17 December ownership review](audit/2026-12-17/owner-review.md) for case evidence.

### 開幕地區分類
中國大陸館別獨立列為「中國」（data/china.json）；台灣、日本、韓國維持現行獨立分類。香港與澳門若有收錄資料，仍依原市場欄位歸入其他亞洲；不變更各館國家／市場、行政區、來源或歷史。
