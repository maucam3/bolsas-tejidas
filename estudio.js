// El estudio: elegir bolsa, vista y color; acercarse a las puntadas y encender la luna.
// Los textos solo describen lo que se ve en las fotos; nombres y precios reales están pendientes.

const REAL = [
  {
    id: 'vino', name: 'Vino con dorado', ref: .2214, ys: [.19, .8], color: '#8c1c4b',
    title: 'Bolsa vino con boquilla dorada',
    desc: 'Tejida con tiras de tela de punto color vino, en puntadas con relieve que forman diagonales. Boquilla dorada labrada, broche de bolitas y asa dorada.',
    views: [['vino-1', 'De frente']],
    recolor: true,
  },
  {
    id: 'negra', name: 'Negra con madera', ref: .1815, ys: [.27, .8], color: '#23263a',
    title: 'Bolsa negra con boquilla de madera',
    desc: 'Tejida con una cinta que tiene una cara mate y otra brillante: al girar, el tejido alterna los dos acabados. Boquilla de madera con broche de esferas.',
    views: [['negra-1', 'De frente'], ['negra-2', 'Con cadena']],
    recolor: true,
  },
  {
    id: 'rayas', name: 'Rayas con dorado',
    title: 'Bolsa de rayas con boquilla dorada',
    desc: 'Tejido crema con franjas de hilo metálico dorado y plateado y una franja naranja. Boquilla dorada y dije de abeja.',
    views: [['rayas-1', 'Sola'], ['rayas-2', 'Cadena gruesa'], ['rayas-3', 'Cadena larga']],
  },
  {
    id: 'cordon', name: 'Cordón con madera', ref: .2418, ys: [.26, .8], color: '#6f665f',
    title: 'Bolsa de cordón con boquilla de madera',
    desc: 'Tejida con cordón satinado en punto cerrado, con boquilla de madera cosida a mano y dije de abeja.',
    views: [['cordon-1', 'De frente']],
    recolor: true,
  },
];

const real = { bag: 0, view: 0, color: null, light: false };
const bolsa = () => REAL[real.bag];
const vista = () => bolsa().views[real.view][0];
const hexReal = () => real.color ? hexOf(real.color) : null;

const lugar = $('#lugar'), piso = $('#escenario');

// ---------- Movimiento ----------
const m = {
  giro: new Resorte(0, 90, .28),      // balanceo al cambiar o soltar
  lado: new Resorte(0, 160, .82),     // arrastre horizontal
  zoom: new Resorte(1, 130, .9),
  fx: new Resorte(.5, 120, 1), fy: new Resorte(.5, 120, 1),      // punto que se está viendo de cerca
  ix: new Resorte(0, 60, 1), iy: new Resorte(0, 60, 1),          // inclinación
  lx: new Resorte(.2, 70, 1), ly: new Resorte(0, 70, 1),         // luz
  noche: new Resorte(0, 40, 1),
};
let sale = null;            // la bolsa que se va, mientras entra la nueva
let tinte = null;           // cambio de color en curso: { de, t }
let cerca = false, tocada = 0;

const escena = new Escena($('#lienzo'), (dt, t) => {
  const w = escena.w, h = escena.h;
  // Sin puntero un rato, de noche la luz da vueltas despacio.
  const vaga = real.light && !quieto && !cerca && t - tocada > 2500;
  if (vaga) { const k = t / 2600; m.lx.a(.5 + Math.cos(k) * .5); m.ly.a(.4 + Math.sin(k * 1.3) * .4); }
  let vivo = vaga;
  for (const r of Object.values(m)) vivo = r.paso(dt) || vivo;
  if (tinte) { tinte.t = Math.min(1.01, tinte.t + dt / 1.15); vivo = true; }

  const z = m.zoom.x, L = lugar.offsetWidth, x0 = lugar.offsetLeft, y0 = lugar.offsetTop;
  const lado = L * z;
  const b = {
    vista: vista(), lado, color: hexReal(), ref: bolsa().ref, ys: bolsa().ys,
    x: x0 + m.lado.x - (z - 1) * L * m.fx.x, y: y0 - (z - 1) * L * m.fy.x,
    giro: m.giro.x, incl: [m.ix.x, m.iy.x], noche: m.noche.x, luz: [m.lx.x, m.ly.x],
  };
  if (tinte) { b.de = tinte.de; b.onda = tinte.t; if (tinte.t >= 1.01) tinte = null; }

  escena.limpiar();
  if (sale) {
    sale.t += dt * 3.4;
    const s = Math.min(1, sale.t), e = s * s;
    escena.dibujar({ ...sale.b, x: sale.b.x + sale.dir * w * .8 * e, giro: sale.b.giro + sale.dir * .18 * e, alfa: 1 - e });
    if (s >= 1) sale = null;
    vivo = true;
    b.alfa = Math.min(1, s * 1.6);
  }
  if (escena.texturas?.has(b.vista)) { escena.dibujar(b); escena.ultima = b; }
  return vivo;
});

