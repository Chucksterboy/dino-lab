"""Project visible, dry-land natural features using the specific mesh referenced by each instance."""
import argparse
import json
import re
from pathlib import Path

import numpy as np
import cv2

SPAN = 1228800
CELLS = 16
ROLES = {'grass':0, 'shrub':4, 'fern':5, 'palm':6, 'tree':7, 'conifer':8}
PLACEMENT = np.dtype([('mesh','<u2'),('v','<f4',(10,))])
FEATURE = np.dtype([('x','<u2'),('y','<u2'),('role','u1'),('width','u1'),('height','u1'),('angle','u1'),('view','<u2')])
TRUNK = np.dtype([('x','<u2'),('y','<u2'),('species','u1')])


def sharpening_tree(name):
    # The patch names redwoods, kapoks and the largest acacia. Exclude similarly
    # named ground cover and keep only the elder acacia, the tallest growth stage.
    if re.fullmatch(r'SM_Redwood_(?:Sapling|Juvenile|SubAdult|Adult|Elder)_0[12]', name):
        return 1
    if re.fullmatch(r'SM_Kapok_(?:Juvenile|Adult|Elder)_[12]', name):
        return 2
    if name == 'SM_AcaciaKoa_Elder':
        return 3
    return 0


def category(name):
    name=name.lower()
    if re.search('collision|occlud|invisible|blocking|proxy|hlod|decal|trigger|reflection|billboard',name):return None
    if re.search('log|fallen|branch|cypress_knee|mangrove_base|stump',name):return None
    if re.search('grass|reed|bulrush|papyrus|cattail|eelgrass',name) and not re.search('tree|acacia',name):return 'grass'
    if re.search('palm|banana',name):return 'palm'
    if re.search('redwood|conifer|araucaria|cypress',name) and not re.search('knee|herb|root',name):return 'conifer'
    if re.search('tree|acacia|eucalyptus|symphonia|kapok|banyan|cedar|fig_|mangrove',name) and not re.search('root|trunk|deadend',name):return 'tree'
    if re.search('fern|elephantear|ceriman|cycad|calathea',name):return 'fern'
    if re.search('bush|shrub|sprout|plant|flower|berry|shroom|ginger|heliconia|lillies|leafycover',name):return 'shrub'
    return None


def rotation(q):
    x,y,z,w=(q / np.linalg.norm(q,axis=1)[:,None]).T
    return np.stack((1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),
                    2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),
                    2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)),axis=1).reshape(-1,3,3)


def sample(field, xy):
    u,v=np.clip((xy.T+SPAN/2)/150,0,8190.999)
    x,y=u.astype(int),v.astype(int)
    dx,dy=u-x,v-y
    return (1-dy)*((1-dx)*field[y,x]+dx*field[y,x+1])+dy*((1-dx)*field[y+1,x]+dx*field[y+1,x+1])


