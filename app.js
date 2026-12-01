/* Full-screen deck: one slide at a time, keyboard / buttons / swipe. */
(function () {
  'use strict';

  document.documentElement.classList.add('js');
  document.body.classList.add('deck');

  const sections = Array.from(document.querySelectorAll('[data-slide]'));
  if (!sections.length) return;

  sections.forEach((section) => section.classList.add('slide-screen'));

  const dots = document.getElementById('dots');
  const counter = document.getElementById('slideCounter');
  const status = document.getElementById('deckStatus');
  const progressBar = document.getElementById('progressBar');
  const navLinks = Array.from(document.querySelectorAll('.nav a'));
  const prevButton = document.getElementById('prevSlide');
  const nextButton = document.getElementById('nextSlide');
  const fullscreenButton = document.getElementById('fullscreenBtn');
  const hint = document.getElementById('deckHint');
  const header = document.getElementById('siteHeader');
  const main = document.querySelector('main');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const total = sections.length;

  let current = 0;
  let hintHidden = false;
  let wheelLocked = false;

  const pad = (n) => String(n).padStart(2, '0');

  /* Dot navigation ------------------------------------------------------- */
  const dotButtons = sections.map((section, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', section.dataset.title || `Слайд ${index + 1}`);
    button.title = section.dataset.title || `Слайд ${index + 1}`;
    button.addEventListener('click', () => goTo(index));
    if (dots) dots.appendChild(button);
    return button;
  });

  /* Which nav link is active --------------------------------------------- */
  const navTargets = navLinks.map((link) => {
    const id = (link.getAttribute('href') || '').slice(1);
    return sections.findIndex((section) => section.id === id);
  });

  function currentFromHash() {
    const id = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
    if (!id) return 0;
    const element = document.getElementById(id);
    const slide = element && element.closest('[data-slide]');
    return slide ? Math.max(0, sections.indexOf(slide)) : 0;
  }

  function hideHint() {
    if (hintHidden) return;
    hintHidden = true;
    if (hint) hint.classList.add('is-hidden');
  }

  function setActiveNav(index) {
    let active = -1;
    navTargets.forEach((target, i) => {
      if (target >= 0 && target <= index) active = i;
    });
    navLinks.forEach((link, i) => {
      const on = i === active;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function paint(index, updateHash) {
    current = Math.max(0, Math.min(total - 1, index));

    sections.forEach((section, i) => {
      const on = i === current;
      section.classList.toggle('is-current', on);
      section.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) section.scrollTop = 0;
    });

    dotButtons.forEach((button, i) => {
      const on = i === current;
      button.classList.toggle('is-active', on);
      button.setAttribute('aria-current', on ? 'true' : 'false');
    });

    const label = `${pad(current + 1)} / ${pad(total)}`;
    if (counter) counter.textContent = label;
    if (status) status.textContent = label;
    if (progressBar) progressBar.style.width = `${((current + 1) / total) * 100}%`;

    if (prevButton) prevButton.disabled = current === 0;
    if (nextButton) nextButton.disabled = current === total - 1;

    setActiveNav(current);

    if (updateHash) {
      try {
        history.replaceState(null, '', `#${sections[current].id}`);
      } catch (error) {
        /* file:// или ограничения браузера — не критично */
      }
    }
  }

  function goTo(index, options) {
    const opts = options || {};
    const next = Math.max(0, Math.min(total - 1, index));
    if (opts.updateHash === false) paint(next, false);
    else paint(next, true);
    hideHint();
  }

  /* Buttons -------------------------------------------------------------- */
  if (prevButton) prevButton.addEventListener('click', () => goTo(current - 1));
  if (nextButton) nextButton.addEventListener('click', () => goTo(current + 1));

  function toggleFullscreen() {
    const root = document.documentElement;
    if (!document.fullscreenElement) {
      if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }

  if (fullscreenButton) {
    fullscreenButton.addEventListener('click', toggleFullscreen);
  }

  document.addEventListener('fullscreenchange', () => {
    if (!fullscreenButton) return;
    const on = Boolean(document.fullscreenElement);
    fullscreenButton.setAttribute('aria-label', on ? 'Выйти из полноэкранного режима' : 'Полный экран');
  });

  /* Keyboard ------------------------------------------------------------- */
  const nextKeys = new Set(['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Spacebar', 'j', 'J']);
  const prevKeys = new Set(['ArrowLeft', 'ArrowUp', 'PageUp', 'k', 'K']);

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const target = event.target;
    if (target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
      return;
    }

    const key = event.key;

    if (nextKeys.has(key)) {
      event.preventDefault();
      goTo(current + 1);
    } else if (prevKeys.has(key)) {
      event.preventDefault();
      goTo(current - 1);
    } else if (key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (key === 'End') {
      event.preventDefault();
      goTo(total - 1);
    } else if (key === 'f' || key === 'F') {
      event.preventDefault();
      toggleFullscreen();
    }
  });

  /* Anchor links: jump to the slide, then to the inner target ------------- */
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const id = decodeURIComponent((link.getAttribute('href') || '').slice(1));
    if (!id) return;

    const target = document.getElementById(id);
    if (!target) return;

    const slide = target.closest('[data-slide]');
    if (!slide) return;

    event.preventDefault();
    goTo(sections.indexOf(slide));

    if (target !== slide) {
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      }, 90);
    }
  });

  /* Swipe (horizontal) --------------------------------------------------- */
  let touchStart = null;

  if (main) {
    main.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) return;
      touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });

    main.addEventListener('touchend', (event) => {
      if (!touchStart) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      touchStart = null;

      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        goTo(current + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  }

  /* Wheel: scroll inside a slide first, then change slide ---------------- */
  if (main) {
    main.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;

      const slide = sections[current];
      const atTop = slide.scrollTop <= 1;
      const atBottom = slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 2;
      const direction = event.deltaY > 0 ? 1 : -1;

      if ((direction > 0 && !atBottom) || (direction < 0 && !atTop)) return;

      event.preventDefault();
      if (wheelLocked || Math.abs(event.deltaY) < 10) return;

      wheelLocked = true;
      window.setTimeout(() => { wheelLocked = false; }, 700);
      goTo(current + direction);
    }, { passive: false });
  }

  /* Hash links / browser back -------------------------------------------- */
  window.addEventListener('hashchange', () => {
    const index = currentFromHash();
    if (index !== current) paint(index, false);
  });

  /* Init ----------------------------------------------------------------- */
  document.querySelectorAll(
    '.stat-card, .trend-tile, .trend-card, .person-card, .world-card, ' +
    '.anatomy__row, .phase-card, .principles li, .quote-panel'
  ).forEach((node) => node.classList.add('reveal'));

  if (header) header.classList.add('is-scrolled');

  const initialIndex = currentFromHash();
  const initialId = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
  const initialElement = initialId ? document.getElementById(initialId) : null;

  goTo(initialIndex, { updateHash: false });

  if (initialElement && initialElement !== sections[initialIndex]) {
    window.setTimeout(() => {
      initialElement.scrollIntoView({ block: 'center' });
    }, 120);
  }

  window.setTimeout(hideHint, 9000);

  /* Print / PDF ---------------------------------------------------------- */
  const printButton = document.getElementById('printBtn');
  if (printButton) {
    printButton.addEventListener('click', () => window.print());
  }
})();