if (escena.falla) { piso.classList.add('sin-gl'); $('#moonBtn').hidden = true; }

// Trae las fotos de la vista actual; mientras llegan se queda la anterior.
let turno = 0;
async function mostrar(dir = 0, antes = null) {
  const v = vista(), yo = ++turno;
  lugar.src = `img/${v}-corte.webp`;
  lugar.alt = `${bolsa().title}: ${bolsa().views[real.view][1].toLowerCase()}`;
  if (escena.falla) return;
  const lenta = setTimeout(() => piso.classList.add('cargando'), 250);
  try {
    await escena.cargar(v);
    if (yo !== turno) return;
    piso.classList.add('lista');
    if (antes && dir) {
      sale = { b: { ...antes }, dir, t: 0 };
      m.lado.x = -dir * escena.w * .55; m.lado.v = 0;
      if (quieto) { m.lado.fijar(0); sale = null; } else { m.lado.a(0); m.giro.x = -dir * .16; }
    } else if (antes && !quieto) m.giro.v += .9;
    escena.pide();
  } catch {
    if (yo === turno) toast('No se pudo cargar esta foto. Revisa tu conexión.');
  } finally {
    clearTimeout(lenta);
    if (yo === turno) piso.classList.remove('cargando');
  }
}
escena.alRestaurar = () => mostrar();

// ---------- Controles ----------
$('#repisa').innerHTML = REAL.map((b, i) =>
  `<button data-i="${i}"><img src="img/${b.views[0][0]}-mini.webp" alt="" width="336" height="360"><span>${b.name}</span></button>`).join('') + '<i class="marca" aria-hidden="true"></i>';

const ovillo = (id, nombre, hex) => `<button class="ovillo" data-id="${id}" style="color:${hex}" title="${nombre}" aria-label="${nombre}"><svg aria-hidden="true"><use href="#ovillo"/></svg></button>`;

let dibujada = {};
function render() {
  const b = bolsa(), nueva = dibujada.bag !== real.bag;
  [...$('#repisa').querySelectorAll('button')].forEach((el, i) => el.setAttribute('aria-pressed', i === real.bag));
  $('#repisa').style.setProperty('--i', real.bag);

  if (nueva) {
    $('#realTitle').textContent = b.title;
    $('#realDesc').textContent = b.desc;
    if (dibujada.bag != null && !quieto) [...$('#ficha').children].forEach((el, i) =>
      el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 70 + i * 70, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }));
    const v = $('#vistas');
    v.hidden = b.views.length < 2;
    v.style.setProperty('--n', b.views.length);
    v.innerHTML = '<i aria-hidden="true"></i>' + b.views.map(([, n], i) => `<button data-i="${i}">${n}</button>`).join('');
    $('#realColorBox').hidden = !b.recolor;
    $('#realNoColor').hidden = !!b.recolor;
    if (b.recolor) $('#realColors').innerHTML = ovillo('', 'Original', b.color) + COLORS.map(c => ovillo(c.id, c.name, c.hex)).join('');
  }
  $('#vistas').style.setProperty('--i', real.view);
  $('#vistas').querySelectorAll('button').forEach((el, i) => el.setAttribute('aria-pressed', i === real.view));
  $('#realColors').querySelectorAll('.ovillo').forEach(el => el.setAttribute('aria-pressed', (el.dataset.id || null) === real.color));
  rodar($('#realColorName'), real.color ? byId(COLORS, real.color).name : 'Original');
  $('#moonBtn').setAttribute('aria-pressed', real.light);
  $('#estudio').classList.toggle('noche', real.light);
  dibujada = { ...real };
}

function update(cambios, dir) {
  const antes = { ...real }, b0 = escena.ultima;
  Object.assign(real, cambios);
  if (antes.bag !== real.bag || antes.view !== real.view) {
    tinte = null; acercar(false);
    mostrar(antes.bag !== real.bag ? dir ?? (real.bag > antes.bag ? -1 : 1) : 0, b0);
  } else if (antes.color !== real.color) {
    tinte = quieto ? null : { de: antes.color ? hexOf(antes.color) : null, t: 0 };
  }
  render();
  escena.pide();
  document.dispatchEvent(new CustomEvent('color-elegido'));
}

