/* Pengaturan — Akun • Dosen & Akses • Sumber Data Dosen • Periode & MK • Kop • Format & Rapikan • Label • Migrasi Data */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D, Acts = UK.Acts;
  var TABS = [['akun', 'Akun', 'user-cog'], ['dosen', 'Dosen & Akses', 'users'], ['sumber', 'Sumber Data Dosen', 'database'], ['periode', 'Periode & MK', 'calendar-range'], ['kop', 'Kop Surat', 'image'], ['format', 'Format & Rapikan', 'wand-sparkles'], ['label', 'Label', 'tag'], ['migrasi', 'Migrasi Data', 'package-open']];
  var view = { dq: '', mkq: '' }, mkDraft = null, mkDirty = false, kopCache = null, kopLoading = false, kopSig = '';
  function val(id, root) { var n = UK.$('#' + id, root || document); return n ? n.value : ''; }
  function pageEl() { return UK.$('.page[data-page="pengaturan"]'); }
  function redo() { var el = pageEl(); if (el) { el._sig = null; UK.render(true); } }

  UK.page({
    id: 'pengaturan', deps: ['dosen', 'mk', 'pengaturan', 'sumberDosen'], sig: function () { return view.dq + '|' + view.mkq + '|' + (mkDirty ? 'd' : '') + '|' + kopSig; },
    render: function (el, params) {
      var tab = params[0] || 'akun'; if (!TABS.some(function (t) { return t[0] === tab; })) tab = 'akun';
      el.innerHTML = '<div class="mb16"><h1>Pengaturan</h1><p class="muted">Akun, data dosen, kop surat, format lembar soal, label, dan migrasi dari aplikasi lama.</p></div>' +
        '<div class="tabs mb16">' + TABS.map(function (t) { return '<a href="#/pengaturan/' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div><div id="tabBody"></div>';
      var b = UK.$('#tabBody', el); ({ akun: akun, dosen: dosen, sumber: sumber, periode: periode, kop: kop, format: format, label: label, migrasi: migrasi })[tab](b, el);
      UK.paint(el);
    }
  });

  /* ============== AKUN ============== */
  function akun(b) {
    var em = UK.setting('EMAIL_ADMIN', UK.S.me.email);
    b.innerHTML = '<div class="card" style="max-width:560px"><h3>Akun Admin</h3><p class="muted small">Ubah email dan/atau PIN untuk masuk. Setelah disimpan, semua sesi login lama otomatis dikeluarkan.</p>' +
      '<form id="fAkun" class="col mt16" autocomplete="off"><label class="f">Email saat ini<input class="in" value="' + esc(em) + '" disabled></label><label class="f">PIN saat ini <span class="hint">wajib, untuk keamanan</span><input class="in" id="aLama" type="password" autocomplete="current-password" required></label>' +
      '<label class="f">Email baru <span class="hint">kosongkan bila tidak diubah</span><input class="in" id="aEm" type="email" autocomplete="off"></label>' +
      '<div class="grid g2"><label class="f">PIN baru <span class="hint">minimal 6 karakter</span><input class="in" id="aPin" type="password" autocomplete="new-password"></label><label class="f">Ulangi PIN baru<input class="in" id="aPin2" type="password" autocomplete="new-password"></label></div>' +
      '<div class="alert err" id="aErr" hidden></div><div><button class="btn" type="submit">' + ic('save') + 'Simpan Perubahan</button></div></form></div>';
    UK.$('#fAkun', b).addEventListener('submit', function (e) {
      e.preventDefault(); var er = UK.$('#aErr', b), btn = UK.$('button[type=submit]', b); er.hidden = true;
      var pb = val('aPin', b), pb2 = val('aPin2', b), emb = val('aEm', b).trim();
      if (!pb && !emb) { er.textContent = 'Isi email baru atau PIN baru.'; er.hidden = false; return; }
      if (pb && pb.length < 6) { er.textContent = 'PIN baru minimal 6 karakter.'; er.hidden = false; return; }
      if (pb !== pb2) { er.textContent = 'Ulangi PIN baru tidak sama.'; er.hidden = false; return; }
      btn.disabled = true; btn.classList.add('load');
      UK.api('saveAkun', { pinLama: val('aLama', b), emailBaru: emb, pinBaru: pb }).then(function (r) {
        btn.disabled = false; btn.classList.remove('load');
        if (!r.success) { er.textContent = r.message || 'Gagal.'; er.hidden = false; return; }
        UK.toast('Akun diperbarui. Silakan masuk kembali.', 'ok'); setTimeout(function () { UK.logout('Akun diperbarui. Masuk dengan data baru.'); }, 1400);
      });
    });
  }

  /* ============== DOSEN & AKSES ============== */
  function dosen(b) {
    var list = D.dosen || [], q = UK.norm(view.dq), sd = D.sumberDosen || {};
    var rows = list.filter(function (d) { return !q || UK.norm((d.nama || '') + (d.email || '') + (d.namaArab || '')).indexOf(q) > -1; });
    var aktif = list.filter(function (d) { return d.terdaftar && d.aktif; }).length, tanpaPin = list.filter(function (d) { return d.terdaftar && d.aktif && !d.pinSet; }).length, belum = list.filter(function (d) { return !d.terdaftar && d.email; }).length;
    b.innerHTML = '<div class="card pad0"><div class="row wrap" style="padding:14px 16px;border-bottom:1px solid var(--border)"><input class="in" style="max-width:260px" data-in="dQ" placeholder="Cari dosen…" value="' + esc(view.dq) + '"><span class="muted small">' + aktif + ' aktif · ' + tanpaPin + ' belum punya PIN' + (belum ? ' · ' + belum + ' belum didaftarkan' : '') + '</span><span class="sp"></span>' +
      '<button class="btn sec sm" data-act="dSync">' + ic('refresh-cw', 'sm') + 'Sinkronkan</button>' + (belum ? '<button class="btn sec sm" data-act="dRegAll">' + ic('user-plus', 'sm') + 'Daftarkan semua (' + belum + ')</button>' : '') + '<button class="btn sm" data-act="dGenPin"' + (tanpaPin ? '' : ' disabled') + '>' + ic('key-round', 'sm') + 'Buat PIN otomatis (' + tanpaPin + ')</button></div>' +
      (!sd.terhubung ? '<div class="alert warn" style="margin:12px 16px">' + ic('triangle-alert') + '<div>Sumber data dosen belum ditautkan — nama Indonesia/Arab tidak tersedia. <a href="#/pengaturan/sumber" class="b">Tautkan sekarang</a></div></div>' : '') +
      (rows.length ? '<div class="tw"><table class="t"><thead><tr><th>Dosen</th><th>Aktif</th><th>Akses soal</th><th>PIN</th><th>Terakhir masuk</th></tr></thead><tbody>' + rows.map(function (d) {
        var key = esc(d.email);
        return '<tr><td><div class="b">' + esc(d.nama || '(tanpa nama)') + '</div>' + (d.namaArab ? '<div class="ar muted" dir="rtl" style="text-align:left;direction:rtl;display:inline-block">' + esc(d.namaArab) + '</div>' : '') + '<div class="xs muted">' + (key || '<span style="color:var(--danger)">tanpa email di sumber</span>') + '</div></td>' +
          '<td><label class="switch"><input type="checkbox" data-ch="dAktif" data-e="' + key + '"' + (d.aktif ? ' checked' : '') + (d.email ? '' : ' disabled') + '><i></i></label></td>' +
          '<td>' + (d.terdaftar ? '<div class="row gap8"><select class="in sm" style="width:auto" data-ch="dMode" data-e="' + key + '"><option value="SEMUA"' + (d.mode === 'SEMUA' ? ' selected' : '') + '>Semua mata kuliah</option><option value="TERBATAS"' + (d.mode === 'TERBATAS' ? ' selected' : '') + '>Terbatas</option></select>' + (d.mode === 'TERBATAS' ? '<button class="btn sm sec" data-act="dScope" data-e="' + key + '">' + ic('list-checks', 'sm') + (d.prodi.length + d.mk.length ? (d.prodi.length ? d.prodi.join(', ') : '') + (d.mk.length ? (d.prodi.length ? ' + ' : '') + d.mk.length + ' MK' : '') : 'Atur') + '</button>' : '') + '</div>' : '<span class="muted small">belum didaftarkan</span>') + '</td>' +
          '<td>' + (d.terdaftar ? (d.pinSet ? UK.badge('Sudah', 'ok') : UK.badge('Belum', 'warn')) + ' <button class="btn ghost icon sm" data-act="dPin" data-e="' + key + '" title="Atur PIN">' + ic('key-round', 'sm') + '</button>' : '') + '</td><td class="muted">' + (d.terakhir ? UK.fdate(d.terakhir) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : UK.empty('users', list.length ? 'Tidak ada yang cocok' : 'Belum ada data dosen', 'Tautkan spreadsheet dosen di tab Sumber Data Dosen.')) + '</div>';
  }
  UK.Ins.dQ = UK.debounce(function (t) { view.dq = t.value; var pos = t.selectionStart; redo(); var n = UK.$('[data-in="dQ"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 200);
  function saveAkses(items, quiet) {
    var prev = (D.dosen || []).map(function (x) { return Object.assign({}, x); });
    UK.setSlice('dosen', D.dosen.map(function (d) { var it = items.filter(function (i) { return i.email === d.email; })[0]; if (!it) return d; var n = Object.assign({}, d, { terdaftar: true }); if (it.aktif !== undefined) n.aktif = it.aktif; if (it.mode) n.mode = it.mode; if (it.prodi) n.prodi = it.prodi; if (it.mk) n.mk = it.mk; return n; })); redo();
    return UK.api('saveDosenAkses', { list: items }).then(function (r) { if (!r.success) { UK.setSlice('dosen', prev); redo(); UK.err(r); return r; } UK.setSlice('dosen', r.data.dosen); UK.saveBootCache(); redo(); if (!quiet) UK.toast('Tersimpan.', 'ok', 1500); return r; });
  }
  UK.Chs.dAktif = function (t) { saveAkses([{ email: t.dataset.e, aktif: t.checked }]); };
  UK.Chs.dMode = function (t) { saveAkses([{ email: t.dataset.e, mode: t.value }]); };
  Acts.dSync = function (t) { t.disabled = true; UK.api('syncDosen', {}).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.setSlice('dosen', r.data.dosen); UK.setSlice('sumberDosen', { terhubung: r.data.terhubung, stale: r.data.stale, error: r.data.error, jumlah: r.data.jumlah }); UK.saveBootCache(); redo(); UK.toast('Disinkronkan: ' + r.data.jumlah + ' dosen dari sumber' + (r.data.stale ? ' (salinan lama — sumber tidak terbaca)' : '') + '.', r.data.stale ? 'warn' : 'ok'); }); };
  Acts.dRegAll = function () {
    var n = (D.dosen || []).filter(function (d) { return !d.terdaftar && d.email; });
    UK.confirm('Daftarkan semua dosen?', n.length + ' dosen dari sumber akan didaftarkan dengan status <b>aktif</b> dan akses <b>semua mata kuliah</b>. PIN dibuat terpisah.', { ok: 'Daftarkan' }).then(function (y) { if (y) saveAkses(n.map(function (d) { return { email: d.email, aktif: true, mode: 'SEMUA' }; })); });
  };
  Acts.dGenPin = function (t) {
    var em = (D.dosen || []).filter(function (d) { return d.terdaftar && d.aktif && !d.pinSet; }).map(function (d) { return d.email; });
    UK.confirm('Buat PIN otomatis?', 'PIN acak 6 digit dibuat untuk <b>' + em.length + ' dosen</b> yang belum punya PIN. PIN hanya ditampilkan <b>sekali</b> — simpan/unduh daftarnya.', { ok: 'Buat PIN' }).then(function (y) {
      if (!y) return; t.disabled = true;
      UK.api('genPin', { emails: em }).then(function (r) {
        t.disabled = false; if (!r.success) return UK.err(r);
        UK.setSlice('dosen', r.data.dosen); UK.saveBootCache(); redo();
        var nm = {}; (D.dosen || []).forEach(function (d) { nm[d.email] = d.nama; });
        var csv = 'Nama,Email,PIN\n' + r.data.pins.map(function (p) { return '"' + (nm[p.email] || '').replace(/"/g, '""') + '",' + p.email + ',' + p.pin; }).join('\n');
        UK.modal({ title: 'PIN dosen (tampil sekali)', size: 'lg', lock: true, html: '<div class="alert warn mb16">' + ic('triangle-alert') + '<div>Simpan sekarang. Setelah jendela ini ditutup, PIN tidak bisa dilihat lagi (hanya bisa dibuat ulang).</div></div><div class="tw" style="max-height:50vh"><table class="t"><thead><tr><th>Dosen</th><th>Email</th><th>PIN</th></tr></thead><tbody>' + r.data.pins.map(function (p) { return '<tr><td>' + esc(nm[p.email] || '') + '</td><td>' + esc(p.email) + '</td><td><b style="font-family:monospace;font-size:15px">' + p.pin + '</b></td></tr>'; }).join('') + '</tbody></table></div>', actions: [{ label: 'Unduh CSV', cls: 'sec', keep: true, fn: function () { UK.dl(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'PIN-Dosen.csv'); return false; } }, { label: 'Sudah saya simpan' }] });
      });
    });
  };
  Acts.dPin = function (t) {
    var e = t.dataset.e, d = (D.dosen || []).filter(function (x) { return x.email === e; })[0];
    UK.modal({ title: 'Atur PIN — ' + esc(d.nama || e), size: 'sm', html: '<label class="f">PIN baru <span class="hint">minimal 4 karakter</span><input class="in" id="pnV" type="text" autocomplete="off"></label><p class="small muted mt8">Dosen yang sedang masuk akan dikeluarkan.</p>', actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Buat acak', cls: 'ghost', keep: true, fn: function (m) { UK.$('#pnV', m.el).value = String(Math.floor(100000 + Math.random() * 900000)); return false; } }, { label: 'Simpan PIN', fn: function (m) { var v = UK.$('#pnV', m.el).value.trim(); if (v.length < 4) { UK.toast('PIN minimal 4 karakter.', 'warn'); return false; } return UK.api('saveDosenAkses', { list: [{ email: e, pin: v }] }).then(function (r) { if (!r.success) { UK.err(r); return false; } UK.setSlice('dosen', r.data.dosen); redo(); UK.toast('PIN diperbarui.', 'ok'); }); } }] });
  };
  Acts.dScope = function (t) {
    var e = t.dataset.e, d = (D.dosen || []).filter(function (x) { return x.email === e; })[0], pr = d.prodi.slice(), mk = d.mk.slice();
    function mkList(f) { var q = UK.norm(f); return (D.mk || []).filter(function (m) { return !q || UK.norm(m.NAMA_MK).indexOf(q) > -1; }).sort(function (a, b) { return a.PRODI.localeCompare(b.PRODI) || a.NAMA_MK.localeCompare(b.NAMA_MK); }).map(function (m) { return '<label class="row" style="padding:6px 0;gap:10px;cursor:pointer"><input type="checkbox" class="ck" data-mk="' + esc(m.MK_ID) + '"' + (mk.indexOf(m.MK_ID) > -1 ? ' checked' : '') + '>' + UK.prodiBadge(m.PRODI) + '<span>' + esc(m.NAMA_MK) + '</span></label>'; }).join('') || '<div class="muted small">Belum ada mata kuliah.</div>'; }
    UK.modal({
      title: 'Akses soal — ' + esc(d.nama || e), size: 'lg',
      html: '<p class="muted small mb8">Dosen hanya melihat soal pada prodi atau mata kuliah yang dipilih di bawah ini.</p><div class="b mb8">Seluruh prodi</div><div class="row wrap mb16" id="sP">' + UK.PRODI.map(function (c) { return '<span class="chip' + (pr.indexOf(c) > -1 ? ' on' : '') + '" data-p="' + c + '">' + c + '</span>'; }).join('') + '</div><div class="b mb8">Mata kuliah tertentu</div><input class="in mb8" id="sQ" placeholder="Cari mata kuliah…"><div id="sL" style="max-height:40vh;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 12px">' + mkList('') + '</div>',
      onOpen: function (m) {
        UK.$('#sP', m.el).addEventListener('click', function (ev) { var c = ev.target.closest('[data-p]'); if (!c) return; var p = c.dataset.p, i = pr.indexOf(p); if (i > -1) pr.splice(i, 1); else pr.push(p); c.classList.toggle('on'); });
        UK.$('#sL', m.el).addEventListener('change', function (ev) { var id = ev.target.dataset.mk; if (!id) return; var i = mk.indexOf(id); if (ev.target.checked && i === -1) mk.push(id); else if (!ev.target.checked && i > -1) mk.splice(i, 1); });
        UK.$('#sQ', m.el).addEventListener('input', function (ev) { UK.$('#sL', m.el).innerHTML = mkList(ev.target.value); UK.paint(m.el); });
      },
      actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Simpan', fn: function () { saveAkses([{ email: e, mode: 'TERBATAS', prodi: pr, mk: mk }]); } }]
    });
  };

  /* ============== SUMBER DATA DOSEN ============== */
  function sumber(b) {
    var sd = D.sumberDosen || {};
    b.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card"><h3>Spreadsheet data dosen</h3><p class="muted small">Tempel tautan spreadsheet dari aplikasi Anda yang lain. Aplikasi membaca sheet bernama <b>dosen</b> (hanya dibaca, tidak pernah diubah).</p>' +
      '<div class="status mt16">' + (sd.terhubung ? '<div class="alert ' + (sd.stale ? 'warn' : 'ok') + '">' + ic(sd.stale ? 'triangle-alert' : 'circle-check') + '<div><b>' + (sd.stale ? 'Memakai salinan lama' : 'Terhubung') + '</b> — ' + (sd.jumlah || 0) + ' dosen' + (sd.error ? '<br><span class="small">' + esc(sd.error) + '</span>' : '') + '</div></div>' : '<div class="alert info">' + ic('info') + '<div>Belum terhubung.</div></div>') + '</div>' +
      '<label class="f mt16">Tautan / ID spreadsheet dosen<input class="in" id="sdUrl" placeholder="https://docs.google.com/spreadsheets/d/…"></label><div class="row mt16"><button class="btn sec" data-act="sdCek">' + ic('search') + 'Periksa</button><button class="btn" data-act="sdSimpan">' + ic('link') + 'Simpan &amp; Tautkan</button></div><div id="sdOut" class="mt16"></div></div>' +
      '<div class="card"><h3>Format yang dikenali</h3><p class="muted small">Judul kolom boleh berbeda ejaan; urutan bebas.</p><div class="tw mt8"><table class="t"><thead><tr><th>Data</th><th>Judul kolom yang dikenali</th></tr></thead><tbody><tr><td><b>Nama Indonesia</b></td><td>Nama, Nama Indonesia, Nama Dosen, Nama Lengkap</td></tr><tr><td><b>Nama Arab</b></td><td>Nama Arab, Arab, Nama Arabic</td></tr><tr><td><b>Email</b></td><td>Email, Surel, Email Dosen</td></tr></tbody></table></div><div class="alert info mt16">' + ic('info') + '<div>Email dipakai sebagai kunci login dosen. Dosen tanpa email di sumber tidak bisa didaftarkan. Nama untuk kelas <b>Ma\'had Aly</b> otomatis memakai versi Arab.</div></div><div class="alert warn mt8">' + ic('shield') + '<div>Spreadsheet dosen harus dapat dibuka oleh akun Google pemilik Apps Script ini.</div></div></div></div>';
  }
  function sdCall(save, btn) {
    var url = val('sdUrl').trim(); if (!url) return UK.toast('Tempel tautan spreadsheet dosen.', 'warn');
    btn.disabled = true; btn.classList.add('load');
    UK.api('sumberDosen', { url: url, simpan: save }).then(function (r) {
      btn.disabled = false; btn.classList.remove('load'); var o = UK.$('#sdOut');
      if (!r.success) { o.innerHTML = '<div class="alert err">' + ic('circle-x') + '<div>' + esc(r.message) + '</div></div>'; UK.paint(o); return; }
      var d = r.data;
      o.innerHTML = '<div class="alert ' + (d.kurang.length ? 'warn' : 'ok') + '">' + ic('circle-check') + '<div><b>' + d.jumlah + ' dosen</b> terbaca dari sheet “' + esc(d.sheet) + '”.' + (d.tanpaArab ? '<br>' + d.tanpaArab + ' tanpa nama Arab.' : '') + (d.tanpaEmail ? '<br>' + d.tanpaEmail + ' tanpa email.' : '') + (d.kurang.length ? '<br>Kolom tidak ditemukan: ' + d.kurang.join(', ') : '') + '</div></div><div class="tw mt8"><table class="t"><tbody>' + d.preview.map(function (p) { return '<tr><td>' + esc(p.nama) + '</td><td class="ar" dir="rtl">' + esc(p.namaArab) + '</td><td class="muted">' + esc(p.email) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (d.tersimpan ? '<div class="alert ok mt8">' + ic('check') + '<div>Tersimpan &amp; ditautkan.</div></div>' : '');
      UK.paint(o);
      if (d.tersimpan) UK.api('syncDosen', {}).then(function (s) { if (s.success) { UK.setSlice('dosen', s.data.dosen); UK.setSlice('sumberDosen', { terhubung: true, stale: s.data.stale, error: s.data.error, jumlah: s.data.jumlah }); UK.saveBootCache(); } });
    });
  }
  Acts.sdCek = function (t) { sdCall(false, t); };
  Acts.sdSimpan = function (t) { sdCall(true, t); };

  /* ============== PERIODE & MATA KULIAH ============== */
  function periode(b) {
    var per = UK.periode();
    if (!mkDraft || !mkDirty) mkDraft = (D.mk || []).map(function (m) { return Object.assign({}, m); });
    var q = UK.norm(view.mkq), rows = mkDraft.filter(function (m) { return !q || UK.norm(m.NAMA_MK + m.NAMA_MK_ARAB + m.KODE).indexOf(q) > -1; });
    b.innerHTML = '<div class="card mb16" style="max-width:640px"><h3>Periode aktif</h3><p class="muted small">Dipakai untuk judul lembar soal, label, dan default Bank Soal. <b>Tanda “sudah dicetak” dihitung per periode</b> — mengganti periode memulai tanda dari nol (tanda periode lama tetap tersimpan).</p><div class="grid g3 mt16" style="align-items:end"><label class="f">Tahun ajaran<input class="in" id="pTa" value="' + esc(per.ta) + '" placeholder="2026/2027"></label><label class="f">Semester<select class="in" id="pSm"><option' + (per.smt === 'Ganjil' ? ' selected' : '') + '>Ganjil</option><option' + (per.smt === 'Genap' ? ' selected' : '') + '>Genap</option></select></label><button class="btn" data-act="pSave">' + ic('save') + 'Simpan</button></div></div>' +
      '<div class="card pad0"><div class="row wrap" style="padding:14px 16px;border-bottom:1px solid var(--border)"><div><h3>Mata kuliah</h3><span class="muted small">Dipakai pengelompokan Bank Soal &amp; hak akses dosen</span></div><span class="sp"></span><input class="in" style="max-width:220px" data-in="mkQ" placeholder="Cari…" value="' + esc(view.mkq) + '"><button class="btn sec sm" data-act="mkBangun">' + ic('wand-sparkles', 'sm') + 'Bangun dari Jadwal</button><button class="btn sec sm" data-act="mkAdd">' + ic('plus', 'sm') + 'Tambah</button><button class="btn sm" data-act="mkSave"' + (mkDirty ? '' : ' disabled') + '>' + ic('save', 'sm') + 'Simpan</button></div>' +
      (rows.length ? '<div class="tw" style="max-height:60vh;overflow:auto"><table class="t"><thead><tr><th>Prodi</th><th>Nama mata kuliah</th><th>Nama Arab</th><th>Kode</th><th>Smt</th><th>Aktif</th><th></th></tr></thead><tbody>' + rows.map(function (m) {
        var k = esc(m.MK_ID || m._k || (m._k = UK.uuid()));
        return '<tr><td><select class="in sm" style="width:auto" data-ch="mkE" data-k="' + k + '" data-f="PRODI">' + UK.PRODI.map(function (c) { return '<option' + (m.PRODI === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></td><td><input class="in sm" style="min-width:230px" data-in="mkE" data-k="' + k + '" data-f="NAMA_MK" value="' + esc(m.NAMA_MK) + '"></td><td><input class="in sm ar" dir="rtl" style="min-width:180px" data-in="mkE" data-k="' + k + '" data-f="NAMA_MK_ARAB" value="' + esc(m.NAMA_MK_ARAB) + '"></td><td><input class="in sm" style="width:90px" data-in="mkE" data-k="' + k + '" data-f="KODE" value="' + esc(m.KODE) + '"></td><td><input class="in sm" style="width:60px" data-in="mkE" data-k="' + k + '" data-f="SMT" value="' + esc(m.SMT) + '"></td><td><label class="switch"><input type="checkbox" data-ch="mkE" data-k="' + k + '" data-f="AKTIF"' + (m.AKTIF !== 'FALSE' ? ' checked' : '') + '><i></i></label></td><td class="acts"><button class="btn ghost icon sm" data-act="mkDel" data-k="' + k + '">' + ic('trash-2', 'sm') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : UK.empty('book-open', 'Belum ada mata kuliah', 'Klik <b>Bangun dari Jadwal</b> atau <b>Tambah</b>.')) + '</div>';
  }
  Acts.pSave = function (t) {
    var ta = val('pTa').trim(), sm = val('pSm'); if (!/^\d{4}\/\d{4}$/.test(ta)) return UK.toast('Format tahun ajaran: 2026/2027.', 'warn');
    var v = JSON.stringify({ ta: ta, smt: sm }); t.disabled = true;
    UK.api('saveSet', { pairs: { PERIODE_AKTIF: v } }).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.setSlice('pengaturan', r.data); UK.saveBootCache(); UK.revalidate(true); redo(); UK.toast('Periode aktif: ' + esc(ta) + ' ' + esc(sm), 'ok'); });
  };
  function mkRow(k) { return mkDraft.filter(function (m) { return (m.MK_ID || m._k) === k; })[0]; }
  function mkEdit(t) { var m = mkRow(t.dataset.k); if (!m) return; var f = t.dataset.f; m[f] = f === 'AKTIF' ? (t.checked ? 'TRUE' : 'FALSE') : t.value; if (!mkDirty) { mkDirty = true; var s = UK.$('[data-act="mkSave"]'); if (s) s.disabled = false; } }
  UK.Ins.mkE = mkEdit; UK.Chs.mkE = mkEdit;
  UK.Ins.mkQ = UK.debounce(function (t) { view.mkq = t.value; var p = t.selectionStart; redo(); var n = UK.$('[data-in="mkQ"]'); if (n) { n.focus(); n.setSelectionRange(p, p); } }, 200);
  Acts.mkAdd = function () { mkDraft.unshift({ MK_ID: '', _k: UK.uuid(), PRODI: 'ES', KODE: '', NAMA_MK: '', NAMA_MK_ARAB: '', SMT: '', AKTIF: 'TRUE' }); mkDirty = true; view.mkq = ''; redo(); };
  Acts.mkDel = function (t) { UK.confirm('Hapus mata kuliah?', 'Berkas Bank Soal yang terkait tetap ada, tetapi masuk ke kelompok “tanpa mata kuliah”.', { danger: true, ok: 'Hapus' }).then(function (y) { if (!y) return; mkDraft = mkDraft.filter(function (m) { return (m.MK_ID || m._k) !== t.dataset.k; }); mkDirty = true; redo(); }); };
  Acts.mkSave = function (t) {
    var rows = mkDraft.filter(function (m) { return String(m.NAMA_MK).trim(); }).map(function (m) { var o = Object.assign({}, m); delete o._k; return o; });
    t.disabled = true; t.classList.add('load');
    UK.api('saveMK', { rows: rows }).then(function (r) { t.classList.remove('load'); if (!r.success) { t.disabled = false; return UK.err(r); } mkDirty = false; UK.setSlice('mk', r.data.mk); UK.saveBootCache(); mkDraft = null; redo(); UK.toast('Mata kuliah tersimpan (' + rows.length + ').', 'ok'); });
  };
  Acts.mkBangun = function (t) { t.disabled = true; UK.api('bangunMK', {}).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); mkDirty = false; mkDraft = null; UK.setSlice('mk', r.data.mk); UK.setSlice('jadwal', r.data.jadwal); UK.saveBootCache(); redo(); UK.toast(r.data.baru ? r.data.baru + ' mata kuliah baru dibuat dari jadwal.' : 'Semua mata kuliah di jadwal sudah terdaftar.', 'ok'); }); };

  /* ============== KOP SURAT ============== */
  var SLOTS = [['UTS', 'Kop UTS (Indonesia)', 'KOP_ID_UTS'], ['UAS', 'Kop UAS (Indonesia)', 'KOP_ID_UAS'], ['UTS_AR', 'Kop UTS (Arab)', 'KOP_AR_UTS'], ['UAS_AR', 'Kop UAS (Arab)', 'KOP_AR_UAS'], ['LOGO', 'Logo', 'KOP_LOGO']];
  UK.kopData = function () { return kopCache ? Promise.resolve(kopCache) : (UK.cacheGet('kops') && UK.cacheGet('kops').sig === kopSigOf() ? Promise.resolve((kopCache = UK.cacheGet('kops').data)) : UK.api('getKops', {}).then(function (r) { if (r.success) { kopCache = r.data; UK.cacheSet('kops', { sig: kopSigOf(), data: r.data }); } return kopCache || {}; })); };
  function kopSigOf() { return SLOTS.map(function (s) { return UK.setting(s[2], ''); }).join('|'); }
  function kop(b) {
    var cfg = UK.jsonSetting('KOPCFG', {});
    b.innerHTML = '<div class="alert info mb16">' + ic('info') + '<div>Kop ditempatkan di bagian atas halaman 1 lembar soal. Gunakan gambar lebar (rasio ±6:1, mis. 1700×280 px). Tidak punya kop siap pakai? Buat dengan <b>Pembuat Kop</b> di bawah.</div></div><div class="grid g3 mb16" id="kopGrid">' + SLOTS.map(function (s) {
      return '<div class="card"><div class="row"><h3 style="font-size:14px">' + s[1] + '</h3><span class="sp"></span>' + (UK.setting(s[2], '') ? UK.badge('Terpasang', 'ok') : UK.badge('Kosong', 'neu')) + '</div><div class="mt8" id="kp-' + s[0] + '" style="background:#F8FAFC;border:1px dashed var(--input);border-radius:8px;min-height:84px;display:grid;place-items:center;padding:6px;overflow:hidden"><div class="sk" style="width:100%;height:70px"></div></div><div class="row mt8"><label class="btn sec sm" style="cursor:pointer">' + ic('upload', 'sm') + 'Unggah<input type="file" accept="image/png,image/jpeg" hidden data-ch="kopUp" data-s="' + s[0] + '"></label>' + (UK.setting(s[2], '') ? '<button class="btn ghost sm" data-act="kopDel" data-s="' + s[0] + '">' + ic('trash-2', 'sm') + 'Hapus</button>' : '') + '</div></div>';
    }).join('') + '</div>' +
      '<div class="card mb16"><div class="row wrap"><h3>Kop Digital</h3>' + UK.badge('Disarankan', 'ok') + '<span class="sp"></span><label class="row" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" id="kdOn"><i></i></span><span class="small">Pakai kop digital di Buat Soal</span></label></div><p class="muted small mt8">Logo + judul + identitas dua kolom + garis tebal, tersusun otomatis seperti contoh lembar ujian (Indonesia &amp; Arab). Judul ikut jenis ujian (UTS/UAS) dan tahun akademik. Logo otomatis di <b>kiri</b> untuk kop Indonesia dan di <b>kanan</b> untuk kop Arab.</p><div class="row mt8" style="gap:12px;align-items:center;background:var(--surface-2,#F8FAFC);border:1px dashed var(--input);border-radius:10px;padding:10px"><div id="kdLogoBox" style="width:72px;height:72px;display:grid;place-items:center;background:#fff;border-radius:8px;border:1px solid var(--border);overflow:hidden"><span class="small muted">Belum ada</span></div><div class="grow"><div class="b small">Logo kop</div><div class="small muted">PNG/JPG, sebaiknya latar transparan dan berbentuk kotak.</div></div><label class="btn sm" style="cursor:pointer">' + ic('upload', 'sm') + 'Unggah logo<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-ch="kopUp" data-s="LOGO"></label><button class="btn ghost sm" data-act="kopDel" data-s="LOGO">Hapus</button></div><div class="grid g2 mt16"><div class="col"><div class="b small">Judul kop Indonesia <span class="muted">(3 baris)</span></div><input class="in" id="kdT1"><input class="in" id="kdT2"><input class="in" id="kdT3"><div class="b small mt8">Judul kop Arab <span class="muted">(3 baris)</span></div><input class="in ar" dir="rtl" id="kdA1"><input class="in ar" dir="rtl" id="kdA2"><input class="in ar" dir="rtl" id="kdA3"><div class="small muted">Kata ganti: <code>{JENIS}</code> <code>{JENIS_AR}</code> <code>{TA}</code> <code>{SMT_AR}</code></div></div><div class="col"><div class="grid g2"><label class="f">Ukuran judul (pt)<input class="in" type="number" step="0.5" id="kdSize"></label><label class="f">Ukuran identitas (pt)<input class="in" type="number" step="0.5" id="kdIdSize"></label><label class="f">Tebal garis (px)<input class="in" type="number" step="0.5" id="kdRule"></label><label class="f">Tinggi logo (px)<input class="in" type="number" id="kdLogoH"></label><label class="f">Jenis huruf<select class="in" id="kdFont"><option value="sans">Sans — Plus Jakarta Sans</option><option value="serif">Serif — Caladea</option></select></label><label class="f">Sifat ujian (awal)<input class="in" id="kdSifat" placeholder="Tutup Buku"></label></div><div class="row wrap mt16"><button class="btn" data-act="kdSave">' + ic('save') + 'Simpan Kop Digital</button><button class="btn ghost" data-act="kdReset">Kembalikan standar</button></div></div></div><div class="grid g2 mt16"><div style="min-width:0"><div class="small b mb8">Pratinjau Indonesia</div><div id="kdPvI" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px;overflow:hidden"></div></div><div style="min-width:0"><div class="small b mb8">Pratinjau Arab</div><div id="kdPvA" style="max-width:100%;background:#fff;border:1px solid var(--border);border-radius:8px;overflow:hidden"></div></div></div></div>' +
      '<div class="card"><h3>Pembuat Kop</h3><p class="muted small">Isi teks, pakai logo yang sudah diunggah, lalu simpan sebagai gambar kop.</p><div class="grid g2 mt16"><div class="col"><label class="f">Nama institusi<input class="in" id="kcN" value="' + esc(cfg.nama || 'SEKOLAH TINGGI ILMU SYARIAH AL WAFA') + '"></label><label class="f">Baris 2 <span class="hint">mis. izin / akreditasi</span><input class="in" id="kcB2" value="' + esc(cfg.b2 || '') + '"></label><label class="f">Alamat<input class="in" id="kcA" value="' + esc(cfg.alamat || '') + '"></label><label class="f">Kontak<input class="in" id="kcK" value="' + esc(cfg.kontak || '') + '" placeholder="Telp • Email • Website"></label><label class="f">Nama institusi (Arab) <span class="hint">untuk kop Arab</span><input class="in ar" dir="rtl" id="kcAr" value="' + esc(cfg.arab || '') + '"></label><label class="f">Alamat (Arab)<input class="in ar" dir="rtl" id="kcAA" value="' + esc(cfg.alamatArab || '') + '"></label></div><div><div style="background:#fff;border:1px solid var(--border);border-radius:8px;padding:8px"><canvas id="kcC" style="width:100%;display:block"></canvas></div><div class="row wrap mt8"><select class="in" id="kcS" style="width:auto"><option value="ID">Simpan ke UTS &amp; UAS (Indonesia)</option><option value="AR">Simpan ke UTS &amp; UAS (Arab)</option><option value="UTS">Hanya UTS Indonesia</option><option value="UAS">Hanya UAS Indonesia</option><option value="UTS_AR">Hanya UTS Arab</option><option value="UAS_AR">Hanya UAS Arab</option></select><button class="btn" data-act="kcSave">' + ic('save') + 'Buat &amp; Simpan</button></div></div></div></div>';
    kdInit(b);
    UK.kopData().then(function (k) {
      SLOTS.forEach(function (s) { var box = UK.$('#kp-' + s[0], b); if (box) box.innerHTML = k[s[0]] ? '<img src="' + k[s[0]] + '" style="max-width:100%;max-height:120px" alt="">' : '<span class="muted small">belum ada</span>'; });
      kcDraw();
    });
    ['kcN', 'kcB2', 'kcA', 'kcK', 'kcAr', 'kcAA'].forEach(function (id) { UK.$('#' + id, b).addEventListener('input', UK.debounce(kcDraw, 150)); });
  }

  /* ---- Kop Digital ---- */
  var KD_IDS = { kdT1: 't1', kdT2: 't2', kdT3: 't3', kdA1: 'a1', kdA2: 'a2', kdA3: 'a3', kdSize: 'size', kdIdSize: 'idSize', kdRule: 'ruleW', kdLogoH: 'logoH', kdFont: 'font', kdSifat: 'sifat' };
  function kdRead() {
    var d = {}; Object.keys(KD_IDS).forEach(function (id) { var v = val(id); d[KD_IDS[id]] = /size|idSize|ruleW|logoH/i.test(KD_IDS[id]) ? (+v || undefined) : v; });
    d.on = UK.$('#kdOn').checked; return d;
  }
  function kdFill(d) { Object.keys(KD_IDS).forEach(function (id) { var n = UK.$('#' + id); if (n) n.value = d[KD_IDS[id]] == null ? '' : d[KD_IDS[id]]; }); var on = UK.$('#kdOn'); if (on) on.checked = d.on !== false; }
  function kdPv() {
    if (!window.Rapi || !UK.$('#kdPvI')) return; var d = kdRead(), R = window.Rapi;
    var lb = UK.$('#kdLogoBox'); if (lb) lb.innerHTML = kopCache && kopCache.LOGO ? '<img src="' + kopCache.LOGO + '" style="max-width:100%;max-height:100%">' : '<span class="small muted">Belum ada</span>';
    var base = { jenis: 'UTS', per: UK.periode().ta ? UK.periode() : { ta: '2026/2027', smt: 'Ganjil' }, dig: d, logo: kopCache && kopCache.LOGO || '', prodi: 'HES', smtNo: '3', sifat: d.sifat || 'Tutup Buku' };
    var mi = Object.assign({}, base, { mk: 'Ushul Fikih I', dosen: 'Refki Saputra, M.P.I, M.Hum', hari: 'Senin', tanggal: '2 November 2026', waktu: '08.00 - 09.40' });
    var ma = Object.assign({}, base, { smtNo: '1', mk: 'اللغة الإنجليزية ١', dosen: 'أ. رجال الدين', hari: 'السبت', tanggal: '٧ نوفمبر ٢٠٢٦', waktu: '١٠:٠٠ - ١١:٤٠' });
    [['kdPvI', mi, false], ['kdPvA', ma, true]].forEach(function (x) {
      R.headerBlock(x[1], { arab: x[2], mt: 6, ml: 15, mr: 15, margin: 15 }).then(function (blk) {
        var box = UK.$('#' + x[0]); if (!box) return; var sc = Math.min(1, (box.clientWidth || 400) / 794); blk.el.style.transform = 'scale(' + sc + ')'; blk.el.style.transformOrigin = 'top left';
        box.style.height = Math.ceil(blk.h * sc) + 'px'; box.innerHTML = ''; box.appendChild(blk.el);
      });
    });
  }
  function kdInit(b) {
    UK.need('rapikan').then(function () {
      var d = Object.assign({}, window.Rapi.DEFAULT_DIG, UK.jsonSetting('KOPCFG', {}).dig || {}); kdFill(d); kdPv();
      var go = UK.debounce(kdPv, 200); Object.keys(KD_IDS).concat(['kdOn']).forEach(function (id) { var n = UK.$('#' + id, b); if (n) { n.addEventListener('input', go); n.addEventListener('change', go); } });
      UK.kopData().then(function () { kdPv(); });
    });
  }
  Acts.kdReset = function () { kdFill(window.Rapi.DEFAULT_DIG); kdPv(); };
  Acts.kdSave = function (t) {
    var cfg = UK.jsonSetting('KOPCFG', {}); cfg.dig = kdRead(); t.disabled = true;
    UK.api('saveSet', { pairs: { KOPCFG: JSON.stringify(cfg) } }).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.setSlice('pengaturan', r.data); UK.saveBootCache(); UK.toast('Kop digital disimpan.', 'ok'); });
  };
  function resizeImg(file, maxW) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { var sc = Math.min(1, maxW / img.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc); var x = c.getContext('2d'); x.fillStyle = '#fff'; if (!/png/.test(file.type)) x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); var type = /png/.test(file.type) ? 'image/png' : 'image/jpeg'; c.toBlob(function (bl) { if (type === 'image/png' && bl.size > 1.6 * 1048576) c.toBlob(function (b2) { res({ blob: b2, mime: 'image/jpeg' }); }, 'image/jpeg', .9); else res({ blob: bl, mime: type }); }, type, .92); };
      img.onerror = function () { rej(new Error('Gambar tidak dapat dibaca.')); }; img.src = url;
    });
  }
  function uploadKop(slot, blob, mime) {
    return UK.b64(blob).then(function (b64) { return UK.api('saveKop', { slot: slot, mime: mime, b64: b64 }); }).then(function (r) {
      if (!r.success) throw new Error(r.message || 'Gagal menyimpan kop.');
      var key = SLOTS.filter(function (s) { return s[0] === slot; })[0][2], pg = Object.assign({}, D.pengaturan); pg[key] = r.data.id; UK.setSlice('pengaturan', pg); UK.saveBootCache(); kopCache = null; kopSig = String(Date.now());
    });
  }
  UK.Chs.kopUp = function (t) {
    var f = t.files[0]; if (!f) return; var slot = t.dataset.s; t.value = '';
    UK.toast('Mengunggah…', 'info', 1500);
    resizeImg(f, slot === 'LOGO' ? 500 : 1800).then(function (o) { return uploadKop(slot, o.blob, o.mime); }).then(function () { redo(); UK.toast('Kop tersimpan.', 'ok'); }, function (e) { UK.toast(esc(e.message), 'err'); });
  };
  Acts.kopDel = function (t) { UK.confirm('Hapus gambar ini?', 'Gambar kop dipindah ke sampah Drive.', { danger: true, ok: 'Hapus' }).then(function (y) { if (!y) return; UK.api('saveKop', { slot: t.dataset.s, hapus: true }).then(function (r) { if (!r.success) return UK.err(r); var key = SLOTS.filter(function (s) { return s[0] === t.dataset.s; })[0][2], pg = Object.assign({}, D.pengaturan); pg[key] = ''; UK.setSlice('pengaturan', pg); UK.saveBootCache(); kopCache = null; kopSig = String(Date.now()); redo(); }); }); };
  function kcDraw() {
    var c = UK.$('#kcC'); if (!c) return; var W = 1700, H = 290; c.width = W; c.height = H; var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    var arabic = /AR/.test(val('kcS') || ''), cx = W / 2 + 110, logo = kopCache && kopCache.LOGO;
    function lines() {
      var t = []; var ar = val('kcAr'), id = val('kcN');
      if (arabic && ar) { t.push([ar, '700 54px "Noto Naskh Arabic"', 1]); } else t.push([id, '700 46px Caladea', 0]);
      if (val('kcB2')) t.push([val('kcB2'), '400 28px Caladea', 0]);
      var al = arabic && val('kcAA') ? val('kcAA') : val('kcA'); if (al) t.push([al, arabic && val('kcAA') ? '400 28px "Noto Naskh Arabic"' : '400 26px Caladea', arabic && val('kcAA') ? 1 : 0]);
      if (val('kcK')) t.push([val('kcK'), '400 24px Caladea', 0]); return t;
    }
    function paint(img) {
      if (img) x.drawImage(img, 40, 30, 200, 200 * img.naturalHeight / img.naturalWidth);
      var t = lines(), y = 60 + (4 - t.length) * 14; x.textAlign = 'center';
      t.forEach(function (l, i) { x.font = l[1]; x.direction = l[2] ? 'rtl' : 'ltr'; x.fillText(l[0], img ? cx : W / 2, y); y += i === 0 ? 62 : 38; });
      x.fillRect(30, H - 36, W - 60, 5); x.fillRect(30, H - 26, W - 60, 2);
    }
    (document.fonts ? Promise.all([document.fonts.load('700 46px Caladea'), document.fonts.load('400 26px Caladea'), document.fonts.load('700 54px "Noto Naskh Arabic"')]) : Promise.resolve()).then(function () {
      if (logo) { var im = new Image(); im.onload = function () { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000'; paint(im); }; im.onerror = function () { paint(null); }; im.src = logo; } else { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000'; paint(null); }
    });
  }
  Acts.kcSave = function (t) {
    var tgt = val('kcS'), slots = { ID: ['UTS', 'UAS'], AR: ['UTS_AR', 'UAS_AR'] }[tgt] || [tgt];
    var cfg = { nama: val('kcN'), b2: val('kcB2'), alamat: val('kcA'), kontak: val('kcK'), arab: val('kcAr'), alamatArab: val('kcAA') };
    t.disabled = true; t.classList.add('load');
    kcDraw();
    setTimeout(function () {
      UK.$('#kcC').toBlob(function (bl) {
        UK.api('saveSet', { pairs: { KOPCFG: JSON.stringify(Object.assign({}, UK.jsonSetting('KOPCFG', {}), cfg)) } });
        slots.reduce(function (p, s) { return p.then(function () { return uploadKop(s, bl, 'image/png'); }); }, Promise.resolve()).then(function () { t.disabled = false; t.classList.remove('load'); redo(); UK.toast('Kop dibuat &amp; disimpan ke ' + slots.join(', ') + '.', 'ok'); }, function (e) { t.disabled = false; t.classList.remove('load'); UK.toast(esc(e.message), 'err'); });
      }, 'image/png');
    }, 350);
  };
  UK.Chs.kcS = kcDraw;

  /* ============== FORMAT & RAPIKAN ============== */
  function format(b) {
    var r = Object.assign({ kolom: 2, font: 11, spasi: 1.15, margin: 15, gaya: 'a.', target: 4, renumber: true }, UK.jsonSetting('PRESET_RAPI', {}));
    function sel(id, opts, v) { return '<select class="in" id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
    b.innerHTML = '<div class="card" style="max-width:720px"><h3>Preset “Rapikan Soal”</h3><p class="muted small">Nilai awal saat membuat soal. Di halaman Buat Soal tetap bisa diubah per ujian. Mesin otomatis memperkecil font/spasi/margin secukupnya (font tidak di bawah 10 pt) sampai muat dalam target halaman.</p>' +
      '<div class="grid g2 mt16"><label class="f">Jumlah kolom' + sel('fK', [[1, '1 kolom'], [2, '2 kolom (hemat halaman)']], r.kolom) + '</label><label class="f">Target halaman maksimal<input class="in" id="fT" type="number" min="1" max="12" value="' + r.target + '"></label>' +
      '<label class="f">Ukuran font (pt)' + sel('fF', [[10, '10'], [10.5, '10,5'], [11, '11'], [11.5, '11,5'], [12, '12']], r.font) + '</label><label class="f">Spasi baris' + sel('fS', [[1, '1,0 (rapat)'], [1.05, '1,05'], [1.1, '1,1'], [1.15, '1,15'], [1.25, '1,25'], [1.4, '1,4 (longgar)']], r.spasi) + '</label>' +
      '<label class="f">Margin (mm)<input class="in" id="fM" type="number" min="8" max="30" value="' + r.margin + '"></label><label class="f">Gaya label pilihan' + sel('fG', [['a.', 'a. b. c. d.'], ['a)', 'a) b) c) d)'], ['A.', 'A. B. C. D.'], ['A)', 'A) B) C) D)']], r.gaya) + '</label></div>' +
      '<label class="row mt16" style="gap:10px;cursor:pointer"><span class="switch"><input type="checkbox" id="fR"' + (r.renumber ? ' checked' : '') + '><i></i></span><span>Nomori ulang soal berurutan</span></label><div class="mt24"><button class="btn" data-act="fSave">' + ic('save') + 'Simpan Preset</button></div></div>';
  }
  Acts.fSave = function (t) {
    var v = { kolom: +val('fK'), font: +val('fF'), spasi: +val('fS'), margin: Math.max(8, Math.min(30, +val('fM') || 15)), gaya: val('fG'), target: Math.max(1, Math.min(12, +val('fT') || 4)), renumber: UK.$('#fR').checked };
    t.disabled = true; UK.api('saveSet', { pairs: { PRESET_RAPI: JSON.stringify(Object.assign({}, UK.jsonSetting('PRESET_RAPI', {}), v)) } }).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.setSlice('pengaturan', r.data); UK.saveBootCache(); UK.toast('Preset disimpan.', 'ok'); });
  };

  /* ============== LABEL ============== */
  var lbDraft = null, lbSel = '';
  function label(b) {
    if (!lbDraft) { lbDraft = JSON.parse(JSON.stringify(UK.jsonSetting('PRESET_LABEL_DATA', {}))); lbSel = UK.setting('PRESET_LABEL_AKTIF', 'tj101'); }
    var p = lbDraft[lbSel] || lbDraft[Object.keys(lbDraft)[0]]; if (!lbDraft[lbSel]) lbSel = Object.keys(lbDraft)[0];
    function num(f, lab, step) { return '<label class="f">' + lab + '<input class="in" type="number" step="' + (step || 0.5) + '" data-in="lbE" data-f="' + f + '" value="' + p[f] + '"></label>'; }
    b.innerHTML = '<div class="grid g2" style="align-items:start"><div class="card"><div class="row"><h3>Preset kertas stiker</h3><span class="sp"></span><button class="btn ghost sm" data-act="lbNew">' + ic('copy', 'sm') + 'Duplikat</button><button class="btn ghost sm" data-act="lbRm"' + (Object.keys(lbDraft).length < 2 ? ' disabled' : '') + '>' + ic('trash-2', 'sm') + 'Hapus</button></div>' +
      '<label class="f mt16">Pilih preset<select class="in" data-ch="lbPick">' + Object.keys(lbDraft).map(function (k) { return '<option value="' + esc(k) + '"' + (k === lbSel ? ' selected' : '') + '>' + esc(lbDraft[k].nama || k) + (k === UK.setting('PRESET_LABEL_AKTIF', 'tj101') ? ' (aktif)' : '') + '</option>'; }).join('') + '</select></label>' +
      '<label class="f mt8">Nama preset<input class="in" data-in="lbE" data-f="nama" value="' + esc(p.nama) + '"></label>' +
      '<div class="grid g2 mt8">' + num('w', 'Lebar label (mm)') + num('h', 'Tinggi label (mm)') + num('kolom', 'Kolom per lembar', 1) + num('baris', 'Baris per lembar', 1) + num('ml', 'Margin kiri (mm)') + num('mt', 'Margin atas (mm)') + num('gx', 'Jarak antar kolom (mm)') + num('gy', 'Jarak antar baris (mm)') + '</div>' +
      '<label class="row mt16" style="gap:10px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="lbE" data-f="putar"' + (p.putar ? ' checked' : '') + '><i></i></span><span>Putar label 180° (bila kertas masuk printer terbalik)</span></label>' +
      '<div class="grid g3 mt16">' + '<label class="f">Offset atas global (mm)<input class="in" type="number" step="0.5" id="lbOff" value="' + esc(UK.setting('OFFSET_ATAS', 0)) + '"></label><label class="f">Panjang tab warna ID (mm)<input class="in" type="number" id="lbTi" value="' + esc(UK.setting('TAB_LABEL_ID', 38)) + '"></label><label class="f">Panjang tab warna AR (mm)<input class="in" type="number" id="lbTa" value="' + esc(UK.setting('TAB_LABEL_AR', 38)) + '"></label></div>' +
      '<div class="row wrap mt24"><button class="btn" data-act="lbSave">' + ic('save') + 'Simpan &amp; jadikan aktif</button><button class="btn sec" data-act="lbTest2">' + ic('ruler') + 'Cetak Uji</button></div></div>' +
      '<div class="col"><div class="alert warn">' + ic('triangle-alert') + '<div><b>Perlu dikalibrasi sekali.</b> Preset <b>Tom &amp; Jerry 101</b> di sini memakai asumsi 2 kolom × 3 baris label 100×50 mm di kertas A4 (margin kiri 5, atas 10 mm). Cetak <b>lembar uji</b> pada kertas biasa, tumpuk di atas lembar stiker, lalu sesuaikan margin hingga pas. Setelah itu pengaturan tersimpan dan tidak perlu diulang.</div></div><div class="card"><h3>Pratinjau tata letak</h3><div id="lbPv" class="mt8" style="background:var(--canvas);border-radius:8px;padding:8px;overflow:hidden"></div></div></div></div>';
    lbPv();
  }
  function lbPv() {
    var box = UK.$('#lbPv'); if (!box) return; var p = lbDraft[lbSel]; UK.loadScript('js/p-label.js').then(function () {
      var pg = UK.labelSheets([], p, { test: true })[0], sc = Math.min(1, (box.clientWidth - 16) / 794);
      box.innerHTML = '<div style="width:' + 794 * sc + 'px;height:' + 1123 * sc + 'px;margin:0 auto;position:relative"><div style="transform:scale(' + sc + ');transform-origin:top left;position:absolute"></div></div>'; UK.$('div > div', box).appendChild(pg);
    });
  }
  function lbEdit(t) { var p = lbDraft[lbSel], f = t.dataset.f; p[f] = t.type === 'checkbox' ? t.checked : (f === 'nama' ? t.value : (parseFloat(t.value) || 0)); if (f !== 'nama') lbPv(); }
  UK.Ins.lbE = lbEdit; UK.Chs.lbE = lbEdit; UK.Chs.lbPick = function (t) { lbSel = t.value; redo(); };
  Acts.lbNew = function () { var id = 'k' + Date.now().toString(36), c = Object.assign({}, lbDraft[lbSel]); c.nama = (c.nama || 'Preset') + ' (salinan)'; lbDraft[id] = c; lbSel = id; redo(); };
  Acts.lbRm = function () { UK.confirm('Hapus preset ini?', 'Preset “' + esc(lbDraft[lbSel].nama) + '” dihapus setelah Anda menyimpan.', { danger: true, ok: 'Hapus' }).then(function (y) { if (!y) return; delete lbDraft[lbSel]; lbSel = Object.keys(lbDraft)[0]; redo(); }); };
  function lbSave(after) {
    var pairs = { PRESET_LABEL_DATA: JSON.stringify(lbDraft), PRESET_LABEL_AKTIF: lbSel, OFFSET_ATAS: String(parseFloat(val('lbOff')) || 0), TAB_LABEL_ID: String(parseFloat(val('lbTi')) || 38), TAB_LABEL_AR: String(parseFloat(val('lbTa')) || 38) };
    return UK.api('saveSet', { pairs: pairs }).then(function (r) { if (!r.success) { UK.err(r); return false; } UK.setSlice('pengaturan', r.data); UK.saveBootCache(); lbDraft = null; if (after) after(); else { redo(); UK.toast('Preset label tersimpan &amp; aktif.', 'ok'); } return true; });
  }
  Acts.lbSave = function (t) { t.disabled = true; lbSave().then(function () { t.disabled = false; }); };
  Acts.lbTest2 = function () { lbSave(function () { UK.loadScript('js/p-label.js').then(function () { redo(); UK.Acts.lTest(); }); }); };

  /* ============== MIGRASI ============== */
  var migLast = null;
  function migrasi(b) {
    b.innerHTML = '<div class="alert info mb16">' + ic('shield-check') + '<div><b>Aplikasi lama tidak disentuh.</b> Spreadsheet Ujian Kampus versi 2 hanya <b>dibaca</b>. Impor aman diulang (tidak menggandakan data). Gunakan <b>akun Google yang sama</b> dengan pemilik aplikasi lama agar berkas Drive lama tetap terbaca.</div></div>' +
      '<div class="grid g2" style="align-items:start"><div class="card"><h3>1. Impor dari aplikasi v2</h3><label class="f mt16">Tautan / ID spreadsheet Ujian Kampus v2<input class="in" id="mgSrc" placeholder="https://docs.google.com/spreadsheets/d/…"></label><div class="b mt16 mb8 small">Data yang dibawa</div><div class="col" style="gap:8px">' +
      [['Jadwal', 'Jadwal ujian & kelas (ID lama dipertahankan; mata kuliah dibuat otomatis)'], ['Dosen', 'Daftar email dosen (tanpa PIN — buat PIN baru)'], ['BankSoal', 'Catatan Bank Soal (berkas Drive lama tidak disalin)'], ['Pengaturan', 'Pengaturan kop/margin (hanya yang di sini masih bawaan)']].map(function (s) { return '<label class="row" style="gap:10px;cursor:pointer;align-items:flex-start"><input type="checkbox" class="ck mgS" value="' + s[0] + '" checked style="margin-top:3px"><span><b>' + s[0] + '</b><br><span class="muted small">' + s[1] + '</span></span></label>'; }).join('') + '</div>' +
      '<label class="row mt16" style="gap:10px;cursor:pointer"><span class="switch"><input type="checkbox" id="mgOv"><i></i></span><span class="small">Timpa data yang sudah ada di aplikasi baru <span class="muted">(bawaan: mati)</span></span></label>' +
      '<div class="row wrap mt24"><button class="btn sec" data-act="mgScan">' + ic('scan-search') + 'Pindai (tanpa menulis)</button><button class="btn" data-act="mgRun">' + ic('database-zap') + 'Jalankan Impor</button></div></div>' +
      '<div class="card"><h3>Panduan alih (cutover)</h3><ol class="small col" style="gap:8px;padding-left:18px;margin:12px 0 0"><li><b>Pindai</b> dulu → cek angka “ditambah / diperbarui / dilewati” dan peringatannya.</li><li><b>Jalankan Impor</b>, lalu periksa Data Jadwal, Bank Soal, dan Dosen.</li><li>Buat <b>PIN dosen</b>: tab <a href="#/pengaturan/dosen" class="b">Dosen &amp; Akses</a> → “Buat PIN otomatis”, bagikan ke dosen.</li><li>Uji dengan 1 akun dosen &amp; 1 kali unduh soal.</li><li>Tepat sebelum pindah: <b>Jalankan Impor sekali lagi</b> (menangkap data baru dari aplikasi lama).</li><li>Umumkan alamat baru. Setelah resmi pindah, jalankan <b>Kunci berkas lama</b> di bawah.</li></ol><div class="alert warn mt16">' + ic('triangle-alert') + '<div><b>Yang tidak ikut pindah:</b> sesi login lama (semua login ulang) dan PIN dosen lama (format hash berbeda — dibuat baru). Kop lama tidak otomatis terpasang; unggah ulang di tab Kop Surat bila perlu.</div></div>' +
      '<div class="mt16"><button class="btn sec sm" data-act="mgLock">' + ic('lock') + 'Kunci berkas lama (jadikan privat)</button><p class="muted xs mt8">Berkas Bank Soal v2 biasanya berbagi “siapa pun dengan tautan”. Setelah ini, hanya aplikasi baru (lewat izin dosen) yang bisa membagikannya. Aplikasi v2 tidak akan bisa mengunduhnya lagi.</p></div></div></div><div id="mgOut" class="mt16"></div>';
    if (migLast) renderMig(UK.$('#mgOut', b), migLast);
  }
  function mgArgs() { return { source: val('mgSrc').trim(), sheets: UK.$$('.mgS:checked').map(function (c) { return c.value; }), timpa: UK.$('#mgOv').checked }; }
  function renderMig(o, d) {
    var rp = d.report, names = Object.keys(rp);
    o.innerHTML = '<div class="card"><div class="row"><h3>' + (d.dryRun ? 'Hasil pindai (belum ada yang ditulis)' : 'Hasil impor') + '</h3><span class="sp"></span><span class="muted small">Sumber: ' + esc(d.sumber.nama) + '</span></div><div class="tw mt8"><table class="t"><thead><tr><th>Data</th><th class="right">Di aplikasi lama</th><th class="right">Ditambah</th><th class="right">Diperbarui</th><th class="right">Dilewati</th></tr></thead><tbody>' + names.map(function (n) { var r = rp[n]; return '<tr><td><b>' + esc(n) + '</b></td><td class="right">' + r.source + '</td><td class="right"><b style="color:var(--ok)">' + r.inserted + '</b></td><td class="right">' + r.updated + '</td><td class="right muted">' + r.skipped + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (d.warnings.length ? '<div class="col mt16" style="gap:8px">' + d.warnings.map(function (w) { return '<div class="alert warn">' + ic('triangle-alert') + '<div>' + esc(w) + '</div></div>'; }).join('') + '</div>' : '<div class="alert ok mt16">' + ic('circle-check') + '<div>Tidak ada peringatan.</div></div>') + (d.dryRun ? '<p class="muted small mt16">Jika angka sudah sesuai, klik <b>Jalankan Impor</b>.</p>' : '') + '</div>';
    UK.paint(o);
  }
  function mgCall(dry, btn) {
    var a = mgArgs(); if (!a.source) return UK.toast('Tempel tautan spreadsheet aplikasi lama.', 'warn'); if (!a.sheets.length) return UK.toast('Pilih minimal satu data.', 'warn');
    a.dryRun = dry; btn.disabled = true; btn.classList.add('load');
    UK.api('importV2', a, { timeout: 180000 }).then(function (r) {
      btn.disabled = false; btn.classList.remove('load'); var o = UK.$('#mgOut');
      if (!r.success) { o.innerHTML = '<div class="alert err">' + ic('circle-x') + '<div>' + esc(r.message) + '</div></div>'; UK.paint(o); return; }
      migLast = r.data; renderMig(o, r.data);
      if (!dry) { if (r.data.boot) { UK.setBoot(r.data.boot); UK.saveBootCache(); } kopCache = null; UK.toast('Impor selesai.', 'ok'); }
    });
  }
  Acts.mgScan = function (t) { mgCall(true, t); };
  Acts.mgRun = function (t) { UK.confirm('Jalankan impor?', 'Data dari aplikasi lama akan ditambahkan ke aplikasi ini. Aman diulang. Aplikasi lama tidak diubah.', { ok: 'Jalankan' }).then(function (y) { if (y) mgCall(false, t); }); };
  Acts.mgLock = function (t) { UK.confirm('Kunci berkas lama?', 'Semua berkas Bank Soal diubah menjadi <b>privat</b>. Lakukan hanya setelah aplikasi v2 tidak dipakai lagi.', { danger: true, ok: 'Kunci' }).then(function (y) { if (!y) return; t.disabled = true; UK.api('kunciBerkas', {}).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.toast(r.data.dikunci + ' berkas dikunci' + (r.data.gagal ? ', ' + r.data.gagal + ' gagal (tidak ditemukan / bukan milik akun ini)' : '') + '.', r.data.gagal ? 'warn' : 'ok'); }); }); };
})();
