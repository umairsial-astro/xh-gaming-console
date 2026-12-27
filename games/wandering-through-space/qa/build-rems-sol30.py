"""Reproducible audit of NASA PDS MODRDR/ADR Sol 30; never reconstruct a missing sample.
Input exact original data/labels in ../source. Output historical read-only summary.
"""
from pathlib import Path
import csv, hashlib, json, re, statistics, xml.etree.ElementTree as ET
d=Path(__file__).resolve().parents[1]
source=d/'source'
out=d/'assets/planetary/mars/rems/sol30-summary.json'
base='https://atmos.nmsu.edu/PDS/data/PDS4/msl_rems_bundle/data_calibrated/SOL_00001_00089/SOL00030/'
expected={
 'PA.TAB':('RME_400109702RMD00300000000_______PA.TAB','1e49daea8aa73ed160f8462e8881bab47a58cbe7adddfe917d1fb905298dcf0f',9446196),
 'ADR.TAB':('RME_400109702ADR00300000000_______P9.TAB','ab351db4ee330cc7d429758f48efc9052ba490e264aa5425c9e9a9d3a4cc8cb4',3859888),
 'PA.xml':('RME_400109702RMD00300000000_______PA.xml','6d932ed9b0786592b6fe935aff715c4ff2cc069163ac5581dace5e7a2ffd355e',None),
 'ADR.xml':('RME_400109702ADR00300000000_______P9.xml','f3dcb8e626b4806f5bb3914971a4790fb8a114a2c7fa1dd8352aba80ff07480c',None),
}
provenance={}
for f,(name,sha,nbytes) in expected.items():
 raw=(source/f).read_bytes()
 assert hashlib.sha256(raw).hexdigest()==sha and (nbytes is None or nbytes==len(raw))
 provenance[f]={'file':name,'url':base+name,'sha256':sha,'bytes':len(raw)}
def label(name):
 root=ET.parse(source/name).getroot()
 for e in root.iter():e.tag=e.tag.split('}')[-1]
 return root,{f.findtext('name'):f for f in root.findall('.//Field_Character')}
pa,paf=label('PA.xml');adr,adf=label('ADR.xml')
assert paf['AMBIENT_TEMP'].findtext('unit')=='KELVIN' and paf['PRESSURE'].findtext('unit')=='PASCAL' and paf['PRESSURE_UNCERTAINTY'].findtext('unit')=='PASCAL'
assert paf['AMBIENT_TEMP'].findtext('description')=='Estimated ambient air temperature'
assert int(paf['AMBIENT_TEMP'].findtext('field_number'))==16 and int(paf['AMBIENT_TEMP_CONFIDENCE_LEVEL'].findtext('field_number'))==17
assert int(paf['PRESSURE'].findtext('field_number'))==38 and int(paf['PS_CONFIDENCE_LEVEL'].findtext('field_number'))==40
rows=list(csv.reader(open(source/'PA.TAB'),skipinitialspace=True))
arows=list(csv.reader(open(source/'ADR.TAB'),skipinitialspace=True))
assert len(rows)==25393 and all(len(r)==40 for r in rows)
assert len(arows)==25394 and len(arows[0])==4 and all(len(r)==16 for r in arows[1:])
assert all(r[:3]==a[:3] for r,a in zip(rows,arows[1:]))
assert all(int(a[0])<int(b[0]) for a,b in zip(rows,rows[1:]))
coords={tuple(float(x) for x in a[5:8]) for a in arows[1:]}; assert coords=={(-43.86,-67.2,-1.74)} and all(float(a[8])==0 for a in arows[1:])
assert [pa.findtext('.//start_date_time'),pa.findtext('.//stop_date_time')]==[adr.findtext('.//start_date_time'),adr.findtext('.//stop_date_time')]
def stats(a):
 if not a:return {'count':0,'median':None,'min':None,'max':None}
 return {'count':len(a),'median':round(statistics.median(a),3),'min':min(a),'max':max(a)}
