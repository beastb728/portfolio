// Animated screens drawn on a canvas for projects that have no video.
// Each returns { draw(ms) -> boolean } where the boolean says whether the picture changed.

// BitTorrent client: replays the client's real terminal output (from the repo README),
// then loops through a few pieces downloading in 16 KB blocks.
export function bittorrentScreen(ctx, W, H) {
  const C = {
    bg: '#06070d',
    fg: '#e6e9f5',
    dim: '#7c86a8',
    ok: '#c6ff3d',
    bad: '#ff7a6b',
    accent: '#5b82ff',
  };
  const PIECES = 24868;
  const BLOCK = 16384;
  const PIECE = 262144;

  // [text, colour, ms to wait before this line appears]
  const script = [
    ['$ python main.py', C.accent, 300],
    ['Found 17 peers', C.fg, 500],
    [`Need to download ${PIECES} pieces`, C.fg, 250],
    ['', C.fg, 200],
    ['Trying 2001:470:1f06:32b::2:54555', C.dim, 300],
    ['Failed: [Errno 104] Connection reset by peer', C.bad, 700],
    ['', C.fg, 200],
    ['Trying 2a01:e0a:86a:e460:2e0:4cff:fe45:945e:51413', C.dim, 300],
    ['Handshake successful!', C.ok, 600],
    [`Peer has ${PIECES} pieces`, C.fg, 250],
    ['Sending interested...', C.fg, 300],
    ['Waiting for unchoke...', C.fg, 300],
    ['Peer unchoked us!', C.ok, 700],
  ];
  for (let p = 53; p < 58; p++) {
    script.push(['', C.fg, 150], [`Downloading piece ${p}`, C.accent, 250]);
    for (let b = BLOCK; b <= PIECE; b += BLOCK) script.push([`Downloaded ${b}/${PIECE} bytes`, C.fg, 55]);
    script.push([`Completed ${p + 1}/${PIECES}`, C.fg, 120]);
    script.push([`Progress: ${(((p + 1) / PIECES) * 100).toFixed(2)}%`, C.dim, 80]);
  }

  // absolute time each line appears
  let t = 0;
  const at = script.map(([, , d]) => (t += d));
  const total = t + 2200; // hold the last frame, then start over

  const size = 22;
  const lh = 33;
  const x0 = 64;
  const top = 128;
  const rows = Math.floor((H - top - 110) / lh);
  let lastCount = -1;

  function frame(count, done) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    // title bar
    ctx.font = `500 ${size - 4}px "Geist Mono", ui-monospace, monospace`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.dim;
    ctx.fillText('~/bittorrent-client', x0, 80);
    const tag = 'PEER WIRE PROTOCOL';
    ctx.fillText(tag, W - x0 - ctx.measureText(tag).width, 80);
    ctx.fillStyle = 'rgba(230,233,245,0.12)';
    ctx.fillRect(x0, 98, W - x0 * 2, 1);

    // log, scrolled so the newest line is at the bottom
    ctx.font = `400 ${size}px "Geist Mono", ui-monospace, monospace`;
    const first = Math.max(0, count - rows);
    for (let i = first; i < count; i++) {
      const [text, color] = script[i];
      ctx.fillStyle = color;
      ctx.fillText(text, x0, top + (i - first + 1) * lh - 8);
    }
    // block cursor after the last line
    if (!done && count > 0) {
      const y = top + (Math.min(count, rows) + 1) * lh - 8;
      ctx.fillStyle = C.fg;
      ctx.fillRect(x0, y - size + 4, size * 0.6, size);
    }

    // progress through the current piece
    let piece = 0;
    let bytes = 0;
    for (let i = 0; i < count; i++) {
      const m = /^Downloaded (\d+)\//.exec(script[i][0]);
      if (m) bytes = Number(m[1]);
      if (script[i][0].startsWith('Downloading piece')) {
        piece = Number(script[i][0].split(' ').pop());
        bytes = 0;
      }
    }
    const barY = H - 80;
    ctx.fillStyle = 'rgba(230,233,245,0.12)';
    ctx.fillRect(x0, barY, W - x0 * 2, 1);
    ctx.font = `500 ${size - 4}px "Geist Mono", ui-monospace, monospace`;
    ctx.fillStyle = C.dim;
    ctx.fillText(piece ? `PIECE ${piece}` : 'CONNECTING', x0, barY + 40);
    const bx = x0 + 200;
    const bw = W - x0 - bx;
    ctx.fillStyle = 'rgba(91,130,255,0.18)';
    ctx.fillRect(bx, barY + 26, bw, 16);
    ctx.fillStyle = C.accent;
    ctx.fillRect(bx, barY + 26, (bw * bytes) / PIECE, 16);
  }

  return {
    // ms since the channel came on
    draw(ms) {
      const local = ms % total;
      let count = 0;
      while (count < at.length && at[count] <= local) count++;
      // the cursor blinks, so redraw on blink edges as well as on new lines
      const blink = Math.floor(ms / 500) % 2;
      const key = count * 2 + blink;
      if (key === lastCount) return false;
      lastCount = key;
      frame(count, count === at.length && !blink);
      return true;
    },
    // a representative still: right after the handshake, mid-download
    still() {
      frame(at.findIndex((v, i) => script[i][0].startsWith('Downloaded 131072')) + 1, true);
      lastCount = -1;
    },
  };
}

