// build.js copies this function into the page, so it must not use anything outside itself.
// The hours are the shop's local time, whatever zone the visitor's device is set to.
export function isOpen(hours, date) {
  const now = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(date).map((p) => [p.type, p.value]));
  const minutes = (time) => time.split(':').reduce((h, m) => h * 60 + Number(m), 0);
  const time = minutes(`${now.hour}:${now.minute}`);
  return hours.some((h) => h.weekdays.includes(now.weekday) && time >= minutes(h.open) && time < minutes(h.close));
}
