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

// The line under the shop name. build.js copies this one too, next to isOpen.
export function statusLine(hours, holidays, date) {
  const today = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(date).map((p) => [p.type, Number(p.value)]));
  const isHoliday = (day) => holidays.some((h) => h.date === day.toISOString().slice(0, 10));
  // Midnight UTC stands for the calendar day in Paris, so that no time zone or clock change moves it.
  const day = new Date(Date.UTC(today.year, today.month - 1, today.day));
  if (!isHoliday(day)) return isOpen(hours, date) ? 'Open now' : 'Closed now';
  for (;;) {
    day.setUTCDate(day.getUTCDate() + 1);
    const weekday = day.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' });
    const next = hours.find((h) => h.weekdays.includes(weekday.slice(0, 3)));
    if (next && !isHoliday(day)) return `Closed today (public holiday). Opens again ${weekday} at ${next.open}.`;
  }
}
