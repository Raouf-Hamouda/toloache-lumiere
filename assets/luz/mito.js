/* MITO: the paper theatre of El Mito. The story, the words and the drawings are the ones of the page (agavePaper, mound, hills, groundBump, puddles, hands…) ;
   what is new is how they move. Each piece of paper is drawn once, with its grain and its shadow, then it only slides, turns and fades: nothing is ever drawn again
   while one scrolls. The scroll sets the hour (p from 0 to 1), a soft spring follows it, the wind and the fire go on by themselves, and the hand moves the stage a little, near pieces more than far ones. */
(function () {
'use strict';
var $ = function (i) { return document.getElementById(i); }, st = $('stage'), sc = $('scroller'); if (!st || !sc) return;
var quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, raton = matchMedia('(hover:hover) and (pointer:fine)').matches, AQUI = (document.currentScript && document.currentScript.src || 'assets/luz/mito.js').replace(/[^/]*$/, ''), FOTO = 'assets/img/historia/';
function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
function mez(a, b, t) { return a + (b - a) * t; }
function seg(p, a, b) { return lim((p - a) / (b - a), 0, 1); }
function sua(p, a, b) { p = seg(p, a, b); return p * p * p * (p * (p * 6 - 15) + 10); }      /* starts and stops without a jerk */
function sale(p, a, b) { p = 1 - seg(p, a, b); return 1 - p * p * p; }
function va(p, a, b, c, d) { return sua(p, a, b) * (1 - sua(p, c, d)); }                       /* comes, stays, goes */

/* ---- drawing: the page writes its papers as small SVG texts ; here they are read and painted on a sheet, each with its shadow */
var grano = null, sombraK = 1;
function numeros(t) { return (t || '').split(/[\s,]+/).filter(Boolean).map(Number); }
function transforma(c, t) { (t || '').replace(/(\w+)\(([^)]*)\)/g, function (_, n, v) { v = numeros(v); if (n === 'translate') c.translate(v[0], v[1] || 0); else if (n === 'scale') c.scale(v[0], v.length > 1 ? v[1] : v[0]); else if (n === 'rotate') { if (v.length > 1) c.translate(v[1], v[2]); c.rotate(v[0] * Math.PI / 180); if (v.length > 1) c.translate(-v[1], -v[2]); } }); }
function forma(e) { var p = new Path2D(), a = function (n) { return +e.getAttribute(n) || 0; }; if (e.nodeName === 'path') return new Path2D(e.getAttribute('d')); if (e.nodeName === 'polygon') { var v = numeros(e.getAttribute('points')); for (var i = 0; i < v.length; i += 2) i ? p.lineTo(v[i], v[i + 1]) : p.moveTo(v[0], v[1]); p.closePath(); } else if (e.nodeName === 'rect') p.rect(a('x'), a('y'), a('width'), a('height')); else if (e.nodeName === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 7); else return null; return p; }
/* paper on paper: a dark line of contact, then a soft shadow that opens */
var CAPAS = [[.055, 16, 9, 15], [.13, 6.5, 3.6, 6], [.24, 1.6, 1.1, 1.8]];
function rellena(c, p, color, som, traza) {
  if (som) CAPAS.forEach(function (k) { c.save(); c.shadowColor = 'rgba(30,30,8,' + k[0] * 1.55 + ')'; c.shadowBlur = k[1] * sombraK; c.shadowOffsetX = k[2] * sombraK; c.shadowOffsetY = k[3] * sombraK; c.fillStyle = color; c.fill(p); if (traza) { c.lineWidth = traza; c.strokeStyle = color; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } c.restore(); });
  c.fillStyle = color; c.fill(p); if (traza) { c.lineWidth = traza; c.strokeStyle = color; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
}
function lee(c, e, q) {
  for (var h = e.firstElementChild; h; h = h.nextElementSibling) {
    var n = h.nodeName; if (n === 'clipPath' || n === 'defs' || /lt_grain/.test(h.getAttribute('fill') || '')) continue; var color = h.getAttribute('fill') || q.color, traza = +h.getAttribute('stroke-width') || q.traza || 0, op = h.getAttribute('opacity');
    c.save(); transforma(c, h.getAttribute('transform')); if (op != null) c.globalAlpha *= +op; if (h.getAttribute('filter')) q.som = true;
    if (n === 'g') {
      var hijos = [].slice.call(h.children), junta = h.getAttribute('fill') && hijos.length > 1 && hijos.every(function (x) { return x.nodeName !== 'g' && !x.getAttribute('fill') && !x.getAttribute('transform'); });
      if (junta) { var todo = new Path2D(); hijos.forEach(function (x) { todo.addPath(forma(x)); }); rellena(c, todo, color, q.som, traza); q.som = false; } else { var r = { color: color, traza: traza, som: q.som }; lee(c, h, r); q.som = h.getAttribute('filter') ? false : r.som; }
    } else { var p = forma(h); if (p) { rellena(c, p, color, q.som, traza); q.som = false; } }
    c.restore();
  }
}
/* the grain of the label's paper on every piece: the same sheet as the tickets of the shop */
function granea(c, w, h, f) { if (!grano) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = f; c.fillStyle = grano; c.fillRect(0, 0, w, h); c.restore(); }

/* ---- the stage: 1600 x 900, it always fills the window ; upright, one sees the middle of it */
var VB, K = 1, OX = 0, OY = 0, VW = 0, VH = 0, ALTO = false, M = null, D = 1, piezas = {}, ESC = null;
function medida() {
  VW = st.clientWidth || innerWidth; VH = st.clientHeight || innerHeight; ALTO = VW < VH; if (ALTO) { var h = Math.round(700 * VH / VW); VB = { x: 450, y: 880 - h, w: 700, h: h }; } else VB = { x: 0, y: 0, w: 1600, h: 900 };
  K = Math.max(VW / VB.w, VH / VB.h); OX = (VW - VB.w * K) / 2; OY = (VH - VB.h * K) / 2; D = Math.min(devicePixelRatio || 1, 2);
  M = ALTO ? { borde: .55, bx0: VB.x, bx1: VB.x + VB.w, letras: [818, 390, .78], fuego: { w: 1300, d: 20, m: 80, f: 140, br: [640, 800], ac: [[340, 640, 'm'], [300, 1000, 'd']] }, sol: [800, 210, .9], lados: [[540, 800, .85, 11, 12], [1070, 800, .80, 5, 12]], centro: [800, 780, 1.15, 2, 14], rayo: 1.2, vaso: 1.45, charco: 1.6, manos: [800, Math.round(VB.y + VB.h * .52), .78], bot: [800, Math.round(VB.y + VB.h * .52 + 87), 234, 100] }
    : { borde: 1, bx0: 0, bx1: 1600, letras: [800, 412, 1.06], fuego: { w: 1600, d: -62, m: -8, f: 34, br: [900, 800], ac: [[520, 430, 'm'], [420, 1250, 'd']] }, sol: [1080, 262, 1.12], lados: [[330, 790, 1.15, 11, 12], [1270, 790, 1.05, 5, 12]], centro: [800, 780, 1.35, 2, 14], rayo: 1.4, vaso: 1.7, charco: 1.9, manos: [800, 486, 1], bot: [800, 676, 340, 130] };
  var a = M.fuego; a.k = a.w / 1800;
}
var escena = null;      /* one layer above the wall, under the words */
/* a piece: a sheet that shows a part of the world (x y w h), drawn once */
function hoja(id, x, y, w, h, z, pinta, opt) {
  opt = opt || {}; var e = document.createElement('canvas'), d = D * (opt.d || 1); if (w * K * d * h * K * d > 4.2e6) d = Math.sqrt(4.2e6 / (w * h * K * K)); e.width = Math.max(1, Math.round(w * K * d)); e.height = Math.max(1, Math.round(h * K * d)); var c = e.getContext('2d'), s = e.width / w; c.setTransform(s, 0, 0, s, -x * s, -y * s); sombraK = s * (opt.som || 1);
  pinta(c, s); if (opt.grano !== 0) granea(c, e.width, e.height, opt.grano || .50); return pieza(id, e, x, y, w, h, z, opt);
}
function pieza(id, e, x, y, w, h, z, opt) { opt = opt || {}; e.className = 'mz' + (opt.clase ? ' ' + opt.clase : ''); e.style.cssText = 'left:' + ((x - VB.x) * K + OX).toFixed(2) + 'px;top:' + ((y - VB.y) * K + OY).toFixed(2) + 'px;width:' + (w * K).toFixed(2) + 'px;height:' + (h * K).toFixed(2) + 'px;transform-origin:' + (((opt.ox == null ? x + w / 2 : opt.ox) - x) * K).toFixed(1) + 'px ' + (((opt.oy == null ? y + h : opt.oy) - y) * K).toFixed(1) + 'px;visibility:hidden'; (opt.en || escena).appendChild(e); return piezas[id] = { e: e, z: z || 0, x: x, y: y, w: w, h: h, v: false, t: '', o: -1 }; }
function svg(t) { return new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + t + '</svg>', 'image/svg+xml').documentElement; }
function dibuja(t) { return function (c) { lee(c, svg(t), { color: '#000', som: false }); }; }
function agave(id, x, y, s, semilla, hojas, z, opt) { opt = opt || {}; var R = 262 * s, b = opt.sx || 1, a = opt.sy || 1; return hoja(id, x - R * b - 34, y - R * a - 36, 2 * R * b + 78, R * a + 36 + (opt.pie == null ? 52 * s + 26 : opt.pie), z, function (c) { if (opt.sx) { c.translate(x, y); c.scale(b, a); c.translate(-x, -y); } if (opt.monte !== 0) dibuja(window.mound({ x: x, y: y, scale: s }))(c); dibuja(window.agavePaper({ x: x, y: y, scale: s, leaves: hojas, seed: semilla, palette: opt.pal || 'bleu', outline: opt.borde || 0, shadow: 'leaf' }))(c); }, { ox: x, oy: y, d: opt.d }); }
function foto(id, n, x, y, w, h, z, opt) { var i = new Image(); i.decoding = 'async'; i.alt = ''; i.src = FOTO + n + (VW * (devicePixelRatio || 1) > 1300 ? '' : '_demi') + '.webp'; return pieza(id, i, x, y, w, h, z, opt); }

/* ---- the word: mexcalli, then metl + ixcalli. Every letter is its own small paper */
var LETRAS = [['m', 0, 1, 96, 1.02, 1.42, -2.5, 6], ['e', 0, 1, 58, .94, 1.22, 3, -10], ['t', 1, 1, 44, 1, 1.46, -4, 4], ['l', 2, 1, 36, 1.04, 1.52, 5, -4], ['+', 1, 0, 50, .62, .62, 0, 0], ['i', 2, 2, 36, 1.02, 1.5, -5, 8], ['x', 0, 2, 66, 1.08, 1.3, 2, 12], ['c', 0, 2, 56, .96, 1.24, -3, -6], ['a', 0, 2, 60, 1, 1.36, 4, 8], ['l', 0, 2, 36, 1.06, 1.54, -6, -4], ['l', 0, 2, 36, .98, 1.44, 3, 10], ['i', 0, 2, 36, 1.04, 1.5, -2, -12]];
function reparte(f, hueco, aire) { var xs = [], x = 0, g = null; LETRAS.forEach(function (l, i) { if (l[1] > f) { xs[i] = null; return; } if (g !== null && l[2] !== g) x += hueco; var w = l[3] + aire; xs[i] = x + w / 2; x += w; g = l[2]; }); return { xs: xs, w: x }; }
var L0 = reparte(0, 0, -2), L1 = reparte(1, 24, 6), L2 = reparte(2, 28, 6), letras = [], leyendas = [], LEY = { fr: ['agave', 'cuit au four'], es: ['agave', 'cocido en horno'], en: ['agave', 'cooked in the oven'] };
function palabra() {
  /* the word always stands under the sentence, even in a low window */
  var piso = 0; ['c1', 'c1b'].forEach(function (i) { var e = $(i); if (e) piso = Math.max(piso, e.offsetTop + e.offsetHeight); }); M.letras[1] = Math.max(M.letras[1], (piso + 22 - OY) / K + VB.y + 84 * M.letras[2]);
  letras = LETRAS.map(function (l, i) { var mas = l[0] === '+', w = mas ? 46 : l[3] + 16, h = mas ? 46 : 108 * l[5] * .84, e = document.createElement('span'), b = document.createElement('b'), s = K * M.letras[2]; b.textContent = l[0]; e.appendChild(b); e.className = 'mz mz-letra'; e.style.cssText = 'width:' + (w * s).toFixed(1) + 'px;height:' + (h * s).toFixed(1) + 'px;margin:' + (-h * s / 2).toFixed(1) + 'px 0 0 ' + (-w * s / 2).toFixed(1) + 'px;left:' + ((M.letras[0] - VB.x) * K + OX).toFixed(1) + 'px;top:' + ((M.letras[1] - VB.y) * K + OY).toFixed(1) + 'px;visibility:hidden'; b.style.cssText = 'font-size:' + (108 * l[4] * s).toFixed(1) + 'px;transform:' + (mas ? 'none' : 'scale(.84,1.12)'); escena.appendChild(e); return { e: e, l: l, i: i, t: '', o: -1 }; });
  leyendas = [0, 1].map(function (i) { var e = document.createElement('p'); e.className = 'mz mz-ley'; e.style.cssText = 'left:' + ((M.letras[0] - VB.x) * K + OX).toFixed(1) + 'px;top:' + ((M.letras[1] + 116 * M.letras[2] - VB.y) * K + OY).toFixed(1) + 'px;visibility:hidden'; escena.appendChild(e); return { e: e, t: '', o: -1 }; }); idioma();
}
function idioma() { var l = LEY[document.documentElement.lang] || LEY.fr; leyendas.forEach(function (q, i) { q.e.textContent = l[i]; }); }

/* ---- everything is cut out once: when the page opens, then again only if the window changes */
var LISTO = false;
function recorta() {
  if (escena) escena.remove(); escena = document.createElement('div'); escena.className = 'mz-escena'; escena.setAttribute('aria-hidden', 'true'); st.insertBefore(escena, st.firstChild); piezas = {}; medida();
  var ancho = ALTO ? [VB.x - 70, VB.w + 140] : [-70, 1740], suelo = ALTO ? 150 : 0;
  /* far, then near */
  function lomas(id, base, b, color, z) { hoja(id, ancho[0], base - 330, ancho[1], VB.y + VB.h - base + 420, z, function (c) { function p(dy) { var q = new Path2D(); q.rect(-200, base + dy, 2100, 1400); b.forEach(function (k) { q.moveTo(k[0] + k[1], base + k[2] + dy); q.arc(k[0], base + k[2] + dy, k[1], 0, 7); }); return q; } rellena(c, p(-7), '#DCD6A6', true); rellena(c, p(0), color, false); }, { d: .8, grano: .34 }); }
  lomas('lejos', 500 + (ALTO ? 80 : 0), [[40, 230, 60], [420, 300, 20], [830, 220, 70], [1200, 320, 10], [1560, 240, 60]], '#B9B482', .22);
  /* the sun and the first glass: they rise from behind the near hills */
  var S = M.sol; hoja('sol', S[0] - 150 * S[2], S[1] - 150 * S[2], 300 * S[2], 300 * S[2], .30, function (c) { var p = new Path2D(); p.arc(S[0], S[1], 110 * S[2], 0, 7); rellena(c, p, '#FED5A3', true); c.beginPath(); c.arc(S[0], S[1], 94 * S[2], 0, 7); c.lineWidth = 2; c.strokeStyle = 'rgba(216,154,46,.42)'; c.stroke(); }, { oy: S[1] });
  var hc = 165 * S[2], kc = hc / 384; foto('copita', 'copita_papier', S[0] - 349.5 * kc, S[1] + (52 + 82.5) * S[2] - 541 * kc, 700 * kc, 552 * kc, .46, { oy: S[1] });
  lomas('cerca', 710 + suelo, [[-20, 250, 50], [330, 200, 90], [720, 280, 40], [1110, 230, 90], [1490, 270, 50]], '#A6A274', .40);
  /* the field on both sides: eight agaves, each on its own */
  var IZQ = [[-230, 1020, 1.9, 32, 7, 0], [150, 1060, 2.2, 31, 7, .10], [20, 1040, 2.6, 33, 9, .32], [260, 1030, 1.6, 34, 7, .46]], DER = [[-210, 1025, 1.95, 42, 7, 0], [160, 1055, 2.1, 41, 9, .10], [60, 1035, 2.65, 46, 9, .32], [250, 1035, 1.65, 44, 7, .46]];
  [IZQ, DER].forEach(function (l, d) { l.forEach(function (r, i) { var g = M.borde; agave('b' + d + i, d ? M.bx1 - r[0] * g : M.bx0 + r[0] * g, 900 - (900 - r[1]) * g + (ALTO ? VB.y + VB.h - 900 : 0), r[2] * g, r[3], r[4], .55 + i * .17, { sx: .82, sy: 1.2, pie: 40, d: i < 2 ? .8 : 1 }); }); });
  palabra();
  /* the fire: three rows and the embers, each one alive on its own */
  var F = M.fuego, B = VB.y + VB.h, x0 = 800 - F.w / 2, k = F.k; [['f', .5], ['m', .72], ['d', .95]].forEach(function (q) { var g = document.createElement('div'); g.style.cssText = ''; pieza('fuego_' + q[0], g, x0, B - 700, F.w, 760, q[1], { clase: 'mz-fuego' }); });
  function llama(fila, n, x, y, w, h, base) { var i = new Image(); i.decoding = 'async'; i.alt = ''; i.src = FOTO + n + (VW * (devicePixelRatio || 1) > 1300 ? '' : '_demi') + '.webp'; i.style.cssText = 'left:' + ((x - x0) * K).toFixed(1) + 'px;top:' + ((y - B + 700) * K).toFixed(1) + 'px;width:' + (w * K).toFixed(1) + 'px;height:' + (h * K).toFixed(1) + 'px;transform-origin:50% ' + base + '%'; piezas['fuego_' + fila].e.appendChild(i); }
  llama('f', 'flammes_2', x0, B - F.f - 277 * k, F.w, 763 * k, 77); llama('m', 'flammes_5', x0, B - F.m - 238 * k, F.w, 756 * k, 96); llama('d', 'flammes_1', x0, B - F.d - 279 * k, F.w, 838 * k, 73);
  F.ac.forEach(function (a) { var q = a[0] / 1800; llama(a[2], 'flammes_4', a[1] - a[0] / 2, B + 45 - 826 * q, a[0], 903 * q, 91); }); var kb = F.br[0] / 1800; llama('d', 'flammes_3', F.br[1] - F.br[0] / 2, B + 40 - 625 * kb, F.br[0], 891 * kb, 70);
  /* the three agaves, the ground, the lightning */
  var C = M.centro, bx = C[0], by = C[1] - 90;
  hoja('suelo', ancho[0], by + 90 - 90 * 1.35, ancho[1], VB.y + VB.h - by + 160, .50, dibuja(window.groundBump({ x: bx, y: by + 90, scale: 1.35, t: 1, width: 1500 })), { d: .8, grano: .34 });
  M.lados.forEach(function (a, i) { agave('lado' + i, a[0], a[1], a[2], a[3], a[4], .62); }); agave('centro', bx, C[1], C[2], C[3], C[4], .74); agave('herido', bx, C[1], C[2], C[3], C[4], .74, { pal: 'violet', borde: 1, monte: 0, pie: 40 }); agave('cocido', bx, C[1], C[2], C[3], C[4], .74, { pal: 'brun', monte: 0, pie: 40 });
  hoja('charco', bx - 330 * M.charco / 1.9, by + 96 - 24, 700 * M.charco / 1.9, 100, .76, dibuja(window.puddles({ x: bx, y: by + 96, scale: M.charco, t: 1 })), { oy: by + 116 });
  function rayo(id, x, y) { var s = M.rayo, haut = (y - VB.y) / s + 60, ext = Math.max(0, haut - 300) + 40, f = function (a) { var p = new Path2D(); a.forEach(function (q, i) { var u = q[1] === -300 ? [q[0] - .2 * ext, -300 - ext] : q; u = [x + (ALTO ? -s : s) * u[0], y + s * u[1]]; i ? p.lineTo(u[0], u[1]) : p.moveTo(u[0], u[1]); }); p.closePath(); return p; }, an = (150 + .2 * ext) * s + 50, x1 = ALTO ? x - 40 : x - an, top = VB.y - 40, g = document.createElement('div'); pieza(id, g, x1, top, an + 40, y - top + 34, .80, { clase: 'mz-rayo' });
    hoja(id + 'h', x1, top, an + 40, y - top + 34, .80, function (c) { rellena(c, f([[-150, -300], [-97.5, -300], [-80, -211], [-17.5, -230], [0, 0], [-40, -165], [-115, -134]]), '#d07735', true); rellena(c, f([[-132, -300], [-113, -300], [-94, -192.5], [-25, -215], [-15, -87.5], [-39, -184], [-104, -152.5]]), '#ffffff', false); }, { en: g }); var h = piezas[id + 'h'].e.style; h.left = h.top = '0'; h.visibility = 'inherit'; }
  /* the hands: the arm, and the hand that opens at the wrist */
  var N = M.manos, logo = window.logoParts && window.logoParts().handTop || [], s = N[2], brazo = window.hands({ x: 0, y: 0, scale: 1, t: 1, part: 'haut', fixe: true }).match(/<path d="([^"]+)"/)[1], pol = function (a, r) { return [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)]; }, P = pol(-92, 210), pa = pol(-96, 210); P = pol(-124 + 28 + 4, 210);
  [0, 1].forEach(function (b) {
    var g = document.createElement('div'), gx = N[0] - 330 * s, gy = N[1] - 330 * s; pieza('mano' + b, g, gx, gy, 660 * s, 660 * s, b ? 1.02 : .92, { oy: N[1] }); g.classList.add('mz-grupo');
    function hijo(id, x, y, w, h, ox, oy, pinta) { hoja(id, x, y, w, h, 0, pinta, { en: g, ox: ox, oy: oy }); var q = piezas[id].e.style; q.left = ((x - gx) * K).toFixed(2) + 'px'; q.top = ((y - gy) * K).toFixed(2) + 'px'; q.visibility = 'inherit'; }
    var gira = function (c) { c.translate(N[0], N[1]); if (b) c.rotate(Math.PI); c.scale(s, s); }, q = b ? -1 : 1, W = [N[0] + q * P[0] * s, N[1] + q * P[1] * s];
    /* first the thickness and the shadow of both, then their faces: arm and hand stay one piece while the wrist turns */
    var caraB = new Path2D(brazo), caraM = new Path2D(); logo.forEach(function (l) { caraM.addPath(new Path2D(l.d)); });
    function capa(que, cara) { return function (c) { gira(c); var p = que, k = s; if (que === caraM) { c.translate(P[0], P[1]); c.rotate((-92 - 270) * Math.PI / 180); c.scale(.8, .8); c.translate(-534, -172); k = s * .8; } if (cara) { rellena(c, p, '#c9a06a', false); return; } var o = new Path2D(); o.addPath(p, new DOMMatrix([1, 0, 0, 1, 5 / k * q, 4 / k * q])); rellena(c, o, '#a07a4a', true); }; }
    var A = [N[0] - 260 * s, b ? N[1] - 70 * s : N[1] - 270 * s, 520 * s, 340 * s, N[0], N[1]], R = [W[0] - 190 * s, W[1] - 190 * s, 380 * s, 380 * s, W[0], W[1]];
    [['brazo', A, caraB, 0], ['dedos', R, caraM, 0], ['brazoc', A, caraB, 1], ['dedosc', R, caraM, 1]].forEach(function (x) { hijo.apply(null, [x[0] + b].concat(x[1], [capa(x[2], x[3])])); });
  });
  rayo('rayo1', bx, by - 30); rayo('rayo2', N[0], N[1]);
  /* one bottle, from the heart of the agave to the middle of the seal */
  var H = 160 * M.vaso, kb2 = H / 1478, g = document.createElement('div'), w = 700 * kb2, h = 1731 * kb2; pieza('bot', g, bx - 344 * kb2, by + 86 - 1604 * kb2, w, 1610 * kb2, .98, { clase: 'mz-bot', oy: by + 86 - H / 2, ox: bx }); var i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = FOTO + 'botella_papier.webp'; i.style.cssText = 'width:' + (w * K).toFixed(1) + 'px;height:' + (h * K).toFixed(1) + 'px'; g.appendChild(i); ESC = { bx: bx, by: by, H: H, cy: by + 86 - H / 2 };
  LISTO = true;
}