/* ---------- shared bits for the newer screens ---------- */

const PAL = {
  bg: '#06070d',
  fg: '#e6e9f5',
  dim: '#7c86a8',
  line: 'rgba(230,233,245,0.12)',
  lime: '#c6ff3d',
  cobalt: '#1f4dff',
  accent: '#5b82ff',
  warm: '#ff7a6b',
};
const MONO = (px, w = 500) => `${w} ${px}px "Geist Mono", ui-monospace, monospace`;
const DISPLAY = (px, w = 400) => `${w} ${px}px Antonio, "Arial Narrow", sans-serif`;

function chrome(ctx, W, left, right) {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, W, 9999);
  ctx.textBaseline = 'alphabetic';
  ctx.font = MONO(18);
  ctx.fillStyle = PAL.dim;
  ctx.fillText(left, 64, 80);
  ctx.fillText(right, W - 64 - ctx.measureText(right).width, 80);
  ctx.fillStyle = PAL.line;
  ctx.fillRect(64, 98, W - 128, 1);
}

// redraw at most `fps` times a second
function throttled(fps, paint) {
  let last = -1;
  return {
    draw(ms) {
      const k = Math.floor(ms / (1000 / fps));
      if (k === last) return false;
      last = k;
      paint(ms);
      return true;
    },
  };
}

/* ---------- Ripple: Doppler band around the tone, with a simulated hand ---------- */

