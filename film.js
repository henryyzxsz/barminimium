import {createScore} from './film-audio.js';
import {createInitialState, summarize} from './data.js';

const duration = 24;
const clamp = v => Math.min(1, Math.max(0, v));
const ramp = (time, a, b) => clamp((time-a)/(b-a));
const smooth = x => x*x*(3-2*x);
const soft = (t,a,b) => smooth(ramp(t,a,b));
const out = (t,a,b) => 1-(1-ramp(t,a,b))**4;
const spring = (t,a,b) => {
  const x = ramp(t,a,b);
  return 1 - Math.cos(5.2*x)*(1-x)**3;
};
const dollar = amount => '$'+amount.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});

// The ad always uses Jamie's original sample month. Personal edits stay in the dashboard.
const sample = createInitialState();
const budget = summarize(sample);
const purchases = [
  ['d1','cup','Morning coffee'], ['g5','groceries','Groceries'], ['l1','shoe','New sneakers']
].map(([id,image,name])=>({image,name,amount:budget.transactions.find(item=>item.id===id).amountCents/100}));
const plan = ['dining','groceries','lifestyle'].map((id,i)=>{
  const c = sample.categories.find(item=>item.id===id);
  return {name:c.name, image:purchases[i].image, percent:100*budget.categoryTotals[id]/c.limitCents};
});
const goal = sample.goals.find(g=>g.id==='japan');
const total = 100*budget.spentCents/budget.allocatedCents;
const items = [
  ['cup',-9], ['sound',8], ['groceries',-14], ['shoe',-7],
  ['card',-9], ['coin',-7], ['coin',-56], ['coin',29],
];
const headline = (a,b) => '<h1><span><b>'+a+'</b></span><span><b>'+b+'</b></span></h1>';
const sprite = name => '<span class="prop prop-'+name+'"></span>';

