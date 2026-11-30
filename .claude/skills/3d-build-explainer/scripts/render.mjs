#!/usr/bin/env node
// Render a project to MP4 (silent) or to QA stills.
//   node render.mjs <projectDir> [--fps 30] [--from 0] [--to 999] [--stills] [--out build/video.mp4]
// Serves engine/, three/ and the project over a local HTTP server, drives the page
// with Playwright frame by frame (deterministic), and pipes JPEG frames into ffmpeg.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(here, '..');
const req = createRequire(path.join(skillDir, 'package.json'));
const { chromium } = (() => { try { return req('playwright'); } catch { return createRequire(import.meta.url)('playwright'); } })();
// three.js: skill-local node_modules -> project/cwd -> writable cache (installed skills can be read-only)
const threeDir = (() => {
  const cache = path.join(process.env.HOME || '/tmp', '.cache', '3d-build-explainer');
  const tries = [req, createRequire(path.join(process.cwd(), 'x.js')), createRequire(path.join(cache, 'x.js'))];
  for (const r of tries) { try { return path.resolve(path.dirname(r.resolve('three')), '..'); } catch {} }
  fs.mkdirSync(cache, { recursive: true });
  console.log('installing three.js into ' + cache);
  spawnSync('npm', ['install', '--silent', '--prefix', cache, 'three@0.180.0'], { stdio: 'inherit' });
  return path.join(cache, 'node_modules', 'three');
})();

const args = process.argv.slice(2);
const proj = path.resolve(args.find((a) => !a.startsWith('--') && !/^\d/.test(a)) || '.');
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : d; };
const fps = Number(opt('fps', 30));
const stills = !!opt('stills', false);
const out = path.resolve(proj, opt('out', stills ? 'build/stills' : 'build/video.mp4'));
fs.mkdirSync(path.join(proj, 'build'), { recursive: true });

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const roots = { '/engine/': path.join(skillDir, 'engine'), '/three/': threeDir, '/proj/': proj };
const server = http.createServer((rq, rs) => {
  const u = decodeURIComponent(rq.url.split('?')[0]);
  const pre = Object.keys(roots).find((p) => u.startsWith(p));
  const f = pre ? path.join(roots[pre], u.slice(pre.length)) : path.join(skillDir, 'engine', 'index.html');
  fs.readFile(f, (e, buf) => {
    if (e) { rs.writeHead(404); rs.end('nf'); return; }
    rs.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); rs.end(buf);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/engine/index.html`);
try { await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); }
catch (e) { console.error('Page failed to load:\n' + errs.join('\n')); await browser.close(); server.close(); process.exit(1); }
const duration = await page.evaluate(() => window.__duration);
const beats = await page.evaluate(() => window.__beats);

if (stills) {
  fs.mkdirSync(out, { recursive: true });
  const at = opt('at', null);
  const times = at ? String(at).split(',').map(Number) : beats.flatMap((b) => [0.3, 0.75].map((f) => b.start + f * (b.end - b.start)));
  let i = 0;
  for (const t of times) {
    await page.evaluate((t) => window.renderAt(t), t);
    const f = path.join(out, `${String(i++).padStart(2, '0')}_${t.toFixed(2)}s.jpg`);
    await page.screenshot({ path: f, type: 'jpeg', quality: 88 });
  }
  // contact sheet for a quick visual QA
  const cols = Math.min(6, times.length), rows = Math.ceil(times.length / cols);
  await new Promise((r) => spawn('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(out, '*.jpg'),
    '-vf', `scale=270:480,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', path.join(out, '..', 'contact.jpg')], { stdio: 'inherit' }).on('close', r));
  console.log(`stills: ${times.length} -> ${out}  (contact sheet: build/contact.jpg)`);
} else {
  const t0 = Number(opt('from', 0)), t1 = Math.min(Number(opt('to', duration)), duration);
  const n = Math.round((t1 - t0) * fps);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const started = Date.now();
  for (let f = 0; f < n; f++) {
    const t = t0 + f / fps;
    await page.evaluate((t) => window.renderAt(t), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % (fps * 2) === 0) {
      const el = (Date.now() - started) / 1000, eta = (el / (f + 1)) * (n - f - 1);
      process.stdout.write(`\rframe ${f}/${n}  t=${t.toFixed(1)}s  eta ${eta.toFixed(0)}s   `);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\nvideo: ${out}  (${n} frames, ${((Date.now() - started) / 1000).toFixed(0)}s)`);
}
if (errs.length) console.warn('page errors:\n' + errs.join('\n'));
await browser.close();
server.close();
