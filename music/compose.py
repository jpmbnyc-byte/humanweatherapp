import numpy as np, subprocess, os, sys, json
from scipy.signal import fftconvolve, butter, sosfilt
from functools import lru_cache
SR=44100; LEN=200.0; S='/tmp/smp/'
@lru_cache(None)
def smp(inst,m):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{S}{inst}/{m}.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(r,np.float32).copy()
    on=np.argmax(np.abs(x)>0.004*np.abs(x).max()); x=x[max(0,on-60):]
    return x/ (np.sqrt(np.mean(x[:SR]**2))*7+1e-6)
RNGE={'electric_piano_1':(36,96),'acoustic_bass':(26,59),'trumpet':(52,81),'french_horn':(40,77),'flute':(60,91),'vibraphone':(53,89),'acoustic_guitar_nylon':(40,79),'string_ensemble_1':(36,85),'choir_aahs':(45,79)}
lp=lambda x,f,o=2: sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0).astype(np.float32)
hp=lambda x,f,o=2: sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0).astype(np.float32)
class Bus:
    def __init__(s): s.b=np.zeros((int(LEN*SR)+SR*6,2),np.float32)
    def add(s,x,t,vol,pan=0.):
        i=int(t*SR); 
        if i<0 or i>=len(s.b): return
        n=min(len(x),len(s.b)-i); a=(pan+1)*np.pi/4
        s.b[i:i+n,0]+=x[:n]*vol*np.cos(a)*1.41; s.b[i:i+n,1]+=x[:n]*vol*np.sin(a)*1.41
