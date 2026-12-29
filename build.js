import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isOpen, statusLine } from './status.js';

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => escapes[c]);
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const data = (name) => JSON.parse(read(`data/${name}.json`));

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
    <p class="notice">This shop is made up. The hours, address, menu and prices are <strong>sample data</strong>.</p>
    <p id="status" hidden></p>
  </header>
  <main>
    <section aria-labelledby="hours">
      <h2 id="hours">Opening hours</h2>
      <table aria-labelledby="hours">${hours}
      </table>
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
      ${isOpen}
      ${statusLine}
      const hours = ${json(week)};
      const holidays = ${json(holidays)};
      const line = document.getElementById('status');
      const update = () => {
        const text = statusLine(hours, holidays, new Date());
        if (line.textContent !== text) line.textContent = text;
        line.hidden = false;
      };
      update();
      setInterval(update, 1000);
    })();
  </script>
</body>
</html>
`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
  writeFileSync(new URL('dist/index.html', import.meta.url), render());
  copyFileSync(new URL('icon.svg', import.meta.url), new URL('dist/icon.svg', import.meta.url));
}
