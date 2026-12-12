import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, onSnapshot, query, where, orderBy, limit, writeBatch, updateDoc, deleteDoc, setDoc, increment } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig, useStorage } from './firebase-config.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeSrc = u => (typeof u === 'string' && (/^data:(image|audio|video)\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/.test(u) || u.startsWith('https://'))) ? u : '';

/* ---------- icons & constants ---------- */
const I = {
  road: '<path d="M8 3 5 21M16 3l3 18M12 5v2M12 11v2M12 17v2"/>',
  water: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/>',
  light: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1.5 2 1.5 3h5c0-1 .5-2 1.5-3A6 6 0 0 0 12 3Z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  tree: '<path d="M12 22v-6M7 16h10l-5-13Z"/>',
  sew: '<circle cx="12" cy="12" r="8"/><path d="M8 12h8M12 8v8"/>',
  other: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
  home: '<path d="M3 11 12 4l9 7M5 10v10h14V10"/>',
  city: '<path d="M3 21h18M5 21V9h6v12M13 21V4h6v17M8 12v.01M8 16v.01M16 8v.01M16 12v.01M16 16v.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v12H4Z"/><circle cx="12" cy="13" r="3.5"/>',
  vid: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  doc: '<path d="M6 3h8l5 5v13H6Z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4ZM10 21h4"/>',
  chev: '<path d="m15 6-6 6 6 6"/>'
};
const ic = (n, s = '') => `<svg class="ic" viewBox="0 0 24 24" ${s}>${I[n] || I.other}</svg>`;
const CATS = [['road', 'الطرقات'], ['water', 'الماء'], ['light', 'الإنارة'], ['trash', 'النظافة'], ['sew', 'الصرف الصحي'], ['tree', 'المساحات الخضراء'], ['other', 'أخرى']];
const PCATS = [['road', 'طرقات'], ['water', 'ماء'], ['light', 'إنارة'], ['tree', 'مساحات خضراء'], ['city', 'بناء ومرافق']];
const catName = k => (CATS.find(c => c[0] === k) || CATS[6])[1];
const HAYS = ['وسط المدينة', 'حي 1 نوفمبر', 'حي الاستقلال', 'حي النصر', 'حي 20 أوت', 'الحي الجديد'];
const ST = ['جديدة', 'قيد المعالجة', 'تم الحل'];
const ago = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 60) return `منذ ${Math.max(m, 1)} د`; const h = Math.round(m / 60); if (h < 24) return `منذ ${h} سا`; return `منذ ${Math.round(h / 24)} يوم`; };
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 3000); };
const errMsg = e => {
  const c = e && e.code || '';
  if (c.includes('email-already-in-use')) return 'هذا الرقم عنده حساب من قبل. ادخل من «تسجيل الدخول».';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'الرقم أو كلمة السر غالطين.';
  if (c.includes('weak-password')) return 'كلمة السر لازم 6 أحرف على الأقل.';
  if (c.includes('network')) return 'ما كانش أنترنت. عاود جرّب.';
  if (c.includes('permission-denied')) return 'ما عندكش الصلاحية لهذه العملية.';
  if (c.includes('operation-not-allowed')) return 'طريقة الدخول هذه ماهيش مفعّلة في Firebase.';
  return 'صرا خطأ: ' + (e && e.message || e);
};

/* ---------- boot ---------- */
if (!firebaseConfig || !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('PASTE')) {
  $('#bootMsg').innerHTML = 'التطبيق مازال ما تربطش بـ Firebase.<br>افتح الملف <b>firebase-config.js</b> وحط فيه معلومات مشروعك (شوف الدليل).';
  throw new Error('firebase-config.js not filled');
}
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let storageApi = null;
if (useStorage) {
  try {
    const m = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js');
    storageApi = { st: m.getStorage(app), ref: m.ref, upload: m.uploadBytes, url: m.getDownloadURL };
  } catch (e) { console.warn('storage', e); }
}

/* ---------- state ---------- */
const S = { complaints: [], priv: {}, anns: [], projects: [], slots: [], appts: [], docs: [], myVotes: new Set() };
let U = null, tab = 'home', filt = -1, catF = 'all', unsubs = [];
const isMayor = () => U && U.role === 'mayor';
const isGuest = () => U && U.role === 'guest';
const phoneToEmail = p => { let d = p.replace(/\D/g, ''); if (d.startsWith('213')) d = '0' + d.slice(3); return d + '@baladia.app'; };

/* ---------- auth screen ---------- */
$('#aHay').innerHTML = HAYS.map(h => `<option>${h}</option>`).join('');
let reg = false;
const setReg = v => { reg = v; $('#regOnly').hidden = !v; $('#tReg').classList.toggle('on', v); $('#tLogin').classList.toggle('on', !v); $('#aGo').textContent = v ? 'إنشاء الحساب' : 'دخول'; };
$('#tLogin').onclick = () => setReg(false);
$('#tReg').onclick = () => setReg(true);
let pendingProfile = null;
$('#fAuth').onsubmit = async e => {
  e.preventDefault();
  const ph = $('#aPhone').value.trim(), pw = $('#aPass').value, name = $('#aName').value.trim();
  if (ph.replace(/\D/g, '').length < 9) return toast('أدخل رقم هاتف صحيح');
  if (pw.length < 6) return toast('كلمة السر لازم 6 أحرف على الأقل');
  if (reg && name.length < 3) return toast('أدخل الاسم الكامل');
  const b = $('#aGo'); b.disabled = true; b.textContent = '…';
  try {
    if (reg) {
      pendingProfile = { name, phone: ph, hay: $('#aHay').value };
      const cred = await createUserWithEmailAndPassword(auth, phoneToEmail(ph), pw);
      await setDoc(doc(db, 'users', cred.user.uid), { ...pendingProfile, createdAt: Date.now() });
      pendingProfile = null;
      await loadUser(cred.user);
      toast('تم إنشاء حسابك بنجاح');
    } else {
      await signInWithEmailAndPassword(auth, phoneToEmail(ph), pw);
    }
  } catch (err) { pendingProfile = null; toast(errMsg(err)); }
  b.disabled = false; setReg(reg);
};
$('#aGuest').onclick = async () => { try { await signInAnonymously(auth); } catch (e) { toast(errMsg(e)); } };
$('#bOut').onclick = async () => { await signOut(auth); };

