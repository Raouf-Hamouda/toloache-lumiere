/* What each scene does with the light (luz.js draws it). */
(function () {
'use strict';
if (!window.Luz) return;
var U = Luz.util, conMano = U.conMano, PEN = U.PEN, lim = U.lim, mez = U.mez, suave = U.suave, lin = U.lin, G = Luz.guion;
/* the relief of the words and of the paper follows the same sun as the scene they stand in */
function sombraDe(el, s) { var l = Math.hypot(s[0], s[1]) || 1, x = (s[0] / l).toFixed(2), y = Math.max(.18, s[1] / l).toFixed(2); if (el.__s === x + y) return; el.__s = x + y; el.style.setProperty('--lx', x); el.style.setProperty('--ly', y); }

/* three bottles, one wall, one day. The sun turns as one moves on ; each agave grows in the shade behind its bottle, then the light softens and the next one comes */
var SOL = { espadin: [.90, .42], tobala: [.40, .66], coyote: [-.92, .42] }, SOMBRA = lin('#D3D0C8'), VELO = lin('#EFEDE8');      /* one wall, one sun: the same natural shade behind the three */
function dia(y, p, ids, entra) {
  var n = ids.length, i = Math.min(n - 1, Math.floor(p)), f = suave(.18, .82, p - i), j = Math.min(n - 1, i + 1), A = ids[i], B = ids[j];
  y.plantas.forEach(function (h) { var k = ids.indexOf(h.q.t); if (k < 0) { h.fuerza = 0; return; } var d = p - k; h.crece = k === 0 ? Math.max(entra, suave(0, .3, d)) : suave(-.70, .02, d); h.fuerza = suave(-.72, -.34, k === 0 ? 0 : d) * (k === n - 1 ? 1 : 1 - suave(.36, .80, d)); h.pen = PEN + .30 * (k === n - 1 ? 0 : suave(.22, .80, d)) + .10 * (k === 0 ? 0 : 1 - suave(-.6, -.1, d)); });
  var v = 4 * f * (1 - f) * .72; y.meta = conMano(y, [mez(SOL[A][0], SOL[B][0], f), mez(SOL[A][1], SOL[B][1], f)]); y.tinta = SOMBRA.map(function (q, k) { return mez(q, VELO[k], v); });
}
function letrero(el, b) { [].forEach.call(el.querySelectorAll('.bot__et'), function (q) { q.hidden = q.dataset.b !== b; }); }
var ID = ['espadin', 'tobala', 'coyote'];

/* the home */
G.tres = function (s, el) {
  var sec = el.closest('.tres'), tx = [].slice.call(el.querySelectorAll('.tres__t')), a = el.querySelector('.tres__bot'), x = el.querySelector('.tres__x'), fuera = window.IDA_HORS || [], ids = ID.filter(function (b) { return fuera.indexOf('acheter-' + b) < 0; }), cual = -1, entra = 0;
  if (!ids.length) ids = ID; if (ids.length < 3) { tx = tx.filter(function (t) { return ids.indexOf(t.dataset.b) >= 0 || (t.remove(), false); }); sec.style.height = 100 + 120 * (tx.length - 1) + 'svh'; } var n = tx.length;
  function pon(i) { if (i === cual) return; tx.forEach(function (t, k) { t.classList.toggle('ya', k === i); t.classList.toggle('se-fue', k < i); if (k !== i) t.setAttribute('inert', ''); else t.removeAttribute('inert'); }); letrero(el, tx[i].dataset.b); a.setAttribute('href', '/toloache-lumiere/acheter-' + tx[i].dataset.b); cual = i; }
  pon(0);
  s.antes = function (y, dt) {
    var b = sec.getBoundingClientRect(), rec = Math.max(1, b.height - el.clientHeight), q = lim(-b.top / rec, 0, 1) * (n - 1); y.p += (q - y.p) * (U.quieto.matches ? 1 : 1 - Math.exp(-dt * 7.5)); if (b.top < innerHeight * .55) entra = Math.min(1, entra + dt / 2.1); if (U.quieto.matches) entra = 1;
    dia(y, y.p, ids, entra);
    /* a dead zone between two bottles: no flicker when the hand rests on the limit */
    if (Math.abs(y.p - cual) > .56) pon(lim(Math.round(y.p), 0, n - 1)); sombraDe(x, y.sol); y.sigue = Math.abs(q - y.p) > .0008 || entra < 1 && b.top < innerHeight * .55;
  };
};

/* Les Mezcals: the page already moves from one agave to the next (--q on each article) ; the bottle and its light follow */
G.trio = function (s, el) {
  var ar = [].slice.call(el.parentElement.querySelectorAll('.trio__a')), nom = el.parentElement.querySelector('.trio__noms'), entra = 0, cual = 0;
  s.antes = function (y, dt) {
    var q = 0; ar.forEach(function (a, i) { if (i) q += lim(parseFloat(a.style.getPropertyValue('--q')) || 0, 0, 1); }); y.p += (q - y.p) * (U.quieto.matches ? 1 : 1 - Math.exp(-dt * 8)); entra = U.quieto.matches ? 1 : Math.min(1, entra + dt / 2.1); dia(y, y.p, ID, entra);
    if (Math.abs(y.p - cual) > .56) { cual = lim(Math.round(y.p), 0, 2); letrero(el, ID[cual]); } if (nom) sombraDe(nom, y.sol); y.sigue = Math.abs(q - y.p) > .0008 || entra < 1;
  };
};

/* a page with one bottle: its agave opens when the bottle comes in sight, the sun follows the hand and turns a little as one scrolls */
G.una = function (s, el) {
  var sol = (s.c.sol || [.9, .42]).slice(), entra = 0, x = el.querySelector('[data-calma]') || el.closest('[data-relieve]') || el;
  s.antes = function (y, dt) {
    var b = el.getBoundingClientRect(), k = lim((innerHeight - b.top) / (innerHeight + b.height), 0, 1); if (b.top < innerHeight * .72 && b.bottom > innerHeight * .2) entra = Math.min(1, entra + dt / 2.2); if (U.quieto.matches) entra = 1;
    y.plantas.forEach(function (h) { h.crece = entra; h.fuerza = suave(0, .35, entra); h.pen = PEN + .12 * (1 - suave(0, .7, entra)); });
    y.meta = conMano(y, [sol[0] + (k - .5) * -.30, sol[1] + (k - .5) * .20]); sombraDe(x, y.sol); y.sigue = entra < 1 && !U.quieto.matches && b.top < innerHeight * .72;
  };
};
/* La Tierra: one tobalá, from its first year to its ninth, while the five gestures go by */
G.nueve = function (s, el) {
  var sec = el.closest('section'), li = [].slice.call(sec.querySelectorAll('.gestes>li')), num = el.querySelector('.nueve__n b'), an = el.querySelector('.nueve__n span'), ya = 0, k = 0;
  function dice() { var l = document.documentElement.lang || 'fr'; an.textContent = an.dataset[(ya ? 'm' : 'u') + l] || an.dataset.mfr; }
  dice(); new MutationObserver(dice).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  s.antes = function (y, dt) {
    var tel = matchMedia('(max-width:860px) and (orientation:portrait),(max-width:559px)').matches, b = (tel ? el : sec).getBoundingClientRect(), q = tel ? lim((innerHeight * .92 - b.top) / (innerHeight * .95), 0, 1) : lim((innerHeight * .56 - li[0].getBoundingClientRect().top) / Math.max(1, li[li.length - 1].getBoundingClientRect().top - li[0].getBoundingClientRect().top), 0, 1); k += (q - k) * (U.quieto.matches ? 1 : 1 - Math.exp(-dt * 6));
    var h = y.plantas[0], e = mez(.30, 1, Math.pow(k, .85)); h.crece = mez(.34, 1, Math.pow(k, .8)); h.fuerza = suave(0, .06, k + .03); h.escala = e; h.pen = mez(.050, PEN, k);
    /* a year is reached, and only left again when one really goes back */
    var f = k * 8.999, m = Math.floor(f); if (m > ya || f < ya - .3) { ya = lim(m, 0, 8); num.textContent = ya + 1; dice(); }
    if (!tel) { var medio = innerHeight * .56, c = 0; li.forEach(function (x, i) { if (x.getBoundingClientRect().top < medio) c = i; }); li.forEach(function (x, i) { x.classList.toggle('es', i === c); }); } y.meta = conMano(y, [mez(.52, .92, k), mez(.62, .40, k)], .8); sombraDe(el, y.sol); y.sigue = Math.abs(q - k) > .0008;
  };
};

Luz.abre();
})();
