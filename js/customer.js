'use strict';
/* Customer: Home, Cart, Me, product view, checkout, coupons, ratings, returns. */
function pcard(p, fn) {
  const a = avg(p.id), f = fl(p);
  return `<div class="pc" onclick="window.${fn}('${p.id}')"><span class="pi">${p.image_url ? `<img src="${esc(p.image_url)}">` : '<span class="ph"></span>'}${f ? `<span class="fb">-${f.pct}%</span>` : ''}</span><div><div class="n">${esc(p.name)}</div><span class="pr">${php(eff(p))}</span>${f ? `<span class="old">${php(basePrice(p))}</span>` : ''}<small class="mu" style="display:block"><span class="star">${a ? '★ ' + a.a.toFixed(1) : '☆'}</span>${a ? ' (' + a.n + ')' : ' No ratings'} · ${p.stock > 0 ? (f ? f.left + ' left' : p.stock + ' left') : '<span class="cx">Sold out</span>'}${hasV(p) ? ' · ' + p.variants.length + ' options' : ''}</small></div></div>`;
}
function plist(fn) {
  const f = S.products.filter(p => ((p.name || '') + ' ' + (p.description || '')).toLowerCase().includes(q.toLowerCase()));
  return f.length ? f.map(p => pcard(p, fn)).join('') : '<div class="empty" style="grid-column:1/3">No products yet.</div>';
}
function flashSec() {
  const l = S.products.filter(p => fl(p)); if (!l.length) return '';
  const end = l.reduce((m, p) => Math.min(m, new Date(p.flash_ends)), Infinity);
  return `<div class="sec"><div class="fh"><b style="color:var(--ac);font-size:15px">FLASH SALE</b><span class="mu">Ends in</span><span class="cd" data-end="${new Date(end).toISOString()}">${fmtCd(end - Date.now())}</span></div><div class="fs">${l.map(p => pcard(p, 'pview')).join('')}</div></div>`;
}
function pview(id, keep) {
  const p = S.products.find(x => x.id == id); if (!p) return;
  if (!keep) selV = null;
  const a = avg(p.id), f = fl(p), hv = hasV(p), mq = hv ? (selV ? maxQ(p, selV) : (p.stock > 0 ? 1 : 0)) : maxQ(p, null), gal = [p.image_url, ...(p.images || [])].filter(Boolean);
  mod(`${gal.length ? `<img class="big" id="gi" src="${esc(gal[0])}">` : ''}${gal.length > 1 ? `<div class="thumbs">${gal.map(u => `<img src="${esc(u)}" onclick="$('#gi').src=this.src">`).join('')}</div>` : ''}
<div style="margin-top:8px"><span class="pr" style="font-size:22px">${php(eff(p, selV))}</span>${f ? `<span class="old">${php(basePrice(p, selV))}</span> <span class="fb" style="position:static;border-radius:4px">-${f.pct}%</span>` : ''}</div>${f ? `<div class="row" style="margin:6px 0"><span class="mu">Flash sale · ${f.left} left</span><span class="cd" data-end="${f.ends}">${fmtCd(new Date(f.ends) - Date.now())}</span></div>` : ''}
<h3 style="margin-top:4px">${esc(p.name)}</h3><div><span class="star">${a ? '★ ' + a.a.toFixed(1) : '☆'}</span> <span class="mu">${a ? a.n + ' rating(s)' : 'No ratings yet'} · ${p.stock > 0 ? (hv && selV ? stockOf(p, selV) + ' in stock' : p.stock + ' in stock') : 'Sold out'}</span></div>
${hv ? `<div class="mu" style="margin-top:8px">Choose an option</div><div class="cc" style="margin:6px 0">${p.variants.map((o, i) => `<button type="button" class="${selV == o.name ? 'on' : ''}" ${Number(o.stock) < 1 ? 'disabled' : ''} onclick="window.pickV('${p.id}',${i})">${esc(o.name)}${o.price ? ' · ' + php(o.price) : ''}</button>`).join('')}</div>` : ''}
<p style="margin:8px 0;white-space:pre-wrap">${esc(p.description)}</p>${mq > 0 ? `<button type="button" class="btn o" onclick="window.add('${p.id}')">Add to Cart</button><button type="button" class="btn" onclick="window.add('${p.id}',1)">Buy Now</button>` : '<button type="button" class="btn g" disabled>Sold Out</button>'}<button type="button" class="btn g" onclick="window.mod()">Close</button>`);
}
function pickV(id, i) { const p = S.products.find(x => x.id == id); if (!p) return; selV = p.variants[i].name; pview(id, true); }
function add(id, go2) {
  const p = S.products.find(x => x.id == id); if (!p) return;
  if (hasV(p) && !selV) return toast('Please choose an option');
  const v = hasV(p) ? selV : null, c = cart.find(x => x.id == id && (x.v || null) == v);
  if (maxQ(p, v) < 1) return toast('Sold out');
  if (c && c.q >= maxQ(p, v)) return toast('Only ' + maxQ(p, v) + ' available');
  c ? c.q++ : cart.push({ id, q: 1, v }); sv(); mod();
  if (go2) tab = 'cart'; else toast('Added to cart');
  render();
}
function qty(i, d) {
  const p = S.products.find(x => x.id == cart[i].id), v = cart[i].v || null;
  if (d > 0 && p && cart[i].q >= maxQ(p, v)) return toast('Only ' + maxQ(p, v) + ' available');
  cart[i].q += d; if (cart[i].q < 1) cart.splice(i, 1); sv(); render();
}
function cartCalc() {
  const rows = cart.map(c => { const p = S.products.find(x => x.id == c.id); return p && { p, q: c.q, v: c.v || null, u: eff(p, c.v || null) }; }).filter(Boolean);
  return { rows, sub: rows.reduce((a, r) => a + r.u * r.q, 0) };
}

