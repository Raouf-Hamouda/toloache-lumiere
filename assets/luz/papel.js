/* PAPEL: what the hand does to the paper, and the two plants of the menu.
   A ticket under the hand turns a little towards it, like a sheet held by a corner, and the light follows. It comes back by its own spring. */
(function () {
'use strict';
var quieto = matchMedia('(prefers-reduced-motion:reduce)'), raton = matchMedia('(hover:hover) and (pointer:fine)');
var HOJAS = '.boleto,.photo-bouton,.trio__bouton,.b2-bouton,.b-plein,.b-vide,.bouton,.camp__pastille,.scene__fond--porte ~ .scene__texte .scene__lien,.b2-barre__b,.bb__b,[data-res-ajouter],.porte__b', LUCES = HOJAS + ',.b2-opt,.qte__b,.rub';
function lim(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ---- the sheet: two springs (it turns up and down, left and right) */
var vivas = [], raf = 0, antes = 0;
function hoja(e) { for (var i = 0; i < vivas.length; i++) if (vivas[i].e === e) return vivas[i]; if (getComputedStyle(e).transform !== 'none') return null; var h = { e: e, x: 0, y: 0, vx: 0, vy: 0, mx: 0, my: 0 }; vivas.push(h); return h; }
function cuadro(t) {
  raf = 0; var dt = Math.min(.032, (t - (antes || t)) / 1000 || .016); antes = t;
  for (var i = vivas.length; i--;) {
    var h = vivas[i], n = 2; while (n--) { var d = dt / 2; h.vx += ((h.mx - h.x) * 170 - h.vx * 15) * d; h.vy += ((h.my - h.y) * 170 - h.vy * 15) * d; h.x += h.vx * d; h.y += h.vy * d; }
    if (!h.mx && !h.my && Math.abs(h.x) + Math.abs(h.y) < .03 && Math.abs(h.vx) + Math.abs(h.vy) < .3 || !h.e.isConnected) { h.e.style.transform = ''; vivas.splice(i, 1); continue; }
    h.e.style.transform = 'perspective(640px) rotateX(' + h.x.toFixed(2) + 'deg) rotateY(' + h.y.toFixed(2) + 'deg)';
  }
  if (vivas.length) raf = requestAnimationFrame(cuadro); else antes = 0;
}
function anda() { if (!raf) raf = requestAnimationFrame(cuadro); }
var hoy = null;
function suelta() { if (!hoy) return; for (var i = 0; i < vivas.length; i++) if (vivas[i].e === hoy) { vivas[i].mx = vivas[i].my = 0; } hoy = null; anda(); }
function mano(ev) {
  var q = ev.target && ev.target.closest ? ev.target : null, e = q && q.closest(LUCES), foto = null; if (!e && q && (foto = q.closest('a'))) e = foto.querySelector('.photo-bouton');
  if (e && e.matches('.est-inactif,[disabled]')) e = null; if (e !== hoy) suelta(); if (!e) return; hoy = e;
  var b = e.getBoundingClientRect(), x = lim((ev.clientX - b.left) / b.width, -.25, 1.25), y = lim((ev.clientY - b.top) / b.height, -.4, 1.4); e.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); e.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  if (quieto.matches || !e.matches(HOJAS)) return; var h = hoja(e); if (!h) return; h.my = (x - .5) * 2 * lim(1500 / b.width, 2.4, 8); h.mx = -(y - .5) * 2 * lim(620 / b.height, 5, 11); anda();
}
if (raton.matches) { addEventListener('pointermove', mano, { passive: true }); document.documentElement.addEventListener('pointerleave', suelta); addEventListener('scroll', suelta, { passive: true }); }

/* ---- a painted piece of the wall: its cracks go on in the white around it */
function muros() { [].forEach.call(document.querySelectorAll('.dicho'), function (e) { var x = 0, y = 0, n = e; while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } e.style.setProperty('--wx', -x + 'px'); e.style.setProperty('--wy', -(y % 784) + 'px'); }); }
if (document.querySelector('.dicho')) { muros(); addEventListener('load', muros); new ResizeObserver(muros).observe(document.body); }

/* ---- La Tierra and La Siembra: each word has its plant, the same drawing as in the menu of the telephone. It grows again when the hand comes */
var PLANTA = { tierra: 'tobala', siembra: 'espadin' }, NS = 'http://www.w3.org/2000/svg';
function planta(a) {
  var n = PLANTA[a.dataset.id]; if (!n || a.querySelector('.nav__planta') || !window.EMBLEMES_ANIME) return; var c, s = document.createElementNS(NS, 'svg'), g = document.createElement('span'); g.className = 'nav__planta'; g.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', '-120 -120 240 240'); s.setAttribute('focusable', 'false'); g.appendChild(s); a.insertBefore(g, a.firstChild);
  try { c = EMBLEMES_ANIME.mount(n, s, { color: 'currentColor', paper: 'var(--claro,#fff)' }); var b = s.firstElementChild.getBBox(), m = Math.max(b.width, b.height); if (m > 1) s.setAttribute('viewBox', [b.x + b.width / 2 - m / 2, b.y + b.height / 2 - m / 2, m, m].map(function (v) { return v.toFixed(1); }).join(' ')); } catch (e) { g.remove(); return; }
  var crece = function () { if (!quieto.matches) c.play(); }; a.addEventListener('mouseenter', crece); a.addEventListener('focus', crece);
}
function plantas() { [].forEach.call(document.querySelectorAll('.nav__lien--droite[data-id]'), planta); }
plantas(); var t = document.querySelector('.tete'); if (t) new MutationObserver(plantas).observe(t, { childList: true, subtree: true });
})();
