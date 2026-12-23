#!/usr/bin/env node
// node render.mjs stills [t t …] [--shot name,name] [--entry test.js]   -> build/sheet.jpg
// node render.mjs render [--workers 3] [--resume] [--from s --to s]     -> build/video.mp4 (no sound; audio.py mixes)
// Dependencies live in ~/.cache/vinyl-toy (three, esbuild, playwright-core, world-atlas, topojson-client, @fontsource/{archivo-black,inter,kanit,dela-gothic-one}).
import { execFileSync, spawn } from 'child_process'; import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const P = path.dirname(fileURLToPath(import.meta.url)), LIB = path.join(P, '..', 'thai-fandom'), SHARED = ['host', 'chef', 'fan1', 'fan2', 'fan3', 'fan4'], DEPS = process.env.VT_DEPS || path.join(os.homedir(), '.cache', 'vinyl-toy'), req = createRequire(path.join(DEPS, 'x.js')), OUT = path.join(P, 'build'), f = (...a) => path.join(OUT, ...a);
const argv = process.argv.slice(2), cmd = argv.shift(), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv.splice(i, 2)[1] }, flag = n => { const i = argv.indexOf('--' + n); return i < 0 ? false : !!argv.splice(i, 1) };
const entry = opt('entry', 'shots.js'), only = opt('shot'), workers = +opt('workers', 3), resume = flag('resume'), from = +opt('from', 0), to = +opt('to', 1e9), fsz = +opt('w', 400), cols = +opt('cols', 6);
fs.mkdirSync(OUT, { recursive: true }); const sh = (c, a) => execFileSync(c, a, { stdio: ['ignore', 'inherit', 'inherit'] });
const chars = [...SHARED, ...fs.readdirSync(path.join(P, 'characters')).filter(x => x.endsWith('.json')).map(x => x.slice(0, -5))];
for (const c of chars) { const src = path.join(SHARED.includes(c) ? LIB : P, 'characters', c + '.json'), o = f(c + '.json'), sc = path.join(LIB, 'sculpt.py'); if (!fs.existsSync(o) || Math.max(fs.statSync(src).mtimeMs, fs.statSync(sc).mtimeMs) > fs.statSync(o).mtimeMs) sh('python3', [sc, src, OUT]) }
const j = (n, d) => { if (!fs.existsSync(f(n))) fs.writeFileSync(f(n), d); return f(n) };
fs.writeFileSync(f('chars.json'), JSON.stringify(chars));
req('esbuild').buildSync({ entryPoints: [path.join(LIB, 'engine.js')], bundle: true, minify: true, format: 'esm', outfile: f('bundle.js'), nodePaths: [path.join(DEPS, 'node_modules')], logLevel: 'warning', loader: { '.json': 'json' },
  alias: { 'project-shots': path.join(P, entry), 'project-chars': f('chars.json'), 'project-words': j('words.json', '[]'), 'project-mouth': j('mouth.json', '[]'), 'project-timings': j('timings.json', '{"duration":60,"beats":[]}'), 'vinyl-toy': path.join(LIB, 'engine.js') } });
