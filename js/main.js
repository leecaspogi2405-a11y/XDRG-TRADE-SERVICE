'use strict';
/* Window bridges for inline onclick handlers + startup. Loaded last. */
const bridge = (k, get, set) => Object.defineProperty(window, k, { configurable: true, get, set });
bridge('amode', () => amode, v => { amode = v; });
bridge('recov', () => recov, v => { recov = v; });
bridge('tab', () => tab, v => { tab = v; });
bridge('q', () => q, v => { q = v; });
bridge('pur', () => pur, v => { pur = v; });
bridge('chatF', () => chatF, v => { chatF = v; });
bridge('pq', () => pq, v => { pq = v; });
bridge('vc', () => vc, v => { vc = v; });
bridge('ck', () => ck, v => { ck = v; persistDrafts(); });
bridge('kc', () => kc, v => { kc = v; persistDrafts(); });
bridge('lo', () => lo, v => { lo = v; });
bridge('tp', () => tp, v => { tp = v; });
bridge('AE', () => AE, v => { AE = v; persistDrafts(); });
bridge('stF', () => stF, v => { stF = v; });
bridge('orF', () => orF, v => { orF = v; });
bridge('retF', () => retF, v => { retF = v; });
bridge('showPin', () => showPin, v => { showPin = v; });
bridge('shareDenied', () => shareDenied, v => { shareDenied = v; });
bridge('pblob', () => pblob, v => { pblob = v; });
bridge('rblob', () => rblob, v => { rblob = v; });
bridge('proofBlob', () => proofBlob, v => { proofBlob = v; });

setInterval(() => {
  document.querySelectorAll('.cd').forEach(e => { const t = new Date(e.dataset.end) - Date.now(); e.textContent = t > 0 ? fmtCd(t) : 'Ended'; });
}, 1000);
setInterval(() => {
  if (typeof shareId !== 'undefined' && shareId && lastPos && Date.now() - lastSend > 10000 && typeof sendPos == 'function') sendPos(lastPos);
  if (view == 'track' && typeof fetchLoc == 'function') fetchLoc();
}, 5000);

boot();
