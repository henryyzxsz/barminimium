import {chartMarkup,mountPerformance} from './performance.js';
import {mountFilm} from './film.js';
import {mountHistory} from './history.js';
import { createInitialState, loadState, persistState, summarize, addTransaction, updateBudget, addGoalContribution, createGoal, setCheckIn } from './data.js';

const $ = (selector, root = document) => root.querySelector(selector);
const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  wallet:'<path d="M20 8V5H6a3 3 0 0 0 0 6h15v9H6a3 3 0 0 1-3-3V8"/><path d="M21 11h-6v5h6"/><path d="M17 13.5h.1"/>',
  activity:'<path d="M4 7h16M4 12h11M4 17h7"/><path d="m17 15 3 3-3 3m3-3h-7"/>',
  flag:'<path d="M5 21V4m0 0c5-5 9 5 14 0v10c-5 5-9-5-14 0"/>',
  home:'<path d="m3 10 9-7 9 7M5 9v11h14V9M9 20v-7h6v7"/>',
  basket:'<path d="m3 9 2 11h14l2-11H3ZM8 9l4-6 4 6M9 13v3m6-3v3"/>',
  coffee:'<path d="M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm13 1h2a3 3 0 1 1 0 6h-2M8 3v2m5-2v2"/>',
  car:'<path d="m4 10 2-6h12l2 6M3 10h18v8H3v-8Zm2 8v3m14-3v3M6 14h2m8 0h2"/>',
  bag:'<path d="M5 7h14l2 14H3L5 7Zm3 0V5a4 4 0 0 1 8 0v2"/>',
  play:'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10 8 6 4-6 4V8Z"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-14 4h2m5 0h2"/>',
  settings:'<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  book:'<path d="M12 5v16M3 3c4-1 6 0 9 2 3-2 5-3 9-2v16c-4-1-6 0-9 2-3-2-5-3-9-2V3Z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  umbrella:'<path d="M3 11a9 9 0 0 1 18 0H3Zm9 0v8a2 2 0 0 0 4 0M12 2v2"/>',
  plane:'<path d="m21 3-7 18-3-8-8-3L21 3ZM11 13 21 3"/>',
  trend:'<path d="m3 16 6-6 4 4 8-9m-6 0h6v6"/>',
  arrowdown:'<path d="M12 3v18m-6-6 6 6 6-6"/>',
  arrowup:'<path d="M12 21V3m-6 6 6-6 6 6"/>',
  leaf:'<path d="M20 3c-10-1-17 3-16 10s9 10 13 3c2-3 2-8 3-13ZM4 20 15 9"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  edit:'<path d="m14 4 6 6M4 20l4-1L21 6l-4-4L4 15v5Z"/>',
  heart:'<path d="M20 5a5 5 0 0 0-8 2 5 5 0 0 0-8-2c-5 5 3 11 8 15 5-4 13-10 8-15Z"/>',
  spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
};
const icon = (name, cls='') => `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.wallet}</svg>`;
const esc = (text) => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (cents, decimals=false) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:decimals || cents % 100 ? 2 : 0,maximumFractionDigits:2}).format(cents/100);
const percent = (a,b) => b ? Math.round(a / b * 100) : 0;
const dateLabel = date => new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
const monthLabel = month => new Date(month+'-01T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
let storage;
try { storage = window.localStorage; } catch { storage = {getItem:()=>null,setItem:()=>{throw new Error('Storage unavailable')}}; }
let state = loadState(storage);
let currentPage = 'overview';
let selectedMonth = state.month || '2026-10';
let categoryFilter = 'all';
let activityFilter = 'all';
let searchTerm = '';
let toastTimeout;
let undoState = null;
let checkInStep = 0;
let feeling = 'steady';
let lastFocus;
const modal = $('#modal');

function save(next, message) {
  undoState = state;
  state = {...next, month:selectedMonth};
  let saved = true;
  try { const result = persistState(storage, state); if (result === false) saved = false; } catch { saved = false; }
  applyPreferences();
  render();
  if (message) toast(saved ? message : `${message} Changes could not be saved in this browser.`, true);
}
function applyPreferences() {
  document.documentElement.classList.toggle('reduce-motion', Boolean(state.settings?.reduceMotion));
}
function toast(message, undo=false) {
  clearTimeout(toastTimeout);
  $('#toast').innerHTML = `${icon('check')}<span>${esc(message)}</span>${undo ? '<button data-action="undo">Undo</button>' : ''}<button class="toast-close" data-action="dismiss-toast" aria-label="Dismiss notification">${icon('close')}</button>`;
  $('#toast').removeAttribute('inert');
  $('#toast').classList.add('visible');
  toastTimeout = setTimeout(dismissToast,6500);
}
function dismissToast(){ $('#toast').classList.remove('visible'); $('#toast').setAttribute('inert',''); }
function sparkArt() {
  return '<div class="hero-art budget-art" aria-hidden="true"><i class="prop prop-card"></i><i class="prop prop-coin"></i><i class="prop prop-coin"></i></div>';
}
function header(title, subtitle) {
  const months = [...new Set(['2026-10','2026-11',selectedMonth,...state.transactions.map(t=>t.date.slice(0,7)),...state.savingsContributions.map(t=>t.date.slice(0,7))])].sort();
  const heading=subtitle
    ? `<div><div class="eyebrow">YOUR MONEY, YOUR PACE <span>✳</span></div><h1>${title}</h1><p>${subtitle}</p></div>`
    : `<h1>${title}<button class="perf-help" data-action="performance-info" aria-label="How budget performance is calculated">${icon('help')}</button></h1>`;
  return `<div class="page-heading">${heading}<div class="heading-actions"><label class="month-select">${icon('calendar')}<span class="sr-only">Selected month</span><select id="month-select" aria-label="Selected month">${months.map(month=>`<option value="${month}" ${selectedMonth===month?'selected':''}>${monthLabel(month)}</option>`).join('')}</select>${icon('down')}</label><button class="button primary" data-action="add-expense">${icon('plus')}<span>Add expense</span></button></div></div>`;
}
function spendingPercentage(spent, budget) {
  if(spent === 0) return 0;
  return budget > 0 ? spent / budget * 100 : null;
}
const formatPercentage = new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
function percentageLabel(value) {
  if(value === null) return '—';
  if(value > 0 && value < .1) return '<0.1';
  return formatPercentage.format(value);
}
function summaryCard(s) {
  const value = spendingPercentage(s.spentCents,s.allocatedCents);
  const fill = value === null ? 0 : Math.min(100,value);
  const above = s.spentCents > s.allocatedCents;
  const remaining = value === null ? null : Math.max(0,100-value);
  const label = value === null ? 'Spending recorded with no budget set' : `${percentageLabel(value)}% of your category budget spent`;
  return `<section class="spending-hero ${above?'is-over':''}" aria-label="Monthly overview" data-progress-visual data-progress-key="${selectedMonth}:total" data-progress-value="${value ?? ''}"><div class="spending-hero-top"><div class="spending-intro"><span class="card-kicker">YOUR MONTH, AT A GLANCE</span><div class="spending-headline"><strong class="spending-percentage" aria-label="${label}"><span data-animated-value aria-hidden="true">${percentageLabel(value)}</span>${value===null?'':'<span class="percent-symbol" aria-hidden="true">%</span>'}</strong><div><h2>${value===null?'Set a budget to get started.':'of your budget spent'}</h2><p>${above?'A little over your plan. There’s always room to adjust.':'Based on your category limits.'}</p></div></div><p class="spending-amounts"><strong>${money(s.spentCents,true)}</strong> spent of your <strong>${money(s.allocatedCents)}</strong> monthly budget</p></div>${sparkArt()}</div><div class="spending-meter" role="progressbar" aria-label="Monthly spending against category budget" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${fill}" aria-valuetext="${label}; ${money(s.spentCents,true)} spent of ${money(s.allocatedCents)} planned"><div class="spending-meter-labels" aria-hidden="true"><span><i></i>${value===null?'No budget set':`${percentageLabel(value)}% spent`}</span><span>${value===null?'Set category limits below':above?`${percentageLabel(value-100)}% above plan`:`${percentageLabel(remaining)}% of your budget remaining`}</span></div><div class="spending-track" aria-hidden="true"><span class="spending-fill" data-motion-bar style="width:${fill}%"></span></div><div class="spending-scale" aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div></div><div class="spending-hero-footer"><div><span>${icon('arrowdown')}Monthly income</span><strong>${money(s.incomeCents)}</strong></div><div><span>${icon('leaf')}Set aside for your goals</span><strong>${money(s.savedCents)}</strong></div><div><span>${icon('wallet')}Left after spending & savings <button class="inline-info" aria-label="How this amount is calculated" data-action="balance-info">${icon('help')}</button></span><strong>${money(s.remainingCents,true)}</strong></div></div></section>`;
}
function checkInCard() {
  const done = state.checkIns?.length > 0;
  return `<section class="checkin-card"><div class="checkin-top"><span class="icon-tile">${icon(done?'check':'spark')}</span><span class="small-badge">${done?'CHECKED IN':'A MOMENT FOR YOU'}</span></div><h2>${done?'Look at you, showing up.':'Small check-in.\nClearer head.'}</h2><p>${done?'Your weekly check-in is complete. Come back when it’s useful.':'A minute to see where you are.\nAnd feel good about what’s next.'}</p><button class="button checkin-button" data-action="check-in">${done?'View your check-in':'Let’s check in'}${icon('arrow')}</button><div class="checkin-foot">${icon(done?'check':'clock')} ${done?'No streaks. No catching up.':'About a minute. Entirely at your pace.'}</div></section>`;
}
function categoryCard(c, s) {
  const spent = s.categoryTotals[c.id] || 0;
  const value = spendingPercentage(spent,c.limitCents);
  const fill = value === null ? 0 : Math.min(100,value);
  const above = spent > c.limitCents;
  const status = value===null?'No budget set':spent===0?'Not started':above?'Above plan':spent===c.limitCents?'Fully used':'Within plan';
  const accessibleLabel = value===null ? `${c.name}: spending recorded, no budget set. Edit budget` : `${c.name}: ${percentageLabel(value)}% spent. ${status}. Edit budget`;
  return `<button class="category-card ring-card ${c.color} ${above?'is-over':''}" data-action="edit-budget" data-id="${c.id}" data-progress-visual data-progress-key="${selectedMonth}:${c.id}" data-progress-value="${value ?? ''}" aria-label="${esc(accessibleLabel)}"><div class="category-card-top"><div class="category-title"><span class="category-icon">${icon(c.icon)}</span><h3>${esc(c.name)}</h3></div><span class="card-edit">${icon('edit')}</span></div><div class="category-ring" aria-hidden="true"><svg class="ring-svg" viewBox="0 0 160 160" fill="none"><circle class="ring-track" cx="80" cy="80" r="67" stroke-width="10"/><circle class="ring-progress" data-motion-ring cx="80" cy="80" r="67" stroke-width="10" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="${100-fill}" transform="rotate(-90 80 80)" opacity="${fill>0?1:0}"/></svg><div class="ring-center"><strong class="ring-number"><span data-animated-value>${percentageLabel(value)}</span>${value===null?'':'<small>%</small>'}</strong><span class="ring-label">${value===null?'not set':'spent'}</span></div></div><div class="ring-card-foot"><span>${status}</span><span class="ring-hint">Adjust budget ${icon('arrow')}</span></div></button>`;
}
function categorySection(s, full=false) {
  const cats = state.categories.filter(c=>categoryFilter==='all' || (categoryFilter==='essentials'?['home','groceries','transport','subscriptions'].includes(c.id):['dining','lifestyle'].includes(c.id)));
  return `<section class="budget-section"><div class="section-heading"><div><h2>${full?'Your spending, by category':'Spending by category'}</h2><p>${full?'See how much of each budget you’ve used, at a glance.':'See how much of each budget you’ve used.'}</p></div>${!full?'<a class="text-link" href="#budget">Manage budget '+icon('arrow')+'</a>':''}</div><div class="category-filters" role="group" aria-label="Budget category filters">${[['all','All categories'],['essentials','The essentials'],['joys','Everyday joys']].map(([value,label])=>`<button class="filter-chip ${categoryFilter===value?'selected':''}" data-action="category-filter" data-value="${value}" aria-pressed="${categoryFilter===value}">${label}</button>`).join('')}<span class="filter-hint">Click a card to adjust</span></div><div class="category-grid ${full?'full-grid':''}" id="category-grid">${cats.map(c=>categoryCard(c,s)).join('')}</div></section>`;
}
function goalCard(goal, compact=false) {
  const complete = goal.savedCents >= goal.targetCents;
  const pct = complete ? 100 : Math.min(99, percent(goal.savedCents, goal.targetCents));
  return `<article data-goal="${esc(goal.id)}" class="goal-card ${goal.color} ${compact?'compact':''}"><div class="goal-top"><span class="goal-icon">${icon(goal.icon)}</span><span class="goal-percent">${pct}<span>%</span></span></div><div><h3>${esc(goal.name)}</h3><p>${goal.id==='cushion'?'A softer landing for life’s surprises.':goal.id==='japan'?'For the memories you haven’t made yet.':'A little closer with every contribution.'}</p></div><div class="goal-progress"><div class="goal-amount"><strong>${money(goal.savedCents)}</strong><span>of ${money(goal.targetCents)}</span></div><div class="progress-track"><span style="--progress:${Math.min(100,pct)}%"></span></div></div><button class="goal-add" data-action="add-contribution" data-id="${goal.id}" ${complete?'disabled':''}>${icon(complete?'check':'plus')}${complete?'Goal reached':'Add a little'}</button></article>`;
}
function upcomingCard() {
  if(selectedMonth!=='2026-10')return `<section class="upcoming-card"><div class="section-heading"><h2>On the horizon</h2>${icon('calendar')}</div><p class="section-subtext">No sample reminders for this month.</p><p class="form-hint">Your recorded expenses will appear in Activity as you add them.</p></section>`;
  return `<section class="upcoming-card"><div class="section-heading"><h2>On the horizon</h2>${icon('calendar')}</div><p class="section-subtext">A heads-up for next month.</p><div class="upcoming-item"><span class="bill-date"><small>NOV</small>01</span><div><strong>Rent</strong><span>Home & bills</span></div><strong>$1,650</strong></div><div class="upcoming-item"><span class="bill-date"><small>NOV</small>05</span><div><strong>Spotify</strong><span>Subscriptions</span></div><strong>$12.99</strong></div><div class="upcoming-note">Sample reminders · not included in October spending</div></section>`;
}
function transactionRows(transactions, detailed=false) {
  if (!transactions.length) return `<div class="empty-state">${icon('leaf')}<h3>A fresh page.</h3><p>${searchTerm?'No expenses match your search. Try a different word.':'Your expenses will show up here when you add them.'}</p>${searchTerm?'':'<button class="button secondary" data-action="add-expense">Add your first expense</button>'}</div>`;
  return `<div class="transaction-list">${transactions.map(t=>{
    const c=state.categories.find(x=>x.id===t.categoryId);
    return `<button class="transaction-row" data-action="transaction-detail" data-id="${esc(t.id)}"><span class="merchant-icon ${c?.color||'sage'}">${icon(c?.icon)}</span><span class="transaction-name"><strong>${esc(t.merchant)}</strong><span>${esc(c?.name||'Expense')}${detailed&&t.note?' · '+esc(t.note):''}</span></span><time datetime="${t.date}">${dateLabel(t.date)}</time><strong class="transaction-amount">−${money(t.amountCents,true)}</strong>${icon('chevron','row-arrow')}</button>`;
  }).join('')}</div>`;
}
function activitySection(s,full=false) {
  const filtered = s.transactions.filter(t=>(activityFilter==='all'||t.categoryId===activityFilter) && (!searchTerm || `${t.merchant} ${t.note||''} ${state.categories.find(c=>c.id===t.categoryId)?.name||''}`.toLowerCase().includes(searchTerm.toLowerCase())));
  return `<section class="activity-panel"><div class="section-heading"><div><h2>${full?'The everyday details':'Life lately'}</h2><p>${full?'A clear view of where your money went.':'The little things, all in one place.'}</p></div>${!full?'<a class="text-link" href="#activity">View activity '+icon('arrow')+'</a>':`<span class="count-badge">${s.transactions.length} expense${s.transactions.length===1?'':'s'}</span>`}</div>${full?`<div class="activity-toolbar"><label class="search-field">${icon('search')}<input type="search" id="activity-search" placeholder="Find an expense…" aria-label="Search expenses" value="${esc(searchTerm)}"></label><select id="activity-filter" aria-label="Filter expenses by category"><option value="all">All categories</option>${state.categories.map(c=>`<option value="${c.id}" ${activityFilter===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div><div class="activity-results" aria-live="polite" id="activity-results">${transactionRows(filtered,true)}</div>`:transactionRows(s.transactions.slice(0,4))}</section>`;
}
function renderOverview(s) {
  return `${header('Budget performance')}${chartMarkup()}<div class="overview-hero">${summaryCard(s)}</div><div class="overview-budgets">${categorySection(s)}</div><div class="overview-bottom"><div class="overview-activity">${activitySection(s)}</div><div class="overview-wellbeing">${checkInCard()}</div><div class="overview-goal"><div class="section-heading"><div><h2>Your savings goal</h2><p>One small step at a time.</p></div></div>${state.goals.length?goalCard(state.goals[0],true):'<button class="button secondary" data-action="new-goal">Create your first goal</button>'}<a class="all-goals-link" href="#goals">See all your goals ${icon('arrow')}</a></div></div><div class="end-note"><span>✳</span>You don’t have to figure it all out today.</div>`;
}
function renderBudget(s) {
  return `${header('Your monthly budget.','Set a limit for each category and see how your plan adds up.')}<div class="overview-hero">${summaryCard(s)}</div><div class="budget-allocation-note">${icon('leaf')}<span>${s.unallocatedCents>=0?`${money(s.unallocatedCents)} of your income is still available to allocate.`:`Your category limits and savings exceed your income by ${money(Math.abs(s.unallocatedCents))}.`}</span><span>Adjust a category to make it yours.</span></div>${categorySection(s,true)}<div class="soft-note">${icon('leaf')}<div><strong>A budget is a guide. You’re allowed to adjust it.</strong><p>Percentages show spending relative to each category’s budget. Select a circle to view amounts and adjust your plan.</p></div></div>`;
}
function renderGoals(s) {
  return `${header('Your savings goals.','Give the things you’re looking forward to a little room to grow.')}<div class="goals-summary"><span class="round-icon">${icon('flag')}</span><div><span>Total set aside for your goals</span><strong>${money(state.goals.reduce((sum,g)=>sum+g.savedCents,0))}</strong></div><button class="button secondary" data-action="new-goal">${icon('plus')}New goal</button></div><div class="goals-grid">${state.goals.map(g=>goalCard(g)).join('')}<button class="new-goal-card" data-action="new-goal"><span>${icon('plus')}</span><h3>What’s your next little dream?</h3><p>A trip. A cushion. A fresh start.<br>Make a little space for it.</p></button></div><div class="soft-note">${icon('heart')}<div><strong>Progress doesn’t need a deadline.</strong><p>Add to a goal whenever it works for you. Every contribution counts.</p></div></div>`;
}
let clearHistory, clearFilm, clearPerformance;
function render(chartDelay=0) {
  const previous=clearPerformance?.();
  clearPerformance=null;
  clearHistory?.();
  const previousProgress = captureBudgetVisuals();
  const s=summarize(state,selectedMonth);
  const names={overview:'Overview',budget:'My budget',activity:'Activity',goals:'Goals'};
  const pages=[['intro','Intro','home'],['overview','Overview','grid'],['budget','My budget','wallet'],['activity','Activity','activity'],['goals','Goals','flag']];
  $('#breadcrumb').textContent=names[currentPage];
  $('#navigation').innerHTML=pages.map(([id,label,glyph])=>`<a class="nav-item ${currentPage===id?'active':''}" href="#${id}" ${currentPage===id?'aria-current="page"':''}>${icon(glyph)}<span>${label}</span>${id==='goals'?`<span class="nav-count">${state.goals.length}</span>`:''}</a>`).join('');
  markNav(currentPage);
  $('#main').dataset.page=currentPage;
  $('#main').innerHTML=currentPage==='overview'?renderOverview(s):currentPage==='budget'?renderBudget(s):currentPage==='goals'?renderGoals(s):`${header('Your activity.','A coffee, a grocery run, a good night out. It all belongs here.')}${activitySection(s,true)}`;
  if(currentPage==='overview'){
    clearPerformance=mountPerformance($('.performance'),state,selectedMonth,{previous,delay:chartDelay});
  }
  animateBudgetVisuals(previousProgress);
  clearHistory=mountHistory({state,selectedMonth,summary:s,summaryCard,categoryCard,stopAnimation:()=>cancelAnimationFrame(budgetAnimationFrame)});
  document.title=`${names[currentPage]} · barminimium`;
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
}
let budgetAnimationFrame = 0;
function captureBudgetVisuals() {
  cancelAnimationFrame(budgetAnimationFrame);
  return new Map([...document.querySelectorAll('[data-progress-visual]')].map(el=>[el.dataset.progressKey,Number(el.dataset.currentProgress || 0)]));
}
function animateBudgetVisuals(previous = new Map()) {
  cancelAnimationFrame(budgetAnimationFrame);
  const reduced = state.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visuals = [...document.querySelectorAll('[data-progress-visual]')].map(el=>({
    el, target:el.dataset.progressValue === '' ? null : Number(el.dataset.progressValue),
    from:previous.get(el.dataset.progressKey) || 0,
    number:el.querySelector('[data-animated-value]'), ring:el.querySelector('[data-motion-ring]'), bar:el.querySelector('[data-motion-bar]')
  }));
  function draw(item,value,finished) {
    const fill=Math.max(0,Math.min(100,value));
    item.el.dataset.currentProgress=value;
    if(item.number)item.number.textContent=item.target===null?'—':percentageLabel(value);
    if(item.ring){item.ring.setAttribute('stroke-dashoffset',String(100-fill));item.ring.setAttribute('opacity',fill>0?'1':'0');}
    if(item.bar)item.bar.style.width=`${fill}%`;
    item.el.dataset.animating=finished?'false':'true';
  }
  const duration = previous.size ? 760 : 1250;
  const start=performance.now();
  function tick(now) {
    const elapsed=Math.max(0,Math.min(1,(now-start)/duration));
    const eased=1-Math.pow(1-elapsed,3);
    visuals.forEach(item=>draw(item,item.target===null?0:item.from+((item.target||0)-item.from)*eased,elapsed===1));
    if(elapsed<1)budgetAnimationFrame=requestAnimationFrame(tick);
  }
  if(!visuals.length)return;
  if(reduced){visuals.forEach(item=>draw(item,item.target||0,true));return;}
  visuals.forEach(item=>draw(item,item.from,false));
  budgetAnimationFrame=requestAnimationFrame(tick);
}
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>animateBudgetVisuals(captureBudgetVisuals()));

function showModal(content, className='') {
  if (!modal.open) lastFocus=document.activeElement;
  $('#modal-content').innerHTML=content;
  modal.className=className;
  if (!modal.open) modal.showModal();
  const liveForm=$('#budget-form, #contribution-form, #expense-form',modal);
  if (liveForm) mountPreview(liveForm);
  requestAnimationFrame(()=>{ const field=$('[autofocus]',modal); if(field) field.focus(); });
}
function closeModal() {
  modal.close();
  if(lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
  else {
    const action=lastFocus?.dataset?.action;
    const id=lastFocus?.dataset?.id;
    const replacement=action ? [...document.querySelectorAll('[data-action]')].find(el=>el.dataset.action===action && (!id||el.dataset.id===id)) : null;
    (replacement || $('#main')).focus({preventScroll:true});
  }
}
function modalHeader(kicker,title,subtitle='') {
  return `<div class="modal-header"><div><span class="card-kicker">${kicker}</span><h2 id="modal-title">${title}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div>`;
}
function formError(error) { const el=$('#form-error',modal); if(el) {el.textContent=error.message||String(error);el.hidden=false;} }
function expenseModal() {
  showModal(`${modalHeader('THE EVERYDAY DETAILS','Add an expense','A quick note, and you’re all caught up.')}<form id="expense-form"><label>Where did it go?<input name="merchant" maxlength="80" placeholder="e.g. Your favorite coffee spot" required autofocus></label><div class="form-columns"><label>Amount<div class="money-input"><span>$</span><input name="amount" type="number" inputmode="decimal" min="0.01" max="1000000" step="0.01" placeholder="0.00" required></div></label><label>Date<input name="date" type="date" min="2000-01-01" max="2100-12-31" value="${selectedMonth}-24" required></label></div><label>Category<select name="categoryId">${state.categories.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label>A little note <span class="optional">optional</span><input name="note" maxlength="200" placeholder="Anything you’d like to remember"></label><p class="form-error" id="form-error" role="alert" hidden></p><div class="modal-footer"><span>Saved in this browser only</span><button class="button primary" type="submit">${icon('plus')}Add expense</button></div></form>`);
}
function budgetModal(id) {
  const c=state.categories.find(x=>x.id===id);if(!c)return;
  const spent=summarize(state,selectedMonth).categoryTotals[id]||0;
  showModal(`${modalHeader('MAKE ROOM FOR REAL LIFE',esc(c.name),'Your plan can change when life does.')}<form id="budget-form" data-id="${id}"><div class="detail-summary"><span>Spent in ${monthLabel(selectedMonth)}</span><strong>${money(spent,true)}</strong></div><label>Monthly category limit<div class="money-input large"><span>$</span><input name="limit" type="number" min="0" max="1000000" step="0.01" inputmode="decimal" value="${(c.limitCents/100).toFixed(2)}" required autofocus></div></label><p class="form-hint">This demo uses the same category limits each month. Changing a limit doesn’t change your recorded expenses.</p><p class="form-error" id="form-error" role="alert" hidden></p><div class="modal-footer"><button class="button text-button" data-action="close-modal" type="button">Cancel</button><button class="button primary" type="submit">Save changes</button></div></form>`);
}
function contributionModal(id) {
  const goal=state.goals.find(g=>g.id===id);if(!goal)return;
  showModal(`${modalHeader('ONE LITTLE STEP CLOSER',esc(goal.name),'Set aside a little for something that matters.')}<form id="contribution-form" data-id="${id}"><div class="detail-summary"><span>Your progress</span><strong>${money(goal.savedCents)} of ${money(goal.targetCents)}</strong></div><label>Amount to set aside<div class="money-input large"><span>$</span><input type="number" name="amount" min="0.01" step="0.01" inputmode="decimal" max="${Math.max(0,Math.min(goal.targetCents-goal.savedCents,summarize(state,selectedMonth).remainingCents))/100}" placeholder="0.00" required autofocus></div></label><div class="quick-amounts">${[10,25,50,100].map(n=>`<button type="button" data-action="quick-amount" data-value="${n}">$${n}</button>`).join('')}</div><p class="form-hint">${money(summarize(state,selectedMonth).remainingCents)} left in your ${monthLabel(selectedMonth).split(' ')[0]} plan. This records a demo contribution; no money is moved.</p><p class="form-error" id="form-error" role="alert" hidden></p><div class="modal-footer"><button class="button text-button" data-action="close-modal" type="button">Maybe later</button><button class="button primary" type="submit">Save contribution</button></div></form>`);
}
function newGoalModal() {
  showModal(`${modalHeader('MAKE A LITTLE SPACE','Something to look forward to.','It can be big, small, or just for you.')}<form id="goal-form"><label>What are you saving for?<input name="name" maxlength="60" placeholder="e.g. A weekend away" required autofocus></label><label>Your goal amount<div class="money-input"><span>$</span><input name="target" type="number" min="0.01" max="1000000" step="0.01" inputmode="decimal" required placeholder="1,000.00"></div></label><p class="form-hint">You’ll start at $0. Add contributions whenever you’re ready.</p><p class="form-error" id="form-error" role="alert" hidden></p><div class="modal-footer"><button class="button text-button" data-action="close-modal" type="button">Cancel</button><button class="button primary" type="submit">Create goal</button></div></form>`);
}
function checkInModal() {
  const s=summarize(state,'2026-10');
  let content='';
  if(checkInStep===0) content=`<div class="checkin-centered"><div class="checkin-large-icon">${icon('leaf')}</div><h3>Here’s where you are.</h3><p>A quick look at your sample month.<br>No judgment. Just a little perspective.</p></div><div class="checkin-recap"><div><span>Left in your October plan</span><strong>${money(s.remainingCents,true)}</strong></div><div><span>Set aside for your goals this month</span><strong>${money(s.savedCents)}</strong></div><div><span>Categories within their limit</span><strong>${state.categories.filter(c=>(s.categoryTotals[c.id]||0)<=c.limitCents).length} of ${state.categories.length}</strong></div></div><div class="modal-footer"><span>Sample week · October 19–24</span><button class="button primary" data-action="checkin-next">A little reflection ${icon('arrow')}</button></div>`;
  if(checkInStep===1) content=`<div class="checkin-centered"><h3>How’s it feeling?</h3><p>There’s no right answer.<br>Your budget is here to support you.</p></div><div class="feeling-options" role="radiogroup" aria-label="How you feel about your budget">${[['steady','Feeling steady'],['figuring','Still figuring it out'],['adjust','I could use a little room']].map(([id,label])=>`<label class="feeling-option"><input type="radio" name="feeling" value="${id}" ${feeling===id?'checked':''}><strong>${label}</strong></label>`).join('')}</div><p class="form-hint">This reflection stays in your browser. You can adjust your plan whenever you need to.</p><div class="modal-footer"><button class="button text-button" data-action="checkin-back">Back</button><button class="button primary" data-action="checkin-finish">Finish check-in ${icon('check')}</button></div>`;
  if(checkInStep===2) content=`<div class="checkin-centered"><div class="checkin-done-art" aria-hidden="true">✳</div><h3>You’re all caught up.</h3><p>${feeling==='adjust'?'Making a little more room is okay. Your plan can change with you.':'Showing up for yourself is a step forward.'}<br>Come back when it’s useful.</p></div><div class="checkin-recap"><div><span>October 19–24</span><strong>Check-in complete ${icon('check')}</strong></div></div><div class="modal-footer"><button class="button secondary" data-action="go-budget">Adjust my plan</button><button class="button primary" data-action="close-modal">Back to my day</button></div>`;
  showModal(`${modalHeader('A MOMENT FOR YOU','Your weekly check-in')}<div class="checkin-progress" aria-label="Step ${checkInStep+1} of 3">${[0,1,2].map(n=>`<span class="${n<=checkInStep?'active':''}"></span>`).join('')}</div>${content}`);
}
function researchModal() {
  const studies=[
    ['Visual simplicity','Tuch et al. (2012)','Simpler, familiar layouts received more favorable first impressions. Here: consistent cards, clear hierarchy, and details revealed when you need them.','https://doi.org/10.1016/j.ijhcs.2012.06.003'],
    ['Checking habits','Oulasvirta et al. (2012)','Accessible informational rewards can reinforce brief checking. Here: useful summaries and a finite check-in, with a clear place to stop. Habitual checking is distinct from addiction.','https://doi.org/10.1007/s00779-011-0412-2'],
    ['Useful clarity','van Lieshout et al. (2021)','In lottery tasks, uncertainty increased curiosity. Here: show what’s left and explain the calculation, instead of creating uncertainty to encourage more visits.','https://pmc.ncbi.nlm.nih.gov/articles/PMC8462690/'],
    ['Predictable progress','Shen, Fishbach & Hsee (2015)','Uncertain rewards sometimes increased effort during pursuit. Here: visible savings progress, without mystery rewards. This is a design choice, not a tested retention result.','https://academic.oup.com/jcr/article-abstract/41/5/1301/2962097'],
    ['Quiet feedback','Financial Conduct Authority (2024)','An experiment with over 9,000 consumers found that digital engagement features could affect trading and risk-taking. Here: brief feedback, without flashing balances, leaderboards, or prize draws.','https://www.fca.org.uk/publications/fca-research/research-note-digital-engagement-practices-trading-apps-experiment'],
    ['Deliberate actions','Grant, Hobson & Sinha (2024 issue)','Color and swiping jointly influenced investment decisions. Here: amounts in words and numbers, with explicit buttons to save each change. No action depends on color or a swipe alone.','https://doi.org/10.1287/mnsc.2023.00379']
  ];
  showModal(`${modalHeader('THOUGHTFUL BY DESIGN','A calmer way to check in.')}<p class="research-intro">barminimium borrows Polymarket’s scannable cards and quick interaction feedback, adapting them for everyday budgeting. Each choice below is inspired by research; these studies did not test this app.</p><ol class="research-list">${studies.map(([title,author,copy,url])=>`<li><h3>${title} <span>· ${author}</span></h3><p>${copy}</p><a href="${url}" target="_blank" rel="noopener noreferrer">Read the research ↗</a></li>`).join('')}</ol><p class="research-limit">These studies do not establish that Polymarket’s interface causes addiction, that budgeting percentages create habits, or that this demo reduces financial anxiety. They do not establish effects specific to Gen Z or Gen Alpha. Motion timings and check-in flows are design inferences.</p><div class="modal-footer"><a class="text-link" href="https://polymarket.com" target="_blank" rel="noopener noreferrer">Interface reference: Polymarket ↗</a><button class="button primary" data-action="close-modal">Back to my space</button></div>`,'research-dialog');
}
function helpModal() {
  showModal(`${modalHeader('WELCOME TO MEEPLE','Your money, your pace.','A small working demo of a friendlier budgeting app.')}<div class="about-copy"><p>Meet Jamie’s sample October 2026 budget. Explore it, change it, and make it feel like your own.</p><ul class="about-features"><li>${icon('check')}Log expenses and see your plan update.</li><li>${icon('check')}Adjust a category’s monthly limit.</li><li>${icon('check')}Create goals and record contributions.</li><li>${icon('check')}Take a short, pressure-free check-in.</li></ul><div class="about-footer">Sample data is dated October 24, 2026. The demo assumes $5,200 of income each month. Changes stay in this browser; no bank is connected and no money moves. You can restore the sample in Preferences.</div></div><div class="modal-footer"><button class="button text-button" data-action="research">Behind the design</button><button class="button primary" data-action="close-modal">Make yourself at home ${icon('arrow')}</button></div>`);
}
function settingsModal() {
  showModal(`${modalHeader('MAKE YOURSELF COMFORTABLE','A space that suits you.')}<label class="settings-row"><div><strong>Keep motion minimal</strong><p>Use simpler transitions and still progress bars.<br>Your system’s reduced-motion preference is always respected.</p></div><input class="switch" id="motion-setting" type="checkbox" role="switch" aria-label="Keep motion minimal" ${state.settings.reduceMotion?'checked':''}></label><div class="reset-panel"><p>A fresh start?<br>Restore Jamie’s original sample data.</p><button class="button secondary" data-action="reset">Reset demo</button></div><div class="modal-footer"><span>Preferences stay in this browser</span><button class="button primary" data-action="close-modal">All set</button></div>`);
}
function transactionModal(id) {
  const t=state.transactions.find(t=>t.id===id);if(!t)return;
  const c=state.categories.find(c=>c.id===t.categoryId);
  showModal(`${modalHeader('THE EVERYDAY DETAILS',esc(t.merchant))}<div class="balance-number" style="font-size:38px;margin-bottom:25px">−${money(t.amountCents,true)}</div><dl class="detail-list"><div><dt>Category</dt><dd>${esc(c?.name||'Expense')}</dd></div><div><dt>Date</dt><dd>${new Date(t.date+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}</dd></div>${t.note?`<div><dt>Note</dt><dd>${esc(t.note)}</dd></div>`:''}<div><dt>Source</dt><dd>Local demo entry</dd></div></dl><div class="modal-footer"><button class="button secondary" data-action="edit-expense" data-id="${esc(t.id)}">${icon('edit')}Edit expense</button><button class="button primary" data-action="close-modal">All done</button></div>`);
}
function editExpense(id) {
  const t=state.transactions.find(t=>t.id===id);if(!t)return;
  expenseModal();
  $('#modal-title').textContent='Edit expense';
  const form=$('#expense-form');form.dataset.editId=id;
  form.elements.merchant.value=t.merchant;form.elements.amount.value=(t.amountCents/100).toFixed(2);form.elements.date.value=t.date;form.elements.categoryId.value=t.categoryId;form.elements.note.value=t.note;
  $('button[type=submit]',form).innerHTML='Save changes';
  form.dispatchEvent(new Event('input'));
}
// Keep previews local to the dialog until the user explicitly saves.
function mountPreview(form) {
  const preview=document.createElement('div');
  preview.className='change-preview';
  preview.innerHTML='<div><span></span><strong aria-live="polite"></strong></div><div class="preview-track" aria-hidden="true"><i></i><b></b></div>';
  $('.form-error',form).before(preview);
  const label=$('span',preview), result=$('strong',preview);
  const base=$('i',preview), projected=$('b',preview);
  const cents=field=>{
    if (!field.validity.valid && field.validity.badInput) return null;
    if(!field.value) return 0;
    try {return parseMoney(field.value);}catch{return null;}
  };
  function update() {
    const f=form.elements;
    const amount=cents(f.limit||f.amount);
    const month=f.date?f.date.value.slice(0,7):selectedMonth;
    const monthValid=/^\d{4}-\d{2}$/.test(month);
    preview.hidden=amount===null||!monthValid;
    if (preview.hidden)return;
    let from,to;
    if(form.id==='contribution-form'){
      const goal=state.goals.find(g=>g.id===form.dataset.id);
      from=spendingPercentage(goal.savedCents,goal.targetCents);
      to=spendingPercentage(goal.savedCents+amount,goal.targetCents);
      label.textContent='Goal after contribution';
    }else {
      const category=state.categories.find(c=>c.id===(f.categoryId?.value||form.dataset.id));
      const s=summarize(state,month);
      const spent=s.categoryTotals[category.id]||0;
      from=spendingPercentage(spent,category.limitCents);
      if(f.limit){
        to=spendingPercentage(spent,f.limit.value?amount:category.limitCents);
        label.textContent='Spent with this limit';
      }else{
        const old=s.transactions.find(item=>item.id===form.dataset.editId && item.categoryId===category.id);
        to=spendingPercentage(spent-(old?.amountCents||0)+amount,category.limitCents);
        label.textContent=category.name+' after expense';
      }
    }
    const before=from===null||from===to?'':percentageLabel(from)+'% → ';
    result.textContent=to===null?'No budget set':before+percentageLabel(to)+'%';
    preview.classList.toggle('over',to>100);
    base.style.transform='scaleX('+Math.min(1,(from||0)/100)+')';
    projected.style.transform='scaleX('+Math.min(1,(to||0)/100)+')';
  }
  form.addEventListener('input',update);
  update();
}

function parseMoney(value) {
  const text=String(value).trim();
  if(!/^\d+(\.\d{1,2})?$/.test(text))throw new Error('Enter an amount with up to two decimal places.');
  const [whole,fraction='']=text.split('.');
  const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  if(!Number.isSafeInteger(cents))throw new Error('Enter a smaller amount.');
  return cents;
}

document.addEventListener('click',event=>{
  if(event.target.closest('.skip-link')){event.preventDefault();$('#main').focus();return;}
  const target=event.target.closest('[data-action]');if(!target)return;
  const {action,id,value}=target.dataset;
  if(action==='add-expense')expenseModal();
  if(action==='edit-budget')budgetModal(id);
  if(action==='add-contribution')contributionModal(id);
  if(action==='new-goal')newGoalModal();
  if(action==='transaction-detail')transactionModal(id);
  if(action==='edit-expense')editExpense(id);
  if(action==='close-modal')closeModal();
  if(action==='category-filter'){categoryFilter=value;render();$(`[data-action="category-filter"][data-value="${value}"]`)?.focus({preventScroll:true});}
  if(action==='quick-amount'){const input=$('input[name=amount]',modal);input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}
  if(action==='check-in'){checkInStep=state.checkIns.length?2:0;feeling=state.checkIns[0]?.feeling||'steady';checkInModal();}
  if(action==='checkin-next'){checkInStep=1;checkInModal();}
  if(action==='checkin-back'){checkInStep=0;checkInModal();}
  if(action==='checkin-finish'){feeling=$('input[name=feeling]:checked',modal)?.value||'steady';save(setCheckIn(state,feeling));checkInStep=2;checkInModal();}
  if(action==='go-budget'){closeModal();location.hash='budget';}
  if(action==='help')helpModal();
  if(action==='research')researchModal();
  if(action==='settings')settingsModal();
  if(action==='performance-info'){
    showModal(`${modalHeader('BUDGET PERFORMANCE','How am I doing?')}<div class="about-copy">
      <p>The chart shows your planned spending minus your recorded expenses, starting fresh for each range. A positive number means you spent less than planned. The percentage uses the planned amount for that range.</p>
      <p>We count your Home &amp; bills limit on the first of each month and spread your other limits evenly over its days. Savings contributions are tracked separately.</p>
      <p>Ranges end in the month you select. The demo starts on October 24, 2026, with fictional history back to July 2025. We skip months with no expense records.</p>
      <p>Move over the line to see a breakdown, click to hold it, or use the arrow keys. The day view follows purchases in entry order.</p>
      </div><button class="button primary full-width" data-action="close-modal">Got it</button>`);
  }
  if(action==='balance-info'){
    const s=summarize(state,selectedMonth);
    showModal(`${modalHeader('A LITTLE TRANSPARENCY','What’s left in your plan?')}<div class="about-copy"><p>Your monthly income, minus recorded expenses and money set aside for your goals.</p></div><div class="checkin-recap"><div><span>Monthly income</span><strong>${money(s.incomeCents)}</strong></div><div><span>Recorded expenses</span><strong>− ${money(s.spentCents,true)}</strong></div><div><span>Set aside this month</span><strong>− ${money(s.savedCents)}</strong></div><div><span>Left in your plan</span><strong>${money(s.remainingCents,true)}</strong></div></div><p class="form-hint">This is a planning amount based on demo entries, not a bank balance. Upcoming reminders are not subtracted until recorded as expenses. Income is a fixed $5,200 per sample month.</p><button class="button primary full-width" data-action="close-modal">That makes sense</button>`);
  }
  if(action==='reset')showModal(`${modalHeader('A FRESH START','Restore the sample budget?','Your demo entries, goals, and check-in will return to their starting point.')}<div class="modal-footer"><button class="button secondary" data-action="settings">Keep my changes</button><button class="button primary" data-action="confirm-reset">Restore sample</button></div>`);
  if(action==='confirm-reset'){selectedMonth='2026-10';categoryFilter='all';activityFilter='all';searchTerm='';save(createInitialState(),'Sample budget restored.');closeModal();}
  if(action==='undo'&&undoState){const previous=undoState;undoState=null;state=previous;persistState(storage,state);applyPreferences();dismissToast();render();toast('Your last change was undone.');}
  if(action==='dismiss-toast')dismissToast();
  if(action==='toggle-nav')$('#sidebar').classList.toggle('open');
  if(action==='close-nav')$('#sidebar').classList.remove('open');
});
document.addEventListener('submit',event=>{
  const form=event.target;if(!['expense-form','budget-form','contribution-form','goal-form'].includes(form.id))return;
  event.preventDefault();const values=Object.fromEntries(new FormData(form));
  try{
    let next;let message;
    if(form.id==='expense-form'){
      const base=form.dataset.editId?{...state,transactions:state.transactions.filter(t=>t.id!==form.dataset.editId)}:state;
      next=addTransaction(base,{...values,amountCents:parseMoney(values.amount)});
      selectedMonth=values.date.slice(0,7);
      message=form.dataset.editId?'Expense updated. Your plan is up to date.':'Expense added. A little more clarity.';
    }
    if(form.id==='budget-form'){next=updateBudget(state,form.dataset.id,parseMoney(values.limit));message='A little more room. Your budget is updated.';}
    if(form.id==='contribution-form'){next=addGoalContribution(state,form.dataset.id,parseMoney(values.amount),`${selectedMonth}-24`);message='A little closer. Contribution saved.';}
    if(form.id==='goal-form'){next=createGoal(state,{name:values.name,targetCents:parseMoney(values.target),icon:'flag',color:'blue'});message='A new little dream to look forward to.';}
    save(next,message);closeModal();
  }catch(error){formError(error);}
});
document.addEventListener('change',event=>{
  if(event.target.id==='month-select'){selectedMonth=event.target.value;state={...state,month:selectedMonth};persistState(storage,state);render();}
  if(event.target.id==='activity-filter'){activityFilter=event.target.value;updateActivityResults();}
  if(event.target.id==='motion-setting'){save({...state,settings:{...state.settings,reduceMotion:event.target.checked}},event.target.checked?'Motion is now minimal.':'Smooth transitions are back.');}
});
document.addEventListener('input',event=>{
  if(event.target.id==='activity-search'){searchTerm=event.target.value;updateActivityResults();}
});
function updateActivityResults(){
  const s=summarize(state,selectedMonth);
  const matches=s.transactions.filter(t=>(activityFilter==='all'||t.categoryId===activityFilter)&&(!searchTerm||`${t.merchant} ${t.note||''} ${state.categories.find(c=>c.id===t.categoryId)?.name||''}`.toLowerCase().includes(searchTerm.toLowerCase())));
  $('#activity-results').innerHTML=transactionRows(matches,true);
}
modal.addEventListener('click',event=>{if(event.target===modal){const rect=modal.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeModal();}});

function markNav(id){
  document.querySelectorAll('.page-nav a').forEach(a=>{
    const on=a.dataset.nav===id;
    a.classList.toggle('active',on);
    if(on) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
}
function routePage(initial=false) {
  const route=location.hash.slice(1);
  if(route==='main'&&!initial&&!clearFilm){ $('#main').focus();return; }
  const film=$('#film');
  const intro=!['overview','budget','activity','goals'].includes(route);
  const reduced=state.settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (modal.open) modal.close();
  $('#sidebar').classList.remove('open');
  dismissToast();
  if(!clearFilm) window.scrollTo({top:0,behavior:'instant'});
  if (intro) {
    clearHistory?.();clearHistory=null;
    clearPerformance?.();clearPerformance=null;
    cancelAnimationFrame(budgetAnimationFrame);
    $('#main').replaceChildren();
    document.body.classList.add('in-film');
    document.title='barminimium — Your money, in focus.';
    markNav('intro');
    film.hidden=false;
    film.inert=false;
    film.getAnimations().forEach(a=>a.cancel());
    clearFilm?.();
    clearFilm=mountFilm(film,state.settings.reduceMotion);
    film.focus({preventScroll:true});
    return;
  }
  const fromFilm=!!clearFilm;
  clearFilm?.();clearFilm=null;
  document.body.classList.remove('in-film');
  currentPage=route;
  render(fromFilm?330:110);
  const hideFilm=()=>{film.hidden=true;film.replaceChildren();window.scrollTo({top:0,behavior:'instant'});};
  if(fromFilm&&!reduced){
    film.inert=true;
    const reveal=film.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease'});
    reveal.onfinish=()=>{if(!clearFilm)hideFilm();};
  }else hideFilm();
  if(!reduced) {
    const parts=[...document.querySelectorAll('#main > *')];
    for (const [i,el] of parts.entries()) {
      el.animate([{opacity:0,transform:'translateY(24px) scale(.984)'},{opacity:1,transform:'none'}],{duration:560,delay:(fromFilm?200:0)+Math.min(4,i)*58,easing:'cubic-bezier(.19,1,.22,1)',fill:'backwards'});
    }
  }
  if(!initial)$('#main').focus({preventScroll:true});
}
window.addEventListener('hashchange',()=>routePage());
applyPreferences();routePage(true);
