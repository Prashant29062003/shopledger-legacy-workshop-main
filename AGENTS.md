# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small CommonJS Node/Express POS application:

- `server.js` wires Express, static assets, API routers, and the printable invoice route.
- `routes/` contains HTTP handlers for products, orders, customers, and reports.
- `lib/` contains business logic for pricing, GST, coupons, inventory, orders, Khata, invoices, dates, storage, and reports.
- `public/` contains the browser UI (`index.html`, `js/app.js`, and `css/style.css`).
- `config.js` contains shop, tax, inventory, and coupon configuration.
- `data/db.json` is the runtime JSON datastore; `docs/` contains architecture documentation.
- There is currently no test directory or build output directory.

## Build, Test, and Development Commands

Install dependencies with `npm install`, then run the local server with `npm start` (serves on port 3000 unless `PORT` is set). `npm test` is currently a placeholder that exits with an error; no build or lint command is defined in `package.json`.

## Coding Style & Naming Conventions

Match the existing JavaScript style: two-space indentation, CommonJS `require`/`module.exports`, single-quoted strings, semicolons, and small named functions. Use lower-case module filenames such as `pricing.js`; use camelCase for functions and variables. Keep route validation in `routes/` and reusable business rules in `lib/`. Preserve the existing `DD/MM/YYYY` date representation unless a migration is explicitly planned.

## Testing Guidelines

No testing framework or coverage requirement is configured. When adding tests, place them under `test/` or `tests/`, use descriptive names such as `orders.cancel.test.js`, and document the chosen runner in `package.json`. At minimum, cover pricing/GST, coupon limits, inventory changes, Khata updates, and JSON persistence.

## Commit & Pull Request Guidelines

No usable Git history or established commit convention is present in this checkout. Use concise imperative commit subjects, for example `Fix invoice GST calculation`. Pull requests should explain the behavior change, list affected routes/modules, describe data-file or migration impact, and include screenshots for UI or invoice changes. Call out any manual verification steps and known risks.

## Security & Configuration Tips

Do not commit real customer data, credentials, or production admin keys. Review changes to `config.js` and `data/db.json` carefully: the app reads and rewrites the JSON datastore synchronously, and configuration currently contains sensitive operational settings.
