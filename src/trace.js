// Journey: the rail is an oscilloscope trace. It is drawn down the page as you scroll,
// with a blip just above each milestone, and a milestone lights up the moment the
// beam reaches its node. The trace is rebuilt from the real node positions on resize.

const NS = 'http://www.w3.org/2000/svg';

export function initTrace(timeline) {
  const stones = [...timeline.querySelectorAll('.milestone')];
  if (!stones.length) return;

  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('trace');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs>
      <linearGradient id="trace-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--cobalt-hi)"/>
        <stop offset="1" style="stop-color: var(--lime)"/>
      </linearGradient>
    </defs>
    <path class="trace__ghost"/>
    <path class="trace__beam" stroke="url(#trace-grad)"/>
    <circle class="trace__head" r="3"/>`;
  timeline.prepend(svg);
  timeline.classList.add('has-trace');

  const ghost = svg.querySelector('.trace__ghost');
  const beam = svg.querySelector('.trace__beam');
  const head = svg.querySelector('.trace__head');
  const grad = svg.querySelector('#trace-grad');

  let len = 1;
  let nodeLens = []; // how far along the path each milestone's node sits

  function build() {
    const w = timeline.clientWidth;
    const h = timeline.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    grad.setAttribute('y2', h);

    const tr = timeline.getBoundingClientRect();
    const nodes = stones.map((s) => {
      const r = s.querySelector('.milestone__node').getBoundingClientRect();
      return { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
    });
    const x = nodes[0].x;
    // straight down, with a small heartbeat blip above every node
    let d = `M${x} ${Math.max(nodes[0].y - 34, 0)}`;
    for (const n of nodes) {
      const y = n.y;
      d += ` L${x} ${y - 30} L${x + 5} ${y - 25} L${x - 9} ${y - 17} L${x + 4} ${y - 11} L${x} ${y - 8} L${x} ${y}`;
    }
    d += ` L${x} ${h - 4}`;
    ghost.setAttribute('d', d);
    beam.setAttribute('d', d);
    len = beam.getTotalLength();
    beam.style.strokeDasharray = `${len} ${len}`;

    // find each node's distance along the path (it is the point after its blip)
    nodeLens = nodes.map((n) => {
      let lo = 0;
      let hi = len;
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2;
        if (beam.getPointAtLength(mid).y < n.y - 0.5) lo = mid;
        else hi = mid;
      }
      return hi;
    });
    update();
  }

  let ticking = false;
  let near = false;

  function update() {
    ticking = false;
    const r = timeline.getBoundingClientRect();
    const mark = innerHeight * 0.6; // the "reading line"
    // how far down the trace the reading line is, measured along the path
    const yLocal = mark - r.top;
    let lo = 0;
    let hi = len;
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      if (beam.getPointAtLength(mid).y < yLocal) lo = mid;
      else hi = mid;
    }
    const drawn = yLocal <= 0 ? 0 : lo;
    beam.style.strokeDashoffset = String(len - drawn);
    const pt = beam.getPointAtLength(drawn);
    head.setAttribute('cx', pt.x);
    head.setAttribute('cy', pt.y);
    head.classList.toggle('is-on', drawn > 0 && drawn < len - 1);
    stones.forEach((s, i) => s.classList.toggle('is-on', drawn >= nodeLens[i] - 1));
  }

  const request = () => {
    if (near && !ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) request();
  }, { rootMargin: '20% 0px' }).observe(timeline);
  addEventListener('scroll', request, { passive: true });

  let t = 0;
  new ResizeObserver(() => {
    clearTimeout(t);
    t = setTimeout(build, 60);
  }).observe(timeline);
  document.fonts?.ready.then(build);
  build();
}