/* ---- where each thing is at the hour p ; T is the clock, for what lives by itself */
var px = 0, py = 0, mx = 0, my = 0, golpe = [0, 0], tiro = [0, 0], CAIDA = .15, T = 0;      /* CAIDA: how long the lightning takes to fall */
function pon(id, x, y, o, rot, esc, ey) {
  var q = typeof id === 'string' ? piezas[id] : id; if (!q) return; var v = o > .004; if (v !== q.v) { q.v = v; q.e.style.visibility = v ? 'visible' : 'hidden'; } if (!v) return;
  var t = 'translate3d(' + (x * K + mx * q.z).toFixed(2) + 'px,' + (y * K + my * q.z).toFixed(2) + 'px,0)' + (rot ? ' rotate(' + rot.toFixed(3) + 'deg)' : '') + (esc != null && esc !== 1 || ey != null ? ' scale(' + (esc == null ? 1 : esc).toFixed(4) + (ey == null ? '' : ',' + ey.toFixed(4)) + ')' : ''); if (t !== q.t) { q.t = t; q.e.style.transform = t; } o = Math.round(o * 1000) / 1000; if (o !== q.o) { q.o = o; q.e.style.opacity = o; }
}
function dice(id, p, a, b) { var e = $(id); if (!e) return; var o = a <= 0 ? 1 - sua(p, b - .016, b) : va(p, a, a + .022, b - .016, b), q = e.__q || (e.__q = { t: '', o: -1 }), sube = a <= 0 ? -sua(p, b - .03, b) * 46 : (1 - sale(p, a, a + .034)) * 34 - sua(p, b - .022, b) * 34, t = (e.classList.contains('centre') ? 'translate3d(-50%,calc(-50% + ' + sube.toFixed(1) + 'px),0)' : 'translate3d(0,' + sube.toFixed(1) + 'px,0)'); o = Math.round(o * 1000) / 1000; if (o !== q.o) { q.o = o; e.style.opacity = o; e.style.visibility = o < .004 ? 'hidden' : 'visible'; } if (t !== q.t) { q.t = t; e.style.transform = t; } }
function aire(f, a) { return quieto ? 0 : Math.sin(T * .9 + f) * a + Math.sin(T * 1.73 + f * 2.1) * a * .45; }
function sello() { var h = $('motsSceau'), v = h && h.firstElementChild; if (!v) return null; var r = v.getBoundingClientRect(), s = st.getBoundingClientRect(); if (!r.width) return null; var u = r.width / 466; return { x: (r.left - s.left + 234 * u - OX) / K + VB.x, y: (r.top - s.top + 248 * u - OY) / K + VB.y, h: 262 * u / K }; }
function pinta(p) {
  if (!LISTO) return; var B = VB.y + VB.h, i, d;
  /* the title, between two fields */
  dice('c0', p, 0, .122); dice('c1', p, .125, .212); dice('c1b', p, .205, .292);
  var RET = [0, .10, .32, .46];
  for (d = 0; d < 2; d++) for (i = 0; i < 4; i++) { var a = i < 2 ? 0 : .02, en = sale(p, a + RET[i] * .06, .088 + RET[i] * .06), sal = sua(p, .222 + i * .008, .300 + i * .006), g = M.borde; pon('b' + d + i, 0, (1 - en) * 760 * g + sal * 860 * g + p * 60 * (1 + i * .4), p < .312 ? 1 : 0, aire(i * 1.7 + d * 3, .55) * (1 + i * .15) + (d ? 1 : -1) * (1 - en) * 5, 1); }
  /* the word */
  var r = seg(p, .150, .238), k1 = sua(r, 0, .40), k2 = sua(r, .46, .86), lin = sale(p, .122, .162), lout = sua(p, .262, .294), lv = p > .118 && p < .300, s = M.letras[2], ex = [1e9, -1e9, 1e9, -1e9];
  letras.forEach(function (q, n) { var l = q.l, x2 = L2.xs[n] - L2.w / 2, x1 = L1.xs[n] == null ? x2 : L1.xs[n] - L1.w / 2, x0 = L0.xs[n] == null ? x1 : L0.xs[n] - L0.w / 2, x = r < .43 ? mez(x0, x1, k1) : mez(x1, x2, k2), o = 1, dy = 0, gi = l[6]; if (l[1] === 1) { o = sua(r, .20, .42); dy = -(1 - o) * 70; gi += (1 - o) * -24; } if (l[1] === 2) { o = sua(r, .62, .86); dy = (1 - o) * (l[2] === 1 ? -70 : 70); gi += (1 - o) * 26; } var h = sale(p, .120 + n * .0022, .154 + n * .0022); if (l[2] === 1) { ex[0] = Math.min(ex[0], x - l[3] / 2 - 8); ex[1] = Math.max(ex[1], x + l[3] / 2 + 8); } if (l[2] === 2) { ex[2] = Math.min(ex[2], x - l[3] / 2 - 8); ex[3] = Math.max(ex[3], x + l[3] / 2 + 8); } q.z = .86; pon(q, x * s, ((l[7] + dy) + (1 - h) * 120) * s - lout * 70, lv ? o * h * (1 - lout) : 0, gi + aire(n * 1.1, .5) + (1 - h) * (n % 2 ? 9 : -9)); });
  var le = sua(p, .222, .240) * (1 - lout); leyendas.forEach(function (q, n) { q.z = .86; pon(q, (ex[n * 2] + ex[n * 2 + 1]) / 2 * s, -lout * 70 + (1 - le) * 14, lv ? le : 0); });
  /* the fire rises under it */
  [['f', .150, .262, 300], ['m', .160, .268, 380], ['d', .170, .274, 460]].forEach(function (q, n) { var sube = sua(p, q[1] - .02, q[2] - .02), baja = sua(p, .266 + n * .004, .312); pon('fuego_' + q[0], 0, (1 - sube) * q[3] * (ALTO ? 1.25 : 1) + baja * 640, p > .128 && p < .315 ? 1 : 0, 0, 1, mez(.72, 1, sube)); });
  /* the hills, and the sun with its glass */
  var hl = sua(p, .262, .345), hc = sua(p, .275, .362), va1 = seg(p, .30, 1); pon('lejos', (va1 - .5) * -26, (1 - hl) * 740 - va1 * 26, p > .26 ? 1 : 0); pon('cerca', (va1 - .5) * -52, (1 - hc) * 560 - va1 * 10, p > .27 ? 1 : 0);
  var S = M.sol, bajo = B - S[1] + 170 * S[2], alto = S[1] - VB.y + 190 * S[2], sf = sua(p, .386, .440), flota = quieto ? 0 : Math.sin(T * .8) * 5; pon('sol', 0, (1 - sua(p, .292, .372)) * bajo - sf * alto + flota, p > .290 && p < .442 ? 1 : 0); pon('copita', 0, (1 - sua(p, .302, .382)) * bajo - sf * (alto + 90) + flota * 1.5, p > .300 && p < .442 ? 1 : 0, aire(2, .8)); dice('c2', p, .300, .402);
  /* three agaves ; the lightning ; what comes out of it */
  var en2 = sua(p, .385, .452), va2 = sua(p, .628, .690), campo = p > .38 && p < .695, baja2 = (1 - en2) * 520 + va2 * 620, q0 = golpe[0], sac = quieto ? 0 : Math.exp(-q0 * 5) * Math.sin(q0 * 34) * (q0 > 0 && q0 < 1.2 ? 1 : 0);
  dice('c3a', p, .402, .462); dice('c3b', p, .464, .522); dice('c3c', p, .518, .648);
  pon('suelo', 0, (1 - sua(p, .392, .446)) * 430 + va2 * 470, campo ? 1 : 0); pon('lado0', 0, baja2 * .92 + (1 - en2) * 40, campo ? 1 : 0, aire(1, .5) + sac * 2.2); pon('lado1', 0, baja2 * .92 + (1 - en2) * 80, campo ? 1 : 0, aire(4, .5) - sac * 2.2);
  var fue = tiro[0] >= CAIDA || p >= .535, her = fue ? (quieto ? 1 : 1 - .55 * Math.exp(-q0 * 2.6) * (.5 + .5 * Math.cos(q0 * 26))) : 0, coc = sua(p, .500, .528), giro = aire(2.6, .4) + sac * 3.4;
  pon('centro', sac * 3, baja2, campo ? 1 : 0, giro); pon('herido', sac * 3, baja2, campo && fue ? her * (1 - coc) : 0, giro); pon('cocido', sac * 3, baja2, campo && fue ? sua(p, .488, .512) : 0, giro);
  rayo('rayo1', tiro[0] / CAIDA, tiro[0] > 0 && p < .512 ? 1 - sua(p, .486, .511) : 0); var ch = sale(p, .532, .592); pon('charco', 0, va2 * 620, campo ? sua(p, .530, .552) : 0, 0, mez(.2, 1, ch), mez(.5, 1, ch));
  /* the bottle: it comes up, goes to the middle, is held, struck, and takes its place in the seal */
  var Bt = M.bot, up = sua(p, .512, .592), mitad = sua(p, .632, .745), lib = sua(p, .765, .835), fin = sua(p, .862, .945), H1 = Bt[2], cy1 = Bt[1] - H1 / 2, bx = mez(ESC.bx, Bt[0], mitad), cy = mez(ESC.cy, cy1, mitad) + (quieto ? 0 : Math.sin(T * .9) * 4 * mitad * (1 - fin)), es = mez(ESC.H, H1, mitad) / ESC.H * (1 + .08 * lib), q1 = golpe[1], sac2 = quieto ? 0 : Math.exp(-q1 * 5) * Math.sin(q1 * 34) * (q1 > 0 && q1 < 1.2 ? 1 : 0);
  if (fin > 0) { var ob = sello(); if (ob) { bx = mez(bx, ob.x, fin); cy = mez(cy, ob.y, fin); es = mez(es, ob.h / ESC.H, fin); } }
  var bo = piezas.bot; if (bo) { bo.z = .98 * (1 - fin); bo.e.style.overflow = up < 1 && p < .60 ? 'hidden' : 'visible'; var im = bo.e.firstChild, ty = 'translate3d(0,' + ((1 - up) * 101).toFixed(2) + '%,0)'; if (im.__t !== ty) { im.__t = ty; im.style.transform = ty; } } pon('bot', bx - ESC.bx, cy - ESC.cy, p > .511 ? 1 : 0, (aire(5, .5) + sac2 * 2.6) * mitad * (1 - fin), es);
  /* the two hands */
  var N = M.manos, me = sua(p, .642, .722), ms = sua(p, .858, .935), abre = lib * Bt[3], cie = sua(p, .690, .722) * (1 - lib * .85), mv = p > .638 && p < .938; dice('c4a', p, .652, .724); dice('c4b', p, .728, .860); dice('c5', p, .888, 2);
  [0, 1].forEach(function (b) { var q = b ? 1 : -1, le = (b ? B - N[1] : N[1] - VB.y) + 300 * N[2]; pon('mano' + b, 0, q * ((1 - me) * le + abre + ms * le) + q * sac2 * -5, mv ? 1 : 0, q * ((1 - me) * 16 + lib * 3) + aire(b * 3, .7)); if (mv) { var t = 'rotate(' + (mez(7, -16, sua(p, .664, .722)) + lib * 7 + aire(b * 2 + 1, .8)).toFixed(2) + 'deg)'; ['dedos', 'dedosc'].forEach(function (n) { var dd = piezas[n + b]; if (dd && dd.t !== t) { dd.t = t; dd.e.style.transform = t; } }); } });
  rayo('rayo2', tiro[1] / CAIDA, tiro[1] > 0 && p < .784 ? 1 - sua(p, .756, .783) : 0);
  var h = $('hint'); if (h) h.classList.toggle('off', p > .02);
}
/* the lightning comes down behind an edge that slides: the drawing itself does not change */
function rayo(id, k, o) { var a = piezas[id], b = piezas[id + 'h']; if (!a) return; pon(a, 0, 0, o); if (o <= .004) return; k = lim(k, 0, 1); k = k * k * (1.6 - .6 * k); var t = 'translate3d(0,' + (-(1 - k) * 100).toFixed(2) + '%,0)', u = 'translate3d(0,' + ((1 - k) * 100).toFixed(2) + '%,0)'; if (a.t2 !== t) { a.t2 = t; a.e.style.transform = t; a.t = ''; b.e.style.transform = u; } }

