import sys,numpy as np,cv2
from scipy import ndimage as nd
r,o=sys.argv[1:]
sheet=np.zeros((1400,2000,3),np.uint8);sheet[:]=(235,220,200)
for i,n in enumerate(['vino-1','negra-1','negra-2','rayas-1','rayas-2','rayas-3','cordon-1']):
    im=cv2.imread(f'{r}/img/{n}.jpg'); a=cv2.imread(f'{o}/{n}-a.png',0).astype(np.float32)/255
    B,G,R=[nd.gaussian_filter(im[...,k].astype(np.float32),1) for k in range(3)]
    if n[:5] in('rayas','cordo'):
        L=(R+G+B)/3
        warm=((R-B>10)&(L>22))|(L>95)
        warm=nd.binary_closing(nd.binary_opening(warm,iterations=1),iterations=4)
        lab,k=nd.label(warm|(a>.6)); big=np.argmax(np.bincount(lab.ravel())[1:])+1
        g=lab==big
        a=np.maximum(a*(nd.binary_dilation(g,iterations=3)),nd.gaussian_filter(g.astype(np.float32),1.2))
    solid=a>.5; holes=nd.binary_fill_holes(solid)&~solid
    lab,k=nd.label(holes)
    for j in range(1,k+1):
        h=lab==j; cy=np.where(h)[0].mean()
        lim={'rayas-3':750,'negra-2':820}.get(n,2000)
        if (n[:5] in('rayas','cordo')) and cy<lim and not(cy<70): a[nd.binary_dilation(h,iterations=4)]=1
    if n[:5] in('rayas','cordo'):  # semitransparencias interiores
        core=nd.binary_erosion(nd.binary_fill_holes(a>.4),iterations=7)
        if n!='rayas-3': a[core]=1
        else: core[750:]=False; a[core]=1
    a=np.clip((a-.4)/.5,0,1)
    lab,k=nd.label(a>.05); bc=np.bincount(lab.ravel()); bc[0]=0
    a[(lab!=np.argmax(bc))]=0
    np.save(f'{o}/{n}-a.npy',a.astype(np.float32))
    ys,xs=np.where(a>.5);print(n,xs.min(),xs.max(),ys.min(),ys.max())
    c=im*a[...,None]+np.array([225,150,10])*(1-a[...,None])
    t=cv2.resize(c.astype(np.uint8),(660,440),interpolation=cv2.INTER_AREA);y,x=i//3*450,i%3*665;sheet[y:y+440,x:x+660]=t
cv2.imwrite(f'{o}/cortes.png',sheet)
