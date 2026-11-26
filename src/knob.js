// The TV's channel knob. Drag it round (or use the arrow keys on it) to tune;
// it clicks into a detent per channel and springs there when you let go.
// Changing channel any other way turns the knob too.

const SWEEP = 270; // degrees from the first channel to the last
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

export function initKnob(knob, cases) {
  if (!knob || !cases) return;
  const n = cases.items.length;
  const cap = knob.querySelector('.knob__cap');
  const ticks = knob.querySelector('.knob__ticks');
  const angleOf = (i) => -SWEEP / 2 + (SWEEP * i) / Math.max(n - 1, 1);

  // tick marks round the dial, one per channel
  if (ticks) {
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < n; i++) {
      const a = ((angleOf(i) - 90) * Math.PI) / 180;
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', String(22 + Math.cos(a) * 18));
      line.setAttribute('y1', String(22 + Math.sin(a) * 18));
      line.setAttribute('x2', String(22 + Math.cos(a) * 21));
      line.setAttribute('y2', String(22 + Math.sin(a) * 21));
      ticks.append(line);
    }
  }

  const state = { angle: angleOf(0) };
  let channel = 0;
  let spring = 0;
  const paint = () => (cap.style.transform = `rotate(${state.angle}deg)`);

  // a damped spring towards the detent: overshoots a touch, then rests
  const stopSpring = () => {
    cancelAnimationFrame(spring);
    spring = 0;
  };
  const settle = (i) => {
    stopSpring();
    const target = angleOf(i);
    if (reduce.matches) {
      state.angle = target;
      paint();
      return;
    }
    let v = 0;
    let t0 = performance.now();
    const k = 260; // stiffness
    const c = 14; // damping
    const tick = (now) => {
      const dt = Math.min((now - t0) / 1000, 1 / 30);
      t0 = now;
      v += (-k * (state.angle - target) - c * v) * dt;
      state.angle += v * dt;
      if (Math.abs(v) < 0.5 && Math.abs(state.angle - target) < 0.05) {
        state.angle = target;
        paint();
        spring = 0;
        return;
      }
      paint();
      spring = requestAnimationFrame(tick);
    };
    spring = requestAnimationFrame(tick);
  };

  const setAria = (i) => {
    knob.setAttribute('aria-valuenow', String(i + 1));
    knob.setAttribute('aria-valuetext', `Channel ${i + 1}: ${cases.items[i].title}`);
    [...(ticks?.children || [])].forEach((t, k) => t.classList.toggle('is-on', k === i));
  };

  knob.setAttribute('aria-valuemin', '1');
  knob.setAttribute('aria-valuemax', String(n));
  setAria(0);
  paint();

  // channel changed elsewhere (keys, buttons, guide, menu)
  let dragging = false;
  cases.onChange((i) => {
    if (i < 0) return; // hidden channel 00 has no detent
    channel = i;
    setAria(i);
    if (!dragging) settle(i);
  });

  // drag: the knob follows the pointer's angle round its centre
  let last = 0;
  const pointerAngle = (e) => {
    const r = knob.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  knob.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); // the TV itself changes channel on click
    e.preventDefault();
    dragging = true;
    stopSpring();
    last = pointerAngle(e);
    knob.setPointerCapture(e.pointerId);
    knob.classList.add('is-grabbed');
  });

  knob.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const a = pointerAngle(e);
    let d = a - last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    last = a;
    const lo = angleOf(0) - 12;
    const hi = angleOf(n - 1) + 12;
    state.angle = Math.min(hi, Math.max(lo, state.angle + d));
    paint();
    // nearest detent
    const i = Math.round(((state.angle + SWEEP / 2) / SWEEP) * (n - 1));
    const c = Math.min(n - 1, Math.max(0, i));
    if (c !== channel) {
      channel = c;
      cases.go(c);
    }
  });

  const release = (e) => {
    if (!dragging) return;
    e.stopPropagation();
    dragging = false;
    knob.classList.remove('is-grabbed');
    settle(channel);
  };
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);
  knob.addEventListener('click', (e) => e.stopPropagation());

  knob.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    const c = Math.min(n - 1, Math.max(0, channel + k));
    if (c !== channel) cases.go(c);
  });
}
