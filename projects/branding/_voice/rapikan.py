"""Final lines: shorten long pauses inside a line (> .27 s), set one level, write wav/<id>.wav + wav/dur.json, print where the speech sits.
VOX=<folder with br/…> python rapikan.py"""
import json, numpy as np, soundfile as sf, os, sys
V=os.environ['VOX']; MAX=.27; D={}
src={l['id']:f"{V}/br/cut/{l['id'][:2]}/{l['id']}.wav" for l in json.load(open('lines.json')) if l['id'][0]=='n'}
src.update(k1=f'{V}/br/k/takes/ibuB_0.wav',k2=f'{V}/br/k/takes/ibuB_0.wav',f1=f'{V}/br/k/takes/temanA_0.wav')
if os.path.exists(f'{V}/br/beo.wav'): src['beo']=f'{V}/br/beo.wav'
for i,p in src.items():
    y,sr=sf.read(p); y=y if y.ndim==1 else y.mean(1); h=int(.01*sr); r=np.sqrt(np.convolve(y**2,np.ones(480)/480,'same')); on=r>r.max()*10**(-36/20); w=np.where(on)[0]; a,b=max(0,w[0]-int(.03*sr)),min(len(y),w[-1]+int(.09*sr)); y=y[a:b].copy(); on=on[a:b]
    out=[]; k=0; saved=0; idx=np.where(on)[0]; gaps=[(idx[j],idx[j+1]) for j in np.where(np.diff(idx)>int(MAX*sr))[0]]
    for g0,g1 in gaps:
        cut=(g1-g0)-int(MAX*sr); m=(g0+g1)//2; c0,c1=m-cut//2,m-cut//2+cut; f=int(.008*sr); s=y[k:c0].copy(); s[-f:]*=np.linspace(1,0,f); y[c1:c1+f]*=np.linspace(0,1,f); out.append(s); k=c1; saved+=cut
    out.append(y[k:]); x=np.concatenate(out); m=int(.006*sr); x[:m]*=np.linspace(0,1,m); x[-3*m:]*=np.linspace(1,0,3*m); x=x*.1/np.sqrt(np.mean(x[np.abs(x)>.01]**2)+1e-12); sf.write(f'wav/{i}.wav',x,sr); D[i]=round(len(x)/sr,3)
    r=np.sqrt(np.convolve(x**2,np.ones(480)/480,'same'))>.0126*1.2; q=np.where(r)[0]; br=[0]+list(np.where(np.diff(q)>int(.1*sr))[0]+1)+[len(q)]; print(i,D[i],f'(-{saved/sr:.2f})',' '.join(f'{q[br[j]]/sr:.2f}-{q[br[j+1]-1]/sr:.2f}' for j in range(len(br)-1)))
json.dump(D,open('wav/dur.json','w'),indent=1); print('total',sum(D.values()))
