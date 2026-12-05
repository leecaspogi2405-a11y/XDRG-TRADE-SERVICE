'use strict';
/* Owner/Admin: Products, Orders, Returns, Team, Profile. */
function staff() {
  if (tab == 'products') {
    const list = S.products.filter(p => stF == 'all' || (stF == 'flash' && fl(p)) || (stF == 'low' && p.stock <= 5));
    return `<div class="box"><div class="row"><b>Products (${S.products.length})</b><button type="button" class="btn s" onclick="window.prodUI()">+ Add Product</button></div><div class="chips" style="padding:8px 0 0">${[['all', 'All'], ['flash', 'Flash Sale'], ['low', 'Low Stock']].map(([k, l]) => `<button type="button" class="${stF == k ? 'on' : ''}" onclick="window.stF='${k}';window.render()">${l}</button>`).join('')}</div></div>` +
      (list.map(p => `<div class="box"><div class="it">${p.image_url ? `<img src="${esc(p.image_url)}">` : ''}<div style="flex:1"><b>${esc(p.name)}</b><div class="mu">${php(eff(p))} · Stock: ${p.stock}${fl(p) ? ` · Flash -${fl(p).pct}%` : ''}</div></div><button type="button" class="btn s o" onclick="window.prodUI('${p.id}')">Edit</button> <button type="button" class="btn s g" onclick="window.prodDel('${p.id}')">Delete</button></div></div>`).join('') || '<div class="empty">No products yet. Tap + Add Product.</div>');
  }
  if (tab == 'orders') {
    const list = S.orders.filter(o => orF == 'all' || o.status == orF);
    return scanBtn() + `<div class="box"><div class="chips" style="padding:0;flex-wrap:wrap">${[['all', 'All'], ...ST.map(s => [s, s]), ['Cancelled', 'Cancelled']].map(([k, l]) => `<button type="button" class="${orF == k ? 'on' : ''}" onclick="window.orF='${k}';window.render()">${l}</button>`).join('')}</div></div>` +
      (list.length ? list.map(o => `<div class="box"><div class="row"><b>${oid(o)}</b>${statusPill(o.status)}</div><div class="mu" style="margin-top:4px">${fdate(o.created_at)}</div>${its(o)}${det(o)}${tot(o)}${assignRiderUI(o)}${wbBtn(o)}${trackBtn(o)}${msgBtn(o)}${o.status == 'Preparing' ? `<button type="button" class="btn" onclick="window.upd('${o.id}',{status:'Waiting for Courier'})">Release to Couriers</button>` : ''}${!FINAL.includes(o.status) ? `<button type="button" class="btn g" onclick="window.cancelOrder('${o.id}')">Cancel Order</button>` : ''}</div>`).join('') : '<div class="empty">No orders here.</div>');
  }
  if (tab == 'returns') {
    const list = S.returns.filter(r => retF == 'all' || r.status == retF);
    return `<div class="box"><div class="chips" style="padding:0">${['all', 'Pending', 'Approved', 'Rejected', 'Refunded'].map(k => `<button type="button" class="${retF == k ? 'on' : ''}" onclick="window.retF='${k}';window.render()">${k == 'all' ? 'All' : k}</button>`).join('')}</div></div>` +
      (list.length ? list.map(r => { const o = S.orders.find(x => x.id == r.order_id); return `<div class="box"><div class="row"><b>Return ${o ? oid(o) : '#' + String(r.order_id).slice(0, 6)}</b><span>${RS[r.status] || esc(r.status)}</span></div><div class="mu" style="margin:4px 0">Reason: ${esc(r.reason)}${r.details ? ' · ' + esc(r.details) : ''}</div>${r.proof_url ? `<img class="pf" src="${esc(r.proof_url)}" onclick="window.viewImg(this.src)">` : ''}${r.status == 'Pending' ? `<div class="row" style="margin-top:8px"><button type="button" class="btn s" onclick="window.retDecide('${r.id}','Approved')">Approve</button><button type="button" class="btn s g" onclick="window.retDecide('${r.id}','Rejected')">Reject</button></div>` : ''}</div>`; }).join('') : '<div class="empty">No return requests.</div>');
  }
  if (tab == 'team') {
    const own = role == 'owner';
    return `<div class="box"><b>Couriers (${S.couriers.length})</b>${S.couriers.map(c => `<div class="tr"><div><b>${esc(c.name)}</b><div class="mu">${esc(c.email)} · ${rAvg(c.email)}</div></div>${own ? `<button type="button" class="btn s g" onclick="window.delCourier('${c.id}')">Remove</button>` : ''}</div>`).join('') || '<p class="mu">No couriers yet.</p>'}${own ? '<div style="margin-top:10px"><input id="cn" placeholder="Courier name"><input id="ce" type="email" placeholder="Courier email"><button type="button" class="btn" onclick="window.addCourier()">+ Add Courier</button></div>' : ''}</div>` +
      (own ? `<div class="box"><b>Admins (${S.admins.length})</b>${S.admins.map(a => `<div class="tr"><div><b>${esc(a.email)}</b></div><button type="button" class="btn s g" onclick="window.delAdmin('${a.id}')">Remove</button></div>`).join('') || '<p class="mu">No admins yet.</p>'}<div style="margin-top:10px"><input id="ae" type="email" placeholder="Admin email"><button type="button" class="btn" onclick="window.addAdmin()">+ Add Admin</button></div></div>` : '');
  }
  if (tab == 'paylater') return typeof paylaterPage == 'function' ? paylaterPage() : '<div class="empty">PayLater module not installed yet.</div>';
  return profileTab();
}
const rAvg = e => { const l = S.rr.filter(r => (r.rider_email || '').toLowerCase() == (e || '').toLowerCase()); return l.length ? `<span class="star">★ ${(l.reduce((s, r) => s + r.stars, 0) / l.length).toFixed(1)}</span> <span class="mu">(${l.length})</span>` : '<span class="mu">No ratings yet</span>'; };
function profileTab() {
  const g = f => typeof window[f] == 'function' ? window[f]() : '';
  const proc = isStaff() || role == 'courier';
  return `<div class="mh">${avh(prof.avatar_url, prof.name || me.email)}<div><b>${esc(prof.name || me.email)}</b><div style="font-size:12px;opacity:.9">${esc(me.email)} · ${RL[RK[role]]}</div></div></div>
${proc ? g('verifyBox') : ''}
${role == 'courier' ? `<div class="box"><b>My rider rating</b><div style="margin-top:4px">${rAvg(me.email)}</div></div>` : ''}
<div class="box"><b>Profile photo</b><button type="button" class="btn o" onclick="$('#af').click()">Change photo</button><input id="af" type="file" accept="image/*" hidden onchange="window.setAvatar(this)"></div>
<div class="box"><b>Permissions</b><p class="mu" style="margin:4px 0">Location, Camera, Microphone, Notifications</p><button type="button" class="btn o" onclick="window.permUI()">⚙️ Manage Permissions</button></div>
${isStaff() ? g('topupAdmin') + (role == 'owner' ? g('ownerBank') : '') + g('wbSettings') : ''}
<div class="box"><button type="button" class="btn o" style="margin:0" onclick="window.logout()">Logout</button></div>`;
}
function setAvatar(el) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  toast('Uploading photo...');
  shrink(f, async b => {
    const u = await up(b, 'avatars'); if (!u) return;
    const { error } = await sb.from('profiles').update({ avatar_url: u }).eq('id', me.id);
    if (error) return toast(error.message);
    prof.avatar_url = u; toast('Photo updated'); render();
  }, 400);
}
function prodUI(id) {
  const p = id ? S.products.find(x => x.id == id) : {};
  edProd = id || null; pblob = null;
  mod(`<h3>${id ? 'Edit' : 'New'} Product</h3><label class="mu">Name</label><input id="pn" value="${esc(p.name || '')}"><label class="mu">Price (₱)</label><input id="pp" type="number" min="0" step="0.01" value="${esc(p.price ?? '')}"><label class="mu">Stock</label><input id="ps" type="number" min="0" value="${esc(p.stock ?? 10)}"><label class="mu">Description</label><textarea id="pd" rows="3">${esc(p.description || '')}</textarea><label class="mu">Flash Sale % (0 = off)</label><input id="pfp" type="number" min="0" max="99" value="${esc(p.flash_percent || 0)}"><label class="mu">Flash Sale Stock</label><input id="pfs" type="number" min="0" value="${esc(p.flash_stock || 0)}"><label class="mu">Flash Sale Hours Left (0 = off)</label><input id="pfh" type="number" min="0" value="${p.flash_ends ? Math.max(1, Math.round((new Date(p.flash_ends) - Date.now()) / 36e5)) : 0}"><label class="mu">Photo</label><input type="file" accept="image/*" onchange="window.shrink(this.files[0],b=>window.pblob=b,700)"><button type="button" class="btn" onclick="window.prodSave()">Save</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`);
}
async function prodSave() {
  const name = $('#pn').value.trim(), price = parseFloat($('#pp').value), stock = parseInt($('#ps').value || '0'), description = $('#pd').value.trim();
  const fp = parseInt($('#pfp').value || '0'), fs = parseInt($('#pfs').value || '0'), fh = parseInt($('#pfh').value || '0');
  if (!name || !(price >= 0)) return toast('Enter product name and price');
  await once(async () => {
    let image_url = edProd ? (S.products.find(x => x.id == edProd) || {}).image_url || null : null;
    if (pblob) { const u = await up(pblob, 'products'); if (!u) return; image_url = u; }
    const row = { name, price, stock, description, image_url, flash_percent: fp > 0 ? fp : null, flash_stock: fs > 0 ? fs : null, flash_ends: (fp > 0 && fh > 0) ? new Date(Date.now() + fh * 36e5).toISOString() : null };
    const { error } = edProd ? await sb.from('products').update(row).eq('id', edProd) : await sb.from('products').insert(row);
    if (error) return toast(error.message);
    mod(); toast('Product saved'); await reload(false);
  });
}
async function prodDel(id) { if (!confirm('Delete this product?')) return; const { error } = await sb.from('products').delete().eq('id', id); if (error) return toast(error.message); toast('Deleted'); await reload(false); }
async function retDecide(id, status) { const { error } = await sb.from('return_requests').update({ status }).eq('id', id); if (error) return toast(error.message); toast('Return ' + status.toLowerCase()); await reload(false); }
async function addCourier() { const name = $('#cn').value.trim(), email = $('#ce').value.trim().toLowerCase(); if (!name || !/^\S+@\S+\.\S+$/.test(email)) return toast('Enter courier name and email'); const { error } = await sb.from('couriers').insert({ name, email }); if (error) return toast(error.message); toast('Courier added'); await reload(false); }
async function delCourier(id) { if (!confirm('Remove courier?')) return; const { error } = await sb.from('couriers').delete().eq('id', id); if (error) return toast(error.message); toast('Removed'); await reload(false); }
async function addAdmin() { const email = $('#ae').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter valid email'); const { error } = await sb.from('admins').insert({ email }); if (error) return toast(error.message); toast('Admin added'); await reload(false); }
async function delAdmin(id) { if (!confirm('Remove admin?')) return; const { error } = await sb.from('admins').delete().eq('id', id); if (error) return toast(error.message); toast('Removed'); await reload(false); }
function viewImg(u) { mod('<img class="big"><button type="button" class="btn g" onclick="window.mod()">Close</button>'); const i = $('#modal img'); if (i) i.src = u; }