const FF = (p, n) => fs.copyFileSync(path.join(DEPS, 'node_modules/@fontsource', p), f(n)); FF('archivo-black/files/archivo-black-latin-400-normal.woff2', 'ab.woff2'); FF('inter/files/inter-latin-600-normal.woff2', 'in.woff2'); FF('kanit/files/kanit-latin-800-normal.woff2', 'k8.woff2'); FF('kanit/files/kanit-thai-800-normal.woff2', 'k8t.woff2');
const JP = path.join(DEPS, 'node_modules/@fontsource/dela-gothic-one'); fs.writeFileSync(f('jp.css'), fs.readFileSync(path.join(JP, '400.css'), 'utf8').replaceAll('./files/', ''));   // Japanese display face, split by unicode range
fs.writeFileSync(f('index.html'), '<!doctype html><meta charset=utf8><link rel=icon href="data:,"><link rel=stylesheet href=jp.css><style>@font-face{font-family:"Archivo Black";src:url(ab.woff2)}@font-face{font-family:Inter;font-weight:600;src:url(in.woff2)}@font-face{font-family:Kanit;font-weight:800;src:url(k8.woff2);unicode-range:U+0-24F,U+2000-20CF}@font-face{font-family:Kanit;font-weight:800;src:url(k8t.woff2);unicode-range:U+0E00-0E7F}</style><body><script type=module src=bundle.js></script>');
const srv = http.createServer((q, r) => { let p = f(q.url == '/' ? 'index.html' : path.basename(q.url)); if (!fs.existsSync(p)) p = path.join(JP, 'files', path.basename(q.url)); if (!fs.existsSync(p)) return r.writeHead(404).end(); r.setHeader('content-type', { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(p)] || 'application/octet-stream'); r.end(fs.readFileSync(p)) }).listen(0, '127.0.0.1');
async function open() {
  const b = await req('playwright-core').chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.error(e.stack)); p.on('console', m => { if (m.type() == 'error') console.error(m.text()) }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.ready||window.err', null, { timeout: 180000 });
  const er = await p.evaluate('window.err'); if (er) { console.error(er); process.exit(1) }
  return { meta: await p.evaluate('window.meta'), get: async t => Buffer.from((await p.evaluate(t => frame(t), t)).split(',')[1], 'base64'), close: () => b.close() };
}
const pages = []; pages.push(await open()); const { meta } = pages[0]; fs.writeFileSync(f('meta.json'), JSON.stringify(meta, null, 1));
const pool = async (jobs, n, run) => { while (pages.length < Math.min(n, jobs.length)) pages.push(await open()); let i = 0; await Promise.all(pages.map(async p => { while (i < jobs.length) { const k = i++; await run(p, jobs[k], k) } })) };
if (cmd == 'stills') {
  let ts = argv.map(Number); const pick = only ? meta.shots.filter(s => only.split(',').includes(s.name)) : meta.shots; if (!ts.length) ts = pick.flatMap(q => (only ? [.12, .4, .7, .95] : [.3, .85]).map(k => +(q.from + (q.to - q.from) * k).toFixed(2)));
  for (const x of fs.readdirSync(OUT)) if (/^still_/.test(x)) fs.unlinkSync(f(x)); const t0 = Date.now();
  await pool(ts, workers, async (p, t, i) => fs.writeFileSync(f(`still_${String(i).padStart(3, '0')}.jpg`), await p.get(t))); const c = Math.min(cols, ts.length);
  sh('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', f('still_%03d.jpg'), '-vf', `scale=${fsz}:-2,tile=${c}x${Math.ceil(ts.length / c)}:padding=6`, '-frames:v', '1', '-q:v', '3', f('sheet.jpg')]);
  console.log(`${ts.join(' ')}\n${((Date.now() - t0) / ts.length / 1000).toFixed(2)} s/frame, ${meta.duration}s total`);
} else {
  const N0 = Math.round(from * meta.fps), N1 = Math.min(Math.round(meta.duration * meta.fps), Math.round(to * meta.fps)), C = 60, jobs = []; for (let a = Math.floor(N0 / C) * C; a < N1; a += C) jobs.push([a, Math.min(a + C, Math.round(meta.duration * meta.fps))]);
  fs.mkdirSync(f('parts'), { recursive: true }); const t0 = Date.now(); let done = 0;
  await pool(jobs, workers, async (p, [a, b]) => { const o = f('parts', `${String(a).padStart(5, '0')}.mp4`); if (resume && fs.existsSync(o)) return;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(meta.fps), '-i', '-', '-threads', '1', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', o + '.tmp.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise((r, x) => ff.on('close', c => c ? x(new Error('ffmpeg ' + c)) : r()));
    for (let n = a; n < b; n++) if (!ff.stdin.write(await p.get(n / meta.fps))) await new Promise(r => ff.stdin.once('drain', r)); ff.stdin.end(); await end; fs.renameSync(o + '.tmp.mp4', o); done += b - a; console.log(`${a}-${b}  ${done} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`) });
  const all = []; for (let a = 0; a < Math.round(meta.duration * meta.fps); a += C) all.push(f('parts', `${String(a).padStart(5, '0')}.mp4`)); const miss = all.filter(x => !fs.existsSync(x)); if (miss.length) console.log('missing parts:', miss.length);
  else { fs.writeFileSync(f('list.txt'), all.map(x => `file '${x}'`).join('\n')); sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f('list.txt'), '-c', 'copy', f('video.mp4')]); console.log('video:', f('video.mp4')) }
}
for (const p of pages) await p.close(); srv.close(); process.exit(0);
