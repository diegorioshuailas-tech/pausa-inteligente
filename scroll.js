// Scroll suave (Lenis) + ScrollTrigger: títulos que suben palabra por palabra, rutinas en horizontal,
// el instructor que avanza con el scroll y la sección de empresas interactiva.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = !reduce && window.gsap && window.ScrollTrigger ? gsap : null;
const desk = () => matchMedia('(min-width: 901px)').matches;
const landingOn = () => { const l = $('#landing'); return !l || !l.hidden; };

// ---------- Lenis ----------
let lenis = null;
if (G && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
  window.PIlenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
const goTo = (target, off = -72) => { if (lenis) lenis.scrollTo(target, { offset: off, duration: 1.3 }); else (typeof target === 'string' ? $(target) : target).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || !landingOn()) return;
  const id = a.getAttribute('href').slice(1); if (!id || id.startsWith('app')) return;
  const el = document.getElementById(id); if (!el) return;
  e.preventDefault(); goTo(el, id === 'inicio' ? -200 : -72); history.pushState(null, '', '#' + id);
});

// ---------- Spotlight que sigue al cursor ----------
document.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest('.spot, .tile'); if (!el) return;
  const r = el.getBoundingClientRect(); el.style.setProperty('--sx', (e.clientX - r.left) + 'px'); el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
}, { passive: true });

