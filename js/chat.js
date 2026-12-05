'use strict';
/* Chats, new chat, notifications, coupon gifting, top-up approve buttons. */
const person = id => S.people.find(p => p.id == id) || (() => { const m = S.msgs.find(x => x.sender_id == id); return { id, name: m ? m.sender_name : 'User', role: m ? m.sender_role : 'customer' }; })();
async function markRead(from) {
  if (!sb || !from || !S.msgs.some(m => m.receiver_id == me.id && m.sender_id == from && !m.read_at)) return;
  const now = new Date().toISOString();
  S.msgs.forEach(m => { if (m.receiver_id == me.id && m.sender_id == from && !m.read_at) m.read_at = now; });
  paintBadges(); await sb.rpc('mark_chat_read', { p_from: from });
}
function chatsPage() {
  const by = {}; S.msgs.forEach(m => { const o = m.sender_id == me.id ? m.receiver_id : m.sender_id; (by[o] = by[o] || []).push(m); });
  let rows = Object.entries(by).map(([id, l]) => ({ id, l: l[l.length - 1], t: new Date(l[l.length - 1].created_at), un: l.filter(m => m.receiver_id == me.id && !m.read_at).length })).sort((a, b) => b.t - a.t);
  if (chatF == 'act') rows = rows.filter(r => Date.now() - r.t < 864e5);
  return phdr('Chats', `<button type="button" onclick="window.go('people')" style="font-size:24px">+</button>`) + `<div id="main"><div class="ptr">Pull down to reload</div><div class="chips"><button type="button" class="${chatF == 'all' ? 'on' : ''}" onclick="window.chatF='all';window.render()">All</button><button type="button" class="${chatF == 'act' ? 'on' : ''}" onclick="window.chatF='act';window.render()">Active</button></div>` +
    (rows.length ? rows.map(r => { const p = person(r.id), mine = r.l.sender_id == me.id; return `<div class="ch" onclick="window.go('chat','${r.id}')">${avh(p.avatar_url, p.name)}<div class="t"><b>${esc(p.name)} <em class="rl ${p.role}">${RL[p.role] || ''}</em></b><div class="mu" style="${r.un ? 'color:#222;font-weight:700' : ''}">${mine ? 'You: ' : ''}${r.l.image_url && !r.l.body ? 'Photo' : esc((r.l.body || '').replace(/\s+/g, ' '))}</div></div><span class="mu">${fday(r.t)}</span>${r.un ? `<i class="bd" style="position:static;background:var(--ac);color:#fff">${r.un}</i>` : ''}</div>`; }).join('') : '<div class="empty">No chats yet. Tap + to start a new chat.</div>') + '</div>';
}
function peoplePage() { return phdr('New Chat') + `<div id="main"><div class="ptr">Pull down to reload</div><div class="box" style="margin:0;border-radius:0"><input id="pqi" placeholder="Search name" value="${esc(pq)}" oninput="window.pq=this.value;$('#pplist').innerHTML=window.ppl()"></div><div id="pplist">${ppl()}</div></div>`; }
function ppl() {
  const l = S.people.filter(p => p.id != me.id && (p.name || '').toLowerCase().includes(pq.toLowerCase())).sort((a, b) => RORD[a.role] - RORD[b.role] || (a.name || '').localeCompare(b.name || ''));
  return l.length ? l.map(p => `<div class="ch" onclick="window.go('chat','${p.id}')">${avh(p.avatar_url, p.name)}<div class="t"><b>${esc(p.name)} <em class="rl ${p.role}">${RL[p.role]}</em></b></div></div>`).join('') : '<div class="empty">No users found.</div>';
}
function chatPage() {
  const p = person(chatWith);
  return phdr(`${esc(p.name)} <em class="rl ${p.role}">${RL[p.role] || ''}</em>`) + `<div id="pn" class="pn" onclick="window.jumpPin()"></div><div id="cl" class="cl2"></div><div class="cb"><button type="button" class="ib" onclick="$('#cf').click()">Img</button>${role == 'owner' && p.role != 'owner' ? '<button type="button" class="ib" onclick="window.couponUI()">+</button>' : ''}<input id="cf" type="file" accept="image/*" style="display:none" onchange="window.sendImg(this)"><textarea id="cm" rows="1" placeholder="Type a message here" oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,130)+'px'"></textarea><button type="button" class="btn s" style="height:40px" onclick="window.sendMsg()">Send</button></div>`;
}
function drawChat() {
  const el = $('#cl'); if (!el || view != 'chat') return;
  const list = S.msgs.filter(m => (m.sender_id == me.id && m.receiver_id == chatWith) || (m.sender_id == chatWith && m.receiver_id == me.id));
  const pn = $('#pn'), l = list.filter(m => m.pinned).pop();
  if (pn) { if (l) { pn.style.display = 'block'; pn.dataset.id = l.id; pn.textContent = 'Pinned: ' + (l.body ? l.body.replace(/\s+/g, ' ') : 'Photo'); } else pn.style.display = 'none'; }
  const bottom = !el.dataset.d || el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  let last = '';
  el.innerHTML = list.length ? list.map(m => {
    const ds = fday(m.created_at), sep = ds != last ? `<div class="ds"><span>${ds}</span></div>` : ''; last = ds;
    const mine = m.sender_id == me.id;
    return `${sep}<div class="mg ${mine ? 'me' : ''}" id="m_${m.id}"><small><b>${mine ? 'You' : esc(m.sender_name)}</b><em class="rl ${esc(m.sender_role)}">${RL[m.sender_role] || ''}</em><span class="mm" onclick="window.msgMenu('${m.id}')">•••</span></small>${m.image_url ? `<img src="${esc(m.image_url)}" onclick="window.viewImg(this.src)">` : ''}${m.body ? `<div class="bo">${esc(m.body)}</div>` : ''}${m.action == 'topup' ? topupBtns(S.topups.find(x => x.id == m.action_ref)) : ''}<small class="tm">${m.pinned ? 'Pinned · ' : ''}${m.edited_at ? 'edited · ' : ''}${ftime(m.created_at)}</small></div>`;
  }).join('') : '<div class="empty">No messages yet. Say hi.</div>';
  el.dataset.d = 1; if (bottom) el.scrollTop = el.scrollHeight;
}
function jumpPin() { const pn = $('#pn'), e = pn && $('#m_' + pn.dataset.id); if (e) e.scrollIntoView({ block: 'center' }); }
async function refreshChat(force) { await loadMsgs(); const c = $('#cl'); if (c) { if (force) c.dataset.d = ''; drawChat(); } paintBadges(); }
async function sendMsg() {
  const i = $('#cm'), b = i.value.trim(); if (!b || !chatWith) return;
  i.value = ''; i.style.height = 'auto';
  const { error } = await sb.rpc('send_message', { p_to: chatWith, p_body: b, p_image: null });
  if (error) { i.value = b; return toast(error.message); }
  refreshChat(true);
}
function sendImg(el) {
  const f = el.files[0]; el.value = ''; if (!f || !chatWith) return;
  toast('Sending image...');
  shrink(f, async b => { const u = await up(b, 'chat'); if (!u) return; const { error } = await sb.rpc('send_message', { p_to: chatWith, p_body: '', p_image: u }); if (error) return toast(error.message); refreshChat(true); }, 900);
}
function msgMenu(id) {
  const m = S.msgs.find(x => x.id == id); if (!m) return; const mine = m.sender_id == me.id;
  mod(`<div class="mu" style="margin-bottom:6px">Message options</div>${m.body ? `<button type="button" class="btn o" onclick="window.copyMsg('${id}')">Copy</button>` : ''}<button type="button" class="btn o" onclick="window.pinMsg('${id}',${!m.pinned})">${m.pinned ? 'Unpin' : 'Pin'}</button>${mine && m.body && !m.action ? `<button type="button" class="btn o" onclick="window.editUI('${id}')">Edit</button>` : ''}${mine ? `<button type="button" class="btn o" style="color:#d0011b;border-color:#d0011b" onclick="window.delMsg('${id}')">Delete</button>` : ''}<button type="button" class="btn g" onclick="window.mod()">Close</button>`);
}
async function copyMsg(id) { const m = S.msgs.find(x => x.id == id); if (!m || !m.body) return; mod(); try { await navigator.clipboard.writeText(m.body); toast('Copied'); } catch (e) { toast('Could not copy. Allow clipboard access.'); } }
async function pinMsg(id, pin) { const { error } = await sb.rpc('pin_message', { p_id: id, p_pin: pin }); mod(); if (error) return toast(error.message); toast(pin ? 'Pinned' : 'Unpinned'); refreshChat(); }
function editUI(id) { const m = S.msgs.find(x => x.id == id); if (!m) return; mod(`<h3>Edit message</h3><textarea id="ed" rows="6">${esc(m.body)}</textarea><button type="button" class="btn" onclick="window.saveEdit('${id}')">Save</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`); }
async function saveEdit(id) { const b = $('#ed').value.trim(); if (!b) return toast('Message cannot be empty'); const { error } = await sb.rpc('edit_message', { p_id: id, p_body: b }); if (error) return toast(error.message); mod(); toast('Message edited'); refreshChat(); }
async function delMsg(id) { if (!confirm('Delete this message?')) return; const { error } = await sb.rpc('delete_message', { p_id: id }); mod(); if (error) return toast(error.message); toast('Message deleted'); refreshChat(); }
function couponUI() { const p = person(chatWith); mod(`<h3>Give Coupon</h3><div class="mu">To: ${esc(p.name)}</div><label class="mu">Discount</label><div class="gc"><input id="gp" type="number" min="1" max="100" step="1" inputmode="numeric" placeholder="15"><b>% off</b></div><label class="mu">Minimum Spend</label><div class="gc"><b>₱</b><input id="gm" type="number" min="0" step="1" inputmode="numeric" placeholder="200"></div><button type="button" class="btn" onclick="window.giveCoupon()">Send Coupon</button><button type="button" class="btn g" onclick="window.mod()">Cancel</button>`); }
async function giveCoupon() {
  const pc = parseInt($('#gp').value), mn = parseFloat($('#gm').value || '0');
  if (!(pc >= 1 && pc <= 100)) return toast('Enter a discount from 1 to 100');
  if (!(mn >= 0)) return toast('Enter a valid minimum spend');
  const { error } = await sb.rpc('give_coupon', { p_to: chatWith, p_percent: pc, p_min: mn });
  if (error) return toast(error.message);
  mod(); toast('Coupon sent'); refreshChat(true);
}

