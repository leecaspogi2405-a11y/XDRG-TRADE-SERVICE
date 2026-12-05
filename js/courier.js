'use strict';
/* Courier: Deliveries, Collect, accept, proof of delivery. */
function cour() {
  const em = (me.email || '').toLowerCase(), mine = S.orders.filter(o => (o.courier_email || '').toLowerCase() == em);
  if (tab == 'collect') {
    const cod = mine.filter(o => o.status == 'Delivered' && (o.pay_method || 'COD') == 'COD'), sum = cod.reduce((a, o) => a + Number(o.total || 0), 0);
    return `<div class="box"><b>COD Collected</b><div class="pr" style="font-size:24px;margin:6px 0">${php(sum)}</div><div class="mu">${cod.length} delivered COD order(s)</div></div>` + cod.map(o => `<div class="box"><div class="row"><b>${oid(o)}</b><b class="pr">${php(o.total)}</b></div><div class="mu">${esc(o.customer_name)} · ${fdate(o.created_at)}</div></div>`).join('');
  }
  if (tab == 'profile') return profileTab();
  const avail = S.orders.filter(o => o.status == 'Waiting for Courier');
  const sb2 = o => typeof shareBtn == 'function' ? shareBtn(o) : '';
  return scanBtn() +
    (shareDenied ? '<div class="box"><div class="cx">Location permission is blocked</div><button type="button" class="btn o" style="margin-top:6px" onclick="window.permUI()">⚙️ Open Permissions</button></div>' : '') +
    (avail.length ? `<div class="box"><b>Available Pickups (${avail.length})</b>${avail.map(o => `<div class="dt"><div class="row"><b>${oid(o)}</b><span class="pr">${php(o.total)}</span></div><div>${esc(o.customer_name)} · ${esc(o.address)}</div><button type="button" class="btn s" style="margin-top:6px" onclick="window.acceptOrder('${o.id}')">Accept Delivery</button></div>`).join('')}</div>` : '') +
    (mine.length ? mine.map(o => { const hold = isBank(o) && o.status == 'Ongoing'; return `<div class="box"><div class="row"><b>${oid(o)}</b>${statusPill(o.status)}</div><div class="mu" style="margin-top:4px">${fdate(o.created_at)}</div>${its(o)}${det(o)}${tot(o)}${sb2(o)}${wbBtn(o)}${msgBtn(o)}${o.status == 'Courier accepted' ? `<button type="button" class="btn" onclick="window.upd('${o.id}',{status:'Shipping'})">Start Shipping</button>` : ''}${o.status == 'Shipping' ? `<button type="button" class="btn" onclick="window.upd('${o.id}',{status:'Ongoing'})">Out for Delivery (Ongoing)</button>` : ''}${o.status == 'Ongoing' && !hold ? `<button type="button" class="btn" onclick="window.deliverUI('${o.id}')">Mark as Delivered</button>` : ''}${hold ? '<p class="mu" style="margin-top:6px">Paid with XDRG Bank. Go to Profile → QR Card / PIN Order Processor to process.</p>' : ''}</div>`; }).join('') : '<div class="empty">No assigned deliveries yet.</div>');
}
async function acceptOrder(id) {
  const res = await mutateOrder(id, { status: 'Courier accepted', courier_email: me.email, courier_name: prof.name || me.email });
  if (!res.ok) return toast(res.error.message);
  toast('Delivery accepted'); await reload(false);
}
function deliverUI(id) {
  rblob = null;
  mod(`<h3>Proof of Delivery</h3><p class="mu" style="margin:6px 0">Attach a photo of the delivered parcel.</p><input type="file" accept="image/*" capture="environment" onchange="window.shrink(this.files[0],b=>window.rblob=b,800)"><button type="button" class="btn" onclick="window.deliverSave('${id}')">Confirm Delivered</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`);
}
async function deliverSave(id) {
  await once(async () => {
    let proof_url = null;
    if (rblob) { const u = await up(rblob, 'proofs'); if (!u) return; proof_url = u; }
    const res = await mutateOrder(id, { status: 'Delivered', proof_url });
    if (!res.ok) return toast(res.error.message);
    mod(); toast('Order delivered'); await reload(false);
  });
}
