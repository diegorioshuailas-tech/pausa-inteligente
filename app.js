// Pausa Inteligente: landing de venta + prototipo funcional (colaborador y RRHH)
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ZN = window.ZONES || {}, ACT = window.ACTIVITIES || {};

// ---------- Datos fijos ----------
const AREAS = ['Legal', 'Ventas', 'Tecnología', 'Marketing', 'Operaciones'];
const MIN_GROUP = 5;
const ZONE_INFO = {
  neck: { label: 'Cuello', act: 'neck' }, shoulders: { label: 'Hombros', act: 'neck' }, lumbar: { label: 'Espalda baja', act: 'lumbar' },
  wrists: { label: 'Muñecas', act: 'wrists' }, eyes: { label: 'Vista cansada', act: 'visual' }, legs: { label: 'Piernas', act: 'walking' },
  mind: { label: 'Estrés / mente', act: 'breathing' }
};
const ACCION = {
  neck: 'Revisar la altura de monitores y sillas', shoulders: 'Revisar la altura de monitores y sillas', lumbar: 'Evaluar sillas con soporte lumbar',
  wrists: 'Evaluar mouse y apoyamuñecas', eyes: 'Revisar iluminación y promover descansos visuales', legs: 'Proponer reuniones de 25 o 50 minutos',
  mind: 'Proteger bloques sin reuniones'
};
const CAMPAIGNS = {
  postura: { label: 'Semana de la postura', act: 'neck', copy: 'Esta semana las sugerencias priorizan cuello, hombros y espalda.' },
  vista: { label: 'Semana de la vista', act: 'visual', copy: 'Esta semana las sugerencias priorizan el descanso visual.' },
  estres: { label: 'Semana sin estrés', act: 'breathing', copy: 'Esta semana las sugerencias priorizan la respiración para bajar el ritmo.' },
  movimiento: { label: 'Semana en movimiento', act: 'walking', copy: 'Esta semana las sugerencias priorizan levantarse y caminar.' }
};
const FOCUS = { bien: 'Bien', cansado: 'Cansado', saturado: 'Saturado' };
const BENEFITS = [
  { id: 'tarde', src: 'Tu empresa', title: 'Tarde libre del viernes', desc: 'Salí a las 15 un viernes de este mes.' },
  { id: 'yoga', src: 'Tu empresa', title: 'Clase de yoga del convenio', desc: 'Una clase gratis en el estudio del convenio.' },
  { id: 'cafe', src: 'Comercio cercano', title: 'Café 2x1', desc: 'En una cafetería a dos cuadras de la oficina.' },
  { id: 'pilates', src: 'Comercio cercano', title: 'Primera clase de pilates', desc: 'Clase de prueba sin costo.' },
  { id: 'soporte', src: 'Marca aliada', title: '15% en soporte para notebook', desc: 'Para subir la pantalla a la altura de los ojos.' },
  { id: 'optica', src: 'Marca aliada', title: '20% en anteojos de descanso', desc: 'Con filtro para pantallas.' }
];
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// ---------- Fechas ----------
const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d; };
const weekKey = t => dayKey(monday(t));
const hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const pct = (a, b) => b ? Math.round(a * 100 / b) : null;
const fmtPct = v => v == null ? '—' : v + '%';
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'a' + Math.random().toString(36).slice(2) + Date.now().toString(36));

// ---------- Almacenamiento: compartido (db) o local ----------
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const Store = {
  mode: 'local', db: null, uid: null, me: null, ready: null,
  async init() {
    try {
      if (window.claude && claude.use) {
        const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
        if (user) this.me = await user.me();
        if (db && user) { const uid = await user.id(); if (uid) { this.db = db; this.uid = uid; this.mode = 'shared'; } }
      }
    } catch (e) { this.mode = 'local'; }
  },
  pdoc() { return this.db.doc('data/users/' + this.uid + '/perfil'); },
  async getProfile() { if (this.mode === 'shared') { const s = await this.pdoc().get(); return s.exists ? JSON.parse(JSON.stringify(s.data())) : null; } return ls.get('pi_perfil'); },
  async saveProfile(p) { if (this.mode === 'shared') return this.pdoc().set(p); ls.set('pi_perfil', p); },
  async add(col, obj) { if (this.mode === 'shared') return this.db.collection(col).add(obj); const a = ls.get('pi_' + col) || []; a.push(obj); ls.set('pi_' + col, a); },
  async setDoc(col, id, obj) { if (this.mode === 'shared') return this.db.doc(col + '/' + id).set(obj); const m = ls.get('pi_' + col + '_map') || {}; m[id] = obj; ls.set('pi_' + col + '_map', m); },
  async list(col) {
    if (this.mode === 'shared') { const s = await this.db.collection(col).limit(1000).get(); return s.docs.map(d => d.data()); }
    return ls.get('pi_' + col) || [];
  },
  async listMap(col) {
    if (this.mode === 'shared') { const s = await this.db.collection(col).limit(1000).get(); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
    const m = ls.get('pi_' + col + '_map') || {}; return Object.entries(m).map(([id, v]) => ({ id, ...v }));
  },
  async getConfig() {
    if (this.mode === 'shared') { const s = await this.db.doc('config/empresa').get(); return s.exists ? JSON.parse(JSON.stringify(s.data())) : { campana: null, objetivos: {} }; }
    return ls.get('pi_config') || { campana: null, objetivos: {} };
  },
  async setConfig(c) { if (this.mode === 'shared') return this.db.doc('config/empresa').set(c); ls.set('pi_config', c); },
  async areaWeekCount(area) {
    const w = weekKey(Date.now());
    if (this.mode === 'shared') { const s = await this.db.collection('pausas').where('area', '==', area).where('semana', '==', w).get(); return s.size; }
    return (ls.get('pi_pausas') || []).filter(p => p.area === area && p.semana === w).length;
  },
  async addLead(l) { if (this.mode === 'shared') return this.db.doc('leads/' + this.uid).set(l); const a = ls.get('pi_leads') || []; a.push(l); ls.set('pi_leads', a); },
  watch(col, fn) { if (this.mode !== 'shared') return () => { }; try { return this.db.collection(col).onSnapshot(() => fn(), () => { }); } catch (e) { return () => { }; } }
};
Store.ready = Store.init();

// ---------- Estado ----------
const S = { profile: null, config: { campana: null, objetivos: {} }, flow: null, gapIndex: 0, gapStatus: 'open', hr: { sample: true, showSmall: false, data: null }, unsub: [] };
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); };
const safe = async (fn, msg = 'No se pudo guardar. Probá de nuevo.') => { try { return await fn(); } catch (e) { console.warn(e); toast(msg); } };

// ---------- Cálculos del colaborador ----------
function histDays(h) { return new Set((h || []).map(x => dayKey(x.ts))); }
function streak(h) {
  const days = histDays(h); if (!days.size) return 0;
  const d = new Date(); d.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0, wild = new Set(), guard = 0;
  while (guard++ < 400) {
    const k = dayKey(d), wd = d.getDay();
    if (days.has(k)) n++;
    else if (wd === 0 || wd === 6) { /* fin de semana: no corta */ }
    else { const w = weekKey(d); if (n > 0 && !wild.has(w)) wild.add(w); else break; }
    d.setDate(d.getDate() - 1);
  }
  return n;
}
const weekCount = (h, t = Date.now()) => (h || []).filter(x => weekKey(x.ts) === weekKey(t)).length;
function metWeeks(h, meta) { const m = {}; (h || []).forEach(x => { const w = weekKey(x.ts); m[w] = (m[w] || 0) + 1; }); return Object.values(m).filter(v => v >= meta).length; }
function benefitsAvailable(p) { const h = p.historial || []; const earned = (h.length ? 1 : 0) + metWeeks(h, p.meta); return Math.max(0, earned - (p.canjes || []).length); }

