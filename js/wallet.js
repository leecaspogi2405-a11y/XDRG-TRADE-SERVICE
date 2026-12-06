'use strict';
/* Wallet: XDRG Card/Bank, top-up, coins, check-in, load, PayLater, QR/PIN verifier. */
const cardFree = () => Math.floor((Date.now() - new Date(me.created_at)) / 864e5) <= CARD_FREE_DAYS;
const cardPrice = () => cardFree() ? 0 : PRICE_CARD;
const qrS = (v, n) => typeof qrSvg == 'function' ? qrSvg(v, n) : '';
function cardVisual() {
  const s = S.shop || {};
  const face = (u, t) => u ? `<img src="${esc(u)}" alt="XDRG Card ${t}">` : `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:#cfe0ff;font:700 18px 'Chakra Petch',sans-serif;background:linear-gradient(135deg,#061a4a,#1f6bff)">XDRG CARD · ${t}</div>`;
  return `<div class="fc" onclick="this.classList.toggle('f')"><div class="fi"><div class="ff">${face(s.card_front, 'FRONT')}</div><div class="fbk">${face(s.card_back, 'BACK')}</div></div></div><p class="mu" style="text-align:center;margin-top:6px">Tap card to flip front / back</p>`;
}
const PERKS = ['Instantly pay your order with your XDRG Bank balance.', 'Automatic due deduction for XdrgPayLater.', 'Pay in advance, so you only receive your parcel.', 'Add your ID to your wallet.', 'Use across Xdrg Shop, Xdrg Event, Xdrg Stuff and NebulaForge Studio.', `${CARD_OFF}% off when paying with XDRG Bank.`, `Every successful order adds +${CARD_BONUS} XDRG Coins.`, 'Free shipping when paying with XDRG Bank.', `₱0 – ₱${TOPUP_MAX.toLocaleString()} balance limit in XDRG Bank.`];
const perksBox = () => `<div class="box"><b>XDRG Card / Bank Perks</b>${PERKS.map((t, i) => `<div class="perk"><b>${i + 1}.</b><span>${esc(t)}</span></div>`).join('')}</div>`;
const txRow = t => `<div class="tr"><div><b>${esc(t.note || t.kind)}</b><div class="mu">${fdate(t.created_at)} ${ftime(t.created_at)} · Balance ${peso(t.balance_after)}</div></div><b style="color:${Number(t.amount) >= 0 ? '#1f9d8b' : '#d0011b'};white-space:nowrap">${Number(t.amount) >= 0 ? '+' : '−'}${peso(Math.abs(t.amount))}</b></div>`;
const P = h => phdr(h[0]) + '<div id="main"><div class="ptr">Pull down to reload</div>' + h[1] + '</div>';

function cardPage() {
  if (hasBankCard()) return bankPage();
  const pend = S.orders.find(o => o.kind == 'card' && o.customer_id == me.id && !FINAL.includes(o.status)), price = cardPrice();
  return P(['XDRG Card', `<div class="box">${cardVisual()}${pend ? `<div class="dt" style="margin-top:10px"><div class="row"><b>Card Order ${oid(pend)}</b>${statusPill(pend.status)}</div><div style="margin-top:4px">Payment: <b>${esc(pend.pay_method || 'COD')}</b> · Total: <b class="pr">${php(pend.total)}</b></div><div>Address: ${esc(pend.address)}</div></div>` : `<div style="text-align:center;margin-top:10px"><div class="pr" style="font-size:26px">${price ? php(price) : 'FREE'}</div><div class="mu">${cardFree() ? `Free for new accounts within ${CARD_FREE_DAYS} days` : 'Standard card fee'} · Free shipping</div></div><button type="button" class="btn" onclick="window.startCardBuy()">Setup & Order XDRG Card</button>`}</div>${perksBox()}`]);
}
function bankPage() {
  const c = S.card, mine = S.topups.filter(t => t.user_id == me.id).slice(0, 8);
  return P(['XDRG Bank', `<div class="box">${cardVisual()}</div><div class="bank"><div>Available Balance</div><b>${peso(bankBal())}</b><button type="button" class="btn" style="background:#fff;color:#1f6bff;margin-top:10px" onclick="window.startTopup()">Request Add Money</button></div><div class="box"><b>Card & Wallet Details</b><div class="dt">Name: <b>${esc(c.holder || prof.name)}</b><br>Card ID: <b>${esc(c.card_no)}</b><br>PIN: <b>${showPin ? esc(c.pin) : '••••••'}</b> <button type="button" class="btn s o" onclick="window.showPin=!window.showPin;window.render()">${showPin ? 'Hide' : 'Show'}</button></div><div style="text-align:center;margin-top:8px">${qrS('XDRGCARD:' + c.qr_token, 170)}</div></div><div class="box"><b>Transactions</b>${S.btx.length ? S.btx.map(txRow).join('') : '<p class="mu" style="margin-top:6px">No transactions yet.</p>'}</div>${mine.length ? `<div class="box"><b>My Add Money Requests</b>${mine.map(t => `<div class="tr"><div><b>${t.method}</b><div class="mu">${fdate(t.created_at)} ${ftime(t.created_at)}</div></div><div style="text-align:right"><b>${peso(t.amount)}</b><div class="mu">${t.status}</div></div></div>`).join('')}</div>` : ''}${perksBox()}`]);
}