/* Returns & ratings */
const myRR = o => S.rr.find(r => r.order_id == o.id);
function rrBtn(o) {
  if (o.status != 'Delivered' || !o.courier_email) return '';
  const r = myRR(o), rd = S.couriers.find(c => c.email == o.courier_email);
  return r ? `<div class="dt">Rider rating: <span class="star">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span></div>` : `<button type="button" class="btn o" onclick="window.rateRiderUI('${o.id}')">Rate the Rider${rd ? ' (' + esc(rd.name) + ')' : ''}</button>`;
}
const retBtn = o => {
  if (o.status != 'Delivered') return '';
  const ex = S.returns.find(r => r.order_id == o.id);
  return ex ? `<div class="dt">Return: <b>${RS[ex.status] || esc(ex.status)}</b> · ${esc(ex.reason)}</div>` : `<button type="button" class="btn o" onclick="window.retUI('${o.id}')">Request Return / Refund</button>`;
};
function retUI(orderId) {
  const o = S.orders.find(x => x.id == orderId); if (!o) return;
  proofBlob = null;
  mod(`<h3>Return Request ${oid(o)}</h3><label class="mu">Reason</label><select id="rrs">${RRS.map(r => `<option>${esc(r)}</option>`).join('')}</select><label class="mu">Details</label><textarea id="rrd" rows="3" placeholder="Describe the issue..."></textarea><label class="mu">Photo proof (optional)</label><input type="file" accept="image/*" onchange="window.shrink(this.files[0],b=>window.proofBlob=b,800)"><button type="button" class="btn" onclick="window.retSubmit('${orderId}')">Submit Request</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`);
}
async function retSubmit(orderId) {
  const reason = $('#rrs').value, details = $('#rrd').value.trim();
  await once(async () => {
    let proof_url = null; if (proofBlob) proof_url = await up(proofBlob, 'returns');
    const { error } = await sb.from('return_requests').insert({ order_id: orderId, customer_id: me.id, reason, details, proof_url, status: 'Pending' });
    if (error) return toast(error.message);
    mod(); toast('Return request submitted'); await reload(false);
  });
}
const starsHTML = () => `<div class="sg" id="stars">${[1, 2, 3, 4, 5].map(n => `<span class="${n <= rt ? 'on' : ''}" onclick="window.setRt(${n})">★</span>`).join('')}</div>`;
function rateUI(orderId, prodId) {
  rt = 5; rtO = orderId; rtP = prodId; rtMode = 'product';
  const p = S.products.find(x => x.id == prodId);
  mod(`<h3>Rate ${p ? esc(p.name) : 'Product'}</h3>${starsHTML()}<textarea id="rtb" rows="2" placeholder="Write a review (optional)"></textarea><button type="button" class="btn" onclick="window.sendRate()">Submit Rating</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`);
}
function rateRiderUI(orderId) {
  const o = S.orders.find(x => x.id == orderId); if (!o) return;
  rt = 5; rtO = orderId; rtP = o.courier_email; rtMode = 'rider';
  mod(`<h3>Rate Rider</h3>${starsHTML()}<textarea id="rtb" rows="2" placeholder="Feedback for rider (optional)"></textarea><button type="button" class="btn" onclick="window.sendRate()">Submit Rating</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`);
}
function setRt(n) { rt = n; document.querySelectorAll('#stars span').forEach((s, i) => s.classList.toggle('on', i < n)); }
async function sendRate() {
  const comment = ($('#rtb') && $('#rtb').value.trim()) || '';
  const { error } = rtMode == 'rider'
    ? await sb.from('rider_ratings').insert({ order_id: rtO, rider_email: rtP, customer_id: me.id, stars: rt, comment })
    : await sb.from('ratings').insert({ order_id: rtO, product_id: rtP, customer_id: me.id, stars: rt, comment });
  if (error) return toast(error.message);
  mod(); toast(rtMode == 'rider' ? 'Rider rated' : 'Thank you for your rating'); await reload(false);
}