// ---------- Agenda de demostración ----------
function agenda() {
  const now = new Date(); now.setSeconds(0, 0);
  let T = new Date(now.getTime() + 60000);
  if (now.getHours() < 8 || now.getHours() >= 19) { T = new Date(now); T.setHours(14, 52, 0, 0); }
  const ev = (start, min, title, sub) => ({ start: new Date(start), end: new Date(start.getTime() + min * 60000), title, sub });
  const focoStart = new Date(T.getTime() - 82 * 60000);
  const items = [ev(focoStart, 82, 'Bloque de foco', 'Redacción · 1 h 22 min')];
  const gaps = [{ start: T, min: 8 }];
  const m1 = ev(new Date(T.getTime() + 8 * 60000), 45, 'Reunión con cliente', 'Videollamada · 45 min');
  const g2 = { start: m1.end, min: 7 };
  const m2 = ev(new Date(m1.end.getTime() + 7 * 60000), 30, 'Equipo semanal', 'Videollamada · 30 min');
  const g3 = { start: m2.end, min: 10 };
  const m3 = ev(new Date(m2.end.getTime() + 10 * 60000), 60, 'Bloque de foco', 'Revisión · 1 h');
  items.push(m1, m2, m3); gaps.push(g2, g3);
  return { items, gaps };
}

// ---------- Router ----------
function route() {
  const h = location.hash.slice(1);
  if (h === 'app' || h.startsWith('app/')) { $('#landing').hidden = true; $('#app').hidden = false; window.scrollTo(0, 0); openApp(h.split('/')); }
  else { $('#app').hidden = true; $('#landing').hidden = false; S.unsub.forEach(u => u()); S.unsub = []; stopTimer(); if (h) { const el = document.getElementById(h); if (el) el.scrollIntoView(); } }
}
window.addEventListener('hashchange', route);

async function openApp(parts) {
  const role = parts[1] || '', sub = parts[2] || '';
  const view = $('#view');
  if (!S.loaded) { view.innerHTML = '<p class="muted">Conectando…</p>'; await Store.ready; S.profile = await safe(() => Store.getProfile(), 'No se pudo leer tu perfil.') || null; S.config = await safe(() => Store.getConfig()) || S.config; S.loaded = true; }
  S.unsub.forEach(u => u()); S.unsub = []; stopTimer(); document.querySelectorAll('.notif.fixed').forEach(n => n.remove());
  const name = Store.me?.name || '';
  $('#who').textContent = name;
  if (!role) return renderChooser();
  if (role === 'rrhh') { renderTabs('rrhh'); return renderHR(); }
  if (!S.profile) S.profile = { rol: 'colaborador', area: '', meta: 5, anon: uuid(), alta: Date.now(), historial: [], canjes: [], temp: true };
  renderTabs('colaborador', sub || 'hoy');
  if (sub === 'semana') return renderWeek();
  if (sub === 'beneficios') return renderBenefits();
  if (sub === 'pausa') { const z = parts[3]; if (z && ZONE_INFO[z]) { S.flow = null; renderFlow(); history.replaceState(null, '', '#app/colaborador/pausa'); return startWith(z); } return renderFlow(); }
  return renderToday();
}
function renderTabs(kind, on) {
  const t = $('#tabs');
  if (kind === 'colaborador') t.innerHTML = [['hoy', 'Hoy'], ['semana', 'Mi semana'], ['beneficios', 'Beneficios']].map(([k, l]) => `<a class="tab ${on === k || (on === 'pausa' && k === 'hoy') ? 'on' : ''}" href="#app/colaborador/${k}">${l}</a>`).join('') + '<a class="tab" href="#app/rrhh">Panel RRHH</a>';
  else if (kind === 'rrhh') t.innerHTML = '<a class="tab on" href="#app/rrhh">Panel RRHH</a><a class="tab" href="#app/colaborador">Vista colaborador</a>';
  else t.innerHTML = '';
}

// ---------- Elegir rol ----------
function renderChooser() {
  renderTabs('none');
  $('#view').innerHTML = `<div class="title-row"><div><p class="eyebrow">Bienvenida</p><h1 style="margin-top:8px">¿Cómo querés entrar?</h1></div></div>
  <div class="duo">
   <div class="aud c"><p class="eyebrow">Para vos</p><h3>Soy colaborador</h3><p class="muted">Recibí una pausa en tu próximo hueco, hacela guiado en 3D y seguí tu semana.</p><a class="btn" href="#app/colaborador">Entrar como colaborador</a></div>
   <div class="aud b"><p class="eyebrow">Para tu empresa</p><h3>Soy de Recursos Humanos</h3><p style="color:#C8DDD6">Mirá cuánto se usa, dónde aparece el cansancio y lanzá campañas u objetivos de equipo.</p><a class="btn lime" href="#app/rrhh">Entrar al panel de RRHH</a></div>
  </div>`;
}

