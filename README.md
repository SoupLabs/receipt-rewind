# Receipt Rewind

**Shop smarter. Never miss a return.** A responsive, browser-based purchase tracker that helps consumers organize receipts, monitor return deadlines, and identify price-adjustment opportunities. Built with vanilla web technologies, with no backend, account, or paid API.

**Live demo:** https://souplabs.github.io/receipt-rewind/

![Receipt Rewind desktop dashboard with sample purchases](assets/desktop-preview.png)

## Features

- Add and delete purchases with item, retailer, original price, purchase date, and return window.
- Calculate calendar-day deadlines, show remaining days, sort earliest deadline first, and distinguish active (mint), expiring within seven days (yellow), and expired (gray) purchases.
- Enter a current price manually, see the remaining potential savings, and record confirmed price adjustments without double counting.
- View six live dashboard metrics: gross spending, confirmed savings, potential savings, net spending, active returns, and expiring soon.
- Search by item or store and filter by return status. Load optional sample data to explore the dashboard.
- Upload, preview, compress, remove before saving, and view receipt photos; optionally scan them with English-language Tesseract.js OCR and review or edit recognized text before saving.
- Persist purchases, images, prices, and savings in localStorage; validate stored data and report failed writes without discarding previously saved purchases.
- Responsive desktop and mobile layouts, semantic form labels, keyboard focus indicators, reduced-motion styling, and text-based status indicators.

## Technologies

HTML5, CSS3 (Grid, Flexbox, media queries), plain JavaScript, localStorage, Canvas API, browser File/Blob APIs, Tesseract.js 7.0.0 (optional OCR), Node's built-in test runner. No build step or framework is necessary.

## Installation and setup

1. Download and extract the release ZIP, or clone the repository after it exists:
   ```sh
   git clone https://github.com/SoupLabs/receipt-rewind.git
   cd receipt-rewind
   ```
2. Open the folder in VS Code and use Live Server, or run a local static server from the project root:
   ```sh
   python -m http.server 8000
   ```
3. Visit http://localhost:8000. Click **Load demo** to populate three fictional purchases, or enter your own. A local server is recommended; `file://` localStorage behavior varies across browsers.
4. To scan a receipt, choose a JPEG, PNG or WebP file, wait for the preview, click **Scan receipt text (OCR)**, and review the output. Manually enter the verified item, store, date, and price, then save the purchase.

The optional OCR library is loaded from jsDelivr only when requested. Its WebAssembly/worker and English language data are downloaded by Tesseract.js; an internet connection is required for the initial scan. No API key, account, secret, or external OCR service configuration is needed. Recognition runs in the browser, and the application does not send receipt images to an OCR server. Third-party code/assets are a trust dependency; avoid storing sensitive receipts on shared devices.

## Project structure

```text
receipt-rewind/
├── index.html                 # Semantic application markup and card template
├── style.css                  # Responsive interface and theme
├── core.js                    # Pure date, money, filtering and validation logic
├── script.js                  # Browser events, rendering, storage, images, OCR
├── assets/
│   ├── logo.svg               # Original app icon
│   ├── desktop-preview.png    # Example data screenshot
│   └── mobile-preview.png     # Mobile screenshot
├── tests/
│   └── core.test.cjs          # Dependency-free Node unit tests
├── .github/workflows/test.yml # Automated unit tests on push/PR
├── .nojekyll                  # Serve static files as-is on GitHub Pages
├── .gitignore
├── README.md
├── TESTING.md
└── LICENSE
```

## Testing

Run the unit tests using Node.js 20 or later:

```sh
node --test tests/core.test.cjs
node --check core.js
node --check script.js
```

See [TESTING.md](TESTING.md) for what to check by hand.

## Skills demonstrated

- DOM manipulation, event handling, reusable functions and data modeling
- Separation of UI logic from testable domain functions
- Integer-cent arithmetic and timezone-safe calendar-date calculations
- Responsive dashboard layouts, accessible forms, input validation and error handling
- JSON serialization, persistent browser state, asynchronous image processing and third-party library integration
- Automated testing, safe text rendering, static hosting and GitHub Actions

## Known limitations

- The deadline is the purchase date plus the entered number of calendar days; the deadline date itself is treated as eligible. Verify each store's actual return and price-adjustment policy. The app does not verify eligibility, track returned items, send reminders, or monitor live prices.
- Savings are user-confirmed adjustments; recording savings assumes the full displayed remaining difference was received. Potential savings may include expired purchases because a price difference is not a guarantee of eligibility. Totals reflect current records only; deletion removes historical amounts too.
- USD only. Original purchase details cannot currently be edited; delete and recreate a record if needed. Search and filters affect the list, not dashboard totals.
- Data is stored per browser profile and origin under `receiptRewind.v1`. Tutorial versions using another key are not automatically imported. Data does not synchronize, and clearing browser storage may erase everything. No encryption or backup feature is provided. GitHub Pages project sites under the same username share an origin; do not treat localStorage as a secure vault.
- localStorage has a limited quota (often about 5 MiB). Photos up to 15 MB are resized to at most 1,600 pixels on the longest edge and compressed to JPEG data URLs of at most 600,000 characters. Large or many photos can exhaust storage; failed writes are reported. Compression can reduce OCR quality. HEIC and PDF are not supported.
- OCR extracts text, not structured purchase details; accuracy depends on photo quality. English is the default. Live CDN loading and real recognition were not verified in the restricted test environment. Other functionality works without OCR.
- The app has not undergone a full security or accessibility audit, and Safari/Firefox and real mobile hardware were not tested. CSP and live GitHub Pages hosting still need a real browser check.

## Future improvements

- Edit purchase details, mark a purchase as returned, and track partial refunds.
- Export CSV and JSON backups; import or restore data, including older tutorial versions.
- Move photos to IndexedDB for higher capacity and add image crop/rotation.
- Add structured OCR suggestions with manual confirmation, additional languages, and an offline OCR bundle.
- Add spending charts, currency settings, light mode, PWA support and optional reminders.

## License

MIT © 2026 SoupLabs. Tesseract.js and its runtime assets are third-party dependencies distributed under their respective licenses; see [Tesseract.js](https://github.com/naptha/tesseract.js).
