/* Buzzword-Alarm: Easteregg hinter dem Konami-Code. Lädt erst, wenn jemand ihn eingibt.
   Zwei Spielarten: 30 Sekunden mit Rotstift, Finger oder Tastatur, oder in Ruhe ohne Zeitdruck und Bewegung. */

const TEXT = {
  de: {
    title: 'Buzzword-Alarm!',
    intro: 'Du hast 30 Sekunden und einen Rotstift. Streich die Buzzwords durch, aber lass den Klartext stehen.',
    how: 'Zieh mit der Maus oder dem Finger durch die Wörter oder tipp sie an. An der Tastatur drückst du ihren Anfangsbuchstaben.',
    start: 'Rotstift zücken', calm: 'In Ruhe streichen', close: 'Zurück zur Seite', again: 'Noch eine Runde', done: 'Fertig gestrichen',
    calmIntro: 'Welche Wörter können weg? Du hast alle Zeit der Welt.',
    points: 'Punkte', time: 'Sekunden', oops: 'Halt, das war Klartext!', combo: n => `${n} auf einen Streich!`,
    score: n => n === 1 ? '1 Punkt' : `${n} Punkte`,
    summary: (cut, missed, wrong) => `${cut} ${cut === 1 ? 'Buzzword' : 'Buzzwords'} gestrichen, ${missed} durchgerutscht${wrong ? `, ${wrong}-mal Klartext erwischt` : ', kein Klartext verletzt'}.`,
    ranks: ['Da geht noch was.', 'Solider Rotstift!', 'Endgegner aller Floskeln!'],
    talk: 'Wir können uns also gerne auch erst mal über Spiele unterhalten: ', subject: n => `Buzzword-Alarm: ${n} Punkte`,
    buzz: ['Synergien', 'Paradigmenwechsel', 'ganzheitlich', 'Quick Win', 'Thought Leadership', 'Deep Dive', 'skalierbar', 'disruptiv', 'Mindset', 'Stakeholder', 'Game-Changer', 'Value Proposition', 'Best-in-Class', 'Learnings', 'proaktiv', 'Ökosystem', 'Leuchtturmprojekt', 'zukunftsfähig', 'Hebelwirkung', 'Transformationsreise', 'Customer Centricity', 'Impact'],
    plain: ['Danke', 'Nein', 'Feierabend', 'Kaffee', 'Hilfe', 'Warum?', 'Zuhören', 'Fertig', 'Bitte', 'Moin', 'Geld', 'Pause'],
  },
  en: {
    title: 'Buzzword alert!',
    intro: 'You have 30 seconds and a red pencil. Strike out the buzzwords, but leave the plain words alone.',
    how: 'Drag through the words with your mouse or finger, or tap them. On a keyboard, press their first letter.',
    start: 'Grab the pencil', calm: 'Take my time', close: 'Back to the site', again: 'Play again', done: 'All done',
    calmIntro: 'Which words can go? Take all the time you need.',
    points: 'Points', time: 'Seconds', oops: 'Hey, that one was clear!', combo: n => `${n} in one stroke!`,
    score: n => n === 1 ? '1 point' : `${n} points`,
    summary: (cut, missed, wrong) => `${cut} ${cut === 1 ? 'buzzword' : 'buzzwords'} struck, ${missed} got away, ${wrong ? `${wrong} plain ${wrong === 1 ? 'word' : 'words'} hit` : 'no plain words harmed'}.`,
    ranks: ['There’s more in you.', 'Solid pencil work!', 'Final boss of buzzwords!'],
    talk: 'So yes, we can happily talk games first: ', subject: n => `Buzzword alert: ${n} points`,
    buzz: ['synergies', 'paradigm shift', 'holistic', 'quick win', 'thought leadership', 'deep dive', 'scalable', 'disruptive', 'mindset', 'stakeholder', 'game-changer', 'value proposition', 'best-in-class', 'leverage', 'proactive', 'ecosystem', 'north star', 'future-proof', 'circle back', 'transformation journey', 'customer-centric', 'impact'],
    plain: ['thanks', 'no', 'lunch', 'coffee', 'help', 'why?', 'listen', 'done', 'please', 'hello', 'money', 'break'],
  },
};

