'use strict';
/* Data/price helpers shared by all views. */
const avg = id => { const r = S.ratings.filter(x => x.product_id == id); return r.length ? { a: r.reduce((s, x) => s + x.stars, 0) / r.length, n: r.length } : null; };
const myRate = (o, p) => S.ratings.find(r => r.order_id == o && r.product_id == p && r.customer_id == me.id);
const activeCp = () => S.coupons.filter(c => !c.used && new Date(c.expires_at) > new Date());
const oid = o => '#' + String(o.id || '').slice(0, 6).toUpperCase();
const cpLabel = c => c.percent ? `${c.percent}% off` : `₱${c.amount}`;
const cpDisc = (c, sub) => sub < Number(c.min_spend || 0) ? 0 : Math.min(sub, c.percent ? Math.round(sub * c.percent) / 100 : Number(c.amount));
const avh = (u, n, cls = 'av') => `<div class="${cls}">${u ? `<img src="${esc(u)}">` : esc((n || '?')[0].toUpperCase())}</div>`;
const bankBal = () => Number(S.bank ? S.bank.balance : 0);
const hasV = p => Array.isArray(p.variants) && p.variants.length > 0;
const vOpt = (p, v) => (p.variants || []).find(x => x.name == v);
const basePrice = (p, v) => { const o = vOpt(p, v); return o && o.price !== null && o.price !== undefined && o.price !== '' ? Number(o.price) : Number(p.price); };
const stockOf = (p, v) => hasV(p) ? (vOpt(p, v) ? Number(vOpt(p, v).stock) : 0) : Number(p.stock);
const fl = p => { if (!p || !p.flash_percent || !p.flash_ends || new Date(p.flash_ends) <= new Date() || !(p.flash_stock > 0)) return null; return { pct: p.flash_percent, left: p.flash_stock, ends: p.flash_ends }; };
const eff = (p, v) => { const f = fl(p), b = basePrice(p, v); return f ? Math.round(b * (100 - f.pct)) / 100 : b; };
const maxQ = (p, v) => { const f = fl(p); return Math.min(stockOf(p, v), f ? f.left : Infinity); };
const nrm = s => String(s || '').trim().toLowerCase();
const hasBankCard = () => !!(prof && prof.card_active && S.card);
const isBankPay = pm => pm == 'XDRG Bank';
const shipBase = (muni, brgy) => {
  if (nrm(brgy)) for (const f of S.ship) {
    if (nrm(f.municipality) != nrm(muni)) continue;
    if (String(f.place).split('/').some(x => nrm(x) == nrm(brgy))) return Number(f.fee);
  }
  return Number((S.shop && S.shop.default_shipping) ?? 179);
};
const shipFee = (muni, brgy, pm) => (isBankPay(pm) && hasBankCard()) ? 0 : shipBase(muni, brgy);
const unM = () => me ? S.msgs.filter(m => m.receiver_id == me.id && !m.read_at).length : 0;
const unN = () => me ? S.notifs.filter(n => !n.read).length : 0;
function paintBadges() {
  [['#bdm', unM()], ['#bdn', unN()]].forEach(([s, v]) => { const e = $(s); if (e) { e.textContent = v > 99 ? '99+' : v; e.style.display = v ? '' : 'none'; } });
}
const statusPill = st => `<span class="pill ${st == 'Delivered' ? 'ok' : st == 'Cancelled' ? 'bad' : 'warn'}">${esc(st)}</span>`;
