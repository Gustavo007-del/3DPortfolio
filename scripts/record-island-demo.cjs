// Capture only the island WebGL canvas; desktop windows and browser UI are excluded.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const root = path.resolve(__dirname, '..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'island-recording-'));
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--remote-debugging-port=9337', `--user-data-dir=${profile}`,
  '--window-size=1280,720', '--force-device-scale-factor=1', '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--no-first-run', 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
let ws;
(async () => {
  let tabs;
  for (let i = 0; i < 30; i++) { try { tabs = await (await fetch('http://127.0.0.1:9337/json')).json(); break; } catch { await delay(500); } }
  if (!tabs) throw new Error('Recording browser did not start.');
  ws = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  let id = 0; const waiting = new Map();
  ws.addEventListener('message', event => { const response = JSON.parse(event.data); if (waiting.has(response.id)) { const { resolve, reject } = waiting.get(response.id); waiting.delete(response.id); response.error ? reject(new Error(response.error.message)) : resolve(response.result); } });
  const call = (method, params = {}) => new Promise((resolve, reject) => { const next = ++id; waiting.set(next, { resolve, reject }); ws.send(JSON.stringify({ id: next, method, params })); });
  const evaluate = async expression => { const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + ': ' + result.exceptionDetails.exception?.description); return result.result.value; };
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: 'http://localhost:3000/Nwisland' });
  console.log('Loading the island for recording.');
  let loaded = false;
  for (let i = 0; i < 120; i++) { if (await evaluate(`!!document.querySelector('canvas') && [...document.querySelectorAll('button')].some(b=>/begin|enter|explore/i.test(b.textContent))`)) { loaded = true; break; } await delay(1000); }
  if (!loaded) throw new Error('Island did not load: ' + await evaluate('document.body.innerText.slice(0,600)'));
  await delay(12000);
  await evaluate(`[...document.querySelectorAll('button')].find(b=>/begin|enter|explore/i.test(b.textContent))?.click()`);
  for (let i = 0; i < 12; i++) {
    await delay(1200);
    if (await evaluate(`[...document.querySelectorAll('button')].some(b=>/Tour island|Replay tour/.test(b.textContent))`)) break;
    await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Next →')?.click()`);
  }
  await delay(3500);
  console.log('Recording the cinematic island tour at 1280 × 720.');
  const clip = await evaluate(`(async () => {
    const canvas = document.querySelector('canvas');
    const stream = canvas.captureStream(30);
    const mime = ['video/mp4;codecs=avc1.42001E','video/webm;codecs=vp9','video/webm;codecs=vp8'].find(type=>MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});
    const chunks=[]; recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
    const done = new Promise(resolve=>recorder.onstop=resolve);
    recorder.start(1000);
    const tour=[...document.querySelectorAll('button')].find(b=>/Tour island|Replay tour/.test(b.textContent));
    if(!tour) { recorder.stop(); stream.getTracks().forEach(t=>t.stop()); throw new Error('Tour button unavailable'); }
    tour.click();
    const start=performance.now();
    while(performance.now()-start<45000) { await new Promise(r=>setTimeout(r,500)); if(performance.now()-start>18000 && [...document.querySelectorAll('button')].some(b=>/Replay tour/.test(b.textContent)))break; }
    recorder.stop(); await done; stream.getTracks().forEach(t=>t.stop());
    const blob=new Blob(chunks,{type:mime});
    const data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob)});
    return {mime,data};
  })()`);
  const extension = clip.mime.startsWith('video/mp4') ? 'mp4' : 'webm';
  const folder = path.join(root, 'public', 'videos', 'projects'); fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `3d-island-portfolio.${extension}`);
  fs.writeFileSync(file, Buffer.from(clip.data.split(',')[1], 'base64'));
  console.log(`Saved ${file}`);
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { ws?.close(); chrome.kill(); });
