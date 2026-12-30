/* Data Jadwal — tabel dapat disunting langsung; simpan sekali (1 panggilan), impor Excel/CSV */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D, Acts = UK.Acts;
  var COLS = ['SMT', 'KELAS', 'MATA_KULIAH', 'DOSEN_1', 'HARI', 'WAKTU', 'TGL_UTS', 'TGL_UAS', 'PRODI'];
  var ARCOLS = ['MATKUL_ARAB', 'DOSEN_ARAB', 'HARI_ARAB', 'WAKTU_ARAB'];
  var HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];
  var HARI_AR = { senin: 'الاثنين', selasa: 'الثلاثاء', rabu: 'الأربعاء', kamis: 'الخميس', jumat: 'الجمعة', sabtu: 'السبت', ahad: 'الأحد', minggu: 'الأحد' };
  var st = { rows: [], dirty: false, q: '', smt: '', kelas: '', prodi: '', page: 1, arab: false, per: 40, sig: '' };
  var PAGE = 'jadwal';

  function normNama(s) {
    s = String(s || '').toLowerCase().split(',')[0];
    s = s.replace(/^\s*(?:(?:prof|dr|drs|dra|ir|h|hj|kh|ust|ustadz|ustadzah)\.?\s+)+/, '').replace(/\s+(?:[a-z]{1,4}\.){1,}[a-z]{0,3}\.?\s*$/, '');
    return s.replace(/[^a-z0-9\u0600-\u06ff ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function dosenByName(n) { var k = normNama(n); if (!k) return null; return (D.dosen || []).filter(function (d) { return normNama(d.nama) === k || normNama(d.namaArab) === k; })[0] || null; }
  function copyRows() { return (D.jadwal || []).map(function (r) { return Object.assign({ _k: UK.uuid() }, r); }); }
  function blank() { var o = { _k: UK.uuid(), _new: 1 }; ['ID', 'SMT', 'KELAS', 'MATA_KULIAH', 'DOSEN_1', 'DOSEN_2', 'HARI', 'WAKTU', 'MATKUL_ARAB', 'DOSEN_ARAB', 'PRODI', 'HARI_ARAB', 'WAKTU_ARAB', 'DOSEN_1_EMAIL', 'MK_ID', 'TGL_UTS', 'TGL_UAS'].forEach(function (k) { o[k] = ''; }); o.KELAS = 'Reguler'; return o; }
  function filtered() {
    var q = UK.norm(st.q);
    return st.rows.filter(function (r) {
      return (!st.smt || String(r.SMT) === st.smt) && (!st.kelas || r.KELAS === st.kelas) && (!st.prodi || r.PRODI === st.prodi) && (!q || UK.norm([r.MATA_KULIAH, r.DOSEN_1, r.MATKUL_ARAB].join(' ')).indexOf(q) > -1);
    });
  }
  function statusOf(r) {
    if (!r.MATA_KULIAH) return UK.badge('Isi MK', 'neu');
    if (UK.PRODI.indexOf(r.PRODI) === -1) return UK.badge('Prodi?', 'warn');
    if (r.DOSEN_1 && !r.DOSEN_1_EMAIL && !dosenByName(r.DOSEN_1)) return UK.badge('Dosen tidak cocok', 'warn');
    return UK.badge('OK', 'ok');
  }
  function cell(r, f) {
    var v = esc(r[f] == null ? '' : r[f]), k = esc(r._k);
    if (f === 'KELAS') return '<select class="in sm" data-ch="jEdit" data-k="' + k + '" data-f="KELAS">' + UK.KELAS.concat(UK.KELAS.indexOf(r.KELAS) === -1 && r.KELAS ? [r.KELAS] : []).map(function (o) { return '<option' + (o === r.KELAS ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    if (f === 'PRODI') return '<select class="in sm" data-ch="jEdit" data-k="' + k + '" data-f="PRODI"><option value="">—</option>' + UK.PRODI.map(function (o) { return '<option' + (o === r.PRODI ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
    if (f === 'HARI') return '<select class="in sm" data-ch="jEdit" data-k="' + k + '" data-f="HARI"><option value=""></option>' + HARI.map(function (o) { return '<option' + (o === r.HARI ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
    if (f === 'TGL_UTS' || f === 'TGL_UAS') return '<input type="date" class="in sm" style="width:140px" data-ch="jEdit" data-k="' + k + '" data-f="' + f + '" value="' + (UK.tglParts(r[f]) ? v : '') + '" title="' + esc(UK.fmtTgl(r[f]) || 'Pilih tanggal') + '">';
    var w = { SMT: 'width:62px', WAKTU: 'width:110px', MATA_KULIAH: 'min-width:220px', DOSEN_1: 'min-width:200px', WAKTU_ARAB: 'width:110px' }[f] || 'min-width:150px';
    var ar = /ARAB/.test(f) ? ' dir="rtl" class="in sm ar"' : ' class="in sm"';
    return '<input' + ar + ' style="' + w + '" data-in="jEdit" data-k="' + k + '" data-f="' + f + '" value="' + v + '"' + (f === 'DOSEN_1' ? ' list="dlDosenJ"' : '') + '>';
  }
  function body(el) {
    var list = filtered(), pages = Math.max(1, Math.ceil(list.length / st.per)); if (st.page > pages) st.page = pages;
    var cols = COLS.concat(st.arab ? ARCOLS : []), slice = list.slice((st.page - 1) * st.per, st.page * st.per);
    var heads = { SMT: 'Smt', KELAS: 'Kelas', MATA_KULIAH: 'Mata Kuliah', DOSEN_1: 'Dosen', HARI: 'Hari', WAKTU: 'Waktu', TGL_UTS: 'Tgl UTS', TGL_UAS: 'Tgl UAS', PRODI: 'Prodi', MATKUL_ARAB: 'المادة', DOSEN_ARAB: 'المدرس', HARI_ARAB: 'اليوم', WAKTU_ARAB: 'الوقت' };
    UK.$('#jBody', el).innerHTML = slice.length ?
      '<div class="tw"><table class="t"><thead><tr><th style="width:36px">#</th>' + cols.map(function (c) { return '<th>' + heads[c] + '</th>'; }).join('') + '<th>Status</th><th></th></tr></thead><tbody>' +
      slice.map(function (r, i) { return '<tr data-k="' + esc(r._k) + '"><td class="muted">' + ((st.page - 1) * st.per + i + 1) + '</td>' + cols.map(function (c) { return '<td>' + cell(r, c) + '</td>'; }).join('') + '<td class="st">' + statusOf(r) + '</td><td class="acts"><button class="btn ghost icon sm" data-act="jDup" data-k="' + esc(r._k) + '" title="Gandakan">' + ic('copy', 'sm') + '</button><button class="btn ghost icon sm" data-act="jDel" data-k="' + esc(r._k) + '" title="Hapus">' + ic('trash-2', 'sm') + '</button></td></tr>'; }).join('') +
      '</tbody></table></div>' + (pages > 1 ? '<div class="pager"><span class="muted small">' + list.length + ' baris</span>' + pageBtns(pages) + '</div>' : '') :
      UK.empty('calendar-x', st.rows.length ? 'Tidak ada baris yang cocok' : 'Jadwal masih kosong', st.rows.length ? '' : 'Tambah baris, atau impor dari Excel/CSV.', st.rows.length ? '' : '<button class="btn" data-act="jAdd">' + ic('plus') + 'Tambah Baris</button>');
    UK.paint(UK.$('#jBody', el));
    var cnt = UK.$('#jCount', el); if (cnt) cnt.textContent = list.length + ' dari ' + st.rows.length + ' baris';
  }
  function pageBtns(n) { var h = ''; for (var i = 1; i <= n; i++) { if (n > 9 && i > 2 && i < n - 1 && Math.abs(i - st.page) > 1) { if (!/…$/.test(h)) h += '<span class="muted">…</span>'; continue; } h += '<button class="' + (i === st.page ? 'on' : '') + '" data-act="jPage" data-p="' + i + '">' + i + '</button>'; } return h; }
  function dirty(el, on) { st.dirty = on; var b = UK.$('#jSave', el || UK.$('.page[data-page="jadwal"]')); if (b) { b.disabled = !on; } var d = UK.$('#jDirty', el || UK.$('.page[data-page="jadwal"]')); if (d) d.hidden = !on; }

  UK.page({
    id: PAGE, keep: true, deps: ['jadwal'],
    render: function (el) {
      st.rows = copyRows(); st.sig = S_ver();
      var smts = {}; st.rows.forEach(function (r) { if (r.SMT !== '') smts[r.SMT] = 1; });
      el.innerHTML = '<div class="row wrap mb16"><div><h1>Data Jadwal</h1><p class="muted">Sumber nama mata kuliah, dosen, hari, tanggal ujian &amp; waktu untuk lembar soal dan label.</p></div><span class="sp"></span>' +
        '<button class="btn sec" data-act="jImport">' + ic('file-up') + 'Impor Excel/CSV</button><button class="btn sec" data-act="jExport">' + ic('file-down') + 'Unduh Excel</button><button class="btn sec" data-act="jAdd">' + ic('plus') + 'Tambah Baris</button><button class="btn" id="jSave" data-act="jSave" disabled>' + ic('save') + 'Simpan</button></div>' +
        '<div class="alert warn mb16" id="jDirty" hidden>' + ic('triangle-alert') + '<div>Ada perubahan yang belum disimpan.</div></div>' +
        '<div class="card pad0"><div class="row wrap" style="padding:14px 16px;border-bottom:1px solid var(--border)"><input class="in" style="max-width:260px" data-in="jQ" placeholder="Cari mata kuliah / dosen…">' +
        '<select class="in" style="width:auto" data-ch="jF" data-f="smt"><option value="">Semua smt</option>' + Object.keys(smts).sort(function (a, b) { return a - b; }).map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select>' +
        '<select class="in" style="width:auto" data-ch="jF" data-f="kelas"><option value="">Semua kelas</option>' + UK.KELAS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select>' +
        '<select class="in" style="width:auto" data-ch="jF" data-f="prodi"><option value="">Semua prodi</option>' + UK.PRODI.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select>' +
        '<label class="row small" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="jArab"><i></i></span>Kolom Arab</label><span class="sp"></span><span class="muted small" id="jCount"></span></div><div id="jBody"></div></div>' +
        '<datalist id="dlDosenJ"></datalist><input type="file" id="jFile" accept=".xlsx,.xls,.csv" hidden>';
      fillDl(el); body(el); dirty(el, false);
      UK.$('#jFile', el).addEventListener('change', function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); });
    },
    onShow: function (el, p, first) {
      if (first) return;
      if (!st.dirty && st.sig !== S_ver()) { st.rows = copyRows(); st.sig = S_ver(); fillDl(el); body(el); }
    }
  });
  function S_ver() { return UK.S.ver.jadwal || 0; }
  function fillDl(el) { UK.$('#dlDosenJ', el).innerHTML = (D.dosen || []).filter(function (d) { return d.nama; }).map(function (d) { return '<option value="' + esc(d.nama) + '">'; }).join(''); }
  window.addEventListener('beforeunload', function (e) { if (st.dirty) { e.preventDefault(); e.returnValue = ''; } });

  function rowByK(k) { return st.rows.filter(function (r) { return r._k === k; })[0]; }
  function applyEdit(t) {
    var r = rowByK(t.dataset.k), f = t.dataset.f; if (!r) return; r[f] = t.value;
    var tr = t.closest('tr'), changedOthers = false;
    if (f === 'DOSEN_1') {
      var d = dosenByName(t.value); if (d) { r.DOSEN_1_EMAIL = d.email; if (d.namaArab && !r.DOSEN_ARAB) { r.DOSEN_ARAB = d.namaArab; changedOthers = true; } } else r.DOSEN_1_EMAIL = '';
    }
    if (f === 'HARI' && !r.HARI_ARAB && HARI_AR[UK.norm(t.value)]) { r.HARI_ARAB = HARI_AR[UK.norm(t.value)]; changedOthers = true; }
    if (f === 'WAKTU' && !r.WAKTU_ARAB) { r.WAKTU_ARAB = t.value.replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }); changedOthers = true; }
    if (f === 'MATA_KULIAH' && !r.MATKUL_ARAB) { var mk = (D.mk || []).filter(function (m) { return UK.norm(m.NAMA_MK) === UK.norm(t.value) && m.NAMA_MK_ARAB; })[0]; if (mk) { r.MATKUL_ARAB = mk.NAMA_MK_ARAB; changedOthers = true; } }
    if (f === 'KELAS' && UK.isArab(t.value) && !st.arab) { /* beri petunjuk */ }
    if (tr) { var s = UK.$('.st', tr); if (s) s.innerHTML = statusOf(r); }
    if (changedOthers && st.arab) body(UK.$('.page[data-page="jadwal"]'));
    dirty(null, true);
  }
  UK.Ins.jEdit = applyEdit; UK.Chs.jEdit = applyEdit;
  UK.Ins.jQ = UK.debounce(function (t) { st.q = t.value; st.page = 1; body(UK.$('.page[data-page="jadwal"]')); }, 200);
  UK.Chs.jF = function (t) { st[t.dataset.f] = t.value; st.page = 1; body(UK.$('.page[data-page="jadwal"]')); };
  UK.Chs.jArab = function (t) { st.arab = t.checked; body(UK.$('.page[data-page="jadwal"]')); };
  Acts.jPage = function (t) { st.page = +t.dataset.p; body(UK.$('.page[data-page="jadwal"]')); };
  Acts.jAdd = function () { st.rows.unshift(blank()); st.q = st.smt = st.kelas = st.prodi = ''; st.page = 1; var el = UK.$('.page[data-page="jadwal"]'); body(el); dirty(el, true); var f = UK.$('tbody input[data-f="MATA_KULIAH"]', el); if (f) f.focus(); };
  Acts.jDel = function (t) { st.rows = st.rows.filter(function (r) { return r._k !== t.dataset.k; }); var el = UK.$('.page[data-page="jadwal"]'); body(el); dirty(el, true); };
  Acts.jDup = function (t) { var r = rowByK(t.dataset.k); if (!r) return; var c = Object.assign({}, r, { _k: UK.uuid(), ID: '', _new: 1 }); st.rows.splice(st.rows.indexOf(r) + 1, 0, c); var el = UK.$('.page[data-page="jadwal"]'); body(el); dirty(el, true); };
  Acts.jSave = function (btn) {
    var rows = st.rows.filter(function (r) { return r.MATA_KULIAH || r.DOSEN_1; }).map(function (r) { var o = Object.assign({}, r); delete o._k; delete o._new; return o; });
    btn.disabled = true; btn.classList.add('load');
    UK.api('saveJadwal', { rows: rows }, { timeout: 120000 }).then(function (r) {
      btn.classList.remove('load');
      if (!r.success) { btn.disabled = false; return UK.err(r); }
      UK.setSlice('mk', r.data.mk); UK.setSlice('jadwal', r.data.rows); UK.saveBootCache();
      st.rows = copyRows(); st.sig = S_ver(); var el = UK.$('.page[data-page="jadwal"]'); body(el); dirty(el, false);
      var n = []; if (r.data.baruMK) n.push(r.data.baruMK + ' mata kuliah baru dibuat'); if (r.data.tanpaDosen) n.push(r.data.tanpaDosen + ' baris belum cocok dosen'); if (r.data.tanpaProdi) n.push(r.data.tanpaProdi + ' baris tanpa prodi');
      UK.toast('Jadwal tersimpan (' + rows.length + ' baris).' + (n.length ? '<br><span class="small">' + n.join(' · ') + '</span>' : ''), n.length ? 'warn' : 'ok');
    });
  };

  /* ---- impor / ekspor ---- */
  var ALIAS = { SMT: ['smt', 'semester', 'sem'], KELAS: ['kelas', 'class'], MATA_KULIAH: ['matakuliah', 'matkul', 'mk', 'namamatakuliah', 'mata_kuliah'], DOSEN_1: ['dosen', 'dosen1', 'dosenpengampu', 'namadosen', 'dosen_1'], HARI: ['hari'], WAKTU: ['waktu', 'jam'], TGL_UTS: ['tgluts', 'tanggaluts', 'tglutsiso', 'utstanggal'], TGL_UAS: ['tgluas', 'tanggaluas', 'tgluasiso', 'uastanggal'], PRODI: ['prodi', 'programstudi', 'jurusan'], MATKUL_ARAB: ['matkularab', 'matakuliaharab', 'المادة'], DOSEN_ARAB: ['dosenarab', 'المدرس'], HARI_ARAB: ['hariarab', 'اليوم'], WAKTU_ARAB: ['waktuarab', 'الوقت'] };
  Acts.jImport = function () { UK.$('#jFile').click(); };
  function importFile(f) {
    UK.toast('Membaca ' + esc(f.name) + '…', 'info', 1500);
    UK.loadScript('js/vendor/xlsx.min.js').then(function () { return f.arrayBuffer(); }).then(function (buf) {
      var wb = XLSX.read(buf, { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]], aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (aoa.length < 2) throw new Error('Berkas kosong.');
      var head = aoa[0].map(function (h) { return UK.norm(h); }), map = {};
      Object.keys(ALIAS).forEach(function (k) { var i = head.findIndex(function (h) { return ALIAS[k].map(UK.norm).indexOf(h) > -1; }); if (i > -1) map[k] = i; });
      if (map.MATA_KULIAH === undefined) throw new Error('Kolom "Mata Kuliah" tidak ditemukan. Judul kolom yang dikenali: ' + ['Smt', 'Kelas', 'Mata Kuliah', 'Dosen', 'Hari', 'Waktu', 'Prodi'].join(', ') + '.');
      var BLN = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12 };
      function isoTgl(x) {
        if (x == null || x === '') return ''; var t = String(x).trim(), m;
        if (typeof x === 'number' || /^\d{5}$/.test(t)) { var d = new Date(Math.round((+x - 25569) * 86400000)); return isNaN(d) ? '' : d.toISOString().slice(0, 10); }
        if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
        if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(t))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        if ((m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(t)) && BLN[m[2].toLowerCase()]) return m[3] + '-' + ('0' + BLN[m[2].toLowerCase()]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        return '';
      }
      var rows = aoa.slice(1).filter(function (r) { return r.join('').trim() !== ''; }).map(function (r) { var o = blank(); Object.keys(map).forEach(function (k) { o[k] = String(r[map[k]] == null ? '' : r[map[k]]).trim(); }); o.TGL_UTS = isoTgl(r[map.TGL_UTS]); o.TGL_UAS = isoTgl(r[map.TGL_UAS]); if (!o.KELAS) o.KELAS = 'Reguler'; o.PRODI = (function (p) { var u = p.toUpperCase(); if (UK.PRODI.indexOf(u) > -1) return u; var s = UK.norm(p); return /hukumekonomi/.test(s) ? 'HES' : /ekonomisyar/.test(s) ? 'ES' : /pendidikanagama/.test(s) ? 'PAI' : /quran|tafsir/.test(s) ? 'IAT' : ''; })(o.PRODI); var d = dosenByName(o.DOSEN_1); if (d) { o.DOSEN_1_EMAIL = d.email; if (!o.DOSEN_ARAB) o.DOSEN_ARAB = d.namaArab || ''; } return o; });
      UK.modal({
        title: 'Impor jadwal', html: '<p><b>' + rows.length + '</b> baris terbaca dari <b>' + esc(f.name) + '</b>.</p><p class="muted small mt8">Kolom dikenali: ' + Object.keys(map).map(function (k) { return '<span class="badge b-info">' + k + '</span>'; }).join(' ') + '</p><p class="mt16">Mau diapakan?</p>',
        actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Ganti semua jadwal', cls: 'sec', fn: function () { st.rows = rows; fin(); } }, { label: 'Tambahkan ke jadwal', fn: function () { st.rows = rows.concat(st.rows); fin(); } }]
      });
      function fin() { var el = UK.$('.page[data-page="jadwal"]'); st.page = 1; body(el); dirty(el, true); UK.toast('Impor siap. Periksa lalu klik <b>Simpan</b>.', 'ok'); }
    }).catch(function (e) { UK.toast(esc(e.message), 'err'); });
  }
  Acts.jExport = function () {
    UK.loadScript('js/vendor/xlsx.min.js').then(function () {
      var cols = COLS.concat(ARCOLS), aoa = [cols.map(function (c) { return c; })].concat(st.rows.map(function (r) { return cols.map(function (c) { return r[c] == null ? '' : r[c]; }); }));
      var ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Jadwal');
      var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }); UK.dl(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Jadwal-' + UK.periode().ta.replace('/', '-') + '.xlsx');
    });
  };
})();
