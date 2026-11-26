// Section rail: a tuning scale down the right edge. A major tick per section, minor ticks
// between, and a needle that follows the scroll. Hover a tick to read it, click to jump,
// or drag anywhere on the scale to scrub the page.

export function initRail({ scrollTo } = {}) {
  const sections = [...document.querySelectorAll('main > section[id], main > section[data-section-id]')]
    .map((el) => ({
      el,
      id: el.id || el.dataset.sectionId,
      label: el.id ? el.id[0].toUpperCase() + el.id.slice(1) : 'Top',
    }))
    .filter((s) => s.id);
  if (sections.length < 2) return;

  const rail = document.createElement('nav');
  rail.className = 'rail mono';
  rail.setAttribute('aria-label', 'Sections');
  const scale = document.createElement('div');
  scale.className = 'rail__scale';
  const needle = document.createElement('i');
  needle.className = 'rail__needle';
  needle.setAttribute('aria-hidden', 'true');

  const MINOR = 4; // minor ticks between two sections
  const last = sections.length - 1;
  const majors = sections.map((s, i) => {
    const a = document.createElement('a');
    a.className = 'rail__major';
    a.href = s.id === 'top' ? '#top' : `#${s.id}`;
    a.style.top = `${(i / last) * 100}%`;
    a.innerHTML = '<span class="rail__label"></span>';
    a.firstChild.textContent = `${String(i).padStart(2, '0')} ${s.label}`;
    a.dataset.cursor = s.label;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      go(s.el);
    });
    scale.append(a);
    if (i < last) {
      for (let k = 1; k <= MINOR; k++) {
        const t = document.createElement('i');
        t.className = 'rail__minor';
        t.setAttribute('aria-hidden', 'true');
        t.style.top = `${((i + k / (MINOR + 1)) / last) * 100}%`;
        scale.append(t);
      }
    }
    return a;
  });
  scale.append(needle);
  rail.append(scale);
  document.body.append(rail);

  const go = (target, immediate = false) => {
    if (scrollTo) scrollTo(target, immediate);
    else {
      const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY;
      window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' });
    }
  };

  // scroll position ↔ rail position, piecewise between section tops,
  // so the needle sits on a section's tick exactly when that section starts
  let tops = [];
  const measure = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    tops = sections.map((s, i) => (i === 0 ? 0 : Math.min(s.el.offsetTop, max)));
    tops[last] = Math.min(tops[last], max);
  };
  const toRail = (y) => {
    for (let i = 0; i < last; i++) {
      if (y <= tops[i + 1]) {
        const span = tops[i + 1] - tops[i] || 1;
        return (i + Math.max(0, (y - tops[i]) / span)) / last;
      }
    }
    return 1;
  };
  const toScroll = (p) => {
    const f = Math.min(Math.max(p, 0), 1) * last;
    const i = Math.min(Math.floor(f), last - 1);
    return tops[i] + (f - i) * (tops[i + 1] - tops[i]);
  };

  let active = -1;
  const paint = () => {
    const p = toRail(scrollY);
    needle.style.top = `${p * 100}%`;
    const a = Math.round(p * last);
    if (a !== active) {
      active = a;
      majors.forEach((m, i) => {
        m.classList.toggle('is-active', i === a);
        if (i === a) m.setAttribute('aria-current', 'true');
        else m.removeAttribute('aria-current');
      });
    }
  };

  // drag to scrub
  let scrubbing = false;
  const scrubTo = (e) => {
    const r = scale.getBoundingClientRect();
    go(toScroll((e.clientY - r.top) / r.height), true);
  };
  scale.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    scrubbing = false;
    const startY = e.clientY;
    scale.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (!scrubbing && Math.abs(ev.clientY - startY) < 4) return;
      scrubbing = true;
      rail.classList.add('is-scrubbing');
      scrubTo(ev);
    };
    const up = () => {
      scale.removeEventListener('pointermove', move);
      scale.removeEventListener('pointerup', up);
      scale.removeEventListener('pointercancel', up);
      rail.classList.remove('is-scrubbing');
    };
    scale.addEventListener('pointermove', move);
    scale.addEventListener('pointerup', up);
    scale.addEventListener('pointercancel', up);
  });
  // a drag shouldn't also count as a click on the tick it ended on
  scale.addEventListener('click', (e) => {
    if (scrubbing) {
      e.preventDefault();
      e.stopImmediatePropagation();
      scrubbing = false;
    }
  }, true);

  measure();
  paint();
  let raf = 0;
  const request = () => {
    if (!raf) raf = requestAnimationFrame(() => ((raf = 0), paint()));
  };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => (measure(), request()), { passive: true });
  // layout shifts as fonts, images and the GitHub guide load
  new ResizeObserver(() => (measure(), request())).observe(document.body);
}
