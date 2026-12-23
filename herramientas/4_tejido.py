# Bolsa vino sin herraje, para la sección donde se teje: rellena con puntadas de la misma
# foto lo que tapan el broche y el asa. También lleva el tinte hasta la orilla de la bolsa.
# Uso (después de 3_armar.py): python -E -P 4_tejido.py <carpeta del repo>
import sys, cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd
r = sys.argv[1]; W = 1200
c = np.array(Image.open(f'{r}/img/vino-1-corte.webp').convert('RGBA')).astype(np.float32)
m = np.array(Image.open(f'{r}/img/vino-1-mapa.jpg')).astype(np.float32)
C, A, L, K, D = c[..., :3], c[..., 3] / 255, m[..., 0], m[..., 1] / 255, m[..., 2]
Y, X = np.mgrid[:W, :W]
PATAS = 338                                  # hasta aquí bajan las patas del broche

# 1. Tinte hasta la orilla (la máscara se quedaba unos pixeles adentro)
orilla = (nd.distance_transform_edt(A > .02) < 16) & (Y > PATAS)
fuera = (A <= .02) & (Y > PATAS)
K = np.where(orilla | fuera, 1, K)

# 2. Forma del tejido: la bolsa, más una franja escondida detrás del broche
lb, _ = nd.label((K < .6) & (A > .02)); tam = np.bincount(lb.ravel()); tam[0] = 0
herraje = nd.binary_dilation(tam[lb] > 300, iterations=2)          # sin las motas sueltas de la máscara
arriba = np.interp(X[0], [180, 200, 220, 240, 270, 310, 880, 940, 975, 995, 1015, 1040], [350, 318, 290, 266, 246, 232, 236, 246, 266, 288, 314, 350])
arriba = arriba - 5 * np.abs(np.sin(X[0] * np.pi / 41))          # ondas del tamaño de una puntada
forma = (Y > arriba[None]).astype(np.float32)
forma = np.minimum(cv2.GaussianBlur(forma, (0, 0), 1.3), A)
F = np.where(Y > PATAS + 12, A, forma)

# 3. Relleno: cada pedazo tapado toma la zona vecina que mejor empata con su alrededor
tapado = nd.binary_dilation(herraje, iterations=5)
for d in range(1, 13): tapado[d:] |= herraje[:-d]                  # el asa también deja sombra hacia abajo
hueco = (tapado | ((A < .97) & (Y < PATAS + 12))) & (F > 0)
sano = (A > .97) & ~tapado
im = np.dstack([C, L]); sal = im.copy(); peso = np.zeros((W, W), np.float32); suma = np.zeros_like(im)
P, M = 40, 16; T = P + 2 * M
v = np.hanning(T + 2)[1:-1]; G = np.outer(v, v)**4 + 1e-6
# lugares de donde se puede copiar: ventanas completas de puro tejido
bueno = nd.minimum_filter(sano.astype(np.uint8), size=T, origin=-(T // 2))[:W-T+1, :W-T+1] > 0
C2 = cv2.resize(C, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)      # se busca a la mitad de tamaño
S2 = sano[::2, ::2]; B2 = bueno[::2, ::2]
for y in range(190, 480, 20):
    for x in range(180, 1040, 20):
        if not hueco[y+M:y+M+P, x+M:x+M+P].any(): continue
        t, h, k = T // 2, y // 2, x // 2
        ya, xa = max(0, h - 60), max(0, k - 110)
        zona = C2[ya:h + 170, xa:k + 110 + t]
        s = np.repeat(S2[h:h+t, k:k+t, None], 3, 2).astype(np.float32)
        n, w = zona.shape[0] - t + 1, zona.shape[1] - t + 1
        yy, xx = np.mgrid[ya:ya+n, xa:xa+w]
        e = .3 * (np.abs(yy - h) + np.abs(xx - k))
        if s.sum() > 60: e = e + cv2.matchTemplate(zona, C2[h:h+t, k:k+t].copy(), cv2.TM_SQDIFF, mask=s) / s.sum()
        j, i = np.unravel_index(np.argmin(np.where(B2[ya:ya+n, xa:xa+w], e, 1e9)), e.shape)
        j, i = (j + ya) * 2, (i + xa) * 2
        suma[y:y+T, x:x+T] += im[j:j+T, i:i+T] * G[..., None]; peso[y:y+T, x:x+T] += G
ok = peso > 0
mez = cv2.GaussianBlur(hueco.astype(np.float32), (0, 0), 4)
mez = np.maximum(mez, hueco) * ok
sal = im * (1 - mez[..., None]) + suma / np.maximum(peso, 1e-6)[..., None] * mez[..., None]
# la orilla de arriba se redondea con sombra, como el resto de la bolsa
borde = np.clip(nd.distance_transform_edt(F > .5) / 16, 0, 1)
sombra = 1 - .5 * (1 - borde**.7) * np.clip((PATAS - Y) / 50, 0, 1)
sal *= sombra[..., None]

g = lambda a: np.clip(a, 0, 255).round().astype(np.uint8)
Image.fromarray(g(np.dstack([sal[..., :3], F * 255])), 'RGBA').save(f'{r}/img/vino-tejido-corte.webp', quality=86, method=6)
Image.fromarray(g(np.dstack([sal[..., 3], np.full((W, W), 255), D]))).save(f'{r}/img/vino-tejido-mapa.jpg', quality=84, subsampling=0)
Image.fromarray(g(np.dstack([L, K * 255, D]))).save(f'{r}/img/vino-1-mapa.jpg', quality=88, subsampling=0)
