// Command menu: press / (or Ctrl/Cmd+K) anywhere. Terminal-styled, keyboard first.

const EMAIL = '515.ishaansingh@gmail.com';

export function initPalette({ cases } = {}) {
  const dlg = document.querySelector('.palette');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const input = dlg.querySelector('.palette__input');
  const list = dlg.querySelector('.palette__list');

  const scrollTo = (sel) => () => document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth' });
  const open = (url) => () => window.open(url, '_blank', 'noopener');

  const commands = [
    { name: 'work', hint: 'Selected work', run: scrollTo('#work') },
    { name: 'about', hint: "Who's behind the screen", run: scrollTo('#about') },
    { name: 'journey', hint: 'The path so far', run: scrollTo('#journey') },
    { name: 'notes', hint: 'How it works, in writing', run: scrollTo('#notes') },
    { name: 'contact', hint: "Let's talk", run: scrollTo('#contact') },
    ...(cases?.items || []).map((it, i) => ({
      name: `tune ${it.title.toLowerCase()}`,
      hint: `Channel ${String(i + 1).padStart(2, '0')} on the TV`,
      run: () => {
        cases.go(i);
        document.querySelector('.stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    })),
    { name: 'guide', hint: 'Hidden channel 00', run: () => { cases?.go(-1); scrollTo('.stage')(); } },
    { name: 'resume', hint: 'Open the PDF', run: open('/resume.pdf') },
    { name: 'email', hint: EMAIL, run: () => (location.href = `mailto:${EMAIL}`) },
    {
      name: 'copy email',
      hint: 'To the clipboard',
      run: () => navigator.clipboard?.writeText(EMAIL).catch(() => {}),
    },
    { name: 'github', hint: 'github.com/beastb728', run: open('https://github.com/beastb728') },
    { name: 'linkedin', hint: 'in/ishaansingh728', run: open('https://www.linkedin.com/in/ishaansingh728/') },
    { name: 'codeforces', hint: 'specialcoin', run: open('https://codeforces.com/profile/specialcoin') },
    { name: 'whoami', hint: 'AI / ML & software engineer, LNMIIT 2028', run: scrollTo('#about') },
  ];

  let shown = commands;
  let sel = 0;

  const score = (name, q) => {
    if (!q) return 1;
    if (name.startsWith(q)) return 3;
    if (name.split(' ').some((w) => w.startsWith(q))) return 2;
    // loose subsequence match: "rsm" finds "resume"
    let i = 0;
    for (const c of name) if (c === q[i]) i++;
    return i === q.length ? 1 : 0;
  };

  function render() {
    const q = input.value.trim().toLowerCase();
    shown = commands
      .map((c) => ({ c, s: score(c.name, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.c);
    sel = Math.min(sel, Math.max(shown.length - 1, 0));
    list.textContent = '';
    if (!shown.length) {
      const li = document.createElement('li');
      li.className = 'palette__none mono';
      li.textContent = `command not found: ${q}`;
      list.append(li);
      return;
    }
    shown.forEach((c, i) => {
      const li = document.createElement('li');
      li.role = 'option';
      li.id = `pal-${i}`;
      li.className = 'palette__item';
      li.setAttribute('aria-selected', String(i === sel));
      li.innerHTML = '<span class="palette__name mono"></span><span class="palette__hint"></span>';
      li.firstChild.textContent = c.name;
      li.lastChild.textContent = c.hint;
      li.addEventListener('pointermove', () => {
        if (sel !== i) {
          sel = i;
          mark();
        }
      });
      li.addEventListener('click', () => run(i));
      list.append(li);
    });
    input.setAttribute('aria-activedescendant', `pal-${sel}`);
  }

  function mark() {
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === sel)));
    input.setAttribute('aria-activedescendant', `pal-${sel}`);
    list.children[sel]?.scrollIntoView({ block: 'nearest' });
  }

  function run(i) {
    const c = shown[i];
    dlg.close();
    c?.run();
  }

  function show() {
    if (dlg.open) return;
    input.value = '';
    sel = 0;
    render();
    dlg.showModal();
    input.focus();
  }

  input.addEventListener('input', () => {
    sel = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      sel = (sel + 1) % Math.max(shown.length, 1);
      mark();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      sel = (sel - 1 + shown.length) % Math.max(shown.length, 1);
      mark();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(sel);
    }
  });
  // click on the backdrop closes
  dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());

  window.addEventListener('keydown', (e) => {
    if (dlg.open) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const k = e.key.toLowerCase();
    if ((k === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) || (k === 'k' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      show();
    }
  });
  document.querySelectorAll('.js-menu-open').forEach((b) => b.addEventListener('click', show));

  return { open: show, isOpen: () => dlg.open };
}
