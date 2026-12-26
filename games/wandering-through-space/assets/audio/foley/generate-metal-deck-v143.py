"""Original non-musical procedural foley, X HORIZON / ASTRA.
A damped, inharmonic metal deck impact with boot rubber noise and short
two-stage heel/toe transients. No external samples, melody, rhythm track,
speech or real spacecraft sound measurement; source event spacing is
for compact independent one-shots, never played as a song/loop.
"""
from pathlib import Path
import numpy as np, scipy.signal as sig, subprocess, json, hashlib, tempfile, wave
R=48000; centers=np.array([.30,1.10,1.90,2.70,3.50,4.30]); total=4.85
rng=np.random.default_rng(14320261226); out=np.zeros(round(R*total),np.float64)
def band(n,lo,hi):return sig.sosfilt(sig.butter(2,[lo,hi],btype='bandpass',fs=R,output='sos'),rng.normal(0,1,n))
def imp(t,delay,weight,pitch):
    u=t-delay; v=np.maximum(u,0); env=(1-np.exp(-v/.0025))*np.exp(-v/.055)*(u>=0)
    thud=band(len(t),42,190)*env*.75
    click=band(len(t),750,3400)*(1-np.exp(-v/.00065))*np.exp(-v/.018)*(u>=0)*.20
    metal=np.zeros(len(t))
    # Inharmonic, quickly damped deck ring only, no arranged sequence of notes.
    for f,decay,g in [(112,.055,.26),(247,.042,.19),(389,.047,.13),(637,.026,.09),(1123,.019,.07),(2050,.012,.04)]:
        metal+=np.sin(2*np.pi*f*pitch*v+rng.uniform(0,2*np.pi))*np.exp(-v/decay)*(1-np.exp(-v/.0015))*(u>=0)*g
    return weight*(thud+click+metal)
for i,c in enumerate(centers):
    n=round(.41*R);t=np.arange(n)/R;pitch=1+rng.uniform(-.05,.05)
    a=imp(t,.06,rng.uniform(.86,1),pitch)+imp(t,rng.uniform(.115,.155),rng.uniform(.22,.42),pitch*.97)
    # brief boot tread rub, quieter than impact, no sustained tones
    u=np.maximum(t-.13,0);a+=band(n,240,1200)*np.exp(-u/.045)*(1-np.exp(-u/.008))*(t>=.13)*.09
    a=sig.sosfilt(sig.butter(2,34,btype='highpass',fs=R,output='sos'),a)
    a*=np.minimum(1,np.arange(n)/(R*.012))*np.minimum(1,(n-1-np.arange(n))/(R*.045))
    peak=max(np.max(np.abs(a)),1e-12);a*=.38/peak*rng.uniform(.80,1.0)
    start=round((c-.06)*R);out[start:start+n]+=a
file=Path(__file__).with_name('metal-deck-contact-v143.ogg')
with tempfile.NamedTemporaryFile(suffix='.wav') as f:
    with wave.open(f.name,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes(np.int16(np.clip(out,-1,1)*32760).tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',f.name,'-c:a','libvorbis','-q:a','4','-map_metadata','-1',str(file)],check=True)
decoded=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-f','f32le','-ac','1','-ar',str(R),'pipe:']),np.float32)
info={'file':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'bytes':file.stat().st_size,'durationSeconds':len(decoded)/R,'sampleRate':R,'peakDbfs':float(20*np.log10(np.max(np.abs(decoded)))),'clipped':int(np.sum(np.abs(decoded)>=1)),'eventCentersSeconds':centers.tolist(),'clipDurationSeconds':.40,'clipStartBeforeCenterSeconds':.06}
Path(__file__).with_name('verification-v143.json').write_text(json.dumps(info,indent=2)+'\n')
print(info)
