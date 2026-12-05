'use strict';
/* Small helpers: DOM, formatting, toast, modal, image resize + upload. */
function $(s) { return document.querySelector(s); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const php = n => '₱' + Number(n || 0).toLocaleString();
const peso = n => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fdate = d => new Date(d).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
const fday = d => new Date(d).toLocaleDateString([], { day: '2-digit', month: 'short' });
const ftime = d => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const mnl = d => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
const fmtCd = ms => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (d ? d + 'd ' : '') + [h, m, x].map(n => String(n).padStart(2, '0')).join(':');
};

function persistDrafts() { lsSet('xdrg_draft_ck', ck); lsSet('xdrg_draft_kc', kc); lsSet('xdrg_draft_ae', AE); }

let toastTimer = null;
function toast(t) {
  const e = $('#toast');
  if (!e) return;
  let msg = String(t || '');
  if (/permission denied for table orders/i.test(msg)) msg = 'Permission denied on orders table. Check Supabase RLS policies.';
  else if (/schema cache|does not exist/i.test(msg)) msg += ' — Database schema not updated yet.';
  e.textContent = msg;
  e.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { e.style.display = 'none'; }, 4200);
}
async function once(fn) {
  if (busyLock) return;
  busyLock = true;
  try { return await fn(); } finally { busyLock = false; }
}
function sv() { lsSet('shop_cart', cart); }
function isStaff() { return role == 'owner' || role == 'admin'; }
function modalOn() { const m = $('#modal'); return !!(m && m.classList.contains('on')); }
function mod(html) {
  const m = $('#modal');
  if (!m) return;
  if (html === undefined || html === null || html === '') { m.classList.remove('on'); m.innerHTML = ''; return; }
  m.innerHTML = '<div>' + html + '</div>';
  m.classList.add('on');
}
document.addEventListener('click', e => {
  if (e.target && e.target.id == 'modal') { if (scanner) scanClose(); else mod(); }
}, true);
window.addEventListener('error', e => console.error(e.message || e));
window.addEventListener('unhandledrejection', e => console.error(e.reason));

function shrink(file, cb, max = 600, type) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const done = b => b ? cb(b) : toast('Could not process image');
      type == 'png' ? c.toBlob(done, 'image/png') : c.toBlob(done, 'image/jpeg', .82);
    };
    img.onerror = () => toast('Invalid image file');
    img.src = r.result;
  };
  r.onerror = () => toast('Could not read file');
  r.readAsDataURL(file);
}
async function up(blob, dir) {
  if (!sb || !blob) return null;
  const ext = blob.type == 'image/png' ? 'png' : blob.type == 'image/webp' ? 'webp' : 'jpg';
  const path = `${dir}/${me ? me.id : 'anon'}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'image/jpeg', cacheControl: '3600', upsert: false });
  if (error) { toast('Upload failed: ' + (error.message || '')); return null; }
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