const CSS = `
.game{position:fixed; inset:0; width:100%; height:100%; max-width:none; max-height:none; margin:0; padding:0; border:0; overflow:hidden; background:#141F4A; color:#EDF0FA; color-scheme:dark; --blue:#A8BCFF; --red:#FF7869; --ink-soft:#B4BDDB}
.game::backdrop{background:#141F4A}
.game[open]{animation:game-in .5s cubic-bezier(.3, 0, .1, 1)}
@keyframes game-in{from{clip-path:circle(0)}to{clip-path:circle(100%)}}
html:has(.game[open]){overflow:hidden}
.game .panel{position:relative; height:100%; overflow:auto; padding:clamp(28px, 7vw, 96px) var(--pad); display:grid; align-content:center; justify-items:start; gap:clamp(18px, 2.4vw, 30px)}
.game h2{font-size:clamp(2.3rem, 9vw, 7.6rem); line-height:.98; letter-spacing:-.035em; font-weight:760; font-stretch:112%; outline:none}
.game p{max-width:34em}
.game .big{font-size:var(--size-lead); line-height:1.35}
.game .actions{display:flex; flex-wrap:wrap; align-items:center; gap:14px 30px}
.game .actions button{min-height:44px; color:var(--blue); text-decoration:underline; text-decoration-thickness:.07em; text-underline-offset:.18em}
.game .actions .main{padding:12px 22px; background:#EDF0FA; color:#141F4A; font-weight:700; text-decoration:none}
.game .actions button:hover{text-decoration-thickness:.14em} .game .actions .main:hover{background:#fff}
.game .field{position:absolute; inset:0; overflow:hidden; touch-action:none; user-select:none; -webkit-user-select:none; cursor:crosshair; outline:none}
.game canvas{position:absolute; inset:0; width:100%; height:100%; pointer-events:none}
.game .hud{position:absolute; inset:0 0 auto; padding:20px var(--pad); display:flex; justify-content:space-between; gap:20px; font-variant-numeric:tabular-nums; pointer-events:none}
.game .hud b{font-size:1.6em; font-weight:760; margin-right:.25em}
.game .note{position:absolute; left:0; right:0; top:84px; max-width:none; text-align:center; font-size:var(--size-lead); font-weight:700; pointer-events:none}
.game .flying{position:absolute; left:0; top:0; white-space:nowrap; line-height:1.25; font-size:clamp(2.1rem, 4.6vw, 3.9rem); letter-spacing:-.015em; font-weight:700; will-change:transform; pointer-events:none}
.game .buzz{font-stretch:75%} .game .plain{font-stretch:114%}
.game .choices{display:flex; flex-wrap:wrap; gap:10px 26px; list-style:none; max-width:60rem}
.game .choices button{min-height:44px; font-size:clamp(1.4rem, 2.8vw, 2.2rem); line-height:1.2; font-weight:650; font-stretch:90%}
.game .choices button:hover{color:var(--blue)}
.game .choices [aria-pressed="true"]{color:var(--ink-soft); text-decoration:line-through; text-decoration-color:var(--red); text-decoration-thickness:.12em}
@media (prefers-reduced-motion:reduce){.game[open]{animation:none}}
`;

const lang = document.documentElement.lang === 'en' ? 'en' : 'de';
const t = TEXT[lang];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ROUND = 30;
let dialog, stop = () => {};

const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};
const button = (text, onclick, className = '') => make('button', {type: 'button', textContent: text, onclick, className});
const shuffle = list => list.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
const show = (content, focus) => { stop(); stop = () => {}; dialog.replaceChildren(content); focus.focus(); };

export function open() {
  if (dialog?.open) return;
  if (!dialog) {
    document.head.append(make('style', {textContent: CSS}));
    dialog = make('dialog', {className: 'game'});
    dialog.setAttribute('aria-labelledby', 'game-title');
    dialog.addEventListener('close', () => { if (dialog.open) return; stop(); stop = () => {}; dialog.replaceChildren(); });
    document.body.append(dialog);
  }
  dialog.showModal();
  intro();
}

const heading = text => make('h2', {id: 'game-title', tabIndex: -1, textContent: text});

function intro() {
  const title = heading(t.title);
  const arcade = button(t.start, arcadeRound), calm = button(t.calm, calmRound);
  const [first, second] = reduced.matches ? [calm, arcade] : [arcade, calm];
  first.className = 'main';
  show(make('div', {className: 'panel'}, title, make('p', {className: 'big', textContent: t.intro}), make('p', {textContent: t.how}),
    make('div', {className: 'actions'}, first, second, button(t.close, () => dialog.close()))), title);
}