/* Card order */
function startCardBuy() {
  const d = S.addrs.find(a => a.is_default) || S.addrs[0] || null, price = cardPrice();
  const k = kc || {};
  kc = { name: k.name || (d ? d.name : prof.name || ''), phone: k.phone || (d ? (d.phone || '') : prof.phone || ''), province: k.province || (d ? (d.province || '') : ''), municipality: k.municipality || (d ? (d.municipality || '') : ''), barangay: k.barangay || (d ? (d.barangay || '') : ''), postal: k.postal || (d ? (d.postal_code || '') : ''), purok: k.purok || (d ? (d.purok || '') : ''), landmark: k.landmark || (d ? (d.landmark || '') : ''), full: k.full || (d ? d.address : prof.address || ''), manual: !!(d && d.address), offline: false, addrId: d ? d.id : null, payMethod: k.payMethod || ((price > 0 && bankBal() >= price) ? 'XDRG Bank' : 'COD'), holderPin: k.holderPin || '' };
  persistDrafts(); go('cardbuy');
}
function kcDraft() {
  if ($('#kcn')) kc.name = $('#kcn').value;
  if ($('#kcp')) kc.phone = $('#kcp').value;
  if ($('#kcpin')) kc.holderPin = $('#kcpin').value;
  if (typeof syncGeoDraft == 'function') syncGeoDraft('kc');
}
function kcPick(id) {
  kcDraft(); const a = S.addrs.find(x => x.id == id); if (!a) return;
  kc = { ...kc, name: a.name, phone: a.phone || '', province: a.province || '', municipality: a.municipality || '', barangay: a.barangay || '', postal: a.postal_code || '', purok: a.purok || '', landmark: a.landmark || '', full: a.address || '', manual: !!a.address, addrId: id };
  persistDrafts(); render(); setTimeout(() => initGeo('kc'), 50);
}
function cardBuyPage() {
  const price = cardPrice(), pm = kc.payMethod || 'COD', hasBal = bankBal() >= price;
  return P(['XDRG Card Setup', `<div class="box"><b>1. Card Setup & Payment</b><div class="mu" style="margin-top:4px">Card Fee: <b class="pr">${price ? php(price) : 'FREE'}</b> · Shipping: <b>FREE</b></div><label class="mu" style="margin-top:8px">Payment Method</label><div class="cc" style="margin:4px 0 8px"><button type="button" class="${pm == 'COD' ? 'on' : ''}" onclick="window.kcDraft();window.kc.payMethod='COD';window.render()">COD</button><button type="button" class="${pm == 'XDRG Bank' ? 'on' : ''}" onclick="window.kcDraft();window.kc.payMethod='XDRG Bank';window.render()">XDRG Bank</button></div>${pm == 'XDRG Bank' ? `<div class="dt">XDRG Bank Balance: <b>${peso(bankBal())}</b> · ${price <= 0 || hasBal ? '<span class="oktx">Sufficient balance</span>' : '<span class="cx">Insufficient balance</span>'}</div>` : ''}<label class="mu">Preferred Card PIN, 4–6 digits (optional)</label><input id="kcpin" type="tel" inputmode="numeric" maxlength="6" placeholder="Auto-generated if blank" value="${esc(kc.holderPin || '')}" oninput="window.kc.holderPin=this.value"></div>
<div class="box"><b>2. Complete Delivery Address</b>${S.addrs.length ? `<div class="cc" style="margin:8px 0">${S.addrs.map(a => `<button type="button" class="${kc.addrId == a.id ? 'on' : ''}" onclick="window.kcPick('${a.id}')">${esc(a.label)}</button>`).join('')}</div>` : ''}<label class="mu">Recipient Name *</label><input id="kcn" value="${esc(kc.name || '')}" oninput="window.kc.name=this.value"><label class="mu">Phone Number</label><input id="kcp" type="tel" value="${esc(kc.phone || '')}" oninput="window.kc.phone=this.value">${fullAddrComposerHTML(kc, 'kc')}<div class="tt">Card Fee: <b class="pr">${price ? php(price) : 'FREE'}</b> · Payment: <b>${esc(pm)}</b></div><button type="button" class="btn" onclick="window.cardOrder()">Confirm & Order XDRG Card</button><button type="button" class="btn g" onclick="window.back()">Back</button></div>`]);
}
async function cardOrder() {
  kcDraft();
  if (!String(kc.name || '').trim() || !String(kc.full || '').trim()) return toast('Recipient Name and Full Delivery Address are required');
  const price = cardPrice(), pm = kc.payMethod || 'COD';
  if (pm == 'XDRG Bank' && price > 0 && bankBal() < price) return toast('Insufficient XDRG Bank balance');
  const pin = String(kc.holderPin || '').replace(/\D/g, '').slice(0, 6);
  if (pin && pin.length < 4) return toast('Card PIN must be 4 to 6 digits');
  await once(async () => {
    const base = { p_name: kc.name.trim(), p_phone: (kc.phone || '').trim(), p_address: kc.full.trim(), p_muni: kc.municipality || null, p_brgy: kc.barangay || null };
    let { error } = await sb.rpc('request_card', { ...base, p_province: kc.province || null, p_postal: kc.postal || null, p_purok: kc.purok || null, p_landmark: kc.landmark || null, p_pay_method: pm, p_pin: pin || null });
    if (error && /function request_card|schema cache|42883|PGRST202/i.test(error.message || '')) error = (await sb.rpc('request_card', base)).error;
    if (error) return toast(error.message);
    const { data: lo2 } = await sb.from('orders').select('id,pay_method,total').eq('customer_id', me.id).eq('kind', 'card').order('created_at', { ascending: false }).limit(1);
    const o = lo2 && lo2[0];
    if (o) {
      const amt = Number(o.total || price || 0);
      await sb.from('orders').update({ pay_method: pm, paid_bank: pm == 'XDRG Bank' ? amt : 0, province: (kc.province || '').trim() || null, municipality: kc.municipality || null, barangay: kc.barangay || null, postal_code: (kc.postal || '').trim() || null, purok: kc.purok ? String(kc.purok).trim() : null, landmark: (kc.landmark || '').trim() || null }).eq('id', o.id).catch(() => {});
      if (pm == 'XDRG Bank' && amt > 0) {
        const pay = await sb.rpc('pay_order_with_bank', { p_order: o.id });
        if (pay.error) { await mutateOrder(o.id, { status: 'Cancelled' }); return toast(pay.error.message); }
      }
    }
    if (pin) await sb.from('xdrg_cards').update({ pin }).eq('user_id', me.id).catch(() => {});
    view = null; tab = 'me'; pur = 'all'; toast('XDRG Card ordered'); await reload(false);
  });
}

