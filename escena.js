// Escena: dibuja las bolsas recortadas (fotos reales) con WebGL.
// Una sola pasada resuelve el volumen al inclinarla, el cambio de color puntada por
// puntada, el tejido por hileras y la luz de luna.
//
// Cada vista usa dos imágenes cuadradas del mismo encuadre:
//   img/<vista>-corte.webp  la foto sin fondo
//   img/<vista>-mapa.jpg    rojo = brillo del tejido, verde = qué parte es hilo, azul = volumen

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = .8;   // altura del recorte donde la bolsa toca el piso

// Resorte: lleva un valor a su meta con rebote. zeta < 1 rebota, 1 llega sin pasarse.
class Resorte {
  constructor(x = 0, fuerza = 170, zeta = 1) { this.x = this.meta = x; this.v = 0; this.k = fuerza; this.c = 2 * Math.sqrt(fuerza) * zeta; }
  a(meta) { this.meta = meta; if (quieto) this.fijar(meta); return this; }
  fijar(x) { this.x = this.meta = x; this.v = 0; return this; }
  paso(dt) {
    for (let r = dt; r > 0; r -= .008) {
      const h = Math.min(r, .008);
      this.v += (this.k * (this.meta - this.x) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    if (Math.abs(this.v) < 1e-3 && Math.abs(this.meta - this.x) < 1e-4) this.fijar(this.meta);
    return this.v !== 0 || this.x !== this.meta;
  }
}

const VERT = `#version 300 es
in vec2 p; out vec2 uv;
uniform vec2 res; uniform vec3 caja; uniform float giro, aplasta;
void main() {
  uv = p;
  vec2 e = vec2(.5 + (p.x - .5) * (1. + aplasta * .6), ${BASE} + (p.y - ${BASE}) * (1. - aplasta));   // se achata contra el piso
  vec2 q = (e - vec2(.5, .15)) * caja.z;
  float s = sin(giro), c = cos(giro);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + caja.xy + vec2(.5, .15) * caja.z;
  gl_Position = vec4(q.x / res.x * 2. - 1., 1. - q.y / res.y * 2., 0., 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D tA, tB;
uniform vec2 incl, luz, ys;        // inclinación, luz (en coordenadas de la bolsa), alto del tejido
uniform vec3 ca, cb;               // color anterior y nuevo (lineal)
uniform float ua, ub, onda;        // 0 = original, 1 = teñida; avance del cambio
uniform float ref, noche, teje, alfa;
uniform int modo;                  // 0 completa, 1 tejiéndose (con una vista sin herraje), 2 solo herraje, 3 sombra
const float N = 20.;

vec3 aLin(vec3 v) { return mix(v / 12.92, pow((v + .055) / 1.055, vec3(2.4)), step(.04045, v)); }
vec3 aSrgb(vec3 v) { v = clamp(v, 0., 1.); return mix(v * 12.92, 1.055 * pow(v, vec3(1. / 2.4)) - .055, step(.0031308, v)); }
float azar(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }

// Más claro que el promedio: se acerca al blanco (brillo). Más oscuro: hueco entre puntadas.
vec3 tinta(vec3 c, float l) {
  float k = aLin(vec3(l)).r / ref;
  return aSrgb(k <= 1. ? c * k : c + (1. - c) * min(1., (k - 1.) * .27));
}

void main() {
  if (modo == 3) {
    vec2 d = (uv - vec2(.5 - (luz.x - .5) * .1, ${BASE} - .004)) / vec2(.47, .045);
    float s = exp(-dot(d, d) * 2.2) * smoothstep(.5, .36, abs(uv.x - .5));
    o = vec4(0., .03, .1, 1.) * s * alfa * mix(.5, .75, noche);
    return;
  }
  vec2 t = uv;
  float z = texture(tB, t).b;
  t = uv - incl * (z - .3) * .05;
  z = texture(tB, t).b;
  t = uv - incl * (z - .3) * .05;

  vec4 c = texture(tA, t);
  vec3 m = texture(tB, t).rgb;
  if (c.a < .004) { o = vec4(0.); return; }
  vec3 base = c.rgb / c.a;
  float hilo = smoothstep(.25, .75, m.g);

  // Puntadas: hileras de abajo hacia arriba, con el borde siguiendo el relieve de la foto.
  float f = (ys.y - t.y) / (ys.y - ys.x) * N + (m.r - .5) * .9;
  float r = floor(f);
  float par = mod(r, 2.);
  float cx = t.x * 21. + par * .5 + (m.r - .5) * .7;
  float az = azar(vec2(floor(cx), r));
  vec2 dc = vec2(fract(cx), fract(f)) - .5;           // cada puntada crece desde su centro
  float w = clamp(f / N, 0., 1.) * .7 + az * .13 + dot(dc, dc) * .16;
  float k = smoothstep(w, w + .07, onda);
  float chispa = 4. * k * (1. - k);

  vec3 a = mix(base, tinta(ca, m.r), ua), b = mix(base, tinta(cb, m.r), ub);
  vec3 col = mix(base, mix(a, b, k), hilo);

  // Relieve: el brillo de cada puntada a dos escalas, más el volumen de la bolsa.
  vec2 e1 = vec2(.0026, 0.), e2 = vec2(.001, 0.), e3 = vec2(.02, 0.);
  #define L(q) texture(tB, q).r
  #define Z(q) texture(tB, q).b
  float hx = (L(t + e1) - L(t - e1)) * .7 + (L(t + e2) - L(t - e2)) * .5;
  float hy = (L(t + e1.yx) - L(t - e1.yx)) * .7 + (L(t + e2.yx) - L(t - e2.yx)) * .5;
  vec2 gz = vec2(Z(t + e3) - Z(t - e3), Z(t + e3.yx) - Z(t - e3.yx));
  vec3 n = normalize(vec3(-hx * 3.4 - gz.x * 2.6, -hy * 3.4 - gz.y * 2.6, 1.));
  vec2 d = luz - uv;
  vec3 dir = normalize(vec3(d, .5));
  float cae = exp(-dot(d, d) * .9);
  float dif = max(dot(n, dir), 0.);
  float esp = pow(max(dot(n, normalize(dir + vec3(0., 0., 1.))), 0.), 34.) * cae;
  vec3 luna = vec3(.96, .98, 1.);
  vec3 brillo = mix(vec3(1.), min(col * 1.9, 1.), .6);      // el metal refleja su propio color
  vec3 dia = col * (.86 + .24 * dif) + esp * .14 * brillo;
  vec3 nocturna = col * (vec3(.3, .33, .41) + 1.35 * dif * cae * luna) + esp * .42 * brillo;
  col = mix(dia, nocturna, noche) + chispa * hilo * .16;

  float vis = 1.;
  if (modo == 1) {
    float h = clamp(r, 0., N - 1.);                    // las orillas van con la primera y la última hilera
    float lado = mod(h, 2.) < 1. ? t.x : 1. - t.x;
    float orden = (h + lado) / N;
    float ya = 1. - smoothstep(teje - .004, teje + .004, orden);
    float frente = ya * smoothstep(teje - .035, teje, orden) * step(.001, teje) * step(teje, .999);
    col = mix(vec3(.55, .68, .84) * (.5 + m.r), col + frente * .3, ya);
    vis = mix(.16, 1., ya);
  }
  if (modo == 2) vis = 1. - hilo;
  float al = c.a * vis * alfa;
  o = vec4(clamp(col, 0., 1.) * al, al);
}`;

const linDe = hex => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
};

const fotos = new Map();
function foto(src) {
  if (!fotos.has(src)) fotos.set(src, new Promise((ok, mal) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => { fotos.delete(src); mal(new Error(src)); };
    im.src = src;
  }));
  return fotos.get(src);
}