const topupBtns = t => {
  if (!t) return '';
  if (t.status != 'Pending') return `<div class="mu">${t.status == 'Confirmed' ? 'Confirmed' : 'Declined'}</div>`;
  return isStaff() ? `<div style="display:flex;gap:6px;margin:6px 0"><button type="button" class="btn s" onclick="event.stopPropagation();window.tpDecide('${t.id}',true)">Confirm</button><button type="button" class="btn s g" onclick="event.stopPropagation();window.tpDecide('${t.id}',false)">Decline</button></div>` : '<div class="mu">Waiting for shop confirmation</div>';
};
function notifsPage() {
  return phdr('Notifications', `<button type="button" onclick="window.readAllNotifs()" style="font-size:12.5px">Read all</button>`) + '<div id="main"><div class="ptr">Pull down to reload</div>' +
    (S.notifs.length ? S.notifs.map(n => { const t = n.kind == 'topup' ? S.topups.find(x => x.id == n.ref) : null; return `<div class="ch" onclick="window.openNotif('${n.id}')"><div class="av" style="font-size:12px">${NI[n.kind] || 'Alert'}</div><div class="t"><b>${esc(n.title)}</b><div class="mu" style="white-space:normal">${esc(n.body)}</div>${t && isStaff() ? `<div style="white-space:normal">${t.proof_url ? `<img src="${esc(t.proof_url)}" style="width:90px;border-radius:8px;margin-top:6px" onclick="event.stopPropagation();window.viewImg(this.src)">` : ''}${topupBtns(t)}</div>` : ''}</div><span class="mu">${fday(n.created_at)}</span>${n.read ? '' : '<i class="dot"></i>'}</div>`; }).join('') : '<div class="empty">No notifications yet.</div>') + '</div>';
}
async function openNotif(id) {
  const n = S.notifs.find(x => x.id == id); if (!n) return;
  if (!n.read) { n.read = true; sb.rpc('mark_notifs_read', { p_id: id }); }
  if (n.kind == 'topup' && role == 'customer') { view = 'card'; render(); return; }
  view = null;
  if (role == 'customer') { tab = 'me'; pur = 'all'; } else tab = n.kind == 'return' && isStaff() ? 'returns' : n.kind == 'topup' && isStaff() ? 'profile' : 'orders';
  render();
}
async function readAllNotifs() { S.notifs.forEach(n => n.read = true); render(); await sb.rpc('mark_notifs_read', { p_id: null }); }
async function tpDecide(id, ok) {
  if (!confirm(ok ? 'Confirm this add money request?' : 'Decline this request?')) return;
  const { error } = await sb.rpc('decide_topup', { p_id: id, p_ok: ok });
  if (error) return toast(error.message);
  toast(ok ? 'Confirmed — Money added' : 'Declined'); await load(false); if (view == 'chat') drawChat(); else render();
}
Object.assign(PG, { chats: chatsPage, chat: chatPage, people: peoplePage, notifs: notifsPage });

/* Light polling: live chat + unread badges */
setInterval(async () => {
  if (!me || !sb || document.hidden) return;
  if (view == 'chat') { await loadMsgs(); drawChat(); markRead(chatWith); }
  else { await Promise.all([loadMsgs(), loadNotifs()]); paintBadges(); if (view == 'chats' || view == 'notifs') render(); }
}, 8000);