/* Top-up */
function startTopup() { tp = { method: 'GCash', amount: '', blob: null, prev: '', phone: null }; go('topup'); }
function tpDraft() { if ($('#tpa')) { tp.amount = $('#tpa').value; const n = $('#tpn'); if (n && !n.disabled) tp.phone = n.value; } }
function topupPage() {
  const s = S.shop || {}, g = tp.method == 'GCash', num = g ? s.gcash_number : s.maya_number, nm = g ? s.gcash_name : s.maya_name, ph = prof.phone || tp.phone || '';
  return P(['Request Add Money', `<div class="box"><b>1. Payment Channel</b><div class="cc" style="margin:8px 0"><button type="button" class="${g ? 'on' : ''}" onclick="window.tpDraft();window.tp.method='GCash';window.render()">GCash</button><button type="button" class="${!g ? 'on' : ''}" onclick="window.tpDraft();window.tp.method='Maya';window.render()">Maya</button></div><div class="dt">Send money to <b>${tp.method}</b>:<br>${num ? `<b>${esc(num)}</b> · ${esc(nm || '')}` : '<span class="cx">No number set yet.</span>'}</div></div>
<div class="box"><b>2. Receipt Details</b><label class="mu">Receipt Screenshot</label>${tp.prev ? `<img class="big" src="${tp.prev}" style="max-height:220px;margin-bottom:6px">` : ''}<input type="file" accept="image/*" onchange="window.shrink(this.files[0],b=>{window.tp.blob=b;window.tp.prev=URL.createObjectURL(b);window.tpDraft();window.render()},1000)"><label class="mu">Name</label><input value="${esc(prof.name)}" disabled><label class="mu">Number</label><input id="tpn" type="tel" value="${esc(ph)}" ${prof.phone ? 'disabled' : ''} placeholder="09XXXXXXXXX"><label class="mu">Amount (₱1 – ₱${TOPUP_MAX.toLocaleString()})</label><input id="tpa" type="number" min="1" max="${TOPUP_MAX}" step="0.01" value="${esc(tp.amount)}" placeholder="500"><button type="button" class="btn" onclick="window.tpSubmit()">Submit Request</button><button type="button" class="btn g" onclick="window.back()">Back</button></div>`]);
}
async function tpSubmit() {
  tpDraft(); const amt = parseFloat(tp.amount);
  if (!tp.blob) return toast('Please attach your receipt screenshot');
  if (!(amt > 0 && amt <= TOPUP_MAX)) return toast('Enter a valid amount');
  await once(async () => {
    toast('Sending request...');
    const u = await up(tp.blob, 'proof'); if (!u) return;
    const { error } = await sb.rpc('request_topup', { p_method: tp.method, p_amount: amt, p_proof: u, p_name: prof.name, p_phone: prof.phone || tp.phone || '' });
    if (error) return toast(error.message);
    toast('Request sent'); tp = { method: 'GCash', amount: '', blob: null, prev: '', phone: null }; await load(false); view = 'card'; render();
  });
}