// ---------- Títulos: palabra por palabra ----------
function splitWords(h) {
  if (h.dataset.split) return []; h.dataset.split = 1; const out = [];
  [...h.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return; if (/^\s+$/.test(w)) { frag.append(document.createTextNode(' ')); return; }
        const m = document.createElement('span'); m.className = 'wm'; const i = document.createElement('span'); i.textContent = w; m.append(i); frag.append(m); out.push(i);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) {
      const m = document.createElement('span'); m.className = 'wm'; m.style.overflow = 'visible'; n.replaceWith(m); const i = document.createElement('span'); i.append(n); m.append(i); out.push(i);
    }
  });
  return out;
}
if (G) {
  $$('.sec-head h2, .rut-head h2, .story-title, .faq-head h2, .cta-band h2, .mani-h').forEach(h => {
    const w = splitWords(h); if (!w.length) return;
    G.from(w, { yPercent: 118, rotate: 5, duration: 1.15, ease: 'expo.out', stagger: .055, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
  });
  // barra de progreso de lectura
  G.to('#sprog', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#landing', start: 'top top', end: 'bottom bottom', scrub: .3 } });
  // hero: el texto se aleja, el sello gira con el scroll
  // hero: el celular gira con el scroll y las tarjetas flotan a distinta velocidad
  if ($('.sh')) {
    const st = { trigger: '.sh', start: 'top top', end: 'bottom top', scrub: .6 };
    G.to('.sh-copy', { yPercent: 10, opacity: .4, ease: 'none', scrollTrigger: st });
    G.to('#phone', { rotate: 8, y: 90, ease: 'none', scrollTrigger: st });
    if (desk()) { G.to('.fl1', { y: -120, ease: 'none', scrollTrigger: st }); G.to('.fl2', { y: -40, x: 20, ease: 'none', scrollTrigger: st }); G.to('.fl3', { y: -180, ease: 'none', scrollTrigger: st }); }
    G.to('.sh-sun', { scale: 1.25, ease: 'none', scrollTrigger: st });
  }
  // manifiesto: el texto se enciende palabra por palabra al bajar
  const mp = $('#maniP');
  if (mp) {
    mp.innerHTML = mp.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', mp);
    ScrollTrigger.create({ trigger: mp, start: 'top 80%', end: 'bottom 45%', scrub: true, onUpdate: s => { const n = Math.round(s.progress * ws.length); ws.forEach((w, i) => { w.style.opacity = i < n ? 1 : .18; }); } });
  }
  // tarjetas de evidencia: entran en abanico
  if ($('.ev-grid')) G.from('.evc', { y: 90, rotate: (i) => [-6, 4, -3, 5][i % 4], opacity: 0, duration: 1.1, ease: 'expo.out', stagger: .09, scrollTrigger: { trigger: '.ev-grid', start: 'top 85%', once: true }, clearProps: 'transform' });
  // escenario del recorrido: se abre como una foto
  const ss = $('#storyStage');
  if (ss) G.fromTo(ss, { clipPath: 'inset(10% 8% 10% 8% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 32px)', ease: 'none', scrollTrigger: { trigger: '#como', start: 'top 90%', end: 'top 20%', scrub: true } });
  const rut = $('#rutinas');
  if (rut) G.fromTo(rut, { clipPath: 'inset(0% 5% 0% 5% round 56px)' }, { clipPath: 'inset(0% 0% 0% 0% round 40px)', ease: 'none', scrollTrigger: { trigger: rut, start: 'top bottom', end: 'top 15%', scrub: true } });
}

// ---------- El instructor avanza con el scroll (como un video) ----------
// (el recorrido de "Cómo funciona" ahora se maneja con clics en motion.js)

// ---------- Rutinas: tarjetas en horizontal ----------
(function rutinas() {
  const sec = $('#rutinas'), track = $('#rutTrack'); if (!sec || !track) return;
  const cards = $$('.rc', track), bar = $('#rutBar'), num = $('#rutN'), N = cards.length;
  const setN = i => { num.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0'); };
  const nearest = () => { const c = innerWidth / 2; let b = 0, bd = 1e9; cards.forEach((el, i) => { const r = el.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - c); if (d < bd) { bd = d; b = i; } }); return b; };
  $$('.rc-go', sec).forEach(b => b.addEventListener('click', () => {
    goTo('#inicio', -200);
    const z = document.querySelector(`#heroZones .zbtn[data-k="${b.dataset.k}"]`); setTimeout(() => z && z.click(), 300);
  }));
  if (G) {
    const mm = G.matchMedia();
    mm.add('(min-width: 901px)', () => {
        const dist = () => Math.max(0, track.scrollWidth - sec.clientWidth);
        let vel = 0;
        const st = ScrollTrigger.create({
          trigger: sec, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true, anticipatePin: 1,
          animation: G.to(track, { x: () => -dist(), ease: 'none' }),
          onUpdate: self => { bar.style.transform = `scaleX(${self.progress.toFixed(3)})`; setN(nearest()); }
        });
        const tick = () => {
          const v = Math.max(-1, Math.min(1, (st.getVelocity() || 0) / 2500)); vel += (v - vel) * .12;
          const vw = innerWidth;
          cards.forEach(c => { const r = c.getBoundingClientRect(); if (r.right < -200 || r.left > vw + 200) return; const d = (r.left + r.width / 2 - vw / 2) / vw; G.set(c, { rotate: d * 9 + vel * 7, y: Math.abs(d) * 70 }); });
        };
        G.ticker.add(tick);
        return () => { G.ticker.remove(tick); G.set(cards, { clearProps: 'transform' }); };
    });
    mm.add('(max-width: 900px)', () => {
        const f = () => { const i = nearest(); setN(i); bar.style.transform = `scaleX(${((i + 1) / N).toFixed(3)})`; };
        track.addEventListener('scroll', f, { passive: true }); f();
        return () => track.removeEventListener('scroll', f);
    });
    G.from(cards, { opacity: 0, scale: .86, duration: 1, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: sec, start: 'top 70%', once: true } });
  } else track.addEventListener('scroll', () => setN(nearest()), { passive: true });
})();

// ---------- Empresas: pestañas ----------
(function empresas() {
  const tl = $('.etabs'); if (!tl) return;
  const btns = $$('button', tl), ind = $('#etInd'), panes = $$('.epane');
  const place = b => { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`; };
  const open = (k, focus) => {
    btns.forEach(b => { const on = b.dataset.p === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) { place(b); if (focus) b.focus(); } });
    panes.forEach(p => { const on = p.dataset.p === k; p.hidden = !on; p.classList.toggle('on', on); });
    const pane = panes.find(p => p.dataset.p === k);
    if (G) G.fromTo(pane.children, { y: 34, opacity: 0, clipPath: 'inset(12% 0% 0% 0% round 28px)' }, { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: .8, ease: 'expo.out', stagger: .08, clearProps: 'clipPath' });
    if (k === 'b') hrShow(cur); if (k === 'x') baHint();
  };
  btns.forEach(b => b.addEventListener('click', () => open(b.dataset.p)));
  tl.addEventListener('keydown', e => { const i = btns.findIndex(b => b.classList.contains('on')); if (e.key === 'ArrowRight') open(btns[(i + 1) % btns.length].dataset.p, true); if (e.key === 'ArrowLeft') open(btns[(i + btns.length - 1) % btns.length].dataset.p, true); });
  requestAnimationFrame(() => place(btns[0])); addEventListener('resize', () => place(btns.find(b => b.classList.contains('on'))));
  if (document.fonts) document.fonts.ready.then(() => place(btns.find(b => b.classList.contains('on'))));

  // Mi semana
  const days = $$('#wkDays button'), goalB = $$('#wkGoal button'), arc = $('#wkArc'), nEl = $('#wkN'), ofEl = $('#wkOf'), msg = $('#wkMsg'), prize = $('#wkPrize');
  let goal = 4, won = false;
  const upd = () => {
    const n = days.filter(d => d.classList.contains('on')).length;
    arc.style.strokeDashoffset = 314.16 * (1 - Math.min(1, n / goal)); nEl.textContent = n; ofEl.textContent = 'de ' + goal;
    const ok = n >= goal;
    msg.textContent = ok ? 'Cumpliste tu meta. Ganaste un beneficio.' : `Te ${goal - n === 1 ? 'falta 1 pausa' : 'faltan ' + (goal - n) + ' pausas'} para tu beneficio.`;
    if (ok && !won) { won = true; prize.hidden = false; if (G) { G.fromTo(prize, { scale: .6, rotate: -8, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: .8, ease: 'back.out(2)' }); confetti($('#wk')); } }
    else if (!ok && won) { won = false; prize.hidden = true; }
  };
  days.forEach((d, i) => { d.setAttribute('aria-pressed', d.classList.contains('on')); d.setAttribute('aria-label', ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'][i]); d.addEventListener('click', () => { d.classList.toggle('on'); d.setAttribute('aria-pressed', d.classList.contains('on')); d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); upd(); }); });
  goalB.forEach(b => b.addEventListener('click', () => { goal = +b.dataset.g; goalB.forEach(x => x.classList.toggle('on', x === b)); upd(); }));
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { upd(); io.disconnect(); } }, { threshold: .4 }); io.observe($('#wk')); } else upd();
  function confetti(host) {
    const cols = ['#DFF1A7', '#C9E46A', '#F2B24B', '#fff', '#9ED9C5'];
    for (let i = 0; i < 22; i++) {
      const s = document.createElement('i'); s.style.cssText = `position:absolute;left:50%;top:62%;width:8px;height:12px;border-radius:2px;background:${cols[i % 5]};pointer-events:none;z-index:3`;
      host.append(s);
      G.to(s, { x: G.utils.random(-220, 220), y: G.utils.random(-200, -40), rotate: G.utils.random(-360, 360), opacity: 0, duration: G.utils.random(.9, 1.5), ease: 'power3.out', onComplete: () => s.remove() });
    }
  }

  // Panel RRHH (datos de ejemplo)
  const AREAS = [
    { l: 'Ventas', n: 24, k: [71, 64, 3.1], z: [62, 48, 21, 35, 54], a: 'Campaña de cuello y hombros a las 15 h, cuando más se repite la tensión.' },
    { l: 'Tecnología', n: 31, k: [78, 69, 3.6], z: [55, 41, 58, 66, 38], a: 'Rutina de vista y muñecas después de cada bloque largo frente a la pantalla.' },
    { l: 'Administración', n: 12, k: [58, 61, 2.4], z: [44, 63, 30, 28, 41], a: 'Objetivo de equipo: 3 pausas por semana con foco en espalda baja.' },
    { l: 'Legal', n: 4, k: [0, 0, 0], z: [0, 0, 0, 0, 0], a: '' }
  ];
  const ZN = ['Cuello', 'Espalda', 'Muñecas', 'Vista', 'Estrés'];
  $$('#hrAreas button').forEach(b => { const A = AREAS[+b.dataset.a]; b.innerHTML = `${A.l}<small>${A.n}</small>`; b.setAttribute('aria-label', `${A.l}, ${A.n} personas`); });
  $('#hrZones').innerHTML = ZN.map(z => `<div class="hz" title="Porcentaje de pausas que marcaron ${z.toLowerCase()}"><span>${z}</span><span class="bar"><i></i></span><b>0%</b></div>`).join('');
  let cur = 0;
  const kEls = $$('.hr-kpis b'), zEls = $$('#hrZones .hz');
  function hrShow(i) {
    cur = i; const A = AREAS[i];
    $$('#hrAreas button').forEach(b => b.classList.toggle('on', +b.dataset.a === i));
    const masked = A.n < 5; $('#hrMask').hidden = !masked;
    if (masked && G) G.fromTo('#hrMask', { opacity: 0 }, { opacity: 1, duration: .4 });
    const vals = masked ? [0, 0, 0] : A.k;
    kEls.forEach((el, j) => {
      const to = vals[j], fmt = v => j === 2 ? v.toFixed(1).replace('.', ',') : Math.round(v) + '%';
      if (!G) { el.textContent = fmt(to); return; }
      const o = { v: parseFloat(el.textContent.replace(',', '.')) || 0 }; G.to(o, { v: to, duration: .9, ease: 'power3.out', onUpdate: () => el.textContent = fmt(o.v) });
    });
    zEls.forEach((el, j) => { const v = masked ? 0 : A.z[j]; el.querySelector('i').style.width = v + '%'; el.querySelector('b').textContent = v + '%'; });
    $('#hrAct').textContent = masked ? '—' : A.a;
  }
  $('#hrAreas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) hrShow(+b.dataset.a); });

  // Antes y después
  const vs = $('#vs'), vb = $$('.vs-sw button', vs), vInd = $('#vsInd'), vTag = $('#vsTag'); let hinted = false, mode = 'old';
  const vPlace = () => { const b = vb.find(x => x.classList.contains('on')); if (b) { vInd.style.width = b.offsetWidth + 'px'; vInd.style.transform = `translateX(${b.offsetLeft - 5}px)`; } };
  const setMode = m => {
    if (m === mode) return; mode = m; vs.dataset.m = m;
    vb.forEach(b => { const on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); vPlace();
    const spans = $$('.vs-rows dd span', vs), txt = m === 'new' ? 'Así funciona con la pausa' : 'Así funciona hoy';
    if (!G) { spans.forEach(sp => sp.textContent = sp.dataset[m === 'new' ? 'n' : 'o']); vTag.textContent = txt; return; }
    G.to([vTag, ...spans], { yPercent: -110, opacity: 0, duration: .3, ease: 'power2.in', stagger: .05, onComplete: () => {
      vTag.textContent = txt; spans.forEach(sp => sp.textContent = sp.dataset[m === 'new' ? 'n' : 'o']);
      G.fromTo([vTag, ...spans], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, ease: 'expo.out', stagger: .06 });
    } });
  };
  vb.forEach(b => b.addEventListener('click', () => { hinted = true; setMode(b.dataset.m); }));
  function baHint() { requestAnimationFrame(vPlace); if (hinted) return; hinted = true; setTimeout(() => setMode('new'), 1100); }
  addEventListener('resize', vPlace);
})();

// al volver desde la demo a una sección: recalcular y llevar a esa sección
addEventListener('hashchange', () => {
  const h = location.hash.slice(1); if (h.startsWith('app')) { if (lenis) lenis.scrollTo(0, { immediate: true }); return; }
  setTimeout(() => { if (G) ScrollTrigger.refresh(); const el = h && document.getElementById(h); if (!el) return; if (lenis) { lenis.resize(); lenis.scrollTo(el, { offset: -72, immediate: true, force: true }); } else el.scrollIntoView(); }, 140);
});
// refrescar medidas cuando cargan fuentes e imágenes
if (G) { addEventListener('load', () => ScrollTrigger.refresh()); if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh()); }
}