function result({points, cut, missed, wrong}, again) {
  const share = cut / Math.max(1, cut + missed + wrong);
  const title = heading(t.score(points));
  const mail = make('a', {href: `mailto:hallo@danielmartin.fyi?subject=${encodeURIComponent(t.subject(points))}`, textContent: 'hallo@danielmartin.fyi'});
  show(make('div', {className: 'panel'}, title,
    make('p', {className: 'big', textContent: `${t.ranks[share > .85 ? 2 : share > .5 ? 1 : 0]} ${t.summary(cut, missed, wrong)}`}),
    make('p', {}, t.talk, mail),
    make('div', {className: 'actions'}, button(t.again, again, 'main'), button(t.close, () => dialog.close()))), title);
}

/* ── In Ruhe: alle Wörter stehen still, jedes ist ein Schalter ── */
function calmRound() {
  const buzz = shuffle(t.buzz).slice(0, 9), plain = shuffle(t.plain).slice(0, 5);
  const title = heading(t.calmIntro);
  title.style.fontSize = 'var(--size-title)';
  const choices = shuffle([...buzz, ...plain]).map(word => {
    const choice = button(word, () => choice.setAttribute('aria-pressed', choice.getAttribute('aria-pressed') !== 'true'));
    choice.setAttribute('aria-pressed', 'false');
    return choice;
  });
  const list = make('ul', {className: 'choices'}, ...choices.map(choice => make('li', {}, choice)));
  list.setAttribute('role', 'list');
  const finish = () => {
    const struck = choices.filter(choice => choice.getAttribute('aria-pressed') === 'true').map(choice => choice.textContent);
    const cut = struck.filter(word => buzz.includes(word)).length, wrong = struck.length - cut;
    result({points: Math.max(0, cut - wrong * 2), cut, wrong, missed: buzz.length - cut}, calmRound);
  };
  show(make('div', {className: 'panel'}, title, list,
    make('div', {className: 'actions'}, button(t.done, finish, 'main'), button(t.close, () => dialog.close()))), title);
}