/* Check-in & coins */
function ciState() {
  const t = mnl(new Date()), y = mnl(new Date(Date.now() - 864e5)), l = prof.last_checkin, s = Number(prof.streak || 0), done = l == t, cur = done || l == y ? s : 0;
  let pos = cur == 0 ? 0 : ((cur - 1) % 7) + 1; if (!done && pos == 7) pos = 0;
  return { done, cur, pos, next: CHECKIN[done ? (pos % 7) : pos] };
}
function checkinPage() {
  const c = ciState();
  return P(['Daily Check-in', `<div class="coin"><b>Check in every day</b><div style="margin-top:6px">Streak: ${c.cur} day${c.cur == 1 ? '' : 's'}</div></div><div class="box"><div style="display:flex;gap:4px">${CHECKIN.map((v, i) => `<div class="day ${i < c.pos ? 'on' : ''}">Day ${i + 1}<br><b class="pr">+${v}</b><br>${i < c.pos ? 'Done' : 'Coin'}</div>`).join('')}</div><button type="button" class="btn" style="margin-top:12px" ${c.done ? 'disabled' : ''} onclick="window.doCheckin()">${c.done ? 'Checked in today' : 'CHECK IN (+' + c.next + ' coins)'}</button></div>`]);
}
async function doCheckin() { const { data, error } = await sb.rpc('daily_checkin'); if (error) return toast(error.message); toast('Checked in! +' + data + ' XDRG Coins'); await load(false); render(); }
function coinsPage() {
  const coins = Number(prof.coins || 0);
  return P(['XDRG Coins', `<div class="coin"><div>Available Coins</div><b>${coins.toLocaleString()}</b><div style="margin-top:6px;font-size:12px">Rate: ${PER_PESO} coins per ₱1 coupon</div></div><div class="box"><b>Redeem for Coupon</b><div class="cc" style="margin-top:8px">${COUPONS.map(a => { const need = a * PER_PESO; return `<button type="button" ${coins < need ? 'disabled' : ''} onclick="window.redeemCp(${a},${need})">₱${a}<div class="mu">${need} coins</div></button>`; }).join('')}</div></div><div class="box"><b>My Coupons (${activeCp().length})</b>${activeCp().map(c => `<div class="tr"><b class="pr">${cpLabel(c)}</b><span class="mu">Min ${php(c.min_spend || 0)} · exp ${fdate(c.expires_at)}</span></div>`).join('') || '<p class="mu">No active coupons.</p>'}</div>`]);
}
async function redeemCp(amt, need) { if (!confirm(`Redeem ${need} coins for a ₱${amt} coupon?`)) return; const { error } = await sb.rpc('redeem_coupon', { p_amount: amt, p_coins: need }); if (error) return toast(error.message); toast(`Claimed ₱${amt} coupon`); await load(false); render(); }

