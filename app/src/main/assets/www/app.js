/* RGS Staff Portal - phone app. Talks to the RGS School Management System on the school computer (/m/api). */
(function () {
'use strict';
var $ = function (s) { return document.querySelector(s); };
var store = {
  get: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
};
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var P = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  map: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  ring: '<circle cx="9" cy="14" r="5"/><circle cx="16" cy="14" r="5"/><path d="M12 4l1 2 2-1"/>',
  mosque: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  badge: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 18c1-3 9-3 10 0"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.2"/><path d="M14 10h4M14 14h4M6 17c.5-2 5.5-2 6 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  face: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="9" cy="10.5" r=".7"/><circle cx="15" cy="10.5" r=".7"/><path d="M12 10.5v3M9 15.5c1.2 1 4.8 1 6 0"/>',
  facecheck: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path class="y" d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  calcheck: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path class="y" d="M8.5 15.5l2.5 2.5 4.5-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/><path class="y" d="M17 4l1 1 2-2"/>'
};
var ic = function (n) { return '<svg viewBox="0 0 24 24">' + (P[n] || '') + '</svg>'; };

/* ---------------------------------------------------------------- phone storage (IndexedDB): cache of the school data + work waiting to be sent */
var MEM = { kv: {}, queue: {} }, DBP = null;
function idb() {
  if (DBP) return DBP;
  DBP = new Promise(function (res, rej) {
    try {
      var q = indexedDB.open('rgs-staff', 1);
      q.onupgradeneeded = function () { var d = q.result; d.createObjectStore('kv'); d.createObjectStore('queue', { keyPath: 'id' }); };
      q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
    } catch (e) { rej(e); }
  });
  return DBP;
}
function dbop(storeName, mode, fn, fallback) {
  return idb().then(function (d) {
    return new Promise(function (res, rej) {
      var t = d.transaction(storeName, mode), r = fn(t.objectStore(storeName));
      t.oncomplete = function () { res(r ? r.result : undefined); }; t.onerror = t.onabort = function () { rej(t.error); };
    });
  }).catch(function () { return fallback(); });          // no IndexedDB on this phone: the app still works, only without keeping data after it is closed
}
function kvGet(k) { return dbop('kv', 'readonly', function (s) { return s.get(k); }, function () { return MEM.kv[k]; }); }
function kvSet(k, v) { return dbop('kv', 'readwrite', function (s) { return s.put(v, k); }, function () { MEM.kv[k] = v; }); }
function kvDel(k) { return dbop('kv', 'readwrite', function (s) { return s.delete(k); }, function () { delete MEM.kv[k]; }); }
function qAll() {
  var u = store.get('user');
  return dbop('queue', 'readonly', function (s) { return s.getAll(); }, function () { return Object.keys(MEM.queue).map(function (k) { return MEM.queue[k]; }); })
    .then(function (a) { return (a || []).filter(function (i) { return i.user === u; }).sort(function (x, y) { return x.when < y.when ? -1 : 1; }); });
}
function qPut(i) { return dbop('queue', 'readwrite', function (s) { return s.put(i); }, function () { MEM.queue[i.id] = i; }); }
function qDel(id) { return dbop('queue', 'readwrite', function (s) { return s.delete(id); }, function () { delete MEM.queue[id]; }); }

/* ---------------------------------------------------------------- the school's clock (a phone clock can be wrong or changed; the time of an offline attendance comes from the school computer's time + the phone's own stopwatch) */
function mono() {
  try { if (window.RGSNative) { var a = String(window.RGSNative.clock()).split('|'); return { t: +a[0], boot: a[1] }; } } catch (e) {}
  return { t: Date.now(), boot: 'web' };
}
function parseTs(s) { var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : NaN; }
function fmtTs(ms) { var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds()); }
/* the school computer's time right now (estimated), or null when it cannot be trusted (the phone was restarted since the last contact with the school computer) */
function schoolNow() {
  var c = S.cache && S.cache.clock; if (!c) return null;
  var m = mono(); if (m.boot !== c.boot || m.t < c.mono) return null;
  if (c.wall && Math.abs((Date.now() - c.wall) - (m.t - c.mono)) > 10 * 60 * 1000) return null;     // the phone's date / time was changed (or the phone was off) since the last contact
  return c.srv + (m.t - c.mono);
}
function hm12(t) { var h = +t.slice(0, 2), m = t.slice(3, 5); return (h % 12 || 12) + ':' + m + (h < 12 ? ' am' : ' pm'); }
function newId() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

/* ---------------------------------------------------------------- offline login (the password is never kept, only a salted hash made on this phone) */
function hex(u8) { return Array.prototype.map.call(u8, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function pbk(pw, saltHex) {
  var enc = new TextEncoder(), salt = new Uint8Array((saltHex.match(/../g) || []).map(function (h) { return parseInt(h, 16); }));
  return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits'])
    .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, k, 256); })
    .then(function (b) { return hex(new Uint8Array(b)); });
}
function saveAuth(user, pw) {
  try {
    var salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    return pbk(pw, salt).then(function (h) { return kvSet('auth:' + user, { salt: salt, hash: h }); }).catch(function () {});
  } catch (e) { return Promise.resolve(); }
}
function checkAuth(user, pw) {
  return kvGet('auth:' + user).then(function (a) {
    if (!a) return null;
    try { return pbk(pw, a.salt).then(function (h) { return h === a.hash; }); } catch (e) { return null; }
  });
}