def note(inst,m,dur,rel=0.35,att=0.0):
    lo,hi=RNGE[inst]
    while m<lo:m+=12
    while m>hi:m-=12
    x=smp(inst,m); n=min(len(x),int((dur+rel)*SR)); x=x[:n].copy(); r=min(n,int(rel*SR)); x[n-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
    if att: a=min(n,int(att*SR)); x[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2
    return x
def voice(inst,m,dur,rng,vib=0.0022,att=0.09,cut=1900,breath=0.012):
    """a held wind note: looped body, late vibrato, air pushed through it"""
    lo,hi=RNGE[inst]
    while m<lo:m+=12
    while m>hi:m-=12
    x=smp(inst,m); body=x[int(.35*SR):int(2.0*SR)]; f=int(.35*SR)
    need=int((dur+.5)*SR*1.02); y=x[:int(2.0*SR)].copy()
    w=np.linspace(0,np.pi/2,f)
    while len(y)<need:
        t=y[-f:]*np.cos(w)+body[:f]*np.sin(w); y=np.concatenate([y[:-f],t,body[f:]])
    n=int((dur+.4)*SR); tt=np.arange(n)/SR
    dep=vib*np.clip((tt-.45)/.9,0,1); ph=np.arange(n)+np.cumsum(0*tt)+dep*SR/(2*np.pi*5.1)*np.sin(2*np.pi*5.1*tt)
    y=np.interp(ph,np.arange(len(y)),y).astype(np.float32)
    swell=.72+.28*np.sin(np.pi*np.clip(tt/max(dur,.2),0,1)); e=np.ones(n); a=int(att*SR); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; r=int(.4*SR); e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
    air=hp(rng.standard_normal(n).astype(np.float32),900)*breath
    return lp(y+air,cut)*e.astype(np.float32)*swell.astype(np.float32)
def pad(ms,dur,rng,cut,att=2.2,rel=3.):
    n=int((dur+rel)*SR); t=np.arange(n)/SR; o=np.zeros((n,2),np.float32)
    for m in ms:
        f=440*2**((m-69)/12)
        for c in (0,1):
            for d in (-.0016,.0019):
                ff=f*(1+d*(1 if c else -1)); p=rng.uniform(0,6.28,6)
                for k in range(1,7):
                    if ff*k>cut*2.2: break
                    o[:,c]+=np.sin(2*np.pi*ff*k*t+p[k-1]).astype(np.float32)*(1/k**1.7)/(1+(ff*k/cut)**4)
    e=np.minimum(1,t/att); e=np.sin(e*np.pi/2)**2*np.where(t>dur,np.cos(np.clip((t-dur)/rel,0,1)*np.pi/2)**2,1)
    return o*e[:,None].astype(np.float32)*(.8+.2*np.sin(2*np.pi*.07*t+rng.uniform(0,6)))[:,None].astype(np.float32)/len(ms)
Q={'maj9':[0,4,7,11,14],'m9':[0,3,7,10,14],'m11':[0,3,7,10,17],'13sus':[0,5,10,14,21],'13':[0,4,10,14,21],'7b9':[0,4,10,13,19],'m6':[0,3,7,9,14],'maj7#11':[0,4,7,11,18]}
SC={'maj9':[0,2,4,7,9,11],'m9':[0,2,3,5,7,10],'m11':[0,2,3,5,7,10],'13sus':[0,2,5,7,9,10],'13':[0,2,4,7,9,10],'7b9':[0,1,4,5,7,10],'m6':[0,2,3,5,7,9],'maj7#11':[0,2,4,6,7,11]}
A={'clear':[(0,'maj9'),(9,'m11'),(5,'maj9'),(7,'13sus')],'restless':[(2,'m9'),(7,'13'),(4,'m9'),(9,'m9')],'heavy':[(9,'m9'),(5,'maj9'),(2,'m9'),(4,'7b9')]}
B={'clear':[(5,'maj9'),(4,'m9'),(2,'m9'),(7,'13sus')],'restless':[(5,'maj9'),(5,'m6'),(0,'maj9'),(9,'7b9')],'heavy':[(2,'m9'),(9,'m9'),(5,'maj7#11'),(4,'7b9')]}
ROOM={ # key (major tonic), beats a minute, lead, lead low/high, keys, drums, brightness, seed
 'first':(62,60,'flute',(67,84),'electric_piano_1',0,2600,11),
 'high':(65,80,'vibraphone',(65,84),'electric_piano_1',1,3000,23),
 'lamp':(61,70,'trumpet',(58,75),'electric_piano_1',.7,2000,37),
 'night':(66,54,'french_horn',(54,70),'vibraphone',0,1500,53)}
def voicing(root,q,prev):
    best=None; tones=[(root+i)%12 for i in Q[q][1:]]
    for base in range(50,60):
        v=[]; m=base
        for pc in tones:
            while m%12!=pc: m+=1
            v.append(m); m+=2
        if v[-1]>77 or any(b-a<2 for a,b in zip(v,v[1:])): continue
        c=sum(abs(a-b) for a,b in zip(v,prev)) if prev else abs(np.mean(v)-61)*4
        c+=abs(np.mean(v)-62)*.6
        if best is None or c<best[0]: best=(c,v)
    if best is None:
        v=[]; m=52
        for pc in sorted(tones,key=lambda p:(p-52)%12): 
            while m%12!=pc:m+=1
            v.append(m); m+=1
        return v
    return best[1]
def melody(form,key,rng,lo,hi,sparse):
    """two-bar phrases that answer each other, leaning notes that fall home"""
    out=[]; rhy=[[(0,1.5),(1.5,.5),(2,2),(4,3)],[(0,2),(2,1),(3,1),(4,3.5)],[(.5,1),(1.5,1),(2.5,1.5),(4,3)],[(0,3),(3,1),(4,3.5)]]
    motif=[rng.integers(0,4),rng.integers(0,4)]; cont=[[0,1,2,1],[2,1,0,-1],[0,2,1,0],[1,2,3,1]]
    cur=(lo+hi)//2; nphr=len(form)//2
    for p in range(nphr):
        sec=form[2*p][2]; k=p%4
        if sec=='intro' or sec=='out': continue
        if k==3 and sec!='B': continue
        if sparse and k in(1,): continue
        r=rhy[motif[(p//4)%2] if k<2 else (motif[0]+k)%4]; ct=cont[(motif[1]+(k==1))%4]; lift=5 if sec=='B' else 0; peak=(sec=='B' and k==2)
        for j,(b,d) in enumerate(r):
            if sparse and len(r)>3 and j==1: continue
            root,q,_=form[2*p+(b>=4)]; rr=(key+root); sc=sorted(x for x in range(lo,hi+1) if (x-rr)%12 in SC[q]); ch=[x for x in sc if (x-rr)%12 in [i%12 for i in Q[q][1:]]]
            strong=b in(0,2,4); tgt=cur+ct[j%4]*2+(lift if j==0 else 0)+(4 if peak and j==len(r)-1 else 0); tgt=np.clip(tgt,lo+2,hi-1)
            pool=ch if strong else sc; m=min(pool,key=lambda x:abs(x-tgt)+(6 if x==cur and j else 0)+(4 if abs(x-cur)>9 else 0))
            if j==len(r)-1 and not peak:
                up=[x for x in sc if 0<x-m<=2]
                if up and rng.random()<.6: out.append((2*p*4+b,1.0,up[0])); out.append((2*p*4+b+1,d-1,m)); cur=m; continue
            out.append((2*p*4+b,d,m)); cur=m
        cur=int(np.clip(cur,(lo+hi)//2-4,(lo+hi)//2+4))
    return out
def ir(rng,sec,dark):
    n=int(sec*SR); t=np.arange(n)/SR; x=rng.standard_normal((n,2)).astype(np.float32)*np.exp(-t*6.2/sec)[:,None].astype(np.float32); x[:int(.018*SR)]=0; x=lp(hp(x,180),dark); return x/np.sqrt((x**2).sum(0)).max()
def make(room,w):
    key,bpm,lead,(lo,hi),keys,drm,cut,seed=ROOM[room]; rng=np.random.default_rng(seed*100+{'clear':1,'restless':2,'heavy':3}[w])
    if w=='heavy': bpm*=.86; cut*=.72; lo-=5; hi-=5; drm=0; lead={'flute':'french_horn','vibraphone':'trumpet','trumpet':'french_horn','french_horn':'french_horn'}[lead]
    if w=='restless': bpm*=1.06; drm=max(drm,.45 if room!='night' else 0)
    if room=='night' and w=='clear': lead='flute'; lo,hi=66,80
    spb=60/bpm; bar=4*spb; nb=int((LEN-9)//bar); nb-=nb%4
    # intro, A, A, B, A ... and an ending that thins out
    secs=['intro']+[('A','A','B')[i%3] for i in range(nb//4-2)]+['out']; form=[]
    for s in secs:
        for c in (B if s=='B' else A)[w]: form.append((*c,s))
    start=1.2+(LEN-9-nb*bar)*.3; T=lambda b:start+b*spb
    P,K,BS,L,D=Bus(),Bus(),Bus(),Bus(),Bus(); prev=None
    for i,(root,q,s) in enumerate(form):
        r=key+root; v=voicing(r%12,q,prev); prev=v; t=T(i*4); low=(r%12)+36; low-=12 if low>43 else 0
        P.b[int(t*SR)-0:][:0]; x=pad([low+12]+v[:4],bar,rng,cut*.55); a=int(max(0,t-.8)*SR); n=min(len(x),len(P.b)-a); P.b[a:a+n]+=x[:n]*(.24 if w!='heavy' else .3)
        thin=s in('intro','out'); hum=lambda:rng.normal(0,.008)
        # keys: rolled chord, then a soft answer
        vel=.62 if thin else .8
        for j,m in enumerate(v): K.add(lp(note(keys,m,bar*.92,.8),cut*1.25),t+j*.028+abs(hum()),vel*.5*(1.06-.07*j),-.35+.2*j)
        if not thin and w!='heavy':
            b=2.5 if room in('high','lamp') else 3
            for j,m in enumerate(v[1:]): K.add(lp(note(keys,m,spb*1.1,.5),cut),t+b*spb+j*.02+abs(hum()),.27,.3-.2*j)
        if w=='restless':
            frac=i/len(form); step=.5 if frac<.6 else 1.; seq=[v[0],v[2],v[1],v[3] if len(v)>3 else v[0]+12]
            for j,b in enumerate(np.arange(0,4,step)):
                if rng.random()<.12+.5*max(0,frac-.45): continue
                K.add(note('acoustic_guitar_nylon',seq[j%4]+12,spb*.6,.4),t+b*spb+hum(),(.3-.13*frac)*(1 if j%2==0 else .75),.45*np.sin(j*1.3))
        # bass
        if not(s=='intro' and i<2):
            bl=low+12 if low<33 else low; BS.add(note('acoustic_bass',bl,bar*.62 if w!='restless' else spb*1.8,.4),t+hum(),.95 if not thin else .7)
            if not thin and w!='heavy' and room!='night': BS.add(note('acoustic_bass',bl+7 if bl+7<=52 else bl-5,spb*1.1,.3),t+(2.5 if room in('high','lamp') else 3)*spb+hum(),.55)
        # soft beat
        if drm and not thin and not(s=='A' and i<8):
            sw=.09*spb
            for b in (0,2.5): 
                n=int(.28*SR); tt=np.arange(n)/SR; D.add((np.sin(2*np.pi*(47*tt+9*(1-np.exp(-tt*26))/26*6))*np.exp(-tt*15)).astype(np.float32),t+b*spb,.5*drm*(1 if b==0 else .7))
            for b in (1,3):
                n=int(.24*SR); tt=np.arange(n)/SR; D.add(lp(hp(rng.standard_normal(n).astype(np.float32),900),4200)*(np.minimum(1,tt/.012)*np.exp(-tt*17)).astype(np.float32),t+b*spb+.012,.17*drm,.1)
            for k in range(8):
                n=int(.07*SR); tt=np.arange(n)/SR; D.add(hp(rng.standard_normal(n).astype(np.float32),6000)*np.exp(-tt*70).astype(np.float32),t+k*.5*spb+(sw if k%2 else 0)+hum()*.5,(.05 if k%2 else .032)*drm,-.3)
    for b,d,m in melody(form,key,rng,lo,hi,w=='heavy'):
        if lead=='vibraphone':
            L.add(lp(note(lead,m,max(d*spb,1.4),1.),4200),T(b)+rng.normal(0,.01),.5,.12)
        else: L.add(voice(lead,m,d*spb*.96,rng,cut=2300 if lead=='trumpet' else 2600 if lead=='flute' else 1600,att=.12 if w=='heavy' else .08,breath=.02 if lead!='flute' else .014),T(b)+rng.normal(.015,.012),{'trumpet':.42,'french_horn':.55,'flute':.36}[lead],.1)
    # the room around it
    t=np.arange(len(K.b))/SR; tr=.11*np.sin(2*np.pi*(1.7 if room!='night' else .5)*t); K.b[:,0]*=1+tr; K.b[:,1]*=1-tr
    BS.b=lp(BS.b,900); dry=P.b*.9+K.b+BS.b*.85+L.b+D.b
    wet=P.b*.35+K.b*.6+L.b*1.0+D.b*.18
    R=ir(rng,{'first':4.2,'high':2.4,'lamp':2.9,'night':5.2}[room],{'first':4200,'high':4600,'lamp':3300,'night':2700}[room]); wv=np.stack([fftconvolve(wet[:,c],R[:,c])[:len(dry)] for c in(0,1)],1).astype(np.float32)
    mix=hp(dry+wv*{'first':.36,'high':.2,'lamp':.27,'night':.42}[room],32)
    if room in('high','lamp'): # a little tape
        ph=np.arange(len(mix))+18*np.sin(2*np.pi*.45*t)+4*np.sin(2*np.pi*3.1*t); mix=np.stack([np.interp(ph,np.arange(len(mix)),mix[:,c]) for c in(0,1)],1).astype(np.float32)
        hiss=lp(hp(rng.standard_normal(mix.shape).astype(np.float32),1500),6500)*.0022; cr=np.zeros(len(mix),np.float32); idx=rng.integers(0,len(mix),int(LEN*2.2)); cr[idx]=rng.normal(0,.05,len(idx)); mix+=hiss+lp(hp(cr,1200),5200)[:,None]
    mix=lp(mix,{'first':11000,'high':9000,'lamp':7500,'night':7000}[room],1); mix=mix[:int(LEN*SR)]
    n=len(mix); f=int(1.5*SR); mix[:f]*=(np.linspace(0,1,f)**1.5)[:,None]; g=int(9*SR); mix[-g:]*=(np.cos(np.linspace(0,np.pi/2,g))**2)[:,None]
    # level: gentle glue, then the same loudness everywhere
    e=lp(np.abs(mix).max(1),4,1); th=np.percentile(e,70); gain=np.where(e>th,(th/np.maximum(e,1e-6))**.45,1).astype(np.float32); mix*=gain[:,None]
    mix*=10**(-19.5/20)/np.sqrt(np.mean(mix**2)); mix=np.tanh(mix*1.05)/1.05; pk=np.abs(mix).max(); mix*=min(1,.84/pk)
    os.makedirs('/tmp/out',exist_ok=True); o=f'/tmp/out/{room}-{w}'
    p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a','96k','-joint_stereo','1','-metadata','artist=Human Weather',o+'.mp3'],input=mix.astype(np.float32).tobytes(),capture_output=True)
    print(room,w,'bars',nb,'bpm',round(bpm,1),'peak',round(float(np.abs(mix).max()),2),p.stderr.decode()[:200],flush=True)
if __name__=='__main__':
    for a in sys.argv[1:]: make(*a.split('-'))
