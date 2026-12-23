/* Fünf Drahtmodelle für die Projekte, ohne 3D-Bibliothek gezeichnet.
   Sichtbare Flächen und ihre Kanten werden nach Tiefe sortiert und von hinten nach vorn gemalt.
   Gezeichnet wird nur, solange sich etwas bewegt: beim Scrollen, bei der Maus, beim aktiven Projekt. */

const {sin, cos, PI, hypot, min, max, exp} = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => min(b, max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasHover = matchMedia('(hover: hover)').matches;

const LIGHT = 1, SHADE = 2;   // Akzentfläche, abgetönte Fläche
const same = p => p;

/* edges: welche der vier Kanten (0→1, 1→2, 2→3, 3→0) eine Linie bekommen */
const addFace = (faces, points, tone, edges) => {
  const face = {points, tone, edges};
  faces.push(face);
  return face;
};

function box(faces, [x, y, z], [w, h, d], tone = 0, cells = 1, place = same) {
  const side = (origin, u, v) => {
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
      const at = ([a, b]) => place(origin.map((o, k) => o + u[k] * a / cells + v[k] * b / cells));
      addFace(faces, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(at), tone,
        [j === 0, i === cells - 1, j === cells - 1, i === 0]);
    }
  };
  const lo = [x - w / 2, y - h / 2, z - d / 2], hi = [x + w / 2, y + h / 2, z + d / 2];
  const X = [w, 0, 0], Y = [0, h, 0], Z = [0, 0, d], neg = v => v.map(n => -n);
  side(lo, X, Y); side(lo, Y, Z); side(lo, Z, X);
  side(hi, neg(Y), neg(X)); side(hi, neg(Z), neg(Y)); side(hi, neg(X), neg(Z));
}

/* Ringe aus Punkten zu einer Haut verbinden; Umrisse entstehen erst beim Zeichnen aus der Blickrichtung */
function skin(faces, rings, tone, isLine) {
  let below = null;
  for (let i = 0; i < rings.length - 1; i++) {
    const n = rings[i].length;
    const band = rings[i].map((_, j) => addFace(faces,
      [rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]],
      tone, [isLine(i), false, isLine(i + 1), false]));
    band.forEach((face, j) => {
      face.beside = band[(j + 1) % n];
      if (below) below[j].above = face;
    });
    below = band;
  }
}

const lathe = (faces, profile, tone = 0, sides = 28, place = same) =>
  skin(faces, profile.map(([r, y]) => Array.from({length: sides}, (_, j) => {
    const a = j / sides * 2 * PI;
    return place([r * cos(a), y, r * sin(a)]);
  })), tone, () => true);

