(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

  const hero = $('.hero'), pin = $('.hero-pin'), stage = $('.stage'), stageIn = $('.stage-in');
  const copy = $('.hero-copy'), line = $('.hero-line'), paper = $('.hero-paper');
  const petals = $$('.petal'), hands = $$('.hand');
  const drifts = $$('[data-drift]'), floats = $$('.drift'), closers = $$('.c-hand'), cradle = $('.cradle');
  const articles = $$('.services article'), dial = $('.dial'), dialPetals = $$('.dial use');

  // ---- measurements (taken once per resize, never while scrolling) ----
  let vw, vh, m = {};
  const pageTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  function measure() {
    vw = root.clientWidth; vh = pin.offsetHeight;
    m.hero = hero.offsetHeight - vh;
    // distance from the flower's resting place to the middle of the screen
    m.cx = vw / 2 - (stage.offsetLeft + stage.offsetWidth / 2);
    m.mid = vh / 2 + $('.nav').offsetHeight / 2; // middle of the area below the menu
    m.cy = m.mid - (stage.offsetTop + stage.offsetHeight * .312);
    m.stageW = stage.offsetWidth;
    m.drifts = drifts.map(el => pageTop(el.parentElement) + el.parentElement.offsetHeight / 2);
    const start = $('.start'); m.start = pageTop(start) + start.offsetHeight / 2;
    m.cradle = pageTop(cradle); m.cradleH = cradle.offsetHeight;
    m.articles = articles.map(el => pageTop(el) + el.offsetHeight / 2);
  }

  // ---- services: turn the flower so the current petal points at the text ----
  let current = -1;
  function setService(i) {
    if (i === current) return;
    current = i;
    articles.forEach((a, n) => a.classList.toggle('on', n === i));
    dialPetals.forEach((p, n) => p.classList.toggle('on', n === i));
    dial.style.transform = `rotate(${(vw > 820 ? 90 : 180) - i * 45}deg)`;
  }

  // ---- scroll + pointer parallax ----
  let y = scrollY, mx = 0, my = 0, tx = 0, ty = 0, running = false;
  function draw() {
    const p = clamp(y / m.hero);
    if (y < m.hero + vh * 1.2) {
      const open = span(p, .02, .6);
      stage.style.transform = `translate3d(${m.cx * open}px,${m.cy * open}px,0)`;
      hands.forEach(h => {
        const s = +h.dataset.hand;
        h.style.transform = `translate3d(${s * open * vw * .62 - mx * 10}px,${open * vh * .34 - my * 8}px,0) rotate(${s * open * 34}deg)`;
      });
      const r = m.stageW * .145;
      petals.forEach((el, i) => {
        const a = i * Math.PI / 4, far = open + span(p, .6, 1) * .12;
        const dx = Math.sin(a) * (vw * .45 - r) * far, dy = -Math.cos(a) * (vh * .385 - r) * far;
        el.style.transform = `translate3d(${dx + mx * 12}px,${dy + my * 10}px,0) rotate(${open * 45 * (i % 2 ? 1 : -1) * .5}deg) scale(${1 + open * .25})`;
      });
      const gone = span(p, .02, .26);
      copy.style.opacity = 1 - gone;
      copy.style.translate = `0 ${-gone * vh * .22}px`;
      copy.inert = gone > .9;
      const seen = span(p, .42, .66);
      line.style.opacity = seen;
      line.style.scale = .86 + seen * .14;
    }
    drifts.forEach((el, i) => {
      const d = clamp((m.drifts[i] - y - vh / 2) / vh, -1, 1);
      el.style.transform = `translate3d(${d * vw * .26 * -el.dataset.drift}px,0,0)`;
    });
    const s = m.start - y - vh / 2;
    if (Math.abs(s) < vh * 2) floats.forEach(el => { el.style.transform = `translate3d(0,${s * el.dataset.speed}px,0)`; });
    // closing hands: come together around the phone number
    const c = 1 - span((y + vh - m.cradle) / (m.cradleH * .5 + vh * .4), .1, 1);
    closers.forEach(el => {
      const d = +el.dataset.close;
      el.style.transform = `translate3d(${d * c * vw * .3}px,${c * vh * .3}px,0) rotate(${d * c * 26}deg)`;
    });
  }
  function pickService() {
    const ref = scrollY + innerHeight * (vw > 820 ? .52 : .6);
    let best = 0;
    m.articles.forEach((t, i) => { if (Math.abs(t - ref) < Math.abs(m.articles[best] - ref)) best = i; });
    setService(best);
  }
  function tick() {
    y += (scrollY - y) * .16; mx += (tx - mx) * .07; my += (ty - my) * .07;
    if (Math.abs(scrollY - y) < .3) y = scrollY;
    draw();
    running = y !== scrollY || Math.abs(tx - mx) + Math.abs(ty - my) > .004;
    if (running) requestAnimationFrame(tick);
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };

  measure(); pickService();
  addEventListener('scroll', () => { pickService(); if (!calm) wake(); }, { passive: true });
  const remeasure = () => { measure(); const i = current; current = -1; setService(i); if (!calm) draw(); };
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  if (!calm) {
    draw();
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => {
      tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; if (scrollY < m.hero + vh) wake();
    }, { passive: true });
  }

  // ---- opening: petals bloom, light opens, hands rise, headline arrives ----
  if (root.classList.contains('intro')) {
    const out = 'cubic-bezier(.2,.8,.2,1)', both = 'both', all = [];
    const play = (el, frames, duration, delay, easing = out) => { const a = el.animate(frames, { duration, delay, easing, fill: both }); all.push(a); return a; };
    const from = `translate(${m.cx}px,${m.cy}px) scale(1.15)`;
    stageIn.style.transformOrigin = '50% 31.2%';
    petals.forEach((el, i) => {
      const svg = el.firstElementChild;
      play(svg, [{ transform: 'rotate(-110deg) scale(0)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], 900, 150 + i * 95);
      play(svg, [{ color: '#d9b27c' }, { color: '#5a3528' }], 500, 1500, 'ease');
    });
    const ox = vw / 2, oy = m.mid;
    play(paper, [{ clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(${Math.hypot(ox, oy) + 10}px at ${ox}px ${oy}px)` }], 1100, 1450, 'cubic-bezier(.7,0,.2,1)');
    hands.forEach(h => {
      const s = +h.dataset.hand;
      play(h.firstElementChild, [{ transform: `translate(${s * 45}%,75%) rotate(${s * 50}deg)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], 1300, 1650);
    });
    play(stageIn, [{ transform: from }, { transform: 'none' }], 1100, 2650, 'cubic-bezier(.6,0,.15,1)');
    copy.style.visibility = 'visible';
    $$('.line > span').forEach((el, i) => play(el, [{ transform: 'translateY(115%)' }, { transform: 'none' }], 1000, 3050 + i * 110));
    const last = play($('.hero-sub'), [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], 800, 3400);
    const navIn = setTimeout(() => $('.nav').style.transform = 'none', 3100);
    const done = () => {
      clearTimeout(navIn); all.forEach(a => a.cancel());
      root.classList.remove('intro'); $('.nav').style.transform = ''; copy.style.visibility = '';
    };
    last.finished.then(done, () => {});
    // any sign of impatience fast-forwards the rest
    const hurry = () => all.forEach(a => { a.playbackRate = 3.5; });
    ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, hurry, { once: true, passive: true }));
  }

  // ---- "What brings you here?" ----
  const picks = $$('.picks li'), choices = $$('.choices button'), link = $('#pick-link'), label = $('.result-label');
  function choose(btn) {
    choices.forEach(b => b.setAttribute('aria-pressed', b === btn));
    const on = btn.dataset.on.split(',').map(Number);
    picks.forEach((li, i) => { li.classList.toggle('on', on.includes(i)); li.setAttribute('aria-hidden', !on.includes(i)); });
    label.textContent = `We’d start with these ${on.length === 3 ? 'three' : 'four'}:`;
    const names = on.map(i => picks[i].textContent).join(', ');
    link.href = 'https://wa.me/919840631017?text=' + encodeURIComponent(`Hello Thashya & Co. ${btn.textContent.trim()}. I’d like to talk about: ${names}.`);
  }
  choices.forEach(b => b.addEventListener('click', () => choose(b)));
  choose(choices[0]);
})();
