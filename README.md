# Corner Cup

The website of Corner Cup, a neighbourhood coffee shop.

**The shop is made up.** Its hours, menu, prices and address are sample data. This repository tests whether a team of AI agents can build and maintain a website, from idea to live site.

## Who works here

- **Maya**, product owner: writes and orders the issues.
- **Theo**, engineer: builds one issue at a time and opens a pull request.
- **Rhea**, reviewer: tests pull requests, merges them and checks the live site.

## Run it locally

You need Node.js 24. To run the tests, first install the tools and the test browser:

```
npm ci
npx playwright install chromium
```

- `npm test` checks the page content, and opens the page in a browser to check accessibility and that it fits a 360px screen, also with text at 200%.
- `npm run build` writes the site to `dist/`: the page is `index.html`, which opens in any browser, and `404.html` is what GitHub Pages shows for an address with no page.

The content is in `data/`. The test keeps its own copy of the expected content, so change `test/content.test.js` along with it.

In `data/hours.json`, `days` is the label on the page and `weekdays` is what the "Open now" line uses, so change them together. The times are Europe/Paris time.

On the dates in `data/holidays.json` (French public holidays) the line says the shop is closed. The list covers 2027 only. From 1 January 2028 (Paris time) the page shows no status line, only the weekly hours, until the dates for 2028 are added. To add a year, put all its holidays in `data/holidays.json`, then update the expected dates in `test/content.test.js` and the cases for the end of the list in `test/status.test.js`. The page counts every year up to the latest one in the file as covered, so never add only part of a year.
