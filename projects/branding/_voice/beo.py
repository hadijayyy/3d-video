"""Parrot: take 5, smaller throat (resample 1.32) + a light 52 Hz rattle.   VOX=<folder> python beo.py"""
import os
import numpy as np, soundfile as sf, librosa
V=os.environ['VOX']; y,sr=sf.read(f'{V}/br/beo/takes/beo_5.wav'); y=y if y.ndim==1 else y.mean(1)
r=np.sqrt(np.convolve(y**2,np.ones(480)/480,'same')); w=np.where(r>r.max()*.03)[0]; y=y[max(0,w[0]-900):w[-1]+2500]
x=librosa.resample(y,orig_sr=int(sr*1.32),target_sr=sr); t=np.arange(len(x))/sr; x=x*(1+.22*np.sign(np.sin(2*np.pi*52*t)))  # smaller throat + a light rattle
x=np.tanh(x/np.abs(x).max()*1.6); sf.write(f'{V}/br/beo.wav',x,sr); print(len(x)/sr)
