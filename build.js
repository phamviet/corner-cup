import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isOpen } from './status.js';

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => escapes[c]);
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const data = (name) => JSON.parse(read(`data/${name}.json`));

export function render() {
  const shop = data('shop');
  const week = data('hours');
  const hours = week.map((h) => `
        <tr><th scope="row">${esc(h.days)}</th><td>${esc(h.open)}-${esc(h.close)}</td></tr>`).join('');
  const menu = data('menu').map((m) => `
        <tr><th scope="row">${esc(m.item)}</th><td>€${m.price.toFixed(2)}</td></tr>`).join('');

  // The CSS is inlined so the page has no file links that could break under /corner-cup/.
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(shop.name)}</title>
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
      <h2 id="menu">Menu</h2>
      <table aria-labelledby="menu">${menu}
      </table>
    </section>
  </main>
  <script>
    (() => {
      ${isOpen}
      const hours = ${JSON.stringify(week).replace(/</g, '\\u003c')};
      const line = document.getElementById('status');
      const update = () => {
        const text = isOpen(hours, new Date()) ? 'Open now' : 'Closed now';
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
}
