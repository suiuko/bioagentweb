/* A scripted, client-side supplement. Timings refer only to the site's public media. */
(() => {
  'use strict';
  const root = document.getElementById('agent-trace');
  const find = selector => root.querySelector(selector);
  const buttons = [...root.querySelectorAll('[data-review]')];
  const play = find('[data-action="play"]');
  const back = find('[data-action="back"]');
  const next = find('[data-action="next"]');
  const range = find('input');
  const history = find('.trace-history');
  const chapters = [...document.querySelectorAll('.chapter[data-seek]')];
  const pad = n => String(n).padStart(2, '0');
  const stamp = time => pad(Math.floor(time / 60)) + ':' + pad(Math.floor(time % 60));
  // A worker exists only after its assignment. Its reply closes that assignment.
  const reviews = {
    clip: {
      names: {cut: 'Film index', text: 'Captions', sync: 'Alignment'},
      events: [
        ['Review requested', 'Find the teaching clip in the five-minute overview and compare the two caption tracks.'],
        ['Locate the excerpt', 'Coordinator → Film index. Locate the chapter boundaries in the overview.', 'cut', 'send'],
        ['Read the clip track', 'Coordinator → Captions. Collect the cue times in the shorter video.', 'text', 'send'],
        ['Excerpt located', 'Film index → Coordinator. The excerpt starts at 03:20 and ends at 03:44.', 'cut', 'reply'],
        ['Cue times returned', 'Captions → Coordinator. Four cues occur within the 24-second clip.', 'text', 'reply'],
        ['Compare both tracks', 'Coordinator → Alignment. Both sources are ready. Compare each cue after shifting the time origin.', 'sync', 'send'],
        ['Timing confirmed', 'Alignment → Coordinator. All four caption intervals match after a 200-second shift.', 'sync', 'reply'],
        ['Review complete', 'The clip and the overview share the same four caption intervals. Select a cue below to check it in the full film.']
      ],
      marks: [200.300, 206.700, 213.200, 220.100],
      title: 'Clip cues in the full film', link: '#human', label: 'View clip'
    },
    film: {
      names: {cut: 'Chapters', text: 'Captions'},
      events: [
        ['Index requested', 'Build a viewing index for the five-minute project overview.'],
        ['Find chapter starts', 'Coordinator → Chapters. Read the chapter links on this page.', 'cut', 'send'],
        ['Check caption coverage', 'Coordinator → Captions. Count the timed text intervals in the overview.', 'text', 'send'],
        ['Chapters returned', 'Chapters → Coordinator. Found ' + chapters.length + ' chapters, from 00:00 to ' + stamp(chapters.at(-1).dataset.seek) + '.', 'cut', 'reply'],
        ['Caption count returned', 'Captions → Coordinator. The English track has 32 cues. The last cue ends at 04:58.638.', 'text', 'reply'],
        ['Index complete', 'The index contains ' + chapters.length + ' chapter links and one English caption track. Select a chapter below to start watching.']
      ],
      marks: chapters.map(el => Number(el.dataset.seek)),
      title: 'Overview chapter starts', link: '#demo', label: 'View film'
    }
  };
  let review, cursor, timer;
  const workers = new Map();
  function element(tag, className, value) {
    const el = document.createElement(tag);
    el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  }
  function state(node, phase) {
    node.dataset.phase = phase;
    node.querySelector('.trace-state').textContent = phase;
  }
  function pause() {
    clearInterval(timer);
    root.classList.remove('trace-running');
    timer = null;
    play.textContent = cursor === review.events.length - 1 ? 'Replay' : 'Play';
  }
  function render(at) {
    cursor = Math.max(0, Math.min(review.events.length - 1, at));
    const done = cursor === review.events.length - 1;
    const [, message, active, direction] = review.events[cursor];
    const sent = new Set(), replied = new Set();
    for (const [, , id, kind] of review.events.slice(0, cursor + 1)) {
      if (kind === 'send') sent.add(id);
      if (kind === 'reply') replied.add(id);
    }
    state(find('.trace-parent'), done ? 'Complete' : sent.size > replied.size ? 'Waiting' : 'Reviewing');
    for (const [id, {node, line}] of workers) {
      const phase = replied.has(id) ? 'Complete' : sent.has(id) ? 'Working' : 'Unassigned';
      state(node, phase);
      line.setAttribute('class', id === active ? 'current ' + direction : sent.has(id) ? 'connected' : '');
      node.classList.toggle('trace-current', id === active);
    }
    [...history.children].forEach((li, i) => {
      const button = li.firstElementChild;
      button.classList.toggle('trace-future', i > cursor);
      if (i === cursor) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    find('.trace-message').textContent = message;
    range.value = cursor + 1;
    range.setAttribute('aria-valuetext', review.events[cursor][0]);
    find('.trace-count').textContent = pad(cursor + 1) + ' / ' + pad(review.events.length);
    back.disabled = cursor === 0;
    next.disabled = done;
    if (done || !timer) pause();
  }
  function seek(at) {
    pause();
    render(at);
  }
  function select(id) {
    review = reviews[id];
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.review === id));
    const list = find('.trace-workers');
    const wires = find('.trace-wires');
    list.replaceChildren();
    wires.replaceChildren();
    workers.clear();
    const entries = Object.entries(review.names);
    entries.forEach(([key, name], index) => {
      const node = element('div', 'trace-node');
      node.append(element('span', 'trace-kind', 'Agent ' + pad(index + 1)), element('strong', '', name),
        element('span', 'trace-state'));
      list.append(node);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const y = (index + .5) * 300 / entries.length;
      line.setAttribute('d', 'M 0 150 C 52 150 48 ' + y + ' 100 ' + y);
      wires.append(line);
      workers.set(key, {node, line});
    });
    history.replaceChildren();
    review.events.forEach(([title], index) => {
      const li = element('li', '');
      const button = element('button', '');
      button.type = 'button';
      button.append(element('span', '', pad(index + 1)), title);
      button.addEventListener('click', () => seek(index));
      li.append(button);
      history.append(li);
    });
    range.max = review.events.length;
    find('.trace-source-title').textContent = review.title;
    const link = find('.trace-source a');
    link.setAttribute('href', review.link);
    link.firstChild.textContent = review.label + ' ';
    const track = find('.trace-track');
    track.replaceChildren();
    review.marks.forEach((time, index) => {
      const button = element('button', '', stamp(time));
      button.type = 'button';
      button.title = id === 'clip' ? 'Caption ' + (index + 1) : chapters[index].children[1].textContent;
      button.setAttribute('aria-label', 'Watch ' + button.title + ' at ' + stamp(time));
      button.addEventListener('click', () => {
        pause();
        if (id === 'film') chapters[index].click();
        else {
          const video = document.getElementById('overview-video');
          video.currentTime = time;
          video.scrollIntoView({block: 'center'});
          video.play().catch(() => video.focus());
        }
      });
      track.append(button);
    });
    seek(2);
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.review)));
  range.addEventListener('input', () => seek(Number(range.value) - 1));
  back.addEventListener('click', () => seek(cursor - 1));
  next.addEventListener('click', () => seek(cursor + 1));
  play.addEventListener('click', () => {
    if (timer) return pause();
    if (cursor === review.events.length - 1) seek(0);
    play.textContent = 'Pause';
    root.classList.add('trace-running');
    timer = setInterval(() => render(cursor + 1), 2900);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  select('clip');
})();
