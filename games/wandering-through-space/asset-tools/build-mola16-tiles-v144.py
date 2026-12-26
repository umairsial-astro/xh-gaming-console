"""Build exact NASA MOLA16 signed metre source tiles from PDS3 MEGT90N000EB.
No downloads, no source edits, no resampling. Longitude reindex 0..360 to -180..180.
15 degree source-interior cells plus one source pixel halo, wrapping longitude
and clamping pole source rows; signed row deltas, little-endian, zlib deflate."""
import argparse, pathlib,numpy as np,hashlib,zlib,json,struct
p=argparse.ArgumentParser();p.add_argument('img');p.add_argument('out');a=p.parse_args()
root=pathlib.Path(a.out);root.mkdir(parents=True,exist_ok=True);raw=pathlib.Path(a.img).read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
assert len(raw)==33177600 and sha(raw)=='d18d9b9ab8c5516d02e157dd2cde0f1d0d160c21940e953ba22391269a545e7b'
src=np.frombuffer(raw,dtype='>i2').reshape(2880,5760).astype(np.int16);data=np.roll(src,-2880,axis=1)
records={};total=0
for row in range(12):
 ys=np.clip(np.arange(row*240-1,row*240+241),0,2879)
 for col in range(24):
  xs=np.mod(np.arange(col*240-1,col*240+241),5760)
  tile=data[np.ix_(ys,xs)].astype(np.int32)
  delta=np.empty_like(tile);delta[:,0]=tile[:,0];delta[:,1:]=np.diff(tile,axis=1)
  assert delta.min()>=-32768 and delta.max()<=32767
  decoded=struct.pack('<4sBBHH',b'M16T',row,col,242,242)+delta.astype('<i2').tobytes()
  packed=zlib.compress(decoded,9);name=f'r{row:02d}-c{col:02d}.bin';(root/name).write_bytes(packed)
  records[f'{row}:{col}']={'file':name,'bytes':len(packed),'sha256':sha(packed),'rangeM':[int(tile.min()),int(tile.max())]};total+=len(packed)
manifest={'id':'NASA-MGS-MOLA-MEGDR16-v144','product':'MEGT90N000EB.IMG','source':'https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.img','label':'https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.lbl','catalog':'https://pds-geosciences.wustl.edu/missions/mgs/megdr.html','credit':'NASA MGS MOLA Science Team / David E. Smith (GSFC) / NASA PDS Geosciences Node','sourceSha256':sha(raw),'reindexedSignedLE_SHA256':sha(data.astype('<i2').tobytes()),'sourceRangeM':[int(data.min()),int(data.max())],'sourceGrid':[5760,2880],'sourceBytes':len(raw),'nativeDegrees':.0625,'sourcePostingM':3705,'referenceRadiusM':3396190,'gridLonBounds':[-180,180],'latBounds':[-90,90],'tileRows':12,'tileCols':24,'interiorPx':240,'haloPx':1,'tileDegrees':15,'encoding':'zlib deflate, M16T header (row:uint8,col:uint8,height:uint16LE,width:uint16LE), signed int16 row deltas in metres, reset each row. Exact source cells; one-pixel longitude wrap and pole-clamped latitude halo.','notes':'PDS IAU2000 planetocentric east-longitude areoid-relative GMM3 median topography; empty bins interpolated in the source. Game uses its existing source-reference sphere for chart spacing and DEM interpolation. No new measured detail. Source PDS label records ~55% equatorial bins with samples. Longitude reindexed only.','poleRingMeansM':{'north':float(data[0].mean()),'south':float(data[-1].mean())},'totalTileBytes':total,'tiles':records}
(root/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(root/'index.mjs').write_text('export default '+json.dumps(manifest,separators=(',',':'))+';\n')
print('source range',manifest['sourceRangeM'],'tile count',len(records),'compressed total',total,'source SHA',manifest['sourceSha256'],'reindexed SHA',manifest['reindexedSignedLE_SHA256'])
