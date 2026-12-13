import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, summarize, addTransaction, updateBudget, addGoalContribution, createGoal, setCheckIn, loadState, persistState, STORAGE_KEY } from './data.js';

test('sample totals reconcile exactly, in cents', () => {
  const summary = summarize(createInitialState());
  assert.equal(summary.spentCents, 284250);
  assert.equal(summary.savedCents, 60000);
  assert.equal(summary.remainingCents, 175750);
  assert.equal(summary.allocatedCents, 380000);
  assert.equal(summary.unallocatedCents, 80000);
  assert.deepEqual(summary.categoryTotals, { home: 175000, groceries: 34280, dining: 18670, transport: 12800, lifestyle: 33500, subscriptions: 10000 });
  assert.equal(summary.incomeCents, summary.spentCents + summary.savedCents + summary.remainingCents);
});

test('an expense changes the category and remaining amount, without mutating the source', () => {
  const before = createInitialState();
  const after = addTransaction(before, { merchant: '  Test café  ', categoryId: 'dining', amountCents: 525, date: '2026-10-24' });
  const summary = summarize(after);
  assert.equal(summary.remainingCents, 175225);
  assert.equal(summary.categoryTotals.dining, 19195);
  assert.equal(after.transactions.at(-1).merchant, 'Test café');
  assert.equal(before.transactions.length + 1, after.transactions.length);
  assert.equal(summarize(before).spentCents, 284250);
});

test('goal funding reduces available money, never double-counts as spending', () => {
  const before = createInitialState();
  const after = addGoalContribution(before, 'cushion', 10000);
  const summary = summarize(after);
  assert.equal(summary.spentCents, 284250);
  assert.equal(summary.savedCents, 70000);
  assert.equal(summary.remainingCents, 165750);
  assert.equal(after.goals[0].savedCents, 250000);
  assert.equal(before.goals[0].savedCents, 240000);
});

test('expenses and savings are isolated by month', () => {
  const state = addTransaction(createInitialState(), { merchant: 'November coffee', categoryId: 'dining', amountCents: 500, date: '2026-11-01' });
  assert.equal(summarize(state).spentCents, 284250);
  const november = summarize(state, '2026-11');
  assert.equal(november.spentCents, 500);
  assert.equal(november.savedCents, 0);
  assert.equal(november.remainingCents, 519500);
});

test('money, category, name, date, and goal constraints reject invalid input', () => {
  const state = createInitialState();
  const expense = { merchant: 'Coffee', categoryId: 'dining', amountCents: 500, date: '2026-10-24' };
  for (const amountCents of [-1, 0, 1.5, NaN, Infinity, 1_000_000_001, '500']) assert.throws(() => addTransaction(state, { ...expense, amountCents }));
  for (const date of ['2026-02-30', 'bad', '2026-13-01']) assert.throws(() => addTransaction(state, { ...expense, date }));
  assert.throws(() => addTransaction(state, { ...expense, merchant: ' ' }));
  assert.throws(() => addTransaction(state, { ...expense, categoryId: 'unknown' }));
  assert.throws(() => addGoalContribution(state, 'cushion', 175751));
  assert.throws(() => addGoalContribution(state, 'missing', 500));
  const almostThere = { ...state, goals: state.goals.map(g => ({ ...g, savedCents: g.targetCents - 100 })) };
  assert.throws(() => addGoalContribution(almostThere, 'cushion', 101));
  assert.throws(() => createGoal(state, { name: 'Holiday', targetCents: 0 }));
  assert.throws(() => updateBudget(state, 'home', -1));
});

test('editing a budget changes allocation without changing actual spending', () => {
  const state = createInitialState();
  const updated = updateBudget(state, 'dining', 45000);
  assert.equal(summarize(updated).allocatedCents, 385000);
  assert.equal(summarize(updated).remainingCents, 175750);
  assert.equal(state.categories.find(c => c.id === 'dining').limitCents, 40000);
});

test('new goals start empty and check-ins replace the same week', () => {
  const state = createGoal(createInitialState(), { name: '  A new bike  ', targetCents: 75000 });
  assert.equal(state.goals.at(-1).name, 'A new bike');
  assert.equal(state.goals.at(-1).savedCents, 0);
  assert.equal(summarize(state).savedCents, 60000);
  const checked = setCheckIn(setCheckIn(state, 'okay'), 'good');
  assert.equal(checked.checkIns.length, 1);
  assert.equal(checked.checkIns[0].feeling, 'good');
});

test('storage round-trips valid state and safely recovers from corrupt or inaccessible data', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const state = addGoalContribution(createInitialState(), 'japan', 1000);
  assert.equal(persistState(storage, state), true);
  assert.deepEqual(loadState(storage), state);
  values.set(STORAGE_KEY, '{broken');
  assert.deepEqual(loadState(storage), createInitialState());
  values.set(STORAGE_KEY, JSON.stringify({ ...state, categories: [{ id: 'bad' }] }));
  assert.deepEqual(loadState(storage), createInitialState());
  const blocked = { getItem() { throw new Error('Blocked'); }, setItem() { throw new Error('Full'); } };
  assert.deepEqual(loadState(blocked), createInitialState());
  assert.equal(persistState(blocked, state), false);
});