onAuthStateChanged(auth, async user => {
  unsubs.forEach(u => u()); unsubs = [];
  if (!user) { U = null; setReg(false); $('#aPass').value = ''; $('#aName').value = ''; $('#aPhone').value = ''; $('#sheet').hidden = true; $('#boot').hidden = true; $('#main').hidden = true; $('#auth').hidden = false; return; }
  if (pendingProfile) return; // registration in progress, loadUser called after profile write
  await loadUser(user);
});

async function loadUser(user) {
  if (user.isAnonymous) U = { uid: user.uid, role: 'guest', name: 'ضيف' };
  else {
    let p = {};
    try { const s = await getDoc(doc(db, 'users', user.uid)); if (s.exists()) p = s.data(); } catch (e) { }
    let admin = false;
    try { admin = (await getDoc(doc(db, 'admins', user.uid))).exists(); } catch (e) { }
    U = { uid: user.uid, role: admin ? 'mayor' : 'citizen', name: p.name || 'مواطن', phone: p.phone || '', hay: p.hay || '' };
  }
  $('#boot').hidden = true; $('#auth').hidden = true; $('#main').hidden = false;
  tab = isMayor() ? 'admin' : 'home';
  $('#hello').textContent = isGuest() ? 'أهلاً بك، تتصفح كضيف' : isMayor() ? 'لوحة التحكم' : 'أهلاً، ' + U.name;
  subscribe(); render();
}

/* ---------- live data ---------- */
function sub(q, fn) {
  unsubs.push(onSnapshot(q, snap => { fn(snap.docs.map(d => ({ id: d.id, ...d.data() }))); render(); }, err => console.warn(err.code, err.message)));
}
function subscribe() {
  sub(query(collection(db, 'complaints'), orderBy('t', 'desc'), limit(300)), L => S.complaints = L);
  sub(query(collection(db, 'anns'), orderBy('at', 'desc'), limit(50)), L => S.anns = L);
  sub(query(collection(db, 'projects'), orderBy('at', 'desc'), limit(50)), L => S.projects = L);
  sub(query(collection(db, 'slots'), where('date', '>=', dstr(0))), L => S.slots = L);
  if (isMayor()) {
    sub(collection(db, 'private'), L => { S.priv = {}; L.forEach(p => S.priv[p.id] = p); });
    sub(collection(db, 'appts'), L => S.appts = L);
    sub(collection(db, 'docreq'), L => S.docs = L);
  } else if (!isGuest()) {
    sub(query(collection(db, 'appts'), where('uid', '==', U.uid)), L => S.appts = L);
    sub(query(collection(db, 'docreq'), where('uid', '==', U.uid)), L => S.docs = L);
  }
  if (!isMayor()) sub(query(collection(db, 'votes'), where('uid', '==', U.uid)), L => S.myVotes = new Set(L.map(v => v.cid)));
}

/* ---------- map ---------- */
const PIN = c => `<path d="M0 0C-9-10-11-15-11-20a11 11 0 0 1 22 0C11-15 9-10 0 0Z" fill="${c}" stroke="#fff" stroke-width="2"/><circle cy="-20" r="4" fill="#fff"/>`;
const HPTS = [[200, 140], [95, 80], [90, 215], [300, 50], [310, 120], [325, 175]];
const mapSvg = (pins, pick) => `<svg viewBox="0 0 400 250" ${pick ? 'id="pickMap"' : ''} role="img" aria-label="خريطة البلدية">
<rect width="400" height="250" style="fill:var(--soft)"/>
<path d="M0 230C80 200 120 240 200 215S330 190 400 210V250H0Z" fill="#7cc4e8" opacity=".7"/>
<g stroke="var(--card)" stroke-width="9" fill="none" stroke-linecap="round"><path d="M0 130H400M200 0V250M40 20 360 230M60 230 380 40"/></g>
<g stroke="var(--card)" stroke-width="4" fill="none"><path d="M0 60H400M0 180H400M100 0V250M300 0V250"/></g>
<rect x="180" y="112" width="40" height="36" rx="6" fill="var(--g)"/><text x="200" y="168" text-anchor="middle" font-size="11" fill="var(--ink)" font-weight="700">مقر البلدية</text>
${HPTS.slice(1).map((h, i) => `<text x="${h[0]}" y="${h[1] - 18}" text-anchor="middle" font-size="12" fill="var(--mut)" font-weight="700">${HAYS[i + 1]}</text>`).join('')}
<g id="pins">${pins.map(p => `<g transform="translate(${+p.x || 0},${+p.y || 0})">${PIN(p.c)}</g>`).join('')}</g></svg>`;
const stC = s => ['#d21034', '#e9a400', '#00703c'][s] || '#d21034';
const nearestHay = (x, y) => { let b = 0, bd = 1e9; HPTS.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; b = i; } }); return HAYS[b]; };