bins=[]
for hour in range(24):
 records=[r for r in rows if int(r[1][6:8])==hour]
 assert all(re.fullmatch(r'00030M\d{2}:\d{2}:\d{2}\.\d{3}',r[1]) for r in records)
 # 111XX1111 means all known bits good, wind speed/direction explicitly unknown.
 temps=[float(r[15]) for r in records if r[16].strip()=='111XX1111' and float(r[15])>0]
 # 11 means oscillator 2 and no shadow effect. This is not a count of good bits.
 pressures=[float(r[37]) for r in records if r[39].strip()=='11' and r[36].strip()=='2H' and float(r[37])>0 and float(r[38])>0]
 uncertainty={float(r[38]) for r in records if r[39].strip()=='11' and r[36].strip()=='2H' and float(r[37])>0 and float(r[38])>0}
 assert uncertainty=={2.7}
 bins.append({'hourLMST':hour,'records':len(records),'ambientK':stats(temps),'pressurePa':stats(pressures)})
assert sum(b['ambientK']['count'] for b in bins)==7545 and sum(b['pressurePa']['count'] for b in bins)==24133
assert sum(b['records'] for b in bins)==25393
obj={
 'schema':'xh-gale-rems-sol30-v1','sol':30,'historical':True,'live':False,
 'title':'Curiosity REMS · Gale crater · Sol 30',
 'credit':'Javier Gómez-Elvira / Curiosity REMS team, Centro de Astrobiología (INTA-CSIC), NASA Mars Science Laboratory / NASA PDS Atmospheres Node',
 'doi':'https://doi.org/10.17189/vwva-ms24','collection':'urn:nasa:pds:msl_rems:data_calibrated::1.0',
 'directory':base,
 'utcStart':pa.findtext('.//start_date_time'),'utcStop':pa.findtext('.//stop_date_time'),
 'lmstStart':rows[0][1],'lmstStop':rows[-1][1],'cadence':'Up to one sample per second in observation windows, not continuous; LMST is a 24-hour clock over one Martian sol.',
 'position':{'frame':'MSL_TOPO (landing-relative north/west/outward normal)','xNorthM':-43.86,'yWestM':-67.2,'zUpM':-1.74,'matchedGeometryRows':25393,'roverVelocityMPerHour':0,'stationary':True},
 'counts':{'totalRecords':25393,'ambientAccepted':7545,'pressureAccepted':24133,'ambientDisplayedBins':sum(b['ambientK']['count']>=30 for b in bins),'pressureDisplayedBins':sum(b['pressurePa']['count']>=30 for b in bins)},
 'selection':{'ambientField':'AMBIENT_TEMP','ambientUnit':'K','ambientCode':'111XX1111','ambientFlags':'Retain exact code 111XX1111 (known electronics, power, shadow flags favorable; wind speed/direction X unknown; operational-range indicator <5 K and reliability). Not an independent error estimate.',
 'pressureField':'PRESSURE','pressureUnit':'Pa','pressureCode':'11','pressureConfig':'2H','pressureFlags':'Oscillator 2, high resolution, no shadow effect; positive finite pressure and reported positive uncertainty.',
 'pressureReportedAbsoluteAccuracyPa':2.7,'displayMinValidSamples':30,'window':'Each bin is observed records within [hour,hour+1) LMST, not a continuous hourly mean. Medians are independently computed for each field; counts and gaps differ. No interpolation.',
 'limitations':'Rover point/site observations only; not player coordinates, no climatology/live forecast, no inferred wind/entry effects; no data feed to physics. Ambient air estimate distinct from ground brightness temperature.'},
 'sourceProducts':provenance,'bins':bins}
out.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
print('rows',len(rows),'temperature',obj['counts']['ambientAccepted'],'pressure',obj['counts']['pressureAccepted'],'display bins',obj['counts']['ambientDisplayedBins'],obj['counts']['pressureDisplayedBins'],'summary bytes',out.stat().st_size)
