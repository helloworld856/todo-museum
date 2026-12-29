'use strict';

// Shared by the scanner and the offline viewer. All dates are ISO UTC days.
const Museum = (() => {
  const tags = ['TODO', 'FIXME', 'HACK'];
  const today = () => new Date().toISOString().slice(0, 10);
  function validDay(day, end = today()) {
    return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
      day >= '1970-01-01' && day <= end && Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().startsWith(day);
  }

  const days = (day, end) => (Date.parse(end) - Date.parse(day)) / 86400000;
  function rank(day, end) {
    const years = Number(end.slice(0, 4)) - Number(day.slice(0, 4)) - (end.slice(5) < day.slice(5));
    if (years >= 10) return 6;
    if (years >= 5) return 5;
    if (years >= 3) return 4;
    if (years >= 1) return 3;
    const age = days(day, end);
    return age >= 180 ? 2 : age >= 30 ? 1 : 0;
  }

  // Count before cropping the public list. Never include Git metadata.
  function inventory(found, asOf) {
    const tags = {TODO: 0, FIXME: 0, HACK: 0}, years = {};
    const milestones = {oneYear: 0, fiveYears: 0, thousand: 0};
    for (const {tag, day} of found) {
      tags[tag]++;
      const year = day.slice(0, 4);
      years[year] = (years[year] || 0) + 1;
      const level = rank(day, asOf);
      if (level >= 3) milestones.oneYear++;
      if (level >= 5) milestones.fiveYears++;
      if (days(day, asOf) === 1000) milestones.thousand++;
    }
    return {total: found.length, tags, years, milestones};
  }

  function readCatalog(raw, now = today()) {
    function check(ok) { if (!ok) throw Error('Invalid report'); }
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const full = raw.version === 2;
    check((full || raw.version === 1) && Array.isArray(raw.items));
    const asOf = full ? raw.asOf : now;
    check(validDay(asOf, now) && raw.items.length <= (full ? 100 : 3));
    const items = raw.items.map(({tag, day}) => {
      check(tags.includes(tag) && validDay(day, asOf));
      return {tag, day};
    });
    check(items.every((item, i) => !i || item.day >= items[i-1].day));
    const limited = Boolean(raw.shallow || raw.skipped || raw.invalidDates);
    const catalog = {asOf, items, limited, full};
    const visible = inventory(items, asOf);
    if (!full) {
      check(items.length);
      return {...catalog, ...visible};
    }
    const {total, years, milestones} = raw;
    check(count(total) && items.length === Math.min(total, 100));
    check(years && typeof years === 'object' && !Array.isArray(years));
    check(Object.entries(years).every(([y, n]) =>
      /^\d{4}$/.test(y) && y >= '1970' && y <= asOf.slice(0, 4) && count(n) && n > 0));
    check(Object.values(years).reduce((s, n) => s + n, 0) === total);
    check(Object.entries(visible.years).every(([y, n]) => years[y] >= n));
    check(tags.every(t => count(raw.tags[t]) && raw.tags[t] >= visible.tags[t]));
    check(tags.reduce((s, t) => s + raw.tags[t], 0) === total);
    if (milestones !== undefined) {
      for (const [key, n] of Object.entries(visible.milestones)) {
        check(count(milestones[key]) && milestones[key] >= n && milestones[key] <= n + total - items.length);
      }
      check(milestones.fiveYears + milestones.thousand <= milestones.oneYear);
    }
    // Older v2 exports don't have milestones. Only reconstruct them for a complete list.
    return {...catalog, total, years, tags: Object.fromEntries(tags.map(t => [t, raw.tags[t]])),
      milestones: milestones ?? (total === items.length ? visible.milestones : null)};
  }

  function achievements(data, retired) {
    const first = data.items[0];
    return [
      Boolean(data.milestones?.thousand || data.items.some(i => days(i.day, data.asOf) === 1000)),
      Boolean(first && rank(first.day, data.asOf) === 6),
      data.full && data.total >= 100,
      retired,
      data.full && !data.limited && data.total === 0
    ];
  }

  // Derive a ticket without changing the scan record. Captions and specimen
  // choices alone never shift the end date of a scanned ticket.
  function ticket(item, draft, {number, source, caption, asOf, now, limited}) {
    const tag = draft.tag ?? item.tag;
    const day = draft.day ?? item.day;
    const title = (draft.title ?? caption).trim();
    const retired = Boolean(draft.retired);
    const demo = source === 'examples';
    const manual = source === 'blank' || day !== item.day || tag !== item.tag || (demo && title !== caption);
    const end = manual || demo || retired ? now : asOf;
    const mark = limited ? 'limited' : manual ? 'manual' : demo ? 'sample' : 'record';
    return {
      number, tag, day, title, retired, end, mark,
      age: validDay(day, end) ? days(day, end) : null,
      plate: draft.plate ?? tags.indexOf(tag),
      signature: draft.signature?.trim(), tribute: draft.tribute?.trim()
    };
  }

  // Keep the original serial numbers even when two tickets share a date and tag.
  function findTickets(tickets, {tag, query = '', newest = false}) {
    const key = query.trim().toLowerCase();
    const serial = /^[#№]?\d{1,3}$/.test(key) ? Number(key.replace(/^[#№]/, '')) : null;
    const matches = tickets.filter(ticket => {
      if (tag && tag !== ticket.tag) return false;
      if (serial !== null) return ticket.number === serial;
      return [ticket.tag, ticket.day, ticket.title].some(value => value.toLowerCase().includes(key));
    });
    return matches.sort((a, b) => {
      if (a.age === null || b.age === null) return (a.age === null) - (b.age === null);
      const order = a.day.localeCompare(b.day);
      return (newest ? -order : order) || a.number - b.number;
    });
  }

  return {tags, today, validDay, days, rank, inventory, readCatalog, achievements, ticket, findTickets};
})();
if (typeof module !== 'undefined') module.exports = Museum;
