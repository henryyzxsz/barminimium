import {SAMPLE_DATE} from './data.js';

export const periods = {
  '1D':'One day', '1W':'One week', '1M':'One month',
  '3M':'Three months', YTD:'Year to date', ALL:'All history',
};

const DAY = 86400000;
const dayISO = ms => new Date(ms).toISOString().slice(0,10);
const monthOf = date => date.slice(0,7);
function endOfMonth(month) {
  const d = new Date(month+'-01T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth()+1,0);
  return dayISO(d);
}

// A trailing month ending on Mar 31 starts on Mar 1, never March 4.
function trailingStart(end, months) {
  const d=new Date(end);
  const target = Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-months,1);
  const days = Number(endOfMonth(monthOf(dayISO(target))).slice(-2));
  // For a completed calendar month include exactly that month.
  const priorEnd = end===endOfMonth(monthOf(end)) ? days : Math.min(days,d.getUTCDate());
  return dayISO(target+priorEnd*DAY);
}

export function performanceSeries(state, month, period) {
  if (!Object.hasOwn(periods,period)) throw new Error('Unknown period');
  const totals = new Map();
  const recorded = new Set();
  let last='', latest='', earliest=month+'-01';
  for (const item of state.transactions) {
    const m=monthOf(item.date);
    if (m>month) continue;
    if (m===month && item.date>last) last=item.date;
    if (item.date>latest) latest=item.date;
    if (item.date<earliest) earliest=m+'-01';
    recorded.add(m);
    totals.set(item.date,(totals.get(item.date)||0)+item.amountCents);
  }
  const demoMonth=monthOf(SAMPLE_DATE);
  const trackedThrough = latest>SAMPLE_DATE ? latest : SAMPLE_DATE;
  const end = month<demoMonth || !last ? endOfMonth(month) : trackedThrough;
  const start = {
    '1D':end, '1W':dayISO(Date.parse(end)-6*DAY), '1M':trailingStart(end,1),
    '3M':trailingStart(end,3), YTD:end.slice(0,4)+'-01-01', ALL:earliest,
  }[period];

  // Home & bills is reserved on the 1st. Other limits accrue evenly by day.
  // Subtracting rounded cumulative amounts avoids losing pennies to rounding.
  const home = state.categories.find(c=>c.id==='home')?.limitCents||0;
  const flexible = state.categories.reduce((sum,c)=>sum+c.limitCents,0)-home;
  const points=[];
  let planned=0,spent=0,count=0;
  const put=(date,label)=>points.push({date,label,spent,planned,value:planned-spent});
  for(let ms=Date.parse(start),finish=Date.parse(end<trackedThrough?end:trackedThrough); ms<=finish; ms+=DAY) {
    const date=dayISO(ms), m=monthOf(date);
    if(!recorded.has(m)) continue; // An untracked month is not a windfall.
    const days=Number(endOfMonth(m).slice(-2)), day=Number(date.slice(-2));
    count++;
    const daily=Math.round(day*flexible/days)-Math.round((day-1)*flexible/days);
    planned+=daily+(day===1?home:0);
    if(period==='1D') {
      // Entries carry dates only. Preserve entry order without inventing times.
      put(date,'Day’s plan');
      for(const entry of state.transactions.filter(t=>t.date===date)) {
        spent+=entry.amountCents;
        put(date,entry.merchant);
      }
      if(points.length===1) put(date,'End of day');
    } else {
      spent+=totals.get(date)||0;
      put(date);
    }
  }
  return {period, start:points[0]?.date||start, end:points.at(-1)?.date||end, points,
    count, spent, planned, value:planned-spent, percent:planned?(planned-spent)/planned*100:null};
}