function markup() {
  return `
    <div class="film-pin">
    <header class="film-header">
      <a class="film-logo" href="./" aria-label="barminimium, back to top">${document.querySelector('.brand').innerHTML}</a>
      <nav class="film-nav" aria-label="Pages">
        ${[
          ['#intro','Intro','<path d="m3 10 9-7 9 7M5 9v11h14V9M9 20v-7h6v7"/>',true],
          ['#overview','Overview','<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',false],
          ['#budget','Budget','<path d="M20 8V5H6a3 3 0 0 0 0 6h15v9H6a3 3 0 0 1-3-3V8"/><path d="M21 11h-6v5h6"/><path d="M17 13.5h.1"/>',false],
          ['#activity','Activity','<path d="M4 7h16M4 12h11M4 17h7"/><path d="m17 15 3 3-3 3m3-3h-7"/>',false],
          ['#goals','Goals','<path d="M5 21V4m0 0c5-5 9 5 14 0v10c-5 5-9-5-14 0"/>',false],
        ].map(([href,label,shape,current])=>`<a href="${href}"${current?' aria-current="page"':''}><svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg><span>${label}</span></a>`).join('')}
      </nav>
      <div class="film-actions">
        <button class="sound-control" aria-pressed="false" aria-label="Sound">
          <span class="sound-waves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          <span class="sound-label">Sound off</span>
        </button>
        <a href="#overview" class="film-cta">Open dashboard</a>
      </div>
    </header>
    <div class="film-stage">
      <div class="film-scene intro-art">
        ${items.map(([image])=>`
          <div class="fly-item" data-object="${image}" aria-hidden="true">
            <div class="prop-drag"><div class="prop-inner">${sprite(image)}</div></div>
          </div>`).join('')}
      </div>
      <section class="film-scene film-center opening">${headline('Where does your','money go?')}</section>
      <section class="film-scene film-center receipts">
        <div class="receipt-layout">
          <div class="receipt-title">
            <h2><span>It all</span><br><em>adds up.</em></h2>
            <div class="receipt-sum"></div>
          </div>
          <div class="receipt-stack">
            ${purchases.map(({name,image,amount})=>`
              <div class="receipt-row"><div>${sprite(image)}</div>
                <span>${name}</span><strong>${dollar(amount)}</strong>
              </div>`).join('')}
          </div>
        </div>
      </section>
      <section class="film-scene film-center breakdown">
        <div class="breakdown-layout">
          <h2>See the <em>big picture.</em></h2>
          <div class="month-card">
            <div class="film-amount"><strong><b>0</b><small>%</small></strong><span>of your budget spent</span></div>
            <div class="film-meter"><i></i></div>
          </div>
          <div class="film-rings">
            ${plan.map(({name,image})=>`<div class="film-ring">
              <div class="film-circle"><svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
                <circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="100 100"/>
              </svg><strong><b>0</b><small>%</small></strong>${sprite(image)}</div>
              <span>${name}</span>
            </div>`).join('')}
          </div>
        </div>
      </section>
      <section class="film-scene film-center vacation">
        <div class="vacation-layout">
          <div class="postcard">
            <div class="postcard-print"><img src="assets/fuji.svg" alt="Mount Fuji at sunrise" draggable="false"></div>
            <div class="postcard-caption"><span>Japan</span><span>日本</span></div>
          </div>
          <div class="vacation-copy">
            <h2>Make room<br>for <em>Japan.</em></h2>
            <div class="trip-data"><div><strong></strong><span> of $3,000 saved</span></div><b></b></div>
            <div class="film-meter"><i></i></div>
          </div>
          <svg class="paper-plane" viewBox="0 0 150 112" aria-hidden="true">
            <path fill="#e8eef2" d="M2 40 146 2 64 96 52 58Z"/>
            <path fill="#8e1c3a" d="M52 58 146 2 64 96Z"/>
            <path fill="#6c142c" d="M69 66 64 96 146 2Z"/>
            <path fill="#f7fafb" d="M69 66 146 2 113 109Z"/>
          </svg>
        </div>
      </section>
      <section class="film-scene film-center ending">
        ${headline('Your money,','in focus.')}
        <p>Track spending, set budgets, and save for what’s next.</p>
        <div class="end-actions">
          <a class="film-cta" href="#overview">Try barminimium</a>
          <button class="replay-control" type="button">Back to top</button>
        </div>
      </section>
    </div>
    <p class="film-scroll-hint">Scroll</p>
    </div>
    <div class="film-runway" aria-hidden="true"></div>
  `;
}

