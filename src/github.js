// Everything on the page that comes from GitHub: the programme guide, the commit ticker
// and the LeetCode count. The build writes a snapshot to /github.json (scripts/github.mjs);
// the page then asks the API for fresh push times, once per visit, and keeps the snapshot
// if that fails (rate limit, offline).

import { flap } from './flap.js';

const pad = (n) => String(n).padStart(2, '0');

function ago(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 45) return `${Math.round(s / 86400)}d ago`;
  if (s < 86400 * 365) return `${Math.round(s / (86400 * 30))}mo ago`;
  return `${Math.round(s / (86400 * 365))}y ago`;
}

const clip = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

async function load() {
  const snap = await fetch('/github.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!snap) return null;

  // fresh push times, cached for the session so repeat visits don't spend the rate limit
  const key = 'gh-pushed';
  let fresh = null;
  try {
    fresh = JSON.parse(sessionStorage.getItem(key) || 'null');
  } catch {}
  if (!fresh) {
    fresh = await fetch(`https://api.github.com/users/${snap.user}/repos?per_page=100&sort=pushed`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => list && Object.fromEntries(list.map((r) => [r.name, r.pushed_at])))
      .catch(() => null);
    if (fresh) {
      try {
        sessionStorage.setItem(key, JSON.stringify(fresh));
      } catch {}
    }
  }
  if (fresh) for (const r of snap.repos) r.pushed_at = fresh[r.name] || r.pushed_at;
  snap.repos.sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
  return snap;
}

function renderGuide(list, repos, cases) {
  // featured repos are on the TV: map repo URL → channel index
  const onAir = new Map();
  cases?.items.forEach((it, i) => onAir.set(it.href.replace(/\/$/, '').toLowerCase(), i));

  list.textContent = '';
  for (const r of repos) {
    const ch = onAir.get(r.url.toLowerCase());
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'guide__row';
    a.href = r.url;
    a.target = '_blank';
    a.rel = 'noopener';
    if (ch !== undefined) {
      a.dataset.cursor = 'Tune in';
      a.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let them open the repo
        e.preventDefault();
        cases.go(ch);
        document.querySelector('.stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } else {
      a.dataset.cursor = 'GitHub';
    }

    const cells = [
      ['guide__ch', ch !== undefined ? pad(ch + 1) : '··'],
      ['guide__name', r.name],
      ['guide__desc', r.description || r.lastCommit?.message || ''],
      ['guide__lang', (r.language || '—').replace(' Notebook', '')],
      ['guide__when', ago(r.pushed_at)],
    ];
    for (const [cls, text] of cells) {
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = text;
      a.append(span);
    }
    if (ch !== undefined) {
      const tag = document.createElement('i');
      tag.className = 'guide__air';
      tag.textContent = 'On air';
      a.querySelector('.guide__name').append(tag);
    }
    li.append(a);
    list.append(li);
  }

  // the "pushed X ago" column clacks in like a departure board the first time it's seen
  const whens = [...list.querySelectorAll('.guide__when')];
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    whens.forEach((w, i) => setTimeout(() => flap(w, w.textContent, { from: '' }), i * 70));
  }, { rootMargin: '0px 0px -15% 0px' }).observe(list);
}

function renderTicker(marquee, repos) {
  const track = marquee.querySelector('.marquee__track');
  if (!track) return;
  const recent = repos.filter((r) => r.lastCommit).slice(0, 6);
  if (recent.length < 3) return; // keep the static fallback
  const half = () => {
    const frag = document.createDocumentFragment();
    const live = document.createElement('span');
    live.className = 'marquee__live';
    live.textContent = 'Latest commits';
    frag.append(live);
    for (const r of recent) {
      const s = document.createElement('span');
      s.innerHTML = '<b></b> <small></small> <em></em>';
      s.querySelector('b').textContent = r.name;
      s.querySelector('small').textContent = clip(r.lastCommit.message, 52);
      s.querySelector('em').textContent = ago(r.pushed_at);
      const i = document.createElement('i');
      i.textContent = '✦';
      frag.append(s, i);
    }
    return frag;
  };
  track.textContent = '';
  track.append(half(), half()); // two copies so the loop is seamless
  marquee.classList.add('is-live');
}

export async function initGitHub({ cases } = {}) {
  const data = await load();
  if (!data) return;

  const list = document.querySelector('.js-guide');
  if (list) renderGuide(list, data.repos, cases);

  const marquee = document.querySelector('.js-ticker');
  if (marquee) renderTicker(marquee, data.repos);

  // LeetCode count: an explicit data-lc-solved on the card wins, otherwise the synced repo
  const cp = document.querySelector('.card--cp');
  const n = cp?.dataset.lcSolved || data.leetcodeSolved;
  if (n) {
    const row = cp?.querySelector('.cp__row--lc');
    row?.removeAttribute('hidden');
    const b = cp?.querySelector('.js-lc-solved');
    if (b) b.textContent = n;
    const spec = document.querySelector('.js-lc-specs');
    if (spec) {
      spec.dataset.count = n;
      spec.textContent = n;
    }
  }
}
