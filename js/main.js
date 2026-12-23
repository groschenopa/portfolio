/* danielmartin.fyi – die Seite funktioniert vollständig ohne dieses Skript. */

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const root = document.documentElement;

/* ── Hell und Dunkel: folgt dem System, bis jemand den Schalter benutzt ── */
const themeButton = document.querySelector('.theme');
const systemDark = matchMedia('(prefers-color-scheme: dark)');

if (themeButton) {
  const isDark = () => (root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light')) === 'dark';
  const render = () => {
    themeButton.classList.toggle('is-dark', isDark());
    themeButton.setAttribute('aria-label', isDark() ? themeButton.dataset.light : themeButton.dataset.dark);
    const paper = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => { meta.content = paper; });
    dispatchEvent(new Event('themechange'));
  };
  const toggle = () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('dm-theme', root.dataset.theme); } catch { /* gilt dann nur für diesen Besuch */ }
    render();
  };

  themeButton.hidden = false;
  render();
  systemDark.addEventListener('change', render);
  themeButton.addEventListener('click', async () => {
    if (!document.startViewTransition || reduced.matches) return toggle();
    const {left, top, width, height} = themeButton.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    root.classList.add('is-switching');
    const transition = document.startViewTransition(toggle);
    transition.finished.finally(() => root.classList.remove('is-switching'));
    await transition.ready;
    root.animate(
      {clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`]},
      {duration: 600, easing: 'cubic-bezier(.3, 0, .1, 1)', pseudoElement: '::view-transition-new(root)'}
    );
  });
}

/* ── Claim: Der Entwurf wird zum Klartext gekürzt ── */
const claim = document.querySelector('.claim');
const draft = document.querySelector('#draft');
const editButton = document.querySelector('.edit');

if (claim && draft && editButton) {
  const PENCIL_SPEED = 10;   // ms pro gestrichenem Zeichen
  const finalText = claim.textContent.replace(/\s+/g, ' ').trim();
  claim.replaceChildren(draft.content.cloneNode(true));
  const draftText = [...claim.childNodes].filter(node => node.nodeName !== 'INS').map(node => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll?.('ins').forEach(added => added.remove());
    return copy.textContent;
  }).join('').replace(/\s+/g, ' ').trim();
  /* Die Buchstaben stehen einzeln im Dokument, vorgelesen wird immer der ganze Satz */
  const setLabel = isDraft => claim.setAttribute('aria-label', isDraft ? draftText : finalText);
  setLabel(false);
  const words = [...claim.querySelectorAll('.keep')];
  const kept = [...claim.querySelectorAll('.keep, ins')];
  const cuts = [...claim.querySelectorAll('del')];

  /* Buchstaben einzeln setzen, damit sie auf die Maus reagieren */
  const letters = words.flatMap(word => {
    word.replaceChildren(...[...word.textContent].map(char => Object.assign(document.createElement('span'), {className: 'letter', textContent: char})));
    return [...word.children].map(element => ({element, near: 0}));
  });

  let strikeTime = 0;
  for (const cut of cuts) {
    const duration = cut.textContent.length * PENCIL_SPEED;
    cut.style.setProperty('--dur', `${duration}ms`);
    cut.style.setProperty('--delay', `${strikeTime}ms`);
    strikeTime += duration;
  }
  for (const added of claim.querySelectorAll('ins')) added.style.setProperty('--delay', `${strikeTime}ms`);

  /* Platz für den höheren der beiden Zustände, damit darunter nichts springt */
  const reserveHeight = () => {
    const wasDraft = claim.classList.contains('is-draft');
    claim.style.minHeight = '';
    const heights = [true, false].map(state => {
      claim.classList.toggle('is-draft', state);
      return claim.offsetHeight;
    });
    claim.classList.toggle('is-draft', wasDraft);
    claim.style.minHeight = `${Math.max(...heights)}px`;
  };

  /* Zustand wechseln und die bleibenden Wörter von alter zu neuer Position bewegen */
  const switchTo = async isDraft => {
    const before = kept.map(word => word.getBoundingClientRect());
    claim.classList.toggle('is-draft', isDraft);
    if (reduced.matches) return;
    await Promise.all(kept.map((word, i) => {
      const after = word.getBoundingClientRect();
      const x = before[i].left - after.left;
      const y = before[i].top - after.top;
      const sx = before[i].width / after.width, sy = before[i].height / after.height;
      return word.animate(
        [{transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`}, {transform: 'none'}],
        {duration: 720, easing: 'cubic-bezier(.2, .8, .2, 1)'}
      ).finished;
    }));
  };

  const setButton = isDraft => {
    setLabel(isDraft);
    editButton.textContent = isDraft ? editButton.dataset.cut : editButton.dataset.restore;
    editButton.hidden = false;
  };

  const cut = async () => {
    claim.classList.add('is-struck');
    if (!reduced.matches) await wait(strikeTime + 250);
    claim.classList.add('is-fading');
    if (!reduced.matches) await wait(250);
    await switchTo(false);
    claim.classList.remove('is-struck', 'is-fading');
  };

  const restore = async () => {
    claim.classList.add('is-fading');
    const moving = switchTo(true);
    claim.classList.remove('is-fading');
    await moving;
  };

  let busy = false;
  const run = async action => {
    if (busy) return;
    busy = true;
    for (const letter of letters) { letter.near = 0; letter.element.style.removeProperty('--near'); }
    await action();
    setButton(claim.classList.contains('is-draft'));
    busy = false;
  };

  editButton.addEventListener('click', () => run(claim.classList.contains('is-draft') ? cut : restore));
  addEventListener('resize', reserveHeight);

  /* Unter der Maus werden die Buchstaben schmal und leicht */
  const RADIUS = 230;
  let mouse = null, frame = 0;
  const react = () => {
    frame = 0;
    if (busy || claim.classList.contains('is-draft')) return;
    const boxes = letters.map(({element}) => element.getBoundingClientRect());
    let moving = false;
    letters.forEach((letter, i) => {
      const {left, top, width, height} = boxes[i];
      const distance = mouse ? Math.hypot(mouse.x - left - width / 2, (mouse.y - top - height / 2) * 1.2) : Infinity;
      const goal = Math.max(0, 1 - distance / RADIUS);
      if (Math.abs(goal - letter.near) < .004) letter.near = goal;
      else { letter.near += (goal - letter.near) * .16; moving = true; }
      letter.element.style.setProperty('--near', letter.near.toFixed(3));
    });
    if (moving) frame = requestAnimationFrame(react);
  };
  if (matchMedia('(hover: hover) and (min-width: 761px)').matches && !reduced.matches) {
    const follow = position => { mouse = position; frame ||= requestAnimationFrame(react); };
    claim.addEventListener('pointermove', event => follow({x: event.clientX, y: event.clientY}));
    claim.addEventListener('pointerleave', () => follow(null));
  }

  await document.fonts.load('700 1em "Mona Sans"').catch(() => {});
  const autoplay = root.classList.contains('will-edit');
  claim.classList.toggle('is-draft', autoplay);
  reserveHeight();
  claim.classList.add('is-ready');
  if (autoplay) run(async () => { await wait(1400); await cut(); });
  else setButton(false);
}