/* ---------------------------------------------------------------- cache of this staff member's data */
function cacheKey() { return 'cache:' + store.get('user'); }
function saveCache() { return S.cache ? kvSet(cacheKey(), S.cache) : Promise.resolve(); }
function loadCache() {
  return kvGet(cacheKey()).then(function (c) { S.cache = c || null; S.photo = (c && c.photo) || ''; S.notes = []; return kvGet('notes:' + store.get('user')); })
    .then(function (n) { S.notes = n || []; return S.cache; });
}
function addNote(ok, text) { S.notes.unshift({ ok: ok, text: text, at: Date.now() }); S.notes = S.notes.slice(0, 6); kvSet('notes:' + store.get('user'), S.notes); }
function setOnline(v) { if (S.online !== v) { S.online = v; paintStatus(); } }
function paintStatus() {
  var e = $('#sync'); if (!e) return;
  var ls = S.cache && S.cache.syncedAt ? S.cache.syncedAt : 0, d = new Date(ls), p = function (n) { return (n < 10 ? '0' : '') + n; }, h = d.getHours() % 12 || 12;
  e.innerHTML = '<span class="dot ' + (S.online ? 'on' : 'off') + '"></span>' + (S.online ? 'Connected' : 'Offline') + (S.pending ? ' &middot; <b>' + S.pending + ' waiting to send</b>' : '') +
    '<br>Last Sync: ' + (ls ? p(d.getDate()) + '-' + p(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + p(h) + ':' + p(d.getMinutes()) + (d.getHours() < 12 ? ' am' : ' pm') : '-');
}
function countPending() { return qAll().then(function (a) { S.pending = a.length; paintStatus(); return a; }); }

/* ---------------------------------------------------------------- sync: send what was done on the phone, fetch everything that the phone shows */
var syncing = null;
function syncNow() {
  if (syncing) return syncing;
  if (!store.get('token') || !store.get('base')) return Promise.reject(new Error('Not logged in.'));
  syncing = qAll().then(function (items) {
    return api('/sync', { method: 'POST', body: { items: items.map(function (i) { return { id: i.id, when: i.when, frames: i.frames, offline: true }; }) }, timeout: 120000 })
      .then(function (j) { return applySync(j, items); });
  }).then(function (j) { syncing = null; return j; }, function (e) { syncing = null; throw e; });
  return syncing;
}
function applySync(j, items) {
  var byId = {}; items.forEach(function (i) { byId[i.id] = i; });
  var jobs = [], sent = 0;
  (j.results || []).forEach(function (r) {
    if (!r.final) return;                                         // the school computer could not check the face yet: kept, tried again
    var it = byId[r.id]; jobs.push(qDel(r.id));
    var d = r.date ? dmy(r.date) : '';
    addNote(!!r.ok, (d ? d + ': ' : '') + r.message);
    sent++;
  });
  var m = mono(), c = S.cache || {};
  c.me = j.me; c.times = j.times || null; c.face = j.face; c.att = {};
  (j.attendance || []).forEach(function (a) { c.att[a.month] = a; });
  c.clock = { srv: parseTs(j.now), mono: m.t, boot: m.boot, wall: Date.now() }; c.syncedAt = Date.now();
  S.cache = c; S.me = j.me;
  return Promise.all(jobs).then(function () { return countPending(); }).then(function () {
    return fetchPhoto(j.me);
  }).then(function () { return saveCache(); }).then(function () {
    if (sent) toast(sent === 1 ? 'Your attendance was sent to the school.' : sent + ' items were sent to the school.');
    return j;
  });
}
function fetchPhoto(me) {
  if (!me.has_photo) { if (S.cache) S.cache.photo = ''; S.photo = ''; return Promise.resolve(); }
  if (S.cache && S.cache.photo && S.cache.photoAt && Date.now() - S.cache.photoAt < 6 * 3600 * 1000) { S.photo = S.cache.photo; return Promise.resolve(); }
  return fetch(store.get('base') + '/m/api/photo', { headers: { Authorization: 'Bearer ' + store.get('token') } })
    .then(function (r) { return r.ok ? r.blob() : null; })
    .then(function (b) { return !b ? null : new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { res(null); }; fr.readAsDataURL(b); }); })
    .then(function (u) { if (u) { S.photo = u; S.cache.photo = u; S.cache.photoAt = Date.now(); } }).catch(function () {});
}
/* a quiet sync in the background: on start, when the phone gets a network, when the app comes back to the screen, and every minute */
function bgSync(force) {
  if (!S.me || !store.get('token') || S.busy || syncing) return;
  var cam = S.view === 'mark' || S.view === 'reg';
  if (cam) return;                                                    // never disturb the camera screens
  var due = S.pending > 0 || force || !S.cache || !S.cache.syncedAt || Date.now() - S.cache.syncedAt > 5 * 60 * 1000;
  if (!due) return;
  syncNow().then(function () { if (!S.busy && (S.view === 'home' || S.view === 'profile' || S.view === 'att')) { go(S.view, S.view === 'profile' ? S.tab : undefined, true); } }, function (e) {
    if (e && e.status === 401) return;                                // dropLogin already ran
    if (e && e.status === 403) { toast(e.message); }
  });
}
window.addEventListener('online', function () { bgSync(true); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) bgSync(false); });
setInterval(function () { bgSync(false); }, 60000);

