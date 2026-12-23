(() => {
  const mode = document.querySelector('.mode');
  const root = document.documentElement;
  let preference;
  try { preference = localStorage.getItem('dk-theme'); } catch {}
  function applyTheme(gallery) {
    const theme = preference || (gallery ? 'dark' : 'light');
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

  let current = -1;
  function update() {
    const center = innerHeight * .5;
    const inWorks = works.getBoundingClientRect().top <= center;
    const inAbout = about.getBoundingClientRect().top <= center;
    const index = inAbout ? 2 : inWorks ? 1 : 0;
    const active = panels.findLastIndex(panel => panel.getBoundingClientRect().top <= center);
    if (index !== current) {
      current = index;
      nav.forEach((link, i) => {
        if (i === index) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      document.body.classList.toggle('in-gallery', index === 1);
      open.hidden = index !== 1;
      applyTheme(index === 1);
    }
    sublinks.forEach((link, i) => {
      if (index === 1 && i + 1 === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    document.body.classList.toggle('past-intro', scrollY > intro.offsetHeight * .16);
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; update(); });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', update);
  window.addEventListener('resize', schedule);
  update();

  // A single wheel detent is shorter than the browser's snap-back threshold.
  // Treat a wheel burst as one chapter, keeping native touch and About scrolling.
  const chapters = [intro, ...panels, about];
  let delta = 0, lastWheel = 0, locked = false;
  window.addEventListener('wheel', event => {
    if (catalogue.open || event.ctrlKey || event.shiftKey || !event.cancelable ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const now = performance.now();
    if (now - lastWheel > 180 || event.deltaY * delta < 0) {
      delta = 0;
      locked = false;
    }
    lastWheel = now;
    if (locked) {
      event.preventDefault();
      return;
    }
    const active = chapters.findLastIndex(el => el.getBoundingClientRect().top <= innerHeight * .5);
    const section = chapters[active];
    const dir = Math.sign(event.deltaY);
    const next = chapters[active + dir];
    if (!section || !next) return;
    const rect = section.getBoundingClientRect();
    if (rect.height > innerHeight + 2 && (dir > 0 ? rect.bottom > innerHeight + 2 : rect.top < -2)) return;
    event.preventDefault();
    delta += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(delta) < 32) return;
    locked = true;
    next.scrollIntoView({block:'start'});
  }, { passive: false });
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
})();

