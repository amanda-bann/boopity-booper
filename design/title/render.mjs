import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
// Renders title.html in headless Chrome and saves each option as a transparent PNG.
// Usage: node design/title/render.mjs "$PWD/design/title"   (Amanda picked option 5, Fredoka, Dec 6)
const dir = process.argv[2];
const fn = process.argv[3] || 'makeAll'; // or makeOutlines
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${dir}/profile`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 40 && !ws; i++) { try { const t = await (await fetch('http://127.0.0.1:9334/json')).json(); const pg = t.find((x) => x.type === 'page'); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch {} await sleep(250); }
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable');
await send('Page.navigate', { url: `file://${dir}/title.html` });
await sleep(1500);
const r = await send('Runtime.evaluate', { expression: `${fn}()`, awaitPromise: true, returnByValue: true });
if (r.result.exceptionDetails) console.log(JSON.stringify(r.result.exceptionDetails));
for (const [k, v] of Object.entries(r.result.result.value)) {
  writeFileSync(`${dir}/title-${k}.png`, Buffer.from(v.data.split(',')[1], 'base64'));
  console.log(k, v.w + 'x' + v.h, v.clipped ? 'CLIPPED' : '');
}
ws.close(); chrome.kill();