function motion(stage) {
  const get = sel => stage.querySelector(sel);
  const all = sel => [...stage.querySelectorAll(sel)];
  const layers = all('.film-scene');
  const [art, opening, receipts, breakdown, vacation, ending] = layers;
  const landings = all('.receipt-row .prop');
  const paths = [0, -1, 1, 2, -1, -1, -1, -1];
  const objects = all('.fly-item'), headings = [opening, ending].map(scene=>[...scene.querySelectorAll('b')]);
  const receiptTitle = get('.receipt-title'), rows = all('.receipt-row'), sum = get('.receipt-sum');
  const overview = get('.month-card'), budgetFill = get('.month-card i'), amount = get('.film-amount b');
  const heading = get('.breakdown h2'), circles = all('.film-ring').map(el=>({
    el, value:el.querySelector('b'), arc:el.querySelector('circle:last-child')
  }));
  const photo = get('.postcard'), fuji = get('.postcard img'), plane = get('.paper-plane');
  const goalText = get('.vacation-copy'), savings = get('.trip-data strong'), goalPct = get('.trip-data b'), goalFill = get('.vacation i');
  const endDetails = [get('.ending p'), get('.end-actions')];

  function pose(el, transform, opacity=1) {
    el.style.transform = transform;
    el.style.opacity = clamp(opacity);
  }
  function show(layer, on) {
    if (layer.hidden === on) layer.hidden = !on;
    return on;
  }
  function poster(t, x, y, idle) {
    const last = t>19, scene = last?ending:opening, start = last?19.74:-.15;
    const exit = last?0:soft(t,4.08,4.77);
    const clock = t+idle;
    show(opening, !last && t<4.77);
    show(ending, last);
    pose(scene,`scale(${1+.024*soft(t-start,1,4)+.52*exit})`, 1-exit);
    headings[last?1:0].forEach((el,i)=>{
      const a = start+i*.16;
      const f = out(t,a,a+.83);
      pose(el,`translateY(${(1-f)*107-exit*70}%) rotate(${(1-f)*5}deg)`,f*2);
    });
    if(last) endDetails.forEach((el,i)=>{
      const f=out(t,20.16+.15*i,20.98+.15*i);
      if(i===1&&el.inert!==(f<.5)) el.inert=f<.5;
      pose(el,`translateY(${(1-f)*25}px)`,f);
    });
    objects.forEach((el,i)=>{
      const f=spring(t,start+(i%4)*.076,start+1.08+(i%4)*.076);
      const leave=last||paths[i]>=0 ? 0 : soft(t,4.04+(i%4)*.06,4.88);
      if(el.inert!==(!last&&t>=4.36))el.inert=!last&&t>=4.36;
      const distance=(i%2?1:-1);
      const drift=clock*(1.22+i*.037)+2.5*i;
      const dx=(1-f)*distance*26+(i%3+1)*x*4+Math.sin(drift)*6;
      const dy=(1-f)*(i<2?-28:28)+Math.cos(drift)*8+(i%3+1)*y*4;
      const rotation = items[i][1]+Math.cos(drift*.8)*4+distance*((1-f)*46+leave*43);
      if(items[i][0]==='coin') el.style.setProperty('--gleam',Math.max(0,Math.cos(clock*2.5+2*i))**26);
      const purchase=paths[i];
      if(!last && purchase>=0 && t>=4.36) {
        // Flow the three objects into the actual animated receipt slots.
        // Read their rendered destinations only during this short handoff.
        const arrival=5.38+purchase*.76;
        const start=4.36+purchase*.32;
        const p=soft(t,start,arrival);
        const cross=soft(t,arrival-.12,arrival);
        const target=landings[purchase];
        target.style.opacity=cross;
        if(p===1) { el.style.opacity=0;return; }
        const rect=target.getBoundingClientRect();
        const endX=rect.x+rect.width/2-el.offsetLeft;
        const endY=rect.y+rect.height/2-el.offsetTop;
        const arc=Math.sin(p*Math.PI);
        const tx=dx*(1-p)+endX*p;
        const ty=dy*(1-p)+endY*p+(purchase===0?-.12:purchase===1?.13:.02)*innerHeight*arc;
        const scale=(1-p)+p*(rect.width/el.offsetWidth);
        pose(el,`translate(-50%,-50%) translate3d(${tx}px,${ty}px,0) rotate(${rotation*(1-p)+arc*30}deg) scale(${scale})`,1-cross);
      } else {
        const spread=1+leave*.72;
        pose(el,`translate(-50%,-50%) translate3d(calc(${dx}px + ${distance*leave*16}vw),${dy}px,0) rotate(${rotation}deg) scale(${(.56+.44*f)*spread})`,Math.min(1,f*2)*(1-leave));
      }
    });
  }
  function spending(t) {
    const enter = out(t,4.48,5.56), exit = soft(t,9.26,9.98);
    pose(receipts,`scale(${.86+.14*enter+.04*soft(t,6,9)-exit*.38}) rotate(${-5*exit}deg)`, enter-exit);
    pose(receiptTitle,`translateX(${(enter-1)*25}%)`);
    let current=0;
    rows.forEach((row,i)=>{
      const at = 4.97+i*.76;
      const p=spring(t,at,at+.84);
      const pulse=Math.sin(Math.PI*soft(t,at+.33,at+.96));
      const lift=Math.sin(t*2+i*1.9)*3;
      current+=purchases[i].amount*out(t,at+.34,at+1.07);
      pose(row,`translate3d(${(1-p)*65}%,${lift}px,0) scale(${.8+.2*p+.032*pulse}) rotate(${(1-i)*-3+(1-p)*17}deg)`,p*1.6);
    });
    sum.textContent=dollar(current);
    const sumIn=out(t,5.24,5.75);
    pose(sum,`translateY(${26*(1-sumIn)}px)`,sumIn);
  }
  function progress(t) {
    const f = out(t,9.62,10.62), exit=soft(t,14.28,15.04);
    const zoom = soft(t,11.42,12.84);
    const n = total*out(t,10.05,12.12);
    pose(breakdown,`scale(${1+.325*(1-zoom)+1.2*exit}) translateY(${7*(1-zoom)}%)`,f-exit);
    pose(heading,`translateY(${50*(1-f)-exit*70}%)`,f);
    pose(overview,`scale(${.85+.15*f})`,f);
    budgetFill.style.transform=`scaleX(${n/100})`;
    amount.textContent=n.toFixed(1);
    circles.forEach(({el,arc,value},i)=>{
      const a=11.47+i*.22;
      const p=spring(t,a,a+.83);
      const c=plan[i].percent*out(t,a+.15,a+1.64);
      pose(el,`translateY(${(1-p)*32}%) scale(${.68+.32*p})`,p);
      arc.setAttribute('stroke-dashoffset',100-c);
      arc.style.opacity=c>0?1:0;
      value.textContent=c.toFixed(1);
    });
  }
  function trip(t,x,y) {
    const f=out(t,14.67,15.67), exit=soft(t,19.27,20.04);
    const p=spring(t,14.64,15.85), s=out(t,15.8,18.37);
    const travel=ramp(t,15.9,19.74);
    pose(vacation,`scale(${1-.23*exit}) translateY(${-45*exit}%)`, f-exit);
    pose(photo,`perspective(1000px) rotateY(${(1-p)*52+x*7}deg) rotateX(${y*-6}deg) translateX(${(p-1)*66}%) rotate(${-7+Math.sin(t*2)*1.6}deg)`);
    fuji.style.transform=`scale(${1.24-.22*soft(t,15.16,19.67)})`;
    pose(goalText,`translateX(${(1-f)*26}%)`,f);
    pose(plane,`translate(${-240+travel*680}%,${65-travel*160-Math.sin(travel*Math.PI)*75}%) rotate(${-19+travel*20}deg) scale(${.62+travel*.8})`,soft(travel,0,.22)*(1-soft(travel,.79,1)));
    const value = Math.round(goal.savedCents/100*s);
    savings.textContent='$'+value.toLocaleString('en-US');
    goalPct.textContent=Math.round(value*10000/goal.targetCents)+'%';
    goalFill.style.transform=`scaleX(${value*100/goal.targetCents})`;
  }
  return (t,x,y,idle=0)=>{
    if (show(receipts,t>=4.36&&t<10)) {
      spending(t);
      if(t>=7) landings.forEach(el=>el.style.opacity=1);
    }
    if (show(art,t<7||t>=19.74)) poster(t,x,y,idle);
    else { show(opening,false); show(ending,false); }

    if (show(breakdown,t>=9.62&&t<15.04)) progress(t);
    if (show(vacation,t>=14.64&&t<20.04)) trip(t,x,y);
  };
}

