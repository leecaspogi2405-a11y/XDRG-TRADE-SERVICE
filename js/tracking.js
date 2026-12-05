'use strict';
/* Rider live tracking (map), live location sharing, waybill/QR scanner. */
const riderIcon = stale => window.L ? L.divIcon({ html: `<div style="font-size:30px;line-height:30px;${stale ? 'filter:grayscale(1);opacity:.6' : ''}">🛵</div>`, className: 'mk', iconSize: [30, 30], iconAnchor: [15, 15] }) : null;
function trackPage() {
  const o = S.orders.find(x => x.id == tid) || {}, rd = S.couriers.find(c => c.email == o.courier_email);
  return phdr('Track Rider') + `<div id="main"><div class="ptr">Pull down to reload</div><div style="background:#fff;padding:8px 12px;border-bottom:1px solid var(--bd);font-size:12px;color:var(--mu)">Order ${o.id ? oid(o) : ''} · Rider: ${rd ? esc(rd.name) : '—'} · ${esc(o.status || '')}</div><div id="map" style="flex:1;min-height:240px"></div><div id="tinfo" style="background:#fff;padding:12px;border-top:1px solid var(--bd)">Loading...</div></div>`;
}
async function initMap() {
  const el = $('#map'); if (!el) return;
  if (!window.L) { $('#tinfo').textContent = 'Map could not load. Check your internet connection.'; return; }
  if (map) { map.remove(); map = null; mk = null; }
  map = L.map(el).setView([12.8797, 121.774], 6);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  setTimeout(() => map && map.invalidateSize(), 250);
  await fetchLoc();
}
async function fetchLoc() {
  if (!sb || view != 'track' || !tid) return;
  const { data } = await sb.from('rider_locations').select('*').eq('order_id', tid).maybeSingle();
  drawLoc(data);
}
function drawLoc(r) {
  const info = $('#tinfo'); if (!info || view != 'track' || !map) return;
  const o = S.orders.find(x => x.id == tid) || {}, rd = S.couriers.find(c => c.email == o.courier_email);
  if (!r) { info.innerHTML = '<b>The rider has not shared a location yet.</b><div class="mu">Live location updates automatically once the rider allows Location.</div>'; return; }
  const ll = [r.lat, r.lng], ago = Math.max(0, Math.round((Date.now() - new Date(r.updated_at)) / 1000)), stale = ago > 120, t = ago < 60 ? ago + ' sec' : Math.round(ago / 60) + ' min';
  if (!mk) { mk = L.marker(ll, { icon: riderIcon(stale) }).addTo(map); map.setView(ll, 16); }
  else { mk.setLatLng(ll); mk.setIcon(riderIcon(stale)); if (!stale) map.panTo(ll); }
  info.innerHTML = (stale ? `<b>Last seen ${t} ago</b><div class="mu">Last known location of the rider.</div>` : `<b>${rd ? esc(rd.name) : 'Your rider'} is on the way</b><div class="mu">Updated ${t} ago</div>`) + `<a class="pr" style="display:inline-block;margin-top:6px" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${r.lat},${r.lng}">Open in Google Maps</a>`;
}

async function wakeOn() { try { if ('wakeLock' in navigator) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) {} }
function wakeOff() { try { wl && wl.release(); } catch (e) {} wl = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState == 'visible' && shareId && !wl) wakeOn(); });
const shareBtn = o => MOVING.includes(o.status) ? (shareId == o.id ? '<button type="button" class="btn g" onclick="window.shareStop()">Stop sharing location</button>' : `<button type="button" class="btn o" onclick="window.shareStart('${o.id}')">Share live location</button>`) : '';
function autoShare() {
  if (!sb || role != 'courier' || shareId || shareDenied) return;
  const em = (me.email || '').toLowerCase(), o = S.orders.find(x => MOVING.includes(x.status) && (x.courier_email || '').toLowerCase() == em && x.id != shareOffFor);
  if (o) shareStart(o.id, true);
}
async function sendPos(p) {
  if (!sb || !shareId) return; lastSend = Date.now();
  const { error } = await sb.rpc('update_rider_location', { p_order: shareId, p_lat: p.lat, p_lng: p.lng, p_acc: p.acc });
  if (error && /only for orders|Not your/.test(error.message)) shareStop(true);
}
function shareStart(id, auto) {
  if (!navigator.geolocation) return toast('Location is not supported on this device');
  shareStop(true); shareId = id; shareDenied = false; shareOffFor = null;
  watchId = navigator.geolocation.watchPosition(pos => {
    lastPos = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy };
    if (Date.now() - lastSend > 5000) sendPos(lastPos);
  }, e => {
    if (e.code == 1) { shareDenied = true; shareStop(true); toast('Location is blocked. Tap ⚙️ and allow Location.'); if (!view) render(); }
    else toast('Location error: ' + e.message);
  }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
  wakeOn(); if (!auto) toast('Sharing live location'); if (!view) render();
}
function shareStop(quiet) {
  if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
  if (!quiet && shareId) shareOffFor = shareId;
  watchId = null; shareId = null; lastPos = null; wakeOff();
  if (!quiet) { toast('Stopped sharing'); render(); }
}

