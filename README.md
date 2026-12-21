# PDF Insight

React + TypeScript on GitHub Pages, with a Fastify API on Dokploy. The browser extracts text with PDF.js and renders textless pages as JPEGs. Claude receives the text and those images through the API. Five recent reports are stored in localStorage. Select History → Clear history to remove them.

## Local development

Use Node 22.13+ and npm. Run `npm ci`, copy .env.example to .env and fill ANTHROPIC_API_KEY there, then run `npm run api`. In another terminal run `npm run dev` and open http://localhost:5173. Vite proxies /api to port 3000. AI_MODEL defaults to claude-haiku-4-5. Never expose a provider key in VITE variables.

## Deployment

1. In Dokploy create a Compose service from the repository using compose.yaml. Set ANTHROPIC_API_KEY as a secret and FRONTEND_ORIGIN to https://fajari.github.io without a path or trailing slash. Route an HTTPS domain to service api on port 3000. Verify GET /health. This checks the process only.
2. The default API is https://pdf-processor.pasarklewer.com. To override it, set the GitHub Actions repository variable VITE_API_URL to the HTTPS API origin without a trailing slash. Enable GitHub Pages with GitHub Actions as the source. Push main or run Pages manually. Open https://fajari.github.io/PDF-Processor/.
3. Set provider spending limits before enabling public traffic. The API allows eight requests per minute per observed IP. A reverse proxy may share this quota across visitors. CORS is not authentication.

## Checks

Run `npm test` and `npm run build`. With Playwright Chromium installed, run `node smoke.mjs /path/to/Test_PDF_Insight_umowa_14-2026.pdf` after building. Set PAGES_BASE identically for build and smoke when testing a subpath. The test intercepts analysis locally. The client PDF is excluded from Git.

For live acceptance, use an authorized document. Check a 3–5 sentence Polish summary, 135 users after the page 11 amendment, 13,100 PLN from April 2027, and no fabricated 1 PLN contract value. Time the full upload-to-result flow against the 30 second target.

## Current limits

PDF Insight v1 is the project schema. Compatibility with GreyWolf section 04 awaits the official specification. Schema validation cannot guarantee factual accuracy. One model request per analysis, no chunking yet. Maximum 10 MB, 150 pages, 180,000 extracted characters, eight textless pages and 12 MB API body. Scans with existing headers or partial text layers can be missed.

## PDF Insight v1 output contract

See the [JSON Schema](docs/report.schema.json) and [illustrative output](docs/example.json). Facts use English labels, source values with units and one-based PDF page numbers. This keeps the format usable across document types while section 04 is pending.

## Claude configuration

Create a key in the [Anthropic Console](https://console.anthropic.com/settings/keys) with API billing enabled. Keep the key in the backend environment only. Restart the API after changing .env. For Dokploy, enter the variables from .env.example in the Compose environment, using the production frontend origin above. Redeploy after changes. Only the public API origin belongs in GitHub Actions variables.

## Scan processing

The API runs Tesseract with bundled Polish or English language data on textless pages. It defaults to Polish for all-scan PDFs. It joins line-wrapped thousands groups before sending OCR text and the JPEG to Claude. A check rejects likely truncated amounts in cited scan facts for PLN, EUR, USD and GBP. OCR is fallible. Verify sensitive values against the cited page.