/* ---- the hour: the empty stretches of the road are shorter, the rest keeps its pace */
var VIA = [[0, 0], [.125, .125], [.295, .305], [.345, .352], [.375, .398], [.545, .580], [.572, .640], [.915, .948], [.965, 1], [1, 1]];
function hora(s) { for (var i = 1; i < VIA.length; i++) if (s <= VIA[i][0]) { var a = VIA[i - 1], b = VIA[i]; return mez(a[1], b[1], (s - a[0]) / (b[0] - a[0])); } return 1; }
function camino(p) { for (var i = 1; i < VIA.length; i++) if (p <= VIA[i][1]) { var a = VIA[i - 1], b = VIA[i]; return b[1] === a[1] ? a[0] : mez(a[0], b[0], (p - a[1]) / (b[1] - a[1])); } return 1; }
function abierta() { return document.documentElement.classList.contains('porte-ouverte'); }
var meta = 0, P = 0, V = 0, raf = 0, ta = 0, topS = 0, largo = 1, dentro = true, tocado = 0;
function donde() { return hora(lim((scrollY - topS) / largo, 0, 1)); }
function cuadro(t) {
  raf = 0; var dt = lim((t - (ta || t)) / 1000, 0, .05) || .016; ta = t; T += dt;
  /* a spring without a rebound: it never jumps, even with the notches of a wheel */
  if (quieto) { P = meta; V = 0; } else { var n = 2, d = dt / n, w = 11.5; while (n--) { V += ((meta - P) * w * w - 2 * w * V) * d; P += V * d; } }
  mx += (px - mx) * (1 - Math.exp(-dt * 4.5)); my += (py - my) * (1 - Math.exp(-dt * 4.5));
  [[.456, .535], [.724, .800]].forEach(function (g, i) { tiro[i] = P >= g[0] && P < g[1] ? tiro[i] + dt : P >= g[1] ? 9 : 0; golpe[i] = tiro[i] >= CAIDA && tiro[i] < 9 ? tiro[i] - CAIDA : 0; }); pinta(P);
  var vivo = !quieto && (t - tocado < 45000); if (dentro && !document.hidden && (vivo || Math.abs(meta - P) > 1e-5 || Math.abs(V) > 1e-5)) anda(); else ta = 0;
}
function anda() { if (!raf) raf = requestAnimationFrame(cuadro); }
function mide() { topS = sc.offsetTop; largo = Math.max(1, sc.offsetHeight - VH); }
function rehace() { medida(); mide(); recorta(); meta = P = donde(); V = 0; pinta(P); anda(); }
var reloj = 0, ancho = 0, alto = 0;
function cambia() { clearTimeout(reloj); reloj = setTimeout(function () { var w = st.clientWidth, h = st.clientHeight; if (w === ancho && Math.abs(h - alto) < 2) { mide(); return; } ancho = w; alto = h; rehace(); }, 160); }
function empieza() {
  var i = new Image(); i.onload = i.onerror = function () {
    try { if (i.width) { var q = document.createElement('canvas'); q.width = i.width; q.height = i.height; var c = q.getContext('2d'); c.drawImage(i, 0, 0); var dt = c.getImageData(0, 0, q.width, q.height), a = dt.data; for (var k = 0; k < a.length; k += 4) { var v = a[k] - 243.5, o = v < 0; a[k] = o ? 58 : 255; a[k + 1] = o ? 52 : 250; a[k + 2] = o ? 22 : 222; a[k + 3] = Math.min(120, Math.abs(v) * (o ? 5.2 : 4.4)); } c.putImageData(dt, 0, 0); grano = c.createPattern(q, 'repeat'); } } catch (e) {}
    ancho = st.clientWidth; alto = st.clientHeight; rehace(); document.documentElement.classList.add('mito-listo');
  }; i.src = AQUI + 'papel.webp';
}
addEventListener('scroll', function () { tocado = performance.now(); if (!abierta()) meta = donde(); anda(); }, { passive: true }); addEventListener('resize', cambia); addEventListener('orientationchange', cambia);
if (raton && !quieto) addEventListener('pointermove', function (e) { tocado = performance.now(); px = -(e.clientX / innerWidth - .5) * 34; py = -(e.clientY / innerHeight - .5) * 20; anda(); }, { passive: true });
document.addEventListener('visibilitychange', anda); new IntersectionObserver(function (l) { dentro = l[l.length - 1].isIntersecting; if (dentro) { tocado = performance.now(); anda(); } }).observe(sc);
new MutationObserver(function () { idioma(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
/* the words of the seal, at the end (the bottle comes to stand in the middle of it) */
(function () { var h = $('motsSceau'); if (!h || !window.logoParts || h.firstElementChild) return; var L = window.logoParts(), v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), t = ''; v.setAttribute('aria-hidden', 'true'); v.setAttribute('focusable', 'false'); v.setAttribute('class', 'sceau'); v.setAttribute('viewBox', '209 52 466 499'); ['arc', 'toloache', 'legitimo'].forEach(function (k) { (L[k] || []).forEach(function (q) { t += '<path d="' + q.d + '" fill-rule="evenodd"/>'; }); }); v.innerHTML = t; h.appendChild(v); })();
window.__setProgress = function (p) { scrollTo({ top: topS + largo * camino(p), behavior: 'instant' }); meta = P = p; V = 0; tiro = [p >= .456 ? 1 : 0, p >= .724 ? 1 : 0]; golpe = [0, 0]; pinta(p); anda(); };
window.__mito = { get p() { return P; }, get piezas() { return piezas; }, pinta: pinta, hora: hora };
/* the four doors at the foot of the page: their emblems, as before */
(function () { var hs = [].slice.call(document.querySelectorAll('#cartes .hcarte__em')), NS = 'http://www.w3.org/2000/svg'; if (!hs.length) return;
  function monta(h) { if (h.__c !== undefined) return h.__c; h.__c = null; if (!window.EMBLEMES_ANIME) return null; var v = document.createElementNS(NS, 'svg'); v.setAttribute('viewBox', '-120 -120 240 240'); v.setAttribute('aria-hidden', 'true'); v.setAttribute('focusable', 'false'); h.appendChild(v); var c = null; try { c = window.EMBLEMES_ANIME.mount(h.getAttribute('data-em'), v, { color: '#2B2118', paper: '#FEF9F3' }); } catch (e) { c = null; } if (!c) { h.removeChild(v); return null; } try { var b = v.firstElementChild.getBBox(); if (b.width > 0) { var m = Math.max(b.width, b.height) * .1; v.setAttribute('viewBox', b.x - m + ' ' + (b.y - m) + ' ' + (b.width + 2 * m) + ' ' + (b.height + 2 * m)); } } catch (e) {} return h.__c = c; }
  function juega(h) { var c = monta(h); if (!c || quieto) return; if (h.__j && typeof c.playCrown === 'function') { c.playCrown(); return; } h.__j = true; if (c.play) c.play(); }
  hs.forEach(function (h) { var a = h.closest('a'); if (!a) return; a.addEventListener('mouseenter', function () { juega(h); }); a.addEventListener('focus', function () { juega(h); }); }); var io = new IntersectionObserver(function (l) { l.forEach(function (e) { if (!e.isIntersecting) return; if (e.intersectionRatio >= .4) { juega(e.target); io.unobserve(e.target); } else monta(e.target); }); }, { threshold: [0, .4] }); hs.forEach(function (h) { io.observe(h); }); })();
/* it starts when the door of the house is open */
window.__historiaRelire = function () { if (!abierta()) { empieza(); return; } var o = new MutationObserver(function () { if (!abierta()) { o.disconnect(); empieza(); } }); o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); };
})();
