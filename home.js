// Shared by the text layout and the fixed particle canvas.
const homeScroll = {position: 0, night: 0, flight: null};
(() => {
  const mode = document.querySelector('.mode');
  const root = document.documentElement;
  let preference;
  try { preference = localStorage.getItem('dk-theme'); } catch {}
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => n*n*(3-2*n);
  function applyTheme(gallery = 0) {
    const shade = preference ? Number(preference === 'dark') : smooth(clamp((gallery-.18)/.46));
    const theme = shade >= .5 ? 'dark' : 'light';
    homeScroll.night = shade;
    root.style.setProperty('--night', shade.toFixed(4));
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
    mode.setAttribute('aria-checked', String(theme === 'dark'));
  }
  mode.hidden = false;
  mode.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    try { localStorage.setItem('dk-theme', preference); } catch {}
  });

  const nav = [...document.querySelectorAll('.index-nav > a')];
  const intro = document.querySelector('.intro');
  const works = document.querySelector('#works');
  const about = document.querySelector('#about');
  const title = document.querySelector('#works-title sup');
  title.textContent = String(portfolioProjects.length).padStart(2, '0');
  const catalogue = document.querySelector('.catalogue');
  const open = document.querySelector('.open-archive');
  catalogue.close();
  open.addEventListener('click', () => {
    catalogue.showModal();
    catalogue.scrollTop = 0;
    catalogue.querySelector('.close-archive').focus({preventScroll:true});
  });
  catalogue.querySelector('.close-archive').addEventListener('click', () => catalogue.close());
  catalogue.addEventListener('click', event => {
    if (event.target === catalogue) catalogue.close();
  });
  const submenu = document.querySelector('.case-index');
  const panels = [works.querySelector('.walkway')];
  const sublinks = portfolioProjects.map((project, index) => {
    const panel = document.createElement('article');
    panel.id = 'work-' + project.id + '-panel';
    panel.className = 'walkway';
    panel.dataset.project = project.id;
    panel.innerHTML = `
      <div class="identity"><strong>${project.label}</strong><p>邓康杰</p></div>
      <div class="edition"><strong>0${index + 1} / 0${portfolioProjects.length}</strong><p>精选作品</p></div>
      <a class="case-door" href="${project.id}.html">
        <h2>${project.title} <span aria-hidden="true">→</span></h2>
        <p>${project.description}</p>
      </a>`;
    works.append(panel);
    panels.push(panel);
    const link = document.createElement('a');
    link.href = '#' + panel.id;
    link.textContent = project.title.split(' ')[0];
    submenu.append(link);
    return link;
  });

  const sections = [intro, ...panels, about];
  const easeWheel = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stacked = matchMedia('(max-width: 740px)');
  const slot = about.querySelector('.pal-slot');
  const pal = slot.querySelector('.pal');
  const lines = [...about.querySelectorAll('.bio h2, .bio p, #direction, #contact')];
  const ramp = (x, start, end) => smooth(clamp((x-start)/(end-start)));
  let entrance = 0;

  function showAbout(progress, elapsed, scrolling) {
    // Keep the original layout box in place while the character takes a curved
    // path from the centre. A quick flick still gets a full jump and landing.
    const target = clamp((progress-.46)/.54);
    const animate = !reduced.matches && scrolling && progress < 1.18;
    const next = animate && target > entrance ? Math.min(target, entrance + elapsed/920) : target;
    if (next < target) schedule();
    if (next === entrance && (next === 0 || next === 1) && current !== -1) return;
    entrance = next;
    const flying = entrance > 0 && entrance < 1 && !reduced.matches;
    const box = flying && slot.getBoundingClientRect();
    about.inert = entrance < .5;
    about.classList.toggle('arriving', flying);
    homeScroll.flight = null;
    if (flying) {
      const rise = ramp(entrance, 0, .31);
      const land = ramp(entrance, .36, stacked.matches ? .73 : .92);
      const arc = Math.sin(land*Math.PI);
      const jump = Math.sin(rise*Math.PI);
      const x = (box.left + box.width/2 - document.documentElement.clientWidth/2)*land;
      const y = (box.top + box.height/2 - innerHeight/2)*land +
        Math.min(95,innerHeight*.12)*(1-rise-.46*jump-(stacked.matches ? 0 : .53)*arc);
      const scale = (.28 + .86*rise + .14*jump - .14*land);
      const angle = -15*(1-rise) + 7*jump + 6*arc;
      pal.style.setProperty('--width', box.width+'px');
      pal.style.setProperty('--pose', `translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${scale})`);
      homeScroll.flight = { x, y, radius: box.width*.61*(1.14-.14*land) };
    }
    pal.style.opacity = ramp(entrance,0,.17);
    lines.forEach((line,i) => {
      const amount = stacked.matches
        ? ramp(entrance,.58+i*.056,.77+i*.056)
        : ramp(entrance,.49+i*.064,.74+i*.064);
      line.style.opacity = amount;
      line.style.translate = reduced.matches || amount === 1 ? '' : `0 ${(1-amount)*22}px`;
    });
  }

  let current = -1, previousTime = 0;
  function update(scrolling = false) {
    const tops = sections.map(el => el.getBoundingClientRect().top);
    const last = tops.length - 1;
    // Measure actual section lengths so mobile browser chrome and short screens
    // do not change the point at which the next caption takes over.
    const start = Math.max(0, tops.findLastIndex(top => top <= 0));
    const target = start === last ? last : start + clamp(-tops[start]/(tops[start+1]-tops[start]));
    // Interpolate the visual progress of coarse wheel steps only. Never
    // change the browser's scroll position or delay a restored deep link.
    const now = performance.now();
    const gap = target - homeScroll.position;
    let pos = target;
    if (scrolling && easeWheel.matches && Math.abs(gap) > .001 && Math.abs(gap) < .45) {
      const elapsed = Math.min(24, now-previousTime);
      pos -= gap*Math.exp(-elapsed/42);
      schedule();
    }
    const elapsed = Math.min(50, now-previousTime);
    previousTime = now;
    homeScroll.position = pos;
    const active = Math.round(pos) - 1;
    const index = active < 0 ? 0 : active === panels.length ? 2 : 1;
    applyTheme(Math.min(pos, last-pos));
    intro.style.opacity = 1 - smooth(clamp((pos-.08)/.28));
    intro.inert = pos >= .36;
    showAbout(pos-last+1 + Math.max(0,-tops[last])/innerHeight, elapsed, scrolling);
    panels.forEach((panel, i) => {
      const distance = pos - (i+1);
      const edge = Math.abs(distance);
      const hidden = edge >= .5;
      if (hidden && panel.inert) return;
      panel.inert = hidden;
      const heading = 1-ramp(edge,.31,.49);
      const detail = 1-ramp(edge,.245,.435);
      panel.style.setProperty('--heading', heading);
      panel.style.setProperty('--detail', detail);
      panel.style.setProperty('--direction', distance > 0 ? -1 : 1);
      panel.style.setProperty('--veil', ramp(edge,.1,.28));
    });
    if (index !== current) {
      current = index;
      nav.forEach((link, i) => {
        if (i === index) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      document.body.classList.toggle('in-gallery', index === 1);
      open.hidden = index !== 1;
    }
    sublinks.forEach((link, i) => {
      if (index === 1 && i + 1 === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    document.body.classList.toggle('past-intro', pos > .16);
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; update(true); });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', () => update());
  window.addEventListener('resize', schedule);
  reduced.addEventListener('change', () => update());

  // Preserve the selected directory view on return from a case, including hash links.
  const buttons = document.querySelectorAll('.view-controls button');
  try {
    const layout = history.state?.workView || sessionStorage.getItem('dk-layout');
    if (layout === 'list') document.querySelector('[data-layout="list"]').click();
  } catch {}
  buttons.forEach(button => button.addEventListener('click', () => {
    try { sessionStorage.setItem('dk-layout', button.dataset.layout); } catch {}
  }));

  // Draw a stippled arrow with the same rhythm as the mark.
  const arrow = document.querySelector('.down svg');
  const dots = document.createDocumentFragment();
  for (let i = 0; i < 230; i++) {
    const t = Math.random();
    const stem = i < 134;
    const dot = document.createElementNS(arrow.namespaceURI, 'circle');
    dot.setAttribute('cx', 15 + (stem ? 0 : (i % 2 ? 10 : -10) * t) + Math.random() * 3 - 1.5);
    dot.setAttribute('cy', (stem ? 4 + 45 * t : 49 - 14 * t) + Math.random() * 2 - 1);
    dot.setAttribute('r', .35 + Math.random() * .49);
    dots.append(dot);
  }
  arrow.setAttribute('stroke', 'none');
  arrow.setAttribute('fill', 'currentColor');
  arrow.replaceChildren(dots);
  panels.forEach((panel, i) => {
    const next = document.querySelector('.down').cloneNode(true);
    next.href = '#' + (panels[i+1]?.id || 'about');
    next.setAttribute('aria-label', '前往' + (portfolioProjects[i]?.title || '关于我'));
    panel.append(next);
  });
  // Only the section anchors scroll. Fixed content stays on the compositor
  // even when a wheel or scrollbar event arrives between animation frames.
  for (const section of [intro, ...panels]) {
    const face = document.createElement('div');
    face.className = 'scene-face';
    face.append(...section.children);
    section.append(face);
  }
  update();
})();

