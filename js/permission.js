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
async function permUI() {
  const st = await Promise.all(PERMS.map(p => permState(p.k)));
  const pill = s => s === 'granted' ? '<span class="pill ok">Allowed</span>' : s === 'denied' ? '<span class="pill bad">Blocked</span>' : s === 'unsupported' ? '<span class="pill">Not supported</span>' : '<span class="pill warn">Not asked</span>';
  mod(`<div class="row"><b style="font-size:16px">⚙️ App Permissions</b><button type="button" class="btn s g" onclick="window.mod()">Close</button></div>
  ${window.isSecureContext ? '' : '<div class="dt cx">This page is not HTTPS. Browsers block Location, Camera and Microphone on insecure pages.</div>'}
  ${PERMS.map((p, i) => `<div class="dt"><div class="row"><b>${p.ic} ${p.n}</b>${pill(st[i])}</div><div class="mu" style="margin:4px 0 6px">${p.d}</div>
  ${st[i] === 'granted' ? '<div class="oktx">Permission is on.</div>' : st[i] === 'unsupported' ? '' : st[i] === 'denied' ? '<div class="mu">Blocked. Tap the lock icon in the address bar (or phone Settings → Browser → Permissions), allow it, then reload.</div>' : `<button type="button" class="btn s" onclick="window.permAsk('${p.k}')">Allow ${p.n.split(' ')[0]}</button>`}</div>`).join('')}
  <button type="button" class="btn o" onclick="window.permUI()">Refresh status</button>`);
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
  permUI();
}
