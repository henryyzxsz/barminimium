import {performanceSeries,periods} from './performance-data.js';

const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const short = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const full = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const monthYear = new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
const tickMoney = new Intl.NumberFormat('en-US',{maximumFractionDigits:2,notation:'compact'});
const cash = cents => currency.format(cents/100);
const signed = cents => (cents>0?'+':cents<0?'−':'')+cash(Math.abs(cents));
const clamp = n=>Math.max(0,Math.min(1,n));
const mix = (a,b,t)=>a+(b-a)*t;
const fmt = (iso,format=short)=>format.format(new Date(iso));
const dateSpan = ({start,end})=>start===end ? fmt(end,full) :
  fmt(start,start.slice(0,4)===end.slice(0,4)?short:full)+' – '+fmt(end,full);
const pct = value => Math.abs(value)<.05&&value!==0?'<0.1%':Math.abs(value).toFixed(1)+'%';
const relative = ratio=>ratio===null?'No plan set':ratio===0?'On plan':pct(ratio)+(ratio>0?' under plan':' over plan');
const mark = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m2 14 5-5 4 4 7-8M12 5h6v6"/></svg>';

export function chartMarkup() {
  return `<section class="performance" aria-label="Budget performance chart">
    <div class="perf-head">
      <div class="perf-figures">
        <div class="perf-value"></div>
        <div class="perf-meta"><strong>${mark}<span></span></strong><time></time></div>
      </div>
      <div class="perf-ranges" role="group" aria-label="Performance period">
        <span class="range-active"></span>
        ${Object.entries(periods).map(([key,title])=>`<button type="button" data-period="${key}" title="${title}">${key}</button>`).join('')}
      </div>
    </div>
    <span class="sr-only" aria-live="polite" data-perf-report></span>
    <div class="perf-graph">
      <div class="perf-scale" aria-hidden="true"></div>
      <div class="perf-plot">
        <svg class="perf-svg" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="perf-wash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="currentColor" stop-opacity=".23"/>
              <stop offset="65%" stop-color="currentColor" stop-opacity=".065"/>
              <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path class="perf-shade" fill="url(#perf-wash)"/>
          <path class="perf-line" vector-effect="non-scaling-stroke" stroke="currentColor" fill="none"/>
        </svg>
        <i class="perf-end"></i>
        <div class="perf-guide" hidden><i></i></div>
        <div class="perf-tip" hidden aria-hidden="true">
          <strong></strong><div><span>Planned</span><b></b></div><div><span>Spent</span><b></b></div>
        </div>
        <input type="range" min="0" step="1" aria-label="Explore budget performance" title="">
      </div>
      <div class="perf-dates" aria-hidden="true"></div>
      <div class="perf-blank" hidden>No recorded expenses for this period.</div>
    </div>
  </section>`;
}

// Place four or five evenly spaced round ticks with room for the endpoint.
function scale(values) {
  let lo=0,hi=0;
  for(const n of values){lo=Math.min(lo,n);hi=Math.max(hi,n);}
  if(lo===hi) {lo=-100;hi=100;}
  const stepBase=(hi-lo)/4;
  const base=10**Math.floor(Math.log10(stepBase));
  const step=Math.max(1,base*[1,1.25,1.5,2,2.5,3,4,5,6,7.5,10].find(x=>x*base>=stepBase));
  const low=Math.floor(lo/step), high=Math.ceil(hi/step);
  const ticks=Array.from({length:high-low+1},(_,i)=>Math.round((low+i)*step));
  const bottom=ticks[0], top=ticks.at(-1);
  const position=value=>.065+.88*(top-value)/(top-bottom);
  return {ticks,position};
}

// A monotone cubic keeps the bends soft while passing through each exact value.
// At local extrema the tangent is flat, so no extra peaks are invented.
function curve(ys) {
  const slopes=ys.map((v,i)=>{
    if(i===0)return ys[1]-v;
    if(i===ys.length-1)return v-ys[i-1];
    const a=v-ys[i-1], b=ys[i+1]-v;
    return a*b>0?2*a*b/(a+b):0;
  });
  return x=>{
    const p=clamp(x)*(ys.length-1), i=Math.min(Math.floor(p),ys.length-2);
    const f=p-i;
    return mix(ys[i],ys[i+1],f*f*(3-2*f))+f*(1-f)*((1-f)*slopes[i]-f*slopes[i+1]);
  };
}

const pointCount=600;
function geometry(series) {
  const values=series.points.map(p=>p.value);
  if(values.length===1) values.push(values[0]);
  const axis=scale(values);
  const y=curve(values.map(axis.position));
  const samples=Float64Array.from({length:pointCount+1},(_,i)=>y(i/pointCount));
  return {axis,samples};
}

