# 代码合成音效：音高对齐配乐的 E 羽调五声（E G A B D）
import numpy as np, wave, os
SR=44100; OUT=os.path.join(os.path.dirname(__file__),'..','public','sfx')
rng=np.random.default_rng(7)
N={'E2':82.41,'B2':123.47,'E3':164.81,'G3':196.0,'A3':220.0,'B3':246.94,'D4':293.66,'E4':329.63,'G4':392.0,'A4':440.0,'B4':493.88,'E5':659.26}
def t(d): return np.arange(int(SR*d))/SR
def env(n,a,d): x=np.arange(n)/SR; return np.minimum(1,x/max(a,1e-4))*np.exp(-x/d)
def lp(x,c):
  a=np.exp(-2*np.pi*c/SR); y=np.zeros_like(x); s=0.
  for i,v in enumerate(x): s=(1-a)*v+a*s; y[i]=s
  return y
def hp(x,c): return x-lp(x,c)
def save(name,x,st=None):
  x=x/ (np.abs(x).max()+1e-9)*0.9
  L=x if st is None else x*(1-st); R=x if st is None else x*st
  if st is None: L=R=x
  d=(np.stack([L,R],1)*32767).astype(np.int16)
  with wave.open(os.path.join(OUT,name+'.wav'),'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes())
  print(name, round(len(x)/SR,2),'s')
# 编钟：非谐和分音，敲击感
def bell(f,d=3.5):
  x=t(d); y=0
  for r,a,dc in [(1,1,1.6),(2.0,.5,1.0),(2.76,.35,.7),(5.4,.2,.3),(8.9,.12,.15)]:
    y=y+a*np.sin(2*np.pi*f*r*x)*np.exp(-x/(dc*d/3.5))
  y+=0.3*np.sin(2*np.pi*f*0.5*x)*np.exp(-x/1.2)
  return y*np.minimum(1,x/0.002)
# 古琴拨弦：Karplus-Strong
def qin(f,d=2.5):
  n=int(SR*d); p=int(SR/f); buf=rng.uniform(-1,1,p); buf=lp(buf,2500); y=np.zeros(n)
  for i in range(n):
    y[i]=buf[i%p]; buf[i%p]=0.996*0.5*(buf[i%p]+buf[(i+1)%p])
  return y*np.minimum(1,np.arange(n)/SR/0.003)
# 堂鼓：低频下滑正弦+皮面噪声
def drum(f=70,d=1.2):
  x=t(d); ph=2*np.pi*np.cumsum(f*(1+1.5*np.exp(-x/0.03)))/SR
  return np.sin(ph)*np.exp(-x/0.35)+0.3*lp(rng.standard_normal(len(x)),1200)*np.exp(-x/0.04)
# 点火：低频轰 + 噪声上扬
def ignite(d=1.6):
  x=t(d); nz=rng.standard_normal(len(x))
  sw=lp(nz,300)*np.minimum(1,x/0.08)*np.exp(-x/0.5)*3
  cr=np.zeros(len(x))
  for k in rng.integers(int(SR*0.05),len(x)-200,40): cr[k:k+80]+=rng.standard_normal(80)*np.exp(-np.arange(80)/12)*rng.uniform(.2,1)
  return sw+0.5*hp(cr,2000)+0.6*drum(55,1.6)[:len(x)]
# 蒸汽喷发：高通噪声，快起慢收
def steam(d=2.0):
  x=t(d); nz=hp(rng.standard_normal(len(x)),2500)
  return nz*np.minimum(1,x/0.03)*np.exp(-x/0.6)
# 沸腾气泡：一串上滑的短正弦
def bubbles(d=2.0,n=30):
  y=np.zeros(int(SR*d))
  for _ in range(n):
    s=int(rng.uniform(0,d-0.1)*SR); f=rng.uniform(300,900); L=int(SR*0.05); xx=np.arange(L)/SR
    y[s:s+L]+=np.sin(2*np.pi*np.cumsum(f*(1+xx*30))/SR)*np.exp(-xx/0.012)*rng.uniform(.3,1)
  return y*np.minimum(1,np.arange(len(y))/SR/0.3)
# 光扫：带通噪声扫频
def whoosh(d=1.0):
  x=t(d); nz=rng.standard_normal(len(x)); y=np.zeros_like(nz); c=np.linspace(400,5000,len(x)); s1=s2=0.
  for i,v in enumerate(nz):
    a=np.exp(-2*np.pi*c[i]/SR); s1=(1-a)*v+a*s1; s2=(1-a)*s1+a*s2; y[i]=s1-s2
  return y*np.sin(np.pi*x/d)**2
save('bell_E4',bell(N['E4']))
save('bell_B3',bell(N['B3']))
save('bell_E3_low',bell(N['E3'],5))
for k in ['E4','G4','A4','B4','D4','E5']: save('qin_'+k,qin(N[k]))
save('drum',drum())
save('ignite',ignite())
save('steam',steam())
save('bubbles',bubbles())
save('whoosh',whoosh())
