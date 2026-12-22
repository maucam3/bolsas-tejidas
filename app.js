// Interfaz general: pedido, efectos al bajar por la página y app instalable.

const $ = s => document.querySelector(s);

// ---------- Utilidades ----------
function store(key, val) {
  try {
    if (val === undefined) return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(val));
  } catch { return null; }
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
}

// Cambia un texto deslizando el viejo hacia arriba y el nuevo desde abajo.
function rodar(el, texto) {
  if (el.textContent === texto) return;
  el.textContent = texto;
  if (!quieto) el.animate([{ transform: 'translateY(.7em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Pedido ----------
// Sin precios todavía: Lilián los confirma. El envío del pedido es una demostración.
let order = (store('lc-pedido') || []).filter(i => i && i.bag && i.name);

function addToOrder(item) {
  const same = order.find(i => i.bag === item.bag && i.color === item.color);
  if (same) same.qty++;
  else order.push({ ...item, qty: 1, id: Date.now() + Math.random() });
  saveOrder();
}

function saveOrder() { store('lc-pedido', order); renderOrder(); }

const piezas = n => `${n} ${n === 1 ? 'bolsa' : 'bolsas'}`;

// Se actualiza cada renglón en su lugar (sin volver a armar la lista) para poder animarlo.
function renderOrder() {
  const count = order.reduce((n, i) => n + i.qty, 0), box = $('#cartItems');
  rodar($('#cartCount'), String(count));
  $('#cartCount').classList.toggle('show', count > 0);
  $('#cartOpen').setAttribute('aria-label', count ? `Abrir tu pedido, ${piezas(count)}` : 'Abrir tu pedido');
  $('#checkout').disabled = !order.length;
  box.querySelector('.empty')?.remove();
  for (const el of box.querySelectorAll('.ci:not(.sale)')) if (!order.some(i => String(i.id) === el.dataset.id)) cerrar(el);
  for (const i of order) {
    const ya = [...box.querySelectorAll('.ci:not(.sale)')].find(el => el.dataset.id === String(i.id));
    if (ya) { rodar(ya.querySelector('.n'), String(i.qty)); continue; }
    const c = i.color && byId(COLORS, i.color);
    const el = document.createElement('div');
    el.className = 'ci'; el.dataset.id = i.id;
    el.innerHTML = `<div class="ci-in">
      <img class="ci-art" src="${esc(i.thumb)}" alt="">
      <div class="ci-info">
        <b>${esc(i.name)}</b>
        <span class="muted">${c ? `<svg class="mini-ovillo" style="color:${c.hex}" aria-hidden="true"><use href="#ovillo"/></svg>En ${esc(c.name)} (simulación)` : 'Color original'}</span>
        <div class="qty">
          <button data-do="menos" aria-label="Quitar una">−</button><span class="n">${Number(i.qty)}</span><button data-do="mas" aria-label="Añadir una">+</button>
          <button class="link" data-do="quitar">Quitar</button>
        </div>
      </div></div>`;
    box.append(el);
  }
  if (!order.length) {
    const v = document.createElement('div');
    v.className = 'empty';
    v.innerHTML = '<p>Tu pedido está vacío.</p><p class="muted">Elige una bolsa en el estudio y aparecerá aquí.</p>';
    box.append(v);
  }
}

function cerrar(el) {
  el.classList.add('sale'); el.inert = true;
  if (quieto) return el.remove();
  el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: 0, opacity: 0, transform: 'translateX(40px)' }], { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => el.remove();
}

$('#cartItems').addEventListener('click', e => {
  const b = e.target.closest('button'), fila = e.target.closest('.ci');
  if (!b || !fila) return;
  const it = order.find(i => String(i.id) === fila.dataset.id);
  if (!it) return;
  if (b.dataset.do === 'mas') it.qty++;
  if (b.dataset.do === 'menos') it.qty--;
  if (b.dataset.do === 'quitar' || !it.qty) {
    order = order.filter(x => x !== it);
    $('#cartClose').focus({ preventScroll: true });   // el botón que tenía el foco desaparece
  }
  saveOrder();
});

function openCart(open) {
  document.body.classList.toggle('cart-open', open);
  $('#drawer').inert = !open;
  (open ? $('#cartClose') : $('#cartOpen')).focus({ preventScroll: true });
}
$('#cartOpen').addEventListener('click', () => openCart(true));
$('#cartClose').addEventListener('click', () => openCart(false));
$('#scrim').addEventListener('click', () => openCart(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('cart-open')) openCart(false); });

$('#checkout').addEventListener('click', () => toast('Todavía no se envían pedidos. Tu lista sigue guardada aquí.'));

// La bolsa vuela al pedido en arco, y el broche se abre para recibirla.
function volarAlPedido(src, desde) {
  const btn = $('#cartOpen');
  const recibe = () => { btn.classList.remove('traga'); void btn.offsetWidth; btn.classList.add('traga'); };
  if (quieto) return recibe();
  const a = desde.getBoundingClientRect(), b = btn.getBoundingClientRect();
  const h = Math.min(a.height * .5, 300), w = h * 336 / 360;
  const x0 = a.left + a.width / 2 - w / 2, y0 = Math.max(60, a.top + a.height / 2 - h / 2);
  const dx = b.left + b.width / 2 - w / 2 - x0, dy = b.top + b.height / 2 - h / 2 - y0;
  const caja = document.createElement('div'), im = new Image();
  caja.className = 'vuela'; caja.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px`;
  im.src = src; im.alt = ''; caja.append(im); document.body.append(caja);
  const o = { duration: 760, fill: 'forwards' };
  caja.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { ...o, easing: 'cubic-bezier(.3,0,.7,1)' });
  im.animate([
    { transform: 'none', opacity: 0 }, { transform: 'translateY(-14px) scale(1.04)', opacity: 1, offset: .18 },
    { transform: `translateY(${dy}px) scale(.09) rotate(14deg)`, opacity: 1 },
  ], { ...o, easing: 'cubic-bezier(.5,-.1,.4,1)' });
  setTimeout(() => btn.classList.add('abre'), 380);
  setTimeout(() => { caja.remove(); btn.classList.remove('abre'); recibe(); }, 760);
}

renderOrder();

// ---------- App instalable ----------
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js'));

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone) $('#installBtn').hidden = false; });
addEventListener('appinstalled', () => { installEvt = null; $('#installBtn').hidden = true; toast('¡Listo! Lilián Cuevas ya está en tu pantalla de inicio'); });
if (isIOS && !standalone) $('#installBtn').hidden = false;
$('#installBtn').onclick = async () => {
  if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#installBtn').hidden = true; }
  else toast('En Safari: toca Compartir ⬆ y luego "Agregar a inicio"');
};