/* Jedes Modell bekommt open: 0 = Ruhe, 1 = aktiv */
const MODELS = {
  lock: {scale: .95, lift: .08, build(faces, open) {
    const raise = mix(.42, 0, open), swing = mix(.8, 0, open), R = .55, r = .13;
    box(faces, [0, -.45, 0], [1.7, 1.3, .62], 0, 5);
    lathe(faces, [[.17, .31], [.17, .36], [0, .36]], LIGHT, 20, ([x, y, z]) => [x, -z - .33, y]);
    box(faces, [0, -.62, .335], [.12, .3, .05], LIGHT);
    const path = [[-R, -.1 + raise]];
    for (let i = 0; i <= 16; i++) path.push([R * cos(PI - i / 16 * PI), .55 + raise + R * sin(i / 16 * PI)]);
    path.push([R, mix(.42, -.1, open)]);
    skin(faces, path.map(([x, y], i) => {
      const [ax, ay] = path[max(0, i - 1)], [bx, by] = path[min(path.length - 1, i + 1)], l = hypot(bx - ax, by - ay);
      return Array.from({length: 12}, (_, j) => {
        const a = j / 12 * 2 * PI, out = r * cos(a), px = x - (by - ay) / l * out + R, pz = -r * sin(a);
        return [px * cos(swing) - pz * sin(swing) - R, y + (bx - ax) / l * out, px * sin(swing) + pz * cos(swing)];
      });
    }), LIGHT, i => i === path.length - 1);
  }},

  magazine: {scale: 1.12, lift: .3, base: .15, build(faces, open) {
    const sheets = 9, parts = 8, o = mix(.07, 1, open), shift = mix(.6, 0, open);
    for (let s = 0; s < sheets; s++) {
      const u = s / (sheets - 1), angle = mix(mix(.06, .24, u), mix(-.1, PI + .1, u), o);
      let from = [0, 0];
      for (let i = 0; i < parts; i++) {
        const a = angle + sin(angle) * o * .55 * ((i + 1) / parts - .5);
        const to = [from[0] + 1.35 / parts * cos(a), from[1] + 1.35 / parts * sin(a)];
        for (let k = 0; k < 4; k++) {
          const z0 = -.95 + k * .475, z1 = z0 + .475;
          addFace(faces, [[...from, z0], [...to, z0], [...to, z1], [...from, z1]].map(([x, y, z]) => [x - shift, y - .35, z]),
            s === 0 || s === sheets - 1 ? LIGHT : 0, [k === 0, i === parts - 1, k === 3, i === 0]).twoSided = true;
        }
        from = to;
      }
    }
  }},

  cube: {scale: .95, lift: 0, build(faces, open) {
    const accents = ['1,1,1', '-1,0,1', '0,-1,-1'];
    for (const y of [-1, 0, 1]) for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      const a = open * [.75, -.5, 1.05][y + 1];
      box(faces, [x * .64, y * mix(.64, .72, open), z * .64], [.6, .6, .6], accents.includes(`${x},${y},${z}`) ? LIGHT : 0, 1,
        ([px, py, pz]) => [px * cos(a) - pz * sin(a), py, px * sin(a) + pz * cos(a)]);
    }
  }},

  king: {scale: .88, lift: .2, build(faces, open) {
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1])
      box(faces, [x * .78, -1.2, z * .78], [.78, .1, .78], (x + z) % 2 ? 0 : SHADE, 2);
    const move = open * open * (3 - 2 * open);
    const place = ([x, y, z]) => [x + mix(-.78, 0, move), y + sin(PI * move) * .55, z + mix(.78, 0, move)];
    lathe(faces, [[.36, -1.14], [.36, -1.02], [.3, -.94], [.31, -.88], [.2, -.76], [.15, -.45], [.13, -.1], [.15, .08],
      [.26, .13], [.26, .19], [.17, .24], [.2, .45], [.27, .66], [.22, .74], [.08, .8], [0, .8]], 0, 28, place);
    box(faces, [0, .97, 0], [.08, .34, .08], LIGHT, 1, place);
    box(faces, [0, 1, 0], [.25, .08, .08], LIGHT, 1, place);
  }},

  stage: {scale: 1.02, lift: .26, build(faces, open) {
    lathe(faces, [[1.5, -1.02], [1.5, -.9], [1.3, -.9], [1.1, -.9], [1.1, -.74], [.8, -.74], [.5, -.74], [.25, -.74], [0, -.74]], 0, 36);
    [1, 1.4, 1.75, 1.4, 1].forEach((full, i) => {
      const a = (i - 2) * .42, h = mix(.2, full, clamp((open - i * .1) / .6, 0, 1));
      box(faces, [0, -.73 + h / 2, 0], [.42, h, .05], i === 2 ? LIGHT : 0, 3,
        ([x, y, z]) => [x * cos(a) - (z - .95) * sin(a), y, x * sin(a) + (z - .95) * cos(a)]);
    });
    box(faces, [0, -.49, .3], [.26, .48, .2], LIGHT, 2);
  }}
};

let colors;
function readColors() {
  const probe = document.body.appendChild(document.createElement('i'));
  const read = name => {
    probe.style.color = `var(--${name})`;
    return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number);
  };
  const paper = read('paper'), ink = read('ink'), blue = read('blue');
  probe.remove();
  const css = c => `rgb(${c.map(Math.round)})`, blend = (c, t) => css(paper.map((p, i) => mix(p, c[i], t)));
  colors = {fill: [css(paper), blend(blue, .2), blend(ink, .13)], line: [css(ink), css(blue), css(ink)]};
}

const views = [...document.querySelectorAll('canvas[data-model]')].map((canvas, i) => ({
  canvas, ctx: canvas.getContext('2d'), model: MODELS[canvas.dataset.model], row: canvas.closest('article'),
  open: still ? 1 : 0, speed: 0, active: false, visible: false, base: MODELS[canvas.dataset.model].base ?? .55 + i * .35, turn: 0, yaw: null, pitch: 0
}));

