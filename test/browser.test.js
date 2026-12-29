import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';
import { render, renderNotFound } from '../build.js';

// Opens the built page in a real browser, on a screen as narrow as a small phone.
let browser;
let page;
before(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 360, height: 640 } });
  page = await context.newPage();
});
after(() => browser?.close());

const width = () => page.evaluate(() => document.documentElement.scrollWidth);

for (const [name, build] of [['the home page', render], ['the not-found page', renderNotFound]]) {
  test(`${name} has no accessibility violations`, async () => {
    await page.setContent(build());
    const { violations } = await new AxeBuilder({ page }).analyze();
    const found = violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
    assert.deepEqual(found, []);
  });

  test(`${name} does not scroll sideways at 360px`, async () => {
    await page.setContent(build());
    assert.equal(await width(), 360);
  });

  test(`${name} does not scroll sideways at 360px with text at 200%`, async () => {
    await page.setContent(build());
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    assert.equal(await width(), 360);
  });
}

test('fits 360px with text at 200% on a public holiday', async () => {
  await page.clock.setFixedTime('2027-01-01T12:00:00+01:00');
  await page.setContent(render());
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  assert.equal(await page.textContent('#status'), 'Closed today (public holiday). Opens again Saturday at 8:00.');
  assert.equal(await width(), 360);
});

test('fits 360px with text at 200% with the longest next opening', async () => {
  // The evening before 14 July, a Wednesday holiday.
  await page.clock.setFixedTime('2027-07-13T18:00:00+02:00');
  await page.setContent(render());
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  assert.equal(await page.textContent('#status'), 'Closed now. Opens Thursday at 7:00.');
  assert.equal(await width(), 360);
});
