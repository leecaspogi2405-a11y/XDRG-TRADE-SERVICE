'use strict';
/* ⚙️ App Permissions: Location, Camera, Microphone/Recording, Notifications. */
async function mediaAsk(c) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Not supported on this device');
  const s = await navigator.mediaDevices.getUserMedia(c);
  s.getTracks().forEach(t => t.stop());
}
const PERMS = [
  { k: 'geolocation', ic: '📍', n: 'Location', d: 'Live rider tracking and location sharing.',
    ask: () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(ok, no, { timeout: 15000 }) : no(new Error('Not supported'))) },
  { k: 'camera', ic: '📷', n: 'Camera', d: 'Scan waybills / QR cards and take delivery proof photos.', ask: () => mediaAsk({ video: { facingMode: 'environment' } }) },
  { k: 'microphone', ic: '🎙️', n: 'Microphone / Recording', d: 'Audio and video recording.', ask: () => mediaAsk({ audio: true }) },
  { k: 'notifications', ic: '🔔', n: 'Notifications', d: 'Order, chat and top-up alerts.',
    ask: () => window.Notification ? Notification.requestPermission() : Promise.reject(new Error('Not supported')) }
];
async function permState(k) {
  try {
    if (k === 'notifications') return !window.Notification ? 'unsupported' : Notification.permission === 'default' ? 'prompt' : Notification.permission;
    if (k === 'geolocation' && !navigator.geolocation) return 'unsupported';
    if ((k === 'camera' || k === 'microphone') && !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return 'unsupported';
    return (await navigator.permissions.query({ name: k })).state;
  } catch (e) { return 'unknown'; }
}
async function permModal() {
  const st = await Promise.all(PERMS.map(p => permState(p.k)));
  const pill = s => s === 'granted' ? '<span class="pill ok">Allowed</span>' : s === 'denied' ? '<span class="pill bad">Blocked</span>' : s === 'unsupported' ? '<span class="pill">Not supported</span>' : '<span class="pill warn">Not asked</span>';
  mod(`<div class="row"><b style="font-size:16px">⚙️ App Permissions</b><button type="button" class="btn s g" onclick="window.mod()">Close</button></div>
  ${window.isSecureContext ? '' : '<div class="dt cx">This page is not HTTPS. Browsers block Location, Camera and Microphone on insecure pages.</div>'}
  ${PERMS.map((p, i) => `<div class="dt"><div class="row"><b>${p.ic} ${p.n}</b>${pill(st[i])}</div><div class="mu" style="margin:4px 0 6px">${p.d}</div>
  ${st[i] === 'granted' ? '<div class="oktx">Permission is on.</div>' : st[i] === 'unsupported' ? '' : st[i] === 'denied' ? '<div class="mu">Blocked. Tap the lock icon in the address bar (or phone Settings → Browser → Permissions), allow it, then reload.</div>' : `<button type="button" class="btn s" onclick="window.permAsk('${p.k}')">Allow ${p.n.split(' ')[0]}</button>`}</div>`).join('')}
  <button type="button" class="btn o" onclick="window.permModal()">Refresh status</button>`);
}
async function permAsk(k) {
  const p = PERMS.find(x => x.k === k);
  if (!p) return;
  try {
    const r = await p.ask();
    toast(r === 'denied' ? p.n + ' was blocked. Allow it in browser site settings.' : p.n + ' allowed');
  } catch (e) {
    toast(e && (e.code === 1 || e.name === 'NotAllowedError') ? p.n + ' was blocked. Allow it in browser site settings.' : p.n + ': ' + (e && e.message ? e.message : 'failed'));
  }
  permRefresh();
}

/* Full-page version (logged in). Logged out falls back to the sheet. */
let permSt = {};
const PROWS = [['geolocation', '📍', 'Location', 'Live rider tracking & share location'], ['camera', '📷', 'Camera', 'Photos & proof of delivery'], ['camera', '🔍', 'Scan', 'Scan waybill, barcode & QR Card (uses Camera)'], ['microphone', '🎙️', 'Voice', 'Voice features (uses Microphone)'], ['microphone', '⏺️', 'Record', 'Audio / video recording (uses Microphone)'], ['notifications', '🔔', 'Notifications', 'Order, chat & top-up alerts']];
async function permRefresh() { for (const p of PERMS) permSt[p.k] = await permState(p.k); if (view == 'perms') render(); }
function permsPage() {
  const pill = s => s === 'granted' ? '<span class="pill ok">Allowed</span>' : s === 'denied' ? '<span class="pill bad">Blocked</span>' : s === 'unsupported' ? '<span class="pill">Not supported</span>' : '<span class="pill warn">Not asked</span>';
  return phdr('Permission') + `<div id="main"><div class="ptr">Pull down to reload</div>${window.isSecureContext ? '' : '<div class="box cx">Not HTTPS: Location, Camera and Microphone are blocked by the browser.</div>'}
${PROWS.map(r => { const s = permSt[r[0]] || 'unknown'; return `<div class="box"><div class="row"><b>${r[1]} ${r[2]}</b>${pill(s)}</div><div class="mu" style="margin:4px 0 6px">${r[3]}</div>${s === 'granted' ? '<div class="oktx">Permission is on.</div>' : s === 'denied' ? '<div class="mu">Blocked. Open browser Site settings (lock icon) → allow it → reload.</div>' : s === 'unsupported' ? '' : `<button type="button" class="btn s" onclick="window.permAsk('${r[0]}')">Allow</button>`}</div>`; }).join('')}
<div class="box"><button type="button" class="btn o" style="margin:0" onclick="window.permRefresh()">Refresh status</button></div></div>`;
}
function permUI() { if (!me) return permModal(); go('perms'); permRefresh(); }
