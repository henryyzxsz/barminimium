import { sampleHistory } from './sample-history.js';

export const STORAGE_KEY = 'meeple-demo-v1';
export const SAMPLE_DATE = '2026-10-24';
const SAMPLE_WEEK = '2026-10-19';
const MAX_CENTS = 1_000_000_000;

const isMoney = (value, positive = false) => Number.isSafeInteger(value) && value >= (positive ? 1 : 0) && value <= MAX_CENTS;
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const id = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
const requireMoney = (value, positive = false) => {
  if (!isMoney(value, positive)) throw new Error(positive ? 'Enter an amount greater than $0, with no more than two decimal places.' : 'Enter a valid amount of $0 or more.');
};
const cleanName = (value, label = 'name') => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 100) throw new Error(`Enter a ${label} between 1 and 100 characters.`);
  return value.trim();
};

export function createInitialState() {
  const rows = [
    ['rent', 'October rent', 'home', 165000, '01'],
    ['utilities', 'Internet & utilities', 'home', 10000, '12'],
    ['g1', 'Trader Joe’s', 'groceries', 8340, '03'],
    ['g2', 'Whole Foods Market', 'groceries', 6265, '07'],
    ['g3', 'Trader Joe’s', 'groceries', 9125, '12'],
    ['g4', 'Farmers market', 'groceries', 7580, '18'],
    ['g5', 'Trader Joe’s', 'groceries', 2970, '24'],
    ['d1', 'Blue Bottle Coffee', 'dining', 650, '24'],
    ['d2', 'Sweetgreen', 'dining', 2400, '04'],
    ['d3', 'Little Pine', 'dining', 4200, '08'],
    ['d4', 'Blue Bottle Coffee', 'dining', 875, '10'],
    ['d5', 'Sunday brunch', 'dining', 3200, '11'],
    ['d6', 'Café Gratitude', 'dining', 1845, '16'],
    ['d7', 'Sweetgreen', 'dining', 1500, '20'],
    ['d8', 'Dinner with friends', 'dining', 4000, '22'],
    ['t1', 'Metro card', 'transport', 2400, '02'],
    ['t2', 'Shell', 'transport', 3500, '09'],
    ['t3', 'Uber', 'transport', 1900, '18'],
    ['t4', 'Metro card', 'transport', 5000, '23'],
    ['l1', 'Everlane', 'lifestyle', 12800, '05'],
    ['l2', 'Bookshop', 'lifestyle', 4900, '13'],
    ['l3', 'Pottery workshop', 'lifestyle', 6800, '17'],
    ['l4', 'Concert tickets', 'lifestyle', 9000, '21'],
    ['s1', 'Spotify', 'subscriptions', 1299, '23'],
    ['s2', 'Netflix', 'subscriptions', 1699, '06'],
    ['s3', 'iCloud & apps', 'subscriptions', 1200, '08'],
    ['s4', 'Adobe', 'subscriptions', 2499, '14'],
    ['s5', 'Fitness membership', 'subscriptions', 3303, '19'],
  ];
  return {
    version: 1,
    sampleHistoryVersion: 1,
    month: '2026-10',
    incomeCents: 520000,
    categories: [
      { id: 'home', name: 'Home & bills', limitCents: 180000, icon: 'home', color: 'sage' },
      { id: 'groceries', name: 'Groceries', limitCents: 65000, icon: 'basket', color: 'lime' },
      { id: 'dining', name: 'Food & coffee', limitCents: 40000, icon: 'coffee', color: 'peach' },
      { id: 'transport', name: 'Getting around', limitCents: 30000, icon: 'car', color: 'blue' },
      { id: 'lifestyle', name: 'Life & little joys', limitCents: 50000, icon: 'bag', color: 'lavender' },
      { id: 'subscriptions', name: 'Subscriptions', limitCents: 15000, icon: 'play', color: 'rose' },
    ],
    transactions: [...sampleHistory(), ...rows.map(([rowId, merchant, categoryId, amountCents, day]) => ({ id: rowId, merchant, categoryId, amountCents, date: `2026-10-${day}`, note: '' }))],
    goals: [
      { id: 'cushion', name: 'A little peace of mind', targetCents: 500000, savedCents: 240000, icon: 'umbrella', color: 'sage' },
      { id: 'japan', name: 'Japan, here we come', targetCents: 300000, savedCents: 120000, icon: 'plane', color: 'peach' },
    ],
    savingsContributions: [
      { goalId: 'cushion', amountCents: 40000, date: '2026-10-02' },
      { goalId: 'japan', amountCents: 20000, date: '2026-10-16' },
    ],
    checkIns: [],
    settings: { reduceMotion: false },
  };
}

