#!/usr/bin/env python3
"""Generate independent CSPICE holdouts from official unchanged kernels; offline.
python build-triton-orientation-holdouts-v266.py pck00011.tpc naif0012.tls
Requires spiceypy 8.0.0 / CSPICE N0067, exact SHA 3dff7b1.../678e32...
"""
import sys,json,hashlib
from pathlib import Path
from datetime import datetime,timezone,timedelta
import numpy as np
import spiceypy as sp
for file,expected in zip(sys.argv[1:],['3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1','678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b']):
 assert hashlib.sha256(Path(file).read_bytes()).hexdigest()==expected
 sp.furnsh(file)
start=datetime.fromtimestamp(1798243200,timezone.utc);end=datetime.fromtimestamp(1800057600,timezone.utc)
offsets=[0,23456,354321,987654,1475001,int((end-start).total_seconds())]
# Source sphere local XYZ -> body IAU XYZ. ECLIPJ2000 XYZ -> game XYZ.
S=np.array([[-1,0,0],[0,0,1],[0,1,0]]);G=np.array([[1,0,0],[0,0,1],[0,-1,0]])
rows=[]
for t in offsets:
 d=start+timedelta(seconds=t);et=sp.str2et(d.strftime('%Y-%m-%d %H:%M:%S')+' UTC')
 m=G@sp.pxform('IAU_TRITON','ECLIPJ2000',et)@S
 rows.append({'epochMs':int(d.timestamp()*1000),'utc':d.isoformat(),'et':et,'columns':m.T.tolist()})
print(json.dumps({'source':'CSPICE '+sp.tkvrsn('TOOLKIT'),'pckSha256':hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest(),'lskSha256':hashlib.sha256(Path(sys.argv[2]).read_bytes()).hexdigest(),'holdouts':rows},indent=2))
