'use strict';
/* Login, signup, reset, session boot, data loading. */
function loginUI() {
  const m = amode;
  const titles = { login: 'Log In', reg: 'Sign Up', forgot: 'Forgot Password', reset: 'Set New Password' };
  const btns = { login: 'LOG IN', reg: 'SIGN UP', forgot: 'SEND RESET LINK', reset: 'SAVE NEW PASSWORD' };
  const set = (a, extra = '') => `window.amode='${a}';${extra}window.render()`;
  return `<div class="lg"><h1>XDRG Shop</h1><p class="tag">Shop, pay, and track your parcel.</p><div class="box"><h3 style="margin-bottom:8px">${titles[m]}</h3>
${m != 'reset' ? '<input id="em" type="email" placeholder="Email" autocomplete="email">' : ''}
${m == 'login' || m == 'reg' ? '<input id="pw" type="password" placeholder="Password (min. 6 characters)" autocomplete="current-password">' : ''}
${m == 'reset' ? '<input id="pw" type="password" placeholder="New password (min. 6 characters)"><input id="pw2" type="password" placeholder="Confirm new password">' : ''}
${m == 'reg' ? '<input id="nm" placeholder="Name *"><textarea id="ad" rows="2" placeholder="Address *"></textarea><input id="ph" type="tel" placeholder="Phone number (optional)">' : ''}
${m == 'forgot' ? '<p class="mu" style="margin-bottom:8px">Enter your email and we will send you a reset link.</p>' : ''}
<button class="btn" type="button" onclick="window.auth()">${btns[m]}</button>
${m == 'login' ? `<button class="btn o" type="button" onclick="${set('forgot')}">Forgot password?</button><button class="btn o" type="button" onclick="${set('reg')}">Create new account</button>`
 : m == 'reg' ? `<button class="btn o" type="button" onclick="${set('login')}">I already have an account</button>`
 : `<button class="btn o" type="button" onclick="${set('login', 'window.recov=false;')}">Back to login</button>`}
<button class="btn o" type="button" onclick="window.permUI()">⚙️ Permissions</button>
</div></div>`;
}

async function auth() {
  if (!sb) return toast('Check your internet connection and reload.');
  const m = amode, val = id => { const e = $('#' + id); return e ? e.value : ''; };
  if (m == 'reset') {
    const p = val('pw'), p2 = val('pw2');
    if (p.length < 6) return toast('Password must be at least 6 characters');
    if (p != p2) return toast('Passwords do not match');
    const { error } = await sb.auth.updateUser({ password: p });
    if (error) return toast(error.message);
    recov = false; amode = 'login'; toast('Password updated');
    const { data: { session } } = await sb.auth.getSession();
    return session ? enter(session.user) : render();
  }
  const e = val('em').trim().toLowerCase();
  if (m == 'forgot') {
    if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Enter a valid email');
    const { error } = await sb.auth.resetPasswordForEmail(e, { redirectTo: location.origin + location.pathname });
    if (error) return toast(error.message);
    toast('Reset link sent. Check your email.'); amode = 'login'; return render();
  }
  const p = val('pw');
  if (!e || p.length < 6) return toast('Enter email and password (min. 6 characters)');
  if (m == 'login') {
    const { data, error } = await sb.auth.signInWithPassword({ email: e, password: p });
    if (error) return toast(error.message);
    return enter(data.user);
  }
  const n = val('nm').trim(), a = val('ad').trim();
  if (!n || !a) return toast('Name and Address are required');
  const { data, error } = await sb.auth.signUp({ email: e, password: p });
  if (error) return toast(error.message);
  if (!data.session) return toast('Confirm your email first, or disable email confirmation in Supabase.');
  const { error: e2 } = await sb.from('profiles').upsert({ id: data.user.id, email: e, name: n, address: a, phone: val('ph').trim() });
  if (e2) return toast(e2.message);
  enter(data.user);
}
async function logout() {
  if (typeof shareStop == 'function') shareStop(true);
  if (sb) await sb.auth.signOut().catch(() => {});
  me = null; prof = {}; view = null; chatWith = null; amode = 'login'; render();
}

