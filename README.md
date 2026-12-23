# FileSure company search

A static React and TypeScript app for finding Indian companies by current name, former name or Corporate Identity Number (CIN). The [FileSure sample CSV](https://careers.filesure.in/public/data/companies.csv) contains fictional records. Use the official registry for due diligence.

## Run locally

Use Node 24 and npm. From the repository root run `npm ci`, then `npm run dev`.

| Command | Purpose |
| --- | --- |
| `npm test` | Test pure matching, formatting and CSV validation against the full snapshot |
| `npm run build` | Type-check the project and build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npx playwright install chromium` | Install the test browser, or set `CHROMIUM_PATH` to an installed Chromium |
| `npm run test:e2e` | After building, run browser tests including keyboard, mobile and axe checks |

## Using the directory

Choose an example or type a query. The filters show counts given the other filter. **Browse all** opens the directory 20 records at a time. Identical registered names are grouped in order of first appearance. **Share search** copies a link with the query and filters. The query can appear in browser history and hosting logs when opening a shared link.

## How matching works

- Papa Parse reads the CSV. The app validates records and builds an in-memory index once. Pure functions in [search.ts](src/search.ts) score current and former names independently and keep one result per CIN.
- Exact CIN leads, followed by exact core name, numeric CIN substring, prefix, all words in any order, and approximate name. CIN fragments require a digit. Case, spaces, hyphens, a leading “CIN:” and a trailing full stop are ignored. Identifiers never use typo correction.
- A trailing legal suffix can contain a one-edit typo or an abbreviation like (P) Ltd. Co and Company are optional endings. If a search fails, a trailing state or four-digit year can be omitted with a visible explanation. State filtering requires a separate click.
- Case, punctuation and spacing are normalized. Pvt and Ltd expand to Private and Limited. Legal form and parentheses around India break ties. India remains searchable. Equal-quality current names win over former names. The original spelling stays visible.
- Prefixes and exact tokens cost nothing. Each other word must match a distinct word within one edit per four letters of the longer word, capped at two edits. Adjacent transpositions count as one edit. Short one- or two-letter queries get no typo correction. This lets Kaveria find Kaveriya while keeping a single shared word from rescuing an unrelated query. Approximate matches carry a label.
- Input over 120 characters gets guidance before scoring. Blank input returns to examples unless filters or browse mode are active. The linear scan suits this small English-language dataset. Reassess indexing for larger files, multilingual names, numeric business names or LLP identifiers.

## What the CSV revealed

All 600 CINs are unique and 21 characters long. The 10 states have 339 active, 85 struck off, 91 amalgamated and 85 under-liquidation records. No LLPs occur in this snapshot.

- 424 distinct current names include 132 shared names. 28 name-and-state combinations recur. Indrayani Chemicals Private Limited appears three times in Rajasthan.
- Parvatiya Trading Private Limited has four exact records. The Karnataka pair differ in CIN, year (1992 and 1993), status and capital. The West Bengal entry includes (India).
- 510 old names are blank. Of 90 populated rows, 30 overlap a current name literally and 53 after abbreviation expansion. Indrayani Steels Limited is also Girnar Trading Limited’s former name.
- Jaldhara Infra, Orchidale Steels and Yashodeep Healthcare each appear with no India, plain India and (India) before Private Limited.

## Regression checks and deployment

Testing exposed an India tie-break error for Kaveria Trading, missed joined suffixes and reversed joined words, and a clipped phone placeholder. These were corrected and retested. Playwright covers loading failure and retry, hidden matches, keyboard use, URL state, clipboard, symbols and 500-character input. Automated accessibility checks cover Chromium at 360, 900 and 1366 pixels. Manual screen-reader and real-device testing remain open.

Deploy the repository as a Vite project on Vercel using `npm run build` and output directory `dist`. The site needs no API keys. The CSV and assets are public. React renders query and record text without HTML injection. [vercel.json](vercel.json) configures a same-origin content policy and blocks framing. The FileSure wordmark comes from [filesure.in](https://filesure.in/brand/ds-filesure-logo.png).
