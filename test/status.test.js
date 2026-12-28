import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { render } from '../build.js';

// Runs the script exactly as the built page ships it, with the clock fixed at one moment.
const script = render().split('<script>')[1].split('</script>')[0];
function line(moment) {
  const element = { textContent: '', hidden: true };
  runInNewContext(script, {
    document: { getElementById: (id) => (id === 'status' ? element : null) },
    Date: class extends Date { constructor() { super(moment); } },
    setInterval: () => {},
  });
  assert.equal(element.hidden, false);
  return element.textContent;
}

// Moments carry the Paris offset: +01:00 in winter, +02:00 in summer.
const cases = [
  ['weekday before opening', '2026-12-28T06:59:00+01:00', 'Closed now'],
  ['weekday at opening', '2026-12-28T07:00:00+01:00', 'Open now'],
  ['weekday before closing', '2026-12-28T17:59:00+01:00', 'Open now'],
  ['weekday at closing', '2026-12-28T18:00:00+01:00', 'Closed now'],
  ['Saturday before opening', '2027-01-02T07:59:00+01:00', 'Closed now'],
  ['Saturday at opening', '2027-01-02T08:00:00+01:00', 'Open now'],
  ['Sunday before closing', '2027-01-03T16:59:00+01:00', 'Open now'],
  ['Sunday at closing', '2027-01-03T17:00:00+01:00', 'Closed now'],
  ['summer time at opening', '2027-07-05T07:00:00+02:00', 'Open now'],
  ['summer time at closing', '2027-07-05T18:00:00+02:00', 'Closed now'],
  ['the day clocks go forward', '2027-03-28T08:00:00+02:00', 'Open now'],
  ['the day clocks go back', '2026-10-25T07:59:00+01:00', 'Closed now'],
];

for (const zone of ['Europe/Paris', 'Asia/Saigon', 'America/Los_Angeles']) {
  test(`says whether the shop is open, for a visitor in ${zone}`, () => {
    const before = process.env.TZ;
    process.env.TZ = zone;
    try {
      for (const [name, moment, expected] of cases) assert.equal(line(moment), expected, name);
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  });
}

test('keeps the line hidden without JavaScript', () => {
  assert.ok(render().includes('<p id="status" hidden></p>'));
});
