// Interaction inspired by Clément Grellier's Codrops gradient carousel.
// The source icons are monochrome, so the card and its two glows share a scene palette.
(() => {
  const sky = document.querySelector('.icon-sky');
  const carousel = document.querySelector('.icon-carousel');
  const track = carousel.querySelector('.icon-track');
  const status = carousel.querySelector('[role="status"]');
  const steps = carousel.querySelector('.icon-steps');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rail = document.querySelector('.case-rail');
  new IntersectionObserver(([entry]) => {
    rail.classList.toggle('pinned', !entry.isIntersecting);
  }).observe(document.querySelector('.site-header'));
  const palettes = [
    ['#60d8c3', '#b9efa3'], ['#ffa46c', '#ffe483'], ['#aba1f7', '#f6afd9'],
    ['#77c8f4', '#a2f1df'], ['#999ded', '#c4cafa'], ['#ff9277', '#ffc676'],
    ['#f39bbb', '#ffd78e'], ['#ecc562', '#bddd8e'], ['#87b8ef', '#d4bbff'],
    ['#a3d678', '#8fdac1']
  ];
  // Reuse the gallery's own lightbox buttons and focus restoration.
  const cards = [...track.querySelectorAll('.image-zoom')].map((button, index) => {
    const name = button.querySelector('img').alt.replace(/图标$/, '');
    button.className = 'icon-card';
    button.tabIndex = -1;
    const number = document.createElement('small');
    number.textContent = String(index + 1).padStart(2, '0');
    const label = document.createElement('span');
    label.textContent = name;
    button.append(number, label);
    const [tone, light] = palettes[index % palettes.length];
    button.style.setProperty('--tone', tone);
    const dot = document.createElement('i');
    steps.append(dot);
    return { button, dot, name, tone, light };
  });
  const count = cards.length;
  if (!count) return;
  track.classList.remove('case-gallery');
  carousel.querySelector('.icon-controls').hidden = false;

  // Position is measured in card intervals. Wrapping the offsets keeps resizing
  // and crossing either end continuous without ever cloning a visible slide.
  const wrap = n => (n % count + count) % count;
  const offset = n => wrap(n + count / 2) - count / 2;
  let position = 0;
  let target = 0;
  let active = -1;
  let width, step, half;
  let frame, lastTick, drag, wheelTimer;
  let suppressClick = false;

  function render() {
    const center = wrap(Math.round(position));
    cards.forEach(({ button }, index) => {
      const distance = offset(index - position);
      const x = distance * step;
      const visible = Math.abs(x) < half + width;
      button.hidden = !visible;
      if (!visible) return;
      const angle = Math.max(-1, Math.min(1, x / half));
      const z = -width * .4 * Math.abs(angle);
      const scale = 1 - .13 * Math.abs(angle);
      button.style.transform = `translate3d(calc(-50% + ${x}px), -50%, ${z}px) rotateY(${-angle * 32}deg) scale(${scale})`;
      button.style.zIndex = String(Math.round(width + z));
      button.style.filter = Math.abs(distance) > 1.5 ? `blur(${1.7 * Math.abs(angle)}px)` : 'none';
    });
    if (center === active) return;
    const current = cards[center];
    const followFocus = track.contains(document.activeElement);
    cards.forEach(({ button, dot, name }, index) => {
      const selected = index === center;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-label', (selected ? '放大' : '切换到') + name + '图标');
      if (selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
      dot.classList.toggle('current', selected);
    });
    active = center;
    sky.style.setProperty('--glow', current.tone);
    sky.style.setProperty('--light', current.light);
    if (followFocus) current.button.focus({ preventScroll: true });
  }

  function measure() {
    width = cards[active < 0 ? 0 : active].button.offsetWidth;
    half = track.clientWidth / 2;
    step = width * 1.13;
    render();
  }

  function tick(now) {
    const dt = Math.max(1, now - (lastTick ?? now));
    lastTick = now;
    position += (target - position) * (1 - Math.exp(-dt / 96));
    if (Math.abs(target - position) < .001) {
      position = target = wrap(target);
      frame = null;
    } else {
      frame = requestAnimationFrame(tick);
    }
    render();
    if (!frame) status.textContent = `${cards[active].name}，第 ${active + 1} 个，共 ${count} 个`;
  }

  function moveTo(next) {
    clearTimeout(wheelTimer);
    wheelTimer = null;
    target = Math.round(next);
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      position = target;
      tick(performance.now());
    } else if (!frame) {
      lastTick = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  carousel.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => moveTo(target + Number(button.dataset.step)));
  });
  carousel.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    moveTo(target + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  cards.forEach(({ button }, index) => {
    button.addEventListener('click', event => {
      if (suppressClick && event.detail) {
        event.stopImmediatePropagation();
        return;
      }
      if (index !== active) {
        event.stopImmediatePropagation();
        moveTo(position + offset(index - position));
      } else {
        moveTo(position);
      }
    }, true);
  });

  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (wheelTimer) moveTo(target);
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, time: event.timeStamp, velocity: 0 };
    // Capture on the original button so a tap still generates its native click.
    event.target.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const delta = drag.x - event.clientX;
    if (!suppressClick && Math.abs(delta) < 5) return;
    if (!suppressClick) {
      suppressClick = true;
      track.classList.add('dragging');
      cancelAnimationFrame(frame);
      frame = null;
    }
    const elapsed = Math.max(8, event.timeStamp - drag.time);
    drag.velocity = .6 * drag.velocity + .4 * delta / elapsed;
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    position += delta / step;
    if (!reduced.matches) render();
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    if (suppressClick) {
      const coast = !reduced.matches && event.type === 'pointerup' && event.timeStamp - drag.time < 85;
      const momentum = coast ? Math.max(-2, Math.min(2, drag.velocity * 155 / step)) : 0;
      moveTo(position + momentum);
    }
    drag = null;
    track.classList.remove('dragging');
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => track.addEventListener(type, release));

  // Only use the vertical wheel over an actual card. Leave the surrounding page
  // scrollable, and let touch browsers handle vertical pan and pinch zoom.
  track.addEventListener('wheel', event => {
    if (event.ctrlKey || drag) return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!horizontal && !event.target.closest('.icon-card')) return;
    const delta = (horizontal ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? step : 1);
    if (!delta) return;
    event.preventDefault();
    if (!wheelTimer) target = Math.round(target);
    target += Math.max(-1.4, Math.min(1.4, delta / (horizontal ? step : 110)));
    if (!frame && !reduced.matches) {
      lastTick = performance.now();
      frame = requestAnimationFrame(tick);
    }
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => moveTo(target), 110);
  }, { passive: false });

  measure();
  new ResizeObserver(measure).observe(track);
  reduced.addEventListener('change', () => moveTo(position));
  if (!reduced.matches) {
    cards.forEach(({ button }, index) => {
      if (button.hidden || !button.animate) return;
      button.animate([{ opacity: 0, translate: '0 32px', scale: .92 }, { opacity: 1, translate: '0 0', scale: 1 }],
        { duration: 620, delay: (offset(index) + 3) * 55, easing: 'cubic-bezier(.18,.8,.26,1)', fill: 'backwards' });
    });
  }
})();
