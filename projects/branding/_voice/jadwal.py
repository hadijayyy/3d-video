# Builds _shared/timeline.js from the plan below and checks every subtitle cue and voice overlap.   python _voice/jadwal.py
# s(t) takes the small trims off, so every later time stays in step.
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=json.load(open(ROOT + '/_voice/wav/dur.json')); TX={l['id']:l['text'] for l in json.load(open(ROOT + '/_voice/lines.json'))}
def s(t): return round(t-(.2 if t>=8.9 else 0)-(.1 if t>=9.6 else 0)-(.25 if t>=78.3 else 0),2)
L=[('k1',.33,.02,3.0),('n1a',3.1,3.0,5.55),('n1b',5.65,5.55,8.22),('n1c',9.75,9.65,12.15),('n1d',12.3,12.2,15.3),('n2a',16.15,16.05,17.85),('n2b',17.95,17.85,20.3),('n2c',20.6,20.5,23.5),('n2d',23.65,23.55,25.4),
('n3a',25.75,25.6,29.0),('n3b',29.1,29.0,32.65),('n3c',32.8,32.65,34.5),('n4a',34.6,34.5,38.2),('n4b',38.3,38.2,41.1),('n4c',41.3,41.2,44.9),('n5a',45.55,45.45,49.1),('n5b',49.2,49.1,52.8),
('n6a',53.3,53.2,56.3),('n6b',56.4,56.3,58.1),('n6c',58.15,58.1,59.9),('n6d',59.95,59.9,61.9),('n6e',62.0,61.9,63.75),('n7a',64.4,64.3,67.2),('n7b',67.3,67.2,70.2),('n7c',70.25,70.2,72.3),('n7d',72.35,72.3,74.1),
('n8a',78.6,78.4,82.0),('n8b',82.1,82.0,84.5),('k2',85.0,84.8,87.8),('f1',87.92,87.8,None)]
SH=[('h1',0),('h2',3.0),('h3',7.75),('rw',8.95),('d1',9.65),('d2',12.2),('m1',16.05),('m2',20.5),('m3',23.55),('b1',25.6),('b2',29.0),('b3',32.7),('s1',34.5),('s2',38.2),('s3',41.2),('s5',45.45),('w1',53.2),('w2',56.25),('w3',59.88),('w4',61.95),('t1',64.3),('t3',72.25),('t4',76.15),('c1',78.4),('e1',84.78),('e2',87.8)]
T=dict(slam=.22,teks=3.12,teks2=3.72,teksOff=7.75,rw=8.95,buzz=11.1,chat1=12.32,chat2=13.28,hilang=18.35,bisa=21.88,jemur=23.9,kilat=[26.0,26.35,26.7,27.15,27.6],mikir=29.4,siapa=31.2,nol=32.85,satu=34.6,jatuh=39.72,naik=41.25,muncul1=43.8,balik=49.1,dua=53.3,jago=54.0,pos1=57.45,pos2=59.8,pos3=62.0,muncul2=62.65,tiga=64.4,tigaOff=67.2,bosen0=70.2,bosen1=71.0,minggu=[[64.3,1],[66.3,2],[67.4,3],[68.3,4],[69.2,8],[70.1,12]],beo=73.6,beo2=75.05,muncul3=76.4,meterOff=78.4,kartu=78.45,isi1=82.2,isi2=83.2,slam2=85.0,teman=87.92,nengok=89.05)
f=lambda v: [s(x) if not isinstance(x,list) else [s(x[0]),x[1]] for x in v] if isinstance(v,list) else s(v)
T={k:f(v) for k,v in T.items()}
q=lambda x:json.dumps(x,ensure_ascii=False); rows=[]; prev=0; bad=0
for i,t,a,b in L:
    t,a=s(t),s(a); b=s(b) if b else 89.95; need=max(1.8,D[i]+.6)
    if b-a<need-1e-6 or a<prev-1e-6 or t<a: bad+=1; print('CHECK',i,t,a,b,'need',round(need,2),'prev',prev)
    prev=b; w=", wav: 'k1'" if i=='k2' else ''; rows.append(f"  {{ id: '{i}', t: {t:.2f}, cue: [{a:.2f}, {b:.2f}], text: {q(TX[i])}{w} }},")
for (i,t,_,_),(j,u,_,_) in zip(L,L[1:]):
    if s(t)+D[i]>s(u)-.05: bad+=1; print('VOICE',i,j,round(s(t)+D[i],2),s(u))
js='''// Shared timeline for "Klien Antre, Gak Ada yang Nawar" (personal branding): one source of truth for voice, subtitles, picture and sound.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 90.00;
// t = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
%s
];
export const EXTRA = [{ id: 'beo', t: %.2f }, { id: 'beo2', t: %.2f, wav: 'beo' }];
// shots (hard cuts)
export const SHOTS = [
%s
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings); minggu = [time, week number]
export const T = { %s };
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
const at = (type, ...ts) => ts.map(t => ({ t, type }));
export const EVENTS = [
  ...at('slam', T.slam, T.slam2), ...at('kamera', 3.0), ...at('kucing', %.2f), ...at('rewind', T.rw), ...at('buzz', T.buzz), ...at('chat', T.chat1, T.chat2), ...at('hilang', T.hilang), ...at('lewat', T.hilang + 1.2), ...at('jempol', T.bisa), ...at('jemur', T.jemur),
  ...at('kilat', ...T.kilat), ...at('mikir', T.mikir), ...at('siapa', T.siapa), ...at('nol', T.nol), ...at('tag', T.satu, T.dua, T.pos1, T.pos2, T.pos3, T.tiga), ...at('jatuh', T.jatuh + .32), ...at('naik', T.naik), ...at('muncul', T.muncul1, T.muncul2, T.muncul3),
  ...at('balik', T.balik), ...at('gambar', %.2f), ...at('minggu', ...T.minggu.slice(1).map(m => m[0])), ...at('bosen', T.bosen0), ...at('sorak', T.muncul3 + .45), ...at('kartu', T.kartu), ...at('nengok', T.nengok),
  ...[...LINES, ...EXTRA].map(L => ({ t: L.t, type: 'voice', id: L.wav || L.id })),
];
'''%('\n'.join(rows),T['beo'],T['beo2'],'\n'.join('  '+' '.join(f"{{ id: '{i}', t0: {s(t)} }}," for i,t in SH[k:k+9]) for k in range(0,len(SH),9)),', '.join(f'{k}: {json.dumps(v)}' for k,v in T.items()),s(7.95),s(60.1))
open(ROOT + '/_shared/timeline.js','w').write(js); print('bad',bad,'e2',s(87.8),'nengok',T['nengok'],'c1',s(78.4),s(84.78))