/* ── Klartext-Regler: ein Thema, drei Zielgruppen ── */
const levels = document.querySelector('.levels');
if (levels) {
  const range = levels.querySelector('input');
  const texts = [...levels.querySelectorAll('.level')];
  const labels = [...levels.querySelectorAll('.ticks button')];
  const show = index => {
    range.value = index;
    range.style.setProperty('--fill', `${index / (labels.length - 1) * 100}%`);
    range.setAttribute('aria-valuetext', labels[index].textContent);
    texts.forEach((text, i) => text.classList.toggle('is-shown', i === index));
    labels.forEach((label, i) => label.setAttribute('aria-pressed', i === index));
  };
  levels.classList.add('is-live');
  range.addEventListener('input', () => show(Number(range.value)));
  labels.forEach((label, i) => label.addEventListener('click', () => show(i)));
  show(0);
}

/* ── Die 3D-Objekte laden erst, wenn sie gebraucht werden ── */
const projects = document.querySelector('.projects');
if (projects) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    import('./objects.js?v=29');
  }, {rootMargin: '600px'}).observe(projects);
}

/* ── E-Mail-Adresse kopieren ── */
const copyButton = document.querySelector('[data-copy]');
if (copyButton && navigator.clipboard) {
  const label = copyButton.textContent, status = copyButton.nextElementSibling;
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.copy);
      copyButton.textContent = copyButton.dataset.done;
    } catch {
      copyButton.textContent = copyButton.dataset.failed;
    }
    status.textContent = copyButton.textContent;
    await wait(2200);
    copyButton.textContent = label;
    status.textContent = '';
  });
}

/* ── Für alle, die hier mitlesen ── */
if (document.body.dataset.hello) console.log(document.body.dataset.hello);

/* ↑↑↓↓←→←→BA, auf dem Handy dieselben Richtungen gewischt */
const play = () => import('./game.js?v=29').then(game => game.open());
const CODE = 'up up down down left right left right';
let moves = [];
const enter = (move, code) => {
  moves = [...moves, move].slice(-code.split(' ').length);
  if (moves.join(' ') !== code) return;
  moves = [];
  play();
};
addEventListener('keydown', event => enter(event.key.toLowerCase().replace('arrow', ''), CODE + ' b a'));

let touch = null;
addEventListener('touchstart', event => { touch = event.touches.length === 1 ? event.touches[0] : null; }, {passive: true});
addEventListener('touchend', event => {
  if (!touch) return;
  const x = event.changedTouches[0].clientX - touch.clientX, y = event.changedTouches[0].clientY - touch.clientY;
  if (Math.max(Math.abs(x), Math.abs(y)) < 30) moves = [];
  else enter(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'), CODE);
}, {passive: true});
