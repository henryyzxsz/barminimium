import { summarize } from './data.js';

const play = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3.5Q4 2 5.4 2.8l8 4.4q1.4.8 0 1.6l-8 4.4Q4 14 4 12.5Z"/></svg>';
const pause = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>';
const close = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10m0-10L3 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const dayOf = entry => Number(entry.date.slice(-2));

// Use the same monthly calculation for every cutoff. Empty days reuse the previous snapshot.
export function timeline(state, month, summary) {
  const days = new Set([...summary.transactions, ...summary.contributions].map(dayOf));
  const snapshots = [];
  const last = Math.max(0, ...days);
  for (let day = 0; day <= last; day++) {
    if (day && !days.has(day)) {
      snapshots.push(snapshots[day - 1]);
      continue;
    }
    const throughDay = entry => dayOf(entry) <= day;
    snapshots.push(day === last ? summary : summarize({
      ...state,
      transactions: summary.transactions.filter(throughDay),
      savingsContributions: summary.contributions.filter(throughDay)
    }, month));
  }
  return snapshots;
}

// Keep the bar, rings and interactive elements mounted. Only patch changed values at day boundaries.
function updateCard(target, markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const next = template.content.firstElementChild;
  const value = next.dataset.progressValue;
  const fill = Math.min(100, Number(value));
  target.classList.toggle('is-over', next.classList.contains('is-over'));
  target.dataset.progressValue = value;
  target.dataset.currentProgress = value || '0';
  target.dataset.animating = 'false';
  target.setAttribute('aria-label', next.getAttribute('aria-label'));
  const copy = selector => {
    const el = target.querySelector(selector), source = next.querySelector(selector);
    if (el.textContent !== source.textContent) el.replaceChildren(...source.childNodes);
  };
  const ring = target.querySelector('[data-motion-ring]');
  if (ring) {
    ring.setAttribute('stroke-dashoffset', String(100 - fill));
    ring.setAttribute('opacity', fill ? '1' : '0');
    copy('.ring-center');
    copy('.ring-card-foot > span:first-child');
    return;
  }
  target.querySelector('[data-motion-bar]').style.width = fill + '%';
  const meter = target.querySelector('.spending-meter');
  for (const attr of ['aria-valuenow', 'aria-valuetext']) {
    meter.setAttribute(attr, next.querySelector('.spending-meter').getAttribute(attr));
  }
  copy('.spending-headline');
  copy('.spending-amounts');
  copy('.spending-meter-labels');
  copy('.spending-hero-footer > div:nth-child(2) strong');
  copy('.spending-hero-footer > div:nth-child(3) strong');
}

export function mountHistory({state, selectedMonth, summary, stopAnimation, summaryCard, categoryCard}) {
  const main = document.querySelector('#main');
  const hero = main.querySelector('.spending-hero');
  if (!hero || (!summary.transactions.length && !summary.contributions.length)) return () => {};

  const kicker = hero.querySelector('.card-kicker');
  const row = document.createElement('div');
  row.className = 'month-replay';
  row.innerHTML = `
    <button type="button" class="month-launch">${play} Replay month</button>
    <div class="month-player" role="group" aria-label="Month replay" hidden>
      <button type="button" class="month-play"></button>
      <span class="month-date"></span>
      <label class="month-scrubber">
        <span class="month-track"></span>
        <input type="range" min="0" step="1" aria-label="Through day">
      </label>
      <button type="button" class="month-close" aria-label="Close month replay" title="Close replay">${close}</button>
    </div>`;
  kicker.replaceWith(row);
  row.prepend(kicker);
  const launch = row.querySelector('.month-launch');
  const player = row.querySelector('.month-player');
  const toggle = row.querySelector('.month-play');
  const slider = row.querySelector('input');
  const date = row.querySelector('.month-date');
  const allocation = main.querySelector('.budget-allocation-note > span');
  const allocationText = allocation?.textContent;
  const cards = [...main.querySelectorAll('.ring-card')].map(card =>
    [card, state.categories.find(category => category.id === card.dataset.id)]);
  const month = new Date(selectedMonth + '-01T12:00:00').toLocaleDateString('en-US', {month:'short'});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const { signal } = listeners;
  let snapshots, previous, last, day, frame;

  function show(index) {
    day = index;
    slider.value = day;
    date.textContent = day ? `${month} ${day}` : 'Start';
    slider.setAttribute('aria-valuetext', day ? date.textContent : 'Start of the month');
    player.style.setProperty('--through', day / last * 100 + '%');
    const s = snapshots[day];
    if (s === previous) return;
    updateCard(hero, summaryCard(s));
    for (const [card, category] of cards) {
      if (!previous || previous.categoryTotals[category.id] !== s.categoryTotals[category.id]) {
        updateCard(card, categoryCard(category, s));
      }
    }
    if (allocation) {
      const amount = Math.abs(s.unallocatedCents) / 100;
      const money = amount.toLocaleString('en-US', {style:'currency', currency:'USD', minimumFractionDigits:Number.isInteger(amount) ? 0 : 2});
      allocation.textContent = day === last ? allocationText : s.unallocatedCents >= 0
        ? `${money} of your income is still available to allocate.`
        : `Your category limits and savings exceed your income by ${money}.`;
    }
    previous = s;
  }

  function setPlaying(running) {
    cancelAnimationFrame(frame);
    frame = 0;
    toggle.innerHTML = running ? pause : play;
    toggle.title = running ? 'Pause month replay' : 'Play month replay';
    toggle.setAttribute('aria-label', toggle.title);
    main.classList.toggle('month-running', running);
    if (!running) return;
    if (day === last) show(0);
    const interval = Math.max(350, 2200 / last);
    const start = performance.now() - day * interval;
    function tick(now) {
      const position = Math.min(last, Math.max(day, (now - start) / interval));
      if (Math.floor(position) !== day) show(Math.floor(position));
      player.style.setProperty('--through', position / last * 100 + '%');
      if (day < last) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(tick);
  }

  function finish(focus = false) {
    if (player.hidden) return;
    setPlaying(false);
    show(last);
    row.classList.remove('month-open');
    player.hidden = true;
    if (focus) launch.focus({preventScroll:true});
  }

  launch.onclick = () => {
    stopAnimation();
    snapshots ??= timeline(state, selectedMonth, summary);
    slider.max = last = snapshots.length - 1;
    row.classList.add('month-open');
    player.hidden = false;
    previous = null;
    show(0);
    setPlaying(!state.settings.reduceMotion && !reduced.matches);
    toggle.focus({preventScroll:true});
  };
  toggle.onclick = () => setPlaying(!frame);
  slider.oninput = () => { setPlaying(false); show(Number(slider.value)); };
  row.querySelector('.month-close').onclick = () => finish(true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !player.hidden) finish(true);
  }, {signal});
  document.addEventListener('click', event => {
    if (event.target.closest('[data-action], a[href]')) finish();
  }, {capture:true, signal});
  reduced.addEventListener('change', () => { stopAnimationIfOpen(); finish(); }, {signal});
  function stopAnimationIfOpen() {
    if (!player.hidden) stopAnimation();
  }
  return () => {
    listeners.abort();
    finish();
    row.replaceWith(kicker);
  };
}
