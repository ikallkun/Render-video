// Shared Playwright + Xvfb + local server harness for HAIKAL Edition projects.
// Why Xvfb + headed Chromium? On this Android/Droide box the bundled headless
// Chromium falls back to SwiftShader, whose GPU process aborts on draw/readback.
// Running headed Chromium under Xvfb picks ANGLE -> Mesa llvmpipe, which renders
// the full 1080x1920 pipeline correctly.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_PORT = Number(process.env.PORT || 4174);
export const DEFAULT_URL = `http://127.0.0.1:${DEFAULT_PORT}/`;

const _require = createRequire(import.meta.url);
let _pw = null;
export function loadPlaywright() {
  if (_pw) return _pw;
  try {
    _pw = _require('playwright');
  } catch {
    try {
      _pw = _require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
    } catch {
      _pw = _require('/root/.local/lib/node_modules/playwright');
    }
  }
  return _pw;
}

export function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

let _xvfb = null;
let _xvfbDisplay = null;
export function ensureDisplay() {
  if (process.env.DISPLAY && fs.existsSync(`/tmp/.X11-unix/X${process.env.DISPLAY.replace(/^:/, '').split('.')[0]}`)) {
    return process.env.DISPLAY;
  }
  if (_xvfbDisplay) return _xvfbDisplay;
  for (let d = 97; d < 120; d++) {
    if (fs.existsSync(`/tmp/.X11-unix/X${d}`)) continue;
    const proc = spawn('Xvfb', [`:${d}`, '-screen', '0', '1280x1024x24', '-nolisten', 'tcp'], { stdio: 'ignore' });
    proc.unref();
    let up = false;
    for (let i = 0; i < 80; i++) {
      if (fs.existsSync(`/tmp/.X11-unix/X${d}`)) { up = true; break; }
      sleepSync(50);
    }
    if (up) {
      _xvfb = proc;
      _xvfbDisplay = `:${d}`;
      process.env.DISPLAY = _xvfbDisplay;
      const kill = () => { try { _xvfb.kill('SIGTERM'); } catch {} };
      process.on('exit', kill);
      process.on('SIGINT', () => { kill(); process.exit(130); });
      process.on('SIGTERM', () => { kill(); process.exit(143); });
      return _xvfbDisplay;
    }
    try { proc.kill('SIGKILL'); } catch {}
  }
  throw new Error('Unable to start Xvfb (is xvfb installed?)');
}

let _serverProc = null;
export async function ensureServer(url = DEFAULT_URL) {
  const base = url.replace(/\/$/, '');
  const ping = async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1200);
      const r = await fetch(`${base}/index.html`, { signal: ctrl.signal });
      clearTimeout(timer);
      return r.ok;
    } catch { return false; }
  };
  if (await ping()) return false;
  const u = new URL(base);
  const env = { ...process.env, PORT: u.port || '4174' };
  const logFd = fs.openSync(path.join(process.env.TMPDIR || '/tmp', 'haikal_edition_server.log'), 'a');
  _serverProc = spawn(process.execPath, [path.join(PROJECT_ROOT, 'server.mjs')], {
    cwd: PROJECT_ROOT, env, detached: true, stdio: ['ignore', logFd, logFd],
  });
  _serverProc.unref();
  for (let i = 0; i < 60; i++) {
    if (await ping()) return true;
    sleepSync(150);
  }
  throw new Error(`Local server did not start at ${base}`);
}

/**
 * Open the studio in an Xvfb-backed headed Chromium with llvmpipe WebGL2.
 * @param {{width?:number,height?:number,url?:string,capture?:boolean,extraArgs?:string[]}} opts
 */
export async function openStudio(opts = {}) {
  const { width = 1080, height = 1920, url = DEFAULT_URL, capture = true, extraArgs = [] } = opts;
  ensureDisplay();
  await ensureServer(url);
  const { chromium } = loadPlaywright();
  const args = [
    '--enable-webgl', '--enable-gpu', '--ignore-gpu-blocklist',
    '--use-gl=angle', '--use-angle=gl',
    '--no-sandbox', '--disable-dev-shm-usage',
    '--autoplay-policy=no-user-gesture-required',
    '--mute-audio',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    ...extraArgs,
  ];
  const browser = await chromium.launch({ headless: false, args });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => {
    const txt = m.text();
    if (m.type() === 'error') errors.push(`[console.error] ${txt}`);
    else if (/context lost|CONTEXT_LOST/i.test(txt)) errors.push(`[console.warn] ${txt}`);
  });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('crash', () => errors.push('[page crash]'));
  const target = `${url.replace(/\/$/, '')}/${capture ? '?capture=1' : ''}`;
  await page.goto(target, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => window.__seek && window.__capturePNG && window.__motion, null, { timeout: 300000 });
  if (width !== 1080 || height !== 1920) {
    await page.evaluate(([w, h]) => window.__setSize(w, h), [width, height]);
  }
  const close = async () => { try { await browser.close(); } catch {} };
  return { browser, page, errors, close };
}

/** Grab one composited frame (WebGL stage + credit overlay) as a PNG buffer. */
export async function grabFrame(page, t, { mime = 'image/png', quality, settleRaf = true } = {}) {
  const dataUrl = await page.evaluate(async ([tt, mm, qq, raf]) => {
    window.__seek(tt);
    if (raf) await new Promise((r) => requestAnimationFrame(() => r()));
    return window.__capturePNG(mm, qq);
  }, [t, mime, quality, settleRaf]);
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
}

export async function webglRenderer(page) {
  return page.evaluate(() => {
    const g = document.getElementById('stage').getContext('webgl2');
    if (!g) return 'no-webgl2';
    if (g.isContextLost()) return 'CONTEXT_LOST';
    const dbg = g.getExtension('WEBGL_debug_renderer_info');
    return dbg ? g.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
  });
}