function draw(view) {
  const {canvas, ctx, model, open} = view;
  const ratio = min(2, devicePixelRatio), W = Math.round(canvas.clientWidth * ratio), H = Math.round(canvas.clientHeight * ratio);
  if (!W) return;
  if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, {width: W, height: H});

  const faces = [];
  model.build(faces, clamp(open, 0, 1.08));
  const cy = cos(view.yaw ?? view.base), sy = sin(view.yaw ?? view.base), cp = cos(.42 + view.pitch), sp = sin(.42 + view.pitch);
  for (const face of faces) {
    face.screen = face.points.map(([px, py, pz]) => {
      const x = px * model.scale, y = (py + model.lift) * model.scale, z = pz * model.scale;
      const rx = x * cy - z * sy, rz = x * sy + z * cy, depth = y * sp + rz * cp, k = H * 1.32 / (5.2 - depth);
      return [W / 2 + rx * k, H / 2 - (y * cp - rz * sp) * k, depth];
    });
    const [a, b, c, d] = face.screen;
    face.front = (c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0]) > 0;
  }

  /* Umriss: Kante zwischen einer sichtbaren und einer abgewandten Fläche */
  for (const face of faces) {
    if (face.beside && face.front !== face.beside.front) face.edges[1] = face.beside.edges[3] = true;
    if (face.above && face.front !== face.above.front) face.edges[2] = face.above.edges[0] = true;
  }

  const shapes = [];
  for (const {screen, tone, edges, front, twoSided} of faces) {
    if (!front && !twoSided) continue;
    shapes.push({screen, color: colors.fill[tone], depth: screen.reduce((sum, p) => sum + p[2], 0) / 4});
    edges.forEach((on, i) => {
      if (!on) return;
      const line = [screen[i], screen[(i + 1) % 4]];
      shapes.push({screen: line, color: colors.line[tone], depth: (line[0][2] + line[1][2]) / 2 + (twoSided ? .01 : .12)});
    });
  }
  shapes.sort((a, b) => a.depth - b.depth);

  ctx.clearRect(0, 0, W, H);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const {screen, color} of shapes) {
    const isFace = screen.length > 2;
    ctx.beginPath();
    screen.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = (isFace ? .6 : 1.5) * ratio;
    if (isFace) {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.stroke();
  }
}

const pointer = {x: 0, y: 0};
let frame = 0, last = 0;
const wake = () => {
  if (frame || still) return;
  last = performance.now();
  frame = requestAnimationFrame(step);
};

function step(now) {
  const dt = min(.05, (now - last) / 1000);
  last = now;
  let moving = false;
  for (const view of views) {
    if (!view.visible) continue;
    const goal = view.active ? 1 : 0;
    view.speed = (view.speed + (goal - view.open) * 60 * dt) * exp(-12 * dt);
    view.open += view.speed * dt;
    if (view.active) view.spin = Math.max(0, view.spin - dt);
    if (view.active) view.turn += dt * .22 * min(1, view.spin);

    const box = view.canvas.getBoundingClientRect();
    const scrolled = (box.top + box.height / 2) / innerHeight - .5;
    const yaw = view.base - scrolled * 1.5 + view.turn + pointer.x * .3, pitch = pointer.y * .12;
    view.yaw = mix(view.yaw ?? yaw, yaw, 1 - exp(-7 * dt));
    view.pitch = mix(view.pitch, pitch, 1 - exp(-7 * dt));
    draw(view);
    moving ||= (view.active && view.spin > 0) || Math.abs(view.speed) > .002 || Math.abs(goal - view.open) > .002 || Math.abs(yaw - view.yaw) > .002 || Math.abs(pitch - view.pitch) > .002;
  }
  frame = moving ? requestAnimationFrame(step) : 0;
}

const redraw = () => { readColors(); views.forEach(draw); };
redraw();
new ResizeObserver(() => views.forEach(draw)).observe(document.body);
addEventListener('themechange', redraw);

if (!still) {
  /* Aktive Objekte drehen sich 4 Sekunden und ruhen dann (WCAG 2.2.2) */
  const setActive = (view, on) => { if (on && !view.active) view.spin = 4; view.active = on; wake(); };
  const seen = new IntersectionObserver(entries => {
    for (const entry of entries) views.find(v => v.canvas === entry.target).visible = entry.isIntersecting;
    wake();
  });
  views.forEach(view => seen.observe(view.canvas));
  addEventListener('scroll', wake, {passive: true});

  if (hasHover) {
    addEventListener('pointermove', event => {
      pointer.x = event.clientX / innerWidth * 2 - 1;
      pointer.y = event.clientY / innerHeight * 2 - 1;
      wake();
    }, {passive: true});
    for (const view of views) {
      view.row.addEventListener('pointerenter', () => setActive(view, true));
      view.row.addEventListener('pointerleave', () => setActive(view, false));
      view.row.addEventListener('focusin', () => setActive(view, true));
      view.row.addEventListener('focusout', () => setActive(view, false));
    }
  } else {
    /* Ohne Maus wird das Projekt aktiv, das gerade in der Bildschirmmitte steht */
    const centered = new IntersectionObserver(entries => {
      for (const entry of entries) setActive(views.find(v => v.canvas === entry.target), entry.isIntersecting);
    }, {rootMargin: '-38% 0px -38% 0px'});
    views.forEach(view => centered.observe(view.canvas));
  }
}
