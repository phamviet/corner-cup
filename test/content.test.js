import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { render, renderNotFound } from '../build.js';

// The expected content is written out here, not read from data/, so that a wrong
// value in a data file fails. Update both when the owner changes the content.
const html = render();
const rows = (id) => [...html.split(`<table aria-labelledby="${id}">`)[1].split('</table>')[0]
  .matchAll(/<th scope="row">(.*?)<\/th><td>(.*?)<\/td>/g)].map(([, name, value]) => [name, value]);

test('shows the shop name and the sample-data notice', () => {
  assert.match(html, /<h1>Corner Cup<\/h1>/);
  assert.ok(html.includes('<p class="notice">This shop is made up. The hours, address, menu and prices are <strong>sample data</strong>.</p>'));
});

test('shows the opening hours', () => {
  assert.deepEqual(rows('hours'), [
    ['Monday to Friday', '7:00-18:00'],
    ['Saturday and Sunday', '8:00-17:00'],
  ]);
});

test('says by the hours, without JavaScript, that public holidays are closed', () => {
  assert.match(html, /<table aria-labelledby="hours">(?:(?!<\/table>)[^])*<\/table>\s*<p>Closed on public holidays\.<\/p>/);
});

test('lists the public holidays of 2027', () => {
  const holidays = JSON.parse(readFileSync(new URL('../data/holidays.json', import.meta.url), 'utf8'));
  assert.deepEqual(holidays.map((h) => h.date.replace('2027-', '')), [
    '01-01', '03-29', '05-01', '05-06', '05-08', '05-17', '07-14', '08-15', '11-01', '11-11', '12-25',
  ]);
});

test('shows the address', () => {
  assert.ok(html.includes('<p>12 Sample Street, Example Town</p>'));
});

test('shows every menu item with its price, drinks and food apart', () => {
  assert.ok(html.includes('<h3 id="menu-drinks">Drinks</h3>'));
  assert.ok(html.includes('<h3 id="menu-food">Food</h3>'));
  assert.deepEqual(rows('menu-drinks'), [
    ['Espresso', '€2.50'],
    ['Flat white', '€3.50'],
    ['Filter coffee', '€3.00'],
  ]);
  assert.deepEqual(rows('menu-food'), [['Croissant', '€2.80']]);
});

test('has a title, description and link preview tags', () => {
  const title = 'Corner Cup: opening hours, address and menu';
  const summary = 'Opening hours, address and menu for Corner Cup, a made-up coffee shop. All of it is sample data.';
  assert.ok(html.includes(`<title>${title}</title>`));
  assert.ok(html.includes(`<meta name="description" content="${summary}">`));
  assert.ok(html.includes(`<meta property="og:title" content="${title}">`));
  assert.ok(html.includes(`<meta property="og:description" content="${summary}">`));
  assert.ok(html.includes('<meta property="og:url" content="https://phamviet.github.io/corner-cup/">'));
});

test('the not-found page links home from any depth', () => {
  const page = renderNotFound();
  const address = 'https://phamviet.github.io/corner-cup/no/such/page';
  const links = [...page.matchAll(/ href="(.*?)"/g)].map(([, href]) => new URL(href, address).pathname);
  assert.deepEqual(links, ['/corner-cup/icon.svg', '/corner-cup/']);
  assert.ok(page.includes('This shop is made up.'));
});

test('builds the icon and the not-found page next to the page', () => {
  // A relative link, so that it loads under /corner-cup/.
  assert.ok(html.includes('<link rel="icon" href="icon.svg" type="image/svg+xml">'));
  execFileSync(process.execPath, ['build.js'], { cwd: new URL('..', import.meta.url) });
  assert.ok(existsSync(new URL('../dist/icon.svg', import.meta.url)));
  assert.equal(readFileSync(new URL('../dist/404.html', import.meta.url), 'utf8'), renderNotFound());
});
