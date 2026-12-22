// Portada: la luna se arrastra y su luz cae sobre la bolsa de la ventana.
// La bolsa se vuelve a tejer en otro color cada tanto (y al tocarla).
(function portada() {
  const hero = $('#hero'), ventana = $('#ventana'), luna = $('#luna'), lugar = $('#heroLugar');
  const vino = REAL[0], tonos = [null, 'mostaza', 'mar', 'terracota', 'lavanda'];
  const x = new Resorte(.33, 90, .8), y = new Resorte(.22, 90, .8);       // centro de la luna, en la ventana
  const ix = new Resorte(0, 40, 1), iy = new Resorte(0, 40, 1), giro = new Resorte(0, 70, .25);
  let tono = 0, de = null, onda = 1.01, agarrada = false, propia = false, vueltas = 0;

  setTimeout(() => hero.classList.add('in'), 60);

  const pintarHilo = () => hero.style.setProperty('--hilo', tonos[tono] ? hexOf(tonos[tono]) : '#d64a86');
  pintarHilo();

  const esc = new Escena($('#heroCanvas'), (dt, t) => {
    // Mientras nadie la toque, la luna recorre un arco lento.
    const pasea = !propia && !quieto;
    if (pasea) { const k = t / 5200; x.a(.33 + Math.sin(k) * .13); y.a(.24 - Math.cos(k * 2) * .035); }
    let vivo = pasea;
    for (const r of [x, y, ix, iy, giro]) vivo = r.paso(dt) || vivo;
    if (onda < 1.01) { onda = Math.min(1.01, onda + dt / 1.6); vivo = true; }
    colocar();
    const L = lugar.offsetWidth, W = ventana.clientWidth, H = ventana.clientHeight;
    esc.limpiar();
    esc.dibujar({
      vista: 'vino-1', x: lugar.offsetLeft, y: lugar.offsetTop, lado: L, ref: vino.ref, ys: vino.ys, noche: .82,
      luz: [(x.x * W - lugar.offsetLeft) / L, (y.x * H - lugar.offsetTop) / L], incl: [ix.x, iy.x], giro: giro.x,
      de, color: tonos[tono] ? hexOf(tonos[tono]) : null, onda,
    });
    return vivo;
  });
  function colocar() { luna.style.transform = `translate(${x.x * ventana.clientWidth}px, ${y.x * ventana.clientHeight}px) translate(-50%, -50%)`; }
  colocar();
  if (esc.falla) return;

  const cargar = () => esc.cargar('vino-1').then(() => { ventana.classList.add('lista'); esc.pide(); }).catch(() => {});
  esc.alRestaurar = cargar;
  cargar();

  function otroColor() {
    de = tonos[tono] ? hexOf(tonos[tono]) : null;
    tono = (tono + 1) % tonos.length;
    onda = quieto ? 1.01 : 0;
    pintarHilo();
    esc.pide();
  }
  // Una vuelta completa sola y luego descansa.
  const reloj = quieto ? 0 : setInterval(() => {
    if (!esc.visible || document.hidden) return;
    otroColor();
    if (++vueltas >= tonos.length) clearInterval(reloj);
  }, 4200);

  // ---------- Luna ----------
  const mover = e => {
    const r = ventana.getBoundingClientRect(), h = hero.getBoundingClientRect(), mg = luna.offsetWidth * .35;
    x.a((Math.min(h.right - mg, Math.max(h.left + mg, e.clientX)) - r.left) / r.width);
    y.a((Math.min(h.bottom - mg, Math.max(h.top + mg, e.clientY)) - r.top) / r.height);
    esc.pide();
  };
  luna.addEventListener('pointerdown', e => { agarrada = propia = true; luna.setPointerCapture(e.pointerId); hero.classList.add('usada'); mover(e); });
  luna.addEventListener('pointermove', e => { if (agarrada) mover(e); });
  for (const ev of ['pointerup', 'pointercancel']) luna.addEventListener(ev, () => { agarrada = false; });
  luna.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-.07, 0], ArrowRight: [.07, 0], ArrowUp: [0, -.07], ArrowDown: [0, .07] }[e.key];
    if (!d) return;
    e.preventDefault(); propia = true;
    x.a(Math.min(1.1, Math.max(-.1, x.meta + d[0]))); y.a(Math.min(1, Math.max(0, y.meta + d[1])));
    esc.pide();
  });

  // ---------- La bolsa responde ----------
  hero.addEventListener('pointermove', e => {
    if (quieto || e.pointerType !== 'mouse') return;
    const r = ventana.getBoundingClientRect();
    ix.a(Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - .5)) * 1.2);
    iy.a(Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - .5)));
    esc.pide();
  });
  hero.addEventListener('pointerleave', () => { ix.a(0); iy.a(0); esc.pide(); });
  ventana.addEventListener('click', e => {
    if (e.target.closest('#luna')) return;
    clearInterval(reloj);
    if (!quieto) giro.v += .7;
    otroColor();
  });
})();