/* Tabs */
function cust() {
  if (tab == 'home') return `<div class="bn"><b>PAYDAY SALE</b><span>Shop now · Cash on Delivery, XdrgPayLater or XDRG Bank</span></div>${flashSec()}<div class="sec"><h4>DAILY DISCOVER</h4><div class="grid" id="pl">${plist('pview')}</div></div>`;
  if (tab == 'cart') {
    if (!cart.length) return '<div class="empty">Your shopping cart is empty.</div>';
    const c = cartCalc();
    return c.rows.map((r, i) => `<div class="box"><div class="it">${r.p.image_url ? `<img src="${esc(r.p.image_url)}">` : ''}<div style="flex:1"><div>${esc(r.p.name)}${r.v ? ` · ${esc(r.v)}` : ''}</div><div class="pr">${php(r.u)}${fl(r.p) ? `<span class="old">${php(basePrice(r.p, r.v))}</span> (Flash)` : ''}</div><div class="mu">${maxQ(r.p, r.v)} available</div></div></div><div class="row"><span class="mu"></span><span><button type="button" class="btn s g" onclick="window.qty(${i},-1)">-</button> ${r.q} <button type="button" class="btn s" ${r.q >= maxQ(r.p, r.v) ? 'disabled' : ''} onclick="window.qty(${i},1)">+</button></span></div></div>`).join('') +
      `<div class="box"><div class="row"><b>Subtotal</b><b class="pr">${php(c.sub)}</b></div><button type="button" class="btn" onclick="window.startCheckout()">CHECK OUT</button></div>`;
  }
  const mine = S.orders.filter(o => o.customer_id == me.id), cnt = k => mine.filter(o => G[k].includes(o.status)).length;
  const unrated = mine.filter(o => o.status == 'Delivered').reduce((a, o) => a + (o.items || []).filter(i => i.id && !myRate(o.id, i.id)).length, 0);
  const sel = pur == 'all' ? mine : mine.filter(o => G[pur].includes(o.status));
  const ic = [['prep', 'Prep', 'Preparing'], ['ship', 'Ship', 'To Ship'], ['recv', 'Recv', 'To Receive'], ['done', 'Rate', 'Delivered'], ['canc', 'Canc', 'Cancelled']];
  const act = S.paylater.filter(p => p.customer_id == me.id && p.status == 'active').length;
  const ci = typeof ciState == 'function' ? ciState() : { done: false, next: 5 };
  const acm = Number((S.shop && S.shop.auto_cancel_minutes) || 0), bk = hasBankCard();
  const mainAddr = S.addrs.find(a => a.is_default) || S.addrs[0] || null;
  const dispAddr = (mainAddr && mainAddr.address) || prof.address || 'No main address set yet';
  return `<div class="mh" onclick="$('#af').click()">${avh(prof.avatar_url, prof.name || me.email)}<div><b>${esc(prof.name || me.email)}</b><div style="font-size:12px;opacity:.92">${esc(me.email)}</div><div style="font-size:11px;opacity:.85">${prof.card_no ? esc(prof.card_no) + ' · ' : ''}Tap photo to change</div></div></div><input id="af" type="file" accept="image/*" hidden onchange="window.setAvatar(this)">
<div class="box"><div class="row"><b>My Purchases</b><span class="mu" style="cursor:pointer" onclick="window.go('ord_all')">All (${mine.length}) ></span></div>
<div class="pu">${ic.map(i => { const n = i[0] == 'done' ? unrated : cnt(i[0]); return `<div class="${pur == i[0] ? 'on' : ''}" onclick="window.go('ord_${i[0]}')"><span>${i[1]}</span>${n ? `<i class="bd" style="background:var(--ac);color:#fff;right:4px">${n}</i>` : ''}${i[2]}</div>`; }).join('')}</div></div>
<div class="box"><b>My Wallet</b><div class="pu">
<div onclick="window.go('coins')"><span>Coins</span>XDRG Coin<br><b class="pr">${Number(prof.coins || 0).toLocaleString()}</b></div>
<div onclick="window.go('coins')"><span>Coupon</span>Coupons<br><b class="pr">${activeCp().length}</b></div>
<div onclick="window.go('checkin')"><span>Check-in</span>Check-in<br><b class="pr">${ci.done ? 'Done' : '+' + ci.next}</b></div></div>
<div class="pu" style="margin-top:8px">
<div onclick="window.startLoad()"><span>Load</span>Buy Load<br><b class="pr">&nbsp;</b></div>
<div onclick="window.go('paylater')"><span>Credit</span>PayLater<br><b class="pr">${act} active</b></div>
<div onclick="window.go('card')"><span>${bk ? 'Bank' : 'Card'}</span>${bk ? 'XDRG Bank' : 'XDRG Card'}<br><b class="pr">${bk ? peso(bankBal()) : 'Get'}</b></div></div></div>` +
    (sel.length ? sel.map(o => `<div class="box"><div class="row"><b>${oid(o)}${o.kind == 'card' ? ' · XDRG Card' : ''}</b>${statusPill(o.status)}</div><div class="mu" style="margin-top:4px">${fdate(o.created_at)}</div>${its(o, true)}${det(o)}${tot(o)}${trk(o)}${isBank(o) && !FINAL.includes(o.status) ? '<p class="mu" style="margin-top:6px">Paid with XDRG Bank. Show your QR Card or PIN to process delivery.</p>' : ''}${o.status == 'Waiting for Courier' && acm > 0 ? `<p class="mu" style="margin-top:6px">Auto-cancels if no rider accepts within ${acm} min.</p>` : ''}${trackBtn(o)}${retBtn(o)}${rrBtn(o)}${msgBtn(o)}${CANCELABLE.includes(o.status) ? `<button type="button" class="btn o" style="color:var(--bad);border-color:var(--bad)" onclick="window.cancelOrder('${o.id}')">Cancel Order</button>` : ''}</div>`).join('') : '<div class="empty">No orders in this filter.</div>') +
    `<div class="box"><div class="row"><b>Main Address & Account</b>${mainAddr ? `<span class="pill ok">${esc(mainAddr.label)}</span>` : ''}</div><p class="mu" style="margin:6px 0;line-height:1.5">${esc(dispAddr)}<br>${esc((mainAddr && mainAddr.phone) || prof.phone || 'No phone number')}</p><button type="button" class="btn o" onclick="window.go('addrs')">Manage Main Address</button><button type="button" class="btn o" onclick="window.permUI()">⚙️ Permissions</button><button type="button" class="btn g" onclick="window.logout()">Logout</button></div>`;
}

