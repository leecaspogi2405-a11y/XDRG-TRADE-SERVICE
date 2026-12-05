'use strict';
/* Order display + order actions (shared by customer, staff, courier). */
const trk = o => {
  if (o.status == 'Cancelled') return '<div class="cx">Order cancelled</div>';
  const i = ST.indexOf(o.status);
  return '<div class="tk">' + ST.map((s, k) => `<div class="st ${k <= i ? 'on' : ''}"><i></i>${s}</div>`).join('') + `<div class="st ${o.proof_url ? 'on' : ''}"><i></i>Proof of delivery${o.proof_url ? `<br><img class="pf" src="${esc(o.proof_url)}" onclick="window.viewImg(this.src)">` : ''}</div></div>`;
};
const its = (o, rate) => (o.items || []).map(i => {
  let r = '';
  if (rate && i.id && o.status == 'Delivered') {
    const m = myRate(o.id, i.id);
    r = m ? `<span class="star">${'★'.repeat(m.stars)}${'☆'.repeat(5 - m.stars)}</span>` : `<button type="button" class="btn s o" onclick="window.rateUI('${o.id}','${i.id}')">Rate</button>`;
  }
  return `<div class="it">${i.img ? `<img src="${esc(i.img)}">` : ''}<div style="flex:1">${esc(i.n)}${i.v ? ` · ${esc(i.v)}` : ''}${i.flash ? ' (Flash)' : ''}<div class="mu">${php(i.p)} × ${i.q}</div></div>${r}</div>`;
}).join('');
const det = o => {
  const rd = S.couriers.find(c => c.email == o.courier_email);
  const extra = [o.landmark, o.purok ? 'Purok ' + o.purok : '', o.barangay ? 'Brgy. ' + o.barangay : '', o.municipality, [o.province, o.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return `<div class="dt"><div><b>Order ID:</b> ${esc(oid(o))}</div><div><b>Name:</b> ${esc(o.customer_name)}</div><div><b>Address:</b> ${esc(o.address)}</div>${extra ? `<div class="mu"><b>Breakdown:</b> ${esc(extra)}</div>` : ''}<div><b>Phone:</b> ${esc(o.phone) || '—'}</div><div><b>Courier:</b> ${esc(o.courier_name) || '—'}${rd ? ` · Rider: ${esc(rd.name)} (${esc(rd.email)})` : ''}</div><div><b>Coupon:</b> ${Number(o.coupon_amount) > 0 ? php(o.coupon_amount) + ' off' : 'None'}</div><div><b>Payment:</b> ${esc(o.pay_method || 'COD')}${o.pay_months ? ` (${o.pay_months} month${o.pay_months > 1 ? 's' : ''})` : ''}</div></div>`;
};
const tot = o => `<div class="tt">Subtotal ${php(o.subtotal || o.total)}${Number(o.coupon_amount) > 0 ? ` · Coupon −${php(o.coupon_amount)}` : ''}${Number(o.card_discount) > 0 ? ` · XDRG Card ${CARD_OFF}% −${php(o.card_discount)}` : ''}${o.kind == 'card' ? '' : ` · Shipping ${Number(o.shipping_fee) > 0 ? '+' + php(o.shipping_fee) : 'FREE'}`}<br><b class="pr">Total ${php(o.total)}</b>${Number(o.paid_bank) > 0 ? `<br>Paid with XDRG Bank (${peso(o.paid_bank)})` : ''}</div>`;
const isBank = o => o.pay_method == 'XDRG Bank';
const msgBtn = o => {
  if (role == 'customer') { const ow = S.people.find(p => p.role == 'owner'); return ow ? `<button type="button" class="btn o" onclick="window.go('chat','${ow.id}')">Message shop</button>` : ''; }
  return `<button type="button" class="btn o" onclick="window.go('chat','${o.customer_id}')">Message customer</button>`;
};
const wbBtn = o => `<button type="button" class="btn o" onclick="window.wbOpen('${o.id}')">Print Waybill</button>`;
const trackBtn = o => MOVING.includes(o.status) && o.courier_email ? `<button type="button" class="btn o" onclick="window.go('track','${o.id}')">Track Rider</button>` : '';
const scanBtn = () => `<div class="box"><button type="button" class="btn" style="margin:0" onclick="window.scanUI()">Scan Waybill (update status)</button></div>`;

async function mutateOrder(orderId, patch) {
  const { error } = await sb.from('orders').update(patch).eq('id', orderId);
  if (!error) return { ok: true };
  if (/permission denied|row-level security|violates/i.test(error.message || '')) {
    if (Object.prototype.hasOwnProperty.call(patch, 'courier_email')) {
      const r1 = await sb.rpc('assign_rider', { p_order: orderId, p_courier_email: patch.courier_email, p_courier_name: patch.courier_name || patch.courier_email, p_status: patch.status || null });
      if (!r1.error) return { ok: true };
    }
    const r2 = await sb.rpc('update_order_staff', { p_order: orderId, p_patch: patch });
    if (!r2.error) return { ok: true };
  }
  return { ok: false, error };
}
async function upd(id, patch) {
  const res = await mutateOrder(id, patch);
  if (!res.ok) return toast(res.error.message);
  toast('Updated'); await reload(false);
}
function assignRiderUI(o) {
  if (!isStaff() || FINAL.includes(o.status)) return '';
  if (!S.couriers.length) return '<div class="mu" style="margin-top:6px">No riders registered in Team yet.</div>';
  const cur = (o.courier_email || '').toLowerCase();
  return `<div class="dt" style="margin-top:8px"><b>Assign Rider</b><div style="display:flex;gap:6px;align-items:center;margin-top:6px"><select id="ar_${esc(o.id)}" style="margin:0;flex:1"><option value="">-- Choose rider --</option>${S.couriers.map(c => `<option value="${esc(c.email)}" ${cur == (c.email || '').toLowerCase() ? 'selected' : ''}>${esc(c.name)} (${esc(c.email)})</option>`).join('')}</select><button type="button" class="btn s" onclick="window.assignRider('${o.id}')">Assign</button></div></div>`;
}
async function assignRider(orderId) {
  const sel = document.getElementById('ar_' + orderId), email = sel ? sel.value.trim().toLowerCase() : '';
  if (!email) return toast('Please choose a rider first');
  const rd = S.couriers.find(c => (c.email || '').toLowerCase() == email), o = S.orders.find(x => x.id == orderId);
  const next = o && o.status == 'Preparing' ? 'Courier accepted' : (o ? o.status : 'Courier accepted');
  await once(async () => {
    const res = await mutateOrder(orderId, { courier_email: rd ? rd.email : email, courier_name: rd ? (rd.name || rd.email) : email, status: next });
    if (!res.ok) return toast(res.error.message);
    if (o && o.customer_id) await sb.from('notifications').insert({ user_id: o.customer_id, kind: 'order', ref: orderId, title: `Rider Assigned (${oid(o)})`, body: `${rd ? rd.name : email} is assigned to deliver your order.` }).catch(() => {});
    toast(`Assigned to ${rd ? rd.name : email}`); await reload(false);
  });
}
async function cancelOrder(id) {
  const o = S.orders.find(x => x.id == id);
  if (!o) return toast('Order not found');
  if (FINAL.includes(o.status)) return toast('This order is already ' + o.status.toLowerCase());
  if (!isStaff() && !CANCELABLE.includes(o.status)) return toast('Order can no longer be cancelled at ' + o.status + ' stage.');
  if (!confirm(`Cancel order ${oid(o)}?`)) return;
  await once(async () => {
    const res = await mutateOrder(id, { status: 'Cancelled' });
    if (!res.ok) return toast('Cannot cancel order: ' + (res.error && res.error.message ? res.error.message : 'Permission denied'));
    if (Number(o.paid_bank) > 0 || isBank(o)) {
      const amt = Number(o.paid_bank || o.total || 0);
      if (amt > 0) await sb.rpc('bank_refund_order', { p_order: o.id, p_amount: amt }).catch(async () => { await sb.rpc('bank_credit', { p_user: o.customer_id, p_amount: amt, p_note: `Refund cancelled order ${oid(o)}` }).catch(() => {}); });
    }
    if (o.coupon_id) await sb.from('coupons').update({ used: false, used_at: null }).eq('id', o.coupon_id).catch(() => {});
    if (o.customer_id && o.customer_id != me.id) await sb.from('notifications').insert({ user_id: o.customer_id, kind: 'order', ref: o.id, title: `Order Cancelled (${oid(o)})`, body: `Order ${oid(o)} has been cancelled.` }).catch(() => {});
    toast(`Order ${oid(o)} cancelled`); await reload(false);
  });
}
