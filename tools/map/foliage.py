"""Build overhead views from the placed tree, palm and shrub game meshes."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import runpy
import struct

import numpy as np
from PIL import Image

packer = runpy.run_path(str(Path(__file__).with_name('pack-gateway.py')))
roles = {'palm','fern','shrub','tree','conifer'}


def select(surface):
    folder = surface/'foliage'
    folder.mkdir(exist_ok=True)
    catalog=json.loads((surface/'catalog.json').read_text())
    ids=[i for i,m in enumerate(catalog) if m and not m['human'] and packer['category'](m['name']) in roles]
    (folder/'ids.json').write_text(json.dumps(ids))


def decode_textures(folder):
    table=json.loads((folder/'textures.json').read_text())
    for texture in table.values():
        w,h=texture['width'],texture['height']
        data=(folder/texture['file']).read_bytes()
        fmt=texture['format']
        if fmt=='PF_B8G8R8A8':
            img=Image.frombytes('RGBA',(w,h),data,'raw','BGRA')
        else:
            codec={'PF_DXT1':b'DXT1','PF_DXT5':b'DXT5'}[fmt]
            header=struct.pack('<7I',124,0x81007,h,w,len(data),0,1)+bytes(44)
            header+=struct.pack('<II4s5I',32,4,codec,0,0,0,0,0)+struct.pack('<5I',0x1000,0,0,0,0)
            img=Image.open(BytesIO(b'DDS '+header+data)).convert('RGBA')
        img.save(folder/(texture['file']+'.png'))
        (folder/(texture['file']+'.rgba')).write_bytes(img.tobytes())


def plan(surface):
    folder=surface/'foliage'
    decode_textures(folder)
    models=json.loads((folder/'models.json').read_text())
    rows=np.fromfile(surface/'world.bin',packer['PLACEMENT'])
    angles=[(0,0)]+[(t,a) for t,n in ((25,8),(50,8),(80,8),(115,6),(150,4),(180,1)) for a in np.arange(n)*360/n]
    basis=[]
    for tilt,az in np.deg2rad(angles):
        c,s=np.cos(az),np.sin(az); u,v=np.cos(tilt),np.sin(tilt)
        basis.append([[c*u,s*u,-v],[-s,c,0],[c*v,s*v,u]])
    basis=np.array(basis)
    views=[]
    for mesh_id in sorted(map(int,models)):
        raw=(folder/f'{mesh_id}.mesh').read_bytes()
        nv,ni=struct.unpack_from('<ii',raw)
        points=np.frombuffer(raw,dtype='<f4',count=nv*8,offset=8).reshape(-1,8)[:,:3]
        batch=rows['v'][rows['mesh']==mesh_id].astype(float)
        rot=packer['rotation'](batch[:,3:7])
        up=rot[:,2,:]/np.maximum(abs(batch[:,7:10]),1e-8)
        up/=np.linalg.norm(up,axis=1)[:,None]
        nearest=np.argmax(up@basis[:,2,:].T,axis=1)
        counts=np.bincount(nearest,minlength=len(basis))
        # Add the most common distinct viewing angles; upright views always use the original vertical axis.
        chosen=[0]
        while len(chosen)<12:
            error=1-np.max(basis[:,2,:]@basis[chosen,2,:].T,axis=1)
            benefit=counts*error
            next_view=int(np.argmax(benefit))
            if benefit[next_view]<max(1.,len(batch)*.00055):break
            chosen.append(next_view)
        for n,k in enumerate(chosen):
            coords=points@basis[k].T
            low,high=coords.min(axis=0),coords.max(axis=0)
            half=np.maximum((high-low)*.5,1)
            # Two transparent texels around the silhouette prevent bilinear bleed.
            length=512 if n==0 and max(half[:2])>330 else (320 if n==0 else 192)
            pixels=np.maximum(12,np.rint(half[:2]/max(half[:2])*(length-4)).astype(int))+4
            half[:2]*=pixels/(pixels-4)
            views.append({'id':len(views)+1,'mesh':mesh_id,'basis':basis[k].tolist(),
                          'center':((low+high)*.5).tolist(),'half':half.tolist(),'size':pixels.tolist()})
    (folder/'views.json').write_text(json.dumps(views,separators=(',',':')))
    print(len(models),'mesh types and',len(views),'canopy views')


def atlas(surface,assets):
    folder=surface/'foliage'; target=assets/'canopies'
    target.mkdir(exist_ok=True)
    views=json.loads((folder/'views.json').read_text())
    # Bin shelves by height so assets use compact, bounded worker bitmaps.
    sheets=[];sprites=[None]*(len(views)+1)
    side=1536
    for view in sorted(views,key=lambda v:-v['size'][1]):
        w,h=view['size']
        for page,(sheet,shelves) in enumerate(sheets):
            shelf=next((s for s in shelves if s[1]>=h+2 and s[2]+w+2<=side),None)
            if shelf is None and shelves[-1][0]+shelves[-1][1]+h+2<=side:
                shelf=[shelves[-1][0]+shelves[-1][1],h+2,0];shelves.append(shelf)
            if shelf is not None:break
        else:
            page=len(sheets);sheet=Image.new('RGBA',(side,side));shelf=[0,h+2,0];sheets.append((sheet,[shelf]))
        x,y=shelf[2]+1,shelf[0]+1;shelf[2]+=w+2
        id=view['id']
        img=Image.frombytes('RGBA',(w,h),(folder/f'view-{id}.rgba').read_bytes())
        if not img.getbbox():raise ValueError(f'Empty foliage silhouette {id}')
        sheet.paste(img,(x,y));sprites[id]=[page,x,y,w,h]
    for i,(sheet,shelves) in enumerate(sheets):
        bottom=shelves[-1][0]+shelves[-1][1]
        sheet.crop((0,0,side,bottom)).save(target/f'{i}.webp',quality=89,method=4)
    (assets/'canopies.json').write_text(json.dumps(sprites,separators=(',',':')))
    print(len(views),'sprites in',len(sheets),'sheets')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['select','plan','atlas']);parser.add_argument('surface',type=Path)
    parser.add_argument('assets',type=Path,nargs='?');args=parser.parse_args()
    if args.action=='select':select(args.surface)
    elif args.action=='plan':plan(args.surface)
    else:atlas(args.surface,args.assets)
