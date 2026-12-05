'use strict';
/* Config, constants, storage, Supabase client and shared app state. */
const memStore = {};
function lsGet(k, d) {
  try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }
  catch (e) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : d; }
}
function lsSet(k, v) { memStore[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const safeStorage = {
  getItem: k => { try { return localStorage.getItem(k); } catch (e) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null; } },
  setItem: (k, v) => { memStore[k] = v; try { localStorage.setItem(k, v); } catch (e) {} },
  removeItem: k => { delete memStore[k]; try { localStorage.removeItem(k); } catch (e) {} }
};

const SUPABASE_URL = 'https://oywknmahcvgxxlotlobx.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im95d2tubWFoY3ZneHhsb3Rsb2J4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDQwMTcsImV4cCI6MjExMTUyMDAxN30.br6RPgLjbSWJU3OpXvBgeVi54mYstieA5KzIu6Qwyvc';
const BUCKET = 'images';
const OWNER = 'xdrgxdragon@gmail.com';
const ST = ['Preparing', 'Waiting for Courier', 'Courier accepted', 'Shipping', 'Ongoing', 'Delivered'];
const G = { prep: ['Preparing'], ship: ['Waiting for Courier', 'Courier accepted'], recv: ['Shipping', 'Ongoing'], done: ['Delivered'], canc: ['Cancelled'] };
const CANCELABLE = ['Preparing', 'Waiting for Courier', 'Courier accepted'], FINAL = ['Delivered', 'Cancelled'], MOVING = ['Courier accepted', 'Shipping', 'Ongoing'];
const COUPONS = [35, 50, 75, 100, 150, 200, 500, 1000], COURIERS = ['XD Courier', 'LeecasTransit'], PER_PESO = 50;
const LOADS = [10, 20, 30, 50], NETS = ['T&T', 'DITO', 'GLOBE', 'SMART'], PLANS = [1, 3, 10];
const CHECKIN = [5, 5, 8, 8, 10, 10, 20];
const PRICE_CARD = 599, CARD_FREE_DAYS = 30, CARD_BONUS = 150, CARD_OFF = 5, TOPUP_MAX = 1000000;
const RS = { Pending: 'Pending', Approved: 'Approved', Rejected: 'Rejected', Refunded: 'Refunded' };
const RRS = ['Damaged / broken', 'Wrong item received', 'Item not as described', 'Missing parts / item', 'Other'];
const NI = { order: 'Order', return: 'Return', topup: 'Top-up' };
const RL = { customer: 'Customer', rider: 'Rider', owner: 'Owner', admin: 'Admin' }, RORD = { owner: 0, admin: 1, rider: 2, customer: 3 }, RK = { owner: 'owner', admin: 'admin', courier: 'rider', customer: 'customer' };
const ZIP = { anda: '2405', alaminos: '2404', bani: '2407', agno: '2408', aguilar: '2415', alcala: '2425', binmaley: '2417', dagupan: '2400', lingayen: '2401', urdaneta: '2428', villasis: '2427', bolinao: '2406' };
const PSGC = 'https://psgc.gitlab.io/api';

let sb = null;
try {
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      // detectSessionInUrl must be true or password-reset links never work
      auth: { storage: safeStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    // Fix: query builders have no .catch(); add one so `sb.from(..).update(..).catch(..)` works.
    let p = Object.getPrototypeOf(sb.from('t'));
    while (p && !Object.prototype.hasOwnProperty.call(p, 'then')) p = Object.getPrototypeOf(p);
    if (p && !p.catch) p.catch = function (f) { return this.then(undefined, f); };
  }
} catch (e) { console.error(e); }

/* Shared state */
let me = null, prof = {}, role = 'customer', tab = '', q = '', pur = 'all', amode = 'login', pblob = null, rblob = null, view = null, chatWith = null, chatF = 'all', pq = '', addrFrom = null;
let cart = lsGet('shop_cart', []);
if (!Array.isArray(cart)) cart = [];
let recov = /type=recovery/.test(location.hash || '');
let ck = lsGet('xdrg_draft_ck', { courier: 'XD Courier', pay: 'COD', months: 1, couponId: '' });
let kc = lsGet('xdrg_draft_kc', { payMethod: 'COD' });
let AE = lsGet('xdrg_draft_ae', {});
let rt = 5, rtO = null, rtP = null, rtMode = 'product', lo = { amt: null, net: null, phone: '' };
let vc = { mode: 'pin', order: '', pin: '', secret: '' }, tp = { method: 'GCash', amount: '', blob: null, prev: '', phone: null }, showPin = false, scanMode = 'waybill';
let selV = null, tid = null, map = null, mk = null, scanner = null, busyLock = false, booted = false;
let shareId = null, shareOffFor = null, shareDenied = false, watchId = null, lastSend = 0, lastPos = null, wl = null;
let stF = 'all', orF = 'all', retF = 'all', edProd = null, proofBlob = null;
const S = { products: [], orders: [], couriers: [], admins: [], msgs: [], people: [], ratings: [], coupons: [], paylater: [], loads: [], notifs: [], addrs: [], returns: [], shop: {}, rr: [], ship: [], card: null, bank: null, btx: [], topups: [] };