/* Scanner */
function scanUI(mode) {
  scanMode = mode || 'waybill'; const card = scanMode == 'card';
  mod(`<div class="row"><b>${card ? 'Scan QR Card' : 'Scan Waybill'}</b><button type="button" class="btn s g" onclick="window.scanClose()">Close</button></div><p class="mu" style="margin:6px 0">${card ? 'Point the camera at the QR Card.' : 'Point the camera at the QR code or barcode on the waybill.'}</p><div id="sc" style="width:100%;min-height:260px;background:#000;border-radius:10px;overflow:hidden"></div>`);
  if (!window.Html5Qrcode) return toast('Scanner library could not load.');
  scanner = new Html5Qrcode('sc');
  const fm = card ? [Html5QrcodeSupportedFormats.QR_CODE] : [Html5QrcodeSupportedFormats.QR_CODE, Html5QrcodeSupportedFormats.CODE_128];
  scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 230, height: 230 }, formatsToSupport: fm }, txt => onScan(txt), () => {})
    .catch(e => { toast('Camera blocked or unavailable. Tap ⚙️ and allow Camera.'); console.error(e); });
}
async function scanStop() { const s = scanner; scanner = null; if (s) { try { await s.stop(); s.clear(); } catch (e) {} } }
async function scanClose() { await scanStop(); mod(); }
async function onScan(txt) {
  if (!scanner) return; const t = String(txt).trim();
  if (scanMode == 'card') { await scanStop(); mod(); vc.secret = t; vc.mode = 'qr'; toast('QR Card scanned'); render(); return; }
  let o = null;
  if (/^XDRG:/i.test(t)) { const id = t.slice(5).toLowerCase(); o = S.orders.find(x => x.id == id); }
  else { const m = t.match(/^XDRG([0-9A-F]{6})$/i); if (m) o = S.orders.find(x => x.id.slice(0, 6).toUpperCase() == m[1].toUpperCase()); }
  await scanStop(); mod(); if (!o) return toast('Order not found'); scanResult(o.id);
}
function scanResult(id) {
  const o = S.orders.find(x => x.id == id); if (!o) return;
  const NX = { 'Waiting for Courier': ['Courier accepted', 'Accept Delivery'], 'Courier accepted': ['Shipping', 'Start Shipping'], Shipping: ['Ongoing', 'Out for Delivery (Ongoing)'], Ongoing: ['Delivered', 'Mark as Delivered'] };
  const hold = isBank(o) && o.status == 'Ongoing' && !isStaff();
  const n = hold ? null : (NX[o.status] || (isStaff() && o.status == 'Preparing' ? ['Waiting for Courier', 'Release to Couriers'] : null));
  mod(`<h3>Order ${oid(o)}</h3><div class="mu">Status: ${esc(o.status)}</div>${its(o)}${det(o)}${tot(o)}${hold ? '<p class="mu">Paid with XDRG Bank. Use Profile → QR Card / PIN Processor.</p>' : ''}${n ? `<button type="button" class="btn" onclick="window.scanApply('${o.id}','${n[0]}')">${n[1]}</button>` : (hold ? '' : '<p class="mu">No further step for this status.</p>')}<button type="button" class="btn o" onclick="window.scanUI()">Scan another</button><button type="button" class="btn g" onclick="window.mod()">Close</button>`);
}
async function scanApply(id, st) {
  mod();
  if (st == 'Courier accepted' && role == 'courier') return acceptOrder(id);
  await upd(id, { status: st });
}
Object.assign(PG, { track: trackPage });
