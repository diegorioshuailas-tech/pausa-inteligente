// Movimiento e interacciones de la landing: intro, transiciones, recorrido con scroll y cupón deslizable
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } } };
const Eng = () => window.Coach3D || window.Body3D || (window.PI3D && PI3D.Humanoid);

// ---------- Pantalla de precarga: avanza con la carga real del modelo 3D ----------
const intro = $('#intro');
function closeIntro() {
  if (!intro || intro.dataset.done) return; intro.dataset.done = 1; ss.set('pi_intro', '1');
  intro.classList.add('out'); setTimeout(heroIn, 280);
  setTimeout(() => intro.remove(), 1100);
}
if (intro) {
  if (reduce || location.hash.startsWith('#app')) { intro.remove(); setTimeout(heroIn, 50); }
  else {
    let p = 0, real = false; const bar = $('#inBar'), pct = $('#inPct'), msg = $('#inMsg'), t0 = performance.now(), MIN = ss.get('pi_intro') ? 900 : 1800;
    const ready = window.CoachReady || Promise.resolve();
    ready.then(() => real = true, () => real = true); setTimeout(() => real = true, 5000);
    const tick = now => {
      if (!intro.isConnected || intro.dataset.done) return;
      const can = real && now - t0 > MIN;
      p = Math.min(can ? 100 : 94, p + (can ? 3.5 : Math.max(.35, (94 - p) * .035)));
      bar.style.transform = `scaleX(${p / 100})`; pct.textContent = Math.floor(p);
      msg.textContent = p < 45 ? 'Cargando el instructor 3D' : p < 90 ? 'Preparando las rutinas' : 'Todo listo';
      if (p >= 100) setTimeout(closeIntro, 220); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    $('#inSkip').addEventListener('click', closeIntro);
  }
}

// ---------- Botones: relleno desde el cursor ----------
document.addEventListener('pointermove', e => { const b = e.target.closest && e.target.closest('.btn'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });

// ---------- GSAP: entradas y revelados ----------
const G = !reduce && window.gsap && window.ScrollTrigger ? gsap : null;
if (G) gsap.registerPlugin(ScrollTrigger);
let heroDone = false;
function heroIn() {
  if (heroDone || !G) return; heroDone = true;
  const tl = G.timeline({ defaults: { ease: 'expo.out', duration: 1.1 } });
  tl.from('.sh .eyebrow', { y: 20, opacity: 0, duration: .6 })
    .from('.sh-title', { y: 80, opacity: 0, clipPath: 'inset(0 0 100% 0)' }, '-=.3')
    .from('.sh-lead', { y: 24, opacity: 0 }, '-=.75')
    .from('.sh-ctas .btn', { y: 20, opacity: 0, stagger: .08 }, '-=.8')
    .from('.trust > *', { y: 10, opacity: 0, stagger: .04, duration: .6 }, '-=.8')
    .from('.sh-sun', { scale: .6, opacity: 0, duration: 1.4 }, '-=1.2')
    .from('#phone', { y: 120, rotate: -14, opacity: 0, duration: 1.4 }, '-=1.3')
    .from('.fl', { y: 30, scale: .8, opacity: 0, stagger: .1, duration: .9 }, '-=.9');
}
if (G) {
  $$('.sec-head > p, .sec-head .eyebrow').forEach(el => G.from(el, { y: 30, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
  ScrollTrigger.batch('.tile, .perk, .plan, .faq details, [data-r]', { start: 'top 88%', once: true, onEnter: els => G.from(els, { y: 46, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, clearProps: 'transform,opacity' }) });
  G.fromTo('.cta-band', { clipPath: 'inset(6% 5% 0% 5% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 40px 40px 0 0)', ease: 'none', scrollTrigger: { trigger: '.cta-band', start: 'top 95%', end: 'top 35%', scrub: true } });
  G.to('.marquee .track', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });
  window.addEventListener('hashchange', () => setTimeout(() => ScrollTrigger.refresh(), 60));
}

// ---------- Números que cuentan ----------
window.PIcount = el => countUp(el);
function countUp(el) {
  const txt = el.textContent.trim(), m = txt.match(/^([\d.,]+)(.*)$/); if (!m) return;
  const dec = (m[1].split(',')[1] || '').length, target = parseFloat(m[1].replace(/\./g, '').replace(',', '.')), suf = m[2];
  const t0 = performance.now(), d = 1400;
  const f = now => { const p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 4); el.textContent = (target * e).toFixed(dec).replace('.', ',') + suf; if (p < 1) requestAnimationFrame(f); else el.textContent = txt; };
  requestAnimationFrame(f);
}
if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); io.unobserve(e.target); } }), { threshold: .6 });
  $$('.tile .big, .st b').forEach(el => io.observe(el));
}

// ---------- Inclinación del escenario del hero ----------
const hs = $('#heroStage');
if (hs && !reduce && matchMedia('(hover:hover)').matches) {
  hs.classList.add('tilt');
  hs.addEventListener('pointermove', e => { const r = hs.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; hs.style.transform = `perspective(1200px) rotateY(${x * 6}deg) rotateX(${-y * 5}deg)`; });
  hs.addEventListener('pointerleave', () => { hs.style.transform = ''; });
}

