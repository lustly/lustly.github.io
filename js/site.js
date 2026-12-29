// the logo buttons, email and sound. the art is js/art.js, the beats it moves to are js/beats.js
{
  const $ = (id) => document.getElementById(id);
  const buttons = $('buttons'), email = $('email'), sound = $('sound');
  const EMAIL = 'business@lust.lol';
  const FONT = getComputedStyle(document.body).fontFamily;

  const song = new Audio();
  song.preload = 'none';
  song.src = '/audio/Music.mp3';
  song.loop = true;
  song.volume = 0.2;

  // ============================================================
  // LOGOS: drawn as shapes in a 100 x 100 square, then turned into characters.
  // c is the logo in its own color, w is anything white on top of it,
  // k is black behind the gaps, so the background does not show through
  // ============================================================
  const shape = (c, points) => { c.beginPath(); points.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
  const block = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const line = (c, width, path) => { c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath(); path(); c.stroke(); };
  const cut = (c, draw) => { c.globalCompositeOperation = 'destination-out'; draw(); c.globalCompositeOperation = 'source-over'; };
  const speaker = (c) => shape(c, [[4, 34], [22, 34], [48, 10], [48, 90], [22, 66], [4, 66]]);
  const LOGOS = {
    youtube: { colors: ['#ff2f4a'], draw: (c, w) => { block(c, 1, 14, 98, 72, 20); shape(w, [[38, 31], [38, 69], [72, 50]]); } },
    spotify: { colors: ['#1ed760'], draw: (c, w, k) => {
      for (const l of [c, k]) { l.beginPath(); l.arc(50, 50, 49, 0, 7); l.fill(); }
      cut(c, () => {
        line(c, 9, () => { c.moveTo(20, 33); c.quadraticCurveTo(52, 23, 82, 39); });
        line(c, 8.5, () => { c.moveTo(24, 52); c.quadraticCurveTo(52, 43, 76, 57); });
        line(c, 8, () => { c.moveTo(28, 70); c.quadraticCurveTo(50, 63, 70, 74); });
      });
    } },
    'apple music': { colors: ['#ff6f91', '#ff3d5e'], draw: (c, w) => {
      block(c, 2, 2, 96, 96, 24);
      shape(w, [[36, 25], [76, 16], [76, 31], [36, 40]]);
      block(w, 36, 25, 8, 48, 0); block(w, 68, 17, 8, 47, 0);
      w.beginPath(); w.ellipse(34, 73, 11, 9, -0.2, 0, 7); w.ellipse(66, 65, 11, 9, -0.2, 0, 7); w.fill();
    } },
    instagram: { colors: ['#a855ff', '#ff3d8b', '#ff9a3d'], draw: (c, w, k) => {
      block(c, 2, 2, 96, 96, 27); block(k, 4, 4, 92, 92, 25);
      cut(c, () => block(c, 13, 12, 74, 76, 17));
      line(c, 10, () => c.arc(50, 50, 19, 0, 7));
      c.beginPath(); c.arc(73, 27, 6.5, 0, 7); c.fill();
    } },
    email: { colors: ['#f2f2f2'], draw: (c, w, k) => {
      block(c, 1, 14, 98, 72, 8); block(k, 1, 14, 98, 72, 8);
      cut(c, () => line(c, 7, () => { c.moveTo(3, 19); c.lineTo(50, 58); c.lineTo(97, 19); }));
    } },
    'sound off': { colors: ['#ff4bff'], draw: (c) => {
      speaker(c);
      line(c, 9, () => { c.moveTo(64, 34); c.lineTo(94, 66); c.moveTo(94, 34); c.lineTo(64, 66); });
    } },
    'sound on': { colors: ['#ff4bff'], draw: (c) => {
      speaker(c);
      line(c, 9, () => c.arc(46, 50, 20, -0.8, 0.8));
      line(c, 9, () => c.arc(46, 50, 42, -0.8, 0.8));
    } },
  };
  const COLS = 26, ROWS = 14, FINE = 6; // characters in a logo, and samples per character
  const scan = (draw) => {
    const layers = [0, 1, 2].map(() => {
      const canvas = document.createElement('canvas');
      canvas.width = COLS * FINE;
      canvas.height = ROWS * FINE;
      const c = canvas.getContext('2d', { willReadFrequently: true });
      c.setTransform(canvas.width / 108, 0, 0, canvas.height / 108, canvas.width / 27, canvas.height / 27); // with a margin for the edge
      return c;
    });
    draw(...layers);
    // a thin black edge round the shape, so things floating behind it cannot blend in
    const [ink, , back] = layers;
    back.setTransform(1, 0, 0, 1, 0, 0);
    for (const x of [-1, 0, 1]) for (const y of [-0.5, 0, 0.5]) back.drawImage(ink.canvas, x * FINE, y * FINE);
    return layers.map((c) => c.getImageData(0, 0, COLS * FINE, ROWS * FINE).data.filter((_, i) => i % 4 === 3));
  };
  for (const logo of Object.values(LOGOS)) logo.layers = scan(logo.draw);

  const mixed = new Map(); // colors already worked out
  const tone = (stops, at, dim = 1) => {
    dim = Math.round(dim * 16) / 16;
    const key = `${stops[0]} ${at} ${dim}`;
    if (!mixed.has(key)) mixed.set(key, mix(stops, at, dim));
    return mixed.get(key);
  };
  const mix = (stops, at, dim) => {
    const p = at * (stops.length - 1), i = Math.min(stops.length - 1, Math.floor(p)), next = stops[Math.min(stops.length - 1, i + 1)];
    const part = (hex, k) => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16);
    return `rgb(${[0, 1, 2].map((k) => Math.round((part(stops[i], k) + (part(next, k) - part(stops[i], k)) * (p - i)) * dim))})`;
  };

  // ============================================================
  // PAINTING
  // ============================================================
  const faces = new Map(); // button -> what it shows
  let cw = 3; // one character, in pixels. rows are 1.8 times as tall
  let now = 0, beat = 0; // seconds since the page opened, and how hard the music is hitting

  const ready = (canvas, cols, rows, cw) => {
    const dpr = Math.min(devicePixelRatio || 1, 3), ch = cw * 1.8, ctx = canvas.getContext('2d');
    const W = Math.round(cols * cw * dpr), H = Math.round(rows * ch * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
      canvas.style.width = `${cols * cw}px`;
      canvas.style.height = `${rows * ch}px`;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cols * cw, rows * ch);
    ctx.font = `bold ${ch * 1.1}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    return ctx;
  };

  const paint = (node) => {
    const face = faces.get(node), { canvas, logo, fill, order, spin } = face;
    const { colors, layers } = LOGOS[logo], ch = cw * 1.8;
    const ctx = ready(canvas, COLS, ROWS, cw);
    // one after another they turn round, like the big logo. mirrored halfway, so nothing reads backwards
    const lap = now < 4 ? 0 : Math.min(1, ((now - 4 - order * 0.35) % 9 + 9) % 9 / 1.3);
    const turn = Math.cos((lap * lap * (3 - 2 * lap) + spin * spin * (3 - 2 * spin)) * Math.PI * 2);
    const thin = Math.max(0.08, Math.abs(turn)), size = 0.92 + beat * 0.08;
    const measure = (layer, x, y) => { // is this half of a character inside the shape? y counts halves
      let sum = 0;
      for (let j = 0.5; j < 3; j++) for (let i = 0.5; i < 3; i++) {
        const u = ((x + i / 3) / COLS - 0.5) / (thin * size) + 0.5, v = ((y + j / 3) / (ROWS * 2) - 0.5) / size + 0.5;
        if (u >= 0 && v >= 0 && u < 1 && v < 1) sum += layer[Math.floor(v * ROWS * FINE) * COLS * FINE + Math.floor(u * COLS * FINE)];
      }
      return sum > 1100;
    };
    // measured again only when the logo turns, swells or changes
    const pose = `${logo} ${thin.toFixed(2)} ${size.toFixed(2)}`;
    if (pose !== face.pose) {
      face.pose = pose;
      face.cells = layers.map((layer) => Array.from({ length: COLS * ROWS * 2 }, (_, i) => measure(layer, i % COLS, Math.floor(i / COLS))));
    }
    const cover = (layer, x, y) => face.cells[layer][y * COLS + x];
    const built = (now - 0.3 - order * 0.12) / 0.8 * COLS; // they build in from the left when the page opens
    for (let x = 0; x < COLS; x++) {
      const at = x / (COLS - 1), color = tone(colors, at), lit = x < fill * COLS;
      for (let y = 0; y < ROWS; y++) {
        const px = (x + 0.5) * cw, py = (y + 0.5) * ch;
        const ink = [0, 1].map((h) => cover(0, x, y * 2 + h)), top = [0, 1].map((h) => cover(1, x, y * 2 + h));
        if (x > built) { // loose characters just ahead of the logo
          if (ink[0] && x < built + 9 && Math.random() < 0.5) {
            ctx.fillStyle = tone(colors, at, 0.6);
            ctx.fillText('.:-=+*'[Math.floor(Math.random() * 6)], px, py);
          }
          continue;
        }
        const wave = 0.5 + 0.5 * Math.sin(x * 0.26 + y * 0.45 - now * 2.4);
        const under = tone(colors, at, lit ? 1 : Math.min(1, 0.5 + wave * 0.2 + beat * 0.3));
        // each character has a top and a bottom half, for cleaner edges. '' is see-through
        const [upper, lower] = [0, 1].map((h) => (top[h] ? '#cfcfcf' : ink[h] ? under : cover(2, x, y * 2 + h) ? '#000' : ''));
        if (upper) { ctx.fillStyle = upper; ctx.fillRect(x * cw, y * ch, cw + 0.3, (upper === lower ? ch : ch / 2) + 0.3); }
        if (lower && lower !== upper) { ctx.fillStyle = lower; ctx.fillRect(x * cw, (y + 0.5) * ch, cw + 0.3, ch / 2 + 0.3); }
        if (!ink[0] && !top[0]) continue;
        const full = '*#%@'[Math.min(3, Math.floor(wave * 3 + beat * 1.5))];
        const both = top[0] && top[1] ? '#fff' : ink[0] && ink[1] && !top[0] && !top[1] ? (lit ? '#000' : color) : '';
        if (both) { ctx.fillStyle = both; ctx.fillText(full, px, py); }
      }
    }
  };

  const light = (node) => {
    const face = faces.get(node);
    face.lit = node.matches(':focus-visible, :active') || (matchMedia('(hover: hover)').matches && node.matches(':hover')); // the color sweeps across, see MOTION
  };
  const name = (node, text) => { node.setAttribute('aria-label', text); node.title = text; }; // the word, on hover and for screen readers
  for (const node of [...buttons.children, sound]) {
    const text = node.textContent.trim(), canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    name(node, text);
    node.replaceChildren(canvas);
    faces.set(node, { canvas, logo: text, lit: false, fill: 0, spin: 0, order: faces.size });
    for (const e of ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'pointercancel', 'focus', 'blur']) {
      node.addEventListener(e, () => requestAnimationFrame(() => light(node)));
    }
    node.addEventListener('click', () => { faces.get(node).spin = 0.001; });
  }

  // ============================================================
  // EMAIL: copies the address, types it out above the buttons, says copied!, then erases itself
  // ============================================================
  // letters on a fixed grid too, so they look the same whatever fonts a phone has. 5 rows each, # is ink
  const LETTERS = {
    a: '.##.|#..#|####|#..#|#..#', b: '###.|#..#|###.|#..#|###.', c: '.###|#...|#...|#...|.###', d: '###.|#..#|#..#|#..#|###.',
    e: '####|#...|###.|#...|####', f: '####|#...|###.|#...|#...', g: '.###|#...|#.##|#..#|.###', i: '###|.#.|.#.|.#.|###',
    l: '#...|#...|#...|#...|####', m: '#...#|##.##|#.#.#|#...#|#...#', n: '#..#|##.#|#.##|#..#|#..#', o: '.##.|#..#|#..#|#..#|.##.',
    p: '###.|#..#|###.|#...|#...', r: '###.|#..#|###.|#.#.|#..#', s: '.###|#...|.##.|...#|###.', t: '#####|..#..|..#..|..#..|..#..',
    u: '#..#|#..#|#..#|#..#|.##.', y: '#...#|.#.#.|..#..|..#..|..#..', '@': '.###.|#...#|#.###|#.##.|.###.', '.': '.|.|.|.|#', '!': '#|#|#|.|#',
    _: '....|....|....|....|####', ' ': '..|..|..|..|..',
  };
  const rowsOf = (text) => [0, 1, 2, 3, 4].map((y) => [...text].map((c) => LETTERS[c].split('|')[y]).join('.'));
  const typed = document.createElement('canvas');
  typed.id = 'typed';
  typed.hidden = true;
  typed.setAttribute('aria-hidden', 'true');
  document.body.append(typed);
  const write = (text) => {
    const word = rowsOf(text + '_'), cols = word[0].length + 6, full = rowsOf(EMAIL + '_')[0].length + 6;
    const cw = Math.min(4, (innerWidth - 14) / full), ch = cw * 1.8, ctx = ready(typed, cols, 7, cw);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, cols * cw, 7 * ch);
    for (let y = 0; y < 7; y++) for (let x = 0; x < cols; x++) {
      const side = x === 0 || x === cols - 1, end = y === 0 || y === 6;
      let c = side && end ? '+' : side ? '|' : end ? '-' : '';
      if (!c && word[y - 1][x - 3] === '#') {
        c = '#%@'[(x * 2 + y) % 3];
        ctx.fillStyle = '#858585';
        ctx.fillRect(x * cw, y * ch, cw + 0.3, ch + 0.3);
      }
      ctx.fillStyle = '#f2f2f2';
      if (c) ctx.fillText(c, (x + 0.5) * cw, (y + 0.5) * ch);
    }
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const type = async (text, speed) => { for (let i = 1; i <= text.length; i++) { write(text.slice(0, i)); await wait(speed); } };
  const erase = async (text, speed) => { for (let i = text.length - 1; i >= 0; i--) { write(text.slice(0, i)); await wait(speed); } };
  let busy = false;
  email.addEventListener('click', async (e) => {
    if (!navigator.clipboard) return; // stays a normal mail link
    e.preventDefault();
    if (busy) return;
    busy = true;
    // copy right away: phones only allow it at the moment of the tap
    const copied = await navigator.clipboard.writeText(EMAIL).then(() => true, () => false);
    typed.style.bottom = `${buttons.offsetHeight + 4}px`;
    write('');
    typed.hidden = false;
    await type(EMAIL, 55);
    await wait(800);
    if (copied) {
      await erase(EMAIL, 45);
      email.setAttribute('aria-label', 'email copied');
      await type('copied!', 55);
      await wait(900);
      await erase('copied!', 45);
    } else { // could not copy: leave the address up long enough to read
      await wait(4000);
      await erase(EMAIL, 45);
    }
    typed.hidden = true;
    email.setAttribute('aria-label', 'email');
    busy = false;
  });

  // ============================================================
  // SOUND: off until someone turns it on
  // ============================================================
  const syncSound = () => {
    faces.get(sound).logo = song.paused ? 'sound off' : 'sound on';
    name(sound, 'sound');
    sound.title = song.paused ? 'sound off' : 'sound on';
    sound.setAttribute('aria-pressed', !song.paused);
    paint(sound);
  };
  song.addEventListener('play', syncSound);
  song.addEventListener('pause', syncSound);
  sound.addEventListener('click', () => (song.paused ? song.play().catch(syncSound) : song.pause()));

  // ============================================================
  // BEATS: what the song is doing right now, for the art
  // ============================================================
  const LEVEL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const read = (codes, at) => Math.max(0, LEVEL.indexOf(codes[Math.floor(at)] || 'A')) / 63;
  let heard = 0;
  art.follow(() => {
    if (song.paused || !song.currentTime || !window.BEATS) return null;
    const t = song.currentTime, before = heard;
    heard = t;
    return {
      hit: read(BEATS.hit, (t + 0.05) * BEATS.fps), // a touch early, to cover drawing time
      loud: read(BEATS.loud, t * BEATS.loudFps),
      big: t - before < 0.5 && BEATS.big.some((b) => b > before && b <= t),
    };
  });

  // ============================================================
  // MOTION: 20 times a second is plenty for something this small
  // ============================================================
  let opened = 0, last = 0;
  const animate = (ms) => {
    requestAnimationFrame(animate);
    opened ||= ms;
    if (ms - last < 48) return;
    const dt = Math.min(0.2, (ms - last) / 1000);
    last = ms;
    now = (ms - opened) / 1000;
    const hit = song.paused || !window.BEATS ? 0 : read(BEATS.hit, (song.currentTime + 0.05) * BEATS.fps);
    beat = Math.max(hit, beat - dt * 4);
    for (const [node, face] of faces) {
      face.fill = Math.max(0, Math.min(1, face.fill + (face.lit ? dt : -dt) * 6));
      if (face.spin) face.spin = face.spin + dt / 0.9 >= 1 ? 0 : face.spin + dt / 0.9;
      paint(node);
    }
  };

  // ============================================================
  // SIZE: all five links in one row, on any screen
  // ============================================================
  const size = () => {
    const gap = innerWidth >= 760 ? 7 : 3;
    cw = Math.min(3.4, (innerWidth - 20) / (COLS * 5 + gap * 4), Math.max(2.2, innerHeight / 160));
    buttons.style.columnGap = `${gap * cw}px`;
    for (const node of faces.keys()) paint(node);
  };
  sound.hidden = false;
  syncSound();
  size();
  addEventListener('resize', size);
  requestAnimationFrame(animate);

  // the art centres itself in the space above the buttons
  new ResizeObserver(() => art.room(buttons.offsetHeight)).observe(buttons);
  art.play();
}
