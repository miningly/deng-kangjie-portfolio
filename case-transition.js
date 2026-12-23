(() => {
  const key = 'dk-case-wave';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = {
    shiji:  ['#102f31', '#daf1e5', '#38b6ae', '#8cead8', '#ff975a'],
    bounce: ['#37200e', '#fff0c2', '#ffa21a', '#ffdf62', '#f86a38'],
    movie:  ['#361522', '#ffe2cf', '#d7324b', '#ffbf84', '#ff684d'],
    icons:  ['#16282f', '#dff5ee', '#54c7ba', '#adaaff', '#f5c480']
  };

  // Ripple, running track, tilted film strip and rounded icon outline.
  const contours = {
    shiji: (x,y,a) => Math.hypot(x, y*1.2) * (1 + .05*Math.sin(5*a + x*.012) + .025*Math.cos(9*a)),
    bounce: (x,y,a) => Math.hypot(x, y*1.32) * (1 + .035*Math.cos(4*a)),
    movie: (x,y) => Math.hypot(x, (y + x*.19 + 16*Math.sin(x*.009))*1.8),
    icons: (x,y) => Math.sqrt(Math.sqrt(x**4 + y**4))
  };

  // Use identical points on both documents. Only the click coordinates and
  // project need to cross the navigation, even when opened from disk.
  function makeWave({ id, x, y, light }, arriving) {
    const w = innerWidth, h = innerHeight;
    const ox = x*w, oy = y*h;
    const palette = colors[id];
    const paper = palette[light ? 1 : 0];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'case-wave';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100%;z-index:9999;pointer-events:none';
    ctx.scale(scale, scale);
    let seed = 217;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const step = Math.max(w < 740 ? 5 : 7, Math.sqrt(w*h/19000));
    const points = [];
    let maxDelay = 0;
    for (let row = 0; row*step < h+step; row++) {
      for (let col = 0; col*step < w+step; col++) {
        const px = (col + (random()-.5)*.26)*step;
        const py = (row + (random()-.5)*.26)*step;
        const dx = px-ox, dy = py-oy;
        const angle = Math.atan2(dy,dx);
        const delay = contours[id](dx,dy,angle) + random()*step*9;
        maxDelay = Math.max(maxDelay, delay);
        points.push({px, py, delay, dx: Math.cos(angle), dy: Math.sin(angle),
          tint: palette[2 + Math.floor(random()*3)], grain: random(), drift: random()-.5});
      }
    }
    (document.querySelector('dialog[open]') || document.body).append(canvas);

    function draw(progress, reveal) {
      ctx.clearRect(0,0,w,h);
      const front = progress*1.31;
      // The settled particles overlap into an opaque sheet. Near its moving
      // edge they break up into individual points following a short curved arc.
      ctx.fillStyle = paper;
      for (const p of points) {
        const phase = (front - p.delay/maxDelay)/.31;
        const coverage = reveal ? 1-phase : phase;
        p.coverage = coverage;
        if (coverage <= 0) continue;
        if (coverage >= 1) {
          ctx.fillRect(p.px-step*.75, p.py-step*.75, step*1.5, step*1.5);
        } else {
          const radius = coverage*coverage*step;
          ctx.beginPath();
          ctx.arc(p.px, p.py, radius, 0, Math.PI*2);
          ctx.fill();
        }
      }
      for (const p of points) {
        if (p.coverage <= 0) continue;
        const c = Math.min(1, p.coverage);
        const flare = 4*c*(1-c);
        const size = (p.grain < .42 ? .12 : 0)*c + flare*(.1 + p.grain*.32);
        if (!size) continue;
        const travel = (reveal ? 1 : -1)*(1-c)*step*6;
        const jitter = p.drift*step;
        const px = p.px + p.dx*travel - p.dy*jitter*(1 + flare*4);
        const py = p.py + p.dy*travel + p.dx*jitter*(1 + flare*4);
        ctx.globalAlpha = .35 + .65*flare;
        ctx.fillStyle = p.tint;
        ctx.beginPath();
        ctx.arc(px, py, size*step, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // Fixed canvases stop at the reserved scrollbar gutter on desktop.
    let gutter;
    if (!home && document.body.clientWidth < w && document.documentElement.animate) {
      const page = getComputedStyle(document.body).backgroundColor;
      gutter = document.documentElement.animate(
        {backgroundColor: arriving ? [paper, page] : [page, paper]},
        {duration: 190, delay: arriving ? (1-x)*330 : x*210, fill: 'both'}
      );
    }
    return { canvas, draw, gutter };
  }

  const home = document.body.classList.contains('home-page');
  const project = Object.keys(colors).find(id => document.body.classList.contains(id + '-page'));
  let frame, timer, wave, leaving = false;
  let previousLight;

  function homeIsLight(hash) {
    let theme;
    try { theme = localStorage.getItem('dk-theme'); } catch {}
    return theme ? theme === 'light' : hash !== '#works';
  }

  function remember(entry) {
    try { sessionStorage.setItem(key, JSON.stringify({...entry, time: Date.now()})); } catch {}
  }
  function cleanup() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    wave?.canvas.remove();
    wave?.gutter?.cancel();
    wave = null;
    leaving = false;
  }
  window.addEventListener('pagehide', () => {
    // Let native Back restore the exact scroll position, including cached pages.
    if (project && !leaving && !reduced.matches) {
      remember({id: project, home: true, history: true, x: .5, y: .5,
        light: previousLight ?? homeIsLight('#works')});
    }
    cleanup();
  });
  function play(reveal, done, inward = false) {
    let start;
    function tick(now) {
      if (!wave) return;
      start ??= now;
      const t = Math.min(1, (now-start)/(reveal ? 590 : 430));
      if (reduced.matches) return done();
      const progress = 1-(1-t)**1.35;
      if (inward) wave.draw(1-progress, true);
      else wave.draw(progress, reveal);
      if (t < 1) frame = requestAnimationFrame(tick);
      else done();
    }
    frame = requestAnimationFrame(tick);
  }

  document.addEventListener('click', event => {
    const link = event.target.closest(home
      ? '.case-door, .shape-caption a, .work-entry-item'
      : 'a[href="index.html"], a[href^="index.html#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.target || link.hasAttribute('download') || reduced.matches) return;
    const id = home ? link.getAttribute('href').replace(/\.html$/, '') : project;
    if (!Object.hasOwn(colors,id)) return;
    if (leaving) return event.preventDefault();
    if (wave) cleanup();
    const rect = link.getBoundingClientRect();
    const entry = {
      id, home: !home,
      light: home ? document.documentElement.dataset.theme !== 'dark' : homeIsLight(link.hash),
      x: (event.detail ? event.clientX : rect.left+rect.width/2)/innerWidth,
      y: (event.detail ? event.clientY : rect.top+rect.height/2)/innerHeight
    };
    wave = makeWave(entry, false);
    leaving = true;
    event.preventDefault();
    play(false, () => {
      remember(entry);
      location.assign(link.href);
      timer = setTimeout(cleanup, 4000);
    }, !home);
  });

  function arrive(restored) {
    let entry;
    try {
      entry = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    } catch { return; }
    const type = restored ? 'back_forward' : performance.getEntriesByType('navigation')[0]?.type;
    if (!entry || entry.home !== home || reduced.matches || !Object.hasOwn(colors,entry.id) ||
        (!home && entry.id !== project) || Date.now()-entry.time > 5000 ||
        type !== (entry.history ? 'back_forward' : 'navigate')) return;
    if (!home) previousLight = entry.light;
    wave = makeWave(entry, true);
    wave.draw(0, true);
    if (home && !restored) {
      document.addEventListener('DOMContentLoaded', () => {
        if (leaving || !wave) return;
        if (!entry.history && location.hash) {
          document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
        }
        play(true, cleanup);
      }, {once:true});
    } else {
      play(true, cleanup);
    }
  }
  arrive(false);
  window.addEventListener('pageshow', event => { if (event.persisted) arrive(true); });
})();