// ---------- Alta del colaborador ----------
function renderOnboarding() {
  const st = { area: '', meta: 5, ok: false };
  const name = Store.me?.name ? ', ' + esc(Store.me.name.split(' ')[0]) : '';
  $('#view').innerHTML = `<div class="grid2"><div class="card">
   <p class="eyebrow">Primer ingreso</p><h1 style="font-size:34px;margin:8px 0 6px">Hola${name}. Armemos tu semana.</h1><p class="muted">Tarda menos de un minuto.</p>
   <h3 style="margin-top:22px;font-size:18px">¿En qué área trabajás?</h3><div class="opts" id="obArea">${AREAS.map(a => `<button class="pick" data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div>
   <h3 style="margin-top:22px;font-size:18px">¿Cuántas pausas querés hacer por semana?</h3><div class="opts" id="obMeta">${[5, 8, 10].map(m => `<button class="pick ${m === 5 ? 'on' : ''}" data-m="${m}">${m} pausas</button>`).join('')}</div>
   <label class="toggle" style="margin-top:22px"><input type="checkbox" id="obOk"> Entiendo que mis pausas se guardan sin mi nombre y que RRHH solo ve totales por área.</label>
   <div class="opts" style="margin-top:20px"><button class="btn" id="obGo" disabled>Empezar</button><a class="btn ghost" href="#app">Volver</a></div>
  </div>
  <div class="card" style="background:var(--surface2)"><p class="eyebrow">Qué ve cada uno</p>
   <h3 style="margin:10px 0 8px">Vos</h3><p class="muted">Tu racha, tu meta, tu historial y lo que te dolía. Nadie más.</p>
   <h3 style="margin:16px 0 8px">Recursos Humanos</h3><p class="muted">Cuántas pausas hay por área, la mejora promedio y los horarios con más cansancio. Solo de grupos de 5 personas o más.</p>
   <h3 style="margin:16px 0 8px">Tu agenda</h3><p class="muted">Solo si cada horario está libre u ocupado. Nunca el contenido de tus reuniones.</p></div></div>`;
  const upd = () => { $('#obGo').disabled = !(st.area && st.ok); };
  $$('#obArea .pick').forEach(b => b.onclick = () => { st.area = b.dataset.a; $$('#obArea .pick').forEach(x => x.classList.toggle('on', x === b)); upd(); });
  $$('#obMeta .pick').forEach(b => b.onclick = () => { st.meta = +b.dataset.m; $$('#obMeta .pick').forEach(x => x.classList.toggle('on', x === b)); });
  $('#obOk').onchange = e => { st.ok = e.target.checked; upd(); };
  $('#obGo').onclick = async () => {
    const p = { rol: 'colaborador', area: st.area, meta: st.meta, anon: uuid(), alta: Date.now(), historial: [], canjes: [] };
    const okSave = await safe(async () => { await Store.saveProfile(p); await Store.setDoc('miembros', p.anon, { area: p.area, alta: p.alta }); return true; });
    if (!okSave) return;
    S.profile = p; location.hash = 'app/colaborador/hoy';
  };
}

// ---------- Hoy ----------
async function renderToday() {
  const p = S.profile, ag = agenda(), gap = ag.gaps[Math.min(S.gapIndex, ag.gaps.length - 1)];
  const camp = S.config.campana && CAMPAIGNS[S.config.campana.tema];
  const obj = S.config.objetivos?.[p.area];
  const wc = weekCount(p.historial), meta = p.meta, stk = streak(p.historial);
  const name = Store.me?.name ? ', ' + esc(Store.me.name.split(' ')[0]) : '';
  const rows = [];
  const all = [...ag.items.map(e => ({ t: e.start, e })), ...ag.gaps.map((g, i) => ({ t: g.start, g, i }))].sort((a, b) => a.t - b.t);
  all.forEach(x => {
    if (x.e) rows.push(`<div class="slot"><time>${hm(x.e.start)}</time><div class="ev">${esc(x.e.title)}<small>${esc(x.e.sub)}</small></div></div>`);
    else if (x.i === Math.min(S.gapIndex, ag.gaps.length - 1) && S.gapStatus === 'open') rows.push(`<div class="slot"><time>${hm(x.g.start)}</time><div class="ev gap pulse"><div><small style="color:#0D4D41">Hueco libre</small><b>${x.g.min} min</b></div><span class="chip" style="background:#fff">Sugerencia</span></div></div>`);
    else if (x.i >= S.gapIndex) rows.push(`<div class="slot"><time>${hm(x.g.start)}</time><div class="ev" style="background:transparent;border:1px dashed #CFDDD7;color:#62736C">Libre · ${x.g.min} min</div></div>`);
  });
  let action;
  if (S.gapStatus === 'open') action = `<p style="margin:14px 0 4px"><b>Tenés ${gap.min} minutos libres a las ${hm(gap.start)}.</b> Alcanzan para una pausa antes de tu próxima reunión.</p>
     <div class="opts"><button class="btn" id="tDo">Hacer la pausa</button>${S.gapIndex < ag.gaps.length - 1 ? '<button class="btn ghost" id="tLater">Avisame en el próximo hueco</button>' : ''}<button class="btn ghost" id="tNo">Hoy no</button></div>`;
  else action = `<p style="margin:14px 0 4px"><b>Listo, hoy no te volvemos a avisar.</b> Mañana buscamos otro hueco.</p><div class="opts"><button class="btn ghost" id="tAnyway">Hacer una pausa igual</button></div>`;
  $('#view').innerHTML = `<div class="title-row"><div><p class="eyebrow">${DAYS[new Date().getDay()]} ${new Date().getDate()}/${new Date().getMonth() + 1} ${p.area ? ' · Área ' + esc(p.area) : ''}</p><h1 style="margin-top:8px">Hola${name}, este es tu día.</h1></div><a class="btn sm ghost" href="#app/colaborador/pausa" id="tNow">Hacer una pausa ahora</a></div>
   ${camp ? `<div class="banner"><span><b>${esc(camp.label)}.</b> ${esc(camp.copy)}</span><span class="chip" style="background:#fff">Campaña de RRHH</span></div>` : ''}
   ${obj?.activo ? `<div class="banner mint" id="teamBanner"><span><b>Objetivo del equipo ${esc(p.area)}:</b> <span id="teamCount">…</span> de ${esc(obj.meta)} pausas esta semana. Tus pausas suman sin mostrar quién hizo cada una.</span></div>` : ''}
   <div class="grid2"><div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="font-size:22px">Tu agenda de hoy</h3><span class="chip">Solo lee libre u ocupado</span></div>
     <div style="margin-top:14px;background:#F8FBF9;border-radius:16px;padding:14px;color:#14231E">${rows.join('')}</div>${action}</div>
    <div style="display:grid;gap:18px"><div class="card"><p class="eyebrow">Tu semana</p><div style="display:flex;justify-content:space-between;align-items:end;margin-top:10px"><div><b style="font:700 44px Rubik,sans-serif;color:var(--green)">${wc}</b><span class="muted"> de ${meta} pausas</span></div><div style="text-align:right"><b style="font:700 28px Rubik,sans-serif">${stk}</b><p class="muted" style="font-size:13px">días seguidos</p></div></div>
      <div class="prog" style="margin-top:12px"><i style="width:${Math.min(100, wc * 100 / meta)}%"></i></div><p class="muted" style="font-size:14px;margin-top:10px">${wc >= meta ? 'Cumpliste tu meta: tenés un beneficio para canjear.' : `Te faltan ${meta - wc} para tu meta y un beneficio.`}</p><a class="btn sm ghost" style="margin-top:12px" href="#app/colaborador/semana">Ver mi semana</a></div>
     <div class="card" style="background:var(--surface2);box-shadow:none"><p class="eyebrow">Privacidad</p><p style="margin-top:8px;font-size:15px">Leemos solo si cada horario está libre u ocupado. Tus pausas se guardan sin tu nombre.</p></div></div></div>`;
  if (S.gapStatus === 'open' && !S.notified) { S.notified = true; const n = document.createElement('div'); n.className = 'notif fixed'; n.setAttribute('role', 'alertdialog'); n.innerHTML = `<div class="row"><svg width="30" height="30"><use href="#pi-logo"/></svg><div><b>Tenés ${gap.min} min libres</b><br><small>pausa inteligente · ahora</small></div></div><p style="margin-top:8px;font-size:14.5px;color:#DCEAE5">¿Cortamos cinco minutos antes de tu próxima reunión?</p><div class="acts"><button class="btn lime sm" data-n="do">Hacer la pausa</button><button class="btn onDark sm" data-n="x">Cerrar</button></div>`; document.body.appendChild(n); n.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; n.remove(); if (b.dataset.n === 'do') $('#tDo')?.click(); }); setTimeout(() => n.remove(), 12000); }
  const go = origen => { S.flow = { step: 'checkin', origen, zones: {}, intensity: 3, focus: 'cansado', act: null, stepIx: 0, remaining: 0, running: false, fast: false, after: 2, interf: false, util: 4 }; location.hash = 'app/colaborador/pausa'; };
  $('#tNow').onclick = e => { e.preventDefault(); go('manual'); };
  if ($('#tDo')) $('#tDo').onclick = () => { if (!p.temp) safe(() => Store.add('eventos', { tipo: 'aceptada', area: p.area, ts: Date.now() })); go('sugerencia'); };
  if ($('#tLater')) $('#tLater').onclick = () => { if (!p.temp) safe(() => Store.add('eventos', { tipo: 'pospuesta', area: p.area, ts: Date.now() })); S.gapIndex++; toast('Te avisamos en el próximo hueco.'); renderToday(); };
  if ($('#tNo')) $('#tNo').onclick = () => { if (!p.temp) safe(() => Store.add('eventos', { tipo: 'hoyno', area: p.area, ts: Date.now() })); S.gapStatus = 'no'; renderToday(); };
  if ($('#tAnyway')) $('#tAnyway').onclick = () => go('manual');
  if (obj?.activo) { const n = await safe(() => Store.areaWeekCount(p.area)); const el = $('#teamCount'); if (el) el.textContent = n ?? '—'; }
}

// ---------- Flujo de pausa ----------
let diagAv = null, execAv = null, diagCanvas = null, execCanvas = null, timer = null;
function stopTimer() { clearInterval(timer); timer = null; if (S.flow) S.flow.running = false; }
function mount3D(kind, slot) {
  const Eng = window.Coach3D || window.Body3D || (window.PI3D && PI3D.Humanoid);
  if (!Eng) { slot.innerHTML = '<p class="muted">No se pudo cargar el modelo 3D.</p>'; return null; }
  if (kind === 'diag') { if (!diagCanvas) { diagCanvas = document.createElement('canvas'); diagCanvas.className = 'canvas3d'; diagCanvas.setAttribute('aria-label', 'Cuerpo 3D: tocá la zona donde sentís tensión'); slot.appendChild(diagCanvas); diagAv = new Eng(diagCanvas, { dark: true, onZone: z => { toggleZone(z); } }); diagAv.setView('threequarter'); } else slot.appendChild(diagCanvas); return diagAv; }
  if (!execCanvas) { execCanvas = document.createElement('canvas'); execCanvas.className = 'canvas3d'; execCanvas.setAttribute('aria-label', 'Instructor 3D mostrando el ejercicio'); slot.appendChild(execCanvas); execAv = new Eng(execCanvas, { dark: true }); execAv.setView('front'); } else slot.appendChild(execCanvas);
  return execAv;
}
function toggleZone(z) { startWith(z); }
function startWith(z) {
  const f = S.flow; if (!f) return;
  f.zones = z && z !== 'auto' ? { [z]: true } : {};
  f.act = z && ZONE_INFO[z] ? ZONE_INFO[z].act : recommendAct(f);
  f.step = 'guide'; f.stepIx = 0; f.remaining = ACT[f.act].steps[0].dur; f.running = false; f.autostart = true; renderFlow();
}
function topZone(f) { const ks = Object.keys(f.zones); return ks[0] || null; }
function recommendAct(f) {
  const camp = S.config.campana && CAMPAIGNS[S.config.campana.tema];
  const z = topZone(f);
  if (z) return ZONE_INFO[z].act;
  if (camp) return camp.act;
  return f.focus === 'saturado' ? 'breathing' : 'neck';
}
function renderFlow() {
  if (!S.flow) S.flow = { step: 'checkin', origen: 'manual', zones: {}, intensity: 3, focus: 'cansado', act: null, stepIx: 0, remaining: 0, running: false, fast: false, after: 2, interf: false, util: 4 };
  const f = S.flow, v = $('#view');
  const stepsBar = ['checkin', 'guide', 'feedback'].map((s, i) => `<span class="chip" style="${s === f.step ? 'background:var(--green);color:#fff' : ''}">${i + 1}. ${['Qué te molesta', 'Pausa guiada', 'Cómo quedaste'][i]}</span>`).join(' ');
  if (f.step === 'checkin') {
    const tiles = Object.entries(ZONE_INFO).map(([k, z]) => { const a = ACT[z.act]; return `<button class="ztile" data-z="${k}"><span><b>${esc(z.label)}</b><small>${a ? a.minutes + ' min · ' + esc(a.type) : ''}</small></span><span class="ar" aria-hidden="true">→</span></button>`; }).join('');
    v.innerHTML = `<div class="title-row"><div><p class="eyebrow">Pausa · 1 de 3</p><h1 style="margin-top:8px">¿Qué te molesta ahora?</h1><p class="muted" style="margin-top:6px">Tocá una zona y la pausa arranca sola.</p></div><div class="opts" style="margin:0">${stepsBar}</div></div>
     <div class="grid2"><div class="card stage3d"><span class="badge">También podés tocar el cuerpo</span><div id="slot3d"></div></div>
     <div class="card"><div class="ztiles">${tiles}<button class="ztile alt" data-z="auto"><span><b>No sé, elegí vos</b><small>Te sugerimos la más útil para hoy</small></span><span class="ar" aria-hidden="true">→</span></button></div>
      <div class="tens"><span>Tensión ahora <small>(opcional)</small></span><div class="scale sm" id="intScale">${[1, 2, 3, 4, 5].map(n => `<button class="${f.intensity === n ? 'on' : ''}" data-n="${n}" aria-label="Tensión ${n} de 5">${n}</button>`).join('')}</div></div>
      <a class="btn ghost sm" href="#app/colaborador/hoy" style="margin-top:14px">Cancelar</a></div></div>`;
    const av = mount3D('diag', $('#slot3d')); if (av) { av.setSelected([]); av.setActiveZone(null); }
    $$('.ztile').forEach(b => b.onclick = () => startWith(b.dataset.z));
    $$('#intScale button').forEach(b => b.onclick = () => { f.intensity = +b.dataset.n; $$('#intScale button').forEach(x => x.classList.toggle('on', x === b)); });
  } else if (f.step === 'rec') {
    const a = ACT[f.act]; const z = topZone(f); const camp = S.config.campana && CAMPAIGNS[S.config.campana.tema];
    const reasons = [z ? `Marcaste ${ZONE_INFO[z].label.toLowerCase()} con intensidad ${f.intensity} de 5.` : 'No marcaste una zona puntual.', `Dura ${a.minutes} minutos: entra en tu hueco libre.`, 'Se hace junto al escritorio, sin equipamiento.'];
    if (camp && camp.act === f.act) reasons.push(`Coincide con la ${camp.label.toLowerCase()} que lanzó RRHH.`);
    v.innerHTML = `<div class="title-row"><div><p class="eyebrow">Pausa · paso 2 de 4</p><h1 style="margin-top:8px">${esc(a.name)}</h1></div><div class="opts" style="margin:0">${stepsBar}</div></div>
     <div class="grid2"><div class="card"><span class="chip">${esc(a.type)} · ${a.minutes} min · ${a.steps.length} pasos</span><p style="font-size:18px;margin-top:14px">${esc(a.benefit)}</p>
      <h3 style="font-size:18px;margin-top:18px">Por qué te la sugerimos</h3><ul class="list">${reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <h3 style="font-size:18px;margin-top:18px">Los pasos</h3><ol class="list">${a.steps.map(s => `<li>${esc(s.title)} <span class="muted">(${s.dur} s)</span></li>`).join('')}</ol>
      <div class="opts" style="margin-top:20px"><button class="btn" id="fStart">Empezar la pausa</button><button class="btn ghost" id="fBack">Volver</button></div></div>
      <div class="card"><h3 style="font-size:18px">¿Preferís otra?</h3><div class="opts" style="flex-direction:column">${Object.entries(ACT).map(([k, x]) => `<button class="pick ${k === f.act ? 'on' : ''}" data-act="${k}">${esc(x.name)} <span class="muted" style="font-weight:500">· ${x.minutes} min</span></button>`).join('')}</div></div></div>`;
    $$('[data-act]').forEach(b => b.onclick = () => { f.act = b.dataset.act; renderFlow(); });
    $('#fBack').onclick = () => { f.step = 'checkin'; renderFlow(); };
    $('#fStart').onclick = () => { f.step = 'guide'; f.stepIx = 0; f.remaining = a.steps[0].dur; f.running = false; renderFlow(); };
  } else if (f.step === 'guide') {
    const a = ACT[f.act], s = a.steps[f.stepIx], last = f.stepIx === a.steps.length - 1;
    const total = a.steps.reduce((x, y) => x + y.dur, 0), done = a.steps.slice(0, f.stepIx).reduce((x, y) => x + y.dur, 0) + (s.dur - f.remaining);
    v.innerHTML = `<div class="title-row"><div><p class="eyebrow">Pausa · 2 de 3 · ${esc(s.phase)}</p><h1 style="margin-top:8px">${esc(s.title)}</h1></div><div class="opts" style="margin:0">${stepsBar}</div></div>
     <div class="grid2"><div class="card stage3d"><span class="badge">${esc(a.name)} · ${f.stepIx + 1} de ${a.steps.length}</span><div class="cvwrap"><div id="slot3d"></div><div class="cap3d" id="gCap" aria-live="polite"><span class="arw" data-arw>•</span><div><b data-capt>Mirá el movimiento</b><small data-capr></small></div></div></div><div class="prog" style="margin-top:12px"><i style="width:${Math.round(done * 100 / total)}%"></i></div></div>
      <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div class="timer" id="gTimer">${Math.floor(f.remaining / 60)}:${pad(f.remaining % 60)}</div></div>
       <p style="font-size:17px;margin-top:14px">${esc(s.instruction)}</p>
       <div class="duo" style="margin-top:14px;gap:12px"><div><b style="color:var(--green)">Hacé esto</b><ul class="list">${s.do.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><b style="color:var(--warn)">Evitá esto</b><ul class="list">${s.avoid.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
       <div style="display:flex;align-items:center;gap:14px;margin-top:14px"><span class="breathe ${f.running ? 'on' : ''}" aria-hidden="true"></span><p class="muted"><b>${esc(s.breath)}.</b> ${esc(s.breathCopy || '')}</p></div>
       <div class="gctl"><button class="btn" id="gPlay">${f.running || f.autostart ? 'Pausar el reloj' : 'Seguir con la pausa'}</button><button class="btn ghost" id="gPrev" ${f.stepIx === 0 ? 'hidden' : ''}>Volver un paso</button><button class="btn ghost" id="gNext">${last ? 'Terminar la pausa' : 'Saltar este paso'}</button></div>
       <div class="chg"><span>¿Preferís otra rutina? <small>Tocá una y empieza desde el primer paso</small></span><div class="rlist" id="gActs">${Object.entries(ACT).map(([k, x]) => `<button class="${k === f.act ? 'on' : ''}" data-act="${k}" aria-pressed="${k === f.act}"><b>${esc(x.name)}</b><small>${x.minutes} min</small></button>`).join('')}</div></div><p class="muted" style="font-size:14px;margin-top:10px">Cada paso dura lo que marca el reloj y pasa solo al siguiente. “Pausar el reloj” congela el tiempo si te interrumpen. “Saltar este paso” sirve si ya lo hiciste o no podés hacerlo.</p></div></div>`;
    const av = mount3D('exec', $('#slot3d'));
    const mv = (!s.anim || s.anim === 'neutral') ? 'posture' : s.anim;
    if (av) { av.setMovement(mv); av.recommendedFor(mv); av.setPaused(false); const zm = { neck: 'neck', shoulders: 'shoulders', chest: 'shoulders', torso: 'lumbar', lumbar: 'lumbar', walk: 'legs', knees: 'legs', wrists: 'wrists', eyes: 'eyes', blink: 'eyes' }; av.setSelected([]); av.setActiveZone(zm[s.anim] || null); }
    if (window.PIcapLoop && av && !S.capOn) { S.capOn = true; PIcapLoop(av, null); }
    if (window.PIcapLoop && av) { const el = document.getElementById('gCap'); (function upd() { if (!document.body.contains(el)) return; const c = av.cue && av.cue(); if (c) { el.querySelector('[data-capt]').textContent = c.text; el.querySelector('[data-capr]').textContent = 'Repetición ' + c.rep + ' · seguilo como en un espejo'; el.querySelector('[data-arw]').textContent = c.arrow; } requestAnimationFrame(upd); })(); }
    const nextStep = () => { const was = f.running; stopTimer(); if (last) { f.step = 'feedback'; f.after = Math.max(1, f.intensity - 1); } else { f.stepIx++; f.remaining = a.steps[f.stepIx].dur; f.autostart = was; } renderFlow(); };
    $('#gPlay').onclick = () => {
      if (f.running) { stopTimer(); renderFlow(); return; }
      f.running = true; renderFlow();
      timer = setInterval(() => { f.remaining = Math.max(0, f.remaining - (f.fast ? 6 : 1)); const el = $('#gTimer'); if (el) el.textContent = `${Math.floor(f.remaining / 60)}:${pad(f.remaining % 60)}`; if (f.remaining <= 0) { stopTimer(); if (!last) { f.stepIx++; f.remaining = a.steps[f.stepIx].dur; f.running = false; renderFlow(); $('#gPlay')?.click(); } else { f.step = 'feedback'; f.after = Math.max(1, f.intensity - 1); renderFlow(); } } }, 1000);
    };
    $('#gPrev').onclick = () => { const was = f.running; stopTimer(); f.stepIx--; f.remaining = a.steps[f.stepIx].dur; f.autostart = was; renderFlow(); };
    $('#gNext').onclick = nextStep;
    $$('#gActs button').forEach(b => b.onclick = () => { if (b.dataset.act === f.act) return; stopTimer(); f.act = b.dataset.act; f.stepIx = 0; f.remaining = ACT[f.act].steps[0].dur; f.autostart = true; renderFlow(); });
    if (f.autostart) { f.autostart = false; f.running = false; $('#gPlay').click(); }
  } else if (f.step === 'feedback') {
    const p = S.profile;
    v.innerHTML = `<div class="title-row"><div><p class="eyebrow">Pausa · 3 de 3</p><h1 style="margin-top:8px">¿Cómo quedó la tensión?</h1></div><div class="opts" style="margin:0">${stepsBar}</div></div>
     <div class="card" style="max-width:720px"><p class="muted">Antes marcaste ${f.intensity} de 5. Nadie de tu equipo ve tus respuestas.</p>
      <div class="scale" id="aScale" style="margin-top:12px">${[1, 2, 3, 4, 5].map(n => `<button class="${f.after === n ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}</div>
      ${p.temp ? `<h3 style="font-size:18px;margin-top:22px">¿En qué área trabajás? <span class="muted" style="font-weight:500;font-size:15px">Te lo preguntamos una sola vez</span></h3><div class="opts" id="arOpts">${AREAS.map(a => `<button class="pick ${f.area === a ? 'on' : ''}" data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div><p class="muted" style="font-size:13.5px;margin-top:8px">Tus pausas se guardan sin tu nombre. RRHH solo ve totales por área, de grupos de 5 personas o más.</p>` : ''}
      <details class="more"><summary>Contanos un poco más (opcional)</summary>
       <h3 style="font-size:16px;margin-top:12px">¿La pausa interfirió con tu trabajo?</h3><div class="opts" id="iOpts"><button class="pick ${!f.interf ? 'on' : ''}" data-i="0">No, entró bien</button><button class="pick ${f.interf ? 'on' : ''}" data-i="1">Sí, me cortó</button></div>
       <h3 style="font-size:16px;margin-top:12px">¿Te sirvió? (1 nada, 5 mucho)</h3><div class="scale" id="uScale">${[1, 2, 3, 4, 5].map(n => `<button class="${f.util === n ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}</div></details>
      <div class="opts" style="margin-top:20px"><button class="btn" id="fSave" ${p.temp && !f.area ? 'disabled' : ''}>Guardar mi pausa <span class="ar">→</span></button></div></div>`;
    const pickIn = (sel, fn) => $$(sel).forEach(b => b.onclick = () => { $$(sel).forEach(x => x.classList.toggle('on', x === b)); fn(b); const sv = $('#fSave'); if (sv) sv.disabled = !!(p.temp && !f.area); });
    pickIn('#aScale button', b => f.after = +b.dataset.n);
    pickIn('#uScale button', b => f.util = +b.dataset.n);
    pickIn('#iOpts .pick', b => f.interf = b.dataset.i === '1');
    pickIn('#arOpts .pick', b => f.area = b.dataset.a);
    $('#fSave').onclick = saveSession;
  } else if (f.step === 'done') {
    const p = S.profile, wc = weekCount(p.historial), stk = streak(p.historial), a = ACT[f.act];
    const unlocked = f.unlocked;
    v.innerHTML = `<div class="burst" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${i % 3}"></i>`).join('')}</div><div class="title-row"><div><p class="eyebrow">Pausa guardada</p><h1 style="margin-top:8px">Bien hecho. Volvés con más energía.</h1></div></div>
     <div class="kpis"><div class="kpi"><b>${f.intensity} → ${f.after}</b><p>Tensión antes y después</p></div><div class="kpi"><b>${a.minutes} min</b><p>${esc(a.name)}</p></div><div class="kpi"><b>${wc} / ${p.meta}</b><p>Pausas de tu meta semanal</p></div><div class="kpi"><b>${stk}</b><p>Días seguidos</p></div></div>
     ${unlocked ? `<div class="banner" style="margin-top:16px"><span><b>${esc(unlocked)}</b> Ya podés elegir un beneficio.</span><a class="btn sm" href="#app/colaborador/beneficios">Ver beneficios</a></div>` : ''}
     ${f.teamMsg ? `<div class="banner mint" style="margin-top:16px"><span>${esc(f.teamMsg)}</span></div>` : ''}
     <div class="opts" style="margin-top:20px"><a class="btn" href="#app/colaborador/semana">Ver mi semana</a><a class="btn ghost" href="#app/colaborador/hoy">Volver a mi día</a></div>`;
  }
}
async function saveSession() {
  const f = S.flow, p = S.profile, now = Date.now(), z = topZone(f) || Object.keys(ZONE_INFO).find(k => ZONE_INFO[k].act === f.act) || 'neck';
  if (p.temp) { if (!f.area) return; p.area = f.area; delete p.temp; await safe(() => Store.setDoc('miembros', p.anon, { area: p.area, alta: p.alta })); }
  const before = weekCount(p.historial), hadAny = (p.historial || []).length > 0;
  const rec = { anon: p.anon, area: p.area, zona: z, actividad: f.act, antes: f.intensity, despues: f.after, util: f.util, interfirio: !!f.interf, origen: f.origen, foco: f.focus, ts: now, semana: weekKey(now), hora: new Date(now).getHours() };
  $('#fSave').disabled = true;
  const ok = await safe(async () => { await Store.add('pausas', rec); return true; });
  if (!ok) { $('#fSave').disabled = false; return; }
  p.historial = [...(p.historial || []), { ts: now, act: f.act, zona: z, antes: f.intensity, despues: f.after }].slice(-200);
  await safe(() => Store.saveProfile(p));
  const after = weekCount(p.historial);
  f.unlocked = !hadAny ? 'Ganaste tu beneficio de bienvenida.' : (before < p.meta && after >= p.meta ? 'Cumpliste tu meta de la semana.' : '');
  const obj = S.config.objetivos?.[p.area];
  if (obj?.activo) { const n = await safe(() => Store.areaWeekCount(p.area)); if (n != null) f.teamMsg = `Tu pausa sumó al objetivo del equipo ${p.area}: ${n} de ${obj.meta} esta semana.`; }
  f.step = 'done'; renderFlow();
}

// ---------- Mi semana ----------
function renderWeek() {
  const p = S.profile, h = p.historial || [], wc = weekCount(h), stk = streak(h);
  const m = monday(Date.now()), days = histDays(h), today = dayKey(Date.now());
  const cells = Array.from({ length: 7 }, (_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); const k = dayKey(d); return `<div class="${days.has(k) ? 'done' : ''} ${k === today ? 'today' : ''}">${DAYS[d.getDay()]}<br><b>${d.getDate()}</b></div>`; }).join('');
  const last = [...h].reverse().slice(0, 8);
  const zc = {}; h.forEach(x => zc[x.zona] = (zc[x.zona] || 0) + 1);
  const topz = Object.entries(zc).sort((a, b) => b[1] - a[1])[0];
  const avgDrop = h.length ? (h.reduce((s, x) => s + (x.antes - x.despues), 0) / h.length).toFixed(1).replace('.', ',') : '—';
  $('#view').innerHTML = `<div class="title-row"><div><p class="eyebrow">Solo lo ves vos</p><h1 style="margin-top:8px">Mi semana</h1></div><a class="btn sm" href="#app/colaborador/pausa" id="wNow">Hacer una pausa</a></div>
   <div class="kpis"><div class="kpi"><b>${wc} / ${p.meta}</b><p>Pausas de tu meta semanal</p></div><div class="kpi"><b>${stk}</b><p>Días seguidos (el fin de semana no corta y tenés un comodín por semana)</p></div><div class="kpi"><b>${h.length}</b><p>Pausas en total</p></div><div class="kpi"><b>${avgDrop}</b><p>Puntos menos de tensión, en promedio</p></div></div>
   <div class="grid2" style="margin-top:18px"><div class="card"><h3 style="font-size:20px">Esta semana</h3><div class="week">${cells}</div><div class="prog" style="margin-top:16px"><i style="width:${Math.min(100, wc * 100 / p.meta)}%"></i></div>
     <h3 style="font-size:18px;margin-top:22px">Últimas pausas</h3>${last.length ? `<div class="scroll"><table><thead><tr><th>Día</th><th>Rutina</th><th>Tensión</th></tr></thead><tbody>${last.map(x => `<tr><td>${DAYS[new Date(x.ts).getDay()]} ${hm(x.ts)}</td><td>${esc(ACT[x.act]?.name || x.act)}</td><td>${esc(x.antes)} → ${esc(x.despues)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted" style="margin-top:8px">Todavía no hiciste pausas. La primera te da un beneficio de bienvenida.</p>'}</div>
    <div style="display:grid;gap:18px"><div class="card"><h3 style="font-size:18px">Tu meta</h3><p class="muted" style="margin-top:6px">Elegila vos. Podés cambiarla cuando quieras.</p><div class="opts" id="mOpts">${[5, 8, 10].map(n => `<button class="pick ${p.meta === n ? 'on' : ''}" data-m="${n}">${n} por semana</button>`).join('')}</div></div>
     <div class="card"><h3 style="font-size:18px">Lo que más te molesta</h3><p style="margin-top:8px;font-size:17px">${topz ? esc(ZONE_INFO[topz[0]]?.label || topz[0]) + ` <span class="muted">(${topz[1]} veces)</span>` : '<span class="muted">Aparece después de tu primera pausa.</span>'}</p></div>
     <div class="card" style="background:var(--surface2);box-shadow:none"><p class="eyebrow">Qué ve RRHH</p><p style="margin-top:8px;font-size:15px">Solo totales de tu área, y solo si son 5 personas o más. Nunca tu racha, tu meta ni este historial.</p></div></div></div>`;
  $('#wNow').onclick = e => { e.preventDefault(); S.flow = null; location.hash = 'app/colaborador/pausa'; };
  $$('#mOpts .pick').forEach(b => b.onclick = async () => { p.meta = +b.dataset.m; await safe(() => Store.saveProfile(p)); renderWeek(); });
}

// ---------- Beneficios ----------
function renderBenefits() {
  const p = S.profile, avail = benefitsAvailable(p), canjes = p.canjes || [];
  $('#view').innerHTML = `<div class="title-row"><div><p class="eyebrow">Club de beneficios</p><h1 style="margin-top:8px">Tus beneficios</h1></div><span class="chip">${avail} para canjear</span></div>
   <p class="muted" style="max-width:720px">Ganás uno con tu primera pausa y otro cada semana que cumplís tu meta. Se canjean en persona con un código. Los comercios y marcas que ves son ejemplos.</p>
   <div class="perks" style="margin-top:18px">${BENEFITS.map(b => { const c = canjes.find(x => x.id === b.id); return `<div class="perk"><p class="tag">${esc(b.src)}</p><h3>${esc(b.title)}</h3><p>${esc(b.desc)}</p>${c ? `<p class="muted" style="margin-top:12px;font-size:14px">Tu código</p><span class="code">${esc(c.code)}</span>` : `<button class="btn sm" style="margin-top:14px" data-b="${b.id}" ${avail ? '' : 'disabled'}>Canjear</button>`}</div>`; }).join('')}</div>`;
  $$('[data-b]').forEach(btn => btn.onclick = async () => {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    p.canjes = [...canjes, { id: btn.dataset.b, code, ts: Date.now() }];
    if (await safe(async () => { await Store.saveProfile(p); return true; })) { toast('Mostrá el código en el local.'); renderBenefits(); }
  });
}

// ---------- Datos de ejemplo para RRHH ----------
function sampleData() {
  let s = 20261204; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const sizes = { Legal: 14, Ventas: 9, 'Tecnología': 10, Marketing: 8, Operaciones: 4 };
  const zoneBias = { Legal: ['neck', 'neck', 'shoulders', 'eyes', 'lumbar'], Ventas: ['mind', 'neck', 'lumbar', 'legs'], 'Tecnología': ['wrists', 'eyes', 'eyes', 'neck'], Marketing: ['eyes', 'mind', 'neck'], Operaciones: ['lumbar', 'legs', 'legs'] };
  const now = Date.now(), DAY = 864e5, miembros = [], pausas = [], eventos = [];
  Object.entries(sizes).forEach(([area, n]) => {
    for (let i = 0; i < n; i++) {
      const anon = area + i, alta = now - (20 + r() * 8) * DAY, eng = r();
      miembros.push({ id: anon, area, alta });
      if (eng < .12) continue;
      for (let d = 27; d >= 0; d--) {
        const t = new Date(now - d * DAY); if (t.getDay() === 0 || t.getDay() === 6) continue;
        const decay = 1 - d / 60, prob = (eng * .75 + .1) * (d > 20 ? 1 : decay + .25);
        const k = r() < prob ? (r() < .35 ? 2 : 1) : 0;
        for (let j = 0; j < k; j++) {
          const hr = [10, 11, 11, 12, 14, 15, 15, 16, 16, 17][Math.floor(r() * 10)]; t.setHours(hr, Math.floor(r() * 60));
          const z = zoneBias[area][Math.floor(r() * zoneBias[area].length)], antes = 3 + Math.floor(r() * 3);
          pausas.push({ anon, area, zona: z, actividad: ZONE_INFO[z].act, antes, despues: Math.max(1, antes - (r() < .78 ? 1 + Math.floor(r() * 2) : 0)), util: 3 + Math.floor(r() * 3), interfirio: r() < .07, origen: r() < .82 ? 'sugerencia' : 'manual', ts: t.getTime(), semana: weekKey(t), hora: hr });
          eventos.push({ tipo: 'aceptada', area, ts: t.getTime() });
        }
        if (r() < .3) eventos.push({ tipo: r() < .65 ? 'pospuesta' : 'hoyno', area, ts: t.getTime() });
      }
    }
  });
  return { miembros, pausas, eventos };
}

// ---------- Métricas ----------
function metrics(d) {
  const now = Date.now(), DAY = 864e5, P = d.pausas, M = d.miembros;
  const byAnon = {}; P.forEach(p => { (byAnon[p.anon] = byAnon[p.anon] || []).push(p.ts); });
  const activated = M.filter(m => byAnon[m.id]).length;
  const active7 = M.filter(m => (byAnon[m.id] || []).some(t => t > now - 7 * DAY)).length;
  const eligible = M.filter(m => { const ts = byAnon[m.id]; return ts && Math.min(...ts) < now - 7 * DAY; });
  const retained = eligible.filter(m => byAnon[m.id].some(t => t > now - 7 * DAY)).length;
  const ev = d.eventos, acc = ev.filter(e => e.tipo === 'aceptada').length;
  const better = P.filter(p => p.despues < p.antes).length, noInt = P.filter(p => !p.interfirio).length;
  const avg = k => P.length ? (P.reduce((s, p) => s + (+p[k] || 0), 0) / P.length).toFixed(1).replace('.', ',') : '—';
  const days = Array.from({ length: 14 }, (_, i) => { const t = now - (13 - i) * DAY; const k = dayKey(t); return { k, d: new Date(t), n: P.filter(p => dayKey(p.ts) === k).length }; });
  const zones = {}; P.forEach(p => zones[p.zona] = (zones[p.zona] || 0) + 1);
  const hours = {}; for (let h = 9; h <= 18; h++) hours[h] = 0; P.forEach(p => { if (hours[p.hora] != null) hours[p.hora]++; });
  const w = weekKey(now);
  const areas = AREAS.map(a => { const mem = M.filter(m => m.area === a).length, pa = P.filter(p => p.area === a); const wk = pa.filter(p => p.semana === w).length; const zc = {}; pa.forEach(p => zc[p.zona] = (zc[p.zona] || 0) + 1); const tz = Object.entries(zc).sort((x, y) => y[1] - x[1])[0]; return { a, mem, wk, per: mem ? (wk / mem).toFixed(1).replace('.', ',') : '—', mejora: pct(pa.filter(p => p.despues < p.antes).length, pa.length), tz: tz ? tz[0] : null, total: pa.length }; });
  return { N: M.length, activation: pct(activated, M.length), weekly: pct(active7, M.length), retention: eligible.length ? pct(retained, eligible.length) : null, eligible: eligible.length, acceptance: pct(acc, ev.length), better: pct(better, P.length), noInt: pct(noInt, P.length), before: avg('antes'), after: avg('despues'), total: P.length, days, zones, hours, areas, weekTotal: P.filter(p => p.semana === w).length };
}

// ---------- Panel de RRHH ----------
async function loadReal() {
  const [miembros, pausas, eventos] = await Promise.all([Store.listMap('miembros'), Store.list('pausas'), Store.list('eventos')]);
  return { miembros, pausas, eventos };
}
async function renderHR(refreshOnly) {
  const v = $('#view'), hr = S.hr;
  if (!refreshOnly) {
    v.innerHTML = '<p class="muted">Cargando el panel…</p>';
    S.config = await safe(() => Store.getConfig()) || S.config;
    if (!S.unsub.length) { let t; const re = () => { clearTimeout(t); t = setTimeout(() => { if (location.hash.startsWith('#app/rrhh') && !S.hr.sample) renderHR(true); }, 800); }; S.unsub.push(Store.watch('pausas', re), Store.watch('miembros', re), Store.watch('config', re)); }
  }
  const real = await safe(loadReal, 'No se pudieron leer los datos.') || { miembros: [], pausas: [], eventos: [] };
  if (refreshOnly) S.config = await safe(() => Store.getConfig()) || S.config;
  const data = hr.sample ? sampleData() : real;
  const m = metrics(data);
  const enough = m.N >= MIN_GROUP || hr.showSmall || hr.sample;
  const zoneRows = Object.entries(m.zones).sort((a, b) => b[1] - a[1]);
  const zmax = zoneRows[0]?.[1] || 1, hmax = Math.max(1, ...Object.values(m.hours)), dmax = Math.max(1, ...m.days.map(x => x.n));
  const camp = S.config.campana && CAMPAIGNS[S.config.campana.tema];
  const topz = zoneRows[0]?.[0];
  const summary = m.total ? `Hay ${m.N} personas registradas y ${m.activation ?? 0}% ya hizo al menos una pausa. Esta semana se hicieron ${m.weekTotal} pausas, el ${fmtPct(m.better)} de ellas con mejora declarada y el ${fmtPct(m.noInt)} sin interferir con el trabajo. La molestia más frecuente es ${topz ? ZONE_INFO[topz].label.toLowerCase() : '—'}: ${topz ? ACCION[topz].toLowerCase() : ''}.` : 'Todavía no hay pausas registradas.';
  v.innerHTML = `<div class="title-row"><div><p class="eyebrow">Recursos Humanos</p><h1 style="margin-top:8px">Panel de bienestar</h1></div>
    <div class="opts" style="margin:0"><button class="pick ${!hr.sample ? 'on' : ''}" data-src="real">Tu prueba</button><button class="pick ${hr.sample ? 'on' : ''}" data-src="sample">Empresa de ejemplo</button></div></div>
   ${hr.sample ? '<div class="banner mint"><span>Estás viendo <b>datos de ejemplo</b> de una empresa de 45 personas, para mostrar cómo se lee el panel. No son resultados reales.</span></div>' : `<div class="banner mint"><span>Pausas registradas en esta prueba, sin nombres. Se actualiza solo.</span></div>`}
   ${!enough ? `<div class="card" style="text-align:center;padding:40px"><h3 style="font-size:24px">Todavía hay ${m.N} ${m.N === 1 ? 'persona' : 'personas'} registradas</h3><p class="muted" style="max-width:560px;margin:10px auto 0">Para cuidar la privacidad, el panel muestra datos recién cuando hay al menos 5 personas. Mientras tanto, mirá la empresa de ejemplo.</p></div>` : `
   <div class="kpis">
    <div class="kpi"><b>${m.N}</b><p>Personas registradas</p></div>
    <div class="kpi"><b>${fmtPct(m.activation)}</b><p>Hicieron su primera pausa</p></div>
    <div class="kpi"><b>${fmtPct(m.weekly)}</b><p>Usaron la herramienta en los últimos 7 días</p></div>
    <div class="kpi"><b>${fmtPct(m.retention)}</b><p>${m.eligible ? 'Siguen activas después de su primera semana' : 'Retención: se calcula desde la segunda semana'}</p></div>
    <div class="kpi"><b>${fmtPct(m.acceptance)}</b><p>Sugerencias aceptadas</p></div>
    <div class="kpi"><b>${fmtPct(m.better)}</b><p>Pausas con mejora declarada</p></div>
    <div class="kpi"><b>${fmtPct(m.noInt)}</b><p>Pausas que no interfirieron</p></div>
    <div class="kpi"><b>${m.before} → ${m.after}</b><p>Tensión promedio antes y después (1 a 5)</p></div>
   </div>
   <div class="card" style="margin-top:18px"><p class="eyebrow">Reporte para Dirección</p><p style="margin-top:8px;font-size:17px">${esc(summary)}</p></div>
   <div class="grid2" style="margin-top:18px">
    <div class="card"><h3 style="font-size:20px">Pausas por día, últimas dos semanas</h3><div class="cols">${m.days.map((x, i) => `<div title="${x.n} pausas"><span>${x.n || ''}</span><i class="${i === 13 ? 'today' : ''}" style="height:${x.n * 100 / dmax}%"></i>${DAYS[x.d.getDay()].slice(0, 1)}</div>`).join('')}</div></div>
    <div class="card"><h3 style="font-size:20px">Dónde aparece la tensión</h3><div class="bars" style="margin-top:14px">${zoneRows.length ? zoneRows.map(([z, n]) => `<div class="bar"><span>${esc(ZONE_INFO[z]?.label || z)}</span><span class="t"><i style="width:${n * 100 / zmax}%"></i></span><span>${n}</span></div>`).join('') : '<p class="muted">Sin datos todavía.</p>'}</div>${topz ? `<p style="margin-top:14px;font-size:15px"><b>Acción sugerida:</b> ${esc(ACCION[topz])}.</p>` : ''}</div>
   </div>
   <div class="grid2" style="margin-top:18px">
    <div class="card"><h3 style="font-size:20px">Por área</h3><p class="muted" style="font-size:14px;margin-top:4px">Las áreas con menos de ${MIN_GROUP} personas se ocultan para cuidar la privacidad.</p><div class="scroll" style="margin-top:8px"><table class="stack"><thead><tr><th>Área</th><th>Personas</th><th>Pausas por persona, esta semana</th><th>Con mejora</th><th>Acción sugerida</th></tr></thead><tbody>
     ${m.areas.map(x => x.mem >= MIN_GROUP || (hr.showSmall && !hr.sample) ? `<tr><td data-l="Área"><b>${esc(x.a)}</b></td><td data-l="Personas">${x.mem}</td><td data-l="Pausas por persona">${x.per}</td><td data-l="Con mejora">${fmtPct(x.mejora)}</td><td data-l="Acción">${x.tz ? esc(ACCION[x.tz]) : '—'}</td></tr>` : `<tr><td data-l="Área"><b>${esc(x.a)}</b></td><td data-l="Personas">${x.mem}</td><td colspan="3" class="mask">Menos de ${MIN_GROUP} personas: oculto</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h3 style="font-size:20px">Horario con más pausas</h3><div class="bars" style="margin-top:14px">${Object.entries(m.hours).map(([h, n]) => `<div class="bar"><span>${h}:00</span><span class="t"><i style="width:${n * 100 / hmax}%"></i></span><span>${n}</span></div>`).join('')}</div></div>
   </div>`}
   <div class="grid2" style="margin-top:18px">
    <div class="card"><p class="eyebrow">Acción</p><h3 style="font-size:20px;margin-top:6px">Campaña temática de la semana</h3><p class="muted" style="font-size:15px;margin-top:6px">Cambia el contenido de las sugerencias sin sumar avisos.</p>
     ${camp ? `<div class="banner" style="margin-top:12px"><span><b>Activa:</b> ${esc(camp.label)}</span><button class="btn sm" id="campEnd">Terminar</button></div>` : `<div class="opts" id="campOpts">${Object.entries(CAMPAIGNS).map(([k, c]) => `<button class="pick" data-c="${k}">${esc(c.label)}</button>`).join('')}</div>`}</div>
    <div class="card"><p class="eyebrow">Acción</p><h3 style="font-size:20px;margin-top:6px">Objetivos de equipo</h3><p class="muted" style="font-size:15px;margin-top:6px">Una meta de pausas por área. Suma sin mostrar quién hizo cada una.</p>
     <div style="display:grid;gap:8px;margin-top:12px">${AREAS.map(a => { const o = S.config.objetivos?.[a] || { activo: false, meta: 30 }; return `<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap"><label class="toggle"><input type="checkbox" data-obj="${esc(a)}" ${o.activo ? 'checked' : ''}> ${esc(a)}</label><span class="muted" style="font-size:14px">${o.meta} pausas por semana</span></div>`; }).join('')}</div></div>
   </div>`;
  $$('[data-src]').forEach(b => b.onclick = () => { hr.sample = b.dataset.src === 'sample'; renderHR(true); });
  if ($('#hrSmall')) $('#hrSmall').onchange = e => { hr.showSmall = e.target.checked; renderHR(true); };
  $$('[data-c]').forEach(b => b.onclick = async () => { const c = { ...S.config, campana: { tema: b.dataset.c, desde: Date.now() } }; if (await safe(async () => { await Store.setConfig(c); return true; })) { S.config = c; toast('Campaña lanzada: los colaboradores la ven en su día.'); renderHR(true); } });
  if ($('#campEnd')) $('#campEnd').onclick = async () => { const c = { ...S.config, campana: null }; if (await safe(async () => { await Store.setConfig(c); return true; })) { S.config = c; renderHR(true); } };
  $$('[data-obj]').forEach(i => i.onchange = async () => { const a = i.dataset.obj; const ob = { ...(S.config.objetivos || {}) }; ob[a] = { activo: i.checked, meta: ob[a]?.meta || 30 }; const c = { ...S.config, objetivos: ob }; if (await safe(async () => { await Store.setConfig(c); return true; })) { S.config = c; toast(i.checked ? `Objetivo activado para ${a}.` : `Objetivo desactivado para ${a}.`); } });
}

// ---------- Formulario de piloto ----------
$('#leadForm').addEventListener('submit', async e => {
  e.preventDefault();
  const emp = $('#lfEmpresa').value.trim(); if (!emp) return;
  await Store.ready;
  const ok = await safe(async () => { await Store.addLead({ empresa: emp, personas: $('#lfPersonas').value, rol: $('#lfRol').value, ts: Date.now() }); return true; });
  if (ok) { $('#lfOk').hidden = false; e.target.querySelector('button').disabled = true; }
});

route();
}