/* ---------- nav / render ---------- */
function nav() {
  const items = isMayor() ? [['admin', 'chart', 'اللوحة'], ['home', 'home', 'الشكاوى'], ['new', 'plus', ''], ['city', 'city', 'البلدية'], ['appts', 'cal', 'المواعيد']]
    : [['home', 'home', 'الشكاوى'], ['city', 'city', 'البلدية'], ['new', 'plus', ''], ['appts', 'cal', 'موعد'], ['me', 'user', 'حسابي']];
  $('#nav').innerHTML = items.map(i => i[0] === 'new' ? `<button data-t="new" aria-label="شكوى جديدة"><span class="fab" style="display:grid;place-items:center">${ic('plus')}</span><span>شكوى</span></button>`
    : `<button data-t="${i[0]}" class="${tab === i[0] ? 'on' : ''}">${ic(i[1])}<span>${i[2]}</span></button>`).join('');
}
$('#nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t === 'new') return newComplaint(); tab = b.dataset.t; render(); scrollTo(0, 0); };
function render() {
  if (!U) return;
  nav();
  const T = { home: 'الشكاوى', city: 'البلدية', appts: isMayor() ? 'المواعيد' : 'موعد مع الرئيس', me: 'حسابي', admin: 'لوحة رئيس البلدية' };
  $('#vTitle').textContent = T[tab];
  const focused = document.activeElement && document.activeElement.closest && document.activeElement.closest('#view');
  if (focused && (focused.tagName === 'TEXTAREA' || focused.tagName === 'INPUT')) return; // don't wipe typing
  $('#view').innerHTML = ({ home: vHome, city: vCity, appts: vAppts, me: vMe, admin: vAdmin })[tab]();
  if (tab === 'appts') initAppt();
}

/* ---------- complaints ---------- */
const who = c => { const p = S.priv[c.id]; return p ? `<b>${esc(p.name || 'ضيف')}</b> · ${esc(p.phone || 'بدون رقم')}` : '<b>…</b>'; };
function card(c) {
  return `<article class="card"><button class="cmp" data-open="${esc(c.id)}"><span class="cat">${ic(c.cat)}</span><span>
<span class="st s${+c.st || 0}">${ST[c.st] || ST[0]}</span><h3>${esc(c.title)}</h3>
<span class="meta"><span>${ic('pin')}${esc(c.hay)}</span><span>${ic('clock')}${ago(c.t)}</span><span>${ic('up')}${+c.votes || 0}</span>${(c.media || []).map(m => `<span>${ic(m)}</span>`).join('')}</span></span></button>
${isMayor() ? `<div class="who">${ic('lock', 'style="width:14px;height:14px;vertical-align:-2px"')} صاحب الشكوى: ${who(c)}</div>` : ''}
${c.reply ? `<div class="reply"><b>رد البلدية:</b> ${esc(c.reply)}</div>` : ''}</article>`;
}
function vHome() {
  const L = S.complaints; const n = s => L.filter(c => c.st === s).length;
  const list = L.filter(c => (filt < 0 || c.st === filt) && (catF === 'all' || c.cat === catF));
  return `<div class="stats"><div class="stat"><b style="color:var(--r)">${n(0)}</b><span>جديدة</span></div><div class="stat"><b style="color:#c48a00">${n(1)}</b><span>قيد المعالجة</span></div><div class="stat"><b style="color:var(--g)">${n(2)}</b><span>تم حلها</span></div></div>
<div class="sec"><h3>خريطة الشكاوى</h3></div><div class="map">${mapSvg(L.map(c => ({ x: c.x, y: c.y, c: stC(c.st) })))}</div>
<div class="sec"><h3>كل الشكاوى</h3></div>
<div class="chips" id="fSt">${[-1, 0, 1, 2].map(s => `<button class="chip ${filt === s ? 'on' : ''}" data-s="${s}">${s < 0 ? 'الكل' : ST[s]}</button>`).join('')}</div>
<div class="chips" id="fCat" style="margin-top:8px">${[['all', 'كل الأصناف'], ...CATS].map(c => `<button class="chip ${catF === c[0] ? 'on' : ''}" data-c="${c[0]}">${c[1]}</button>`).join('')}</div>
<div class="stack" style="margin-top:12px">${list.map(card).join('') || '<div class="empty">ما كاين حتى شكوى هنا. كن الأول واضغط +</div>'}</div>`;
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) return openC(o.dataset.open);
  const s = e.target.closest('#fSt [data-s]'); if (s) { filt = +s.dataset.s; render(); }
  const c = e.target.closest('#fCat [data-c]'); if (c) { catF = c.dataset.c; render(); }
});

/* ---------- sheet ---------- */
const sheet = html => { $('#sheetIn').innerHTML = '<div class="grab"></div>' + html; $('#sheet').hidden = false; $('#sheetIn').scrollTop = 0; };
const close = () => { $('#sheet').hidden = true; };
$('#sheet').onclick = e => { if (e.target.id === 'sheet' || e.target.closest('[data-x]')) close(); };
const head = t => `<div class="shead"><h3>${t}</h3><button class="ibtn" style="background:var(--card);color:var(--ink)" data-x aria-label="إغلاق">${ic('x')}</button></div>`;
const mediaHtml = m => { const u = safeSrc(m.data || m.url); if (!u) return ''; const t = m.type || ''; return t.startsWith('image') ? `<img src="${esc(u)}" alt="">` : t.startsWith('video') ? `<video src="${esc(u)}" controls playsinline></video>` : `<audio src="${esc(u)}" controls></audio>`; };

