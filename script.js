const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');

if (menu && nav) {
  const mobileLayout = matchMedia('(max-width: 650px)');
  const setMenuOpen = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };

  menu.addEventListener('click', () => setMenuOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenuOpen(false);
  });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenuOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenuOpen(false);
      menu.focus();
    }
  });
  mobileLayout.addEventListener('change', () => setMenuOpen(false));
}

const workList = document.querySelector('#work-entry-list');
if (workList && typeof portfolioProjects !== 'undefined') {
  workList.innerHTML = portfolioProjects.map(project => `
    <a class="work-entry-item" href="${project.id}.html" aria-labelledby="work-${project.id}" aria-describedby="summary-${project.id}">
      <div class="project-preview preview-${project.id}">
        ${project.preview.map(image => `<img src="${image.src}" alt="${image.alt}" loading="lazy" decoding="async">`).join('')}
      </div>
      <div class="project-copy">
        <p class="project-label">${project.label}</p>
        <h3 class="project-title" id="work-${project.id}">${project.title} <span class="circle-arrow" aria-hidden="true">↗</span></h3>
        <p class="project-description" id="summary-${project.id}">${project.description}</p>
      </div>
    </a>
  `).join('');
}

const revealTargets = document.querySelectorAll(
  '.section-heading > div, .work-entry-item, .profile-layout > div, .direction-grid article, .case-section > h2'
);

if (revealTargets.length && 'IntersectionObserver' in window) {
  const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
  const revealObserver = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;

      revealObserver.unobserve(target);
      if (motionAllowed.matches) target.classList.add('reveal-in-view');
    }
  }, { rootMargin: '0px 0px -5% 0px' });

  revealTargets.forEach(target => {
    if (target.getBoundingClientRect().top >= window.innerHeight) revealObserver.observe(target);
  });
}

const lightbox = document.querySelector('.lightbox');
if (lightbox && typeof lightbox.showModal === 'function') {
  const preview = lightbox.querySelector('img');
  let opener;

  document.querySelectorAll('.case-gallery img').forEach(image => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'image-zoom';
    button.setAttribute('aria-label', `放大图片：${image.alt}`);
    image.replaceWith(button);
    button.append(image);
    button.addEventListener('click', () => {
      opener = button;
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      lightbox.showModal();
    });
  });

  lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    preview.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });
}

const projectLinks = [...document.querySelectorAll('.project-dock a')];
if (projectLinks.length > 1) {
  const activeIndex = projectLinks.findIndex(link => link.hasAttribute('aria-current'));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        lightbox?.open || event.target.closest?.('a, button, input, textarea, select, [contenteditable]')) return;

    const steps = { '[': -1, ']': 1, ArrowLeft: -1, ArrowRight: 1 };
    const step = steps[event.key];
    if (step !== 1 && step !== -1) return;

    const nextIndex = (activeIndex + step + projectLinks.length) % projectLinks.length;
    window.location.assign(projectLinks[nextIndex].href);
  });
}

const rail = document.querySelector('.case-rail');
if (rail) {
  const header = document.querySelector('.site-header');
  const chapters = [...rail.querySelectorAll('[data-spy]')].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  })).filter(chapter => chapter.section);

  const updateChapter = () => {
    const compact = matchMedia('(max-width: 900px)').matches;
    const offset = header.offsetHeight + (compact ? rail.offsetHeight : 0) + 88;
    const visible = chapters.filter(({ section }) => section.getBoundingClientRect().top <= offset);
    const atBottom = window.scrollY > 0 &&
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const current = atBottom ? chapters.at(-1) : visible.at(-1);

    chapters.forEach(chapter => {
      if (chapter === current) {
        chapter.link.setAttribute('aria-current', 'location');
      } else {
        chapter.link.removeAttribute('aria-current');
      }
    });
  };

  let animationFrame = 0;
  const scheduleChapterUpdate = () => {
    if (animationFrame) return;
    animationFrame = requestAnimationFrame(() => {
      animationFrame = 0;
      updateChapter();
    });
  };
  window.addEventListener('scroll', scheduleChapterUpdate, { passive: true });
  window.addEventListener('resize', scheduleChapterUpdate);
  window.addEventListener('load', scheduleChapterUpdate, { once: true });
  if ('ResizeObserver' in window) {
    const layoutObserver = new ResizeObserver(scheduleChapterUpdate);
    layoutObserver.observe(document.querySelector('.case-study'));
  }
  updateChapter();
}
