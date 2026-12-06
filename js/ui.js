'use strict';
/* Navigation + render(). Page modules register themselves: Object.assign(PG, {chats: chatsPage, ...}). */
const PG = {};
PG.perms = () => permsPage();
const STAFF_TABS = [['products', '🏷️', 'Products'], ['orders', '📋', 'Orders'], ['returns', '↩️', 'Returns'], ['team', '👥', 'Team'], ['paylater', '💳', 'PayLater'], ['profile', '👤', 'Profile']];
const TABS = { customer: [['home', '🏠', 'Home'], ['cart', '🛒', 'Cart'], ['me', '👤', 'Me']], owner: STAFF_TABS, admin: STAFF_TABS, courier: [['orders', '📦', 'Deliveries'], ['collect', '💰', 'Collect'], ['profile', '👤', 'Profile']] };
const H = (inner, extra) => `<header><div class="hr">${inner}</div>${extra || ''}</header>`;
const phdr = (t, x) => H(`<button type="button" onclick="window.back()">←</button><b>${t}</b>${x || ''}`);

function go(v, id) {
  saveCurrentDrafts();
  view = v;
  if (v == 'addrs') addrFrom = null;
  if (v == 'chat') chatWith = id;
  if (v == 'people') pq = '';
  if (v == 'track') tid = id;
  render();
  if (v == 'chat' && typeof drawChat == 'function') loadMsgs().then(() => { markRead(id); drawChat(); });
  if (v == 'track' && typeof initMap == 'function') setTimeout(initMap, 60);
  if (v == 'cardbuy' && typeof initGeo == 'function') setTimeout(() => initGeo('kc'), 50);
  if (v == 'checkout' && typeof initGeo == 'function') setTimeout(() => initGeo('ck'), 50);
}
function back() {
  saveCurrentDrafts();
  if (view == 'track' && map) { map.remove(); map = null; mk = null; }
  const B = { chat: 'chats', people: 'chats', chats: null, checkout: null, coupons: 'checkout', coins: null, load: null, paylater: null, notifs: null, checkin: null, addrs: addrFrom, track: null, card: null, cardbuy: 'card', topup: 'card' };
  view = B[view] ?? null;
  if (view != 'chat') chatWith = null;
  render();
  if (typeof initGeo == 'function') { if (view == 'checkout') setTimeout(() => initGeo('ck'), 50); if (view == 'cardbuy') setTimeout(() => initGeo('kc'), 50); }
}
function switchTab(t) { saveCurrentDrafts(); tab = t; render(); }

function render() {
  const app = $('#app');
  if (!app) return;
  try {
    if (!me) { app.innerHTML = loginUI(); return; }
    if (view && PG[view]) { app.innerHTML = PG[view](); bindPullToReload(); return; }
    view = null;
    const T = TABS[role] || TABS.customer;
    if (!T.some(t => t[0] == tab)) tab = T[0][0];
    const cu = role == 'customer', n = cart.reduce((a, b) => a + Number(b.q || 0), 0), um = unM(), un = unN();
    const search = cu && tab == 'home' ? `<div class="sr">🔍<input id="sq" placeholder="Search products" value="${esc(q)}" oninput="window.q=this.value;$('#pl').innerHTML=window.plist('pview')"></div>` : '';
    const call = f => typeof window[f] == 'function' ? window[f]() : '<div class="empty">This section is not installed yet.</div>';
    const body = cu ? call('cust') : isStaff() ? call('staff') : call('cour');
    app.innerHTML = H(`<b>XDRG Shop</b>${cu ? `<button type="button" onclick="window.switchTab('cart')">🛒${n ? `<i class="bd">${n}</i>` : ''}</button>` : ''}<button type="button" onclick="window.permUI()">⚙️</button><button type="button" onclick="window.go('notifs')">🔔<i class="bd" id="bdn" style="${un ? '' : 'display:none'}">${un}</i></button><button type="button" onclick="window.go('chats')">💬<i class="bd" id="bdm" style="${um ? '' : 'display:none'}">${um}</i></button>${cu ? '' : '<button type="button" style="font-size:12px" onclick="window.logout()">Logout</button>'}`, search) +
      `<div id="main"><div class="ptr">Pull down to reload</div>${body}</div><nav>${T.map(t => `<button type="button" class="${t[0] == tab ? 'on' : ''}" onclick="window.switchTab('${t[0]}')"><span>${t[1]}</span>${t[2]}</button>`).join('')}</nav>`;
    bindPullToReload();
  } catch (err) {
    console.error(err);
    toast('Display error: ' + (err.message || err));
  }
}

function bindPullToReload() {
  const sc = $('#main');
  if (!sc || sc.dataset.ptrBound) return;
  sc.dataset.ptrBound = '1';
  let y0 = 0, pulling = false, dist = 0;
  const ptr = () => sc.querySelector('.ptr');
  sc.addEventListener('touchstart', e => { pulling = sc.scrollTop <= 0 && e.touches.length === 1; if (pulling) { y0 = e.touches[0].clientY; dist = 0; } }, { passive: true });
  sc.addEventListener('touchmove', e => {
    if (!pulling || !e.touches.length) return;
    const dy = e.touches[0].clientY - y0;
    if (dy > 0 && sc.scrollTop <= 0) { dist = Math.min(90, dy * .5); const p = ptr(); if (p) { p.style.height = dist + 'px'; p.textContent = dist >= 42 ? 'Release to reload' : 'Pull down to reload'; } }
  }, { passive: true });
  sc.addEventListener('touchend', async () => {
    if (!pulling) return;
    pulling = false;
    const p = ptr(), go2 = dist >= 42;
    dist = 0;
    if (p) { p.style.height = '0px'; p.textContent = 'Pull down to reload'; }
    if (go2) await reload(true);
  });
}