async function enter(u) {
  if (!u) return;
  me = u;
  const e = (u.email || '').toLowerCase();
  try {
    const [c, p, a] = await Promise.all([sb.from('couriers').select('*'), sb.from('profiles').select('*').eq('id', u.id).maybeSingle(), sb.from('admins').select('*')]);
    S.couriers = c.data || []; S.admins = a.data || []; prof = p.data || {};
  } catch (err) { console.error(err); }
  role = e == OWNER ? 'owner' : S.admins.some(x => (x.email || '').toLowerCase() == e) ? 'admin' : S.couriers.some(x => (x.email || '').toLowerCase() == e) ? 'courier' : 'customer';
  tab = ''; view = null;
  render();
  try { await load(false); render(); } catch (err) { console.error(err); }
}
async function loadMsgs() {
  if (!sb || !me) return;
  const { data, error } = await sb.from('messages').select('*').order('created_at', { ascending: false }).limit(1000);
  S.msgs = error ? [] : (data || []).reverse();
}
async function loadNotifs() {
  if (!sb || !me) return;
  const { data } = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(60);
  if (data) S.notifs = data;
}
async function load(tick = false) {
  if (!sb || !me) return;
  if (tick) await Promise.all([sb.rpc('paylater_tick'), sb.rpc('auto_cancel_orders')]).catch(() => {});
  const R = await Promise.allSettled([
    sb.from('products').select('*').order('created_at', { ascending: false }),
    sb.from('orders').select('*').order('created_at', { ascending: false }),
    sb.from('couriers').select('*'),
    sb.from('ratings').select('product_id,order_id,customer_id,stars').limit(3000),
    sb.from('coupons').select('*').eq('customer_id', me.id).order('created_at', { ascending: false }),
    sb.from('profiles').select('*').eq('id', me.id).maybeSingle(),
    sb.rpc('list_people'),
    sb.from('paylater').select('*').order('created_at', { ascending: false }),
    sb.from('loads').select('*').eq('customer_id', me.id).order('created_at', { ascending: false }).limit(10),
    sb.from('admins').select('*'),
    sb.from('addresses').select('*').order('created_at'),
    sb.from('return_requests').select('*').order('created_at', { ascending: false }),
    sb.from('shop_settings').select('*').eq('id', 1).maybeSingle(),
    sb.from('rider_ratings').select('*').limit(3000),
    sb.from('shipping_fees').select('*').order('fee'),
    sb.from('xdrg_cards').select('*').eq('user_id', me.id).maybeSingle(),
    sb.from('bank_accounts').select('*').eq('user_id', me.id).maybeSingle(),
    sb.from('bank_tx').select('*').eq('user_id', me.id).order('created_at', { ascending: false }).limit(50),
    sb.from('topups').select('*').order('created_at', { ascending: false }).limit(100)
  ]);
  const v = i => (R[i] && R[i].status === 'fulfilled' && R[i].value) ? R[i].value.data : null;
  S.products = v(0) || []; S.orders = v(1) || []; S.couriers = v(2) || S.couriers; S.ratings = v(3) || []; S.coupons = v(4) || [];
  if (v(5)) prof = v(5);
  S.people = v(6) || []; S.paylater = v(7) || []; S.loads = v(8) || []; S.admins = v(9) || S.admins; S.addrs = v(10) || [];
  S.returns = v(11) || []; if (v(12)) S.shop = v(12);
  S.rr = v(13) || []; S.ship = v(14) || []; S.card = v(15) || null; S.bank = v(16) || null; S.btx = v(17) || []; S.topups = v(18) || [];
  if (typeof shareId !== 'undefined' && shareId && typeof shareStop == 'function') { const x = S.orders.find(y => y.id == shareId); if (!x || !MOVING.includes(x.status)) shareStop(true); }
  if (typeof autoShare == 'function') autoShare();
  await Promise.all([loadMsgs(), loadNotifs()]);
}
function saveCurrentDrafts() {
  ['draft', 'kcDraft', 'loDraft', 'tpDraft'].forEach(f => { if (typeof window[f] == 'function') window[f](); });
  if (typeof syncGeoDraft == 'function') syncGeoDraft('AE');
  if ($('#vc_oid')) vc.order = $('#vc_oid').value;
  if ($('#vc_pin')) vc.pin = $('#vc_pin').value;
}
async function reload(manual = false) {
  saveCurrentDrafts();
  try { await (manual ? load(true) : quickLoad()); if (manual) toast('Reloaded'); }
  catch (err) { console.error(err); toast('Could not reload: ' + (err.message || err)); }
  render();
}
async function boot() {
  if (recov) { amode = 'reset'; render(); }
  if (!sb) { booted = true; return; }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev == 'PASSWORD_RECOVERY') { recov = true; amode = 'reset'; me = null; render(); return; }
    if (booted && session && session.user && (!me || me.id !== session.user.id)) enter(session.user);
    else if (booted && !session && me) { me = null; prof = {}; view = null; render(); }
  });
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session && session.user && !recov) await enter(session.user);
  } catch (err) { console.error(err); }
  finally { booted = true; }
}