var S = { cache: null, notes: [], pending: 0, online: false, me: null, view: '', tab: 'Personal', month: '', photo: '', stream: null, busy: false };
var view = $('#view');

function toast(m) { var t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ''; }, 2600); }
function title(a, b) { $('#t1').textContent = a; $('#t2').textContent = b || ''; $('#title').className = b ? 'two' : ''; }
function dmy(s) { return /^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(8, 10) + '-' + s.slice(5, 7) + '-' + s.slice(0, 4) : (s || ''); }
function stamp() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }, h = d.getHours() % 12 || 12;
  $('#sync').textContent = 'Last Sync: ' + p(d.getDate()) + '-' + p(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + p(h) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + (d.getHours() < 12 ? ' am' : ' pm');
}

/* ---------------------------------------------------------------- server calls */
function api(path, o) {
  o = o || {};
  var base = store.get('base');
  if (!base) return Promise.reject(new Error('Please enter the school server address first.'));
  var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, o.timeout || 20000);
  var h = { 'Content-Type': 'application/json' };
  if (store.get('token') && !o.anon) h.Authorization = 'Bearer ' + store.get('token');
  return fetch(base + '/m/api' + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined, signal: ctl.signal })
    .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { return { r: r, j: j }; }); })
    .then(function (x) {
      clearTimeout(tm);
      if (!x.j) throw new Error('The school computer gave an unexpected answer. Check the server address.');
      setOnline(true);
      if (!x.j.ok) { var e = new Error(x.j.error || 'Something went wrong.'); e.status = x.r.status; e.data = x.j; if (x.r.status === 401 && !o.anon) { var uu = store.get('user'); kvDel('auth:' + uu); kvDel('tok:' + uu); dropLogin('Your login was changed or switched off. Please log in again with the school connection.'); } throw e; }
      return x.j;
    }, function (e) {
      clearTimeout(tm);
      var ne;
      if (e && e.name === 'AbortError') ne = new Error('The school computer did not answer in time. Connect to the school Wi-Fi and try again.');
      else if (e instanceof TypeError) ne = new Error('Cannot reach the school computer. Connect to the school Wi-Fi and check the server address.');
      if (ne) { ne.net = true; setOnline(false); throw ne; }
      throw e;
    });
}
function dropLogin(msg) { store.del('token'); S.me = null; S.photo = ''; stopCam(); $('#drawer').innerHTML = ''; go('login'); if (msg) setTimeout(function () { var r = $('#res'); if (r) r.innerHTML = '<div class="msg bad">' + esc(msg) + '</div>'; }, 30); }
function loadMe() { return syncNow().then(function () { return S.me; }); }

/* ---------------------------------------------------------------- camera */
function stopCam() { if (S.stream) { S.stream.getTracks().forEach(function (t) { t.stop(); }); S.stream = null; } }
function startCam(v) {
  stopCam();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('This phone cannot open the camera here.'));
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }).then(function (s) {
    S.stream = s; v.srcObject = s; return v.play();
  }).catch(function (e) {
    throw new Error(e && e.name === 'NotAllowedError' ? 'Camera permission is needed. Allow the camera for this app in the phone settings.' : 'The camera could not be opened.');
  });
}
function snap(v) {
  var w = 640, h = Math.round((v.videoHeight || 480) * w / (v.videoWidth || 640)), c = document.createElement('canvas');
  c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.85);
}
var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

/* ---------------------------------------------------------------- navigation */
function go(v, arg, quiet) {
  stopCam(); S.view = v; if (!quiet) closeDrawer();
  var f = { setup: vSetup, login: vLogin, home: vHome, profile: vProfile, mark: vMark, reg: vReg, att: vAtt }[v] || vHome;
  if (!quiet) window.scrollTo(0, 0);
  f(arg); paintStatus();
}
function openDrawer() { $('#scrim').className = 'on'; $('#drawer').className = 'on'; }
function closeDrawer() { $('#scrim').className = ''; $('#drawer').className = ''; }
function buildDrawer() {
  var m = S.me;
  $('#drawer').innerHTML = '<div class="dh">' + esc(m.name) + '<small>' + esc(m.designation) + '</small></div>' +
    '<a data-go="home">Home</a>' + (m.rights.profile ? '<a data-go="profile">My Profile</a>' : '') + (m.rights.mark ? '<a data-go="mark">Mark Attendance</a>' : '') + (m.rights.history ? '<a data-go="att">My Attendance</a>' : '') +
    (m.rights.mark ? '<a data-go="reg">Register Face</a>' : '') + '<a data-go="setup">Server Address</a><a id="wipe">Remove my data from this phone</a><a class="out" id="logout">Log out</a>';
}
window.rgsBack = function () {
  if ($('#drawer').className === 'on') { closeDrawer(); return true; }
  if (S.me && S.view !== 'home') { go('home'); return true; }
  if (!S.me && S.view === 'setup' && store.get('base')) { go('login'); return true; }
  return false;
};

