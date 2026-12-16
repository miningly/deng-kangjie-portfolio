const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');

if (menu && nav) {
  const mobileLayout = matchMedia('(max-width: 700px)');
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

const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
const pal = document.querySelector('.pal');
if (pal) {
  const eyes = pal.querySelector('.eyes');
  let reset;
  pal.addEventListener('click', () => {
    clearTimeout(reset);
    pal.classList.add('happy');
    reset = setTimeout(() => pal.classList.remove('happy'), 1100);
  });

  // Keep the pupils within the screen, even near the page edges.
  let frame;
  window.addEventListener('pointermove', event => {
    if (!motionAllowed.matches || event.pointerType !== 'mouse' || frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      const box = pal.getBoundingClientRect();
      if (box.bottom < 0) return;
      const dx = event.clientX - box.left - box.width * .43;
      const dy = event.clientY - box.top - box.height * .39;
      const distance = Math.max(110, Math.hypot(dx, dy));
      eyes.style.translate = (dx / distance * 14) + 'px ' + (dy / distance * 6) + 'px';
    });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => eyes.style.removeProperty('translate'));
}

const workList = document.querySelector('#work-entry-list');

if (workList) {
  workList.innerHTML = portfolioProjects.map(project => `
    <a class="work-entry-item work-${project.id}${project.compact ? ' work-compact' : ' work-feature'}" href="${project.id}.html"
       aria-labelledby="work-${project.id}" aria-describedby="summary-${project.id}">
      <div class="project-preview preview-${project.id}" aria-hidden="true">${project.artwork}</div>
      <div class="project-copy">
        <span class="project-label">${project.label}</span>
        <h3 id="work-${project.id}" class="project-title">
          <span>${project.title}</span>
          ${project.id === 'bounce' ? '<img src="assets/bounce/logo.png" width="1774" height="887" alt="">' : ''}
        </h3>
        <p class="project-description" id="summary-${project.id}">${project.description}</p>
        <span class="project-action" aria-hidden="true">
          <span class="action-label">查看项目</span>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 19 19 5M6 5h13v13"/>
          </svg>
        </span>
      </div>
    </a>
  `).join('');

  const cards = [...workList.querySelectorAll('.work-entry-item')];
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const controls = document.querySelector('.view-controls');
  const viewButtons = controls.querySelectorAll('button');
  const resetArt = card => {
    const art = card.querySelector('.project-preview');
    art.style.removeProperty('--shift-x');
    art.style.removeProperty('--shift-y');
  };
  const setLayout = layout => {
    workList.classList.toggle('list-mode', layout === 'list');
    viewButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.layout === layout));
    });
  };
  controls.hidden = false;
  if (history.state?.workView) setLayout(history.state.workView);

  // Each card enters once per layout. Never hide content while waiting to scroll.
  const animations = new Map();
  const reveal = card => {
    if (!motionAllowed.matches || !card.animate) return;
    const animation = card.animate(
      [{ opacity: .5, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: 400, easing: 'cubic-bezier(.2,.78,.25,1)' }
    );
    animations.set(card, animation);
    animation.onfinish = () => animations.delete(card);
  };
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      reveal(entry.target);
    }
  }) : null;
  const refreshCards = () => {
    observer?.disconnect();
    animations.forEach(animation => animation.cancel());
    animations.clear();
    cards.forEach(card => {
      resetArt(card);
      if (motionAllowed.matches) observer?.observe(card);
    });
  };
  refreshCards();
  motionAllowed.addEventListener('change', refreshCards);
  viewButtons.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const layout = button.dataset.layout;
    setLayout(layout);
    refreshCards();
    history.replaceState({ ...history.state, workView: layout }, '');
  }));

  cards.forEach(card => {
    const art = card.querySelector('.project-preview');
    card.addEventListener('pointermove', event => {
      if (!hover.matches || !motionAllowed.matches || workList.classList.contains('list-mode')) return;
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      art.style.setProperty('--shift-x', (x * 12) + 'px');
      art.style.setProperty('--shift-y', (y * 8) + 'px');
    });
    card.addEventListener('pointerleave', () => resetArt(card));
    card.addEventListener('pointercancel', () => resetArt(card));
  });
}