async function openC(id) {
  const c = S.complaints.find(x => x.id === id); if (!c) return;
  const voted = S.myVotes.has(id);
  const log = Array.isArray(c.log) ? c.log : [{ t: c.t, m: 'تم استلام الشكوى' }];
  sheet(head('تفاصيل الشكوى') + `<span class="st s${+c.st || 0}">${ST[c.st] || ST[0]}</span> <span class="meta" style="display:inline-flex">${ic(c.cat)} ${catName(c.cat)} · رقم ${esc(c.id.slice(0, 6).toUpperCase())}</span>
<h3 style="font-size:22px;margin:10px 0 6px">${esc(c.title)}</h3><p style="margin:0 0 8px;white-space:pre-line">${esc(c.text)}</p>
<div class="meta"><span>${ic('pin')}${esc(c.hay)}</span><span>${ic('clock')}${ago(c.t)}</span><span>${ic('user')}${isMayor() ? who(c) : 'مواطن (هوية محمية)'}</span></div>
<div class="prev" id="cMedia">${(c.media || []).length ? '<span class="meta">جاري تحميل المرفقات…</span>' : ''}</div>
<div class="map" style="margin-top:12px">${mapSvg([{ x: c.x, y: c.y, c: stC(c.st) }])}</div>
${isMayor() ? `<div class="who">${ic('lock', 'style="width:14px;height:14px;vertical-align:-2px"')} خاص بالرئيس فقط: ${who(c)}</div>` : ''}
<h3 style="font-size:17px;margin-top:16px">مسار الشكوى</h3><div class="tl">${log.map(l => `<div class="ok"><b>${esc(l.m)}</b><br><span class="meta">${ago(l.t)}</span></div>`).join('')}${c.st < 2 ? '<div>في انتظار الحل</div>' : ''}</div>
${c.reply ? `<div class="reply"><b>رد البلدية:</b> ${esc(c.reply)}</div>` : ''}
${!isMayor() ? `<div style="margin-top:14px"><button class="btn ${voted ? 'ghost' : ''}" id="vote">${ic('up')} ${voted ? 'سجّلت أنك متضرر أيضاً' : 'أنا أيضاً متضرر من هذا المشكل'} (${+c.votes || 0})</button></div>` : `
<h3 style="font-size:17px;margin-top:16px">إجراء الرئيس</h3>
<div class="adm" id="setSt">${ST.map((s, i) => `<button class="${c.st === i ? 'on' : ''}" data-i="${i}">${s}</button>`).join('')}</div>
<label class="l" for="rep">رد البلدية (يظهر للجميع)</label><textarea class="in" id="rep" placeholder="اكتب ما تم إنجازه...">${esc(c.reply || '')}</textarea>
<div style="height:10px"></div><button class="btn" id="saveRep">نشر الرد</button>
<div style="height:10px"></div><button class="btn ghost" id="delC" style="color:var(--r)">حذف الشكوى</button>`}`);
  if ((c.media || []).length) {
    try {
      const ms = await getDocs(query(collection(db, 'media'), where('cid', '==', id)));
      const box = $('#cMedia'); if (box) box.innerHTML = ms.docs.map(d => mediaHtml(d.data())).join('') || '';
    } catch (e) { const box = $('#cMedia'); if (box) box.innerHTML = ''; }
  }
  const vb = $('#vote'); if (vb) vb.onclick = async () => {
    if (isGuest()) return toast('أنشئ حساباً باش تقدر تدعم الشكوى');
    if (S.myVotes.has(id)) return;
    vb.disabled = true;
    try {
      const b = writeBatch(db);
      b.set(doc(db, 'votes', id + '_' + U.uid), { cid: id, uid: U.uid, t: Date.now() });
      b.update(doc(db, 'complaints', id), { votes: increment(1) });
      await b.commit(); S.myVotes.add(id); c.votes = (+c.votes || 0) + 1; openC(id);
    } catch (e) { toast(errMsg(e)); vb.disabled = false; }
  };
  const ss = $('#setSt'); if (ss) ss.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (i === c.st) return;
    try { await updateDoc(doc(db, 'complaints', id), { st: i, log: [...log, { t: Date.now(), m: ST[i] }] }); toast('تم تحديث الحالة'); setTimeout(() => openC(id), 400); } catch (e) { toast(errMsg(e)); }
  };
  const sr = $('#saveRep'); if (sr) sr.onclick = async () => {
    const r = $('#rep').value.trim(); if (!r) return toast('اكتب الرد أولاً');
    const upd = { reply: r, rt: Date.now() };
    if (c.st < 2) { upd.st = 2; upd.log = [...log, { t: Date.now(), m: 'تم الحل' }]; }
    try { await updateDoc(doc(db, 'complaints', id), upd); toast('نُشر الرد وأصبح مرئياً للمواطنين'); setTimeout(() => openC(id), 400); } catch (e) { toast(errMsg(e)); }
  };
  const dc = $('#delC'); if (dc) dc.onclick = async () => {
    if (dc.dataset.sure !== '1') { dc.dataset.sure = '1'; dc.textContent = 'اضغط مرة أخرى للتأكيد'; return; }
    try {
      const b = writeBatch(db);
      b.delete(doc(db, 'complaints', id)); b.delete(doc(db, 'private', id));
      const ms = await getDocs(query(collection(db, 'media'), where('cid', '==', id))); ms.docs.forEach(d => b.delete(d.ref));
      await b.commit(); close(); toast('تم حذف الشكوى');
    } catch (e) { toast(errMsg(e)); }
  };
}

/* ---------- media helpers ---------- */
const readURL = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
async function compressImage(f) {
  const url = URL.createObjectURL(f);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
  let q = 0.7, out = cv.toDataURL('image/jpeg', q);
  while (out.length > 700000 && q > 0.3) { q -= 0.15; out = cv.toDataURL('image/jpeg', q); }
  return out;
}

