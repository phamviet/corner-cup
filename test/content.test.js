import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../build.js';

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

test('shows the address', () => {
  assert.ok(html.includes('<p>12 Sample Street, Example Town</p>'));
});

test('shows every menu item with its price', () => {
  assert.deepEqual(rows('menu'), [
    ['Espresso', '€2.50'],
    ['Flat white', '€3.50'],
    ['Filter coffee', '€3.00'],
    ['Croissant', '€2.80'],
  ]);
});