// ---------- Recorrido con scroll: el instructor acompaña cada paso ----------
const SC = [
  { m: 'posture', rec: 'posture', sel: [], act: null, ov: '<div class="ovc dark"><b>Tenés 8 min libres</b>Antes de “Reunión con cliente” · 14:52</div><div class="ovc"><b>Calendario</b>Solo libre u ocupado</div>' },
  { m: 'chest', rec: 'chest', sel: ['neck', 'shoulders'], act: 'neck', ov: '<div class="ovc"><b>¿Dónde sentís tensión?</b>Cuello y hombros · 4 de 5</div><div class="ovc"><b>Foco</b>Cansada</div>' },
  { m: 'neck', rec: 'neck', sel: ['neck'], act: 'neck', ov: '<div class="ovc"><b>Movilidad cervical y hombros</b>5 min · 5 pasos · junto al escritorio</div>' },
  { m: 'shoulders', rec: 'shoulders', sel: [], act: 'shoulders', ov: '<div class="ovc"><span class="t">0:45</span><b>Círculos de hombros</b>Exhalá al bajar</div><div class="ovc dark"><b>Paso 3 de 5</b>Podés pausar cuando quieras</div>' },
  { m: 'breath', rec: 'breath', sel: [], act: null, ov: '<div class="ovc"><b>4 de 5 pausas</b>Racha de 3 días · solo vos lo ves</div><div class="ovc dark"><b>Tensión 4 → 2</b>Pausa guardada</div>' }
];
const sCv = $('#storyCanvas');
if (sCv) {
  const E = Eng(); const coach = E ? new E(sCv, {}) : null; let cur = -1;
  window.PIstoryCoach = coach; window.PIstorySC = SC;
  const ov = $('#storyOv'), dots = $$('#storyDots i');
  const show = i => {
    if (i === cur) return; cur = i; const s = SC[i];
    $$('.sstep').forEach(a => a.classList.toggle('on', +a.dataset.s === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i));
    ov.innerHTML = s.ov;
    if (coach) { coach.setMovement(s.m); if (s.rec) coach.recommendedFor(s.rec); else coach.setView(s.v); coach.setSelected(s.sel); coach.setActiveZone(s.act); }
  };
  if (window.PIcapLoop) PIcapLoop(coach, $('#storyCap'));
  // cada paso se elige con un clic; mientras nadie toca, avanza solo cada 8 segundos
  const steps = $$('.sstep'); let auto = !reduce, timer = 0, visible = false;
  const go = (i, user) => { if (user) { auto = false; clearTimeout(timer); $('#como').classList.add('manual'); } show(i); steps.forEach(a => a.setAttribute('aria-pressed', a.classList.contains('on'))); if (auto) { clearTimeout(timer); timer = setTimeout(() => { if (auto && visible) go((cur + 1) % SC.length); else if (auto) timer = setTimeout(() => go(cur), 1000); }, 8000); } };
  steps.forEach(a => { a.setAttribute('role', 'button'); a.tabIndex = 0; a.addEventListener('click', () => go(+a.dataset.s, true)); a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(+a.dataset.s, true); } if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (cur + 1) % SC.length; go(n, true); steps[n].focus(); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (cur + SC.length - 1) % SC.length; go(n, true); steps[n].focus(); } }); });
  cur = -1; go(0);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (coach) coach.offscreen = !visible; }).observe(sCv);
}

// ---------- Cupón deslizable ----------
const knob = $('#tkKnob'), slide = $('#tkSlide'), ticket = $('#ticket');
if (knob) {
  let drag = null, x = 0;
  const max = () => slide.clientWidth - knob.clientWidth - 8;
  const set = v => { x = Math.max(0, Math.min(max(), v)); knob.style.transform = `translateX(${x}px)`; knob.setAttribute('aria-valuenow', Math.round(x / max() * 100)); };
  const open = () => {
    ticket.classList.add('open'); set(max()); knob.textContent = '✓';
    $('#tkCode').textContent = String(Math.floor(1000 + Math.random() * 9000)).split('').join(' ');
    $('#tkReset').hidden = false; slide.querySelector('em').textContent = 'Canjeado';
    if (G) G.fromTo('#tkCode', { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: .8, ease: 'back.out(2)' });
  };
  knob.addEventListener('pointerdown', e => { if (ticket.classList.contains('open')) return; drag = { sx: e.clientX - x }; knob.setPointerCapture(e.pointerId); knob.style.transition = 'none'; });
  knob.addEventListener('pointermove', e => { if (drag) set(e.clientX - drag.sx); });
  const end = () => { if (!drag) return; drag = null; knob.style.transition = 'transform .35s cubic-bezier(.23,1,.32,1)'; if (x > max() * .85) open(); else set(0); };
  knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
  knob.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'Enter') { knob.style.transition = 'transform .35s'; open(); } });
  $('#tkReset').addEventListener('click', () => { ticket.classList.remove('open'); knob.textContent = '→'; $('#tkCode').textContent = '· · · ·'; $('#tkReset').hidden = true; slide.querySelector('em').textContent = 'Deslizá para canjear'; set(0); });
}
}