/* ---------- new complaint ---------- */
function newComplaint() {
  let cat = '', pin = null; const files = [];
  sheet(head('شكوى جديدة') + `<label class="l">نوع المشكل</label><div class="cats" id="nc">${CATS.map(c => `<button data-c="${c[0]}">${ic(c[0])}${c[1]}</button>`).join('')}</div>
<label class="l" for="nT">عنوان قصير</label><input class="in" id="nT" maxlength="100" placeholder="مثال: حفرة في الطريق قدام الجامع">
<label class="l" for="nD">اشرح المشكل</label><textarea class="in" id="nD" maxlength="2000" placeholder="واش صرا؟ من وقتاش؟"></textarea>
<label class="l">أرفق صورة، فيديو أو رسالة صوتية</label>
<div class="media"><label>${ic('cam')}صورة<input type="file" accept="image/*" data-k="cam"></label><label>${ic('vid')}فيديو<input type="file" accept="video/*" capture="environment" data-k="vid"></label><label>${ic('mic')}رسالة صوتية<input type="file" accept="audio/*" capture data-k="mic"></label></div>
<div class="prev" id="nP"></div>
<label class="l">حدد الموقع (اضغط على الخريطة)</label><div class="map">${mapSvg([], true)}</div><div class="meta" id="nL" style="margin-top:6px">${ic('pin')} لم يُحدد الموقع بعد</div>
<div class="priv">${ic('lock', 'style="width:16px;height:16px;vertical-align:-3px"')} اسمك ورقمك لا يظهران لأي مواطن. فقط رئيس البلدية يقدر يشوفهم باش يتصل بك إذا لزم.</div>
${isGuest() ? '<div class="priv" style="margin-top:8px">أنت ضيف: الشكوى تُرسل بدون اسم ولا رقم.</div>' : ''}
<div style="height:14px"></div><button class="btn red" id="nGo">إرسال الشكوى</button>`);
  $('#nc').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; $('#nc').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
  const showPrev = () => $('#nP').innerHTML = files.map(f => f.type.startsWith('image') ? `<img src="${f.preview}" alt="">` : f.type.startsWith('video') ? `<video src="${f.preview}" controls playsinline></video>` : `<audio src="${f.preview}" controls></audio>`).join('');
  $('#sheetIn').querySelectorAll('.media input').forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; inp.value = ''; if (!f) return;
    if (files.length >= 4) return toast('4 مرفقات كحد أقصى');
    const k = inp.dataset.k, type = f.type || (k === 'cam' ? 'image/jpeg' : k === 'vid' ? 'video/mp4' : 'audio/mpeg');
    if (storageApi) {
      if (f.size > 25e6) return toast('الملف كبير بزاف (25 ميغا كحد أقصى)');
      files.push({ k, type, file: f, preview: URL.createObjectURL(f) });
    } else if (k === 'cam') {
      try { const d = await compressImage(f); files.push({ k, type: 'image/jpeg', data: d, preview: d }); } catch (e) { return toast('ما قدرناش نقراو الصورة'); }
    } else {
      if (k === 'vid') return toast('إرسال الفيديو يحتاج تفعيل Storage في Firebase (شوف الدليل). أرسل صورة بدلاً منه.');
      if (f.size > 650000) return toast('الرسالة الصوتية طويلة. خليها أقل من دقيقة.');
      const d = await readURL(f); files.push({ k, type, data: d, preview: URL.createObjectURL(f) });
    }
    showPrev();
  });
  const pm = $('#pickMap'); pm.onclick = e => {
    const r = pm.getBoundingClientRect(); const x = Math.round((e.clientX - r.left) / r.width * 400), y = Math.round((e.clientY - r.top) / r.height * 250);
    pin = { x, y, hay: nearestHay(x, y) };
    pm.querySelector('#pins').innerHTML = `<g transform="translate(${x},${y})">${PIN('#d21034')}</g>`;
    $('#nL').innerHTML = ic('pin') + ' الموقع: ' + esc(pin.hay);
  };
  $('#nGo').onclick = async () => {
    const t = $('#nT').value.trim(), d = $('#nD').value.trim();
    if (!cat) return toast('اختر نوع المشكل'); if (t.length < 5) return toast('اكتب عنواناً أوضح');
    if (!d && !files.length) return toast('اشرح المشكل أو أرفق صورة/صوت'); if (!pin) return toast('حدد الموقع على الخريطة');
    const btn = $('#nGo'); btn.disabled = true; btn.textContent = 'جاري الإرسال…';
    try {
      const ref = doc(collection(db, 'complaints')); const now = Date.now();
      if (storageApi) for (const [i, f] of files.entries()) {
        const r = storageApi.ref(storageApi.st, `complaints/${U.uid}/${ref.id}_${i}`);
        await storageApi.upload(r, f.file, { contentType: f.type }); f.url = await storageApi.url(r);
      }
      const b = writeBatch(db);
      b.set(ref, { cat, title: t, text: d || '(مرفق)', hay: pin.hay, x: pin.x, y: pin.y, st: 0, t: now, votes: 0, uid: U.uid, media: [...new Set(files.map(f => f.k))], log: [{ t: now, m: 'تم استلام الشكوى' }] });
      b.set(doc(db, 'private', ref.id), { uid: U.uid, name: isGuest() ? 'ضيف (بدون هوية)' : U.name, phone: U.phone || '' });
      files.forEach((f, i) => b.set(doc(db, 'media', ref.id + '_' + i), f.url ? { cid: ref.id, uid: U.uid, type: f.type, url: f.url } : { cid: ref.id, uid: U.uid, type: f.type, data: f.data }));
      await b.commit();
      close(); tab = 'home'; filt = -1; catF = 'all'; render(); scrollTo(0, 0); toast('تم إرسال شكواك، رقمها ' + ref.id.slice(0, 6).toUpperCase());
    } catch (e) { toast(errMsg(e)); btn.disabled = false; btn.textContent = 'إرسال الشكوى'; }
  };
}