// Scroll position is the clock. The pinned stage holds still while the page moves.
export function mountFilm(root, preferReduced) {
  root.innerHTML=markup();
  const session = new AbortController();
  const {signal} = session;
  const get = sel=>root.querySelector(sel);
  const on = (el,name,fn) => el.addEventListener(name,fn,{signal});
  const sound = get('.sound-control');
  const score=createScore();
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const render=motion(root);
  let reduced=preferReduced||system.matches, t=reduced?duration:0;
  let frame=0, x=0, y=0, cx=0, cy=0, idle=0, lastFrame=0;
  let enabled=false, scrolling=false, wasScrolling=false, scrollTimer=0;
  if(reduced) root.classList.add('film-reduced');
  const fromScroll=()=>{
    const max=document.documentElement.scrollHeight-innerHeight;
    const p=max>1?clamp(scrollY/max):0;
    const settled=1.2;
    return settled+p*(duration-settled);
  };
  function refresh(){
    root.classList.toggle('is-scrolled', scrollY>48);
    root.classList.toggle('film-playing', enabled&&!scrolling);
    render(t,x,y,idle);
    schedule();
  }
  function schedule(){
    if(!frame&&!document.hidden&&!signal.aborted) frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    const dt=Math.min(.05,(now-lastFrame)/1000||0);
    lastFrame=now;
    if(!reduced){
      const next=fromScroll();
      const moved=Math.abs(next-t)>.0008;
      t=next;
      if(moved){
        scrolling=true;
        clearTimeout(scrollTimer);
        scrollTimer=setTimeout(()=>{scrolling=false;},160);
      } else if(!scrolling) idle+=dt;
    }
    if(enabled && scrolling!==wasScrolling){
      wasScrolling=scrolling;
      score.sync(t,!scrolling);
    }
    x+=(cx-x)*.12;
    y+=(cy-y)*.12;
    root.classList.toggle('is-scrolled', scrollY>48);
    root.classList.toggle('film-playing', enabled&&!scrolling);
    render(t,x,y,idle);
    schedule();
  }
  const toTop=()=>scrollTo({top:0,behavior:reduced?'auto':'smooth'});
  on(get('.film-logo'),'click',event=>{event.preventDefault();toTop();});
  on(get('.replay-control'),'click',toTop);
  on(sound,'click',async()=>{
    enabled=!enabled;
    if (enabled) {
      sound.disabled=true;
      enabled=await score.enable();
      if(signal.aborted)return;
      sound.disabled=false;
      if(!enabled){get('.sound-label').textContent='Audio unavailable';return;}
      score.sync(t,true);
    } else score.disable();
    sound.setAttribute('aria-pressed',enabled);
    get('.sound-label').textContent=enabled?'Sound on':'Sound off';
  });
  on(document,'keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
    if(e.key==='Escape'){location.hash='overview';return;}
    if(e.key.toLowerCase()==='m' && !e.target.closest('input,textarea')) sound.click();
  });
  // Give each object its own grip, flick and spring return, without changing the timeline.
  on(root,'pointermove',e=>{
    if(reduced||e.pointerType==='touch')return;
    cx=e.clientX/innerWidth*2-1;cy=e.clientY/innerHeight*2-1;schedule();
  });
  on(root,'pointerleave',()=>{cx=cy=0;schedule();});
  for(const item of root.querySelectorAll('.prop-drag')){
    let grip;
    on(item,'pointerdown',e=>{
      if(e.button!==0)return;
      item.getAnimations().forEach(a=>a.cancel());
      item.setPointerCapture(e.pointerId);
      grip={x:e.clientX,y:e.clientY,dx:0,dy:0};
    });
    on(item,'pointermove',e=>{
      if (!grip)return;
      grip.dx=e.clientX-grip.x;grip.dy=e.clientY-grip.y;
      item.style.transform=`translate(${grip.dx}px,${grip.dy}px) rotate(${grip.dx*.11}deg)`;
    });
    on(item,'lostpointercapture',()=>{
      if(!grip)return;
      const {dx,dy}=grip;
      grip=null;
      item.style.transform='';
      if (reduced)return;
      const click=Math.abs(dx)+Math.abs(dy)<6;
      const frames=click?['none','translateY(-18%) rotate(16deg) scale(1.15)','translateY(3%) rotate(-5deg)','none']:
        [1,-.12,.04,0].map(f=>`translate(${dx*f}px,${dy*f}px) rotate(${dx*f*.11}deg)`);
      item.animate(frames.map((transform,i)=>({transform,offset:[0,.42,.7,1][i],easing:'cubic-bezier(.22,.65,.3,1)'})),{duration:690});
    });
  }
  on(document,'visibilitychange',()=>{
    if (document.hidden) {
      cancelAnimationFrame(frame);frame=0;
      score.sync(t,false);
    } else refresh();
  });
  on(system,'change',()=>{
    reduced=preferReduced||system.matches;
    root.classList.toggle('film-reduced', reduced);
    if(reduced){cx=cy=x=y=0;t=duration;idle=0;}
    refresh();
  });
  refresh();
  return ()=>{
    session.abort();
    clearTimeout(scrollTimer);
    cancelAnimationFrame(frame);
    score.destroy();
  };
}
