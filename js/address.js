'use strict';
/* Philippine address composer (PSGC dropdowns), saved addresses. */
const zipKey = s => String(s || '').toLowerCase().replace(/^(city of|municipality of)\s+/, '').replace(/\s+city$/, '').trim();
async function pj(path) {
  const k = 'psgc' + path, cached = lsGet(k, null); if (cached) return cached;
  const r = await fetch(PSGC + path); if (!r.ok) throw new Error('PSGC ' + r.status);
  const j = (await r.json()).map(x => ({ code: x.code, name: x.name })).sort((a, b) => a.name.localeCompare(b.name));
  lsSet(k, j); return j;
}
const optsAZ = (list, sel, ph) => {
  const g = {}; list.forEach(x => { const l = (x.name[0] || '#').toUpperCase(); (g[l] = g[l] || []).push(x); });
  return `<option value="">${ph}</option>` + Object.entries(g).sort((a, b) => a[0].localeCompare(b[0])).map(([l, a]) => `<optgroup label="${l}">${a.map(x => `<option value="${esc(x.code)}" data-n="${esc(x.name)}" ${x.name == sel ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('');
};
function fullAddrComposerHTML(st, pfx) {
  const off = !!st.offline;
  return `<label class="mu">Country</label><input value="Philippines" disabled>
${off ? `<label class="mu">Province *</label><input id="${pfx}_prov" value="${esc(st.province || '')}" oninput="window.geoManualInput('${pfx}')" placeholder="Pangasinan">
<label class="mu">Municipality / City *</label><input id="${pfx}_muni" value="${esc(st.municipality || '')}" oninput="window.geoManualInput('${pfx}')" placeholder="Anda">
<label class="mu">Barangay *</label><input id="${pfx}_brgy" value="${esc(st.barangay || '')}" oninput="window.geoManualInput('${pfx}')" placeholder="Poblacion">`
: `<label class="mu">Province (A–Z) *</label><select id="${pfx}_p" onchange="window.geoProv('${pfx}',this)"><option value="">Loading provinces...</option></select>
<label class="mu">Municipality / City (A–Z) *</label><select id="${pfx}_m" onchange="window.geoMuni('${pfx}',this)"><option value="">Select province first</option></select>
<label class="mu">Barangay (A–Z) *</label><select id="${pfx}_b" onchange="window.geoBrgy('${pfx}',this)"><option value="">Select municipality first</option></select>`}
<label class="mu">Postal Code</label><input id="${pfx}_z" value="${esc(st.postal || '')}" oninput="window.geoField('${pfx}','postal',this.value,true)" placeholder="Auto" ${ZIP[zipKey(st.municipality)] ? 'readonly' : ''}>
<label class="mu">Purok / Sitio / Street</label><input id="${pfx}_k" value="${esc(st.purok || '')}" oninput="window.geoField('${pfx}','purok',this.value,true)" placeholder="Purok 2 / Street">
<label class="mu">Landmark</label><input id="${pfx}_l" list="${pfx}_land" value="${esc(st.landmark || '')}" oninput="window.geoField('${pfx}','landmark',this.value,true)" placeholder="Elementary School / Hall">
<datalist id="${pfx}_land"><option>Elementary School</option><option>High School</option><option>Home</option><option>Barangay Hall</option><option>Company</option></datalist>
<label class="mu">Full Delivery Address *</label><textarea id="${pfx}_f" rows="3" oninput="window.geoFullEdit('${pfx}',this.value)">${esc(st.full || '')}</textarea>
<button type="button" class="btn s o" onclick="window.geoRebuild('${pfx}')">Auto-build Full Address</button>`;
}
const getGeoState = pfx => pfx == 'kc' ? kc : pfx == 'ck' ? ck : AE;
function syncGeoDraft(pfx) {
  const st = getGeoState(pfx); if (!st) return;
  const g = id => document.getElementById(pfx + '_' + id);
  if (g('prov')) st.province = g('prov').value;
  if (g('muni')) st.municipality = g('muni').value;
  if (g('brgy')) st.barangay = g('brgy').value;
  if (g('z')) st.postal = g('z').value;
  if (g('k')) st.purok = g('k').value;
  if (g('l')) st.landmark = g('l').value;
  if (g('f')) st.full = g('f').value;
  persistDrafts();
}
function geoCompose(pfx) {
  const st = getGeoState(pfx); if (!st || st.manual) return;
  const parts = [st.landmark, st.purok ? (/^purok\b/i.test(st.purok.trim()) ? st.purok.trim() : `Purok ${st.purok.trim()}`) : '', st.barangay ? `Brgy. ${st.barangay}` : '', st.municipality, [st.province, st.postal].filter(Boolean).join(' '), 'Philippines'].filter(x => String(x || '').trim());
  st.full = parts.join(', ');
  const f = document.getElementById(pfx + '_f'); if (f) f.value = st.full;
  persistDrafts();
}
function geoApplyZip(pfx) {
  const st = getGeoState(pfx); if (!st) return;
  const z = ZIP[zipKey(st.municipality)];
  if (z) st.postal = z; else if (!st.postal || Object.values(ZIP).includes(st.postal)) st.postal = '';
  const e = document.getElementById(pfx + '_z'); if (e) { e.value = st.postal || ''; e.readOnly = !!z; }
}
function geoField(pfx, prop, val, compose) { const st = getGeoState(pfx); if (!st) return; st[prop] = val; if (compose) geoCompose(pfx); persistDrafts(); }
function geoManualInput(pfx) {
  const st = getGeoState(pfx); if (!st) return;
  const v = id => (document.getElementById(pfx + '_' + id) || {}).value || '';
  st.province = v('prov'); st.municipality = v('muni'); st.barangay = v('brgy');
  geoApplyZip(pfx); geoCompose(pfx); persistDrafts();
}
function geoFullEdit(pfx, val) { const st = getGeoState(pfx); if (!st) return; st.full = val; st.manual = true; persistDrafts(); }
function geoRebuild(pfx) { const st = getGeoState(pfx); if (!st) return; st.manual = false; geoCompose(pfx); }
async function initGeo(pfx) {
  const st = getGeoState(pfx); if (!st || st.offline) return;
  try {
    const pv = [...await pj('/provinces/'), { code: 'NCR', name: 'Metro Manila (NCR)' }].sort((a, b) => a.name.localeCompare(b.name));
    const s = document.getElementById(pfx + '_p'); if (!s) return;
    s.innerHTML = optsAZ(pv, st.province, 'Select province');
    const o = pv.find(x => x.name == st.province); if (o) await geoLoadMunis(pfx, o.code);
  } catch (e) { st.offline = true; if (pfx == 'AE') addrUI(st.id || undefined, true); else render(); }
}
async function geoLoadMunis(pfx, code) {
  const st = getGeoState(pfx);
  try {
    const l = await pj(code == 'NCR' ? '/regions/130000000/cities-municipalities/' : `/provinces/${code}/cities-municipalities/`);
    const s = document.getElementById(pfx + '_m'); if (s) s.innerHTML = optsAZ(l, st.municipality, 'Select municipality / city');
    const o = l.find(x => x.name == st.municipality); if (o) await geoLoadBrgys(pfx, o.code);
  } catch (e) { toast('Could not load municipalities'); }
}
async function geoLoadBrgys(pfx, code) {
  const st = getGeoState(pfx);
  try { const l = await pj(`/cities-municipalities/${code}/barangays/`); const s = document.getElementById(pfx + '_b'); if (s) s.innerHTML = optsAZ(l, st.barangay, 'Select barangay'); }
  catch (e) { toast('Could not load barangays'); }
}
function geoProv(pfx, el) {
  const st = getGeoState(pfx), o = el.selectedOptions[0];
  st.province = o && o.value ? o.dataset.n : ''; st.municipality = ''; st.barangay = ''; geoApplyZip(pfx);
  const m = document.getElementById(pfx + '_m'), b = document.getElementById(pfx + '_b');
  if (m) m.innerHTML = '<option value="">Loading...</option>';
  if (b) b.innerHTML = '<option value="">Select municipality first</option>';
  geoCompose(pfx); if (o && o.value) geoLoadMunis(pfx, o.value);
}
function geoMuni(pfx, el) {
  const st = getGeoState(pfx), o = el.selectedOptions[0];
  st.municipality = o && o.value ? o.dataset.n : ''; st.barangay = ''; geoApplyZip(pfx);
  const b = document.getElementById(pfx + '_b'); if (b) b.innerHTML = '<option value="">Loading...</option>';
  geoCompose(pfx); if (o && o.value) geoLoadBrgys(pfx, o.value);
  if (pfx == 'ck') render();
}
function geoBrgy(pfx, el) {
  const st = getGeoState(pfx), o = el.selectedOptions[0];
  st.barangay = o && o.value ? o.dataset.n : ''; geoCompose(pfx);
  if (pfx == 'ck') render();
}

function addrsPage() {
  return phdr('Main Address & Saved Addresses') + `<div id="main"><div class="ptr">Pull down to reload</div><div class="box"><button type="button" class="btn" style="margin:0" onclick="window.addrUI()">+ Setup / Add Complete Address</button></div>` +
    (S.addrs.length ? S.addrs.map(a => `<div class="box"><div class="row"><b>${esc(a.label)}${a.is_default ? ' <span class="pill ok">Main Address</span>' : ''}</b><span><button type="button" class="btn s o" onclick="window.addrUI('${a.id}')">Edit</button> <button type="button" class="btn s g" onclick="window.addrDel('${a.id}')">Delete</button></span></div><div class="mu" style="margin-top:6px;line-height:1.6">${esc(a.name)} · ${esc(a.phone) || 'no number'}<br>${esc(a.address)}${a.barangay ? `<br>Shipping: ${hasBankCard() ? '<b class="pr">FREE (XDRG Bank)</b>' : php(shipBase(a.municipality, a.barangay))}` : ''}</div>${a.is_default ? '' : `<button type="button" class="btn s o" style="margin-top:8px" onclick="window.addrDefault('${a.id}')">Set as Main Address</button>`}</div>`).join('') : '<div class="empty">No saved addresses yet. Tap "+ Setup / Add Complete Address".</div>') + '</div>';
}
function addrUI(id, keep) {
  if (!keep) {
    const a = id ? S.addrs.find(x => x.id == id) : {};
    AE = { id: id || '', label: a.label || 'Home', name: a.name || prof.name || '', phone: a.phone || prof.phone || '', province: a.province || '', municipality: a.municipality || '', barangay: a.barangay || '', postal: a.postal_code || '', purok: a.purok || '', landmark: a.landmark || '', full: a.address || (id ? '' : (prof.address || '')), manual: !!(id && a.address), isdef: id ? !!a.is_default : !S.addrs.length, offline: false };
    persistDrafts();
  }
  mod(`<h3>${AE.id ? 'Edit' : 'Setup'} Complete Address</h3><label class="mu">Address Label</label><select onchange="window.AE.label=this.value">${['Home', 'Work', 'Other'].map(l => `<option ${l == AE.label ? 'selected' : ''}>${l}</option>`).join('')}</select>
<label class="mu">Recipient Name *</label><input value="${esc(AE.name)}" oninput="window.AE.name=this.value"><label class="mu">Phone Number</label><input type="tel" value="${esc(AE.phone)}" oninput="window.AE.phone=this.value">
${fullAddrComposerHTML(AE, 'AE')}
<label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-size:12.5px"><input type="checkbox" style="width:auto;margin:0" ${AE.isdef ? 'checked' : ''} onchange="window.AE.isdef=this.checked"> Set as Main Address</label>
<button type="button" class="btn" onclick="window.aeSave()">Save Address</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`);
  initGeo('AE');
}
function addrRow(a, isdef) {
  return { user_id: me.id, label: a.label || 'Home', name: a.name.trim(), phone: (a.phone || '').trim(), province: (a.province || '').trim() || null, municipality: (a.municipality || '').trim() || null, barangay: (a.barangay || '').trim() || null, postal_code: (a.postal || '').trim() || null, purok: a.purok ? String(a.purok).trim() : null, landmark: (a.landmark || '').trim() || null, address: a.full.trim(), is_default: isdef };
}
async function aeSave() {
  syncGeoDraft('AE'); const a = AE;
  if (!String(a.name || '').trim()) return toast('Enter recipient name');
  if (!String(a.full || '').trim()) return toast('Enter your complete delivery address');
  const row = addrRow(a, !!a.isdef);
  await once(async () => {
    if (a.isdef) await sb.from('addresses').update({ is_default: false }).eq('user_id', me.id);
    const { error } = a.id ? await sb.from('addresses').update(row).eq('id', a.id) : await sb.from('addresses').insert(row);
    if (error) return toast(error.message);
    if (a.isdef || !S.addrs.length) {
      await sb.from('profiles').update({ address: row.address, phone: row.phone || prof.phone || null, name: row.name || prof.name || null }).eq('id', me.id).catch(() => {});
      prof = { ...prof, address: row.address, phone: row.phone || prof.phone, name: row.name || prof.name };
    }
    mod(); toast('Complete address saved'); await load(false); render();
  });
}
async function addrDefault(id) {
  await sb.from('addresses').update({ is_default: false }).eq('user_id', me.id);
  const { error } = await sb.from('addresses').update({ is_default: true }).eq('id', id);
  if (error) return toast(error.message);
  const c = S.addrs.find(x => x.id == id);
  if (c) { await sb.from('profiles').update({ address: c.address, phone: c.phone || prof.phone || null }).eq('id', me.id).catch(() => {}); prof = { ...prof, address: c.address, phone: c.phone || prof.phone }; }
  toast('Main address updated'); await load(false); render();
}
async function addrDel(id) {
  if (!confirm('Delete this address?')) return;
  const { error } = await sb.from('addresses').delete().eq('id', id);
  if (error) return toast(error.message);
  toast('Address deleted'); await load(false); render();
}
async function ckSaveAddr() {
  draft();
  if (!String(ck.name || '').trim() || !String(ck.full || '').trim()) return toast('Enter recipient name and full address');
  const { data, error } = await sb.from('addresses').insert(addrRow(ck, S.addrs.length === 0)).select().single();
  if (error) return toast(error.message);
  if (data) ck.addrId = data.id;
  persistDrafts(); toast('Saved to My Addresses'); await load(false); render();
  setTimeout(() => initGeo('ck'), 50);
}
Object.assign(PG, { addrs: addrsPage });