/* ---------- city: announcements + projects ---------- */
const projPic = (c, p) => `<svg class="pic" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="${p >= 100 ? '#00703c' : '#00542d'}"/><circle cx="330" cy="30" r="60" fill="#ffffff10"/><circle cx="60" cy="120" r="80" fill="#ffffff0d"/><g transform="translate(176 36) scale(2)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[c] || I.city}</g></svg>`;
function vCity() {
  return `<div class="sec" style="margin-top:4px"><h3>إعلانات الرئيس</h3>${isMayor() ? '<button id="addAnn">+ إعلان جديد</button>' : ''}</div>
<div class="stack">${S.anns.map(a => `<div class="card ann"><time>${ic('bell', 'style="width:14px;height:14px;vertical-align:-2px"')} ${ago(a.at)}</time><h3 style="font-size:17px;margin:4px 0">${esc(a.t)}</h3><p style="margin:0;color:var(--mut);white-space:pre-line">${esc(a.d)}</p>${isMayor() ? `<button class="chip" style="margin-top:8px" data-delann="${esc(a.id)}">حذف</button>` : ''}</div>`).join('') || '<div class="empty">ما كاين حتى إعلان حالياً</div>'}</div>
<div class="sec"><h3>المشاريع والإنجازات</h3>${isMayor() ? '<button id="addProj">+ مشروع</button>' : ''}</div>
<div class="stack">${S.projects.map(p => `<div class="card proj">${projPic(p.c, +p.p)}<div class="bd"><h3 style="font-size:17px">${esc(p.t)}</h3><p style="margin:4px 0;color:var(--mut);font-size:15px">${esc(p.d)}</p>
<div class="bar"><i style="width:${Math.min(100, Math.max(0, +p.p || 0))}%"></i></div><div class="meta"><span><b style="color:var(--g)">${+p.p >= 100 ? 'منجز' : 'نسبة الإنجاز ' + (+p.p || 0) + '%'}</b></span>${p.b ? `<span>الغلاف المالي: ${esc(p.b)}</span>` : ''}</div>
${isMayor() ? `<button class="chip" style="margin-top:8px" data-editproj="${esc(p.id)}">تعديل</button>` : ''}</div></div>`).join('') || '<div class="empty">ما كاين حتى مشروع منشور</div>'}</div>
<div class="sec"><h3>طلب الوثائق</h3></div>
<div class="card"><p style="margin:0 0 10px">اطلب وثيقتك من الهاتف، والبلدية تحضّرها. تجي تلقاها واجدة بلا طابور.</p><button class="btn ghost" id="goDocs">${ic('doc')} طلب وثيقة</button></div>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('#addAnn')) return annForm();
  if (e.target.closest('#addProj')) return projForm();
  const ep = e.target.closest('[data-editproj]'); if (ep) return projForm(S.projects.find(p => p.id === ep.dataset.editproj));
  const da = e.target.closest('[data-delann]'); if (da) { try { await deleteDoc(doc(db, 'anns', da.dataset.delann)); toast('تم حذف الإعلان'); } catch (err) { toast(errMsg(err)); } return; }
  if (e.target.closest('#goDocs')) return docsForm();
  if (e.target.closest('#bSos')) return sos();
  if (e.target.closest('#copyUid')) { try { await navigator.clipboard.writeText(U.uid); toast('تم النسخ'); } catch (err) { toast('انسخه يدوياً'); } }
});
function annForm() {
  sheet(head('إعلان جديد') + `<label class="l" for="anT">العنوان</label><input class="in" id="anT" maxlength="120"><label class="l" for="anD">النص</label><textarea class="in" id="anD" maxlength="3000"></textarea><div style="height:14px"></div><button class="btn" id="anGo">نشر الإعلان لكل المواطنين</button>`);
  $('#anGo').onclick = async () => {
    const t = $('#anT').value.trim(), d = $('#anD').value.trim(); if (!t || !d) return toast('املأ العنوان والنص');
    try { await setDoc(doc(collection(db, 'anns')), { t, d, at: Date.now() }); close(); toast('تم نشر الإعلان'); } catch (e) { toast(errMsg(e)); }
  };
}
function projForm(p) {
  p = p || {};
  sheet(head(p.id ? 'تعديل مشروع' : 'مشروع جديد') + `<label class="l" for="prT">اسم المشروع</label><input class="in" id="prT" maxlength="120" value="${esc(p.t || '')}">
<label class="l" for="prD">الوصف</label><textarea class="in" id="prD" maxlength="1000" style="min-height:80px">${esc(p.d || '')}</textarea>
<label class="l" for="prB">الغلاف المالي</label><input class="in" id="prB" maxlength="40" placeholder="مثال: 18 مليون دج" value="${esc(p.b || '')}">
<label class="l" for="prC">الصنف</label><select class="in" id="prC">${PCATS.map(c => `<option value="${c[0]}" ${p.c === c[0] ? 'selected' : ''}>${c[1]}</option>`).join('')}</select>
<label class="l" for="prP">نسبة الإنجاز: <span id="prPv">${+p.p || 0}</span>%</label><input type="range" id="prP" min="0" max="100" step="5" value="${+p.p || 0}" style="width:100%;accent-color:var(--g);height:44px">
<div style="height:14px"></div><button class="btn" id="prGo">حفظ</button>${p.id ? '<div style="height:10px"></div><button class="btn ghost" id="prDel" style="color:var(--r)">حذف المشروع</button>' : ''}`);
  $('#prP').oninput = () => $('#prPv').textContent = $('#prP').value;
  $('#prGo').onclick = async () => {
    const t = $('#prT').value.trim(); if (t.length < 3) return toast('اكتب اسم المشروع');
    const data = { t, d: $('#prD').value.trim(), b: $('#prB').value.trim(), c: $('#prC').value, p: +$('#prP').value, at: p.at || Date.now() };
    try { await setDoc(p.id ? doc(db, 'projects', p.id) : doc(collection(db, 'projects')), data); close(); toast('تم الحفظ'); } catch (e) { toast(errMsg(e)); }
  };
  const del = $('#prDel'); if (del) del.onclick = async () => { try { await deleteDoc(doc(db, 'projects', p.id)); close(); toast('تم الحذف'); } catch (e) { toast(errMsg(e)); } };
}

/* ---------- documents ---------- */
const DOCS = ['شهادة الميلاد (12 خ)', 'شهادة الإقامة', 'بطاقة العائلة', 'شهادة الوفاة', 'شهادة عدم العمل', 'مصادقة على وثيقة'];
function docsForm() {
  if (isGuest()) return toast('طلب الوثائق يحتاج حساباً باسمك');
  if (isMayor()) { tab = 'admin'; render(); return; }
  const mine = S.docs.slice().sort((a, b) => b.at - a.at);
  sheet(head('طلب وثيقة') + `<label class="l" for="dT">الوثيقة</label><select class="in" id="dT">${DOCS.map(d => `<option>${d}</option>`).join('')}</select>
<label class="l" for="dN">عدد النسخ</label><select class="in" id="dN">${[1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join('')}</select>
<div class="priv">تتحضّر الوثيقة ويتبدّل الطلب هنا إلى «واجدة». تجيبها ببطاقة التعريف من الشباك المخصص.</div>
<div style="height:14px"></div><button class="btn" id="dGo">إرسال الطلب</button>
${mine.length ? `<h3 style="font-size:17px;margin-top:18px">طلباتي</h3><div class="stack" style="margin-top:8px">${mine.map(d => `<div class="card" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>${esc(d.t)} × ${+d.n || 1}</span><span class="st ${d.ready ? 's2' : 's1'}">${d.ready ? 'واجدة' : 'قيد التحضير'}</span></div>`).join('')}</div>` : ''}`);
  $('#dGo').onclick = async () => {
    try { await setDoc(doc(collection(db, 'docreq')), { uid: U.uid, name: U.name, phone: U.phone, t: $('#dT').value, n: +$('#dN').value, ready: false, at: Date.now() }); toast('تم إرسال طلبك'); setTimeout(docsForm, 500); } catch (e) { toast(errMsg(e)); }
  };
}

/* ---------- appointments ---------- */
const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:30', '14:00'];
const dayDate = i => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; };
const dstr = i => { const d = dayDate(i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const dLabel = s => { const d = parseD(s); return d.toLocaleDateString('ar-DZ', { weekday: 'long' }) + ' ' + d.toLocaleDateString('ar-DZ-u-nu-latn', { day: 'numeric', month: 'long' }); };
const workDays = () => { const r = []; for (let i = 1; r.length < 8 && i < 20; i++) { const w = dayDate(i).getDay(); if (w !== 5 && w !== 6) r.push(dstr(i)); } return r; };
const slotOf = id => S.slots.find(s => s.id === id);
function vAppts() {
  if (isMayor()) {
    const L = S.appts.slice().sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    return `<div class="stack">${L.map(a => { const ok = slotOf(a.id)?.ok; return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${esc(dLabel(a.date))} · ${esc(a.slot)}</b><span class="st ${ok ? 's2' : 's1'}">${ok ? 'مؤكد' : 'في الانتظار'}</span></div>
<div style="margin-top:6px">${esc(a.name)} · ${esc(a.phone)}</div><div class="meta">${esc(a.why)}</div>${ok ? '' : `<div class="adm" style="grid-template-columns:1fr 1fr"><button data-ok="${esc(a.id)}">تأكيد</button><button data-no="${esc(a.id)}">رفض</button></div>`}</div>`; }).join('') || '<div class="empty">لا توجد مواعيد</div>'}</div>`;
  }
  if (isGuest()) return `<div class="empty">${ic('lock', 'style="width:40px;height:40px"')}<p>أخذ موعد مع الرئيس يحتاج حساباً باسمك.</p><button class="btn" id="toReg">إنشاء حساب</button></div>`;
  const mine = S.appts.slice().sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
  return `<div class="card"><p style="margin:0">اختر اليوم والساعة المناسبة. استقبال المواطنين من الأحد إلى الخميس.</p></div>
<label class="l">اليوم</label><div class="days" id="pD">${workDays().map((s, k) => `<button data-d="${s}" class="${(pDay ? pDay === s : k === 0) ? 'on' : ''}"><span>${parseD(s).toLocaleDateString('ar-DZ', { weekday: 'long' })}</span><b>${parseD(s).getDate()}</b></button>`).join('')}</div>
<label class="l">الساعة</label><div class="slots" id="pS"></div>
<label class="l" for="pW">سبب الموعد</label><textarea class="in" id="pW" maxlength="500" style="min-height:80px" placeholder="باختصار، واش حاب تحكي مع الرئيس؟"></textarea>
<div style="height:14px"></div><button class="btn" id="pGo">${ic('cal')} احجز الموعد</button>
${mine.length ? `<div class="sec"><h3>مواعيدي</h3></div><div class="stack">${mine.map(a => { const ok = slotOf(a.id)?.ok; return `<div class="card" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>${esc(dLabel(a.date))} · ${esc(a.slot)}</span><span class="st ${ok ? 's2' : 's1'}">${ok ? 'مؤكد' : 'في الانتظار'}</span></div>`; }).join('')}</div>` : ''}`;
}
let pDay = null, pSlot = null;
function drawSlots() {
  const el = $('#pS'); if (!el) return;
  const taken = S.slots.filter(s => s.date === pDay).map(s => s.slot);
  el.innerHTML = SLOTS.map(s => `<button data-s="${s}" ${taken.includes(s) ? 'disabled' : ''} class="${pSlot === s ? 'on' : ''}">${s}</button>`).join('');
}
const initAppt = () => { const days = workDays(); if (!pDay || !days.includes(pDay)) pDay = days[0]; drawSlots(); };
document.addEventListener('click', async e => {
  const d = e.target.closest('#pD [data-d]'); if (d) { pDay = d.dataset.d; pSlot = null; $('#pD').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === d)); drawSlots(); }
  const s = e.target.closest('#pS [data-s]'); if (s && !s.disabled) { pSlot = s.dataset.s; drawSlots(); }
  if (e.target.closest('#pGo')) {
    if (!pSlot) return toast('اختر الساعة'); const w = $('#pW').value.trim(); if (w.length < 5) return toast('اكتب سبب الموعد');
    const id = pDay + '_' + pSlot.replace(':', '');
    try {
      const b = writeBatch(db);
      b.set(doc(db, 'slots', id), { date: pDay, slot: pSlot, uid: U.uid, ok: false });
      b.set(doc(db, 'appts', id), { date: pDay, slot: pSlot, uid: U.uid, name: U.name, phone: U.phone, why: w, at: Date.now() });
      await b.commit(); pSlot = null; $('#pW').value = ''; $('#pW').blur(); render(); toast('تم إرسال طلب الموعد');
    } catch (err) { toast(err.code === 'permission-denied' ? 'هذه الساعة تحجزت. اختر ساعة أخرى.' : errMsg(err)); }
  }
  const ok = e.target.closest('[data-ok]'); if (ok) { try { await updateDoc(doc(db, 'slots', ok.dataset.ok), { ok: true }); toast('تم تأكيد الموعد'); } catch (err) { toast(errMsg(err)); } }
  const no = e.target.closest('[data-no]'); if (no) { try { const b = writeBatch(db); b.delete(doc(db, 'slots', no.dataset.no)); b.delete(doc(db, 'appts', no.dataset.no)); await b.commit(); toast('تم رفض الموعد'); } catch (err) { toast(errMsg(err)); } }
  if (e.target.closest('#toReg')) { await signOut(auth); setReg(true); }
});

/* ---------- me ---------- */
function vMe() {
  const mine = S.complaints.filter(c => c.uid === U.uid);
  return `<div class="card prof"><div class="av">${esc((U.name || 'ض')[0])}</div><div><h3 style="font-size:20px">${esc(U.name)}</h3><div class="meta">${isGuest() ? 'حساب ضيف' : esc(U.phone) + ' · ' + esc(U.hay || '')}</div></div></div>
<div class="stats" style="margin-top:12px"><div class="stat"><b>${mine.length}</b><span>شكاواي</span></div><div class="stat"><b>${mine.filter(c => c.st === 2).length}</b><span>تم حلها</span></div><div class="stat"><b>${S.myVotes.size}</b><span>دعمتها</span></div></div>
<div class="card list" style="margin-top:12px"><button id="goDocs">${ic('doc')}طلب الوثائق<span class="go">${ic('chev')}</span></button><button id="bSos">${ic('bell')}أرقام الطوارئ<span class="go">${ic('chev')}</span></button></div>
<div class="sec"><h3>شكاواي</h3></div><div class="stack">${mine.map(card).join('') || '<div class="empty">ما بعثت حتى شكوى. اضغط + باش تبدأ.</div>'}</div>
<div class="card" style="margin-top:16px;font-size:13px;color:var(--mut)">رقم الحساب (UID): <code style="direction:ltr;display:inline-block;overflow-wrap:anywhere">${esc(U.uid)}</code> <button class="chip" id="copyUid">نسخ</button></div>`;
}

/* ---------- mayor dashboard ---------- */
function vAdmin() {
  const L = S.complaints; const n = s => L.filter(c => c.st === s).length; const tot = L.length || 1;
  const byCat = CATS.map(c => [c[1], L.filter(x => x.cat === c[0]).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...byCat.map(x => x[1]));
  const urgent = L.filter(c => c.st < 2).sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 3);
  const pend = S.docs.filter(d => !d.ready).sort((a, b) => a.at - b.at);
  const waiting = S.slots.filter(s => !s.ok).length;
  return `<div class="card" style="background:var(--g);color:#fff;border:0"><div style="font-size:14px;opacity:.85">نسبة حل الشكاوى</div><div style="font-size:44px;font-weight:800;line-height:1.1">${L.length ? Math.round(n(2) / tot * 100) : 0}%</div><div class="bar" style="background:#ffffff33"><i style="width:${n(2) / tot * 100}%;background:#fff"></i></div><div style="font-size:14px">${n(2)} محلولة من ${L.length}</div></div>
<div class="stats" style="margin-top:10px"><div class="stat"><b style="color:var(--r)">${n(0)}</b><span>جديدة</span></div><div class="stat"><b style="color:#c48a00">${n(1)}</b><span>قيد المعالجة</span></div><div class="stat"><b>${waiting}</b><span>مواعيد تنتظر</span></div></div>
<div class="sec"><h3>الأكثر إلحاحاً</h3></div><div class="stack">${urgent.map(card).join('') || '<div class="empty" style="padding:14px">لا توجد شكاوى مفتوحة</div>'}</div>
${byCat.length ? `<div class="sec"><h3>الشكاوى حسب الصنف</h3></div><div class="card">${byCat.map(b => `<div class="hbar"><span>${b[0]}</span><div><i style="width:${b[1] / mx * 100}%"></i></div><b>${b[1]}</b></div>`).join('')}</div>` : ''}
<div class="sec"><h3>طلبات الوثائق</h3></div><div class="stack">${pend.map(d => `<div class="card"><b>${esc(d.t)} × ${+d.n || 1}</b><div class="meta">${esc(d.name)} · ${esc(d.phone)} · ${ago(d.at)}</div><div style="height:8px"></div><button class="btn" data-ready="${esc(d.id)}">الوثيقة واجدة</button></div>`).join('') || '<div class="empty" style="padding:14px">لا توجد طلبات معلقة</div>'}</div>
<div class="sec"><h3>نشر</h3></div><button class="btn ghost" id="addAnn">${ic('bell')} إعلان جديد للمواطنين</button><div style="height:10px"></div><button class="btn ghost" id="addProj">${ic('city')} مشروع جديد</button>`;
}
document.addEventListener('click', async e => { const r = e.target.closest('[data-ready]'); if (r) { try { await updateDoc(doc(db, 'docreq', r.dataset.ready), { ready: true, readyAt: Date.now() }); toast('تم: المواطن يشوف أن وثيقته واجدة'); } catch (err) { toast(errMsg(err)); } } });

/* ---------- SOS ---------- */
function sos() {
  const N = [['الحماية المدنية', '14'], ['الشرطة', '1548'], ['الدرك الوطني', '1055'], ['سونلغاز (أعطاب الكهرباء والغاز)', '3303']];
  sheet(head('أرقام الطوارئ') + `<div class="card list">${N.map(n => `<a href="tel:${n[1]}" style="display:flex;justify-content:space-between;align-items:center;min-height:56px;border-bottom:1px solid var(--ln);color:inherit;text-decoration:none"><span>${n[0]}</span><b style="font-size:22px;color:var(--r)">${n[1]}</b></a>`).join('')}</div><p class="sample">للحالات الخطيرة اتصل مباشرة بدل كتابة شكوى.</p>`);
}

/* ---------- PWA ---------- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