/* Checkout */
function startCheckout() {
  if (!ck || !ck.full) {
    const d = S.addrs.find(a => a.is_default) || S.addrs[0] || null;
    ck = { name: d ? d.name : prof.name || '', phone: d ? (d.phone || '') : prof.phone || '', province: d ? (d.province || '') : '', municipality: d ? (d.municipality || '') : '', barangay: d ? (d.barangay || '') : '', postal: d ? (d.postal_code || '') : '', purok: d ? (d.purok || '') : '', landmark: d ? (d.landmark || '') : '', full: d ? d.address : prof.address || '', manual: !!(d && d.address), offline: false, addrId: d ? d.id : null, courier: COURIERS[0], pay: 'COD', months: 1, couponId: '' };
    persistDrafts();
  }
  go('checkout');
}
function draft() {
  if ($('#ckn')) ck.name = $('#ckn').value;
  if ($('#ckp')) ck.phone = $('#ckp').value;
  if ($('#ck_f')) ck.full = $('#ck_f').value;
  if (typeof syncGeoDraft == 'function') syncGeoDraft('ck');
  persistDrafts();
}
function ckPick(id) {
  draft();
  const a = S.addrs.find(x => x.id == id); if (!a) return;
  ck = { ...ck, name: a.name, phone: a.phone || '', province: a.province || '', municipality: a.municipality || '', barangay: a.barangay || '', postal: a.postal_code || '', purok: a.purok || '', landmark: a.landmark || '', full: a.address || '', manual: !!a.address, addrId: id };
  persistDrafts(); render();
  if (typeof initGeo == 'function') setTimeout(() => initGeo('ck'), 50);
}
function checkoutTotals() {
  const c = cartCalc();
  const A = S.addrs.find(x => x.id == ck.addrId) || S.addrs.find(x => x.is_default) || {};
  const muni = ck.municipality || A.municipality || null, brgy = ck.barangay || A.barangay || null;
  const cp = activeCp().find(x => x.id == ck.couponId) || null, disc = cp ? cpDisc(cp, c.sub) : 0;
  const afterCp = Math.max(0, c.sub - disc), be = isBankPay(ck.pay) && hasBankCard();
  const cardDisc = be ? Math.round(afterCp * CARD_OFF) / 100 : 0, ship = shipFee(muni, brgy, ck.pay);
  return { c, cp, disc, be, cardDisc, ship, muni, brgy, total: Math.max(0, afterCp - cardDisc) + ship };
}
function checkoutPage() {
  const T = checkoutTotals(), { c, cp, disc, be, cardDisc, ship, total } = T, bankOk = !be || bankBal() >= total;
  const addrForm = typeof fullAddrComposerHTML == 'function' ? fullAddrComposerHTML(ck, 'ck') + '<button type="button" class="btn s o" onclick="window.ckSaveAddr && window.ckSaveAddr()">Save address to My Addresses</button>'
    : `<label class="mu">Full Delivery Address *</label><textarea id="ck_f" rows="3" oninput="window.ck.full=this.value">${esc(ck.full || '')}</textarea>`;
  return phdr('Checkout') + `<div id="main"><div class="ptr">Pull down to reload</div>
<div class="box"><b>Complete Delivery Address</b>${S.addrs.length ? `<div class="cc" style="margin:8px 0">${S.addrs.map(a => `<button type="button" class="${ck.addrId == a.id ? 'on' : ''}" onclick="window.ckPick('${a.id}')">${esc(a.label)}</button>`).join('')}</div>` : ''}<label class="mu">Recipient Name *</label><input id="ckn" value="${esc(ck.name || '')}" oninput="window.ck.name=this.value"><label class="mu">Phone Number</label><input id="ckp" type="tel" value="${esc(ck.phone || '')}" oninput="window.ck.phone=this.value">${addrForm}</div>
<div class="box"><b>Courier</b><div class="cc" style="margin-top:8px">${COURIERS.map(x => `<button type="button" class="${ck.courier == x ? 'on' : ''}" onclick="window.draft();window.ck.courier='${x}';window.render()">${x}</button>`).join('')}</div></div>
<div class="box"><b>Coupon</b><div style="margin-top:6px"><button type="button" class="btn o" onclick="window.draft();window.go('coupons')">${cp ? `Coupon ${cpLabel(cp)} selected (−${php(disc)}) · Change` : `Choose coupon (${activeCp().length} available)`}</button>${cp ? `<button type="button" class="btn g" onclick="window.ck.couponId='';window.render()">Remove coupon</button>` : ''}</div></div>
<div class="box"><b>Payment Method</b><div class="cc" style="margin-top:8px">${['COD', 'XdrgPayLater', ...(hasBankCard() ? ['XDRG Bank'] : [])].map(m => `<button type="button" class="${ck.pay == m ? 'on' : ''}" onclick="window.draft();window.ck.pay='${m}';window.render()">${m}</button>`).join('')}</div>${!isBankPay(ck.pay) ? `<div class="mu" style="margin-top:6px">${esc(ck.pay)} uses standard shipping fee and has no XDRG Card % discount.</div>` : ''}${ck.pay == 'XdrgPayLater' ? `<div class="mu" style="margin-top:8px">Installment months:</div><div class="cc" style="margin-top:4px">${PLANS.map(m => `<button type="button" class="${ck.months == m ? 'on' : ''}" onclick="window.draft();window.ck.months=${m};window.render()">${m} mo</button>`).join('')}</div>` : ''}${be ? `<div class="dt" style="margin-top:8px">XDRG Bank Balance: <b>${peso(bankBal())}</b> ${bankOk ? '<span class="oktx">OK</span>' : '<span class="cx">Insufficient balance</span>'}</div>` : ''}</div>
<div class="box">${c.rows.map(r => `<div class="it">${r.p.image_url ? `<img src="${esc(r.p.image_url)}">` : ''}<div style="flex:1">${esc(r.p.name)}${r.v ? ` · ${esc(r.v)}` : ''}<div class="mu">${php(r.u)} × ${r.q}</div></div><b>${php(r.u * r.q)}</b></div>`).join('')}<div class="tt" style="margin-top:8px">Subtotal: ${php(c.sub)}${disc ? `<br>Coupon: −${php(disc)}` : ''}${cardDisc ? `<br>XDRG Bank (${CARD_OFF}%): −${php(cardDisc)}` : ''}<br>Shipping: ${ship ? php(ship) : '<b>FREE (XDRG Bank)</b>'}<br><b class="pr" style="font-size:16px">Total: ${php(total)}</b></div><button type="button" class="btn" ${!bankOk ? 'disabled' : ''} onclick="window.placeOrder()">Place Order</button></div></div>`;
}
async function placeOrder() {
  draft();
  if (!String(ck.name || '').trim() || !String(ck.full || '').trim()) return toast('Enter recipient name and full address');
  if (!cart.length) return toast('Your cart is empty');
  const { c, cp, disc, be, cardDisc, ship, total } = checkoutTotals();
  if (be && bankBal() < total) return toast('Insufficient XDRG Bank balance');
  await once(async () => {
    const items = c.rows.map(r => ({ id: r.p.id, n: r.p.name, v: r.v, p: r.u, q: r.q, img: r.p.image_url || '', flash: !!fl(r.p) }));
    const minimal = { customer_id: me.id, customer_name: ck.name.trim(), phone: (ck.phone || '').trim(), address: ck.full.trim(), courier_name: ck.courier, items, subtotal: c.sub, coupon_amount: disc, shipping_fee: ship, total, pay_method: ck.pay, pay_months: ck.pay == 'XdrgPayLater' ? ck.months : null, status: 'Preparing' };
    const full = { ...minimal, customer_email: me.email || null, card_discount: cardDisc, paid_bank: be ? total : 0, kind: 'order', province: (ck.province || '').trim() || null, municipality: ck.municipality || null, barangay: ck.barangay || null, postal_code: (ck.postal || '').trim() || null, purok: ck.purok ? String(ck.purok).trim() : null, landmark: (ck.landmark || '').trim() || null, ...(cp ? { coupon_id: cp.id } : {}) };
    let { data, error } = await sb.from('orders').insert(full).select().single();
    if (error && /column|schema cache|42703|PGRST204/i.test(error.message || '')) { const r2 = await sb.from('orders').insert(minimal).select().single(); data = r2.data; error = r2.error; }
    if (error) return toast(error.message);
    if (cp) await sb.from('coupons').update({ used: true, used_at: new Date().toISOString() }).eq('id', cp.id).catch(() => {});
    if (be && data) {
      const pay = await sb.rpc('pay_order_with_bank', { p_order: data.id });
      if (pay.error) { await mutateOrder(data.id, { status: 'Cancelled' }); await quickLoad(); render(); return toast(/function .*pay_order_with_bank|schema cache/i.test(pay.error.message) ? 'Run supabase/bank_orders.sql in Supabase first.' : pay.error.message); }
      if (S.bank) S.bank.balance = bankBal() - total;
    }
    cart = []; sv(); ck.couponId = ''; persistDrafts();
    view = null; tab = 'me'; pur = 'all'; toast('Order placed'); await reload(false);
  });
}
function couponsPage() {
  const list = activeCp(), sub = cartCalc().sub;
  return phdr('My Coupons') + '<div id="main"><div class="ptr">Pull down to reload</div>' + (list.length ? list.map(c => { const ok = sub >= Number(c.min_spend || 0); return `<div class="tx ${ok ? '' : 'dis'}" ${ok ? `onclick="window.ck.couponId='${c.id}';window.back()"` : ''}><div class="ta">${cpLabel(c)}</div><div style="flex:1"><b>Min. spend ${php(c.min_spend || 0)}</b><div class="mu">Expires ${fdate(c.expires_at)}${ok ? '' : ' · Not eligible'}</div></div></div>`; }).join('') : '<div class="empty">No active coupons yet.</div>') + '</div>';
}
Object.assign(PG, { checkout: checkoutPage, coupons: couponsPage });
