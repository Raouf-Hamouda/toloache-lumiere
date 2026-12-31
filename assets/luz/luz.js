/* LUZ: the light of the house, on the site as it is.
   Letters, bottles, labels and buttons stay real text and real photos, always sharp. One sheet per scene lies behind them and
   paints only what is soft: the shadow of the bottle with the light that falls through its glass, and the shadow of the agave.

   <div data-luz='{"sol":[.9,.36],"tinta":"#D9D6C2","plantas":[…]}'> … <img data-sombra="110"> … <i data-piedra="120"> … </div>
   sol       where the shadows fall, for one step away from the wall (right, down)
   tinta     colour of a white wall in the shade
   plantas   t espadin|tobala|coyote, e size, z distance from the wall, s which plant, n leaves ; its foot: x y (share of the scene),
             or b dx dy: beside bottle number b, in heights of that bottle, so that plant and bottle keep together on every screen
   data-sombra  on a picture: it throws its shadow from this far ; data-forma its outline
   The hand holds the light: shadows turn away from it, and the leaves it brushes bend and swing back. A scroll is a breath of air.
   data-piedra  the stone: depth of its top ; data-calma words that no shadow may cross                                        */
(function () {
'use strict';
var AQUI = (document.currentScript && document.currentScript.src || 'assets/luz/luz.js').replace(/[^/]*$/, ''), H = document.documentElement;
var quieto = matchMedia('(prefers-reduced-motion:reduce)'), raton = matchMedia('(hover:hover) and (pointer:fine)');
function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
function mez(a, b, t) { return a + (b - a) * t; }
function suave(a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
var PEN = .022;
function lin(h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); }

/* ------------------------------------------------------------------------------------------------ the drawings */
var CAB = '#version 300 es\nprecision highp float;precision highp sampler2D;precision highp sampler2DArray;\n';
/* an agave: every leaf is a blade in space, it opens, bends and breathes ; what is drawn is where the sun throws it on the wall */
var V_HOJA = CAB + 'layout(location=0) in vec2 a;layout(location=1) in vec4 i1;layout(location=2) in vec4 i2;layout(location=3) in vec2 i3;' +
'uniform vec2 uTam,uSol;uniform vec3 uPie;uniform float uEsc,uViento,uT,uCrece,uPen,uTipo;out vec2 vX;out float vT;flat out vec2 vK;out vec2 vW;' +
'float ancho(float t){t=clamp(t,0.,1.);return uTipo<.5?mix(.60,1.,smoothstep(0.,.34,t))*(1.-t*t*t):uTipo<1.5?mix(.42,1.,smoothstep(0.,.50,t))*pow(max(1.-pow(t,2.7),0.),1.06)*1.14:mix(.78,1.,smoothstep(0.,.26,t))*pow(1.-t,.78)*1.22;}' +
'float g;vec3 eje(float t){float az=i1.x,L=i1.z*uEsc*(.25+.75*g),cu=i2.x*g;float el=mix(1.52,i1.y,g);float v=uViento*(sin(uT*.71+i2.y*6.283)+.55*sin(uT*1.37+i2.y*17.)+.28*sin(uT*2.63+i2.y*31.))*.013;el+=v*t+cu*t*t;az+=v*.7*t;' +
'vec3 d=vec3(cos(el)*cos(az),-sin(el),cos(el)*sin(az)),d0=vec3(cos(i1.y)*cos(i1.x),-sin(mix(1.52,i1.y,g)),cos(i1.y)*sin(i1.x));vec3 P=uPie+mix(d0,d,.7)*L*t;float m=4.+10.*t,u=(P.z-m)/46.;P.z=m+46.*(u>9.?u:log(1.+exp(u)));return P;}' +
'vec2 cae(vec3 q){return q.xy+uSol*q.z;}' +
'void main(){g=clamp((uCrece*1.5-i2.z*.5),0.,1.);g=1.-pow(1.-g,3.);float t=a.y;vec3 c=eje(t);vec3 W=vec3(-sin(i1.x),0.,cos(i1.x));float w0=i1.w*uEsc*ancho(t)*(.35+.65*g);vec2 h=cae(c+W*w0)-cae(c);' +
'vec2 tg=cae(eje(min(t+.02,1.01)))-cae(eje(t-.02))+i3*(pow(min(t+.02,1.),1.8)-pow(max(t-.02,0.),1.8));vec2 no=normalize(vec2(-tg.y,tg.x)+1e-4);float w=length(vec2(dot(h,no),w0*.22));float pe=1.1+c.z*uPen;float ex=pe+w*.42+1.;' +
'vX=vec2(a.x*(w+ex),w);vT=t;vW=vec2(pe,1.-.30*smoothstep(150.,430.,c.z));float L=length(cae(eje(1.))-cae(eje(0.)));vK=vec2(i2.w,max(L,40.));vec2 s=cae(c)+i3*pow(t,1.8)+no*a.x*(w+ex);vec2 n=s/uTam*2.-1.;gl_Position=vec4(n.x,-n.y,0,1);if(g<.004)gl_Position=vec4(2,2,0,1);}';
var F_HOJA = CAB + 'in vec2 vX;in float vT;flat in vec2 vK;in vec2 vW;out vec4 o;uniform sampler2DArray uBorde;uniform float uFuerza;' +
'float F(float u){return smoothstep(-1.,1.,u);}' +
'void main(){float pe=vW.x,lod=max(0.,log2(1024.*pe*1.1/vK.y));float d1=textureLod(uBorde,vec3(vT,.5,vK.x*2.),lod).r,d2=textureLod(uBorde,vec3(vT,.5,vK.x*2.+1.),lod).r;float w1=vX.y*(.94+d1*.42),w2=vX.y*(.94+d2*.42);' +
'float a=F((w2-vX.x)/pe)-F((-w1-vX.x)/pe);a*=smoothstep(0.,.03,vT)*(1.-smoothstep(1.-min(.4,pe/vK.y),1.,vT)*.999);a*=mix(1.,.76,vT*vT)*vW.y;o=vec4(1.-a*uFuerza,1,1,1);}';
/* a picture that throws its shadow: its outline, softer the further it stands */
var V_FORMA = CAB + 'layout(location=0) in vec2 a;uniform vec2 uTam,uSol;uniform vec4 uR;uniform float uZ,uMas;out vec2 vT;void main(){vec2 q=uR.zw+2.*uMas,l=a*q-uMas;vT=l/uR.zw;vec2 n=(uR.xy+l+uSol*uZ)/uTam*2.-1.;gl_Position=vec4(n.x,-n.y,0,1);}';
var F_FORMA = CAB + 'in vec2 vT;out vec4 o;uniform sampler2D uF;uniform float uPen,uFuerza;uniform vec4 uR;' +
'float m(vec2 t,float l){return t.x<0.||t.y<0.||t.x>1.||t.y>1.?0.:textureLod(uF,t,l).a;}' +
'void main(){vec2 px=vec2(uPen)/uR.zw;float l=max(0.,log2(max(1.,uPen*float(textureSize(uF,0).x)/uR.z*.55)));float a=0.;for(int i=0;i<18;i++){float t=float(i)*2.39996;a+=m(vT+vec2(cos(t),sin(t))*sqrt((float(i)+.5)/18.)*px,l);}o=vec4(1,1.-a/18.*uFuerza,1,1);}';
/* the light itself: a white wall = the shade + the sun ; the sun can be stopped by a leaf, by wood, by glass */
var V_TODO = CAB + 'layout(location=0) in vec2 a;out vec2 vT;void main(){vT=a;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0,1);}';
var F_LUZ = CAB + 'in vec2 vT;out vec4 o;uniform sampler2D uS,uF0,uF1,uF2,uC,uPt;uniform vec2 uTam,uSol,uEs;uniform vec3 uA,uAp,uW,uRe;uniform vec4 uMa;uniform float uPr;uniform int uNB,uNC;uniform vec4 uBot[3],uBz[3],uCl[4];uniform vec4 uP,uQ;uniform vec2 uTr;uniform float uSem;' +
'float az(vec2 p){p=fract(p*vec2(123.34,456.21)+uSem);p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
'vec4 S(vec2 p){vec2 t=p/uTam;return texture(uS,clamp(vec2(t.x,1.-t.y),.002,.998)*uEs);}' +
'vec4 fo(int i,vec2 t,float l){if(t.x<0.||t.y<0.||t.x>1.||t.y>1.)return vec4(0);return i==0?textureLod(uF0,t,l):i==1?textureLod(uF1,t,l):textureLod(uF2,t,l);}' +
'void main(){vec2 p=vT*uTam,q=p;vec3 A=uA;float cara=0.,z=0.;' +
'if(p.x>uP.x&&p.x<uP.y&&p.y>uP.z&&p.y<uQ.x&&textureLod(uPt,vec2(mix(uTr.x,uTr.y,(p.x-uP.x)/(uP.y-uP.x)),(p.y-uP.z)/(uQ.x-uP.z)),0.).a>.5){A=uAp;if(p.y<uP.w){cara=1.;z=uQ.y*(p.y-uP.z)/(uP.w-uP.z);q=vec2(p.x,uP.z)+uSol*z;}else{cara=2.;z=uQ.y;q=p+uSol*z;}}' +
'vec4 s=S(q);float sol=s.r,cal=0.;if(cara<.5){sol=mix(sol,1.,.20*smoothstep(.80,.0,p.y/uTam.y));if(uP.y>uP.x&&p.y<uP.z)A+=uRe*exp((p.y-uP.z)/(uQ.y*.55))*smoothstep(uP.x-30.,uP.x+30.,p.x+(uP.x<1.?60.:0.))*smoothstep(uP.y+30.,uP.y-30.,p.x);}for(int i=0;i<4;i++){if(i>=uNC)break;vec4 c=uCl[i];vec2 e=abs(p-c.xy)-c.zw;cal=max(cal,1.-smoothstep(0.,210.,length(max(e,0.))));}sol=mix(sol,1.,.80*cal);if(uPr>0.){float h=max(uPr-z,0.),pe=2.+h*.055;vec2 g=p-uSol*h;sol*=smoothstep(-pe,pe,g.x-uMa.x)*smoothstep(-pe,pe,g.y-uMa.y)*smoothstep(-pe,pe,uMa.z-g.x);}' +
'vec3 B=vec3(1);float roce=1.;' +
'for(int i=0;i<3;i++){if(i>=uNB)break;vec4 b=uBot[i],k=uBz[i];if(k.y<.004)continue;' +
' if(cara<.5){vec2 t=(p-uSol*k.x-b.xy)/b.zw;vec4 f=fo(i,t,3.1);float so=clamp(f.r/max(f.a,.04),0.,1.);float dentro=clamp(1.-s.g,0.,1.);vec3 vid=k.z>.5?vec3(.15,.37,.09):vec3(.62,.60,.56);' +
'  vec2 t2=(t*vec2(616.,1348.)+160.)/vec2(936.,1668.);if(k.z>.5&&t2.x>0.&&t2.x<1.&&t2.y>0.&&t2.y<1.){vec3 l=texture(uC,t2).rgb;l=l*l*3.4;float m=clamp(length(uSol)*1.25-.55,0.,2.);float v=m<1.?mix(l.r,l.g,m):mix(l.g,l.b,m-1.);vid+=mix(vec3(.30,.62,.10),vec3(1.25,1.2,.62),clamp(v*.5,0.,1.))*v*1.05;}' +
'  vec3 bb=mix(vid,vec3(0),so);B*=mix(vec3(1),bb,dentro*k.y);}' +
' else if(cara<1.5){float dz=k.x-z;float cx=b.x+b.z*.51;if(dz>0.){vec2 t=vec2((p.x-uSol.x*dz-b.x)/b.z,.955-uSol.y*dz/b.w);vec4 f=fo(i,t,2.6+dz*.012);float so=clamp(f.r/max(f.a,.04),0.,1.);B*=mix(vec3(1),mix(k.z>.5?vec3(.12,.27,.06):vec3(.58,.56,.52),vec3(0),so),f.a*k.y*(1.-smoothstep(0.,1.,dz/k.x)*.25));}' +
'  float yb=k.w;float el=length(vec2((p.x-cx-uSol.x*3.)/(b.z*.2865),(p.y-yb-1.)/(b.z*.112)));if(k.z>.5)roce*=mix(1.,mix(.40,1.,smoothstep(.90,1.34,el)),k.y);}' +
' else{}}' +
/* the stone throws its own shadow on the wall below, and it sits against it */
'if(cara<.5&&uP.y>uP.x){float a=0.;vec2 d=uSol;float lo=0.,hi=uQ.y;vec2 x=vec2(p.x-uP.y,p.x-uP.x)/(abs(d.x)<1e-3?1e-3:d.x);if(x.x>x.y)x=x.yx;vec2 y=vec2(p.y-uQ.x,p.y-uP.z)/(abs(d.y)<1e-3?1e-3:d.y);if(y.x>y.y)y=y.yx;lo=max(lo,max(x.x,y.x));hi=min(hi,min(x.y,y.y));float pe=2.+max(lo,0.)*.10;a=smoothstep(-pe*.6,pe,(hi-lo)*length(d))*(1.-.42*smoothstep(0.,1.,lo/uQ.y));B*=1.-a*(1.-.80*cal);' +
' float fx=smoothstep(uP.y+12.,uP.y-10.,p.x)*smoothstep(uP.x-12.,uP.x+2.,p.x+(uP.x<1.?20.:0.));roce*=1.-fx*(.12*exp(-max(uP.z-p.y,0.)/13.)*step(p.y,uP.z+1.)+.15*exp(-max(p.y-uQ.x+4.,0.)/11.)*step(uQ.x-22.,p.y));}' +
'vec3 w=cara>.5?vec3(1):uW,c=(A+(1.-A)*sol*B)*roce;c=pow(clamp(c,0.,3.),vec3(1./2.2));c=min(max(c+(az(gl_FragCoord.xy)-.5)/200.,0.),1./w);float mn=min(1.,min(c.r,min(c.g,c.b)));o=vec4(w*(c-mn),1.-mn);}';

var img = {}; function imagen(u) { return img[u] || (img[u] = new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = no; i.src = u; })); }

