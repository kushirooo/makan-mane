// Open status from the `hours` slots ({ day, opens: 'HH:MM', closes: 'HH:MM' }, day 0 = Sunday).
// Malaysia has used UTC+8 all year since 1982, with no daylight saving, so a fixed offset is exact.
const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY = 24 * 60;

const minutes = hhmm => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Day of week and minutes since midnight, in Malaysia, whatever the phone's time zone. */
export function malaysiaClock(now = new Date()) {
  const t = new Date(now.getTime() + MYT_OFFSET_MS);
  return { day: t.getUTCDay(), minute: t.getUTCHours() * 60 + t.getUTCMinutes() };
}

/**
 * Returns one of:
 *   { state: 'unknown' }                     no hours entered
 *   { state: 'open24' }                      open 24 hours today
 *   { state: 'open', closes: 'HH:MM' }       open now
 *   { state: 'opens_later', opens: 'HH:MM' } closed, opens later today
 *   { state: 'closed' }                      closed for the rest of today
 */
export function openStatus(hours, now = new Date()) {
  if (!hours?.length) return { state: 'unknown' };
  const { day, minute } = malaysiaClock(now);
  // Every slot from yesterday, today, and tomorrow, on one timeline where today's midnight is 0.
  // A slot that ends at or before it starts runs past midnight.
  const spans = [-1, 0, 1].flatMap(shift => hours
    .filter(slot => slot.day === (day + shift + 7) % 7)
    .map(slot => {
      const start = minutes(slot.opens) + shift * DAY;
      let end = minutes(slot.closes) + shift * DAY;
      if (end <= start) end += DAY;
      return { start, end, allDay: slot.opens === '00:00' && slot.closes === '00:00' };
    }))
    .sort((a, b) => a.start - b.start);

  const current = spans.find(span => span.start <= minute && minute < span.end);
  if (current) {
    // A late slot from yesterday can run into a day that is open 00:00-00:00. The clock is
    // inside that whole-day slot, so the day counts as open 24 hours.
    if (spans.some(span => span.allDay && span.start <= minute && minute < span.end)) return { state: 'open24' };
    // Back-to-back slots (for example 11:00-15:00 and 15:00-22:00) count as one.
    let end = current.end;
    for (const span of spans) if (span.start <= end && span.end > end) end = span.end;
    return { state: 'open', closes: clock(end) };
  }
  const later = spans.find(span => span.start > minute && span.start < DAY);
  return later ? { state: 'opens_later', opens: clock(later.start) } : { state: 'closed' };
}

function clock(total) {
  const m = ((total % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** 22:00 -> '10:00 pm' (detail page). */
export function longTime(hhmm) {
  const m = minutes(hhmm), h = Math.floor(m / 60) % 12 || 12;
  return `${h}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
}

/** 22:00 -> '10 PM', 22:30 -> '10:30 PM' (cards). */
export function shortTime(hhmm) {
  const m = minutes(hhmm), h = Math.floor(m / 60) % 12 || 12;
  return `${h}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''} ${m < 720 ? 'AM' : 'PM'}`;
}

/** Text for the detail page hours row. */
export function detailStatusText(status) {
  switch (status.state) {
    case 'open': return `Open until - ${longTime(status.closes)}`;
    case 'open24': return 'Open 24 hours';
    case 'opens_later': return `Opens at ${longTime(status.opens)}`;
    case 'closed': return 'Closed';
    default: return 'Hours not available';
  }
}

/** Text for card metadata. null means hide it. */
export function cardStatusText(status) {
  switch (status.state) {
    case 'open': return `Open • Closes ${shortTime(status.closes)}`;
    case 'open24': return 'Open 24 hours';
    case 'opens_later': return `Closed • Opens ${shortTime(status.opens)}`;
    case 'closed': return 'Closed';
    default: return null;
  }
}
