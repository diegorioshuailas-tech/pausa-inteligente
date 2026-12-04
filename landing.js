// Web de venta: marquesina, leyenda del instructor 3D y calculadora de precios
{
const $ = (s, r = document) => r.querySelector(s);
const nf = n => Math.round(n).toLocaleString('es-AR');

// ---------- Marquesina ----------
const mq = $('#mq');
if (mq) {
  const words = ['Sin rankings', 'Sin presión', 'Sin instalar nada', '3 a 5 minutos', 'Datos solo agregados', 'Siempre se puede posponer', 'En el hueco justo'];
  const one = words.map(w => `<span>${w}</span><i></i>`).join('');
  mq.innerHTML = one + one;
}

// ---------- Leyenda que acompaña al instructor 3D ----------
function capLoop(coach, el) {
  if (!el) return; const t = el.querySelector('[data-capt]'), r = el.querySelector('[data-capr]'), a = el.querySelector('[data-arw]'); let last = '';
  const f = () => {
    requestAnimationFrame(f); if (!coach || !coach.cue) return;
    const c = coach.cue(); const key = c ? c.text + c.rep : 'none'; if (key === last) return; last = key;
    if (!c) { t.textContent = 'Elegí una zona para empezar'; r.textContent = 'El instructor te muestra el movimiento'; a.textContent = '•'; return; }
    t.textContent = c.text; r.textContent = 'Repetición ' + c.rep + ' · seguilo como en un espejo'; a.textContent = c.arrow;
    el.classList.remove('pulse2'); void el.offsetWidth; el.classList.add('pulse2');
  };
  requestAnimationFrame(f);
}
window.PIcapLoop = capLoop;

// ---------- Calculadora ----------
if ($('#rP')) {
  let yearly = false;
  const calc = () => {
    const P = +$('#rP').value, A = +$('#rA').value, act = Math.round(P * A / 100), price = 4, month = act * price * (yearly ? 10 / 12 : 1);
    $('#cP').textContent = nf(P); $('#cA').textContent = A + '%';
    $('#cOut').textContent = 'USD ' + nf(month);
    $('#cNote').textContent = `Pagás por ${nf(act)} personas activas. ${P - act > 0 ? `Las otras ${nf(P - act)} no se cobran.` : ''}${yearly ? ' Con pago anual: 12 meses al precio de 10.' : ''}`;
  };
  $('#rP').addEventListener('input', calc); $('#rA').addEventListener('input', calc);
  $('#cSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; yearly = b.dataset.y === '1'; [...$('#cSeg').children].forEach(x => x.classList.toggle('on', x === b)); calc(); });
  calc();
}
}
