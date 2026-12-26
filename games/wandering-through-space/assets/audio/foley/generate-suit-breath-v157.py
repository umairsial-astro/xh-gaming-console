"""Original procedural non-musical suit breathing, no external sample or recording.
This is a game artistic close-mic breath approximation, not a medical/helmet model.
"""
import numpy as np
from scipy import signal
import subprocess, pathlib, hashlib, json, math
p=pathlib.Path(__file__).resolve().parent
sr=48000; rng=np.random.default_rng(0x157A)
cycles=[(1.21,.18,1.71,.43),(1.27,.20,1.77,.40),(1.16,.21,1.69,.43),(1.24,.17,1.75,.45)]
n=sum(round(sum(c)*sr) for c in cycles)
def filtered(lo,hi):
    raw=signal.sosfilt(signal.butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'),rng.normal(size=n))
    return raw/(np.std(raw)+1e-12)
def smooth_mod():
    raw=signal.sosfilt(signal.butter(2,3.0,btype='lowpass',fs=sr,output='sos'),rng.normal(size=n))
    return np.clip(raw/(np.std(raw)+1e-12),-2.5,2.5)
# Uneven turbulent flow with broad, unpitched resonances. Distinct close inhalation
# and softer lower exhalation, deliberately no regulator clacks, doors or impacts.
inh=.64*filtered(320,1950)+.26*filtered(920,2600)+.22*filtered(140,570)
exh=.61*filtered(170,970)+.30*filtered(500,1530)+.12*filtered(1000,2300)
inh*=1+.085*smooth_mod();exh*=1+.075*smooth_mod()
x=np.zeros(n,dtype=np.float64);cursor=0
segments=[]
for i,(a,gap,b,rest) in enumerate(cycles):
    aN,gN,bN,rN=map(lambda t:round(t*sr),(a,gap,b,rest));u=np.linspace(0,1,aN,endpoint=False);v=np.linspace(0,1,bN,endpoint=False)
    # Raised sine^2 boundary has zero slope; slight asymmetry avoids mechanical repetition.
    ai=np.sin(np.pi*u)**1.45*(.88+.18*u)
    eo=np.sin(np.pi*v)**1.55*(1.10-.34*v)
    x[cursor:cursor+aN]=inh[cursor:cursor+aN]*ai*(1+.065*math.sin(i*1.9))
    segments.append({'type':'inhale','start_s':cursor/sr,'duration_s':aN/sr})
    cursor+=aN+gN
    x[cursor:cursor+bN]=exh[cursor:cursor+bN]*eo*(.73+.045*math.cos(i*1.7))
    segments.append({'type':'exhale','start_s':cursor/sr,'duration_s':bN/sr})
    cursor+=bN+rN
x=signal.sosfilt(signal.butter(2,[95,2700],fs=sr,btype='bandpass',output='sos'),x)
# Soft saturation protects transient peaks while preserving breath texture.
x=np.tanh(x*.77);x*=.045/max(1e-9,np.sqrt(np.mean(x*x)))
x=np.clip(x,-.25,.25).astype('<f4');x[:round(.012*sr)]*=np.linspace(0,1,round(.012*sr));x[-round(.035*sr):]*=np.linspace(1,0,round(.035*sr))
out=p/'suit-breath-v157.ogg'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-c:a','libvorbis','-q:a','3',str(out)],input=x.tobytes(),check=True)
def metrics(path):
    y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ac','1','-ar',str(sr),'pipe:1']),dtype='<f4').astype(float)
    db=lambda v:float(20*np.log10(max(v,1e-12)))
    rms=np.sqrt(np.mean(y*y));win=480;ys=y[:len(y)//win*win].reshape(-1,win);env=np.sqrt(np.mean(ys*ys,axis=1));sl=np.abs(np.diff(env));centroid=[]
    f,power=signal.welch(y,fs=sr,nperseg=2048)
    return {'seconds':len(y)/sr,'samples':len(y),'peak_dBFS':db(np.max(np.abs(y))),'rms_dBFS':db(rms),'crest_dB':db(np.max(np.abs(y))/max(rms,1e-12)),'clipped_samples':int(np.sum(np.abs(y)>=1)),'seam_step_dBFS':db(abs(y[0]-y[-1])),'max_10ms_rms_step_dBFS':db(np.max(sl)),'p99_10ms_rms_step_dBFS':db(np.quantile(sl,.99)),'spectral_centroid_Hz':float(np.sum(f*power)/sum(power)),'sha256':hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest(),'bytes':pathlib.Path(path).stat().st_size}
report={'generated':metrics(out),'segments':segments,'breaths_per_loop':len(cycles),'originals':{}}
for old in ['suit-breath-calm','suit-breath-exertion']:
    source=p.parent/'loops'/f'{old}.ogg'
    if source.exists():report['originals'][old]=metrics(source)
(p/'verification-breath-v157.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