/* Load & PayLater */
function startLoad() { lo = { amt: LOADS[0], net: NETS[0], phone: prof.phone || '' }; go('load'); }
function loDraft() { if ($('#lop')) lo.phone = $('#lop').value; }
function loadPage() {
  return P(['Buy Load', `<div class="box"><b>Mobile Number</b><input id="lop" type="tel" value="${esc(lo.phone)}" placeholder="09XXXXXXXXX"><b>Network</b><div class="cc" style="margin:6px 0 10px">${NETS.map(n => `<button type="button" class="${lo.net == n ? 'on' : ''}" onclick="window.loDraft();window.lo.net='${n}';window.render()">${n}</button>`).join('')}</div><b>Load Amount</b><div class="cc" style="margin:6px 0 10px">${LOADS.map(a => `<button type="button" class="${lo.amt == a ? 'on' : ''}" onclick="window.loDraft();window.lo.amt=${a};window.render()">₱${a}</button>`).join('')}</div><button type="button" class="btn" onclick="window.buyLoad()">Buy Load (${lo.amt ? php(lo.amt) : '—'})</button></div><div class="box"><b>Recent Load History</b>${S.loads.length ? S.loads.map(x => `<div class="tr"><div><b>${esc(x.network)} · ${esc(x.phone)}</b><div class="mu">${fdate(x.created_at)}</div></div><b class="pr">${php(x.amount)}</b></div>`).join('') : '<p class="mu" style="margin-top:6px">No load purchases yet.</p>'}</div>`]);
}
async function buyLoad() {
  loDraft(); if (!lo.phone.trim() || !lo.net || !lo.amt) return toast('Enter phone number, network, and amount');
  await once(async () => { const { error } = await sb.rpc('buy_load', { p_phone: lo.phone.trim(), p_network: lo.net, p_amount: lo.amt }); if (error) return toast(error.message); toast('Load sent'); await reload(false); });
}
function paylaterPage() {
  const list = role == 'customer' ? S.paylater.filter(p => p.customer_id == me.id) : S.paylater;
  return P(['XdrgPayLater', list.length ? list.map(p => { const paid = Number(p.paid_amount || 0), t = Number(p.total_amount || 0), pct = t ? Math.min(100, Math.round(paid / t * 100)) : 0; return `<div class="box"><div class="row"><b>Plan #${String(p.id).slice(0, 6).toUpperCase()}</b><span class="mu">${esc(p.status)}</span></div><div class="mu" style="margin-top:4px">Paid ${php(paid)} of ${php(t)} · ${p.months || 1} mo</div><div class="bar"><i style="width:${pct}%"></i></div>${role == 'customer' && p.status == 'active' ? `<button type="button" class="btn s" onclick="window.payInstallment('${p.id}')">Pay Due</button>` : ''}</div>`; }).join('') : '<div class="empty">No PayLater plans yet.</div>']);
}
async function payInstallment(id) { const { error } = await sb.rpc('pay_paylater_due', { p_id: id }); if (error) return toast(error.message); toast('Payment recorded'); await reload(false); }

