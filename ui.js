// Interacciones de interfaz: botones con texto que rueda y flecha, botones magnéticos,
// cajas con borde de luz e inclinación, cursor que acompaña, indicador de sección en el menú.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
const G = !reduce && window.gsap ? gsap : null;

// ---------- Botones ----------
function upgradeBtn(b) {
  if (b.dataset.up) return; b.dataset.up = 1;
  [...b.childNodes].forEach(n => {
    if (n.nodeType === 3 && n.textContent.trim()) {
      const r = document.createElement('span'); r.className = 'roll'; const i = document.createElement('span'); i.textContent = n.textContent.trim(); r.append(i); n.replaceWith(r);
    } else if (n.nodeType === 1 && n.classList.contains('ar') && !n.querySelector('i')) {
      const i = document.createElement('i'); i.textContent = n.textContent; n.textContent = ''; n.append(i); n.setAttribute('aria-hidden', 'true');
    }
  });
}
const upAll = root => $$('.btn', root).forEach(upgradeBtn);
upAll(document);
const view = $('#view');
if (view && 'MutationObserver' in window) new MutationObserver(() => upAll(view)).observe(view, { childList: true, subtree: true });

// Botones magnéticos: solo los llamados a la acción principales
if (G && fine) {
  $$('.sh-ctas .btn, .nav .btn, .cta-band .btn, .calc .out .btn').forEach(b => {
    b.classList.add('mag');
    const xTo = G.quickTo(b, 'x', { duration: .5, ease: 'elastic.out(1,.45)' }), yTo = G.quickTo(b, 'y', { duration: .5, ease: 'elastic.out(1,.45)' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .28); yTo((e.clientY - r.top - r.height / 2) * .38); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

// ---------- Cajas: borde de luz que sigue al cursor + inclinación suave ----------
const boxes = $$('.tile, .perk, .plan, .ep-txt, .calc .ctl, .wk, .hr, .vs');
boxes.forEach(b => b.classList.add('glow'));
document.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest('.glow'); if (!el) return;
  const r = el.getBoundingClientRect(); el.style.setProperty('--sx', (e.clientX - r.left) + 'px'); el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
}, { passive: true });
if (G && fine) {
  $$('.perk, .plan, .tile:not(.dark)').forEach(el => {
    const rx = G.quickTo(el, 'rotationX', { duration: .6, ease: 'power3.out' }), ry = G.quickTo(el, 'rotationY', { duration: .6, ease: 'power3.out' }), ty = G.quickTo(el, 'y', { duration: .6, ease: 'power3.out' });
    G.set(el, { transformPerspective: 900 });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; ry(x * 7); rx(-y * 6); ty(-5); });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); ty(0); });
  });
  // los números del problema vuelven a contar al pasar el mouse
  $$('.tile').forEach(t => t.addEventListener('pointerenter', () => { const b = t.querySelector('.big'); if (!b || b._busy || !window.PIcount) return; b._busy = 1; window.PIcount(b); setTimeout(() => b._busy = 0, 1500); }));
}

// ---------- Menú: indicador de la sección actual ----------
const links = $$('.nav-links a');
if (links.length && 'IntersectionObserver' in window) {
  const wrap = $('.nav-links'), ind = document.createElement('span'); ind.className = 'nav-ind'; wrap.append(ind);
  const place = a => { if (!a) { ind.style.opacity = 0; return; } ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`; };
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (!e.isIntersecting) return; const a = map.get(e.target.id); links.forEach(l => l.classList.toggle('on', l === a)); place(a); });
  }, { rootMargin: '-40% 0px -55% 0px' });
  map.forEach((a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  const top = $('#inicio'); if (top) new IntersectionObserver(es => { if (es[0].isIntersecting) { links.forEach(l => l.classList.remove('on')); place(null); } }, { rootMargin: '-40% 0px -55% 0px' }).observe(top);
}

// ---------- Marquesina: se inclina con la velocidad del scroll ----------
if (G && window.ScrollTrigger) {
  const sp = $$('.marquee span');
  if (sp.length) ScrollTrigger.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top', onUpdate: s => G.to(sp, { skewX: G.utils.clamp(-12, 12, s.getVelocity() / -220), duration: .35, ease: 'power3', overwrite: true, onComplete: () => G.to(sp, { skewX: 0, duration: .6, ease: 'power3', overwrite: 'auto' }) }) });
}
}