document.querySelectorAll('[data-art]').forEach(container => {
  const project = portfolioProjects.find(item => item.id === container.dataset.art);
  if (project) container.innerHTML = project.artwork;
});

document.querySelectorAll('.comparison').forEach(group => {
  const controls = group.querySelector('.choice-bar');
  const choices = [...controls.querySelectorAll('button')];
  const slides = group.querySelectorAll('figure');
  const select = index => {
    choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    slides.forEach((slide, i) => { slide.hidden = i !== index; });
  };
  controls.hidden = false;
  choices.forEach((button, index) => button.addEventListener('click', () => select(index)));
  const initial = choices.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  select(initial < 0 ? 0 : initial);
});

const lightbox = document.querySelector('.lightbox');
if (lightbox && typeof lightbox.showModal === 'function') {
  const preview = lightbox.querySelector('img');
  const stage = lightbox.querySelector('.viewer-stage');
  const scale = lightbox.querySelector('.viewer-scale');
  const caption = lightbox.querySelector('.viewer-tools p');
  let opener;

  // Preserve the point under the pointer when switching to the detailed view.
  const setZoom = (zoomed, x = 0.5, y = 0.5) => {
    const fittedWidth = preview.clientWidth;
    stage.classList.toggle('zoomed', zoomed);
    scale.textContent = zoomed ? '适应窗口' : '放大';
    scale.setAttribute('aria-pressed', String(zoomed));
    if (zoomed) {
      const width = Math.max(preview.naturalWidth, fittedWidth * 1.8);
      preview.style.width = width + 'px';
      stage.scrollLeft = stage.scrollWidth * x - stage.clientWidth / 2;
      stage.scrollTop = stage.scrollHeight * y - stage.clientHeight / 2;
    } else {
      preview.style.removeProperty('width');
      stage.scrollTo(0, 0);
    }
  };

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
      caption.textContent = image.alt;
      lightbox.showModal();
      setZoom(false);
    });
  });
  scale.addEventListener('click', () => setZoom(!stage.classList.contains('zoomed')));
  preview.addEventListener('click', event => {
    const bounds = preview.getBoundingClientRect();
    setZoom(!stage.classList.contains('zoomed'),
      (event.clientX - bounds.left) / bounds.width,
      (event.clientY - bounds.top) / bounds.height);
  });
  lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
  stage.addEventListener('click', event => {
    if (event.target === stage) lightbox.close();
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
        lightbox?.open || event.target.closest?.('a, button, input, textarea, select, video, [contenteditable]')) return;

    const steps = { '[': -1, ']': 1, ArrowLeft: -1, ArrowRight: 1 };
    const step = steps[event.key];
    if (step !== 1 && step !== -1) return;

    const nextIndex = (activeIndex + step + projectLinks.length) % projectLinks.length;
    window.location.assign(projectLinks[nextIndex].href);
  });
}

const rail = document.querySelector('.case-rail');
if (rail) {
  const links = [...rail.querySelectorAll('[data-spy]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const progress = rail.querySelector('.reading-progress');
  const updateChapter = () => {
    const start = rail.getBoundingClientRect().bottom + 44;
    const activeIndex = sections.findLastIndex(section => section.getBoundingClientRect().top <= start);
    const scrollRange = document.documentElement.scrollHeight - innerHeight;
    const ratio = scrollRange > 0 ? Math.min(1, Math.max(0, scrollY / scrollRange)) : 0;
    progress.style.transform = `scaleX(${ratio})`;
    links.forEach((link, index) => {
      if (index === (ratio === 1 ? links.length - 1 : activeIndex)) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  let scheduled = false;
  const requestUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      updateChapter();
    });
  };
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('scroll', requestUpdate, { passive: true });
  if ('ResizeObserver' in window) {
    new ResizeObserver(requestUpdate).observe(document.querySelector('.case-study'));
  }
  updateChapter();
}

if ('IntersectionObserver' in window && motionAllowed.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('enter');
      observer.unobserve(target);
    }
  });
  const items = document.querySelectorAll(
    '.profile-layout, .direction-grid, .case-section, .case-insight, .case-footer'
  );
  items.forEach(item => {
    if (item.getBoundingClientRect().top > innerHeight) observer.observe(item);
  });
}
