'use strict';

// Each source array owns its selection. A fresh import can reuse the same
// serial numbers without inheriting another report's tickets or captions.
function createBook({makePlate, edit, download}) {
  const $ = id => document.getElementById(id);
  const limit = 3;
  const dialog = $('book'), list = $('book-list'), sheet = $('sheet');
  const query = $('book-query'), tag = $('book-tag'), order = $('book-order');
  const sessions = new WeakMap();
  const serial = number => String(number).padStart(3, '0');
  let source, tickets, scope, truncated, date, t, picked, matches, rows;

  function makeRow(ticket, current) {
    const {number, day, title, plate, age, retired, end} = ticket;
    const row = $('book-row').content.firstElementChild.cloneNode(true);
    const open = row.querySelector('.book-edit');
    open.prepend(makePlate(plate, 96));
    if (number === current) open.setAttribute('aria-current', 'true');
    open.title = t.edit + ' · № ' + serial(number);
    open.onclick = () => {
      dialog.close();
      edit(source, number - 1);
    };
    row.querySelector('b').textContent = '№ ' + serial(number);
    row.querySelector('strong').textContent = ticket.tag;
    row.querySelector('.book-title').textContent = title;
    row.querySelector('small').textContent = age === null ? t.fixDate :
      [day, t.levels[Museum.rank(day, end)], retired ? t.retiredTitle : ''].filter(Boolean).join(' · ');
    row.querySelector('.book-age').textContent = age === null ? '—' : Printer.format(age) + ' ' + t.days;
    const pick = row.querySelector('.book-pick');
    pick.onclick = () => toggle(number);
    return {row, pick};
  }

  function toggle(number) {
    const index = picked.indexOf(number);
    if (index >= 0) picked.splice(index, 1);
    else if (picked.length < limit && tickets[number - 1].age !== null) picked.push(number);
    updateSelection();
  }

  function updateSelection() {
    for (const {number, age} of matches) {
      const {pick} = rows[number - 1];
      const index = picked.indexOf(number);
      pick.setAttribute('aria-pressed', String(index >= 0));
      pick.disabled = index < 0 && (picked.length === limit || age === null);
      pick.querySelector('span').textContent = index >= 0 ? index + 1 : '';
      pick.title = (index >= 0 ? t.removeTicket : t.selectTicket) + ' · № ' + serial(number);
      pick.setAttribute('aria-label', pick.title);
    }
    const chips = $('picked'), first = $('pick-first');
    chips.hidden = picked.length === 0;
    chips.replaceChildren(...picked.map((number, index) => {
      const chip = document.createElement('button');
      chip.textContent = serial(number) + ' ×';
      chip.setAttribute('aria-label', t.removeTicket + ' · № ' + serial(number));
      chip.onclick = () => {
        toggle(number);
        (chips.children[index] || chips.lastElementChild || (first.hidden ? query : first)).focus();
      };
      return chip;
    }));
    const available = matches.filter(ticket => ticket.age !== null).slice(0, limit);
    first.hidden = picked.length > 0 || !available.length;
    first.textContent = t.pickFirst(available.length);
    first.onclick = () => {
      picked.push(...available.map(ticket => ticket.number));
      updateSelection();
      $('preview-sheet').focus();
    };
    $('picked-count').textContent = picked.length + '/' + limit;
    const invalid = picked.find(n => tickets[n - 1].age === null);
    $('book-hint').textContent = invalid ? t.invalidPick(serial(invalid)) : t.bookHint;
    $('book-hint').classList.toggle('invalid', Boolean(invalid));
    $('preview-sheet').disabled = !picked.length || Boolean(invalid);
  }

  function filter() {
    matches = Museum.findTickets(tickets, {query:query.value, tag:tag.value, newest:order.value === 'newest'});
    $('book-count').textContent = [scope, truncated ? t.oldestOnly : '', matches.length + ' / ' + tickets.length]
      .filter(Boolean).join(' · ');
    $('book-reset').hidden = !query.value && !tag.value && order.value === 'oldest';
    list.replaceChildren(...matches.map(ticket => rows[ticket.number - 1].row));
    list.parentElement.scrollTop = 0;
    $('book-empty').hidden = matches.length > 0;
    updateSelection();
  }
  query.oninput = tag.onchange = order.onchange = filter;
  function reset() {
    query.value = tag.value = '';
    order.value = 'oldest';
    filter();
  }
  $('book-reset').onclick = () => { reset(); query.focus(); };

  function preview(show) {
    $('book-heading').textContent = show ? t.sheetTitle : t.book;
    $('book-index').hidden = show;
    $('book-preview').hidden = !show;
    if (!show) {
      sheet.width = sheet.height = 1;
      sheet.removeAttribute('aria-label');
    }
  }
  $('preview-sheet').onclick = () => {
    Printer.sheet(sheet, picked.map(n => tickets[n - 1]), scope, date, t);
    preview(true);
    $('book-heading').focus();
  };
  $('back-to-book').onclick = () => { preview(false); $('preview-sheet').focus(); };
  $('save-sheet').onclick = () => download(sheet, 'todoseum-' + picked.map(serial).join('-'));
  $('book-close').onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    sessions.set(source, {picked, query:query.value, tag:tag.value, order:order.value});
    preview(false);
    list.replaceChildren();
    $('pick-first').onclick = null;
    source = tickets = rows = matches = picked = null;
  };

  return options => {
    ({source, tickets, scope, truncated, date, t} = options);
    const session = sessions.get(source);
    picked = session?.picked ?? [];
    query.value = session?.query ?? '';
    tag.value = session?.tag ?? '';
    order.value = session?.order ?? 'oldest';
    dialog.style.setProperty('--rows', Math.min(5, tickets.length));
    rows = tickets.map(ticket => makeRow(ticket, options.current));
    preview(false);
    filter();
    dialog.showModal();
    $('book-heading').focus();
    list.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  };
}
