import base64,datetime as D,hashlib,json,math,pathlib,re,struct,sys,time,urllib.parse as U,urllib.request as R
base=pathlib.Path(sys.argv[1])/'assets/astronomy'; work=pathlib.Path(sys.argv[2]); raw=work/'raw'; raw.mkdir(parents=True,exist_ok=True)
start=D.datetime(2027,1,2,tzinfo=D.timezone.utc); end=D.datetime(2027,1,16,tzinfo=D.timezone.utc); jd=lambda d:d.timestamp()/86400+2440587.5+69.184/86400
startMs=int(start.timestamp()*1000);endMs=int(end.timestamp()*1000);seconds=int((end-start).total_seconds()); normalize=lambda s:' '.join(s.split()); sha=lambda b:hashlib.sha256(b).hexdigest(); groups=[('centers',176),('mars-moons',180),('galilean',181),('outer-moons',182),('uranian',184),('small-bodies',183)]; result={};holdouts={};seen=[]
for group,version in groups:
 oldPath=base/f'horizons-{group}-20261226-v{version}.mjs';old=json.loads(re.search(r'export default (.*);',oldPath.read_text(),re.S).group(1));priorPath=base/f'horizons-{group}-20261226-provenance.json';prior=json.loads(priorPath.read_text());assert old['endMs']==startMs and old['utcToTdbApproxSec']==69.184
 ext={k:v for k,v in old.items() if k not in ('bodies','holdoutMetrics','count','startUTC','endUTC','startMs','endMs')};ext.update(startUTC=start.isoformat(),endUTC=end.isoformat(),startMs=startMs,endMs=endMs,bodies={},holdoutMetrics={});products={};holdouts[group]={}
 if 'nodeSeconds' in old: ext['count']=seconds//old['nodeSeconds']+1
 for name,body in old['bodies'].items():
  seen.append(name);dt=body.get('nodeSeconds',old.get('nodeSeconds'));assert dt and seconds%dt==0; half=dt//2;N=seconds//half+1;assert N%2==1
  params=dict(U.parse_qsl(U.urlparse(prior['products'][name]['query']).query));params.pop('TLIST',None);params.pop('TLIST_TYPE',None);params.update(START_TIME=f"'JD{jd(start):.12f}'",STOP_TIME=f"'JD{jd(end):.12f}'",STEP_SIZE=f"'{half//60} m'");url='https://ssd.jpl.nasa.gov/api/horizons.api?'+U.urlencode(params); assert half%60==0 and params['REF_PLANE']=="'ECLIPTIC'" and params['VEC_CORR']=="'NONE'" and params['OUT_UNITS']=="'KM-S'"
  cache=raw/f'{group}-{name}.txt'
  if cache.exists():data=cache.read_bytes()
  else:
   req=R.Request(url,headers={'User-Agent':'XHorizon-WanderingThroughSpace/0.10.55.41 (+https://www.xhorizon.site/contactus)'})
   with R.urlopen(req,timeout=60) as response: data=response.read(2_000_001)
   assert len(data)<=2_000_000;cache.write_bytes(data);time.sleep(1.5)
  text=data.decode();assert re.search(r'API VERSION: 1\.2\b',text) and '$$SOE' in text and '$$EOE' in text
  header=text.split('$$SOE')[0];field=lambda k:normalize(re.search(re.escape(k)+r'\s*:\s*([^\n]+)',header).group(1));target=field('Target body name');centre=field('Center body name');assert target==normalize(body['kernel']) and centre==normalize(body['center']),(name,'kernel changed',target,centre)
  assert field('Output units')=='KM-S' and field('Output type')=='GEOMETRIC cartesian states' and field('Output format')=='2 (position and velocity)' and field('Reference frame')=='Ecliptic of J2000.0' and field('Center-site name')=='BODY CENTER'
  rows=[[float(a[0])]+[float(x) for x in a[2:8]] for a in (l.split(',') for l in text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines())];assert len(rows)==N and all(len(r)==7 and all(map(math.isfinite,r)) for r in rows) and max(abs(r[0]-(jd(start)+i*half/86400))*86400 for i,r in enumerate(rows))<.002
  samples=[r[1:] for r in rows[::2]];mid=[r[1:4] for r in rows[1::2]];prev=body['nodes'][-1] if 'nodes' in body else list(struct.unpack('<6d',base64.b64decode(body['nodesB64'])[-48:]));seam=math.dist(prev[:3],samples[0][:3]);vseam=math.dist(prev[3:],samples[0][3:]);tol=.002*math.hypot(*prev[3:])+.0001;assert seam<=tol and vseam<.00001,(name,'seam',seam,tol,vseam)
  errs=[]
  for i,p in enumerate(mid):
   a,b=samples[i:i+2];q=[.5*a[k]+.125*dt*a[k+3]+.5*b[k]-.125*dt*b[k+3] for k in range(3)];errs.append(math.dist(q,p))
  maximum=max(errs);limit=max(3*old['holdoutMetrics'][name]['max3dKm'],.001,tol);assert maximum<=limit,(name,'midpoint',maximum,limit)
  new={k:v for k,v in body.items() if k not in ('nodes','nodesB64','bytes','count','nodeSHA256','nodesSHA256','sha256')};samplebytes=struct.pack('<'+str(len(samples)*6)+'d',*(x for r in samples for x in r));new.update(count=len(samples)) if 'count' in body else None
  if 'nodes' in body:new['nodes']=samples
  else:new.update(nodesB64=base64.b64encode(samplebytes).decode(),bytes=len(samplebytes),sha256=sha(samplebytes))
  ext['bodies'][name]=new;ext['holdoutMetrics'][name]=dict(count=len(errs),max3dKm=maximum,rms3dKm=math.sqrt(sum(x*x for x in errs)/len(errs)));products[name]=dict(query=url,sourceTarget=target,sourceCenter=centre,rawSHA256=sha(data),oldAssetSHA256=sha(oldPath.read_bytes()),seamPositionKm=seam,seamVelocityKmS=vseam,seamToleranceKm=tol,midpointLimitKm=limit,sampleCount=len(samples));holdouts[group][name]=mid
  print(name,'source nodes',len(samples),'midpoint max km',maximum,'seam km',seam,flush=True)
 result[group]=(ext,products)
assert len(seen)==len(set(seen))==30 and len(result)==6
out=work/'generated';out.mkdir(exist_ok=True)
for group,(ext,products) in result.items():
 stem=f'horizons-{group}-20270102-v207';data=('// Bounded geometric source extension; old source cache unchanged.\nexport default '+json.dumps(ext,separators=(',',':'))+';\n').encode();(out/f'{stem}.mjs').write_bytes(data);manifest={k:v for k,v in ext.items() if k!='bodies'};manifest.update(products=products,assetSHA256=sha(data),limitations=['Jan 2 through Jan 16 2027 inclusive, UTC labels approximate TDB +69.184s; no extrapolation.','Independent Horizons half-node midpoint rows excluded from retained nodes; tested deviations are not absolute uncertainty.','Same source targets, centers, frame and kernels verified at seam. Existing prior cache unchanged; no real navigation or browser API access.']);(out/f'{stem}-provenance.json').write_text(json.dumps(manifest,indent=2)+'\n')
(work/'holdouts-v207.json').write_text(json.dumps(dict(startMs=startMs,endMs=endMs,midpoints=holdouts),separators=(',',':'))+'\n');print('Complete 30 bodies; six packs generated; no old data rewritten.')
