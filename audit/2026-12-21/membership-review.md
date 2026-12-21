# 2026-12-21 Hotel membership review (stage 1)

Review branch only; main remains unchanged. Existing public card styling retained; 3 original visual motifs added for new programmes.

## Dataset results
- Reviewed 21 existing programmes against the published rules and benefit pages; expanded to 24 programmes / 95 tiers / 80 official references.
- Hilton: 2026 thresholds and Diamond Reserve confirmed; participating SLH Gold+ breakfast and weaker checkout rules, CUR excluded. Added qualifying spend/rollover and lifetime Diamond distinctions.
- Marriott: differentiates 5 vs 10 points, late checkout exceptions and Design Hotels limitations.
- Hyatt: qualifying vs bonus points, milestone benefits and Mr & Mrs Smith / Hyatt Studios exceptions.
- IHG: 40/70-night lounge selection; 20/40/70-night suite upgrades, partner participation. Added Ruby and Iberostar to representative brands, not unconditional participation.
- Accor: suite-night award frequency, Fairmont Gold restrictions; withBanyan distinct.
- Shangri-La: Jade/Diamond breakfast guest; One Harmony: direct room-only breakfast for Exclusive Plus, distinct points and mileage option.
- MGH: breakfast coupons for lower tiers at 2/5/10/20/30 nights and six-month expiry; Seibu: points distinct from medals; LOTTE: coupon quantities and dining earn.
- Tokyu: 2027 transition, January amendment, March details, point redemption and 9/1 migration; do not treat future scheme as current.
- Silks: direct loyalty landing page. Fans: qualifying direct booking and available two choices; Brilliant: upgrade voucher length and giftable invited tiers.
- Radisson: Americas operates via Choice Privileges; Jumeirah: official benefit link; Ambassador: certificate term and RA lounge guest limit.
- GHA: Titanium breakfast room-only direct booking and selected participating hotel rules, gift status and validity.
- Leaders Club: corporate rate exclusions, pre-arrival request not guarantee.
- SLH: Club 02 is activated after 3 nights posted (terms 5.1 labels 4–12 nights; 7.1.2 specifies upgrade after 3). Club 03 terms 5.1 and 7.2 disagree on precisely USD 6,000, so do not promise status at boundary. Reward Night is USD 300 toward one stay night rather than an unlimited free room.
- I Prefer: formal programme terms list breakfast and food/beverage voucher; overview describes property-specific dining benefit. Flag as property-specific rather than a guaranteed offer. Programme terms and benefit FAQ differ in renewal phrasing; retain anniversary qualification basis and revisit.
- New: Shilla Rewards (4), Taj InnerCircle NeuPass (5), withBanyan (4). Retained actual coupon/participating-property restrictions. withBanyan public FAQ is accordion-only in available source rendering; no definitive renewal duration assumed.

All supporting URLs stored per programme in data/memberships.json. No unverified future membership tier or speculative hotel participation added. Remaining scope: additional regional/paid programmes and verification of property-specific participation. Local data schema and JS syntax checks passed; browser testing requires CI (local Chromium executable missing).
