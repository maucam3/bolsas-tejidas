// Proceso: al bajar, la bolsa se teje hilera por hilera con el hilo que sale del ovillo.
// Al final se hace de noche, entra la ventana y la bolsa salta a su repisa.
(function proceso() {
  const seccion = $('#proceso'), marco = $('#llegada'), luna = $('#llegadaLuna'), taller = $('#taller'), lugar = $('#tallerLugar'), pasos = [...$('#pasos').children];
  const hebra = $('#hebra'), bola = $('#bola'), vino = REAL[0], N = 20;
  // Orillas del tejido en cada hilera, de abajo hacia arriba (medidas en la foto).
  const FILAS = [[.152, .842], [.098, .87], [.087, .894], [.076, .907], [.065, .914], [.061, .92], [.058, .93], [.057, .937], [.057, .945], [.057, .944], [.056, .942], [.061, .942], [.067, .93], [.09, .915], [.112, .901], [.138, .894], [.154, .876], [.18, .852], [.192, .822], [.222, .787]];
  const teje = new Resorte(0, 60, 1), herraje = new Resorte(0, 120, .55), barrido = new Resorte(0, 9, 1), giro = new Resorte(0, 80, .25);
  const entra = new Resorte(0, 95, .72), golpe = new Resorte(0, 330, .26), sube = new Resorte(0, 26, 1);   // ventana, impacto y luna
  const REPISA = .9, CHICA = .74;      // en la ventana: altura de la repisa y tamaño de la bolsa (partes del taller)
  let s = 0, llego = false, salto = 0;

  const mezcla = (a, b, k) => a + (b - a) * k;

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
    if (s > 3.04 !== llego) {
      llego = !llego;
      seccion.classList.toggle('llego', llego);
      entra.a(llego ? 1 : 0);
      if (quieto) salto = llego ? 1 : 0;
    }
    sube.a(Math.min(1, Math.max(0, (s - 3.04) / .6)));
    esc.pide();
  }

  const esc = new Escena($('#tallerCanvas'), (dt, t) => {
    let vivo = false;
    if (salto !== (llego ? 1 : 0) && (!llego || (teje.x > .98 && herraje.x > .9))) {      // salta ya terminada
      salto = Math.min(1, Math.max(0, salto + (llego ? dt : -dt) / .78));
      vivo = true;
      if (salto === 1) { golpe.v = 3.4; giro.v = .55; }                 // cae: se achata y la repisa cede
    }
    for (const r of [teje, herraje, barrido, giro, entra, golpe, sube]) vivo = r.paso(dt) || vivo;

    // Del piso del taller a la repisa: se aleja un poco mientras va por el aire.
    const T = taller.clientWidth, v = salto * salto * (3 - 2 * salto), aire = 4 * salto * (1 - salto) * T * .17;
    const L = lugar.offsetWidth + (T * CHICA - lugar.offsetWidth) * v;
    const cede = golpe.x * T * .05;
    const x = lugar.offsetLeft + (T * (1 - CHICA) / 2 - lugar.offsetLeft) * v;
    const y = lugar.offsetTop + (T * (REPISA - CHICA * BASE) - lugar.offsetTop) * v + cede;
    const e = Math.min(1, Math.max(0, entra.x));
    const vaga = llego && !quieto ? sube.x : 0;                         // ya arriba, la luna sigue paseando despacio
    if (vaga) vivo = true;
    const lx = T * (.24 + .1 * sube.x + Math.sin(t / 4200) * .035 * vaga), ly = T * (.6 - .31 * sube.x + Math.cos(t / 3100) * .012 * vaga);
    marco.style.cssText = `opacity:${e};transform:translateY(${(1 - entra.x) * T * .3 + cede}px)`;
    luna.style.cssText = `opacity:${e * Math.min(1, sube.x * 5)};transform:translate(${lx}px,${ly}px) translate(-50%,-50%)`;
    const p = teje.x, color = real.color ? hexOf(real.color) : null;
    const b = {
      vista: 'vino-1', x, y: y - aire, lado: L, sombra: false, noche: .8 * e, aplasta: golpe.x * .5, ref: vino.ref, ys: vino.ys, color,
      giro: giro.x + Math.sin(salto * Math.PI * 2) * .05,
      luz: [mezcla(-.3 + barrido.x * 1.1, (lx - x) / L, e), mezcla(.1 + barrido.x * .15, (ly - y) / L, e)],
    };
    esc.limpiar();
    esc.dibujar({ ...b, y, giro: 0, aplasta: 0, modo: 3, alfa: (.3 + p * .7) * (1 - aire / T * 3.5) });
    if (herraje.meta && herraje.x > .97 && Math.abs(herraje.v) < .02) esc.dibujar(b);   // terminada: una sola pieza
    else {
      esc.dibujar({ ...b, vista: 'vino-tejido', modo: 1, teje: p >= .999 ? 1.2 : p });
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
  const cargar = () => Promise.all([esc.cargar('vino-1'), esc.cargar('vino-tejido')]).then(() => { taller.classList.add('lista'); avance(); }).catch(() => {});
  esc.alRestaurar = cargar;
  new IntersectionObserver(([en], o) => { if (en.isIntersecting) { o.disconnect(); cargar(); } }, { rootMargin: '700px' }).observe(taller);
  addEventListener('scroll', avance, { passive: true });
  addEventListener('resize', avance);
  document.addEventListener('color-elegido', () => esc.pide());
  avance();
})();