// Mirrors the README: a 20.5 kHz tone, 300 Hz analysed either side, a hand moving
// toward the laptop pushes energy above the tone, away pushes it below.
export function rippleScreen(ctx, W, H) {
  const BINS = 51; // 25 a side + the tone
  const HZ = 11.7;
  const TONE = 20500;
  const CYCLE = 2800;
  const gestures = [
    { name: 'PUSH', dir: 1 },
    { name: 'PULL', dir: -1 },
    { name: 'TAP', dir: 0 },
  ];
  const fall = []; // waterfall rows, newest first

  function spectrum(t) {
    // t in [0,1) of one gesture; hand speed follows a smooth bump
    const g = gestures[Math.floor(t)] || gestures[0];
    const p = t % 1;
    const speed = Math.max(0, Math.sin(Math.min(p / 0.7, 1) * Math.PI)); // 0..1
    const out = new Float32Array(BINS);
    for (let i = 0; i < BINS; i++) {
      const d = i - 25;
      let v = Math.exp(-(d * d) / 0.9); // the tone itself
      v += 0.025 + 0.02 * Math.random(); // noise floor
      const shift = speed * 14; // ≈117 Hz at 1 m/s, scaled for the picture
      if (g.dir !== 0) {
        const c = 25 + g.dir * shift;
        v += 0.45 * speed * Math.exp(-((i - c) ** 2) / 6);
      } else {
        // a tap: out and back, so both sides light briefly
        const s = Math.sin(p * Math.PI * 2);
        const c = 25 + Math.sign(s) * Math.abs(s) * speed * 10;
        v += 0.4 * speed * Math.exp(-((i - c) ** 2) / 5);
      }
      out[i] = Math.min(v, 1);
    }
    return { out, g, p, speed };
  }

  function paint(ms) {
    chrome(ctx, W, '~/ripple · lab', 'SIMULATED HAND');
    const cycles = (ms / CYCLE) % gestures.length;
    const { out, g, p, speed } = spectrum(cycles);
    fall.unshift(out);
    if (fall.length > 70) fall.pop();

    const x0 = 64;
    const w = W - 128;
    const bw = w / BINS;
    const base = 420;
    const tall = 270;

    // spectrum bars
    for (let i = 0; i < BINS; i++) {
      const h = out[i] * tall;
      const d = i - 25;
      ctx.fillStyle = d === 0 ? PAL.fg : d > 0 ? PAL.lime : PAL.accent;
      ctx.globalAlpha = d === 0 ? 0.9 : 0.35 + out[i] * 0.65;
      ctx.fillRect(x0 + i * bw + 2, base - h, bw - 4, h);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAL.line;
    ctx.fillRect(x0, base + 1, w, 1);

    ctx.font = MONO(16);
    ctx.fillStyle = PAL.dim;
    ctx.fillText(`${((TONE - 25 * HZ) / 1000).toFixed(2)} kHz`, x0, base + 30);
    const mid = `${(TONE / 1000).toFixed(1)} kHz TONE`;
    ctx.fillText(mid, x0 + w / 2 - ctx.measureText(mid).width / 2, base + 30);
    const r = `${((TONE + 25 * HZ) / 1000).toFixed(2)} kHz`;
    ctx.fillText(r, x0 + w - ctx.measureText(r).width, base + 30);
    ctx.fillStyle = PAL.accent;
    ctx.fillText('← AWAY', x0, 140);
    ctx.fillStyle = PAL.lime;
    ctx.fillText('TOWARD →', x0 + w - ctx.measureText('TOWARD →').width, 140);

    // waterfall
    const wy = base + 52;
    const rowH = (H - 70 - wy) / 70;
    for (let r = 0; r < fall.length; r++) {
      const row = fall[r];
      for (let i = 0; i < BINS; i++) {
        const v = row[i];
        if (v < 0.06) continue;
        ctx.fillStyle = `rgba(91,130,255,${Math.min(v * 1.4, 1)})`;
        ctx.fillRect(x0 + i * bw, wy + r * rowH, bw, rowH + 0.5);
      }
    }

    // recognised gesture
    if (p > 0.35 && p < 0.9) {
      ctx.font = DISPLAY(120);
      ctx.fillStyle = PAL.lime;
      ctx.globalAlpha = Math.min((p - 0.35) * 8, 1) * (1 - Math.max(0, p - 0.8) * 10);
      ctx.fillText(g.name, x0 + 8, 260);
      ctx.globalAlpha = 1;
    }
    ctx.font = MONO(16);
    ctx.fillStyle = PAL.dim;
    const spd = `HAND ${(speed * 1).toFixed(2)} m/s`;
    ctx.fillText(spd, x0 + w - ctx.measureText(spd).width, 180);
  }

  const t = throttled(24, paint);
  return {
    draw: t.draw,
    still() {
      fall.length = 0;
      for (let i = 0; i < 40; i++) paint(CYCLE * 0.05 + i * 40);
      paint(CYCLE * 0.62);
    },
  };
}

/* ---------- Chat Wrapped: cycles through story cards made from the sample chat ---------- */

export function chatWrappedScreen(ctx, W, H) {
  // made-up example numbers to show the card style, not anyone's real chat
  const cards = [
    { kicker: 'YOUR CHAT, WRAPPED', big: '12,408', unit: 'messages', foot: 'in a year of a made-up group chat' },
    { kicker: 'PEAK HOUR', big: '23:00', unit: 'when the group wakes up', foot: 'busiest hour, every day of the week' },
    { kicker: 'THE YAPPER', big: '41%', unit: 'of all messages', foot: 'came from one person. you know who.' },
    { kicker: 'WHO SAID IT?', big: '?', unit: 'pass-and-play game', foot: 'guess the sender of a real message' },
  ];
  const HOLD = 2200;

  function paint(ms) {
    chrome(ctx, W, '~/chat-wrapped', 'EXAMPLE CARDS');
    const i = Math.floor(ms / HOLD) % cards.length;
    const p = (ms % HOLD) / HOLD;
    const c = cards[i];

    // a 9:16 story card
    const ch = H - 210;
    const cw = ch * (9 / 16);
    const cx = W / 2 - cw / 2;
    const cy = 128;
    const g = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
    g.addColorStop(0, '#1f4dff');
    g.addColorStop(1, '#0a1240');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 22);
    ctx.fill();

    // story progress bars
    const seg = (cw - 40 - (cards.length - 1) * 6) / cards.length;
    for (let k = 0; k < cards.length; k++) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(cx + 20 + k * (seg + 6), cy + 18, seg, 4);
      ctx.fillStyle = '#fff';
      const f = k < i ? 1 : k === i ? p : 0;
      ctx.fillRect(cx + 20 + k * (seg + 6), cy + 18, seg * f, 4);
    }

    const ease = 1 - Math.pow(1 - Math.min(p * 3, 1), 3);
    ctx.save();
    ctx.globalAlpha = ease;
    ctx.translate(0, (1 - ease) * 20);
    ctx.fillStyle = PAL.lime;
    ctx.font = MONO(15);
    ctx.fillText(c.kicker, cx + 24, cy + 80);
    ctx.fillStyle = '#fff';
    let size = 120;
    ctx.font = DISPLAY(size);
    while (ctx.measureText(c.big).width > cw - 48) ctx.font = DISPLAY((size -= 6));
    ctx.fillText(c.big, cx + 24, cy + ch * 0.55);
    ctx.font = DISPLAY(30, 300);
    ctx.fillText(c.unit.toUpperCase(), cx + 24, cy + ch * 0.55 + 42);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = MONO(13, 400);
    wrapText(ctx, c.foot, cx + 24, cy + ch - 70, cw - 48, 20);
    ctx.restore();

    // the privacy counter from the app, on the side
    ctx.font = MONO(16);
    ctx.fillStyle = PAL.dim;
    ctx.fillText('NETWORK REQUESTS', 64, H - 90);
    ctx.fillText('AFTER YOU PICK A FILE', 64, H - 66);
    ctx.font = DISPLAY(64);
    ctx.fillStyle = PAL.lime;
    ctx.fillText('0', 64, H - 110);
    ctx.font = MONO(16);
    ctx.fillStyle = PAL.dim;
    const r1 = 'RUNS IN YOUR BROWSER';
    ctx.fillText(r1, W - 64 - ctx.measureText(r1).width, H - 90);
    const r2 = 'WORKS IN AIRPLANE MODE';
    ctx.fillText(r2, W - 64 - ctx.measureText(r2).width, H - 66);
  }

  const t = throttled(30, paint);
  return { draw: t.draw, still: () => paint(HOLD * 0.8) };
}

