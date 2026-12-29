import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { render } from '../build.js';
import { statusLine } from '../status.js';

// Runs the script exactly as the built page ships it, with the clock fixed at one moment.
const script = render().split('<script>')[1].split('</script>')[0];
function line(moment) {
  const element = { textContent: '', hidden: true };
  runInNewContext(script, {
    document: { getElementById: (id) => (id === 'status' ? element : null) },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [moment])); } },
    setInterval: () => {},
  });
  return element.hidden ? null : element.textContent;
}

const holiday = (opens) => `Closed today (public holiday). Opens again ${opens}.`;

const opens = (when) => `Closed now. Opens ${when}.`;
const closes = (at) => `Open now. Closes at ${at}.`;

// Moments carry the Paris offset: +01:00 in winter, +02:00 in summer.
const cases = [
  ['weekday at midnight', '2026-12-28T00:00:00+01:00', opens('today at 7:00')],
  ['weekday before opening', '2026-12-28T06:59:00+01:00', opens('today at 7:00')],
  ['weekday at opening', '2026-12-28T07:00:00+01:00', closes('18:00')],
  ['weekday before closing', '2026-12-28T17:59:00+01:00', closes('18:00')],
  ['weekday at closing', '2026-12-28T18:00:00+01:00', opens('tomorrow at 7:00')],
  ['Friday evening', '2027-01-08T18:00:00+01:00', opens('tomorrow at 8:00')],
  ['Saturday before opening', '2027-01-02T07:59:00+01:00', opens('today at 8:00')],
  ['Saturday at opening', '2027-01-02T08:00:00+01:00', closes('17:00')],
  ['Sunday before closing', '2027-01-03T16:59:00+01:00', closes('17:00')],
  ['Sunday at closing', '2027-01-03T17:00:00+01:00', opens('tomorrow at 7:00')],
  ['summer time at opening', '2027-07-05T07:00:00+02:00', closes('18:00')],
  ['summer time at closing', '2027-07-05T18:00:00+02:00', opens('tomorrow at 7:00')],
  ['the day clocks go forward', '2027-03-28T08:00:00+02:00', closes('17:00')],
  ['the day clocks go back', '2026-10-25T07:59:00+01:00', opens('today at 8:00')],
  ['before a holiday', '2026-12-31T12:00:00+01:00', closes('18:00')],
  ['evening before a holiday', '2026-12-31T18:00:00+01:00', opens('Saturday at 8:00')],
  ['last minute before a holiday', '2026-12-31T23:59:00+01:00', opens('Saturday at 8:00')],
  ['holiday at midnight', '2027-01-01T00:00:00+01:00', holiday('Saturday at 8:00')],
  ['holiday in opening hours', '2027-01-01T12:00:00+01:00', holiday('Saturday at 8:00')],
  ['holiday at its last minute', '2027-01-01T23:59:00+01:00', holiday('Saturday at 8:00')],
  ['after a holiday, at midnight', '2027-01-02T00:00:00+01:00', opens('today at 8:00')],
  ['after a holiday', '2027-01-02T12:00:00+01:00', closes('17:00')],
  ['Easter Monday', '2027-03-29T12:00:00+02:00', holiday('Tuesday at 7:00')],
  ['summer holiday at midnight', '2027-07-14T00:00:00+02:00', holiday('Thursday at 7:00')],
  ['summer holiday at its last minute', '2027-07-14T23:59:00+02:00', holiday('Thursday at 7:00')],
  ['Christmas', '2027-12-25T12:00:00+01:00', holiday('Sunday at 8:00')],
  ['last day of the list, before opening', '2027-12-31T06:59:00+01:00', opens('today at 7:00')],
  ['last day of the list, open', '2027-12-31T12:00:00+01:00', closes('18:00')],
  ['last day of the list, after closing', '2027-12-31T18:00:00+01:00', 'Closed now.'],
  ['last minute of the list', '2027-12-31T23:59:00+01:00', 'Closed now.'],
  ['first minute after the list', '2028-01-01T00:00:00+01:00', null],
  ['a later year', '2029-06-04T12:00:00+02:00', null],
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

test('skips a further holiday when saying when the shop opens again', () => {
  const hours = [{ weekdays: ['Fri', 'Sat', 'Mon'], open: '9:00', close: '17:00' }];
  const holidays = [{ date: '2027-12-31' }, { date: '2028-01-01' }];
  // Saturday is a holiday too and the shop has no Sunday hours here.
  assert.equal(statusLine(hours, holidays, new Date('2027-12-31T12:00:00+01:00')), holiday('Monday at 9:00'));
});

test('hides a line already on the page when the list runs out', () => {
  let moment = '2027-12-31T23:59:59+01:00';
  let tick;
  const element = { textContent: '', hidden: true };
  runInNewContext(script, {
    document: { getElementById: () => element },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [moment])); } },
    setInterval: (update) => { tick = update; },
  });
  assert.equal(element.hidden, false);
  moment = '2028-01-01T00:00:00+01:00';
  tick();
  assert.equal(element.hidden, true);
});

test('leaves out a next opening in a year the list does not cover', () => {
  const hours = [{ weekdays: ['Sat'], open: '9:00', close: '17:00' }];
  const holidays = [{ date: '2027-12-31' }];
  assert.equal(statusLine(hours, holidays, new Date('2027-12-31T12:00:00+01:00')), 'Closed today (public holiday).');
});

test('keeps the line hidden without JavaScript', () => {
  assert.ok(render().includes('<p id="status" hidden></p>'));
});