def main(source, dest):
    plant_views={}
    for view in json.loads((source/'foliage'/'views.json').read_text()):
        plant_views.setdefault(view['mesh'],[]).append(view)
    catalog=json.loads((source/'catalog.json').read_text())
    rows=np.fromfile(source/'world.bin',PLACEMENT)
    roles=np.array([ROLES.get(category(m['name']),-1) if m and not m['human'] else -1 for m in catalog])
    tree_types=np.array([sharpening_tree(m['name']) if m else 0 for m in catalog])
    trunks=[]
    rows=rows[roles[rows['mesh']]>=0]
    origins=np.asarray([m['origin'] if m else [0,0,0] for m in catalog],dtype=float)
    extents=np.asarray([m['extent'] if m else [0,0,0] for m in catalog],dtype=float)
    ground=np.load(source/'ground-cm.npy',mmap_mode='r')
    rock_folder=source/'geology-raster'
    rock_top=ground.copy()
    for tile in json.loads((rock_folder/'tiles.json').read_text()):
        x,y=tile%128*64,tile//128*64
        heights=np.fromfile(rock_folder/f'{tile}.heights','<f4').reshape(64,64)
        np.maximum(rock_top[y:y+64,x:x+64],heights,out=rock_top[y:y+64,x:x+64])
    dry=np.load(source/'dry-clearance-cm.npy',mmap_mode='r')
    # Distance to the nearest wet terrain sample, in the same grid as the placement.
    # A dry trunk alone does not guarantee a crown that fits on a narrow bank.
    bank=np.load(source/'bank-cm.npy',mmap_mode='r')
    shore_distance=cv2.distanceTransform((bank>0).astype('uint8'),cv2.DIST_L2,5)
    adjusted=omitted=0
    packed=[]
    boxes=[]
    rejected_water=rejected_buried=0
    for start in range(0,len(rows),80000):
        batch=rows[start:start+80000]
        ids=batch['mesh']
        v=batch['v'].astype(float)
        rot=rotation(v[:,3:7])
        scale=v[:,7:10]
        half=abs(scale)*extents[ids]
        center=v[:,:3]+np.einsum('nij,nj->ni',rot,origins[ids]*scale)
        land=sample(dry,center[:,:2])>0
        crown=center[:,2]+np.sum(abs(rot[:,2,:])*half,axis=1)
        exposed=crown>=sample(rock_top,center[:,:2])-2
        rejected_water+=np.count_nonzero(~land)
        rejected_buried+=np.count_nonzero(land & ~exposed)
        keep=land & exposed & np.all(abs(center[:,:2])<SPAN/2,axis=1)
        ids,rot,half,center=ids[keep],rot[keep],half[keep],center[keep]
        yaw=np.arctan2(rot[:,1,0],rot[:,0,0])
        c,s=np.cos(yaw)[:,None],np.sin(yaw)[:,None]
        widths=np.sum(abs(c*rot[:,0,:]+s*rot[:,1,:])*half,axis=1)
        heights=np.sum(abs(-s*rot[:,0,:]+c*rot[:,1,:])*half,axis=1)
        v,scale=v[keep],scale[keep]
        view_ids=np.zeros(len(ids),dtype='<u2')
        for mesh in np.unique(ids[(roles[ids]>=4) & (roles[ids]<=8)]):
            match=ids==mesh
            views=plant_views[mesh]
            basis=np.array([view['basis'] for view in views])
            up=rot[match,2,:]/np.maximum(abs(scale[match]),1e-8)
            choice=np.argmax(up@basis[:,2,:].T,axis=1)
            selected=basis[choice]
            mid=np.array([view['center'] for view in views])[choice]
            pivot=np.einsum('ni,nij->nj',mid,selected)*scale[match]
            center[match]=v[match,:3]+np.einsum('nij,nj->ni',rot[match],pivot)
            right=np.einsum('nij,nj->ni',rot[match],selected[:,0,:]*scale[match])
            down=np.einsum('nij,nj->ni',rot[match],selected[:,1,:]*scale[match])
            theta=np.arctan2(right[:,1],right[:,0])
            footprint=np.array([view['half'] for view in views])[choice]
            widths[match]=footprint[:,0]*np.hypot(right[:,0],right[:,1])
            heights[match]=footprint[:,1]*abs(np.cos(theta)*down[:,1]-np.sin(theta)*down[:,0])
            yaw[match]=theta
            view_ids[match]=np.array([view['id'] for view in views])[choice]
        uv=(center[:,:2]+SPAN/2)*(CELLS/SPAN)
        cell=np.floor(uv).astype(int)
        out=np.empty(len(ids),FEATURE)
        out['x'],out['y']=np.clip(np.rint((uv-cell)*65535),0,65535).T
        out['role']=roles[ids]
        out['view']=view_ids
        for field,r in [('width',widths),('height',heights)]:
            out[field]=np.clip(np.rint(np.log2(np.maximum(2,r))*16),1,255)
        out['angle']=np.rint(yaw*128/np.pi).astype('uint8')
        # A sub-centimetre coordinate rounding at a shoreline can put a dry anchor back in water.
        encoded_xy=(cell+np.column_stack((out['x'],out['y']))/65535)*(SPAN/CELLS)-SPAN/2
        dry_after_rounding=(sample(dry,encoded_xy)>0) & np.all((cell>=0) & (cell<CELLS),axis=1)
        # Retain the stem position and the aspect of the overhead projection. Pull
        # the canopy in slightly at the bank, skipping it if most would be cut away.
        margin=sample(shore_distance,encoded_xy)*150-95
        radius=2.**(np.maximum(out['width'],out['height'])/16.)
        fit=margin/radius
        omit=(fit<.56) | (sample(bank,encoded_xy)<=0)
        trim=~omit & (fit<1)
        correction=np.floor(16*np.log2(fit[trim])).astype(int)
        for field in ['width','height']:
            out[field][trim]=np.maximum(1,out[field][trim]+correction)
        adjusted+=np.count_nonzero(trim)
        omitted+=np.count_nonzero(omit & dry_after_rounding)
        dry_after_rounding &= ~omit
        rejected_water+=np.count_nonzero(~dry_after_rounding & ~omit)
        packed.append(out[dry_after_rounding])
        boxes.append((cell[:,0]+CELLS*cell[:,1])[dry_after_rounding])

        # The trunk is at the placement pivot, which can be several metres from
        # the centre of a tilted canopy. Keep the marker on dry land as well.
        candidates=dry_after_rounding & (tree_types[ids]>0)
        xy=v[candidates,:2]
        if len(xy):
            points=np.empty(len(xy),TRUNK)
            encoded=np.rint((xy+SPAN/2)*(65535/SPAN)).clip(0,65535)
            points['x'],points['y']=encoded.T
            points['species']=tree_types[ids[candidates]]
            valid=(sample(dry,xy)>0) & (sample(dry,encoded*(SPAN/65535)-SPAN/2)>0)
            trunks.append(points[valid])

    features=np.concatenate(packed)
    tiles=np.concatenate(boxes)
    order=np.lexsort((features['role'],tiles))
    keys=tiles[order]
    folder=dest/'detail'
    folder.mkdir(parents=True,exist_ok=True)
    unique=np.unique(keys)
    for i in unique:
        first,last=np.searchsorted(keys,[i,i+1])
        features[order[first:last]].tofile(folder/f'{i%CELLS}-{i//CELLS}.bin')
    largest=int(max(features['width'].max(),features['height'].max()))
    counts={k:int(np.count_nonzero(features['role']==v)) for k,v in ROLES.items()}
    manifest={'build':27525491,'terrainSections':1024,'terrainSampleMetres':1.5,'types':counts,
              'maxFeatureReachCm':int(np.ceil(1.415 * 2**(largest/16))),
              'detailTiles':unique.tolist()}
    (dest/'survey.json').write_text(json.dumps(manifest,separators=(',',':')))
    # Sorted by X for fast bounds queries during pans.
    points=np.unique(np.concatenate(trunks))
    points.tofile(dest/'sharpening.bin')
    print('Potential sharpening trees by species:',np.bincount(points['species'])[1:])
    print(f'{len(features)} dry-land features. Trimmed {adjusted} shoreline crowns and omitted {omitted} clipped plants, {rejected_water} wet and {rejected_buried} buried. Maximum reach {manifest["maxFeatureReachCm"]} cm.')


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('surface',type=Path)
    cli.add_argument('destination',type=Path)
    args=cli.parse_args()
    main(args.surface,args.destination)
