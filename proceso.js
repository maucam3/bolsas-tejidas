// Proceso: al bajar, la bolsa se teje hilera por hilera con el hilo que sale del ovillo.
(function proceso() {
  const taller = $('#taller'), lugar = $('#tallerLugar'), pasos = [...$('#pasos').children];
  const hebra = $('#hebra'), bola = $('#bola'), vino = REAL[0], N = 20;
  // Orillas del tejido en cada hilera, de abajo hacia arriba (medidas en la foto).
  const FILAS = [[.152, .842], [.098, .87], [.087, .894], [.076, .907], [.065, .914], [.061, .92], [.058, .93], [.057, .937], [.057, .945], [.057, .944], [.056, .942], [.061, .942], [.067, .93], [.09, .915], [.112, .901], [.138, .894], [.154, .876], [.18, .852], [.192, .822], [.222, .787]];
  const teje = new Resorte(0, 60, 1), herraje = new Resorte(0, 120, .55), brinco = new Resorte(0, 260, .3), barrido = new Resorte(0, 9, 1), giro = new Resorte(0, 80, .25);
  let s = 0, llego = false;

  function avance() {
    const linea = innerHeight * (innerWidth <= 860 ? .72 : .55);
    let v = 0;
    for (const li of pasos) { const r = li.getBoundingClientRect(); v += Math.min(1, Math.max(0, (linea - r.top) / r.height)); }
    const activo = Math.min(3, Math.floor(v));
    pasos.forEach((li, i) => li.classList.toggle('on', i === activo));
    s = quieto ? 4 : v;
    teje.a(Math.min(1, Math.max(0, (s - .8) / 1.12)));
    herraje.a(s > 2.05 ? 1 : 0);
    barrido.a(s > 2.45 ? 1 : 0);
    if (s > 3.2 !== llego) { llego = !llego; if (llego && !quieto) { brinco.v = 5; giro.v = .9; } }
    esc.pide();
  }

  const esc = new Escena($('#tallerCanvas'), dt => {
    let vivo = false;
    for (const r of [teje, herraje, brinco, barrido, giro]) vivo = r.paso(dt) || vivo;
    const L = lugar.offsetWidth, x = lugar.offsetLeft, y = lugar.offsetTop;
    const p = teje.x, color = real.color ? hexOf(real.color) : null;
    const b = {
      vista: 'vino-1', x, y: y - Math.max(0, brinco.x) * L * .5, lado: L, ref: vino.ref, ys: vino.ys, color,
      giro: giro.x, luz: [-.3 + barrido.x * 1.1, .1 + barrido.x * .15],
    };
    esc.limpiar();
    if (herraje.meta && herraje.x > .97 && Math.abs(herraje.v) < .02) esc.dibujar(b);   // terminada: una sola pieza
    else {
      esc.dibujar({ ...b, modo: 3, alfa: .3 + p * .7 });
      esc.dibujar({ ...b, modo: 1, teje: p >= .999 ? 1.2 : p });
      if (herraje.x > .01) esc.dibujar({ ...b, y: b.y - (1 - herraje.x) * L * .22, modo: 2, alfa: Math.min(1, herraje.x * 1.6) });
    }

    // Ovillo e hilo: el hilo va del ovillo a la puntada que se está haciendo.
    const fila = Math.min(N - 1, Math.floor(p * N)), f = Math.min(1, p * N - fila);
    const u = fila % 2 ? 1 - f : f, [a, c] = FILAS[fila];
    const px = x + Math.min(c, Math.max(a, u)) * L, py = y + (vino.ys[1] - (fila + .5) / N * (vino.ys[1] - vino.ys[0])) * L;
    const R = L * .15 * (1 - .72 * p), bx = x + L * 1.0 - p * L * .1, by = y + BASE * L + L * .07 - R;
    const queda = Math.max(0, Math.min(1, (1 - p) * 14));
    bola.style.cssText = `color:${color || vino.color};width:${R * 2}px;height:${R * 2}px;opacity:${queda};transform:translate(${bx - R}px,${by - R}px) rotate(${-p * 1500}deg)`;
    hebra.style.cssText = `stroke:${color || vino.color};opacity:${p > .002 ? queda : 0}`;
    const cx = Math.max(px, bx) + L * .02, cy = Math.min(by, py) - L * .02;
    hebra.setAttribute('d', `M${bx},${by - R * .9} C${cx + L * .06},${cy + (by - cy) * .4} ${cx},${py - L * .06} ${px},${py}`);
    return vivo;
  });
  if (esc.falla) { document.body.classList.add('sin-taller'); return; }

  // Las fotos se cargan cuando la sección está por aparecer.
  const cargar = () => esc.cargar('vino-1').then(() => { taller.classList.add('lista'); avance(); }).catch(() => {});
  esc.alRestaurar = cargar;
  new IntersectionObserver(([en], o) => { if (en.isIntersecting) { o.disconnect(); cargar(); } }, { rootMargin: '700px' }).observe(taller);
  addEventListener('scroll', avance, { passive: true });
  addEventListener('resize', avance);
  document.addEventListener('color-elegido', () => esc.pide());
  avance();
})();