class Escena {
  constructor(lienzo, alCuadro) {
    this.lienzo = lienzo;
    this.alCuadro = alCuadro;
    const gl = this.gl = lienzo.getContext('webgl2', { premultipliedAlpha: true, antialias: true });
    if (!gl) { this.falla = true; return; }
    this.texturas = new Map();
    if (!this.preparar()) { this.falla = true; return; }
    // Si el teléfono libera la memoria gráfica, se vuelve a armar todo.
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdida = true; });
    lienzo.addEventListener('webglcontextrestored', () => { this.perdida = false; this.texturas.clear(); this.preparar(); this.alRestaurar?.(); });
    this.visible = false;
    new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; this.pide(); }).observe(lienzo);
    new ResizeObserver(() => { this.medir(); this.pide(); }).observe(lienzo);
    this.medir();
  }

  preparar() {
    const gl = this.gl, prog = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.u = {};
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(prog, i);
      this.u[name] = gl.getUniformLocation(prog, name);
    }
    gl.uniform1i(this.u.tA, 0); gl.uniform1i(this.u.tB, 1);
    return true;
  }

  medir() {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = this.lienzo.clientWidth; this.h = this.lienzo.clientHeight;
    const w = Math.round(this.w * this.dpr), h = Math.round(this.h * this.dpr);
    if (w && h && (this.lienzo.width !== w || this.lienzo.height !== h)) { this.lienzo.width = w; this.lienzo.height = h; }
  }

  async cargar(vista) {
    if (this.texturas.has(vista)) return;
    const ims = await Promise.all([foto(`img/${vista}-corte.webp`), foto(`img/${vista}-mapa.jpg`)]);
    if (this.texturas.has(vista)) return;
    const gl = this.gl;
    this.texturas.set(vista, ims.map((im, i) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }));
    // En memoria solo las últimas vistas usadas (importa en celulares).
    if (this.texturas.size > 5) {
      const [vieja, par] = this.texturas.entries().next().value;
      par.forEach(t => gl.deleteTexture(t));
      this.texturas.delete(vieja);
    }
  }

  limpiar() {
    const gl = this.gl;
    gl.viewport(0, 0, this.lienzo.width, this.lienzo.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(this.u.res, this.w, this.h);
  }

  // b: { vista, x, y, lado } más lo opcional de abajo. Medidas en px de la página.
  dibujar(b) {
    const par = this.texturas.get(b.vista);
    if (!par || this.perdida) return;
    const gl = this.gl, u = this.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, par[0]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, par[1]);
    gl.uniform3f(u.caja, b.x, b.y, b.lado);
    gl.uniform1f(u.giro, b.giro || 0);
    gl.uniform1f(u.aplasta, b.aplasta || 0);
    gl.uniform2fv(u.incl, b.incl || [0, 0]);
    gl.uniform2fv(u.luz, b.luz || [.25, 0]);
    gl.uniform2fv(u.ys, b.ys || [.19, .8]);
    gl.uniform3fv(u.ca, b.de ? linDe(b.de) : [1, 1, 1]);
    gl.uniform3fv(u.cb, b.color ? linDe(b.color) : [1, 1, 1]);
    gl.uniform1f(u.ua, b.de ? 1 : 0);
    gl.uniform1f(u.ub, b.color ? 1 : 0);
    gl.uniform1f(u.onda, b.onda ?? 1.01);
    gl.uniform1f(u.ref, b.ref || .22);
    gl.uniform1f(u.noche, b.noche || 0);
    gl.uniform1f(u.teje, b.teje ?? 1);
    gl.uniform1f(u.alfa, b.alfa ?? 1);
    const pasar = m => { gl.uniform1i(u.modo, m); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (b.sombra !== false && !b.modo) { const g = b.giro || 0; gl.uniform1f(u.giro, 0); pasar(3); gl.uniform1f(u.giro, g); }
    pasar(b.modo || 0);
  }

  // Miniatura de una bolsa tal como se ve (con su color), para el pedido.
  retrato(b, w = 336, h = 360) {
    const c = this.lienzo, [cw, ch, vw, vh] = [c.width, c.height, this.w, this.h];
    c.width = w; c.height = h; this.w = w; this.h = h;
    this.limpiar();
    this.dibujar({ ...b, x: -w * .036, y: 0, lado: h, sombra: false });
    const url = c.toDataURL('image/webp', .85);
    c.width = cw; c.height = ch; this.w = vw; this.h = vh;
    this.pide();
    return url;
  }

  // alCuadro(dt) devuelve true mientras haya algo moviéndose; si no, el dibujo descansa.
  pide() {
    if (this.raf || this.falla || !this.visible) return;
    this.raf = requestAnimationFrame(t => {
      this.raf = 0;
      const dt = Math.min(.05, this.t0 ? (t - this.t0) / 1000 : .016);
      this.t0 = t;
      if (!this.perdida && this.w && this.alCuadro(dt, t)) this.pide();
      else this.t0 = 0;
    });
  }
}
