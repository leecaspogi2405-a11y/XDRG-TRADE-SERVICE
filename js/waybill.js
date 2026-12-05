'use strict';
/* Waybill (print/PDF), QR/barcode, shop settings, shipping fees, brand images. */
const wbm = n => '₱ ' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function barSvg(v) {
  try {
    if (!window.JsBarcode) throw 0;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    JsBarcode(s, v, { format: 'CODE128', displayValue: false, margin: 0, height: 62, width: 2 });
    const w = parseFloat(s.getAttribute('width')) || 300, h = parseFloat(s.getAttribute('height')) || 62;
    ['x', 'y', 'style'].forEach(a => s.removeAttribute(a));
    s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('width', '100%'); s.setAttribute('height', '62'); s.setAttribute('preserveAspectRatio', 'none');
    return s.outerHTML;
  } catch (e) { return '<div style="height:62px;border:1px dashed #8fa0c8;text-align:center;line-height:62px;color:#4d5d85;font-size:11px">[barcode]</div>'; }
}
function qrSvg(v, size = 70) {
  try {
    if (!window.qrcode) throw 0;
    const c = qrcode(0, 'M'); c.addData(v); c.make();
    return c.createSvgTag({ scalable: true, margin: 0 }).replace('<svg ', `<svg width="${size}" height="${size}" `);
  } catch (e) { return '<div style="font-weight:700;color:#4d5d85">QR</div>'; }
}
function wbHTML(o) {
  const sh = S.shop || {}, rd = S.couriers.find(c => c.email == o.courier_email), code = String(o.id || '').slice(0, 6).toUpperCase();
  const pm = o.pay_method || 'COD', cod = pm == 'COD', bank = pm == 'XDRG Bank', paid = bank || pm == 'XDRG Card';
  const items = o.items || [], show = items.slice(0, 3), more = items.length - show.length;
  const hf = "color:#fff;font-family:'Chakra Petch',sans-serif;font-weight:700;font-size:28px;line-height:1;letter-spacing:1px", hs = 'color:#8db8ff;font-weight:700;font-size:14px;letter-spacing:4px;margin-top:6px';
  const lab = 'font-size:11px;font-weight:700;letter-spacing:2px;color:#1f6bff', mut = 'color:#4d5d85';
  const line = (a, b) => `<div style="display:flex;justify-content:space-between;${mut}"><span>${a}</span><span>${b}</span></div>`;
  const cell = (t, v) => `<div style="flex:1;background:#f1f5ff;border-radius:8px;padding:8px 12px"><div style="font-size:10px;font-weight:700;letter-spacing:2px;${mut}">${t}</div><div style="font-weight:700;margin-top:2px">${v}</div></div>`;
  const logo = (u, l, sz, fit) => u ? `<img src="${esc(u)}" alt="${l}" style="width:${sz}px;height:${sz}px;border-radius:12px;object-fit:${fit}">` : `<div style="width:${sz}px;height:${sz}px;border-radius:12px;border:2px dashed #3a5aa8;display:flex;align-items:center;justify-content:center;color:#8db8ff;font-size:11px;text-align:center">${l}</div>`;
  return `<div style="width:600px;height:900px;box-sizing:border-box;background:#fff;color:#0b1b3f;font-family:'Inter',sans-serif;font-size:13px;display:flex;flex-direction:column;border:3px solid #061a4a;overflow:hidden">
<div style="background:#061a4a;padding:12px 16px;display:flex;align-items:center;gap:14px"><div style="flex:1;display:flex;align-items:center;gap:12px">${logo(sh.courier_logo, 'Courier logo', 108, 'cover')}<div><div style="${hf}">XDRG</div><div style="${hs}">COURIER</div></div></div><div style="width:2px;align-self:stretch;background:#1f6bff"></div><div style="flex:1;display:flex;align-items:center;justify-content:flex-end;gap:12px"><div style="text-align:right"><div style="${hf}">XDRG</div><div style="${hs}">SHOP</div></div>${logo(sh.shop_logo, 'Shop logo', 88, 'contain')}</div></div>
<div style="background:#1f6bff;color:#fff;display:flex;justify-content:space-between;padding:8px 18px;font-family:'Chakra Petch',sans-serif;font-weight:700;font-size:16px;letter-spacing:2px"><span>WAYBILL</span><span>${bank ? 'PAID · XDRG BANK' : paid ? 'PAID · XDRG CARD' : cod ? 'CASH ON DELIVERY' : 'XDRGPAYLATER'}</span></div>
<div style="padding:12px 18px 4px;display:flex;align-items:center;gap:16px"><div style="flex:1">${barSvg('XDRG' + code)}<div style="font-family:'Chakra Petch',sans-serif;font-weight:600;font-size:13px;letter-spacing:6px;text-align:center;margin-top:4px">XDRG ${code}</div></div><div style="text-align:right;border-left:2px solid #cfd8ee;padding-left:16px"><div style="font-size:11px;font-weight:700;color:#4d5d85;letter-spacing:2px">ORDER ID</div><div style="font-family:'Chakra Petch',sans-serif;font-weight:700;font-size:32px;line-height:1.1">#${code}</div><div style="font-size:12px;${mut}">${fdate(o.created_at)}</div></div></div>
<div style="padding:8px 18px 0;display:flex;gap:10px"><div style="flex:1;border:1.5px solid #cfd8ee;border-radius:8px;padding:10px 12px"><div style="${lab}">FROM · SHOP OWNER</div><div style="font-size:17px;font-weight:700;margin-top:4px">XDRG Shop</div><div style="${mut};margin-top:2px">Owner: XDRG Shop</div><div style="${mut}">${esc(sh.shop_phone) || '—'}</div><div style="${mut}">${esc(sh.shop_address) || '—'}</div></div><div style="flex:1;border:2px solid #061a4a;border-radius:8px;padding:10px 12px"><div style="${lab}">TO · CUSTOMER</div><div style="font-size:17px;font-weight:700;margin-top:4px">${esc(o.customer_name)}</div><div style="margin-top:2px">${esc(o.phone) || '—'}</div><div>${esc(o.address)}</div></div></div>
<div style="padding:10px 18px 0;display:flex;gap:10px">${cell('COURIER', esc(o.courier_name) || '—')}${cell('RIDER', esc(rd ? rd.name : 'Not assigned yet'))}${cell('PAYMENT', paid ? 'PAID' : cod ? 'COD' : 'PAYLATER')}</div>
<div style="margin:10px 18px 0;border:1.5px solid #cfd8ee;border-radius:8px;padding:10px 12px"><div style="${lab}">PACKAGE</div>${show.map(i => `<div style="display:flex;justify-content:space-between;gap:10px;margin-top:5px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(i.n)}${i.v ? ' (' + esc(i.v) + ')' : ''} × ${i.q}</span><span style="font-weight:600;white-space:nowrap">${wbm(i.p * i.q)}</span></div>`).join('')}${more > 0 ? `<div style="${mut};margin-top:5px">+ ${more} more item${more > 1 ? 's' : ''}</div>` : ''}<div style="border-top:1px dashed #b7c3e3;margin-top:8px;padding-top:6px">${line('Subtotal', wbm(o.subtotal || o.total))}${line('Coupon', '− ' + wbm(o.coupon_amount))}${Number(o.card_discount) > 0 ? line('XDRG Card ' + CARD_OFF + '%', '− ' + wbm(o.card_discount)) : ''}${o.kind == 'card' ? '' : line('Shipping', Number(o.shipping_fee) > 0 ? wbm(o.shipping_fee) : 'FREE')}</div></div>
<div style="margin:10px 18px 0;background:#061a4a;border-radius:8px;padding:10px 16px;display:flex;align-items:center;justify-content:space-between"><div style="color:#8db8ff;font-weight:700;font-size:12px;letter-spacing:3px">AMOUNT TO COLLECT</div><div style="color:#fff;font-family:'Chakra Petch',sans-serif;font-weight:700;font-size:38px;line-height:1.1">${wbm(cod ? o.total : 0)}</div></div>
<div style="margin:auto 18px 0;padding-bottom:12px"><div style="display:flex;gap:10px"><div style="flex:1;border:1.5px dashed #8fa0c8;border-radius:8px;padding:8px 12px;height:78px;box-sizing:border-box"><div style="font-size:10px;font-weight:700;letter-spacing:2px;${mut}">RECEIVER SIGNATURE / DATE</div></div><div style="width:78px;height:78px;border:1.5px solid #cfd8ee;border-radius:8px;display:flex;align-items:center;justify-content:center;box-sizing:border-box">${qrSvg('XDRG:' + o.id)}</div></div><div style="text-align:center;font-size:11px;${mut};margin-top:8px">${bank ? 'Customer: show XDRG Card (PIN or QR) to rider · ' : ''}Thank you for choosing XDRG!</div></div></div>`;
}
function wbOpen(id) {
  const o = S.orders.find(x => x.id == id); if (!o) return;
  mod(`<div class="row"><b>Waybill ${oid(o)}</b><button type="button" class="btn s g" onclick="window.mod()">Close</button></div><div style="background:#e9edf7;border-radius:10px;padding:8px;overflow:hidden;margin-top:8px"><div style="width:312px;max-width:100%;height:468px;margin:auto"><div style="transform:scale(.52);transform-origin:0 0;width:600px;height:900px">${wbHTML(o)}</div></div></div><button type="button" class="btn" onclick="window.wbPrint('${id}')">Print / Save PDF</button>`);
}
function wbPrint(id) {
  const o = S.orders.find(x => x.id == id); if (!o) return;
  $('#wbp').innerHTML = `<div style="width:384px;height:576px;overflow:hidden"><div style="transform:scale(.64);transform-origin:0 0;width:600px;height:900px">${wbHTML(o)}</div></div>`;
  setTimeout(() => window.print(), 150);
}
window.addEventListener('afterprint', () => { const w = $('#wbp'); if (w) w.innerHTML = ''; });

/* Shop settings (owner/admin Profile tab) */
function imgBox(u, id, col, t, dark) {
  const eid = esc(id), ecol = esc(col);
  return `<div style="flex:1;text-align:center;min-width:120px"><div class="mu">${esc(t)}</div><div style="background:${dark ? '#061a4a' : '#eef1f8'};border-radius:10px;padding:6px;height:92px;display:flex;align-items:center;justify-content:center;margin-top:4px">${u ? `<img src="${esc(u)}" style="max-width:100%;max-height:80px">` : '<span class="mu">No image yet</span>'}</div><button type="button" class="btn s o" style="margin-top:6px" onclick="document.getElementById('${eid}').click()">Upload</button><input id="${eid}" type="file" accept="image/png,image/jpeg,image/webp" hidden onchange="window.wbLogo(this,'${ecol}')"></div>`;
}
function wbSettings() {
  const s = S.shop || {};
  return `<div class="box"><b>Shop Settings</b><div class="row" style="align-items:flex-start;gap:12px;margin-top:8px">${imgBox(s.courier_logo, 'wl1', 'courier_logo', 'Courier logo', 1)}${imgBox(s.shop_logo, 'wl2', 'shop_logo', 'Shop logo', 1)}</div>
<label class="mu" style="display:block;margin-top:10px">Shop phone number</label><input id="wsp" type="tel" value="${esc(s.shop_phone)}" placeholder="09XXXXXXXXX">
<label class="mu">Shop address</label><textarea id="wsa" rows="2" placeholder="Street, Barangay, City, Province">${esc(s.shop_address)}</textarea>
<label class="mu">Auto-cancel orders after (minutes, 0 = off)</label><input id="wac" type="number" min="0" max="10080" value="${Number(s.auto_cancel_minutes || 0)}">
<label class="mu">Default shipping fee</label><input id="wdf" type="number" min="0" value="${Number(s.default_shipping ?? 179)}">
<b style="display:block;margin-top:8px">Add Money Accounts</b>
<label class="mu">GCash name</label><input id="wgn" value="${esc(s.gcash_name)}"><label class="mu">GCash number</label><input id="wgp" type="tel" value="${esc(s.gcash_number)}" placeholder="09XXXXXXXXX">
<label class="mu">Maya name</label><input id="wmn" value="${esc(s.maya_name)}"><label class="mu">Maya number</label><input id="wmp" type="tel" value="${esc(s.maya_number)}" placeholder="09XXXXXXXXX">
<button type="button" class="btn" onclick="window.wbSave()">Save settings</button></div>
<div class="box"><b>Shipping Fees</b>${S.ship.map(f => `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--bd)"><div><b>${esc(f.place)}</b><div class="mu">${esc(f.municipality)}</div></div><span><b class="pr">${php(f.fee)}</b> <button type="button" class="btn s o" onclick="window.feeUI('${f.id}')">Edit</button></span></div>`).join('') || '<p class="mu" style="margin-top:6px">No places yet.</p>'}<button type="button" class="btn o" onclick="window.feeUI()">+ Add place</button></div>
<div class="box"><b>XDRG Card images</b><div class="row" style="align-items:flex-start;gap:12px;margin-top:8px">${imgBox(s.card_front, 'wl3', 'card_front', 'Front (Image 1)', 0)}${imgBox(s.card_back, 'wl4', 'card_back', 'Back (Image 2)', 0)}</div></div>`;
}
function wbLogo(el, col) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  toast('Uploading image...');
  shrink(f, async b => {
    const u = await up(b, 'brand'); if (!u) return;
    const { error } = await sb.from('shop_settings').upsert({ id: 1, [col]: u, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    S.shop = { ...S.shop, [col]: u }; toast('Image saved'); render();
  }, 900, 'png');
}
async function wbSave() {
  const v = id => $('#' + id).value.trim();
  const row = { id: 1, shop_phone: v('wsp'), shop_address: v('wsa'), auto_cancel_minutes: Math.max(0, parseInt($('#wac').value) || 0), default_shipping: Math.max(0, parseFloat($('#wdf').value) || 0), gcash_name: v('wgn'), gcash_number: v('wgp'), maya_name: v('wmn'), maya_number: v('wmp'), updated_at: new Date().toISOString() };
  const { error } = await sb.from('shop_settings').upsert(row);
  if (error) return toast(error.message);
  S.shop = { ...S.shop, ...row }; toast('Settings saved');
}
function feeUI(id) {
  const f = id ? S.ship.find(x => x.id == id) : { municipality: 'Anda', place: '', fee: '' };
  mod(`<h3>${id ? 'Edit' : 'New'} shipping fee</h3><label class="mu">Municipality</label><input id="fm" value="${esc(f.municipality)}"><label class="mu">Barangay</label><input id="fp2" value="${esc(f.place)}" placeholder="Poblacion/Bayan"><label class="mu">Fee (₱)</label><input id="ff" type="number" min="0" value="${esc(f.fee)}"><button type="button" class="btn" onclick="window.feeSave('${id || ''}')">Save</button>${id ? `<button type="button" class="btn g" onclick="window.feeDel('${id}')">Delete</button>` : ''}<button type="button" class="btn o" onclick="window.mod()">Cancel</button>`);
}
async function feeSave(id) {
  const row = { municipality: $('#fm').value.trim(), place: $('#fp2').value.trim(), fee: parseFloat($('#ff').value) };
  if (!row.municipality || !row.place || !(row.fee >= 0)) return toast('Fill in all fields');
  const { error } = id ? await sb.from('shipping_fees').update(row).eq('id', id) : await sb.from('shipping_fees').insert(row);
  if (error) return toast(error.message);
  mod(); toast('Saved'); await load(false); render();
}
async function feeDel(id) {
  if (!confirm('Delete this shipping fee?')) return;
  const { error } = await sb.from('shipping_fees').delete().eq('id', id);
  toast(error ? error.message : 'Deleted'); mod(); await load(false); render();
}