function validState(value) {
  if (!value || value.version !== 1 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value.month) || !isMoney(value.incomeCents)) return false;
  if (!Array.isArray(value.categories) || !value.categories.length || !Array.isArray(value.transactions) || !Array.isArray(value.goals) || !Array.isArray(value.savingsContributions) || !Array.isArray(value.checkIns)) return false;
  if (!value.settings || typeof value.settings.reduceMotion !== 'boolean') return false;
  const nonempty = text => typeof text === 'string' && text.trim().length > 0 && text.length <= 100;
  if (!value.categories.every(c => c && nonempty(c.id) && nonempty(c.name) && isMoney(c.limitCents) && nonempty(c.icon) && nonempty(c.color))) return false;
  const categories = new Set(value.categories.map(c => c.id));
  if (categories.size !== value.categories.length) return false;
  if (!value.transactions.every(t => t && nonempty(t.id) && nonempty(t.merchant) && categories.has(t.categoryId) && isMoney(t.amountCents, true) && validDate(t.date) && typeof t.note === 'string')) return false;
  if (!value.goals.every(g => g && nonempty(g.id) && nonempty(g.name) && isMoney(g.targetCents, true) && isMoney(g.savedCents) && g.savedCents <= g.targetCents && nonempty(g.icon) && nonempty(g.color))) return false;
  const goals = new Set(value.goals.map(g => g.id));
  if (goals.size !== value.goals.length) return false;
  if (!value.savingsContributions.every(c => c && goals.has(c.goalId) && isMoney(c.amountCents, true) && validDate(c.date))) return false;
  return value.checkIns.every(c => c && validDate(c.week) && validDate(c.date) && typeof c.feeling === 'string');
}

export function loadState(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const value = JSON.parse(store?.getItem(STORAGE_KEY) ?? 'null');
    if (!validState(value)) return createInitialState();
    // Older demos only shipped October. Never mix generated entries into an
    // existing month or add them again if the user has since moved an expense.
    if (!value.sampleHistoryVersion) {
      const occupied = new Set([...value.transactions, ...value.savingsContributions].map(e=>e.date.slice(0,7)));
      const history = sampleHistory().filter(t=>!occupied.has(t.date.slice(0,7)));
      const upgraded = {...value, sampleHistoryVersion:1, transactions:[...history,...value.transactions]};
      if (validState(upgraded)) return upgraded;
    }
    return value;
  } catch {
    return createInitialState();
  }
}

/** Returns false when browser storage is unavailable; the caller can keep using in-memory state. */
export function persistState(storage, state) {
  try {
    if (!validState(state)) return false;
    const store = storage ?? globalThis.localStorage;
    if (!store) return false;
    store.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function summarize(state, month = '2026-10') {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Choose a valid month.');
  const transactions = [...state.transactions].reverse().filter(t => t.date.startsWith(`${month}-`)).sort((a, b) => b.date.localeCompare(a.date));
  const contributions = state.savingsContributions.filter(c => c.date.startsWith(`${month}-`));
  const categoryTotals = Object.fromEntries(state.categories.map(c => [c.id, 0]));
  for (const transaction of transactions) categoryTotals[transaction.categoryId] += transaction.amountCents;
  const spentCents = transactions.reduce((sum, t) => sum + t.amountCents, 0);
  const savedCents = contributions.reduce((sum, c) => sum + c.amountCents, 0);
  const allocatedCents = state.categories.reduce((sum, c) => sum + c.limitCents, 0);
  return {
    incomeCents: state.incomeCents,
    spentCents,
    savedCents,
    remainingCents: state.incomeCents - spentCents - savedCents,
    allocatedCents,
    unallocatedCents: state.incomeCents - allocatedCents - savedCents,
    categoryTotals,
    transactions,
    contributions,
  };
}

export function addTransaction(state, input) {
  requireMoney(input.amountCents, true);
  const merchant = cleanName(input.merchant, 'merchant');
  if (!state.categories.some(c => c.id === input.categoryId)) throw new Error('Choose a budget category.');
  const date = input.date ?? SAMPLE_DATE;
  if (!validDate(date)) throw new Error('Choose a valid date.');
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : '';
  return { ...state, transactions: [...state.transactions, { id: id('expense'), merchant, categoryId: input.categoryId, amountCents: input.amountCents, date, note }] };
}

export function updateBudget(state, categoryId, limitCents) {
  requireMoney(limitCents);
  if (!state.categories.some(c => c.id === categoryId)) throw new Error('Choose a budget category.');
  return { ...state, categories: state.categories.map(c => c.id === categoryId ? { ...c, limitCents } : c) };
}

export function addGoalContribution(state, goalId, amountCents, date = SAMPLE_DATE) {
  requireMoney(amountCents, true);
  if (!validDate(date)) throw new Error('Choose a valid date.');
  const goal = state.goals.find(g => g.id === goalId);
  if (!goal) throw new Error('Choose a savings goal.');
  if (amountCents > goal.targetCents - goal.savedCents) throw new Error('This amount is more than the goal still needs.');
  if (amountCents > summarize(state, date.slice(0, 7)).remainingCents) throw new Error('This amount is more than you have left this month.');
  return {
    ...state,
    goals: state.goals.map(g => g.id === goalId ? { ...g, savedCents: g.savedCents + amountCents } : g),
    savingsContributions: [...state.savingsContributions, { goalId, amountCents, date }],
  };
}

export function createGoal(state, input) {
  const name = cleanName(input.name, 'goal name');
  requireMoney(input.targetCents, true);
  return { ...state, goals: [...state.goals, { id: id('goal'), name, targetCents: input.targetCents, savedCents: 0, icon: input.icon || 'umbrella', color: input.color || 'sage' }] };
}

export function setCheckIn(state, feeling = 'okay') {
  const value = typeof feeling === 'string' ? feeling.trim().slice(0, 100) : 'okay';
  const checkIn = { week: SAMPLE_WEEK, date: SAMPLE_DATE, feeling: value || 'okay' };
  return { ...state, checkIns: [...state.checkIns.filter(c => c.week !== SAMPLE_WEEK), checkIn] };
}
