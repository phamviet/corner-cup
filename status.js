// build.js copies this function into the page, so it must not use anything outside itself.
// It makes the line under the shop name, or null when it can't know what to say. The hours and holidays are the shop's local time,
// whatever zone the visitor's device is set to.
export function statusLine(hours, holidays, date) {
  const now = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(date).map((p) => [p.type, Number(p.value)]));
  const minutes = (time) => time.split(':').reduce((h, m) => h * 60 + Number(m), 0);
  const time = now.hour * 60 + now.minute;
  // Midnight UTC stands for the calendar day in Paris, so that no time zone or clock change moves it.
  const day = new Date(Date.UTC(now.year, now.month - 1, now.day));
  // In the years after the last one in the list, nobody knows which days are holidays.
  const lastYear = Math.max(...holidays.map((h) => Number(h.date.slice(0, 4))));
  const isUnknown = () => day.getUTCFullYear() > lastYear;
  const isHoliday = () => holidays.some((h) => h.date === day.toISOString().slice(0, 10));
  const weekday = () => day.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' });
  // Nothing on a public holiday.
  const hoursToday = () => (isHoliday() ? undefined : hours.find((h) => h.weekdays.includes(weekday().slice(0, 3))));

  if (isUnknown()) return null;
  const holiday = isHoliday();
  const today = hoursToday();
  if (today && time < minutes(today.close)) {
    return time < minutes(today.open) ? `Closed now. Opens today at ${today.open}.` : `Open now. Closes at ${today.close}.`;
  }
  for (let ahead = 1; ; ahead++) {
    day.setUTCDate(day.getUTCDate() + 1);
    if (isUnknown()) return holiday ? 'Closed today (public holiday).' : 'Closed now.';
    const next = hoursToday();
    if (!next) continue;
    if (holiday) return `Closed today (public holiday). Opens again ${weekday()} at ${next.open}.`;
    return `Closed now. Opens ${ahead === 1 ? 'tomorrow' : weekday()} at ${next.open}.`;
  }
}
