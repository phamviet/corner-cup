# Corner Cup

The website of Corner Cup, a neighbourhood coffee shop.

**The shop is made up.** Its hours, menu, prices and address are sample data. This repository tests whether a team of AI agents can build and maintain a website, from idea to live site.

## Who works here

- **Maya**, product owner: writes and orders the issues.
- **Theo**, engineer: builds one issue at a time and opens a pull request.
- **Rhea**, reviewer: tests pull requests, merges them and checks the live site.

## Run it locally

You need Node.js 24. There is nothing to install.

- `npm test` checks the page content.
- `npm run build` writes the site to `dist/index.html`, which opens in any browser.

The content is in `data/`. The test keeps its own copy of the expected content, so change `test/content.test.js` along with it.

In `data/hours.json`, `days` is the label on the page and `weekdays` is what the "Open now" line uses, so change them together. The times are Europe/Paris time.