/* Staff/courier: QR Card / PIN processor, top-up admin, owner bank */
function findOrderByIdInput(raw) {
  const c = String(raw || '').trim().replace(/^#/, '').replace(/^XDRG:/i, '').replace(/^XDRG/i, '').toLowerCase(); if (!c) return null;
  return S.orders.find(o => String(o.id || '').toLowerCase() === c || String(o.id || '').toLowerCase().startsWith(c)) || null;
}
function vcSetMode(m) { if ($('#vc_oid')) vc.order = $('#vc_oid').value; if ($('#vc_pin')) vc.pin = $('#vc_pin').value; vc.mode = m; render(); }
function verifyBox() {
  const mode = vc.mode || 'pin', m = findOrderByIdInput(vc.order);
  const scan = `<button type="button" class="btn o" onclick="window.scanUI('card')">Scan QR Card${vc.secret ? ' (Scanned)' : ''}</button>`;
  const pin = `<input id="vc_pin" type="tel" inputmode="numeric" maxlength="8" placeholder="Insert PIN here${mode == 'qr' ? ' (optional)' : ''}" value="${esc(vc.pin)}" oninput="window.vc.pin=this.value">`;
  return `<div class="box"><b>QR Card / PIN Order Processor</b><p class="mu" style="margin:4px 0 8px">Choose QR or PIN, enter Order ID, then tap Process.</p><div class="cc" style="margin:4px 0 10px"><button type="button" class="${mode == 'qr' ? 'on' : ''}" onclick="window.vcSetMode('qr')">QR Code</button><button type="button" class="${mode == 'pin' ? 'on' : ''}" onclick="window.vcSetMode('pin')">PIN</button></div><label class="mu">Order ID</label><input id="vc_oid" placeholder="e.g. #A1B2C3 or full ID" value="${esc(vc.order)}" oninput="window.vc.order=this.value">${m ? `<div class="dt">Matched: <b>${oid(m)}</b> · <b>${esc(m.customer_name)}</b> · <b class="pr">${peso(m.total)}</b> · ${statusPill(m.status)}</div>` : ''}${mode == 'qr' ? scan + pin : pin + scan}<button type="button" class="btn" onclick="window.vcProcessOrder()">Process</button></div>`;
}
async function vcProcessOrder() {
  if ($('#vc_oid')) vc.order = $('#vc_oid').value; if ($('#vc_pin')) vc.pin = $('#vc_pin').value;
  const o = findOrderByIdInput(vc.order); if (!o) return toast('Please insert a valid Order ID first');
  const mode = vc.mode || 'pin', sec = String(mode == 'qr' ? (vc.secret || vc.pin || '') : (vc.pin || vc.secret || '')).trim();
  if (!sec) return toast(mode == 'qr' ? 'Please scan QR Card or enter PIN' : 'Please insert PIN');
  await once(async () => {
    const { data, error } = await sb.rpc('verify_card_order', { p_order: o.id, p_secret: sec, p_outcome: 'delivered' });
    if (error) return toast(error.message);
    if (data == 'WRONG') return toast('Wrong PIN or QR Card.');
    if (data == 'LOCKED') return toast('Too many wrong attempts.');
    const amt = Number(o.total || 0);
    // Fix: orders paid via XDRG Bank were already debited at checkout; never debit twice.
    if (amt > 0 && o.customer_id && !(Number(o.paid_bank) > 0)) await sb.rpc('bank_debit_order', { p_order: o.id, p_amount: amt }).catch(() => {});
    const res = await mutateOrder(o.id, { status: 'Delivered' }); if (!res.ok) return toast(res.error.message);
    toast(`Order ${oid(o)} processed (${peso(amt)})`); vc = { mode: vc.mode || 'pin', order: '', pin: '', secret: '' }; await reload(false);
  });
}
function topupAdmin() {
  const l = [...S.topups].sort((a, b) => (a.status == 'Pending' ? 0 : 1) - (b.status == 'Pending' ? 0 : 1) || new Date(b.created_at) - new Date(a.created_at)).slice(0, 15);
  return `<div class="box"><b>Add Money Requests</b>${l.length ? l.map(t => `<div class="tr" style="align-items:flex-start"><div><b>${esc(t.name)}</b> · ${t.method}<div class="mu">${fdate(t.created_at)} ${ftime(t.created_at)} · ${esc(t.phone) || 'no number'}</div>${t.proof_url ? `<img src="${esc(t.proof_url)}" style="width:80px;border-radius:8px;margin-top:4px;cursor:pointer" onclick="window.viewImg(this.src)">` : ''}${topupBtns(t)}</div><b class="pr">${peso(t.amount)}</b></div>`).join('') : '<p class="mu" style="margin-top:6px">No requests yet.</p>'}</div>`;
}
function ownerBank() { return `<div class="box"><b>XDRG Bank · Shop Earnings</b><div class="pr" style="font-size:22px;margin:4px 0">${peso(bankBal())}</div>${S.btx.length ? S.btx.slice(0, 10).map(txRow).join('') : '<p class="mu">No transactions yet.</p>'}</div>`; }
Object.assign(PG, { card: cardPage, cardbuy: cardBuyPage, topup: topupPage, coins: coinsPage, checkin: checkinPage, load: loadPage, paylater: paylaterPage });