/* ── 30 Sekunden: Wörter fliegen in Bögen durchs Bild, der Rotstift trennt sie durch ── */
function arcadeRound() {
  const canvas = make('canvas'), ctx = canvas.getContext('2d');
  const points = make('b', {textContent: '0'}), time = make('b', {textContent: ROUND});
  const note = make('p', {className: 'note'});
  const field = make('div', {className: 'field', tabIndex: 0}, make('h2', {id: 'game-title', className: 'sr', textContent: t.title}), canvas,
    make('div', {className: 'hud'}, make('span', {}, points, t.points), make('span', {}, time, t.time)), note);
  field.setAttribute('role', 'application');
  field.setAttribute('aria-label', t.how);

  const score = {points: 0, cut: 0, missed: 0, wrong: 0};
  const flying = new Set(), trail = [];
  let deck = [], frame = 0, last = performance.now(), left = ROUND, untilNext = .2, pen = null, stroke = 0, noteTimer = 0;

  const resize = () => {
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const say = text => {
    note.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.textContent = ''; }, 1100);
  };

  /* Nie zwei Wörter mit gleichem Anfangsbuchstaben gleichzeitig, sonst wäre die Tastatur nicht eindeutig */
  const launch = () => {
    if (deck.length < 6) deck = [...deck, ...shuffle([...t.buzz.map(text => ({text, buzz: true})), ...t.plain.map(text => ({text, buzz: false}))])];
    const inAir = [...flying].map(word => word.key);
    const index = deck.findIndex(({text}) => !inAir.includes(text[0].toLowerCase()));
    if (index < 0) return;
    const [{text, buzz}] = deck.splice(index, 1);
    const element = make('span', {className: `flying ${buzz ? 'buzz' : 'plain'}`, textContent: text});
    field.append(element);
    const w = element.offsetWidth, h = element.offsetHeight, room = Math.max(0, innerWidth - w - 32);
    const duration = 2.9 + Math.random() * .8, rise = innerHeight * (.55 + Math.random() * .27) + h;
    const from = 16 + Math.random() * room, to = 16 + Math.random() * room;
    flying.add({element, text, buzz, key: text[0].toLowerCase(), w, h, duration, rise, from, to: from + (to - from) * .45, tilt: (Math.random() - .5) * 14, age: 0, x: from, y: innerHeight});
  };

  const strike = (word, slope = -.12, swiped = false) => {
    flying.delete(word);
    const {element, w, h, x, y, tilt, buzz} = word;
    if (buzz) { score.cut++; stroke++; score.points += stroke; if (stroke > 1) say(t.combo(stroke)); }
    else { score.wrong++; score.points = Math.max(0, score.points - 2); say(t.oops); }
    points.textContent = score.points;
    /* Entlang des Strichs in zwei Hälften teilen */
    const reach = Math.max(-h * .3, Math.min(h * .3, slope * w / 2)), a = h / 2 - reach, b = h / 2 + reach;
    for (const side of [-1, 1]) {
      const half = element.cloneNode(true), edge = side < 0 ? -h : h * 2;
      half.style.clipPath = `polygon(0 ${edge}px, 0 ${a}px, ${w}px ${b}px, ${w}px ${edge}px)`;
      if (!buzz) half.style.color = 'var(--red)';
      field.append(half);
      const start = `translate(${x}px, ${y}px) rotate(${tilt}deg)`;
      half.animate(
        [{transform: start, opacity: 1}, {transform: `translate(${x + side * 46}px, ${y + (side < 0 ? 90 : 210)}px) rotate(${tilt + side * 16}deg)`, opacity: 0}],
        {duration: reduced.matches ? 1 : 720, easing: 'cubic-bezier(.3, 0, .8, .6)'}
      ).finished.then(() => half.remove(), () => half.remove());
    }
    if (!swiped) trail.push({x1: x - 14, y1: y + a, x2: x + w + 14, y2: y + b, life: 1});
    element.remove();
  };

  const crosses = (word, x1, y1, x2, y2) => {
    let from = 0, to = 1;
    for (const [start, delta, low, high] of [[x1, x2 - x1, word.x, word.x + word.w], [y1, y2 - y1, word.y, word.y + word.h]]) {
      if (Math.abs(delta) < .001) { if (start < low || start > high) return false; continue; }
      const a = (low - start) / delta, b = (high - start) / delta;
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    return from <= to;
  };
  const cutAlong = (x1, y1, x2, y2) => {
    const slope = Math.abs(x2 - x1) > 4 ? (y2 - y1) / (x2 - x1) : -.12;
    for (const word of [...flying]) if (crosses(word, x1, y1, x2, y2)) strike(word, slope, x1 !== x2 || y1 !== y2);
  };

  field.addEventListener('pointerdown', event => {
    if (event.button) return;
    field.setPointerCapture(event.pointerId);
    pen = {x: event.clientX, y: event.clientY};
    stroke = 0;
    cutAlong(pen.x, pen.y, pen.x, pen.y);
  });
  field.addEventListener('pointermove', event => {
    if (!pen) return;
    trail.push({x1: pen.x, y1: pen.y, x2: event.clientX, y2: event.clientY, life: 1});
    cutAlong(pen.x, pen.y, event.clientX, event.clientY);
    pen = {x: event.clientX, y: event.clientY};
  });
  for (const type of ['pointerup', 'pointercancel']) field.addEventListener(type, () => { pen = null; });
  field.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const word = [...flying].find(({key}) => key === event.key.toLowerCase());
    if (word) { stroke = 0; strike(word); }
  });

  const step = now => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    left -= dt;
    time.textContent = Math.max(0, Math.ceil(left));
    untilNext -= dt;
    if (left > 1.5 && untilNext <= 0) {
      const wave = Math.random() < .3 ? 3 : Math.random() < .5 ? 2 : 1;
      for (let i = 0; i < wave && flying.size < (innerWidth < 600 ? 4 : 6); i++) launch();
      untilNext = .75 + Math.random() * .55 + (left / ROUND) * .35;
    }
    for (const word of flying) {
      word.age += dt / word.duration;
      word.x = word.from + (word.to - word.from) * word.age;
      word.y = innerHeight + 10 - word.rise * 4 * word.age * (1 - word.age);
      word.element.style.transform = `translate(${word.x}px, ${word.y}px) rotate(${word.tilt}deg)`;
      if (word.age >= 1) { flying.delete(word); word.element.remove(); if (word.buzz) score.missed++; }
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.strokeStyle = '#FF7869';
    ctx.lineCap = 'round';
    for (const line of trail) {
      line.life -= dt * 3.2;
      if (line.life <= 0) continue;
      ctx.lineWidth = 1 + 7 * line.life;
      ctx.beginPath();
      ctx.moveTo(line.x1, line.y1);
      ctx.lineTo(line.x2, line.y2);
      ctx.stroke();
    }
    while (trail.length && trail[0].life <= 0) trail.shift();
    if (left <= 0 && !flying.size) return result(score, arcadeRound);
    frame = requestAnimationFrame(step);
  };

  show(field, field);
  addEventListener('resize', resize);
  stop = () => { cancelAnimationFrame(frame); clearTimeout(noteTimer); removeEventListener('resize', resize); };
  resize();
  document.fonts.load('700 2em "Mona Sans"').finally(() => { last = performance.now(); if (field.isConnected) frame = requestAnimationFrame(step); });
}
