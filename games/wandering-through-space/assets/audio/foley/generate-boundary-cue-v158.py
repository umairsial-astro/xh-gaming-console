"""Original short non-musical game interface proximity alert; not a real avionics alarm."""
import numpy as np, pathlib, subprocess, json, hashlib
p=pathlib.Path(__file__).resolve().parent;sr=48000;length=.78
a=np.zeros(round(sr*length),dtype=float)
for start,dur in [(.07,.21),(.40,.21)]:
 n=round(dur*sr);t=np.arange(n)/sr;fade=max(1,round(sr*.026));env=np.ones(n);env[:fade]=np.sin(np.linspace(0,np.pi/2,fade))**2;env[-fade:]=np.cos(np.linspace(0,np.pi/2,fade))**2
 # Identical pulses, no melody, harsh transient, speech or existing alarm sample.
 a[round(start*sr):round(start*sr)+n]=.14*env*(np.sin(2*np.pi*580*t)+.12*np.sin(2*np.pi*1160*t))
out=p/'atmosphere-boundary-cue-v158.ogg'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(sr),'-i','pipe:0','-c:a','libvorbis','-q:a','3',str(out)],input=a.astype('<f4').tobytes(),check=True)
y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(out),'-f','f32le','-ar',str(sr),'-ac','1','pipe:1']),dtype='<f4')
report={'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'samples':len(y),'duration_seconds':len(y)/sr,'peak_dBFS':float(20*np.log10(np.max(np.abs(y)))),'clipped_samples':int(np.sum(np.abs(y)>=1))}
(p/'verification-boundary-v158.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