$('#repisa').onclick = e => { const b = e.target.closest('button'); if (b) update({ bag: +b.dataset.i, view: 0, color: null }); };
$('#vistas').onclick = e => {
  const b = e.target.closest('button');
  if (b) update({ view: +b.dataset.i, color: +b.dataset.i ? null : real.color });   // el color se prueba de frente
};
$('#realColors').onclick = e => {
  const b = e.target.closest('.ovillo');
  if (!b) return;
  if (!quieto) b.firstElementChild.animate([{ transform: 'rotate(0) scale(.86)' }, { transform: 'rotate(-360deg) scale(1)' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' });
  update({ color: b.dataset.id || null, view: 0 });
};
$('#moonBtn').onclick = () => {
  real.light = !real.light;
  m.noche.a(real.light ? 1 : 0);
  tocada = 0;
  render(); escena.pide();
};

// ---------- Gestos sobre la bolsa ----------
// Pasar el dedo o mouse la inclina y mueve la luz; arrastrar de lado cambia de bolsa; un toque la acerca.
function acercar(si, p) {
  cerca = si;
  piso.classList.toggle('cerca', si);
  if (si && p) { m.fx.fijar(p[0]); m.fy.fijar(p[1]); }
  m.zoom.a(si ? 2.7 : 1);
  if (si) { m.ix.a(0); m.iy.a(0); }
  escena.pide();
}
const punto = e => {
  const r = lugar.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
};
let dedo = null;
piso.addEventListener('pointerdown', e => {
  if (e.button) return;
  dedo = { x: e.clientX, y: e.clientY, id: e.pointerId, mueve: false, vx: 0, t: e.timeStamp };
});
piso.addEventListener('pointermove', e => {
  const p = punto(e);
  tocada = performance.now();
  if (cerca) { m.fx.a(Math.min(1, Math.max(0, p[0]))); m.fy.a(Math.min(.85, Math.max(.05, p[1]))); }
  else if (!quieto) { m.ix.a((p[0] - .5) * 1.5); m.iy.a((p[1] - .5) * 1.1); }
  m.lx.a(p[0]); m.ly.a(p[1]);
  if (dedo && dedo.id === e.pointerId) {
    const dx = e.clientX - dedo.x;
    if (!dedo.mueve && Math.hypot(dx, e.clientY - dedo.y) > 8) { dedo.mueve = true; piso.setPointerCapture(e.pointerId); }
    if (dedo.mueve && !cerca && !real.light) {
      dedo.vx = dx - (dedo.dx || 0); dedo.dx = dx;
      m.lado.fijar(dx * .8); m.giro.meta = 0; m.giro.x = Math.max(-.14, Math.min(.14, dx * .0005)); m.giro.v = 0;
    }
  }
  escena.pide();
});
function soltar(e, cancelado) {
  if (!dedo || dedo.id !== e.pointerId) return;
  const d = dedo; dedo = null;
  if (!d.mueve) { if (!cancelado && !escena.falla) acercar(!cerca, punto(e)); return; }
  if (cerca || real.light) return;
  const empuje = (d.dx || 0) + d.vx * 6;
  if (!cancelado && Math.abs(empuje) > escena.w * .22) {
    const dir = Math.sign(empuje), n = REAL.length;
    update({ bag: (real.bag - dir + n) % n, view: 0, color: null }, dir);
  } else m.lado.a(0);
  escena.pide();
}
piso.addEventListener('pointerup', e => soltar(e));
piso.addEventListener('pointercancel', e => soltar(e, true));
piso.addEventListener('pointerleave', e => {
  m.ix.a(0); m.iy.a(0);
  if (cerca && e.pointerType === 'mouse') acercar(false);
  escena.pide();
});

// ---------- Pedido y enlace ----------
$('#addOrder').onclick = () => {
  const b = bolsa(), btn = $('#addOrder');
  let thumb = `img/${vista()}-mini.webp`;
  if (real.color && escena.ultima) thumb = escena.retrato({ vista: vista(), color: hexReal(), ref: b.ref, ys: b.ys });
  volarAlPedido(thumb, piso);
  addToOrder({ bag: b.id, name: b.name, color: real.color, thumb });
  toast(`“${b.name}” está en tu pedido`);
  btn.classList.add('hecho');
  clearTimeout(btn.t);
  btn.t = setTimeout(() => btn.classList.remove('hecho'), 1800);
};

$('#shareBtn').onclick = async () => {
  const url = `${location.href.split('#')[0]}#b=${bolsa().id}${real.color ? '&c=' + real.color : ''}`;
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); }
  catch { history.replaceState(null, '', url); toast('Enlace listo en la barra de direcciones'); }
};

(function fromLink() {
  const x = location.hash.match(/#b=([a-z]+)(?:&c=([a-z]+))?/);
  if (!x) return;
  const i = REAL.findIndex(b => b.id === x[1]);
  if (i < 0) return;
  real.bag = i;
  if (x[2] && REAL[i].recolor && COLORS.some(c => c.id === x[2])) real.color = x[2];
  setTimeout(() => $('#estudio').scrollIntoView(), 60);
})();

render();
mostrar();
