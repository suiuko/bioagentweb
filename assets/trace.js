/* Play the redacted events from two recorded model runs. No model or operator endpoint is called. */
(() => {
  'use strict';
  const root = document.getElementById('agent-trace');
  const paper = document.getElementById('paper-viewer');
  const paperOrigin = new URL(paper.src).origin;
  window.addEventListener('message',e=>{
    if(e.source!==paper.contentWindow||e.origin!==paperOrigin||e.data?.type!=='bioagent:paper-height')return;
    const height=e.data.height;
    if(Number.isInteger(height)&&height>=250&&height<4400)paper.style.height=height+'px';
  });
  const find = selector => root.querySelector(selector);
  const buttons = [...root.querySelectorAll('[data-review]')];
  const play = find('[data-action="play"]');
  const back = find('[data-action="back"]');
  const next = find('[data-action="next"]');
  const original = find('.trace-original');
  const range = find('input');
  const speed = find('select');
  const log = find('.trace-history');
  const map = find('.trace-graph');
  const layer = find('#trace-nodes');
  const wires = find('.trace-wires g');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let records, run, cursor = 0, timer = null, preview = true, lastState;
  const nodes = new Map();
  const pad = number => String(number).padStart(2, '0');
  const name = id => id === 'main' ? 'Lead' : id.toUpperCase();
  function stamp(e) {
    const digits = run === records.team ? 3 : e.kind === 'done' ? 2 : 1;
    return (e.ms / 1000).toFixed(digits) + ' s';
  }
  function make(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function stateAt(at) {
    const states = new Map([['main', 'Planning']]);
    const assigned = new Map(), transfers = [], waiting = new Map();
    let active = null;
    for (const e of run.events.slice(0, at + 1)) {
      active = null;
      if (e.kind === 'plan') states.set('main', 'Dispatching');
      if (e.kind === 'assign') {
        assigned.set(e.job, e.after);
        waiting.set(e.job, new Set(e.after));
        states.set(e.job, e.after.length ? 'Waiting for 2' : 'Assigned');
        active = ['main', e.job];
      }
      if (e.kind === 'start') {
        states.set(e.job, 'Running');
        states.set('main', 'Waiting');
      }
      if (e.kind === 'reply') {
        states.set(e.job, 'Reported');
        states.set('main', 'Reviewing');
        active = [e.job, 'main'];
      }
      if (e.kind === 'handoff') {
        active = [e.source, e.job];
        transfers.push(active);
        waiting.get(e.job).delete(e.source);
        states.set(e.job, waiting.get(e.job).size ? '1 of 2 inputs' : 'Inputs ready');
        states.set('main', 'Routing');
      }
      if (e.kind === 'merge') states.set('main', 'Merging');
      if (e.kind === 'done') states.set('main', 'Complete');
    }
    return {states, assigned, active, transfers};
  }
  function draw() {
    if (!lastState) return;
    const {assigned, active, transfers} = lastState;
    const mobile = map.clientWidth < 575;
    map.classList.toggle('vertical', mobile);
    wires.replaceChildren();
    const bounds = map.getBoundingClientRect();
    const boxes = new Map();
    for (const [id, b] of nodes) {
      const box = b.getBoundingClientRect();
      boxes.set(id, {x: box.left - bounds.left, y: box.top - bounds.top, w: box.width, h: box.height});
    }
    function pathFor(from, to) {
      const a = boxes.get(from), b = boxes.get(to);
      if ([from,to].includes('a3') && [from,to].includes('main')) {
        if (mobile) {
          const y = a.y+a.h/2, end = b.y+b.h/2, x = bounds.width-8;
          return 'M '+(a.x+a.w)+' '+y+' H '+x+' V '+end+' H '+(b.x+b.w+2);
        }
        const y = bounds.height-15;
        return 'M '+(a.x+a.w/2)+' '+(a.y+a.h)+' V '+y+' H '+(b.x+b.w/2)+' V '+(b.y+b.h+3);
      }
      if (mobile) {
        const down = b.y>a.y;
        const x=a.x+a.w/2, xx=b.x+b.w/2;
        const y=a.y+(down?a.h:0), yy=b.y+(down?-3:b.h+3);
        const mid=(y+yy)/2;
        return 'M '+x+' '+y+' C '+x+' '+mid+' '+xx+' '+mid+' '+xx+' '+yy;
      }
      const right=b.x>a.x;
      const x=a.x+(right?a.w:0), xx=b.x+(right?-3:b.w+3);
      const y=a.y+a.h/2, yy=b.y+b.h/2, mid=(x+xx)/2;
      return 'M '+x+' '+y+' C '+mid+' '+y+' '+mid+' '+yy+' '+xx+' '+yy;
    }
    function connect(from,to,cls) {
      const line = document.createElementNS('http://www.w3.org/2000/svg','path');
      line.setAttribute('d',pathFor(from,to));
      line.setAttribute('class',cls);
      if (cls === 'active-link') line.setAttribute('marker-end','url(#agent-tip)');
      wires.append(line);
    }
    for (const [id,requirements] of assigned) {
      if (!requirements.length) connect('main',id,'assigned-link');
      for (const from of requirements) {
        const ready = transfers.some(pair=>pair[0]===from && pair[1]===id);
        connect(from,id,ready?'sent-link':'waiting-link');
      }
    }
    if (active) connect(...active,'active-link');
  }
  function pause() {
    clearTimeout(timer);
    timer = null;
    root.classList.remove('trace-running');
    play.textContent = !preview && cursor === run.events.length-1 ? 'Replay' : timerLabel();
  }
  function timerLabel() { return preview || cursor===0 ? 'Play run' : 'Resume'; }
  function show(at) {
    cursor = Math.max(0, Math.min(at,run.events.length-1));
    const e = run.events[cursor];
    find('#trace-timing').style.setProperty('--clock',(100*e.ms/run.events.at(-1).ms)+'%');
    lastState = stateAt(cursor);
    const {states,active} = lastState;
    for (const [id,b] of nodes) {
      const visible=states.has(id);
      b.hidden=!visible;
      if (!visible) continue;
      const phase=states.get(id);
      b.dataset.phase=phase;
      b.querySelector('.trace-state').textContent=phase;
      b.classList.toggle('trace-current',active ? active.includes(id) : id===e.job);
    }
    map.classList.toggle('solo',states.size===1);
    draw();
    [...log.children].forEach((li,i)=>{
      const button=li.firstElementChild;
      button.classList.toggle('trace-future',i>cursor);
      if (i===cursor) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    const row=log.children[cursor];
    if (row.offsetTop < log.scrollTop || row.offsetTop+row.offsetHeight>log.scrollTop+log.clientHeight) {
      log.scrollTop=row.offsetTop-log.clientHeight*.45;
    }
    find('#trace-route').textContent = active ? active.map(name).join(' → ')+'  ·  '+e.title : e.title;
    find('#trace-time').textContent=stamp(e);
    find('.trace-message').textContent=e.summary;
    original.open=false;
    original.hidden=!e.recorded_message_zh;
    original.querySelector('p').textContent=e.recorded_message_zh || '';
    range.value=cursor+1;
    range.setAttribute('aria-valuetext',e.title);
    find('.trace-count').textContent=pad(cursor+1)+' / '+pad(run.events.length);
    back.disabled=cursor===0;
    next.disabled=cursor===run.events.length-1;
    if (next.disabled || timer===null) pause();
  }
  original.ontoggle=()=>{ if (original.open) pause(); };
  function seek(at) { preview=false; pause(); show(at); }
  function advance() {
    if (cursor===run.events.length-1) return pause();
    const events=run.events;
    const delay=speed.value==='guided' ? 1650 : events[cursor+1].ms-events[cursor].ms;
    timer=setTimeout(()=>{
      let at=cursor+1;
      if(speed.value==='recorded') while (events[at+1]?.ms===events[at].ms) at++;
      show(at);
      advance();
    },delay);
    play.textContent='Pause';
    root.classList.add('trace-running');
  }
  function select(id) {
    run=records[id]; pause();
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(id===b.dataset.review)));
    find('#trace-objective').textContent=run.task;
    const count=Object.keys(run.agents).length;
    find('#trace-stats').textContent=count+' specialist'+(count>1?'s':'')+'  ·  '+run.events.length+' events  ·  '+stamp(run.events.at(-1));
    find('#trace-note').replaceChildren('GPT-5.4 mini reviews six synthetic records. Select an event to see a concise English summary and the original model message. '+run.source+' Step-by-step playback separates simultaneous events. ');
    const link=make('a','','View public trace ↗');
    link.href='assets/agent-runs.json';
    link.target='_blank';
    link.rel='noopener';
    find('#trace-note').append(link);
    layer.replaceChildren(); nodes.clear();
    map.dataset.run=id;
    for (const [key,label] of Object.entries({main:'Coordinator',...run.agents})) {
      const b=make('button','trace-node');
      b.type='button';
      b.dataset.node=key;
      b.append(make('span','trace-kind',key==='main'?'Lead agent':name(key)),make('strong','',label),make('span','trace-state'));
      b.title='Inspect the latest event from '+label;
      b.onclick=()=>{
        const index=run.events.slice(0,cursor+1).map(e=>e.job).lastIndexOf(key);
        if(index>=0) seek(index);
      };
      layer.append(b); nodes.set(key,b);
    }
    log.replaceChildren();
    run.events.forEach((e,i)=>{
      const li=make('li',''), b=make('button','');
      b.type='button';
      const ref=e.kind==='handoff'?name(e.source)+' → '+name(e.job):name(e.job);
      b.append(make('span','trace-seq',pad(e.seq)),make('span','trace-event-title',e.title),make('span','trace-actor',ref));
      b.title=stamp(e)+' · '+e.summary;
      b.onclick=()=>seek(i);
      li.append(b); log.append(li);
    });
    const chart=find('#trace-timing');
    chart.replaceChildren();
    const duration=run.events.at(-1).ms;
    for (const [key,label] of Object.entries(run.agents)) {
      const begin=run.events.find(e=>e.kind==='start' && e.job===key);
      const end=run.events.find(e=>e.kind==='reply' && e.job===key);
      const row=make('button','trace-interval');
      row.type='button';
      const title=name(key)+' '+label;
      const durationLabel=(id==='single'?'≈ ':'')+((end.ms-begin.ms)/1000).toFixed(id==='team'?3:1)+' s';
      row.title=title+' · '+stamp(begin)+' → '+stamp(end);
      row.setAttribute('aria-label','Inspect '+row.title);
      const track=make('span','trace-rail'),bar=make('span','trace-bar');
      bar.style.left=(begin.ms/duration*100)+'%';
      bar.style.width=((end.ms-begin.ms)/duration*100)+'%';
      track.append(bar);
      row.append(make('span','',title),track,make('span','',durationLabel));
      row.onclick=()=>seek(begin.seq-1);
      chart.append(row);
    }
    range.max=run.events.length;
    preview=true;
    show(id==='team'?10:3);
  }
  async function init(){
    const response=await fetch('assets/agent-runs.json');
    if (!response.ok) throw new Error('trace unavailable');
    records=await response.json();
    select('team');
    buttons.forEach(b=>b.onclick=()=>select(b.dataset.review));
    range.oninput=()=>seek(Number(range.value)-1);
    back.onclick=()=>seek(cursor-1);
    next.onclick=()=>seek(cursor+1);
    speed.onchange=()=>{if(timer!==null){pause();advance();}};
    play.onclick=()=>{
      if(timer!==null) return pause();
      if(preview || cursor===run.events.length-1) seek(0);
      advance();
    };
    new ResizeObserver(draw).observe(map);
    document.fonts.ready.then(draw);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
    if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{
      if(!entries[0].isIntersecting && timer!==null) pause();
    }).observe(map);
    reduced.addEventListener('change',()=>{if(reduced.matches) pause();});
  }
  init().catch(()=>{
    find('.trace-shell').hidden=true;
    find('#trace-note').textContent='Reload the page to reconnect the event log.';
  });
})();