function wrapText(ctx, text, x, y, max, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = test;
  }
  ctx.fillText(line, x, y);
}

/* ---------- Freeze: phones on an arc sync their clocks, capture one instant, then orbit ---------- */

export function freezeScreen(ctx, W, H) {
  const N = 5;
  const CYCLE = 7000;
  // subject in the middle, phones on an arc in front of it (top-down view)
  const sx = W / 2;
  const sy = H * 0.4;
  const RX = W * 0.34;
  const RY = H * 0.3;
  const angles = Array.from({ length: N }, (_, i) => Math.PI * (0.88 - (i / (N - 1)) * 0.76));

  function paint(ms) {
    chrome(ctx, W, '~/freeze · session', 'WORK IN PROGRESS');
    const t = ms % CYCLE;
    const phase = t < 2600 ? 'sync' : t < 4200 ? 'count' : t < 4500 ? 'flash' : 'orbit';

    // subject
    ctx.fillStyle = PAL.fg;
    ctx.beginPath();
    ctx.arc(sx, sy - 34, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx - 12, sy - 14, 24, 52);
    ctx.font = MONO(14);
    ctx.fillStyle = PAL.dim;
    ctx.fillText('SUBJECT', sx - ctx.measureText('SUBJECT').width / 2, sy + 64);

    ctx.fillStyle = PAL.dim;
    ctx.fillText('RELAY', sx - ctx.measureText('RELAY').width / 2, H - 22);
    ctx.fillRect(sx - 14, H - 52, 28, 14);

    // which camera the viewer is "looking through" during the orbit
    const view = phase === 'orbit' ? ((t - 4500) / 2500) * (N - 1) : -1;

    angles.forEach((a, i) => {
      const x = sx + Math.cos(a) * RX;
      const y = sy + Math.sin(a) * RY + 20;
      // sight line
      const active = view >= 0 && Math.abs(view - i) < 0.6;
      ctx.strokeStyle = active ? PAL.lime : 'rgba(91,130,255,0.25)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      // clock-sync pings travel to the server and back
      if (phase === 'sync') {
        const q = ((t / 650 + i * 0.37) % 1);
        const px = x + (sx - x) * (q < 0.5 ? q * 2 : 2 - q * 2);
        const py = y + (H - 45 - y) * (q < 0.5 ? q * 2 : 2 - q * 2);
        ctx.fillStyle = PAL.accent;
        ctx.fillRect(px - 3, py - 3, 6, 6);
      }

      // phone
      ctx.fillStyle = active ? PAL.lime : phase === 'flash' ? '#fff' : '#1a2040';
      ctx.strokeStyle = PAL.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 18, y - 30, 36, 60, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = MONO(14);
      ctx.fillStyle = PAL.dim;
      ctx.fillText(`SEAT ${i + 1}`, x - 30, y + 54);
    });

    // status line
    ctx.font = DISPLAY(64);
    ctx.fillStyle = phase === 'orbit' ? PAL.lime : PAL.fg;
    let msg = '';
    if (phase === 'sync') msg = 'SYNCING CLOCKS';
    else if (phase === 'count') msg = `FREEZE IN ${3 - Math.floor((t - 2600) / 534)}`;
    else if (phase === 'flash') msg = 'FREEZE';
    else msg = 'DRAG TO ORBIT';
    ctx.fillText(msg, 64, 180);
    ctx.font = MONO(16);
    ctx.fillStyle = PAL.dim;
    const sub =
      phase === 'sync' ? 'NTP-STYLE PINGS, KEEP THE FASTEST' :
      phase === 'orbit' ? 'DEPTH ON CPU · NO GPU' : 'EVERY PHONE PICKS ITS CLOSEST FRAME';
    ctx.fillText(sub, 64, 214);

    if (phase === 'flash') {
      ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (t - 4200) / 300)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  const t = throttled(30, paint);
  return { draw: t.draw, still: () => paint(5600) };
}
