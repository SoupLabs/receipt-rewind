# Testing and release verification

## Executed checks

- `node --check core.js` and `node --check script.js`: passed.
- `node --test tests/core.test.cjs`: **8/8 passed**. Covers calendar arithmetic, leap day/year rollover, DST-independent date calculations, warning boundaries, cents precision and validation, savings and double-count protection, dashboard totals, sorting/search/filtering, and malformed storage/duplicate IDs.
- Chromium + Playwright DOM smoke harness: **passed**. Exercised adding four purchases, strict deadline ordering, warning and expired classes, safe rendering of HTML-like input, dashboard totals, price update and confirmed savings, additional savings, receipt image decode/compression/preview, simulated OCR, simulated reload/reinitialization, receipt viewing, search, status filtering, deletion, simulated storage quota errors, corrupt-data protection, sample data, and layout overflow checks at 320, 390, 768 and 1440 pixels. No uncaught JavaScript exceptions were observed during this harness run. Desktop and mobile screenshots were captured from the sample data.

## Test environment restrictions

Chromium navigation to local HTTP, file URLs and synthetic HTTPS URLs was blocked by the managed browser environment; external CDN DNS resolution was unavailable. The DOM harness used a blank Chromium document with the application's markup, stylesheet and scripts injected, a Map-based localStorage stand-in and a stub Tesseract worker. This tests UI integration and persistence logic, but not a true served page, actual storage retention, live network/CSP behavior, or actual OCR recognition. No real GitHub Pages deployment was performed. The real browser implementation uses native localStorage and loads Tesseract.js from its pinned CDN URL. No cross-browser or physical mobile device tests were performed.

## Manual acceptance checklist on a served site

- [ ] Open the application with no data; confirm an empty dashboard and no console errors.
- [ ] Add a $100 purchase dated today; change its price to $80 and confirm a $20 adjustment. Change to $70 and verify only $10 more is available.
- [ ] Test deadlines at -1, 0, 7 and 8 days; verify text, colors and sorting.
- [ ] Reload and close/reopen the browser; verify purchases and confirmed savings persist under the same origin.
- [ ] Upload a real but non-sensitive JPEG/PNG/WebP; check preview, removal before save, and saved image after reload.
- [ ] Scan a clear English sample receipt online; verify extracted text, edit it, save it, and reopen the purchase. Check console for CSP/network errors if OCR fails.
- [ ] Test without internet: manual purchase features should continue working on an already loaded page, and OCR should report an error if dependencies aren't cached.
- [ ] Test search, filters, deleting and resetting totals, and mobile layout; check keyboard focus and screen reader labels.
- [ ] Repeat on the deployed GitHub Pages URL and in Firefox/Safari if available.