/* the edges of the leaves: teeth as on the plants, never two alike. espadin many and small, tobala few on a wavy edge, coyote hooked */
function bordes(tipo, semilla) {
  var N = 1024, F = 16, d = new Uint8Array(N * F), s = semilla * 7.7 + tipo * 31 + 1, r = function () { s = Math.sin(s * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  for (var f = 0; f < F; f++) {
    var v = new Float32Array(N), t = .05 + r() * .03, paso = [.021, .058, .036][tipo], alto = [.24, .46, .34][tipo], ba = [.0022, .0065, .0034][tipo];
    while (t < .955) { var h = alto * (.55 + r() * .6) * suave(1, .80, t) * suave(0, .14, t), a = ba * (.8 + r() * .5), b = a * (tipo === 1 ? 1.6 : 2.1), on = tipo === 1 ? paso * .50 : 0;
      for (var i = Math.max(0, Math.floor((t - .06) * N)); i < Math.min(N, (t + .07) * N); i++) { var x = i / N - t, y = x < 0 ? 1 + x / a : 1 - x / b; if (y > 0) v[i] = Math.max(v[i], h * Math.pow(y, 1.7)); if (on && Math.abs(x) < on) v[i] = Math.max(v[i], .20 * Math.cos(x / on * Math.PI / 2) * suave(.97, .8, t)); }
      t += paso * (.68 + r() * .64); }
    var o1 = r() * 6; for (var k = 0; k < N; k++) d[f * N + k] = lim((v[k] + .10 + .03 * Math.sin(k / N * 7 + o1)) * 255, 0, 255);
  } return { N: N, F: F, d: d };
}

/* ------------------------------------------------------------------------------------------------ the workshop: one engine for all the scenes of a page */
var TL = null;
function taller() {
  if (TL) return TL; var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return TL = { muerto: true };
  var t = TL = { cv: cv, gl: gl, T: {}, w: 0, h: 0 };
  function prog(v, f) { var p = gl.createProgram(), h = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('LUZ', gl.getProgramInfoLog(p), h.map(function (s) { return gl.getShaderInfoLog(s); }).join(' ')); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), m = a.name.replace(/\[0\]$/, ''); u[m] = gl.getUniformLocation(p, a.name); } return { p: p, u: u }; }
  t.P = { hoja: prog(V_HOJA, F_HOJA), forma: prog(V_FORMA, F_FORMA), luz: prog(V_TODO, F_LUZ) };
  t.vQ = gl.createVertexArray(); gl.bindVertexArray(t.vQ); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var N = 44, v = []; for (var i = 0; i <= N; i++) v.push(-1, i / N, 1, i / N); t.nT = v.length / 2; t.bT = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t.bT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindVertexArray(null); t.fb = gl.createFramebuffer(); t.tS = gl.createTexture();
  t.tex = function (src) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, src ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return x; };
  t.nada = t.tex(null); t.pide = function (n, u) { return imagen(AQUI + u).then(function (i) { if (!t.T[n]) t.T[n] = t.tex(i); }); };
  /* large enough for the scene of the moment ; alone on a page, exactly its size */
  t.cabe = function (w, h, solo) { var W = solo ? w : Math.max(t.w, w), H = solo ? h : Math.max(t.h, h); if (W === t.w && H === t.h) return; t.w = W; t.h = H; cv.width = W; cv.height = H; t.sW = Math.max(2, Math.round(W * .75)); t.sH = Math.max(2, Math.round(H * .75)); gl.bindTexture(gl.TEXTURE_2D, t.tS); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, t.sW, t.sH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, gl[p], gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tS, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); t.muerto = true; escenas.forEach(function (s) { s.muerto = true; s.cv.style.display = 'none'; s.el.classList.remove('con-luz'); }); });
  return t;
}

