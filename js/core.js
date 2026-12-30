/* ============================================================
 *  core.js — inti aplikasi Ujian Kampus v3.0 (gas-instant-ux-pro)
 *  Store • api() tahan jaringan • SWR/boot • router SPA • UI toolkit
 * ============================================================ */
(function () {
  'use strict';
  var UK = window.UK = { S: { token: '', me: null, ver: {} }, D: {}, Acts: {}, Ins: {}, Chs: {}, pages: {}, loaded: {}, cur: null };
  var S = UK.S, D = UK.D, GAS_URL = (window.UK_CONFIG || {}).GAS_URL;
  var LS_PREFIX = 'uk3:';           // naikkan versi bila bentuk data berubah
  var FRESH_MS = 60000;

  /* ---------- util kecil ---------- */
  UK.$ = function (s, r) { return (r || document).querySelector(s); };
  UK.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  UK.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var esc = UK.esc;
  UK.ic = function (n, c) { return window.icoSvg ? window.icoSvg(n, c) : ''; };
  var ic = UK.ic;
  UK.debounce = function (fn, ms) { var t; return function () { var a = arguments, th = this; clearTimeout(t); t = setTimeout(function () { fn.apply(th, a); }, ms || 250); }; };
  UK.hash = function (s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; };
  UK.uuid = function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2); };
  UK.fdate = function (d) { if (!d) return '—'; var x = new Date(d); if (isNaN(x)) return String(d); return x.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); };
  UK.norm = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, ''); };
  UK.isArab = function (kelas) { return /ma'?had|mahad|معهد/i.test(kelas || ''); };
  UK.PRODI = ['ES', 'HES', 'PAI', 'IAT'];
  UK.PRODI_NAMA = { ES: 'Ekonomi Syariah', HES: 'Hukum Ekonomi Syariah', PAI: 'Pendidikan Agama Islam', IAT: "Ilmu Al-Qur'an dan Tafsir" };
  UK.KELAS = ['Reguler', 'Hybrid', "Ma'had Aly Ikhwan", "Ma'had Aly Akhwat"];
  UK.prodiBadge = function (p) { return '<span class="pr pr-' + esc(p || '') + '">' + esc(p || '—') + '</span>'; };
  UK.badge = function (t, c) { return '<span class="badge b-' + (c || 'neu') + '">' + t + '</span>'; };
  UK.skel = function (n) { var h = ''; for (var i = 0; i < (n || 4); i++) h += '<div class="sk" style="height:' + (i ? 64 : 28) + 'px;margin-bottom:12px"></div>'; return h; };
  UK.empty = function (icon, title, sub, cta) { return '<div class="empty">' + ic(icon || 'inbox') + '<div class="b" style="color:var(--text)">' + esc(title) + '</div>' + (sub ? '<div class="small mt8">' + sub + '</div>' : '') + (cta ? '<div class="mt16">' + cta + '</div>' : '') + '</div>'; };
  UK.dl = function (blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
  UK.b64 = function (file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(new Error('Gagal membaca berkas')); }; r.readAsDataURL(file); }); };
  UK.fromB64 = function (b64, mime) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime || 'application/octet-stream' }); };
  UK.fsize = function (n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };
  UK.periode = function () { try { var p = JSON.parse((D.pengaturan || {}).PERIODE_AKTIF || '{}'); return { ta: p.ta || '', smt: p.smt || '' }; } catch (e) { return { ta: '', smt: '' }; } };
  UK.periodeKey = function () { var p = UK.periode(); return p.ta + ' ' + p.smt; };
  /* tanggal ujian: ISO 'yyyy-mm-dd' → 'Senin, 2 November 2026' / 'الاثنين، ٢ نوفمبر ٢٠٢٦' (hari dihitung dari tanggalnya) */
  var BLN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HRI_ID = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BLN_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], HRI_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  UK.tglParts = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); if (!m) return null; var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return isNaN(d) || d.getUTCMonth() !== +m[2] - 1 ? null : { y: +m[1], m: +m[2] - 1, d: +m[3], w: d.getUTCDay() }; };
  UK.fmtTgl = function (iso, ar) {
    var p = UK.tglParts(iso); if (!p) return '';
    if (!ar) return HRI_ID[p.w] + ', ' + p.d + ' ' + BLN_ID[p.m] + ' ' + p.y;
    var dg = function (n) { return String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }); };
    return HRI_AR[p.w] + '، ' + dg(p.d) + ' ' + BLN_AR[p.m] + ' ' + dg(p.y);
  };
  UK.setting = function (k, def) { var v = (D.pengaturan || {})[k]; return v === undefined || v === '' ? def : v; };
  UK.jsonSetting = function (k, def) { try { return JSON.parse(UK.setting(k, '')) || def; } catch (e) { return def; } };

  /* ---------- penyimpanan perangkat (ber-namespace & ber-versi) ---------- */
  var Store = UK.Store = {
    get: function (k, d) { try { var v = localStorage.getItem(LS_PREFIX + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(LS_PREFIX + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(LS_PREFIX + k); } catch (e) { } },
    clearUser: function (email) { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(LS_PREFIX + 'u:' + email) === 0) localStorage.removeItem(k); }); } catch (e) { } }
  };
  function ukey(k) { return 'u:' + ((S.me && S.me.email) || 'anon') + ':' + k; }
  UK.cacheGet = function (k) { return Store.get(ukey(k), null); };
  UK.cacheSet = function (k, v) { return Store.set(ukey(k), v); };

  /* ---------- pengukur performa ---------- */
  var Perf = UK.Perf = {
    rows: [], add: function (a, total, server) { this.rows.push({ aksi: a, total: total, server: server == null ? null : server, jaringan: server == null ? null : total - server, at: new Date().toLocaleTimeString() }); if (this.rows.length > 200) this.rows.shift(); },
    table: function () { console.table(this.rows.slice(-30)); }
  };

  /* ---------- api() tahan jaringan HP ---------- */
  var READ = /^(ping|boot|getBankFile|getKops)$/;
  var inflight = 0;
  function dot() { var d = UK.$('#syncdot'); if (d) d.className = 'syncdot' + (inflight ? ' busy' : (navigator.onLine === false ? ' off' : '')); }
  function once(action, data, timeout, reqId) {
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, timeout), t0 = performance.now();
    return fetch(GAS_URL, {
      method: 'POST', redirect: 'follow', cache: 'no-store', signal: ctrl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },                 // hindari preflight CORS
      body: JSON.stringify({ action: action, token: S.token || '', reqId: reqId, data: data || {} })
    }).then(function (res) {
      return res.text().then(function (text) {
        try { var j = JSON.parse(text); Perf.add(action, Math.round(performance.now() - t0), j.ms); return j; }
        catch (e) { return { success: false, network: true, retryable: res.status >= 500 || res.status === 429 || res.status === 200, message: 'Server membalas bukan JSON (HTTP ' + res.status + '). Periksa GAS_URL & izin deploy.' }; }
      });
    }, function (err) {
      return { success: false, network: true, retryable: true, message: err && err.name === 'AbortError' ? 'Server terlalu lama merespons.' : 'Koneksi terputus.' };
    }).then(function (r) { clearTimeout(timer); return r; });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function waitOnline(ms) { return new Promise(function (r) { if (navigator.onLine !== false) return r(); var t = setTimeout(done, ms); function done() { clearTimeout(t); removeEventListener('online', done); r(); } addEventListener('online', done); }); }
  UK.api = function (action, data, opt) {
    opt = opt || {};
    if (!GAS_URL || /ISI_DENGAN/.test(GAS_URL)) return Promise.resolve({ success: false, message: 'GAS_URL belum diisi di js/config.js.' });
    var isRead = READ.test(action), reqId = isRead ? '' : (opt.reqId || UK.uuid()), tries = isRead ? 3 : 2;
    inflight++; dot();
    var res, i = 0;
    function loop() {
      return (i ? sleep(1200 * i).then(function () { return navigator.onLine === false ? waitOnline(15000) : 0; }) : Promise.resolve())
        .then(function () { return once(action, data, opt.timeout || (isRead ? (i ? 40000 : 25000) : 90000), reqId); })
        .then(function (r) { res = r; i++; if (!r.success && r.retryable && i < tries) return loop(); });
    }
    return loop().then(function () {
      inflight--; dot();
      if (!res.success && res.code === 'AUTH' && S.token) UK.sessionExpired();
      return res;
    });
  };
  UK.warm = function () { try { fetch(GAS_URL + '?ping=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).catch(function () { }); } catch (e) { } };

  /* ---------- toast & modal ---------- */
  UK.toast = function (msg, type, ms) {
    var el = document.createElement('div'); el.className = 'toast ' + (type || 'info');
    el.innerHTML = '<div style="flex:1">' + msg + '</div>';
    UK.$('#toasts').appendChild(el); setTimeout(function () { el.style.opacity = 0; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 300); }, ms || (type === 'err' ? 6000 : 3200));
  };
  UK.err = function (r, fallback) { UK.toast(esc((r && r.message) || fallback || 'Terjadi kesalahan.'), 'err'); };
  UK.modal = function (o) {
    var root = UK.$('#modal-root'), mask = document.createElement('div'); mask.className = 'mask';
    var acts = (o.actions || []).map(function (a, i) { return '<button class="btn ' + (a.cls || '') + '" data-mi="' + i + '"' + (a.id ? ' id="' + a.id + '"' : '') + '>' + a.label + '</button>'; }).join('');
    mask.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true"><header><h3>' + o.title + '</h3><button class="btn ghost icon sm" data-mclose aria-label="Tutup">' + ic('x') + '</button></header><div class="bd">' + (o.html || '') + '</div>' + (acts ? '<footer>' + acts + '</footer>' : '') + '</div>';
    root.appendChild(mask); root.style.pointerEvents = 'auto';
    var api = { el: mask, bd: UK.$('.bd', mask), close: function () { mask.remove(); if (!root.children.length) root.style.pointerEvents = 'none'; document.removeEventListener('keydown', esck); if (o.onClose) o.onClose(); }, busy: function (btn, on) { if (btn) { btn.disabled = on; btn.classList.toggle('load', on); } } };
    function esck(e) { if (e.key === 'Escape' && !o.lock) api.close(); }
    document.addEventListener('keydown', esck);
    mask.addEventListener('mousedown', function (e) { if (e.target === mask && !o.lock) api.close(); });
    mask.addEventListener('click', function (e) {
      if (e.target.closest('[data-mclose]')) return api.close();
      var b = e.target.closest('[data-mi]'); if (!b) return;
      var a = o.actions[+b.dataset.mi]; if (!a || !a.fn) return api.close();
      var r = a.fn(api, b); if (!a.keep && r !== false && !(r && r.then)) api.close();
      else if (r && r.then) { api.busy(b, true); r.then(function (v) { api.busy(b, false); if (v !== false && !a.keep) api.close(); }, function () { api.busy(b, false); }); }
    });
    if (o.onOpen) o.onOpen(api); paintIcons(mask);
    var f = UK.$('input,select,textarea', api.bd); if (f && !o.nofocus && window.innerWidth > 700) f.focus();
    return api;
  };
  UK.confirm = function (title, msg, o) {
    o = o || {};
    return new Promise(function (res) {
      var done = false;
      UK.modal({ title: title, size: 'sm', html: '<div>' + msg + '</div>', nofocus: true, onClose: function () { if (!done) res(false); },
        actions: [{ label: o.cancel || 'Batal', cls: 'sec' }, { label: o.ok || 'Ya, lanjut', cls: o.danger ? 'dan' : '', fn: function () { done = true; res(true); } }] });
    });
  };
  function paintIcons(r) { if (window.paintIcons) window.paintIcons(r); }
  UK.paint = paintIcons;

  /* ---------- delegasi event ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var fn = UK.Acts[t.dataset.act]; if (fn) { if (t.tagName === 'A' && !t.getAttribute('href')) e.preventDefault(); fn(t, e); }
  });
  document.addEventListener('input', function (e) { var t = e.target.closest('[data-in]'); if (t && UK.Ins[t.dataset.in]) UK.Ins[t.dataset.in](t, e); });
  document.addEventListener('change', function (e) { var t = e.target.closest('[data-ch]'); if (t && UK.Chs[t.dataset.ch]) UK.Chs[t.dataset.ch](t, e); });
  UK.Acts.navOpen = function () { document.body.classList.add('nav-open'); };
  UK.Acts.navClose = function () { document.body.classList.remove('nav-open'); };
  UK.Acts.togglePin = function () { var i = UK.$('#lPin'); i.type = i.type === 'password' ? 'text' : 'password'; };
  UK.Acts.logout = function () { UK.logout(); };
  UK.Acts.copy = function (t) { var v = t.dataset.v || ''; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { UK.toast('Disalin.', 'ok', 1500); }, function () { var ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); UK.toast('Disalin.', 'ok', 1500); } catch (e) { } ta.remove(); }); };

  /* ---------- data & irisan (slice) ---------- */
  var SLICES = ['jadwal', 'mk', 'dosen', 'bank', 'label', 'pengaturan', 'sumberDosen', 'periode', 'me'];
  var hashes = {};
  UK.touch = function (slice) { S.ver[slice] = (S.ver[slice] || 0) + 1; delete hashes[slice]; };
  UK.setSlice = function (k, v, silent) {
    var h = UK.hash(JSON.stringify(v));
    if (hashes[k] === h && D[k] !== undefined) return false;
    hashes[k] = h; D[k] = v; S.ver[k] = (S.ver[k] || 0) + 1; return true;
  };
  UK.setBoot = function (b) {
    var ch = false;
    SLICES.forEach(function (k) { if (b[k] !== undefined) ch = UK.setSlice(k, b[k]) || ch; });
    if (b.me) S.me = b.me;
    S.bootAt = Date.now();
    updateChrome();
    return ch;
  };
  UK.saveBootCache = function () {
    var snap = {}; SLICES.forEach(function (k) { if (D[k] !== undefined) snap[k] = D[k]; });
    UK.cacheSet('boot', { t: Date.now(), data: snap });
  };
  var revBusy = false;
  UK.revalidate = function (force) {
    if (!S.token || revBusy) return Promise.resolve();
    if (!force && S.bootAt && Date.now() - S.bootAt < FRESH_MS) return Promise.resolve();
    revBusy = true;
    return UK.api('boot', {}).then(function (r) {
      revBusy = false;
      if (r.success) { var ch = UK.setBoot(r.data); UK.saveBootCache(); if (ch) UK.render(true); }
      return r;
    });
  };

  /* ---------- halaman & router ---------- */
  UK.page = function (def) { UK.pages[def.id] = def; };
  var NAV = [
    { id: 'beranda', t: 'Beranda', ic: 'layout-dashboard', roles: ['admin'] },
    { id: 'buat', t: 'Buat Soal', ic: 'file-pen-line', roles: ['admin'] },
    { id: 'label', t: 'Label Map', ic: 'tag', roles: ['admin'] },
    { id: 'bank', t: 'Bank Soal', ic: 'library-big', roles: ['admin', 'dosen'] },
    { id: 'jadwal', t: 'Data Jadwal', ic: 'calendar-days', roles: ['admin'] },
    { sep: 1, roles: ['admin'] },
    { id: 'pengaturan', t: 'Pengaturan', ic: 'settings', roles: ['admin'] }
  ];
  var FILES = { buat: 'js/p-buat.js', label: 'js/p-label.js', jadwal: 'js/p-jadwal.js', pengaturan: 'js/p-pengaturan.js', bank: 'js/p-bank.js', beranda: 'js/p-beranda.js' };
  UK.TITLES = { beranda: 'Beranda', buat: 'Buat Soal', label: 'Label Map', bank: 'Bank Soal', jadwal: 'Data Jadwal', pengaturan: 'Pengaturan' };
  UK.loadScript = function (src) {
    if (UK.loaded[src]) return UK.loaded[src];
    return (UK.loaded[src] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { delete UK.loaded[src]; rej(new Error('Gagal memuat ' + src + '. Periksa koneksi lalu muat ulang.')); }; document.head.appendChild(s); }));
  };
  UK.need = function (lib) { return UK.loadScript('js/' + lib + '.js'); };

  function role() { return S.me ? S.me.role : ''; }
  function route() { var h = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').map(decodeURIComponent); return { name: h[0] || '', params: h.slice(1) }; }
  UK.go = function (name, params) { var h = '#/' + name + (params && params.length ? '/' + params.map(encodeURIComponent).join('/') : ''); if (location.hash === h) UK.render(); else location.hash = h; };
  UK.defaultPage = function () { return role() === 'dosen' ? 'bank' : 'beranda'; };

  function buildNav() {
    var r = role();
    UK.$('#nav').innerHTML = NAV.filter(function (n) { return n.roles.indexOf(r) > -1; }).map(function (n) {
      return n.sep ? '<div class="sep"></div>' : '<a href="#/' + n.id + '" data-nav="' + n.id + '">' + ic(n.ic) + '<span>' + n.t + '</span></a>';
    }).join('');
  }
  function updateChrome() {
    if (!S.me) return;
    var meBox = UK.$('#meBox'); if (meBox) meBox.innerHTML = '<div class="b" style="color:#fff">' + esc(S.me.nama || S.me.email) + '</div><div>' + (S.me.role === 'admin' ? 'Admin' : 'Dosen') + ' · ' + esc(S.me.email) + '</div>';
    var p = UK.periode(), pb = UK.$('#periodeBadge'); if (pb) { pb.textContent = (p.ta ? p.ta + ' ' + p.smt : ''); pb.hidden = !p.ta; }
  }
  var rendering = 0;
  UK.render = function (soft) {
    if (!S.me) return;
    var rt = route(), name = rt.name;
    var def = UK.pages[name], nav = NAV.filter(function (n) { return n.id === name && n.roles.indexOf(role()) > -1; })[0];
    if (!nav) { if (location.hash !== '#/' + UK.defaultPage()) { location.replace('#/' + UK.defaultPage()); } return; }
    var token = ++rendering;
    var main = UK.$('#main'), el = UK.$('.page[data-page="' + name + '"]', main);
    UK.$$('.nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === name); });
    UK.$('#pageTitle').textContent = UK.TITLES[name] || '';
    document.title = (UK.TITLES[name] || 'Ujian Kampus') + ' — Ujian Kampus';
    document.body.classList.remove('nav-open');
    function show(d) {
      if (token !== rendering) return;
      if (!el) { el = document.createElement('section'); el.className = 'page'; el.dataset.page = name; main.appendChild(el); }
      UK.$$('.page', main).forEach(function (p) { p.hidden = p !== el; });
      var sig = (d.deps || []).map(function (k) { return S.ver[k] || 0; }).join('.') + '|' + rt.params.join('/') + '|' + (d.sig ? d.sig() : '') + '|' + role();
      var first = !el._ready;
      if (d.keep) { if (first) { d.render(el, rt.params, true); el._ready = true; } if (d.onShow) d.onShow(el, rt.params, first); }
      else if (el._sig !== sig) { el._sig = sig; el._ready = true; d.render(el, rt.params, first); }
      paintIcons(el);
      if (!soft && first) window.scrollTo(0, 0);
    }
    if (def) return show(def);
    if (!el) { var tmp = document.createElement('section'); tmp.className = 'page'; tmp.dataset.page = name; tmp.innerHTML = UK.skel(4); UK.$$('.page', main).forEach(function (p) { p.hidden = true; }); main.appendChild(tmp); el = tmp; }
    UK.loadScript(FILES[name]).then(function () { if (UK.pages[name]) { el._ready = false; show(UK.pages[name]); } }, function (e) { if (token === rendering) el.innerHTML = '<div class="card">' + UK.empty('wifi-off', 'Halaman gagal dimuat', esc(e.message), '<button class="btn" onclick="location.reload()">Muat ulang</button>') + '</div>'; });
  };
  window.addEventListener('hashchange', function () { UK.render(); });

  /* ---------- login / logout / sesi ---------- */
  function showApp() {
    UK.$('#login').hidden = true; UK.$('#app').hidden = false; UK.$('#splash').style.opacity = 0; setTimeout(function () { UK.$('#splash').hidden = true; }, 200);
    buildNav(); updateChrome();
    if (!location.hash || location.hash === '#') location.replace('#/' + UK.defaultPage());
    UK.render();
    // prefetch skrip halaman saat idle → pindah menu tanpa tunggu unduhan
    (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(function () { Object.keys(FILES).forEach(function (k) { if (!UK.pages[k]) UK.loadScript(FILES[k]).catch(function () { }); }); });
  }
  function showLogin(msg) {
    UK.$('#app').hidden = true; UK.$('#login').hidden = false; UK.$('#splash').hidden = true;
    UK.$$('.page', UK.$('#main')).forEach(function (p) { p.remove(); });
    var e = UK.$('#lErr'); if (msg) { e.textContent = msg; e.hidden = false; } else e.hidden = true;
    var last = Store.get('lastEmail', ''); if (last && !UK.$('#lEmail').value) UK.$('#lEmail').value = last;
    UK.warm(); setTimeout(function () { (UK.$('#lEmail').value ? UK.$('#lPin') : UK.$('#lEmail')).focus(); }, 50);
  }
  UK.logout = function (msg) {
    var em = S.me && S.me.email; if (em) Store.clearUser(em);
    Store.del('token'); Store.del('meEmail');
    S.token = ''; S.me = null; S.ver = {}; S.bootAt = 0; Object.keys(D).forEach(function (k) { delete D[k]; }); hashes = {};
    location.hash = ''; showLogin(msg);
  };
  UK.sessionExpired = function () { if (S.token) UK.logout('Sesi berakhir. Silakan masuk kembali.'); };

  document.getElementById('loginForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var btn = UK.$('#lBtn'), email = UK.$('#lEmail').value.trim().toLowerCase(), pin = UK.$('#lPin').value;
    btn.disabled = true; btn.classList.add('load'); UK.$('#lErr').hidden = true;
    UK.api('login', { email: email, pin: pin }).then(function (r) {
      btn.disabled = false; btn.classList.remove('load');
      if (!r.success) { var e = UK.$('#lErr'); e.textContent = r.message || 'Gagal masuk.'; e.hidden = false; return; }
      S.token = r.data.token; Store.set('token', S.token); Store.set('meEmail', email); Store.set('lastEmail', email);
      UK.setBoot(r.data.boot); UK.saveBootCache(); UK.$('#lPin').value = '';
      showApp();
    });
  });

  function start() {
    paintIcons(document);
    if (!GAS_URL || /ISI_DENGAN/.test(GAS_URL)) { UK.$('#splash').hidden = true; UK.$('#login').hidden = false; var e = UK.$('#lErr'); e.textContent = 'GAS_URL belum diisi. Buka js/config.js lalu tempel alamat /exec dari Apps Script.'; e.hidden = false; return; }
    var tok = Store.get('token', ''), em = Store.get('meEmail', '');
    if (!tok || !em) return showLogin();
    S.token = tok; S.me = { email: em, role: '' };
    var c = UK.cacheGet('boot');
    if (c && c.data) {                                     // tampil dari cache perangkat → server menyusul di latar
      UK.setBoot(c.data); S.bootAt = 0; showApp();
      UK.revalidate(true).then(function (r) { if (r && !r.success && !r.network && r.code !== 'AUTH') UK.toast(esc(r.message || ''), 'warn'); });
    } else {
      UK.api('boot', {}).then(function (r) { if (r.success) { UK.setBoot(r.data); UK.saveBootCache(); showApp(); } else if (r.network) { showLogin('Tidak dapat terhubung ke server. ' + (r.message || '')); } else showLogin(); });
    }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.token && S.bootAt && Date.now() - S.bootAt > 120000) UK.revalidate(true); });
  addEventListener('online', dot); addEventListener('offline', dot);
  window.Perf = Perf;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
