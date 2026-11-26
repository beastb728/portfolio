// Split-flap lettering, like a departure board. Each tile flips through the character
// set only as far as its new letter, and starts a beat after its left neighbour.
// Monospace text only (the tiles keep the width of one character).

const CHARS = ' 0123456789abcdefghijklmnopqrstuvwxyz/·-:';
const STEP = 42; // ms per flip
const LAG = 55; // ms between neighbouring tiles
const MAX_STEPS = 7; // a long way round starts closer, so nothing takes forever

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const runs = new WeakMap();

function tilesFor(el, n) {
  let tiles = [...el.querySelectorAll(':scope > .flap')];
  if (!tiles.length) {
    // first use: turn the existing text into tiles
    const old = el.textContent;
    el.textContent = '';
    for (const ch of old) {
      const t = document.createElement('span');
      t.className = 'flap';
      t.textContent = ch;
      el.append(t);
    }
    tiles = [...el.children];
  }
  while (tiles.length < n) {
    const t = document.createElement('span');
    t.className = 'flap';
    t.textContent = ' ';
    el.append(t);
    tiles.push(t);
  }
  while (tiles.length > n) tiles.pop().remove();
  return tiles;
}

const idx = (c) => {
  const i = CHARS.indexOf(c.toLowerCase());
  return i < 0 ? 0 : i;
};

export function flap(el, text, { from } = {}) {
  if (!el) return;
  text = String(text);
  el.setAttribute('aria-label', text);
  const tiles = tilesFor(el, text.length);
  tiles.forEach((t) => t.setAttribute('aria-hidden', 'true'));
  if (from !== undefined) tiles.forEach((t, i) => (t.textContent = from[i] ?? ' '));

  const prev = runs.get(el);
  if (prev) prev.forEach(clearTimeout);
  const timers = [];
  runs.set(el, timers);

  if (reduce.matches) {
    tiles.forEach((t, i) => (t.textContent = text[i]));
    return;
  }

  tiles.forEach((tile, i) => {
    const want = text[i];
    const have = tile.textContent || ' ';
    if (have === want) return;

    // the characters this tile shows on its way to the new one
    const path = [];
    const a = idx(have);
    const b = idx(want);
    if (CHARS.includes(want.toLowerCase()) && a !== b) {
      let k = a;
      while (k !== b) {
        k = (k + 1) % CHARS.length;
        path.push(CHARS[k]);
      }
    }
    const keepCase = (c) => (want === want.toUpperCase() ? c.toUpperCase() : c);
    const steps = path.slice(-MAX_STEPS).map(keepCase);
    if (!steps.length || steps[steps.length - 1] !== want) steps.push(want);

    steps.forEach((ch, s) => {
      timers.push(
        setTimeout(() => {
          tile.textContent = ch;
          tile.classList.remove('is-flipping');
          void tile.offsetWidth; // restart the CSS flip
          tile.classList.add('is-flipping');
        }, i * LAG + s * STEP),
      );
    });
  });
}