import {timeline} from './history.js';

test('replay applies each expense and savings deposit on its recorded day', () => {
  const state = createInitialState();
  const original = structuredClone(state);
  const s = summarize(state);
  const days = timeline(state, state.month, s);
  assert.equal(days.length, 25);
  assert.equal(days[0].spentCents, 0);
  assert.ok(Object.values(days[0].categoryTotals).every(value => value === 0));
  assert.equal(days[1].categoryTotals.home, 165000);
  assert.equal(days[2].savedCents, 40000);
  assert.equal(days[15].spentCents, 238403);
  assert.equal(days[16].savedCents, 60000);
  assert.deepEqual(days.at(-1), s);
  assert.deepEqual(state, original);
});

test('replay includes deposits with no spending and respects month boundaries', () => {
  const state = createInitialState();
  state.savingsContributions.push({goalId:'japan', amountCents:1200, date:'2026-11-28'});
  const days = timeline(state,'2026-11',summarize(state,'2026-11'));
  assert.equal(days.length,29);
  assert.equal(days[27].savedCents,0);
  assert.equal(days[28].savedCents,1200);
  assert.equal(days[28].spentCents,0);
  assert.equal(timeline(state,'2026-12',summarize(state,'2026-12')).length,1);
});

import {performanceSeries, periods} from './performance-data.js';

test('six performance periods reconcile with the sample expenses and use different windows', () => {
  const state=createInitialState();
  const windows=['2026-10-24','2026-10-18','2026-09-25','2026-07-25','2026-01-01','2025-07-01'];
  assert.deepEqual(Object.keys(periods),['1D','1W','1M','3M','YTD','ALL']);
  for(const [index,key] of Object.keys(periods).entries()){
    const range=performanceSeries(state,state.month,key);
    assert.equal(range.start,windows[index]);
    assert.equal(range.end,'2026-10-24');
    const recorded=state.transactions.filter(t=>t.date>=range.start&&t.date<=range.end);
    assert.equal(range.spent,recorded.reduce((sum,t)=>sum+t.amountCents,0));
    assert.equal(range.value,range.planned-range.spent);
    assert.equal(range.points.at(-1).value,range.value);
    assert.ok(range.points.every(p=>p.value===p.planned-p.spent));
  }
  const day=performanceSeries(state,state.month,'1D');
  assert.deepEqual(day.points.map(p=>p.spent),[0,2970,3620]);
  assert.equal(day.points[1].label,'Trader Joe’s');
  assert.equal(performanceSeries(state,state.month,'1M').value,57179);
});

test('month end and leap-day calculations preserve every cent of the monthly plan', () => {
  const state=createInitialState();
  const add=(date)=>addTransaction(state,{date,amountCents:550,merchant:'Coffee',categoryId:'dining'});
  for(const [month,length] of [['2024-02',29],['2024-03',31],['2024-04',30],['2025-02',28]]){
    const result=performanceSeries(add(month+'-08'),month,'1M');
    assert.equal(result.start,month+'-01');
    assert.equal(result.end,month+'-'+length);
    assert.equal(result.planned,380000);
    assert.equal(result.count,length);
    assert.equal(result.value,379450);
  }
  assert.equal(performanceSeries(state,'2026-11','1M').points.length,0);
  assert.equal(performanceSeries(state,'2026-11','ALL').end,'2026-10-24');
});

test('a new expense moves the line down and budget changes move the plan', () => {
  const state=createInitialState();
  const spent=addTransaction(state,{date:'2026-10-24',merchant:'Test',categoryId:'dining',amountCents:60000});
  const before=performanceSeries(state,state.month,'1M');
  const after=performanceSeries(spent,state.month,'1M');
  assert.equal(after.value,before.value-60000);
  assert.ok(after.percent<0);
  assert.deepEqual(after.points.slice(0,-1),before.points.slice(0,-1));
  assert.equal(performanceSeries(updateBudget(state,'home',185000),state.month,'1M').value,before.value+5000);
  const unplanned={...state,categories:state.categories.map(c=>({...c,limitCents:0}))};
  const range=performanceSeries(unplanned,state.month,'1M');
  assert.equal(range.percent,null);
  assert.equal(range.value,-range.spent);
});

test('legacy demo migration skips occupied months and is idempotent',()=>{
  const old=createInitialState();
  delete old.sampleHistoryVersion;
  old.transactions=old.transactions.filter(t=>t.date>='2026-10');
  const saved=addTransaction(old,{merchant:'Existing entry',amountCents:800,categoryId:'dining',date:'2026-05-01'});
  const upgraded=loadState({getItem:()=>JSON.stringify(saved)});
  assert.equal(summarize(upgraded,'2026-05').spentCents,800);
  assert.equal(summarize(upgraded).spentCents,284250);
  assert.ok(summarize(upgraded,'2026-04').spentCents>0);
  assert.deepEqual(loadState({getItem:()=>JSON.stringify(upgraded)}),upgraded);
});
