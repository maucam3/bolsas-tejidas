import sys,os
from PIL import Image
from rembg import remove,new_session
r,o=sys.argv[1:]
s=new_session('isnet-general-use')
for n in ['vino-1','negra-1','negra-2','rayas-1','rayas-2','rayas-3','cordon-1']:
    im=Image.open(f'{r}/img/{n}.jpg').convert('RGB')
    m=remove(im,session=s,only_mask=True); m.save(f'{o}/{n}-a.png'); print(n,m.point(lambda v:255*(v>128)).getbbox(),flush=True)
S=Image.new('RGB',(1500,1000),(10,150,220))
for i,n in enumerate(['vino-1','negra-1','negra-2','rayas-1','rayas-2','rayas-3','cordon-1']):
    im=Image.open(f'{r}/img/{n}.jpg').resize((500,333));S.paste(im,(i%3*500,i//3*333),Image.open(f'{o}/{n}-a.png').resize((500,333)))
S.save(f'{o}/cortes.png')