/* ---------------------------------------------------------------- screens */
function head(strip) {
  var m = S.me, av = S.photo ? 'style="background-image:url(' + S.photo + ')"' : '';
  return '<div class="card"><div class="avatar" ' + av + '>' + (S.photo ? '' : esc((m.name || '?').replace(/^(Mr|Mrs|Ms|Miss|Dr)\.?\s+/i, '').charAt(0))) + '</div>' +
    '<div class="trio"><div>Contact<b class="v">' + esc(m.mobile || '-') + '</b></div><div class="w">WELCOME!<b>' + esc(m.name) + '</b></div><div>CNIC<b class="v">' + esc(m.cnic || '-') + '</b></div></div>' +
    (strip ? '<div class="strip"><div>School<b>' + esc(m.school) + '</b></div><div>Designation<b>' + esc(m.designation || '-') + '</b></div><div>Role<b>' + esc(m.category || '-') + '</b></div></div>' : '') + '</div>';
}

function vSetup() {
  title('RGS Staff Portal', 'School Server');
  view.innerHTML = '<div class="lead"><img src="logo.png" alt=""><h3>Connect to the school</h3><p>Connect your phone to the school Wi-Fi, then enter the address of the school computer (ask the school office).</p></div>' +
    '<div class="form"><label>School computer address</label><input id="srv" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="192.168.1.20:8080" value="' + esc(store.get('base').replace(/^http:\/\//, '')) + '">' +
    '<button class="btn" id="conn">Connect</button><div id="res"></div></div>';
  $('#conn').onclick = function () {
    var v = $('#srv').value.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (!/^[A-Za-z0-9.\-]+(:\d{2,5})?$/.test(v)) { $('#res').innerHTML = '<div class="msg bad">Enter the address like 192.168.1.20:8080</div>'; return; }
    var old = store.get('base'); store.set('base', 'http://' + v);
    $('#conn').disabled = true; $('#res').innerHTML = '<div class="msg info">Connecting...</div>';
    api('/ping', { anon: true, timeout: 8000 }).then(function (j) {
      toast('Connected to ' + j.school); go(S.me ? 'home' : 'login');
    }, function (e) { store.set('base', old); $('#conn').disabled = false; $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; });
  };
}

function vLogin() {
  title('RGS Staff Portal', 'Login');
  view.innerHTML = '<div class="lead"><img src="logo.png" alt=""><h3>Staff login</h3><p>Use the user name and password that the school office gave you. The first login needs the school Wi-Fi; after that you can also log in without it.</p></div>' +
    '<div class="form"><label>User name</label><input id="un" autocapitalize="off" autocomplete="username" value="' + esc(store.get('user')) + '"><label>Password</label><input id="pw" type="password" autocomplete="current-password">' +
    '<button class="btn" id="li">Login</button><div id="res"></div><button class="btn l" id="chg">Change school address</button></div>';
  $('#chg').onclick = function () { go('setup'); };
  var finish = function () { buildDrawer(); countPending().then(function () { go('home'); bgSync(true); }); };
  var submit = function () {
    var u = $('#un').value.trim(), p = $('#pw').value; if (!u || !p) { $('#res').innerHTML = '<div class="msg bad">Enter your user name and password.</div>'; return; }
    var key = u.toLowerCase();
    $('#li').disabled = true; $('#res').innerHTML = '<div class="msg info">Please wait...</div>';
    api('/login', { method: 'POST', anon: true, timeout: 10000, body: { username: u, password: p, device: (navigator.userAgent.match(/\(([^)]+)\)/) || [])[1] || 'phone' } })
      .then(function (j) {
        store.set('token', j.token); store.set('user', key);
        return kvSet('tok:' + key, j.token).then(function () { return saveAuth(key, p); }).then(loadCache).then(function () { return syncNow(); }).then(finish);
      })
      .catch(function (e) {
        if (!e.net) { store.del('token'); $('#li').disabled = false; $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; return; }
        // the school computer cannot be reached: log in on this phone with the data kept from an earlier login
        store.set('user', key);
        checkAuth(key, p).then(function (okp) {
          if (okp === null) { $('#li').disabled = false; $('#res').innerHTML = '<div class="msg bad">The first login on this phone needs the school Wi-Fi. Connect to it once, then you can log in anywhere.</div>'; return; }
          if (!okp) { $('#li').disabled = false; $('#res').innerHTML = '<div class="msg bad">Incorrect user name or password.</div>'; return; }
          return Promise.all([kvGet('tok:' + key), loadCache()]).then(function (a) {
            if (!a[0] || !S.cache || !S.cache.me) { $('#li').disabled = false; $('#res').innerHTML = '<div class="msg bad">No saved data for this login. Connect to the school Wi-Fi once.</div>'; return; }
            store.set('token', a[0]); S.me = S.cache.me; finish();
          });
        });
      });
  };
  $('#li').onclick = submit; $('#pw').onkeydown = function (e) { if (e.key === 'Enter') submit(); };
}

function vHome() {
  title('RGS Staff Portal', '');
  var rg = S.me.rights;     // what the school office allowed for this user (computer software: System Management > Users > Mobile App)
  view.innerHTML = head(false) + '<div class="tiles">' +
    (rg.profile ? '<a class="tile" data-go="profile">' + ic('user') + 'My Profile</a>' : '') + (rg.mark ? '<a class="tile" data-go="mark">' + ic('facecheck') + 'Mark Attendance</a>' : '') +
    (rg.history ? '<a class="tile" data-go="att">' + ic('calcheck') + 'My Attendance</a>' : '') + (rg.mark ? '<a class="tile" data-go="reg">' + ic('face') + (S.me.face.enrolled ? 'Update Face' : 'Register Face') + '</a>' : '') + '</div>' +
    (rg.mark && !S.me.face.enrolled ? '<div class="msg info">Register your face once to mark attendance with the camera.</div>' : '') +
    (S.pending ? '<div class="msg info">' + S.pending + ' attendance waiting to be sent. It is sent automatically when this phone reaches the school computer.</div>' : '') +
    (S.notes.length ? '<div class="notes"><b>Messages from the school</b>' + S.notes.map(function (n) { return '<div class="note ' + (n.ok ? 'ok' : 'bad') + '">' + esc(n.text) + '</div>'; }).join('') + '<button class="btn l" id="clrn">Clear messages</button></div>' : '');
  if ($('#clrn')) $('#clrn').onclick = function () { S.notes = []; kvDel('notes:' + store.get('user')); vHome(); };
}

function info(k, v, icon, wide) { return '<div class="info' + (wide ? ' wide' : '') + (v ? '' : ' dim') + '">' + ic(icon) + '<span class="k">' + esc(k) + '</span><span class="val">' + esc(v || 'N/A') + '</span></div>'; }
function vProfile(tab) {
  if (typeof tab === 'string') S.tab = tab;
  var m = S.me, tabs = (m.rights.profile ? ['Personal', 'Official', 'Education'] : []).concat(m.rights.history ? ['Attendance'] : []);
  if (tabs.indexOf(S.tab) < 0) S.tab = tabs[0];
  title('RGS Staff', 'My Profile');
  view.innerHTML = head(true) + '<div class="tabs"><button class="ar" id="tl">&#8249;</button><div class="row" id="trow">' + tabs.map(function (t) { return '<button class="tab' + (t === S.tab ? ' on' : '') + '" data-tab="' + t + '">' + t + '</button>'; }).join('') +
    '</div><button class="ar" id="tr">&#8250;</button></div><div id="tb"></div>';
  $('#tl').onclick = function () { $('#trow').scrollBy({ left: -140, behavior: 'smooth' }); }; $('#tr').onclick = function () { $('#trow').scrollBy({ left: 140, behavior: 'smooth' }); };
  var tb = $('#tb');
  if (S.tab === 'Personal') tb.innerHTML = '<div class="pill"><span>Personal Profile</span></div><div class="grid3">' + m.personal.map(function (x) { return info(x[0], x[1], x[2], /Address/.test(x[0])); }).join('') + '</div>';
  else if (S.tab === 'Official') tb.innerHTML = '<div class="pill"><span>Official Profile</span></div><div class="grid3">' + m.official.map(function (x) { return info(x[0], x[1], x[2], x[0] === 'Email'); }).join('') + '</div>';
  else if (S.tab === 'Education') tb.innerHTML = '<div class="pill"><span>Educational Profile</span></div>' + (m.education.length ? m.education.map(function (e) {
    return '<div class="res"><b>' + esc(e.level) + '</b>' + (e.title ? ' - ' + esc(e.title) : '') + '<br>' + (e.grp ? 'Group: ' + esc(e.grp) + '<br>' : '') + (e.board ? 'Board / University: ' + esc(e.board) + '<br>' : '') + (e.year ? 'Passing year: ' + esc(e.year) : '') + (e.marks ? ' &middot; Marks: ' + esc(e.marks) : '') + '</div>'; }).join('') : '<div class="empty">No data found!!!</div>');
  else { tb.innerHTML = '<div class="pill"><span>Attendance</span></div><div id="attbox"><div class="spin"></div></div>'; loadAtt($('#attbox')); }
}

function loadAtt(box) {
  if (!S.month) S.month = '';
  var show = function (j, offline, waiting) {
    S.month = j.month;
    var nm = new Date(j.month + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), t = j.today_rec;
    var isNow = j.month === j.today.slice(0, 7);
    var mine = waiting.filter(function (w) { return w.when.slice(0, 7) === j.month; });
    box.innerHTML = (offline ? '<div class="msg info" style="margin-top:0">Offline: showing the data saved on this phone at the last sync.</div>' : '') +
      '<div class="mon"><button id="pm">&#8249;</button><span>' + esc(nm) + '</span><button id="nm">&#8250;</button></div>' +
      (isNow ? '<div class="res"><div class="row2"><b>Today</b><span class="chip ' + (t ? t.status : '') + '">' + (t ? esc(t.status) : 'Not marked yet') + '</span></div>' + (t && t.time_in ? 'Time in: <b>' + esc(t.time_in) + '</b>' : '') + (t && t.time_out ? ' &nbsp; Time out: <b>' + esc(t.time_out) + '</b>' : '') + '</div>' : '') +
      mine.map(function (w) { return '<div class="res"><div class="row2"><b>' + esc(dmy(w.when.slice(0, 10))) + '</b><span class="chip Wait">Waiting to send</span></div>' + (w.kind === 'in' ? 'Check-in ' : 'Check-out ') + esc(hm12(w.when.slice(11, 16))) + ' (made on this phone)</div>'; }).join('') +
      '<div class="sum"><div><b>' + j.counts.Present + '</b>Present</div><div><b>' + j.counts.Absent + '</b>Absent</div><div><b>' + j.counts.Leave + '</b>Leave</div></div>' +
      (j.rows.length ? j.rows.map(function (r) {
        var wd = new Date(r.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
        return '<div class="res"><div class="row2"><b>' + esc(dmy(r.date)) + ' <span style="font-weight:400;color:#666">' + wd + '</span></b><span class="chip ' + esc(r.status) + '">' + esc(r.status) + '</span></div>' + (r.time_in ? 'In: ' + esc(r.time_in) : '') + (r.time_out ? ' &nbsp; Out: ' + esc(r.time_out) : '') + '</div>'; }).join('') : '<div class="empty">No data found!!!</div>');
    var shift = function (d) { var p = j.month.split('-'), x = new Date(+p[0], +p[1] - 1 + d, 1); S.month = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); box.innerHTML = '<div class="spin"></div>'; loadAtt(box); };
    $('#pm').onclick = function () { shift(-1); }; $('#nm').onclick = function () { shift(1); };
  };
  qAll().then(function (waiting) {
    var cached = function () {
      var c = S.cache && S.cache.att, m = S.month || (S.cache && S.cache.clock ? fmtTs(schoolNow() || Date.now()).slice(0, 7) : '');
      if (c && !m) m = Object.keys(c).sort().pop();
      if (c && c[m]) {
        var j = JSON.parse(JSON.stringify(c[m])), n = schoolNow();
        if (n !== null) { j.today = fmtTs(n).slice(0, 10); }
        var all = (c[j.today.slice(0, 7)] || { rows: [] }).rows; j.today_rec = null;
        all.forEach(function (r) { if (r.date === j.today) j.today_rec = { status: r.status, time_in: r.time_in, time_out: r.time_out }; });
        return show(j, true, waiting);
      }
      box.innerHTML = '<div class="msg bad">This month is not saved on this phone. Connect to the school Wi-Fi to see it.</div><div class="mon"><button id="pm">&#8249;</button><span></span><button id="nm">&#8250;</button></div>';
      var go2 = function (d) { var p = (m || '').split('-'); if (p.length < 2) return; var x = new Date(+p[0], +p[1] - 1 + d, 1); S.month = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); loadAtt(box); };
      $('#pm').onclick = function () { go2(-1); }; $('#nm').onclick = function () { go2(1); };
    };
    api('/attendance' + (S.month ? '?month=' + S.month : ''), { timeout: 8000 }).then(function (j) {
      if (S.cache) { S.cache.att = S.cache.att || {}; S.cache.att[j.month] = j; saveCache(); }
      show(j, false, waiting);
    }, function (e) { if (e.net) cached(); else box.innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; });
  });
}
function vAtt() { title('RGS Staff', 'My Attendance'); S.tab = 'Attendance'; S.month = ''; vProfile('Attendance'); title('RGS Staff', 'My Attendance'); }

