/* Web presentation: navigation, progress, reveal, keyboard, print. */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const sections = Array.from(document.querySelectorAll('[data-slide]'));
  const dots = document.getElementById('dots');
  const counter = document.getElementById('slideCounter');
  const progressBar = document.getElementById('progressBar');
  const navLinks = Array.from(document.querySelectorAll('.nav a'));
  const header = document.getElementById('siteHeader');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior = reduceMotion ? 'auto' : 'smooth';

  const pad = (n) => String(n).padStart(2, '0');

  /* Dot navigation ------------------------------------------------------- */
  const dotButtons = sections.map((section, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', section.dataset.title || `Экран ${index + 1}`);
    button.title = section.dataset.title || `Экран ${index + 1}`;
    button.addEventListener('click', () => {
      section.scrollIntoView({ behavior, block: 'start' });
    });
    dots.appendChild(button);
    return button;
  });

  const navTargets = navLinks.map((link) => {
    const id = (link.getAttribute('href') || '').slice(1);
    return sections.findIndex((section) => section.id === id);
  });

  let activeIndex = -1;

  function setActive(index) {
    if (index === activeIndex) return;
    activeIndex = index;

    dotButtons.forEach((button, i) => {
      const on = i === index;
      button.classList.toggle('is-active', on);
      button.setAttribute('aria-current', on ? 'true' : 'false');
    });

    counter.textContent = `${pad(index + 1)} / ${pad(sections.length)}`;

    navLinks.forEach((link, i) => {
      const start = navTargets[i];
      const end = i + 1 < navTargets.length ? navTargets[i + 1] : sections.length;
      const on = start >= 0 && index >= start && index < end;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function currentIndex() {
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    if (atBottom) return sections.length - 1;

    const probe = window.scrollY + window.innerHeight * 0.38;
    let index = 0;
    for (let i = 0; i < sections.length; i += 1) {
      if (sections[i].offsetTop <= probe) index = i;
    }
    return index;
  }

  /* Progress ------------------------------------------------------------- */
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      setActive(currentIndex());
      updateProgress();
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* Reveal --------------------------------------------------------------- */
  document.querySelectorAll(
    '.stat-card, .trend-tile, .trend-card, .person-card, .world-card, ' +
    '.anatomy__row, .phase-card, .principles li, .quote-panel'
  ).forEach((node) => node.classList.add('reveal'));

  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    document.querySelectorAll('.reveal').forEach((node) => revealer.observe(node));
  } else {
    document.querySelectorAll('.reveal').forEach((node) => node.classList.add('is-in'));
  }

  /* Keyboard navigation -------------------------------------------------- */
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
      return;
    }

    const key = event.key;
    const next = ['ArrowDown', 'PageDown', 'j', 'J'].includes(key);
    const prev = ['ArrowUp', 'PageUp', 'k', 'K'].includes(key);

    if (next || prev) {
      event.preventDefault();
      const index = currentIndex();
      const destination = Math.max(0, Math.min(sections.length - 1, index + (next ? 1 : -1)));
      sections[destination].scrollIntoView({ behavior, block: 'start' });
      return;
    }

    if (key === 'Home') {
      event.preventDefault();
      sections[0].scrollIntoView({ behavior, block: 'start' });
    } else if (key === 'End') {
      event.preventDefault();
      sections[sections.length - 1].scrollIntoView({ behavior, block: 'start' });
    }
  });

  /* Print / PDF ---------------------------------------------------------- */
  const printButton = document.getElementById('printBtn');
  if (printButton) {
    printButton.addEventListener('click', () => window.print());
  }
})();
