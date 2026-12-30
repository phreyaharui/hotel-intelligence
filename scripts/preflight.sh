#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
python3 -B scripts/site_guard.py
python3 -B scripts/test_guard.py
node --check source-links.js
node scripts/test-sources.cjs
node --check crosslinks.js
node scripts/test-crosslinks.cjs
node --check app.js
node --check brands.js
node --check stories.js
node scripts/validate-group-stories.mjs
node --check memberships.js
node scripts/validate-memberships.mjs
node --check legacy-guide.js
node scripts/validate-data.mjs
node scripts/validate-hotel-history.mjs
node scripts/test-review.cjs
node scripts/test-review-items.cjs
node scripts/review.cjs check