/* ---- face: mark attendance */
function camBox() { return '<div class="cam" id="cam"><video id="v" playsinline muted autoplay></video><div class="ph" id="ph">Starting camera...</div></div>'; }
function localState() {
  var c = S.cache, t = c && c.times;
  if (!t) return Promise.resolve({ state: 'unset', message: 'The school office has not set the attendance times, or this phone has not received them yet. Connect to the school Wi-Fi once.' });
  var n = schoolNow();
  if (n === null) return Promise.resolve({ state: 'closed', message: 'This phone was restarted since it last reached the school computer, so its time cannot be trusted. Connect to the school Wi-Fi once, then you can mark attendance.' });
  var ts = fmtTs(n), day = ts.slice(0, 10), hm = ts.slice(11, 16);
  return qAll().then(function (w) {
    var ar = c.att && c.att[day.slice(0, 7)] ? c.att[day.slice(0, 7)].rows : [], rec = null;
    ar.forEach(function (r) { if (r.date === day) rec = r; });
    var wIn = w.some(function (x) { return x.when.slice(0, 10) === day && x.kind === 'in'; }), wOut = w.some(function (x) { return x.when.slice(0, 10) === day && x.kind === 'out'; });
    var doneIn = wIn || !!(rec && rec.status === 'Present' && rec.time_in), doneOut = wOut || !!(rec && rec.time_out);
    var out = { now: hm, in_text: hm12(t.in_from) + ' - ' + hm12(t.in_to), out_text: hm12(t.out_from) + ' - ' + hm12(t.out_to) };
    if (t.in_from <= hm && hm <= t.in_to) return doneIn ? Object.assign(out, { state: 'already', message: 'Attendance already marked.' }) : Object.assign(out, { state: 'in', message: 'Check-in is open until ' + hm12(t.in_to) + '.' });
    if (t.out_from <= hm && hm <= t.out_to) {
      if (!doneIn) return Object.assign(out, { state: 'need_in', message: 'Your check-in was not marked today, so check-out cannot be marked. Please contact the school office.' });
      return doneOut ? Object.assign(out, { state: 'already', message: 'Attendance already marked.' }) : Object.assign(out, { state: 'out', message: 'Check-out is open until ' + hm12(t.out_to) + '.' });
    }
    return Object.assign(out, { state: 'closed', message: 'Attendance can be marked only between ' + out.in_text + ' (check-in) and ' + out.out_text + ' (check-out).' });
  });
}
function vMark() {
  title('RGS Staff', 'Mark Attendance');
  view.innerHTML = '<div class="panel"><div class="spin"></div></div>';
  if (!S.me.face.enrolled) {
    view.innerHTML = '<div class="panel"><div class="msg info">Please register your face first (needs the school Wi-Fi).</div><button class="btn" id="rg">Register Face</button></div>';
    $('#rg').onclick = function () { go('reg'); }; return;
  }
  api('/attendance/state', { timeout: 6000 }).then(function (j) { markScreen(j, false); }, function (e) {
    if (e.net) return localState().then(function (st) { markScreen(st, true); });
    view.innerHTML = '<div class="panel"><div class="msg bad">' + esc(e.message) + '</div><button class="btn l" id="hm">Home</button></div>'; $('#hm').onclick = function () { go('home'); };
  });
}
function markScreen(j, offline) {
  var times = j.in_text ? '<div class="msg info" style="margin-top:0">Check-in: <b>' + esc(j.in_text) + '</b><br>Check-out: <b>' + esc(j.out_text) + '</b></div>' : '';
  var off = offline ? '<div class="msg info" style="margin-top:0">Offline. Your attendance is saved on this phone with the school time and is sent automatically when the phone reaches the school computer.</div>' : '';
  if (j.state !== 'in' && j.state !== 'out') {            // closed / already marked / not set / no check-in: the answer is shown, no camera needed
    view.innerHTML = '<div class="panel">' + off + times + '<div class="msg ' + (j.state === 'already' ? 'ok' : 'bad') + '">' + esc(j.message) + '</div><button class="btn l" id="hm">Home</button></div>';
    $('#hm').onclick = function () { go('home'); }; return;
  }
  var kind = j.state === 'in' ? 'Check-in' : 'Check-out';
  view.innerHTML = '<div class="panel">' + off + times + '<div style="height:12px"></div>' + camBox() + '<div class="prompt" id="pr">Look straight at the camera</div><button class="btn" id="go" disabled>Mark ' + kind + '</button><div id="res"></div></div>';
  var v = $('#v');
  startCam(v).then(function () { $('#ph').style.display = 'none'; $('#go').disabled = false; }, function (e) { $('#ph').textContent = ''; $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; });
  var saveHere = function (frames, btn, cam, pr) {
    var n = schoolNow();
    if (n === null) { cam.className = 'cam bad'; $('#res').innerHTML = '<div class="msg bad">This phone was restarted, so its time cannot be trusted. Connect to the school Wi-Fi once and try again.</div>'; btn.disabled = false; return; }
    var when = fmtTs(n);
    return qPut({ id: newId(), user: store.get('user'), when: when, kind: j.state, frames: frames, created: Date.now() }).then(countPending).then(function () {
      stopCam(); cam.className = 'cam ok'; btn.style.display = 'none'; pr.textContent = (S.me.name || '');
      $('#res').innerHTML = '<div class="msg ok">' + kind + ' saved on this phone at ' + esc(hm12(when.slice(11, 16))) + '. It will be sent to the school automatically when you are connected.</div><button class="btn g" id="hm">Done</button>';
      $('#hm').onclick = function () { go('home'); }; setTimeout(function () { bgSync(true); }, 1500);
    });
  };
  $('#go').onclick = function () {
    var btn = $('#go'), cam = $('#cam'), pr = $('#pr'), frames = [], steps = ['Look at the camera', 'Blink now', 'Look at the camera', 'Blink again'], i = 0;
    btn.disabled = true; cam.className = 'cam'; $('#res').innerHTML = ''; S.busy = true;
    (function next() {
      if (i < steps.length) { pr.textContent = steps[i]; return wait(i ? 500 : 700).then(function () { frames.push(snap(v)); i++; next(); }); }
      if (offline) { pr.textContent = 'Saving...'; S.busy = false; return saveHere(frames, btn, cam, pr); }
      pr.textContent = 'Checking your face...';
      api('/face/mark', { method: 'POST', body: { frames: frames }, timeout: 60000 }).then(function (r) {
        S.busy = false; cam.className = 'cam ok'; btn.style.display = 'none'; pr.textContent = r.name; $('#res').innerHTML = '<div class="msg ok">' + esc(r.message) + '</div><button class="btn g" id="hm">Done</button>';
        $('#hm').onclick = function () { go('home'); }; stopCam(); setTimeout(function () { bgSync(true); }, 500);
      }, function (e) {
        S.busy = false;
        if (e.net) { return saveHere(frames, btn, cam, pr); }               // the connection was lost: keep it on the phone and send it later
        var st = e.data && e.data.state;
        if (st) { stopCam(); markScreen({ state: st, message: e.message, in_text: e.data.in_text, out_text: e.data.out_text }, false); return; }   // the time ended / already marked meanwhile
        cam.className = 'cam bad'; pr.textContent = 'Look straight at the camera';
        $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>' + (e.data && e.data.need_enroll ? '<button class="btn" id="rg">Register Face</button>' : '');
        if ($('#rg')) $('#rg').onclick = function () { go('reg'); };
        btn.disabled = false;
      });
    })();
  };
}

