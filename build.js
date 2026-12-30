import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { statusLine } from './status.js';

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => escapes[c]);
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const data = (name) => JSON.parse(read(`data/${name}.json`));
const notice = '<p class="notice">This shop is made up. The hours, address, menu and prices are <strong>sample data</strong>.</p>';

export function render() {
  const shop = data('shop');
  const week = data('hours');
  const holidays = data('holidays');
  const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
  const hours = week.map((h) => `
        <tr><th scope="row">${esc(h.days)}</th><td>${esc(h.open)}-${esc(h.close)}</td></tr>`).join('');
  const menu = data('menu').map(({ group, items }) => {
    const id = `menu-${esc(group.toLowerCase())}`;
    const rows = items.map((m) => `
        <tr><th scope="row">${esc(m.item)}</th><td>€${m.price.toFixed(2)}</td></tr>`).join('');
    return `
      <h3 id="${id}">${esc(group)}</h3>
      <table aria-labelledby="${id}">${rows}
      </table>`;
  }).join('');

  const title = esc(`${shop.name}: opening hours, address and menu`);
  const summary = esc(`Opening hours, address and menu for ${shop.name}, a made-up coffee shop. All of it is sample data.`);

  // The CSS is inlined so it needs no file link that could break under /corner-cup/.
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${summary}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://phamviet.github.io/corner-cup/">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${summary}">
  <link rel="icon" href="icon.svg" type="image/svg+xml">
  <style>
${read('style.css')}  </style>
</head>
<body>
  <header>
    <h1>${esc(shop.name)}</h1>
    ${notice}
    <p id="status" hidden></p>
  </header>
  <main>
    <section aria-labelledby="hours">
      <h2 id="hours">Opening hours</h2>
      <table aria-labelledby="hours">${hours}
      </table>
      <p>Closed on public holidays.</p>
    </section>
    <section aria-labelledby="address">
      <h2 id="address">Address</h2>
      <p>${esc(shop.address)}</p>
    </section>
    <section aria-labelledby="menu">
      <h2 id="menu">Menu</h2>${menu}
    </section>
  </main>
  <script>
    (() => {
      ${statusLine}
      const hours = ${json(week)};
      const holidays = ${json(holidays)};
      const line = document.getElementById('status');
      const update = () => {
        const text = statusLine(hours, holidays, new Date());
        if (text && line.textContent !== text) line.textContent = text;
        line.hidden = !text;
      };
      update();
      setInterval(update, 1000);
    })();
  </script>
</body>
</html>
`;
}

// GitHub Pages serves this for any address under the site that has no page. Its links start
// at /corner-cup/ because relative ones would break at a deeper address.
export function renderNotFound() {
  const shop = data('shop');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(`Page not found: ${shop.name}`)}</title>
  <link rel="icon" href="/corner-cup/icon.svg" type="image/svg+xml">
  <style>
${read('style.css')}  </style>
</head>
<body>
  <header>
    <h1>${esc(shop.name)}</h1>
    ${notice}
  </header>
  <main>
    <h2>Page not found</h2>
    <p>This page doesn't exist. The link may be mistyped or out of date.</p>
    <p><a href="/corner-cup/">Go to the home page</a> for the opening hours, address and menu.</p>
  </main>
</body>
</html>
`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
  writeFileSync(new URL('dist/index.html', import.meta.url), render());
  writeFileSync(new URL('dist/404.html', import.meta.url), renderNotFound());
  copyFileSync(new URL('icon.svg', import.meta.url), new URL('dist/icon.svg', import.meta.url));
}
