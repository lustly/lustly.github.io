// LUSTSTAR with hearts and stars, drawn in characters
// art.play() / art.stop(), art.follow(fn) to move with music, art.room(px) to leave space at the bottom
{
  const canvas = document.getElementById('art');
  const ctx = canvas.getContext('2d', { alpha: false });
  const RAMP = ' .:-=+*#%@';
  const FPS = 24;

  const DARK = '..::--==++**##'; // the backdrop, thin to thick

  // colour slots: 1 deep red, 2 red, 3 pink, 4 white, 5 dim, 6 and 7 the backdrop,
  // 8 orbit lines, then light and dark for each planet: 9 10 ringed, 11 12 rocky, 13 14 small, 15 rings
  const HOT = ['', '#a3122c', '#ff3048', '#ff4bff', '#ffffff', '#6b2470', '#1d0a22', '#2b0f32',
    '#5a2a63', '#b79bff', '#7048e8', '#ffb070', '#d9632b', '#6ff0e6', '#1fa3a8', '#ffe3ff'];
  const PLANET_BACK = { 9: '#1d1147', 11: '#3d1a0a', 13: '#072d30' };
  const PLANET_COLD = { 9: '#082c40', 11: '#0a3524', 13: '#0f1644' }; // cell colour behind each planet
  const BACK = ['#3f0a45', '#052f52']; // cell colour behind the letters
  const COLD = ['', '#1238c8', '#2b6bff', '#14f58a', '#ffffff', '#1d4a6e', '#08182a', '#0c243c',
    '#17405f', '#5ce0ff', '#1b6f9c', '#8dffb0', '#1f8a5a', '#7a9bff', '#2c3f9e', '#c8f4ff'];

  // ============================================================
  // LETTERS: single-line shapes in a W x 1 box, squared with round corners
  // ============================================================
  const W = 0.5, R = 0.17, GAP = 0.29, STROKE = 0.17;
  const LETTERS = {
    L: (c) => { c.moveTo(0, 0); c.lineTo(0, 1); c.lineTo(W, 1); },
    U: (c) => { c.moveTo(0, 0); c.arcTo(0, 1, W, 1, R); c.arcTo(W, 1, W, 0, R); c.lineTo(W, 0); },
    S: (c) => {
      c.moveTo(W, 0); c.arcTo(0, 0, 0, 0.5, R); c.arcTo(0, 0.5, W, 0.5, R);
      c.arcTo(W, 0.5, W, 1, R); c.arcTo(W, 1, 0, 1, R); c.lineTo(0, 1);
    },
    T: (c) => { c.moveTo(0, 0); c.lineTo(W, 0); c.moveTo(W / 2, 0); c.lineTo(W / 2, 1); },
    A: (c) => {
      c.moveTo(0, 1); c.arcTo(0, 0, W, 0, R); c.arcTo(W, 0, W, 1, R); c.lineTo(W, 1);
      c.moveTo(0, 0.6); c.lineTo(W, 0.6);
    },
    R: (c) => {
      c.moveTo(0, 1); c.lineTo(0, 0); c.arcTo(W, 0, W, 0.56, R); c.arcTo(W, 0.56, 0, 0.56, R); c.lineTo(0, 0.56);
      c.moveTo(W * 0.5, 0.56); c.lineTo(W, 1);
    },
  };
  const WORD = 'LUSTSTAR';
  const WORD_W = WORD.length * W + (WORD.length - 1) * GAP + STROKE;
  const WORD_H = 1 + STROKE;
  const drawWord = (c) => {
    c.translate(STROKE / 2, STROKE / 2);
    c.lineWidth = STROKE;
    for (const l of WORD) {
      c.beginPath();
      LETTERS[l](c);
      c.stroke();
      c.translate(W + GAP, 0);
    }
  };

  // the logo, signed in one go: a looped L that runs into the star you draw without lifting the pen
  const LOGO_W = 1.98, LOGO_H = 1.5;
  const PEN = [
    [0.47, 0.34], [0.53, 0.17], [0.66, 0.07], [0.68, 0.2], [0.56, 0.55], [0.4, 0.93], [0.26, 1.18], // down the L
    [0.12, 1.31], [0.05, 1.22], [0.13, 1.1], [0.32, 1.12], [0.56, 1.23], [0.8, 1.23], // loop, then the foot
    [0.95, 1.06], [1.1, 0.62], [1.23, 0.16], [1.25, 0.08], [1.275, 0.16], // up to the top point
    [1.38, 0.55], [1.53, 0.99], [1.63, 1.24], [1.645, 1.29], [1.6, 1.25], // down to the right foot
    [1.3, 0.95], [1.02, 0.7], [0.83, 0.52], [0.79, 0.475], [0.85, 0.47], // up to the left arm
    [1.2, 0.47], [1.58, 0.41], [1.86, 0.35], [1.92, 0.345], [1.87, 0.39], // across
    [1.58, 0.65], [1.24, 0.97], [0.94, 1.24], [0.68, 1.45], // home, and trailing off past it
  ];
  // a smooth curve through the points, as [x, y, pen width, progress]
  const ink = (() => {
    const path = [];
    const at = (n) => PEN[Math.min(PEN.length - 1, Math.max(0, n))];
    for (let n = 0; n < PEN.length - 1; n++) {
      const [a, b, c, d] = [at(n - 1), at(n), at(n + 1), at(n + 2)];
      const gap = (p, q) => Math.max(1e-3, Math.sqrt(Math.hypot(p[0] - q[0], p[1] - q[1])));
      const t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d);
      for (let k = 0; k < 24; k++) {
        const t = t1 + ((t2 - t1) * k) / 24;
        path.push([0, 1].map((o) => {
          const mix = (p, q, s, e) => (p * (e - t) + q * (t - s)) / (e - s);
          const p1 = mix(a[o], b[o], 0, t1), p2 = mix(b[o], c[o], t1, t2), p3 = mix(c[o], d[o], t2, t3);
          return mix(mix(p1, p2, 0, t2), mix(p2, p3, t1, t3), t1, t2);
        }));
      }
    }
    let total = 0, press = 0.6;
    const len = path.map((p, n) => (total += n ? Math.hypot(p[0] - path[n - 1][0], p[1] - path[n - 1][1]) : 0));
    return path.map((p, n) => {
      const q = path[Math.min(n + 1, path.length - 1)];
      const step = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      press += ((q[1] - p[1]) / step - press) * 0.06; // heavier going down, lighter going up
      const done = len[n] / total;
      const lift = Math.min(1, 0.35 + done * 14, 0.15 + (1 - done) * 5);
      return [p[0], p[1], (0.066 + 0.026 * press) * lift, done];
    });
  })();
  const stamp = (c, grow, shade) => {
    for (let n = ink.length - 1; n >= 0; n--) { // backwards, so at a crossing the first pass wins
      const [x, y, w, done] = ink[n];
      c.fillStyle = shade(done);
      c.beginPath();
      c.arc(x, y, w / 2 + grow, 0, 7);
      c.fill();
    }
  };
  const drawLogo = (c) => stamp(c, 0, () => '#fff');
  const drawOrder = (c) => stamp(c, 0.02, (done) => { const v = 1 + Math.round(done * 253); return `rgb(${v},${v},${v})`; });

  // ============================================================
  // GRID
  // ============================================================
  let below = 0, free = 0; // pixels kept clear at the bottom, rows left above them
  let cols = 0, rows = 0, cw = 0, chh = 0, ratio = 0.55;
  let waveX, chars, tint, solid, word, logo, sprites = [], dust = [];
  const SS = 3; // mask samples per character, each way

  const rand = (a, b) => a + Math.random() * (b - a);
  const spawn = (kind, anywhere) => {
    const room = Math.min(rows, cols * ratio * 1.2); // smaller on tall, narrow screens
    const r = Math.max(4.5, rand(room * 0.05, room * 0.12));
    return {
      kind, r,
      x: rand(0, cols),
      y: anywhere ? rand(0, rows) : kind === 'heart' ? rows + r * 1.3 : -r * 1.3,
      v: rand(0.03, 0.075) * rows * (kind === 'heart' ? -1 : 0.6),
      spin: rand(0.7, 1.6) * (Math.random() < 0.5 ? -1 : 1),
      phase: rand(0, 6.28),
      near: Math.random() < 0.3, // passes in front of the logo
      color: kind === 'heart' ? (Math.random() < 0.6 ? 2 : 3) : (Math.random() < 0.3 ? 4 : 3),
    };
  };

  const face = (w, h, unitW, unitH, draw, order) => {
    const m = document.createElement('canvas');
    const mw = (m.width = w * SS), mh = (m.height = h * SS);
    const c = m.getContext('2d', { willReadFrequently: true });
    c.scale(mw / unitW, mh / unitH);
    c.strokeStyle = c.fillStyle = '#fff';
    draw(c);
    const px = c.getImageData(0, 0, mw, mh).data;
    const mask = new Uint8Array(mw * mh);
    for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4];
    let when = null; // for the signature: when the pen reaches each spot
    if (order) {
      c.clearRect(0, 0, unitW, unitH);
      order(c);
      const o = c.getImageData(0, 0, mw, mh).data;
      when = new Uint8Array(mw * mh);
      for (let i = 0; i < when.length; i++) when[i] = o[i * 4];
    }
    return { w, h, mw, mh, mask, when };
  };

  const layout = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    chh = Math.min(12, Math.max(6, box.width / 105));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `bold ${chh * 1.1}px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textBaseline = 'top';
    cw = ctx.measureText('0'.repeat(100)).width / 100;
    ratio = cw / chh;
    const wasCols = cols, wasRows = rows;
    cols = Math.ceil(box.width / cw);
    rows = Math.ceil(box.height / chh);
    free = rows - below / chh;
    waveX = new Float32Array(cols);
    chars = new Array(cols * rows);
    tint = new Uint8Array(cols * rows);
    solid = new Uint8Array(cols * rows);

    // both faces as brightness maps, sized in characters
    const w = Math.round(cols * (box.width < 600 ? 0.94 : 0.8));
    word = face(w, Math.round((w * ratio * WORD_H) / WORD_W), WORD_W, WORD_H, drawWord);
    const h = Math.round(Math.min(free * 0.8, box.width < 600 ? (cols * 0.8 * ratio * LOGO_H) / LOGO_W : word.h * 2.6));
    logo = face(Math.round((h * LOGO_W) / LOGO_H / ratio), h, LOGO_W, LOGO_H, drawLogo, drawOrder);

    if (cols === wasCols && rows === wasRows) return true; // same size: keep the hearts where they are
    const n = Math.round(Math.min(12, Math.max(6, cols / 17)));
    sprites = Array.from({ length: n }, (_, i) => spawn(i % 5 < 3 ? 'heart' : 'star', true));
    dust = Array.from({ length: Math.round((cols * rows) / 170) }, () => ({
      x: Math.floor(rand(0, cols)), y: Math.floor(rand(0, rows)), p: rand(0, 6.28), s: rand(0.6, 2),
      love: Math.random() < 0.14,
    }));
    return true;
  };

  // ============================================================
  // SHAPES: how far inside the shape a point is, 0 to 1 (below 0 = outside)
  // ============================================================
  const heart = (x, y) => {
    x *= 1.18;
    y = -y * 1.18 + 0.14;
    const a = x * x + y * y - 1;
    const f = a * a * a - x * x * y * y * y;
    return f > 0 ? -1 : Math.min(1, Math.sqrt(-f) + 0.1);
  };
  const FIFTH = (Math.PI * 2) / 5, IN = 0.45;
  const IX = IN * Math.cos(FIFTH / 2), IY = IN * Math.sin(FIFTH / 2);
  const star = (x, y) => {
    let a = (Math.atan2(x, -y) + Math.PI * 2) % FIFTH;
    if (a > FIFTH / 2) a = FIFTH - a;
    const edge = IY / (IY * Math.cos(a) + (1 - IX) * Math.sin(a));
    return 1 - Math.hypot(x, y) / edge;
  };

  let over = false; // drawing in front of the logo right now
  const put = (x, y, c, color) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const i = y * cols + x;
    chars[i] = c;
    tint[i] = color;
    if (solid[i] > 1 || over) solid[i] = 0; // no longer planet, or something passing in front of the logo
  };

  // ============================================================
  // PLANETS: they circle the logo, bigger when near, and turn as they go
  // ============================================================
  const PLANETS = [ // size, orbit width and height, tilt, seconds per lap, where it starts, colour
    { size: 0.12, wide: 0.4, tall: 0.36, tilt: -0.1, lap: 64, from: 3.9, spin: 0.35, color: 9, bands: 9, rings: true },
    { size: 0.092, wide: 0.44, tall: 0.31, tilt: 0.12, lap: 46, from: 0.75, spin: 0.55, color: 11, bands: 0, moon: true },
    { size: 0.055, wide: 0.3, tall: 0.33, tilt: 0.04, lap: 29, from: 2.3, spin: 0.9, color: 13, bands: 5 },
  ];
  let back = 0; // see setBack. the orbits flatten as the logo takes the middle, so planets cross it
  const onOrbit = (p, a) => {
    const x = Math.cos(a), y = Math.sin(a); // y above 0 is the near side
    return [cols / 2 + x * p.wide * cols, free * 0.5 + (y * p.tall * (1 - back * 0.5) + x * p.tilt) * free, y];
  };
  const ball = (cx, cy, r, turn, p) => {
    const span = r * (p.rings ? 2.15 : 1);
    for (let y = Math.floor(cy - span); y <= cy + span + 1; y++) {
      for (let x = Math.floor(cx - span / ratio); x <= cx + span / ratio + 1; x++) {
        const u = ((x - cx) * ratio) / r, v = (y - cy) / r, d = u * u + v * v;
        if (p.rings) { // a flat ring, tipped: its near half crosses in front
          const ru = u * 0.94 + v * 0.34, rv = (v * 0.94 - u * 0.34) / 0.27, ring = Math.hypot(ru, rv);
          if (ring > 1.4 && ring < 2.1 && Math.abs(ring - 1.78) > 0.05 && (rv > 0 || d > 1)) {
            put(x, y, ring < 1.72 ? '#' : '=', 15);
            continue;
          }
        }
        if (d > 1) { if (d < 1.22) put(x, y, '', 0); continue; } // thin black edge
        const z = Math.sqrt(1 - d), around = Math.atan2(u, z) + turn;
        const mark = p.bands // stripes, or patches of land
          ? Math.sin(v * p.bands + Math.sin(around * 2) * 0.5)
          : Math.sin(around * 2 + Math.sin(v * 4) * 1.4) + Math.sin(around * 3 - v * 5) * 0.7;
        const light = Math.max(0, -0.55 * u - 0.5 * v + 0.67 * z); // lit from the top left
        put(x, y, RAMP[Math.max(1, Math.min(9, Math.floor(light * 8 + (mark > 0 ? 2.4 : 1))))], p.color === 15 || (mark > 0 && light > 0.2) ? p.color : p.color + 1);
        if (p.color !== 15 && light > 0.08 && x >= 0 && y >= 0 && x < cols && y < rows) solid[y * cols + x] = p.color;
      }
    }
  };
  let travel = 0;
  const drawPlanets = (near, pulse) => {
    const unit = Math.min(free, cols * ratio);
    for (const p of PLANETS) {
      const a = p.from + (travel / p.lap) * Math.PI * 2;
      const [x, y, depth] = onOrbit(p, a);
      if (depth > 0 !== near) continue;
      const r = Math.max(2.2, p.size * unit * (1 + depth * 0.22) * (1 + pulse * 0.06));
      const m = travel * 0.8, moon = p.moon && (() => ball(x + (Math.cos(m) * r * 1.9) / ratio, y + Math.sin(m) * r * 0.5, Math.max(1.6, r * 0.27), 0, { color: 15, bands: 0 }));
      if (moon && Math.sin(m) < 0) moon();
      ball(x, y, r, travel * p.spin, p);
      if (moon && Math.sin(m) >= 0) moon();
    }
  };

  // lub-dub, 0 to 1
  const beat = (t) => {
    const p = (t % 1.15) / 1.15;
    return Math.exp(-((p - 0.1) ** 2) / 0.003) + 0.6 * Math.exp(-((p - 0.32) ** 2) / 0.004);
  };

  // how far round the word has turned: hold, half turn, hold on the logo, half turn
  const HOLD = 6, TURN = 1.8, HOLD2 = 12, CYCLE = HOLD + TURN + HOLD2 + TURN;
  const SIGN = 2.4; // seconds to write the signature, starting as the word turns away
  const ease = (p) => { p = Math.min(1, Math.max(0, p)); return p * p * (3 - 2 * p); };
  // how far back it sits: 0 up front, 1 in the middle of the orbits. LUSTSTAR is up front, the logo goes back
  const TO_LOGO = HOLD + TURN / 2, TO_WORD = HOLD + TURN + HOLD2 + TURN / 2; // edge-on, the moment they swap
  const setBack = (t) => {
    const p = t % CYCLE;
    return ease((p - TO_LOGO + 0.5) / 2) * (1 - ease((p - TO_WORD + 0.8) / 2));
  };
  // once the signature is written it spins a few times, then rests facing you
  const SPINS = 3, SPIN_TIME = 6.5, SPIN_FROM = HOLD + TURN * 0.6 + SIGN + 0.4;
  const spin = (t) => Math.PI * 2 * SPINS * ease(((t % CYCLE) - SPIN_FROM) / SPIN_TIME);
  const angle = (t) => {
    const p = t % CYCLE;
    return Math.PI * (ease((p - HOLD) / TURN) + ease((p - HOLD - TURN - HOLD2) / TURN)) + Math.sin(t * 0.9) * 0.22;
  };

  // ============================================================
  // FRAME
  // ============================================================
  let follow = () => null, sweep = 0, slipping = 0;
  const frame = (t, dt) => {
    const music = follow(); // { hit, loud, big } while a song plays, or null
    chars.fill(' ');
    tint.fill(0);
    solid.fill(0);
    const pulse = music ? music.hit : beat(t);
    sweep += dt * (music ? 40 + music.loud * 70 : 55);

    for (const d of dust) {
      const k = Math.sin(t * d.s + d.p);
      if (k < 0) continue;
      if (d.love) { put(d.x, d.y, '<', 5); put(d.x + 1, d.y, '3', 5); }
      else put(d.x, d.y, k > 0.93 ? '*' : k > 0.6 ? '+' : '.', k > 0.93 ? 4 : 5);
    }

    back = setBack(t);
    travel += dt * (music ? 1 + music.loud * 1.2 : 1) * (1 + back * 1.6);
    for (const p of PLANETS) { // dotted orbit lines
      const dots = Math.round(cols * 0.55);
      for (let k = 0; k < dots; k++) {
        const [x, y] = onOrbit(p, (k / dots) * Math.PI * 2);
        put(Math.round(x), Math.round(y), '.', 8);
      }
    }
    sprites.forEach((s, i) => {
      s.y += s.v * dt;
      if (s.y < -s.r * 1.4 || s.y > rows + s.r * 1.4) sprites[i] = spawn(s.kind, false);
    });
    const drawSprite = (s) => {
      const turn = Math.cos(t * s.spin + s.phase); // spins like a coin
      const thin = Math.max(0.12, Math.sqrt(Math.abs(turn))); // lingers face-on
      const r = s.r * (s.kind === 'heart' ? 1 + pulse * (music ? 0.26 : 0.14) : 1);
      const cx = s.x + Math.sin(t * 0.6 + s.phase) * 3;
      const reach = Math.ceil((r * thin) / ratio) + 1;
      const shape = s.kind === 'heart' ? heart : star;
      for (let y = Math.floor(s.y - r) - 1; y <= s.y + r + 2; y++) {
        for (let x = Math.floor(cx - reach) - 2; x <= cx + reach + 2; x++) {
          const u = ((x - cx) * ratio) / (r * thin), v = (y - s.y) / r;
          const d = shape(u, v);
          if (d <= 0) {
            if (over && shape(u * 0.86, v * 0.86) > 0) put(x, y, '', 0); // thin black edge
            continue;
          }
          const light = Math.min(1, (0.3 + 0.75 * d) * (0.5 + 0.5 * thin) + 0.18 * u * Math.sign(turn));
          put(x, y, RAMP[Math.max(1, Math.min(9, Math.floor(light * 10)))], light < 0.36 && s.color !== 4 ? (s.color === 2 ? 1 : 5) : s.color);
        }
      }
    };

    let turn = angle(t);
    const front = Math.cos(turn) >= 0; // LUSTSTAR, or the logo
    turn += spin(t);
    turn -= Math.round(turn / Math.PI) * Math.PI; // same on both sides, so it never reads backwards
    const beatNow = music ? pulse : 0;
    for (const s of sprites) if (front || !s.near) drawSprite(s);
    drawPlanets(false, beatNow);
    if (front) drawPlanets(true, beatNow);

    // the word or the logo, with a clear gap round it
    const scale = (1 - back * (front ? 0.3 : cols * ratio < free ? 0.08 : 0.26)) * (1 + pulse * (!music ? 0.025 : front ? 0.06 : 0.17));
    const { w, h, mw, mh, mask, when } = front ? word : logo;
    const signed = Math.max(0, ((t % CYCLE) - HOLD - TURN * 0.6) / SIGN) * 256;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const eye = word.w * 1.5; // viewing distance, for perspective
    const cx = cols / 2, cy = free * 0.5;
    // a few rows slip sideways: on the biggest hits, or now and then without music
    slipping = music ? (music.big ? 0.22 : slipping - dt) : (t % 7 < 0.22 ? 0.1 : 0);
    const slip = slipping > 0 ? Math.floor(t * 14) : 0;
    const at = (x, y) => {
      if (x < 0 || y < 0 || x >= mw || y >= mh) return 0;
      const i = (y | 0) * mw + (x | 0);
      return when && when[i] > signed ? 0 : mask[i];
    };
    const hh = Math.ceil((h * scale) * 0.75) + 2, hw = Math.ceil((w * scale) * 0.75) + 3;
    for (let y = Math.floor(cy - hh); y <= cy + hh; y++) {
      const shift = slip && (y * 7 + slip * 5) % 11 < 3 ? ((y + slip) % 2 ? 4 : -4) : 0;
      for (let x = Math.floor(cx - hw); x <= cx + hw; x++) {
        // undo the rotation: which spot on the face is behind this character
        const sx = (x - cx - shift) / scale;
        const lean = eye * cos - sx * sin;
        if (lean <= 0) continue;
        const fx = (sx * eye) / lean, zoom = eye / (eye + fx * sin);
        if (zoom <= 0 || Math.abs(fx) > w / 2 + 6) continue;
        const mx = (fx + w / 2) * SS, my = ((y - cy) / (scale * zoom) + h / 2) * SS;
        let v = 0;
        for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) v += at(mx + i, my + j);
        v /= SS * SS * 255;
        if (v < 0.12) {
          const near = at(mx - 3 * SS, my) || at(mx + 4 * SS, my) || at(mx, my - SS) || at(mx, my + 2 * SS);
          if (near) put(x, y, '', 0); // stays pure black, so the edge reads
          continue;
        }
        if (v < 0.5) { put(x, y, v < 0.3 ? ':' : '=', 2); continue; }
        if (x >= 0 && y >= 0 && x < cols && y < rows) solid[y * cols + x] = 1;
        const wave = 0.5 + 0.5 * Math.sin(x * 0.075 + y * 0.16 - t * 2.4);
        const shine = (x - y * 1.5 - sweep) % (cols * 1.6);
        const lit = (shine < 0 ? shine + cols * 1.6 : shine) < 9;
        put(x, y, lit ? '@' : RAMP[Math.min(9, Math.max(3, 6 + Math.floor(wave * 3.99 + (music ? pulse * 2 : 0) - (1 - cos) * 4)))], lit ? 4 : 3);
      }
    }

    if (!front) { // these pass in front of the logo
      over = true;
      for (const s of sprites) if (s.near) drawSprite(s);
      drawPlanets(true, beatNow);
      over = false;
    }

    // everything still empty gets the dark backdrop: slow drifting waves of characters
    for (let x = 0; x < cols; x++) waveX[x] = Math.sin(x * 0.045 + t * 0.22) + Math.sin(x * 0.017 - t * 0.13);
    for (let y = 0; y < rows; y++) {
      const wy = Math.sin(y * 0.1 - t * 0.17), bend = y * 0.09 + t * 0.1;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (chars[i] !== ' ') continue;
        const v = (waveX[x] + wy + Math.sin(x * 0.05 + bend) + 4) / 8; // 0 to 1
        chars[i] = DARK[Math.min(DARK.length - 1, Math.floor(v * DARK.length))];
        tint[i] = v > 0.56 ? 7 : 6;
      }
    }

    // paint, one string per row and colour
    const cold = t % 13 > 11.6; // green and blue, briefly
    const palette = cold ? COLD : HOT;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = BACK[cold ? 1 : 0];
    if (music && !cold) ctx.fillStyle = `rgb(${63 + pulse * 52},${10 + pulse * 8},${69 + pulse * 56})`;
    const behind = ctx.fillStyle;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const kind = solid[y * cols + x];
        if (!kind) continue;
        const from = x;
        while (x < cols && solid[y * cols + x] === kind) x++;
        ctx.fillStyle = kind === 1 ? behind : (cold ? PLANET_COLD : PLANET_BACK)[kind];
        ctx.fillRect(from * cw, y * chh, (x - from) * cw, chh + 0.5);
        x--;
      }
    }
    for (let c = 1; c < palette.length; c++) {
      ctx.fillStyle = palette[c];
      for (let y = 0; y < rows; y++) {
        let text = '', from = -1, last = 0;
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (tint[i] !== c) continue;
          if (from < 0) from = last = x;
          text += ' '.repeat(x - last) + chars[i];
          last = x + 1;
        }
        if (from >= 0) ctx.fillText(text, from * cw, y * chh);
      }
    }
  };

  // ============================================================
  // LOOP
  // ============================================================
  let id = 0, clock = 0, before = 0;
  const tick = (now) => {
    id = requestAnimationFrame(tick);
    const gap = now - before;
    if (gap < 1000 / FPS - 2) return;
    before = now;
    const dt = Math.min(gap / 1000, 0.1);
    clock += dt;
    if (cols) frame(clock, dt);
  };
  window.art = {
    play() { if (!id) { if (!cols) layout(); before = performance.now(); id = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(id); id = 0; },
    room(px) { below = px; if (layout()) frame(clock, 0); },
    follow(fn) { follow = fn; },
  };
  new ResizeObserver(() => { if (layout()) frame(clock, 0); }).observe(canvas);
}