/* ---- face: registration */
function vReg() {
  title('RGS Staff', 'Register Face');
  view.innerHTML = '<div class="panel">' + camBox() + '<div class="prompt" id="pr">Your face is registered once and then used to mark your attendance. Stand in good light, alone, without a cap or sunglasses. (This step needs the school Wi-Fi.)</div><div class="dots" id="dots"></div><button class="btn" id="go" disabled>' + (S.me.face.enrolled ? 'Register Again' : 'Start Registration') + '</button><div id="res"></div></div>';
  var v = $('#v');
  startCam(v).then(function () { $('#ph').style.display = 'none'; $('#go').disabled = false; }, function (e) { $('#ph').textContent = ''; $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; });
  var steps = ['Look straight at the camera', 'Look straight and smile', 'Turn your head a little to the left', 'Turn your head a little to the right', 'Look straight again', 'Look straight, eyes wide open'];
  $('#dots').innerHTML = steps.map(function () { return '<i></i>'; }).join('');
  $('#go').onclick = function () {
    var btn = $('#go'), cam = $('#cam'), pr = $('#pr'), frames = [], i = 0, dots = document.querySelectorAll('#dots i');
    btn.disabled = true; cam.className = 'cam'; $('#res').innerHTML = '';
    (function next() {
      if (i >= steps.length) {
        pr.textContent = 'Saving your face...';
        return api('/face/enroll', { method: 'POST', body: { frames: frames }, timeout: 90000 }).then(function (j) {
          cam.className = 'cam ok'; btn.style.display = 'none'; S.me.face.enrolled = true; pr.textContent = ''; stopCam();
          $('#res').innerHTML = '<div class="msg ok">' + esc(j.message) + '</div><button class="btn g" id="mk">Mark Attendance</button><button class="btn l" id="hm">Home</button>';
          $('#mk').onclick = function () { go('mark'); }; $('#hm').onclick = function () { go('home'); };
        }, function (e) { cam.className = 'cam bad'; pr.textContent = 'Try again'; dots.forEach(function (d) { d.className = ''; }); $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; btn.disabled = false; });
      }
      var n = 3; pr.textContent = steps[i];
      (function tick() {
        if (n > 0) { btn.textContent = n + '...'; n--; return wait(900).then(tick); }
        frames.push(snap(v)); dots[i].className = 'on'; i++; btn.textContent = 'Please wait...'; wait(250).then(next);
      })();
    })();
  };
}