/* ------------------------------------------------------------------------------------------------ one scene */
function Luz(el, c, solo) {
  var y = this, t = this.tl = taller(); this.el = el; this.c = c; if (t.muerto) { this.muerto = true; return; } this.solo = solo;
  this.cv = solo ? t.cv : document.createElement('canvas'); this.cv.className = 'luz-hoja'; this.cv.setAttribute('aria-hidden', 'true'); if (!solo) this.x2 = this.cv.getContext('2d');
  var sitio = el.querySelector(':scope > [data-hoja]'); sitio ? sitio.replaceWith(this.cv) : el.insertBefore(this.cv, el.firstChild);
  this.sol = (c.sol || [.9, .42]).slice(); this.meta = this.sol.slice(); this.dpr = Math.min(devicePixelRatio || 1, 2); this.viento = 0; this.t = Math.random() * 20; this.p = 0; this.visto = false; this.lento = 0; this.tocado = performance.now(); this.pinta(c.tinta || '#D8D3C4', c.muro);
  this.plantas = (c.plantas || []).map(function (q) { return y.planta(q); });
  this.cosas = [].map.call(el.querySelectorAll('[data-sombra]'), function (e) { return { el: e, z: +e.dataset.sombra || 90, k: 1, f: e.dataset.forma || 'botella' }; });
  this.st = el.querySelector('[data-piedra]'); this.tramo = (this.st && this.st.dataset.tramo || '0,1').split(',').map(Number); this.calma = [].slice.call(el.querySelectorAll('[data-calma]')).concat(c.calma ? [].slice.call((el.closest('section') || document).querySelectorAll(c.calma)) : []);
  var esp = this.cosas.map(function (q) { return t.pide(q.f, 'forma_' + q.f + '.webp'); }); if (this.cosas.length) esp.push(t.pide('c', 'caustica.webp')); if (this.st) esp.push(t.pide('pi', 'piedra_1100.webp'));
  Promise.all(esp).catch(function () {}).then(function () { y.listo = true; y.mide(); y.cv.classList.add('luz-hoja--ya'); el.classList.add('con-luz'); y.pide(); });
  this.io = new IntersectionObserver(function (l) { y.visto = l[l.length - 1].isIntersecting; if (y.visto) { y.tocado = performance.now(); y.mide(); y.pide(); } }, { rootMargin: '10% 0px' }); this.io.observe(el);
  this.ro = new ResizeObserver(function () { y.mide(); y.pide(); }); this.ro.observe(el);
}
Luz.prototype = {
  /* a white wall: only its colour in the shade ; a painted one: its colour, and the same in the shade */
  pinta: function (som, muro) { var s = lin(som), m = muro ? lin(muro) : [1, 1, 1]; this.tinta = s.map(function (v, i) { return v / m[i]; }); this.W3 = muro ? [1, 3, 5].map(function (i) { return parseInt(muro.substr(i, 2), 16) / 255; }) : [1, 1, 1]; this.muro = !!muro; },
  planta: function (q) {
    var gl = this.tl.gl, tipo = { espadin: 0, tobala: 1, coyote: 2 }[q.t] || 0, s = (q.s || 1) * 9.13 + 1, r = function () { s = Math.sin(s * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, n = q.n || [34, 24, 20][tipo], d = [];
    /* seen from the front, an agave opens like a fan: the leaves are drawn towards the plane of the wall, so that each one shows its own outline */
    for (var k = 0; k < n; k++) {
      var f = k / (n - 1), a = k * 2.39996 + r() * .5, u = r(), arco = false; a -= (tipo === 1 ? .46 : .36) * Math.sin(2 * a); var e, L, w, cu = 0;
      if (tipo === 1) { e = mez(.06, 1.34, Math.pow(f, .80)); L = mez(305, 236, f); w = mez(29, 21, f); cu = .22 * (1 - f); }
      else if (tipo === 2) { e = mez(.12, 1.44, Math.pow(f, .85)); L = mez(500, 440, f); w = mez(27, 17, f); arco = f < .86 && k % 5 < 2; if (arco) { e = .80 + u * .42; cu = -(e + .10 + u * .22); L *= .86; } else cu = .16 * (1 - f * .7); }
      else { e = mez(-.06, 1.46, Math.pow(f, .80)); L = mez(415, 395, f); w = mez(13.4, 8.8, f); cu = .05 - u * .12; }
      L *= .84 + r() * .30; w *= .9 + r() * .2; d.push(a, e, L, w, cu, r(), f * .8 + r() * .2, Math.floor(r() * 8));
    }
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.tl.bT); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1); var em = new Float32Array(n * 2), be = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, be); gl.bufferData(gl.ARRAY_BUFFER, em, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1); gl.bindVertexArray(null);
    var B = bordes(tipo, q.s || 1), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, B.N, 1, B.F, 0, gl.RED, gl.UNSIGNED_BYTE, B.d); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    return { q: q, tipo: tipo, n: n, d: d, em: em, ve: new Float32Array(n * 2), be: be, vao: vao, b: t, crece: q.crece == null ? 1 : q.crece, fuerza: q.fuerza == null ? 1 : q.fuerza, pen: q.pen || PEN };
  },
  /* where everything stands, in the sheet of the scene (the sheet may be larger than the scene, so that no shadow is ever cut) */
  mide: function () {
    if (this.muerto) return; var b = this.cv.getBoundingClientRect(), W = this.cv.offsetWidth, A = this.cv.offsetHeight; if (!W || !A) return; var d = this.dpr, y = this; if (W * A * d * d > 3.4e6) d = Math.max(1, Math.sqrt(3.4e6 / (W * A))); this.W = W; this.A = A; this.angosto = matchMedia(this.el.matches('.tres__fijo,.nueve') ? '(max-width:860px) and (orientation:portrait),(max-width:559px)' : '(max-width:860px)').matches; this.cw = Math.round(W * d); this.ch = Math.round(A * d);
    if (this.x2 && (this.cv.width !== this.cw || this.cv.height !== this.ch)) { this.cv.width = this.cw; this.cv.height = this.ch; } var bx = b.left, by = b.top;
    var caja = function (e) { var q = e.getBoundingClientRect(); return [q.left - bx, q.top - by, q.width, q.height]; };
    this.cosas.forEach(function (q) { q.r = caja(q.el); }); this.pi = null; if (this.st) { var s = caja(this.st), tapa = parseFloat(getComputedStyle(this.st).getPropertyValue('--tapa')) || .42; if (s[2]) this.pi = [s[0], s[0] + s[2], s[1], s[1] + s[3] * tapa, s[1] + s[3], +this.st.dataset.piedra || 120]; }
    var T0 = this.pi ? this.pi[2] : null; this.cosas.forEach(function (q) { var pie = q.f === 'copita' ? .90 : .92, sube = T0 != null ? Math.max(0, q.r[1] + q.r[3] * pie - T0) : 0; q.sr = [q.r[0], q.r[1] - sube, q.r[2], q.r[3]]; q.yc = q.r[1] + q.r[3] * pie; });
    /* everything is in the measure of the bottle: a small scene is the large one seen from further away */
    var g = this.cosas.filter(function (q) { return q.r[3] > 2 && q.f !== 'copita'; })[0]; this.esc = this.c.z || (g ? lim(g.r[3] / 533, .34, 1.4) : this.W < 700 ? .66 : 1);
    this.plantas.forEach(function (h) { var q = h.q, c = y.angosto && q.tel ? Object.assign({}, q, q.tel) : q, o = c.b != null ? y.cosas[c.b] : null; h.sin = c.b != null && !(o && o.r[3] > 2);      /* its bottle is not there: neither is the plant */
      if (o && o.r[3] > 2) { var B = o.r[3]; h.x = o.r[0] + o.r[2] / 2 + c.dx * B; h.y = o.r[1] + o.r[3] * .97 + c.dy * B; h.e = c.e * B / 560; } else { h.x = (c.x || 0) * y.W; h.y = (c.y || 0) * y.A; h.e = c.e * (y.c.base ? y.c.base === 'w' ? y.W / 1440 : 1 : y.A / 860); } h.z = c.z * y.esc; });
    this.cl = this.calma.filter(function (e) { return e.offsetWidth; }).slice(0, 4).map(function (e) { var k = caja(e); return [k[0] + k[2] / 2, k[1] + k[3] / 2, k[2] / 2, k[3] / 2]; });
  },
  /* the hand among the leaves: each one is a spring held at its foot. It leans away from the hand, follows its stroke, and comes back swinging ; a scroll moves them all like a breath */
  roza: function (dt) {
    var y = this, P = null, r, m = this.mano; if (m) { r = this.cv.getBoundingClientRect(); P = [m[0] - r.left, m[1] - r.top]; if (!this.manoA || P[0] < -160 || P[1] < -160 || P[0] > this.W + 160 || P[1] > this.A + 160) { this.manoA = P; } var vx = lim((P[0] - this.manoA[0]) / dt, -2200, 2200), vy = lim((P[1] - this.manoA[1]) / dt, -2200, 2200); this.manoA = P; } else this.manoA = null;
    var sY = scrollY, vs = lim((sY - (this.sYa == null ? sY : this.sYa)) / dt, -3000, 3000); this.sYa = sY; this.soplo = (this.soplo || 0) + (vs - (this.soplo || 0)) * (1 - Math.exp(-dt * 7)); var vive = false, sol = this.sol, R = 96 * this.esc + 16, max = 62 * this.esc;
    this.plantas.forEach(function (h) {
      if (h.sin || h.fuerza < .03 || h.crece < .05) return; var n = h.n, d = h.d, E = h.em, V = h.ve, e = h.e * (h.escala || 1), algo = false;
      for (var i = 0; i < n; i++) {
        var k = i * 8, fx = 0, fy = -y.soplo * .16 * (.6 + .8 * d[k + 5]), fase = d[k + 5];
        if (P) {
          var g = lim(h.crece * 1.5 - d[k + 6] * .5, 0, 1); g = 1 - Math.pow(1 - g, 3); var az = d[k], el0 = mez(1.52, d[k + 1], g), L = d[k + 2] * e * (.25 + .75 * g), cu = d[k + 4] * g, ax = h.x + sol[0] * h.z, ay = h.y + sol[1] * h.z, mej = 1e9, mt = 0, qx = 0, qy = 0;
          for (var j = 1; j <= 3; j++) { var t = j / 3, el = el0 + cu * t * t, ce = Math.cos(el) * .7, dx = (Math.cos(d[k + 1]) * .3 + ce) * Math.cos(az), dy = -Math.sin(el0) * .3 - Math.sin(el) * .7, dz = (Math.cos(d[k + 1]) * .3 + ce) * Math.sin(az), z = h.z + dz * L * t, mm = 4 + 10 * t, uu = (z - mm) / 46; z = mm + 46 * (uu > 9 ? uu : Math.log(1 + Math.exp(uu))); var X = h.x + dx * L * t + sol[0] * z + E[i * 2] * Math.pow(t, 1.8), Y = h.y + dy * L * t + sol[1] * z + E[i * 2 + 1] * Math.pow(t, 1.8), ux = X - ax, uy = Y - ay, w = lim(((P[0] - ax) * ux + (P[1] - ay) * uy) / (ux * ux + uy * uy + 1e-3), 0, 1), cx = ax + ux * w - P[0], cy = ay + uy * w - P[1], q = cx * cx + cy * cy; if (q < mej) { mej = q; mt = (j - 1 + w) / 3; qx = cx; qy = cy; } ax = X; ay = Y; }
          var f = Math.exp(-mej / (R * R)) * (.18 + .82 * mt), di = Math.sqrt(mej) + 14; if (f > .01) { fx += f * (vx * 3.1 + qx / di * 1500 * y.esc); fy += f * (vy * 3.1 + qy / di * 1500 * y.esc); algo = true; }
        }
        var K = 74 + 46 * fase, a = i * 2; V[a] += (fx - K * E[a] - 3.1 * V[a]) * dt; V[a + 1] += (fy - K * E[a + 1] - 3.1 * V[a + 1]) * dt; E[a] += V[a] * dt; E[a + 1] += V[a + 1] * dt; var lar = Math.hypot(E[a], E[a + 1]); if (lar > max) { E[a] *= max / lar; E[a + 1] *= max / lar; V[a] *= .5; V[a + 1] *= .5; } if (lar > .35 || Math.abs(V[a]) + Math.abs(V[a + 1]) > 4) algo = true;
      }
      if (algo || h.movia) { var gl = y.tl.gl; gl.bindBuffer(gl.ARRAY_BUFFER, h.be); gl.bufferSubData(gl.ARRAY_BUFFER, 0, E); } h.movia = algo; vive = vive || algo;
    }); return vive;
  },
  pide: function () { if (this.raf || this.muerto || !this.listo || !this.visto || document.hidden) return; var y = this; this.raf = requestAnimationFrame(function (t) { y.raf = 0; y.cuadro(t); }); },
  cuadro: function (ahora) {
    if (!this.W || !this.visto || this.muerto) return; var t = this.tl, gl = t.gl, dt = lim((ahora - (this.ta || ahora)) / 1000, 0, .05) || .016; this.ta = ahora; var calla = quieto.matches, y = this;
    this.lento = dt > .030 ? this.lento + 1 : Math.max(0, this.lento - 1); if (this.lento > 40 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr * .75); this.lento = 0; this.mide(); }
    if (this.antes) this.antes(this, dt, ahora);
    var k = 1 - Math.exp(-dt * 5.2); this.sol[0] += (this.meta[0] - this.sol[0]) * k; this.sol[1] += (this.meta[1] - this.sol[1]) * k;
    var quietud = ahora - this.tocado, aire = calla ? 0 : quietud < 26000 ? 1 : Math.max(0, 1 - (quietud - 26000) / 4000); this.viento += (aire - this.viento) * (1 - Math.exp(-dt * 1.4)); if (!calla) this.t += dt;
    var sol = this.sol, tel = this.esc, agita = calla ? false : this.roza(dt); t.cabe(this.cw, this.ch, this.solo); var sw = Math.min(t.sW, Math.round(this.cw * .75)), sh = Math.min(t.sH, Math.round(this.ch * .75));
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, sw, sh); gl.scissor(0, 0, sw, sh); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    var h = t.P.hoja; gl.useProgram(h.p); gl.uniform2f(h.u.uTam, this.W, this.A); gl.uniform2fv(h.u.uSol, sol); gl.uniform1f(h.u.uT, this.t); gl.uniform1f(h.u.uViento, this.viento); gl.uniform1i(h.u.uBorde, 0); gl.activeTexture(gl.TEXTURE0);
    this.plantas.forEach(function (q) { if (q.sin || q.fuerza < .004 || q.crece < .004) return; var e = q.e * (q.escala || 1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, q.b); gl.uniform3f(h.u.uPie, q.x, q.y, q.z); gl.uniform1f(h.u.uEsc, e); gl.uniform1f(h.u.uCrece, q.crece); gl.uniform1f(h.u.uPen, q.pen); gl.uniform1f(h.u.uTipo, q.tipo); gl.uniform1f(h.u.uFuerza, q.fuerza); gl.bindVertexArray(q.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, t.nT, q.n); });
    gl.bindVertexArray(t.vQ); var f = t.P.forma; gl.useProgram(f.p); gl.uniform2f(f.u.uTam, this.W, this.A); gl.uniform2fv(f.u.uSol, sol); gl.uniform1i(f.u.uF, 0);
    this.cosas.forEach(function (q) { if (!q.r || !q.r[2] || !t.T[q.f] || q.k < .004) return; var pe = 1.5 + q.z * .024; gl.bindTexture(gl.TEXTURE_2D, t.T[q.f]); gl.uniform4fv(f.u.uR, q.sr); gl.uniform1f(f.u.uZ, q.z * tel); gl.uniform1f(f.u.uMas, pe + 4); gl.uniform1f(f.u.uPen, pe * tel); gl.uniform1f(f.u.uFuerza, q.k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cw, this.ch); gl.scissor(0, 0, this.cw, this.ch); gl.disable(gl.BLEND); var u = t.P.luz.u; gl.useProgram(t.P.luz.p); gl.uniform2f(u.uTam, this.W, this.A); gl.uniform2f(u.uEs, sw / t.sW, sh / t.sH); gl.uniform2fv(u.uSol, sol); gl.uniform3fv(u.uA, this.tinta); gl.uniform3fv(u.uW, this.W3); gl.uniform1f(u.uSem, calla ? .5 : (this.t * 7.13) % 1);
    var pc = this.muro ? [.40, .34, .29] : [this.tinta[0] * .90, this.tinta[1] * .875, this.tinta[2] * .85]; gl.uniform3fv(u.uAp, pc); gl.uniform3fv(u.uRe, this.muro ? [.03, .02, .005] : [.050, .036, .010]); gl.uniform4f(u.uMa, 0, 0, this.W, this.A); gl.uniform1f(u.uPr, (this.c.hondo || 0) * tel);
    var L = this.cosas.filter(function (q) { return q.r && q.r[2] && t.T[q.f]; }).slice(0, 3), bo = new Float32Array(12), bz = new Float32Array(12); L.forEach(function (q, i) { bo.set(q.sr, i * 4); bz.set([q.z * tel, q.k, q.f === 'copita' ? 0 : 1, q.yc], i * 4); }); gl.uniform1i(u.uNB, L.length); gl.uniform4fv(u.uBot, bo); gl.uniform4fv(u.uBz, bz);
    var cl = new Float32Array(16); (this.cl || []).forEach(function (q, i) { cl.set(q, i * 4); }); gl.uniform1i(u.uNC, (this.cl || []).length); gl.uniform4fv(u.uCl, cl); var pi = this.pi || [0, 0, 0, 0, 0, 1]; gl.uniform4f(u.uP, pi[0], pi[1], pi[2], pi[3]); gl.uniform4f(u.uQ, pi[4], pi[5] * tel, 0, 0); gl.uniform2f(u.uTr, this.tramo[0], this.tramo[1]);
    [[t.tS, 'uS'], [L[0] ? t.T[L[0].f] : t.nada, 'uF0'], [L[1] ? t.T[L[1].f] : t.nada, 'uF1'], [L[2] ? t.T[L[2].f] : t.nada, 'uF2'], [t.T.c || t.nada, 'uC'], [t.T.pi || t.nada, 'uPt']].forEach(function (q, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q[0]); if (u[q[1]]) gl.uniform1i(u[q[1]], i); }); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (this.x2) { this.x2.clearRect(0, 0, this.cw, this.ch); this.x2.drawImage(t.cv, 0, t.h - this.ch, this.cw, this.ch, 0, 0, this.cw, this.ch); }
    var mueve = Math.abs(this.meta[0] - sol[0]) + Math.abs(this.meta[1] - sol[1]) > .0015 || this.viento > .01 || agita; if (mueve && !calla || this.sigue) this.pide();
  }
};

