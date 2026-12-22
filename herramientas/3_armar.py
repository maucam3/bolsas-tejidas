import sys,json,cv2,numpy as np
from PIL import Image
from scipy import ndimage as nd
r,o=sys.argv[1:3]
P={'rayas-1':[(203,895),(235,930),(300,950),(450,957),(650,960),(900,956),(1150,952),(1290,944),(1340,925),(1362,895)],
'rayas-2':[(187,893),(215,920),(300,935),(500,940),(700,938),(900,932),(1100,924),(1230,912),(1272,885)],
'rayas-3':[(237,722),(265,750),(350,768),(480,775),(650,775),(850,770),(1000,757),(1080,735),(1108,710)]}
# vista: x izq, x der del cuerpo, y de la base, ancho final
V={'vino-1':(177,1350,979,1070),'negra-1':(179,1316,953,1060),'negra-2':(260,1228,885,1010),'rayas-1':(129,1429,957,1090),'rayas-2':(106,1334,938,1090),'rayas-3':(166,1163,774,1000),'cordon-1':(147,1322,961,1050)}
W=1200;BASE=960;info={}
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
solo=sys.argv[3:]
for n,(x0,x1,yb,w) in V.items():
    if solo and n not in solo: continue
    im=cv2.imread(f'{r}/img/{n}.jpg').astype(np.float32);a=np.load(f'{o}/{n}-a.npy')
    if n in P:
        p=P[n];poly=np.array(p+[(p[-1][0],p[-1][1]-60),(p[0][0],p[0][1]-60)],np.int32)
        m=np.zeros(a.shape,np.uint8);cv2.fillPoly(m,[poly],255);m=cv2.GaussianBlur(m,(0,0),1.2)/255.
        if n!='rayas-3':
            xs=np.arange(1500);c=np.interp(xs,[q[0] for q in p],[q[1] for q in p])
            Y=np.arange(1000)[:,None]; inside=(xs>=p[0][0])&(xs<=p[-1][0]); a=np.where(inside&(Y>c),0,a)
        a=np.maximum(a,m)
    # colorea el borde semitransparente con el color interior, para que no quede halo del fondo
    ok=a>.97;idx=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True)
    clean=im[idx[0],idx[1]];im=np.where((a<.97)[...,None],clean,im)
    s=w/(x1-x0);M=np.float32([[s,0,W/2-s*(x0+x1)/2],[0,s,BASE-s*yb]])
    wp=lambda q:cv2.warpAffine(q,M,(W,W),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
    C=np.clip(cv2.warpAffine(im,M,(W,W),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),0,255);A=np.clip(wp(a.astype(np.float32)),0,1)
    b=n.split('-')[0];e={}
    if n.endswith('-1') and b!='rayas':
        L=wp(cv2.imread(f'{r}/img/{b}-luz.jpg',0).astype(np.float32));K=np.clip(wp(cv2.imread(f'{r}/img/{b}-mask.png',0).astype(np.float32)/255),0,1)*A
        if b=='cordon':   # la máscara vieja dejaba esquinas sin teñir: tejido = bolsa menos madera y dije
            q=(C[...,2]-C[...,0]>36)&(C.mean(2)>95);q=nd.binary_opening(q,iterations=1)
            lb,k=nd.label(q);sz=np.bincount(lb.ravel());sz[0]=0
            madera=nd.binary_closing(sz[lb]>250,iterations=3)
            K=nd.gaussian_filter((~nd.binary_dilation(madera,iterations=2)).astype(np.float32),1)*A
            K[:300]=0
        L=np.clip(L,0,255);e['ref']=round(float(lin(L[K>.5]/255).mean()),4)
    else: L=np.clip(C@[.114,.587,.299],0,255).astype(np.float32);K=np.zeros_like(A)
    D=nd.distance_transform_edt(A>.5);D=np.sqrt(np.clip(D/(D.max()*.9),0,1));D=nd.gaussian_filter(D,14)
    Image.fromarray(np.dstack([C[...,::-1],A*255]).astype(np.uint8),'RGBA').save(f'{r}/img/{n}-corte.webp',quality=86,method=6)
    Image.fromarray(np.dstack([C[...,::-1],A*255]).astype(np.uint8),'RGBA').crop((40,0,1160,1200)).resize((336,360),Image.LANCZOS).save(f'{r}/img/{n}-mini.webp',quality=84,method=6)
    Image.fromarray(np.dstack([L,K*255,D*255]).astype(np.uint8)).save(f'{r}/img/{n}-mapa.jpg',quality=84,subsampling=0)
    if n=='vino-1':
        ys=np.where((K>.5).any(1))[0];t,bm=ys.min(),ys.max();R=20;f=[]
        for i in range(R):
            y=int(bm-(i+.5)*(bm-t)/R);q=np.where(K[y]>.5)[0];f.append([round(q.min()/W,3),round(q.max()/W,3)])
        e['filas']=f;e['y']=[round(t/W,3),round(bm/W,3)]
    ys,xs=np.where(A>.5);e['caja']=[round(v/W,3) for v in(xs.min(),ys.min(),xs.max(),ys.max())];info[n]=e
print(json.dumps(info))