/* ---------------------------------------------------------------- events + start */
document.addEventListener('click', function (e) {
  var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.getAttribute('data-go')); return; }
  var t = e.target.closest('[data-tab]'); if (t) { S.tab = t.getAttribute('data-tab'); vProfile(S.tab); return; }
  if (e.target.id === 'logout' || e.target.closest('#logout')) {
    api('/logout', { method: 'POST', timeout: 5000 }).catch(function () {}).then(function () { store.del('token'); dropLogin(); });
  }
  if (e.target.id === 'wipe') {
    var u = store.get('user');
    qAll().then(function (w) {
      if (!confirm((w.length ? w.length + ' attendance not yet sent will be LOST. ' : '') + 'Remove all your saved data from this phone? You can log in again later with the school Wi-Fi.')) return;
      Promise.all([kvDel('cache:' + u), kvDel('auth:' + u), kvDel('tok:' + u), kvDel('notes:' + u)].concat(w.map(function (i) { return qDel(i.id); }))).then(function () {
        api('/logout', { method: 'POST', timeout: 5000 }).catch(function () {}).then(function () { S.cache = null; S.pending = 0; store.del('token'); dropLogin(); });
      });
    });
  }
});
$('#menuBtn').onclick = function () { if (S.me) openDrawer(); else toast('Please log in first.'); };
$('#scrim').onclick = closeDrawer;

(function start() {
  if (!store.get('base')) return go('setup');
  if (!store.get('token')) return go('login');
  title('RGS Staff Portal', ''); view.innerHTML = '<div class="spin"></div>';
  loadCache().then(function (c) {
    if (c && c.me) {                                   // logged in before: open at once with the saved data, then update quietly
      S.me = c.me; buildDrawer();
      return countPending().then(function () { go('home'); bgSync(true); });
    }
    return syncNow().then(function () { buildDrawer(); return countPending(); }).then(function () { go('home'); });
  }).catch(function (e) {
    if (e.status === 401) return; // dropLogin already shows the login screen
    if (e.status === 403) { stopCam(); store.del('token'); S.me = null; go('login'); setTimeout(function () { $('#res').innerHTML = '<div class="msg bad">' + esc(e.message) + '</div>'; }, 50); return; }
    view.innerHTML = '<div class="form"><div class="msg bad">' + esc(e.message) + '</div><button class="btn" id="rt">Try again</button><button class="btn l" id="chg">Change school address</button></div>';
    $('#rt').onclick = start; $('#chg').onclick = function () { go('setup'); };
  });
})();
})();