/* ------------------------------------------------------------------------------------------------ the page */
var escenas = [];
/* the hand holds the light: heavy, slow to start, never a jump. Without a hand the sun drifts by itself, just enough to feel the hour */
function conMano(y, b, f) { var u = y.pt || [.5, .5], k = f == null ? 1 : f, d = y.viento; return [lim(b[0] + (.5 - u[0]) * 1.15 * k + Math.sin(y.t * .43) * .05 * d, -1.4, 1.4), lim(b[1] + (.5 - u[1]) * .50 * k + Math.sin(y.t * .31 + 1.3) * .025 * d, .12, .95)]; }
var vuelve = 0;
function toca(e) { var p = e && (e.touches ? e.touches[0] : e), x = p && p.clientX != null ? p.clientX : null, z = x == null ? 0 : p.clientY; if (e && e.touches) { clearTimeout(vuelve); vuelve = setTimeout(deja, 1400); } escenas.forEach(function (s) { s.tocado = performance.now(); if (x != null) { s.pt = [x / innerWidth, z / innerHeight]; s.mano = [x, z]; } if (!s.antes) s.meta = conMano(s, s.c.sol || [.9, .42]); s.pide(); }); }
function deja() { escenas.forEach(function (s) { s.mano = null; s.pt = null; if (!s.antes) s.meta = conMano(s, s.c.sol || [.9, .42]); s.pide(); }); }
function abre() {
  var l = [].filter.call(document.querySelectorAll('[data-luz]'), function (el) { return !el.__luz; }), solo = l.length === 1 && !escenas.length;
  l.forEach(function (el) { var c = {}; try { c = JSON.parse(el.dataset.luz || '{}'); } catch (e) { console.error('LUZ', e.message); } var s = new Luz(el, c, solo); el.__luz = s; if (s.muerto) return; escenas.push(s); var g = Luz.guion[el.dataset.guion]; if (g) g(s, el); });
}
Luz.guion = {}; Luz.escenas = escenas; Luz.abre = abre; Luz.util = { conMano: conMano, PEN: PEN, lim: lim, mez: mez, suave: suave, lin: lin, quieto: quieto }; window.Luz = Luz;
addEventListener('scroll', function () { toca(); }, { passive: true }); if (raton.matches) { addEventListener('pointermove', toca, { passive: true }); document.documentElement.addEventListener('pointerleave', deja); } ['touchstart', 'touchmove'].forEach(function (n) { addEventListener(n, toca, { passive: true }); }); document.addEventListener('visibilitychange', function () { toca(); });
})();