function drawAxes(scaleEl,dateEl,axis,series) {
  const {points,period}=series;
  scaleEl.replaceChildren();
  for (const value of axis.ticks) {
    const tick=document.createElement('span');
    tick.textContent=(value<0?'−':'')+'$'+tickMoney.format(Math.abs(value/100));
    tick.style.top=axis.position(value)*100+'%';
    if(value===0)tick.className='perf-zero';
    scaleEl.append(tick);
  }
  dateEl.replaceChildren();
  if(points.length===1){
    const label=document.createElement('span');
    label.textContent=fmt(points[0].date);
    label.style.left='100%';
    dateEl.append(label);
    return;
  }
  const count=Math.min(points.length,Math.max(2,Math.min(7,1+Math.floor(dateEl.clientWidth/126))));
  for(let i=0;i<count;i++){
    const index=Math.round((points.length-1)*i/(count-1));
    const label=document.createElement('span');
    if(period==='1D') {
      const title=points[index].label;
      label.textContent=title.length<=17 ? title : 'Entry '+index;
      if(title.length>17)label.title=title;
    } else label.textContent=fmt(points[index].date,series.count>365?monthYear:short);
    label.style.left=index/(points.length-1)*100+'%';
    dateEl.append(label);
  }
}

// Chart state lives between dashboard renders, but never changes the user's data.
let selected='1M';
export function mountPerformance(root,state,month,{previous,delay=0}={}) {
  const get=selector=>root.querySelector(selector);
  const value=get('.perf-value'), change=get('.perf-meta strong span'), date=get('.perf-meta time');
  const marker=get('.range-active'), buttons=[...root.querySelectorAll('[data-period]')];
  const plot=get('.perf-plot'), line=get('.perf-line'), area=get('.perf-shade');
  const scaleEl=get('.perf-scale'), dates=get('.perf-dates'), tip=get('.perf-tip');
  const end=get('.perf-end'), guide=get('.perf-guide'), control=get('input');
  const [planTerm,spendTerm]=tip.querySelectorAll('b');
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>system.matches||state.settings.reduceMotion;
  const events=new AbortController(), {signal}=events;
  let series,axis,target,frame=0,activeIndex=null,pinned=false;
  const samples=previous?.samples||new Float64Array(pointCount+1);
  let displayed=previous?.amount||0;
  function figure(cents) {
    displayed=cents;
    const amount=signed(cents);
    if(value.textContent!==amount) {
      value.textContent=amount;
      value.classList.toggle('long-number',amount.length>12);
    }
  }
  function showSummary(p=series){
    figure(p.value);
    change.textContent=relative(p.planned?p.value/p.planned*100:null);
    root.classList.toggle('perf-negative',p.value<0);
    root.classList.toggle('perf-neutral',p.value===0);
    date.textContent=p===series ? dateSpan(series) : fmt(p.date,full);
  }
  function settle() {
    cancelAnimationFrame(frame); frame=0;
    samples.set(target);
    paint(1);
    showSummary();
    root.classList.remove('is-flowing');
  }
  function paint(portion) {
    const limit=clamp(portion)*pointCount;
    let d='M0 '+(samples[0]*300).toFixed(2);
    for(let i=1;i<=limit;i++){
      d+='L'+(i*1000/pointCount).toFixed(2)+' '+(samples[i]*300).toFixed(2);
    }
    const whole=Math.floor(limit), x=1000*portion;
    const y=mix(samples[whole],samples[Math.min(whole+1,pointCount)],limit-whole);
    if(limit>whole)d+='L'+x+' '+y*300;
    line.setAttribute('d',d);
    area.setAttribute('d',d+'L'+x+' 300H0Z');
    end.style.left=portion*100+'%';
    end.style.top=y*100+'%';
  }
  function flow(reveal,wait=0) {
    cancelAnimationFrame(frame);
    if (reduced()){settle();return;}
    root.classList.add('is-flowing');
    const start=performance.now()+wait;
    const duration=reveal?1050:635, from=displayed;
    const initial=reveal ? new Float64Array(pointCount+1).fill(axis.position(0)) : samples.slice();
    const move=now=>{
      const t=clamp((now-start)/duration);
      if(t===1) {settle();return;}
      const front=reveal?1-(1-t)**1.72:1;
      for(let i=0;i<=pointCount;i++){
        const x=i/pointCount;
        const local=clamp((t-x*(reveal ? .46 : .19))/(reveal ? .54 : .81));
        const spring=1-(1-local)**3*Math.cos(5.7*local);
        samples[i]=mix(initial[i],target[i],spring);
      }
      paint(front);
      figure(Math.round(mix(from,series.value,1-(1-t)**3)));
      frame=requestAnimationFrame(move);
    };
    move(start);
  }
  function resetFocus(){
    pinned=false;activeIndex=null;
    guide.hidden=tip.hidden=true;
    root.classList.remove('is-inspecting');
    if(series.points.length){
      control.value=series.points.length-1;
      control.setAttribute('aria-valuetext',fmt(series.end,full)+', '+signed(series.value));
      showSummary();
    }
  }
  function inspect(index) {
    if(!series.points.length)return;
    if(frame)settle();
    index=Math.min(series.points.length-1,Math.max(0,index));
    if(index===activeIndex)return;
    activeIndex=index;
    const item=series.points[index];
    const x=series.points.length===1?1:index/(series.points.length-1), y=axis.position(item.value);
    control.value=index;
    control.setAttribute('aria-valuetext',[fmt(item.date,full),item.label,signed(item.value),'Planned '+cash(item.planned),'Spent '+cash(item.spent)].filter(Boolean).join(', '));
    root.classList.add('is-inspecting');
    showSummary(item);
    guide.hidden=tip.hidden=false;
    guide.style.left=x*100+'%';
    guide.firstElementChild.style.top=y*100+'%';
    tip.querySelector('strong').textContent=item.label||fmt(item.date,full);
    planTerm.textContent=cash(item.planned);
    spendTerm.textContent=cash(item.spent);
    tip.style.left=x*100+'%';
    tip.style.top='clamp(53px,'+y*100+'%,calc(100% - 53px))';
    tip.classList.toggle('before',x>.5);
  }
  function choose(key,first=false) {
    const old=displayed;
    const reselect=!first&&selected===key;
    selected=key;
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.period===key)));
    marker.style.transform='translateX('+(Object.keys(periods).indexOf(key)*100)+'%)';
    series=performanceSeries(state,month,key);
    const empty=!series.points.length;
    plot.dataset.direction=series.value>0?'up':series.value<0?'down':'flat';
    get('.perf-blank').hidden=!empty;
    plot.hidden=dates.hidden=scaleEl.hidden=empty;
    control.max=Math.max(0,series.points.length-1);
    control.disabled=empty;
    cancelAnimationFrame(frame);frame=0;
    resetFocus();
    const report=get('[data-perf-report]');
    if(empty){
      value.textContent='—';
      change.textContent='No activity';
      date.textContent=dateSpan(series);
      root.classList.add('perf-neutral');
      root.classList.remove('perf-negative');
      report.textContent=periods[key]+'. No spending recorded.';
      target=null;displayed=0;
      root.classList.remove('is-flowing');
      return;
    }
    const drawOn=(!target&&(!first||!previous?.samples))||reselect;
    const geometryNext=geometry(series);
    axis=geometryNext.axis;target=geometryNext.samples;
    drawAxes(scaleEl,dates,axis,series);
    report.textContent=periods[key]+', '+dateSpan(series)+'. '+signed(series.value)+', '+relative(series.percent)+'.';
    if(first&&previous?.key===key&&previous.amount===series.value&&previous.samples.every((v,i)=>v===target[i])) {
      settle();return;
    }
    displayed=drawOn?0:old;
    flow(drawOn,first?delay:0);
  }
  const pickAt=e=>{
    const rect=control.getBoundingClientRect();
    inspect(Math.round(clamp((e.clientX-rect.left)/rect.width)*(series.points.length-1)));
  };
  buttons.forEach(button=>button.addEventListener('click',()=>choose(button.dataset.period),{signal}));
  control.addEventListener('pointermove',e=>{if(!pinned||e.buttons)pickAt(e);},{signal});
  control.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();
    control.focus({preventScroll:true});
    control.setPointerCapture(e.pointerId);
    const prior=activeIndex;
    pickAt(e);
    if(pinned&&prior===activeIndex) resetFocus();
    else pinned=true;
  },{signal});
  control.addEventListener('pointerleave',()=>{if(!pinned&&activeIndex!==null)resetFocus();},{signal});
  control.addEventListener('input',()=>{pinned=true;inspect(+control.value);},{signal});
  control.addEventListener('keydown',event=>{
    if(event.key==='Escape') {resetFocus();control.blur();}
  },{signal});
  control.addEventListener('blur',()=>{if(activeIndex!==null)resetFocus();},{signal});
  system.addEventListener('change',()=>{if(target&&reduced()){resetFocus();settle();}},{signal});
  choose(selected,true);
  const observer=new ResizeObserver(()=>{if(target)drawAxes(scaleEl,dates,axis,series);});
  observer.observe(plot);
  return ()=>{
    observer.disconnect();events.abort();cancelAnimationFrame(frame);
    return target?{samples,amount:displayed,key:selected}:null;
  };
}
