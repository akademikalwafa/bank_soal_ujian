/* Bank Soal — 4 kotak prodi → mata kuliah → berkas semua tahun. Admin: unggah/ubah/pindah/hapus. Dosen: lihat & unduh. */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D, Acts = UK.Acts;
  var view = { q: '', jenis: '', ta: '' };      // filter lokal (tidak ke server)
  var isAdmin = function () { return UK.S.me && UK.S.me.role === 'admin'; };

  /* indeks: prodi → kunci MK → {mk, files} */
  function index() {
    var idx = { ES: {}, HES: {}, PAI: {}, IAT: {}, '': {} }, byId = {};
    (D.mk || []).forEach(function (m) { if (m.AKTIF === 'FALSE' && !(D.bank || []).some(function (b) { return b.MK_ID === m.MK_ID; })) return; byId[m.MK_ID] = m; var p = idx[m.PRODI] ? m.PRODI : ''; idx[p][m.MK_ID] = { key: m.MK_ID, nama: m.NAMA_MK, arab: m.NAMA_MK_ARAB, smt: m.SMT, prodi: p, files: [] }; });
    (D.bank || []).forEach(function (b) {
      var p = idx[b.PRODI] ? b.PRODI : '', k = b.MK_ID && byId[b.MK_ID] ? b.MK_ID : 'n:' + UK.norm(b.MATA_KULIAH);
      var pp = byId[b.MK_ID] ? (idx[byId[b.MK_ID].PRODI] ? byId[b.MK_ID].PRODI : '') : p;
      var bucket = idx[pp]; if (!bucket[k]) bucket[k] = { key: k, nama: b.MATA_KULIAH || '(tanpa nama)', arab: '', smt: b.SMT, prodi: pp, files: [] };
      bucket[k].files.push(b);
    });
    return idx;
  }
  function ext(t) { return (t || '').toUpperCase(); }
  function fileIcon(t) { t = ext(t); return /PDF/.test(t) ? 'file-text' : /DOC/.test(t) ? 'file-type' : /XLS/.test(t) ? 'sheet' : 'file'; }
  function slug(p) { return p === '' ? 'belum' : p; }
  function pcode(s) { return s === 'belum' ? '' : s; }

  UK.page({
    id: 'bank', deps: ['bank', 'mk'], sig: function () { return view.q + '|' + view.jenis + '|' + view.ta; },
    render: function (el, params) {
      var idx = index(), p = params[0], k = params[1], adm = isAdmin();
      var header = function (crumb, title, extra) { return '<div class="row wrap mb16"><div><div class="crumb">' + crumb + '</div><h1 style="margin-top:6px">' + title + '</h1></div><span class="sp"></span>' + (extra || '') + '</div>'; };
      var upBtn = function (pp, kk) { return adm ? '<button class="btn" data-act="bankUp" data-p="' + esc(pp || '') + '" data-k="' + esc(kk || '') + '">' + ic('upload') + 'Unggah Soal</button>' : ''; };

      /* ---- level 0: 4 kotak ---- */
      if (!p) {
        var boxes = UK.PRODI.concat(Object.keys(idx['']).length ? [''] : []).map(function (c) {
          var mks = Object.keys(idx[c]).map(function (x) { return idx[c][x]; }), nf = mks.reduce(function (a, m) { return a + m.files.length; }, 0);
          return '<a class="prodi-box pb-' + c + '" href="#/bank/' + slug(c) + '" style="text-decoration:none"><div class="hd"><span class="code">' + (c || '—') + '</span><span class="small" style="opacity:.9">' + esc(c ? UK.PRODI_NAMA[c] : 'Belum dikelompokkan') + '</span></div><div class="bd2"><div><b>' + mks.length + '</b><span>Mata kuliah</span></div><div><b>' + nf + '</b><span>Berkas soal</span></div></div></a>';
        }).join('');
        el.innerHTML = header('<b>Bank Soal</b>', 'Bank Soal Ujian', upBtn()) +
          '<div class="card mb16"><label class="f"><span class="row" style="gap:8px">' + ic('search') + 'Cari soal di semua prodi</span><input class="in" data-in="bankQ" placeholder="Ketik nama mata kuliah, dosen, atau nama berkas…" value="' + esc(view.q) + '"></label><div id="bankRes" class="mt16"></div></div>' +
          '<div class="grid g2" id="bankBoxes">' + boxes + '</div>' +
          (!(D.bank || []).length ? '<div class="alert info mt16">' + ic('info') + '<div>' + (adm ? 'Bank Soal masih kosong. Klik <b>Unggah Soal</b> atau gunakan <b>Pengaturan → Migrasi Data</b> untuk membawa data dari aplikasi lama.' : 'Belum ada soal yang dibagikan untuk akses Anda.') + '</div></div>' : '');
        searchRes(el);
        return;
      }
      var c = pcode(p), bucket = idx[c] || {};
      var title = c ? esc(UK.PRODI_NAMA[c]) : 'Belum dikelompokkan';
      var home = '<a href="#/bank">Bank Soal</a><span>/</span>';

      /* ---- level 1: daftar mata kuliah ---- */
      if (!k) {
        var list = Object.keys(bucket).map(function (x) { return bucket[x]; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
        var q = UK.norm(view.q);
        var rows = list.filter(function (m) { return !q || UK.norm(m.nama + m.arab).indexOf(q) > -1; });
        el.innerHTML = header(home + '<b>' + esc(c || 'Belum') + '</b>', (c ? UK.prodiBadge(c) + ' ' : '') + title, upBtn(c)) +
          '<div class="card pad0"><div style="padding:14px 16px;border-bottom:1px solid var(--border)"><input class="in" data-in="bankQ" placeholder="Cari mata kuliah…" value="' + esc(view.q) + '"></div><div class="col" style="padding:14px;gap:10px" id="mkList">' +
          (rows.length ? rows.map(function (m) {
            var last = m.files.map(function (f) { return f.TAHUN_AJARAN; }).filter(Boolean).sort().pop();
            return '<a class="mkrow" href="#/bank/' + slug(c) + '/' + encodeURIComponent(m.key) + '" style="text-decoration:none;color:inherit"><span class="pr pr-' + c + '">' + (c || '—') + '</span><div style="flex:1;min-width:0"><div class="b">' + esc(m.nama) + (m.arab ? ' <span class="ar muted" dir="rtl">' + esc(m.arab) + '</span>' : '') + '</div><div class="small muted">' + (m.smt ? 'Semester ' + esc(m.smt) + ' · ' : '') + (last ? 'terbaru ' + esc(last) : 'belum ada soal') + '</div></div>' + UK.badge(m.files.length + ' berkas', m.files.length ? 'info' : 'neu') + ic('chevron-right') + '</a>';
          }).join('') : UK.empty('folder-open', 'Belum ada mata kuliah', adm ? 'Tambahkan lewat Data Jadwal atau Pengaturan → Periode &amp; MK.' : '')) + '</div></div>';
        return;
      }

      /* ---- level 2: halaman mata kuliah ---- */
      var m = bucket[k];
      if (!m) { el.innerHTML = '<div class="card">' + UK.empty('search-x', 'Mata kuliah tidak ditemukan', '', '<a class="btn" href="#/bank/' + slug(c) + '">Kembali</a>') + '</div>'; return; }
      var files = m.files.slice(), tas = {};
      files.forEach(function (f) { if (f.TAHUN_AJARAN) tas[f.TAHUN_AJARAN] = 1; });
      var q2 = UK.norm(view.q);
      files = files.filter(function (f) { return (!view.jenis || f.JENIS_UJIAN === view.jenis) && (!view.ta || f.TAHUN_AJARAN === view.ta) && (!q2 || UK.norm(f.NAMA_FILE + f.DOSEN + f.KELAS).indexOf(q2) > -1); });
      var groups = {};
      files.forEach(function (f) { var g = (f.TAHUN_AJARAN || 'Tanpa tahun') + (f.SEMESTER ? ' · ' + f.SEMESTER : ''); (groups[g] = groups[g] || []).push(f); });
      var gk = Object.keys(groups).sort().reverse();
      el.innerHTML = header(home + '<a href="#/bank/' + slug(c) + '">' + esc(c || 'Belum') + '</a><span>/</span><b>' + esc(m.nama) + '</b>', esc(m.nama) + (m.arab ? ' <span class="ar muted" dir="rtl" style="font-size:.85em">' + esc(m.arab) + '</span>' : ''), upBtn(c, k)) +
        '<div class="card mb16"><div class="row wrap stack"><input class="in" style="max-width:300px" data-in="bankQ" placeholder="Cari berkas / dosen…" value="' + esc(view.q) + '">' +
        ['', 'UTS', 'UAS'].map(function (j) { return '<span class="chip' + (view.jenis === j ? ' on' : '') + '" data-act="bankJenis" data-v="' + j + '">' + (j || 'Semua') + '</span>'; }).join('') +
        '<select class="in" style="max-width:190px" data-ch="bankTa"><option value="">Semua tahun ajaran</option>' + Object.keys(tas).sort().reverse().map(function (t) { return '<option' + (view.ta === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select><span class="sp"></span><span class="muted small">' + files.length + ' dari ' + m.files.length + ' berkas</span></div></div>' +
        (gk.length ? gk.map(function (g) {
          return '<div class="card pad0 mb16"><div style="padding:12px 16px;background:var(--bg);border-bottom:1px solid var(--border)" class="b">' + ic('calendar') + ' ' + esc(g) + '</div><div class="tw"><table class="t"><thead><tr><th>Berkas</th><th>Jenis</th><th>Kelas</th><th>Dosen</th><th>Diunggah</th><th></th></tr></thead><tbody>' +
            groups[g].sort(function (a, b) { return String(a.JENIS_UJIAN).localeCompare(String(b.JENIS_UJIAN)) || String(a.NAMA_FILE).localeCompare(String(b.NAMA_FILE)); }).map(function (f) {
              return '<tr data-id="' + esc(f.ID) + '"><td><div class="row gap8">' + ic(fileIcon(f.TIPE), 'lg') + '<div><div class="b">' + esc(f.NAMA_FILE) + '</div><div class="xs muted">' + esc(f.TIPE || '') + '</div></div></div></td><td>' + UK.badge(esc(f.JENIS_UJIAN || '—'), f.JENIS_UJIAN === 'UAS' ? 'warn' : 'info') + '</td><td>' + esc(f.KELAS || '—') + '</td><td>' + esc(f.DOSEN || '—') + '</td><td class="muted">' + UK.fdate(f.TGL_UNGGAH) + '</td><td class="acts"><button class="btn sm sec" data-act="bankDl" data-id="' + esc(f.ID) + '">' + ic('download', 'sm') + 'Unduh</button>' + (adm ? ' <button class="btn ghost icon sm" data-act="bankEdit" data-id="' + esc(f.ID) + '" title="Ubah">' + ic('pencil', 'sm') + '</button><button class="btn ghost icon sm" data-act="bankMove" data-id="' + esc(f.ID) + '" title="Pindahkan">' + ic('folder-input', 'sm') + '</button><button class="btn ghost icon sm" data-act="bankDel" data-id="' + esc(f.ID) + '" title="Hapus">' + ic('trash-2', 'sm') + '</button>' : '') + '</td></tr>';
            }).join('') + '</tbody></table></div></div>';
        }).join('') : '<div class="card">' + UK.empty('file-x', m.files.length ? 'Tidak ada berkas yang cocok dengan filter' : 'Belum ada soal untuk mata kuliah ini', adm && !m.files.length ? 'Klik <b>Unggah Soal</b> untuk menambahkan.' : '') + '</div>');
    }
  });

  function searchRes(el) {
    var box = UK.$('#bankRes', el), q = UK.norm(view.q); if (!box) return;
    if (!q) { box.innerHTML = ''; var bx = UK.$('#bankBoxes', el); if (bx) bx.hidden = false; return; }
    var bx2 = UK.$('#bankBoxes', el); if (bx2) bx2.hidden = true;
    var hit = (D.bank || []).filter(function (f) { return UK.norm(f.MATA_KULIAH + f.NAMA_FILE + f.DOSEN + f.TAHUN_AJARAN).indexOf(q) > -1; }).slice(0, 40);
    box.innerHTML = hit.length ? '<div class="tw"><table class="t"><tbody>' + hit.map(function (f) {
      return '<tr><td>' + UK.prodiBadge(f.PRODI) + '</td><td><div class="b">' + esc(f.MATA_KULIAH) + '</div><div class="xs muted">' + esc(f.NAMA_FILE) + '</div></td><td>' + UK.badge(esc(f.JENIS_UJIAN || '—'), 'info') + '</td><td class="muted">' + esc(f.TAHUN_AJARAN || '') + '</td><td class="acts"><button class="btn sm sec" data-act="bankDl" data-id="' + esc(f.ID) + '">' + ic('download', 'sm') + 'Unduh</button></td></tr>';
    }).join('') + '</tbody></table></div>' + (hit.length === 40 ? '<p class="muted small mt8">Menampilkan 40 pertama — persempit pencarian.</p>' : '') : UK.empty('search-x', 'Tidak ada hasil');
    UK.paint(box);
  }

  /* ---- aksi ---- */
  UK.Ins.bankQ = UK.debounce(function (t) {
    view.q = t.value; var el = UK.$('.page[data-page="bank"]'); var rt = location.hash.replace(/^#\/?/, '').split('/');
    if (rt.length === 1) { searchRes(el); return; }
    var pos = t.selectionStart; UK.pages.bank.render(el, rt.slice(1).map(decodeURIComponent)); UK.paint(el); var n = UK.$('[data-in="bankQ"]', el); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }
  }, 180);
  Acts.bankJenis = function (t) { view.jenis = t.dataset.v; UK.render(); var el = UK.$('.page[data-page="bank"]'); el._sig = null; UK.render(); };
  UK.Chs.bankTa = function (t) { view.ta = t.value; var el = UK.$('.page[data-page="bank"]'); el._sig = null; UK.render(); };
  window.addEventListener('hashchange', function () { view.q = ''; view.jenis = ''; view.ta = ''; });

  function find(id) { return (D.bank || []).filter(function (b) { return b.ID === id; })[0]; }
  Acts.bankDl = function (t) {
    var id = t.dataset.id, f = find(id); t.disabled = true; t.classList.add('load');
    UK.api('getBankFile', { id: id }).then(function (r) {
      t.disabled = false; t.classList.remove('load');
      if (!r.success) return UK.err(r, 'Gagal mengunduh.');
      UK.dl(UK.fromB64(r.data.b64, r.data.mime), r.data.name || (f && f.NAMA_FILE) || 'soal');
    });
  };
  function commit(newList) { UK.setSlice('bank', newList); UK.saveBootCache(); var el = UK.$('.page[data-page="bank"]'); if (el) el._sig = null; UK.render(true); }
  Acts.bankDel = function (t) {
    var f = find(t.dataset.id); if (!f) return;
    UK.confirm('Hapus berkas?', 'Berkas <b>' + esc(f.NAMA_FILE) + '</b> akan dipindah ke sampah Drive dan hilang dari Bank Soal.', { danger: true, ok: 'Hapus' }).then(function (y) {
      if (!y) return; var prev = D.bank.slice(); commit(prev.filter(function (b) { return b.ID !== f.ID; }));
      UK.api('bankDel', { ids: [f.ID] }).then(function (r) { if (!r.success) { commit(prev); UK.err(r); } else UK.toast('Berkas dihapus.', 'ok'); });
    });
  };
  Acts.bankEdit = function (t) {
    var f = find(t.dataset.id); if (!f) return; var p = UK.periode();
    UK.modal({
      title: 'Ubah berkas', html: '<div class="col"><label class="f">Nama berkas<input class="in" id="eNama" value="' + esc(f.NAMA_FILE) + '"></label><div class="grid g2"><label class="f">Jenis<select class="in" id="eJenis"><option>UTS</option><option>UAS</option></select></label><label class="f">Tahun ajaran<input class="in" id="eTa" value="' + esc(f.TAHUN_AJARAN || '') + '" placeholder="2025/2026"></label><label class="f">Semester<select class="in" id="eSem"><option value="">—</option><option>Ganjil</option><option>Genap</option></select></label><label class="f">Kelas<select class="in" id="eKelas"><option value="">—</option>' + UK.KELAS.map(function (k) { return '<option' + (f.KELAS === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></label></div><label class="f">Dosen<input class="in" id="eDosen" value="' + esc(f.DOSEN || '') + '" list="dlDosen"></label>' + dosenList() + '</div>',
      onOpen: function (m) { UK.$('#eJenis', m.el).value = f.JENIS_UJIAN || 'UTS'; UK.$('#eSem', m.el).value = f.SEMESTER || ''; },
      actions: [{ label: 'Batal', cls: 'sec' }, {
        label: 'Simpan', fn: function (m) {
          var patch = { NAMA_FILE: UK.$('#eNama', m.el).value.trim(), JENIS_UJIAN: UK.$('#eJenis', m.el).value, TAHUN_AJARAN: UK.$('#eTa', m.el).value.trim(), SEMESTER: UK.$('#eSem', m.el).value, KELAS: UK.$('#eKelas', m.el).value, DOSEN: UK.$('#eDosen', m.el).value.trim() };
          if (!patch.NAMA_FILE) { UK.toast('Nama berkas wajib diisi.', 'warn'); return false; }
          var prev = D.bank.slice(), nm = D.bank.map(function (b) { return b.ID === f.ID ? Object.assign({}, b, patch) : b; }); commit(nm);
          UK.api('bankEdit', { id: f.ID, patch: patch }).then(function (r) { if (!r.success) { commit(prev); UK.err(r); } else UK.toast('Tersimpan.', 'ok'); });
        }
      }]
    });
  };
  function dosenList() { return '<datalist id="dlDosen">' + (D.dosen || []).map(function (d) { return '<option value="' + esc(d.nama || d.email) + '">'; }).join('') + '</datalist>'; }
  Acts.bankMove = function (t) {
    var f = find(t.dataset.id); if (!f) return;
    function mkOpts(p) { return (D.mk || []).filter(function (m) { return m.PRODI === p; }).sort(function (a, b) { return a.NAMA_MK.localeCompare(b.NAMA_MK); }).map(function (m) { return '<option value="' + esc(m.MK_ID) + '">' + esc(m.NAMA_MK) + '</option>'; }).join(''); }
    UK.modal({
      title: 'Pindahkan berkas', html: '<p class="muted mb16">' + esc(f.NAMA_FILE) + '</p><div class="col"><label class="f">Prodi<select class="in" id="mP">' + UK.PRODI.map(function (c) { return '<option value="' + c + '"' + (f.PRODI === c ? ' selected' : '') + '>' + c + ' — ' + esc(UK.PRODI_NAMA[c]) + '</option>'; }).join('') + '</select></label><label class="f">Mata kuliah<select class="in" id="mM"></select></label></div>',
      onOpen: function (m) { var P = UK.$('#mP', m.el), M = UK.$('#mM', m.el); function fill() { M.innerHTML = mkOpts(P.value) || '<option value="">(belum ada MK di prodi ini)</option>'; if (f.MK_ID) M.value = f.MK_ID; } P.addEventListener('change', function () { f.MK_ID = ''; fill(); }); fill(); },
      actions: [{ label: 'Batal', cls: 'sec' }, {
        label: 'Pindahkan', fn: function (m) {
          var prodi = UK.$('#mP', m.el).value, mkId = UK.$('#mM', m.el).value; if (!mkId) { UK.toast('Pilih mata kuliah tujuan.', 'warn'); return false; }
          var mk = D.mk.filter(function (x) { return x.MK_ID === mkId; })[0], prev = D.bank.slice();
          commit(D.bank.map(function (b) { return b.ID === f.ID ? Object.assign({}, b, { PRODI: prodi, MK_ID: mkId, MATA_KULIAH: mk.NAMA_MK }) : b; }));
          UK.api('bankMove', { ids: [f.ID], prodi: prodi, mkId: mkId, mk: mk.NAMA_MK }).then(function (r) { if (!r.success) { commit(prev); UK.err(r); } else UK.toast('Berkas dipindahkan.', 'ok'); });
        }
      }]
    });
  };

  /* ---- unggah ---- */
  Acts.bankUp = function (t) { openUpload(t.dataset.p || '', t.dataset.k || ''); };
  UK.openBankUpload = openUpload;
  function guess(name) {
    var o = {}, n = name.toLowerCase();
    if (/\buas\b|akhir|final/.test(n)) o.jenis = 'UAS'; else if (/\buts\b|tengah|mid/.test(n)) o.jenis = 'UTS';
    var m = /(20\d\d)\s*[\/\-_]\s*(20\d\d)/.exec(n); if (m) o.ta = m[1] + '/' + m[2];
    if (/ganjil/.test(n)) o.sem = 'Ganjil'; else if (/genap/.test(n)) o.sem = 'Genap';
    return o;
  }
  function openUpload(prodi, key, pre) {
    var files = [], per = UK.periode();
    var mkRows = D.mk || [];
    function mkOpts(p) { return mkRows.filter(function (m) { return m.PRODI === p && m.AKTIF !== 'FALSE'; }).sort(function (a, b) { return a.NAMA_MK.localeCompare(b.NAMA_MK); }).map(function (m) { return '<option value="' + esc(m.MK_ID) + '">' + esc(m.NAMA_MK) + '</option>'; }).join('') + '<option value="__baru">+ Mata kuliah baru…</option>'; }
    var m0 = key && key.indexOf('n:') !== 0 ? key : '';
    var mod = UK.modal({
      title: 'Unggah soal ke Bank Soal', size: 'lg', lock: true,
      html: '<div class="grid g2" style="align-items:end"><label class="f">Prodi<select class="in" id="uP">' + UK.PRODI.map(function (c) { return '<option value="' + c + '"' + (prodi === c ? ' selected' : '') + '>' + c + ' — ' + esc(UK.PRODI_NAMA[c]) + '</option>'; }).join('') + '</select></label><label class="f">Mata kuliah<select class="in" id="uM"></select></label></div><label class="f mt8" id="uNewW" hidden>Nama mata kuliah baru<input class="in" id="uNew" placeholder="mis. Fiqh Muamalah"></label>' +
        '<div class="grid g3 mt8"><label class="f">Jenis<select class="in" id="uJ"><option>UTS</option><option>UAS</option></select></label><label class="f">Tahun ajaran<input class="in" id="uTa" value="' + esc(per.ta) + '" placeholder="2025/2026"></label><label class="f">Semester<select class="in" id="uS"><option>Ganjil</option><option>Genap</option></select></label></div>' +
        '<div class="grid g2 mt8"><label class="f">Kelas <span class="hint">(opsional)</span><select class="in" id="uK"><option value="">—</option>' + UK.KELAS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></label><label class="f">Dosen <span class="hint">(opsional)</span><input class="in" id="uD" list="dlDosen" placeholder="nama dosen">' + dosenList() + '</label></div>' +
        '<div class="dz mt16" id="uDz"><div>' + ic('upload-cloud', 'lg') + '</div><div class="b">Tarik berkas ke sini atau klik untuk memilih</div><div class="small muted">PDF, Word, Excel, gambar — boleh banyak sekaligus (maks. ±20 MB per berkas)</div><input type="file" id="uF" multiple hidden></div><div id="uList" class="mt16"></div><div id="uProg" class="mt8 small muted"></div>',
      actions: [{ label: 'Tutup', cls: 'sec' }, { id: 'uGo', label: 'Unggah', keep: true, fn: go }],
      onOpen: function (m) {
        var P = UK.$('#uP', m.el), M = UK.$('#uM', m.el), dz = UK.$('#uDz', m.el), F = UK.$('#uF', m.el);
        function fill() { M.innerHTML = mkOpts(P.value); if (m0 && mkRows.some(function (x) { return x.MK_ID === m0 && x.PRODI === P.value; })) M.value = m0; newToggle(); }
        function newToggle() { UK.$('#uNewW', m.el).hidden = M.value !== '__baru'; }
        P.addEventListener('change', function () { m0 = ''; fill(); }); M.addEventListener('change', newToggle); fill();
        dz.addEventListener('click', function () { F.click(); }); F.addEventListener('change', function () { add(F.files); F.value = ''; });
        ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
        ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
        dz.addEventListener('drop', function (e) { add(e.dataTransfer.files); });
        function add(fl) {
          Array.prototype.forEach.call(fl, function (f) { if (f.size > 20 * 1048576) { UK.toast(esc(f.name) + ' terlalu besar (maks. 20 MB).', 'warn'); return; } files.push({ f: f, g: guess(f.name) }); });
          if (files.length && files[files.length - 1].g.jenis) UK.$('#uJ', m.el).value = files[files.length - 1].g.jenis;
          var g = files.length && files[files.length - 1].g; if (g && g.ta) UK.$('#uTa', m.el).value = g.ta; if (g && g.sem) UK.$('#uS', m.el).value = g.sem;
          list();
        }
        function list() {
          UK.$('#uList', m.el).innerHTML = files.map(function (x, i) { return '<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border)">' + ic('file') + '<div style="flex:1;min-width:0;word-break:break-all">' + esc(x.f.name) + '</div><span class="muted small">' + UK.fsize(x.f.size) + '</span><button class="btn ghost icon sm" data-rm="' + i + '">' + ic('x', 'sm') + '</button></div>'; }).join('');
          UK.paint(UK.$('#uList', m.el));
        }
        UK.$('#uList', m.el).addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { files.splice(+b.dataset.rm, 1); list(); } });
        if (pre) add(pre);
      }
    });
    function go(m, btn) {
      if (!files.length) { UK.toast('Pilih berkas dulu.', 'warn'); return false; }
      var prodiV = UK.$('#uP', m.el).value, mkId = UK.$('#uM', m.el).value, newName = UK.$('#uNew', m.el).value.trim();
      if (mkId === '__baru' && !newName) { UK.toast('Isi nama mata kuliah baru.', 'warn'); return false; }
      var jenis = UK.$('#uJ', m.el).value, ta = UK.$('#uTa', m.el).value.trim(), sem = UK.$('#uS', m.el).value, kelas = UK.$('#uK', m.el).value, dosen = UK.$('#uD', m.el).value.trim();
      var dm = (D.dosen || []).filter(function (d) { return d.nama === dosen || d.email === dosen; })[0];
      m.busy(btn, true); UK.$('#uProg', m.el).textContent = 'Menyiapkan…';
      function ensureMk() {
        if (mkId !== '__baru') return Promise.resolve({ id: mkId, name: (mkRows.filter(function (x) { return x.MK_ID === mkId; })[0] || {}).NAMA_MK });
        var rows = mkRows.slice(), nm = { MK_ID: '', PRODI: prodiV, KODE: '', NAMA_MK: newName, NAMA_MK_ARAB: '', SMT: '', AKTIF: 'TRUE' }; rows.push(nm);
        return UK.api('saveMK', { rows: rows }).then(function (r) { if (!r.success) throw new Error(r.message || 'Gagal membuat mata kuliah.'); UK.setSlice('mk', r.data.mk); var made = r.data.mk.filter(function (x) { return x.PRODI === prodiV && UK.norm(x.NAMA_MK) === UK.norm(newName); })[0]; return { id: made.MK_ID, name: made.NAMA_MK }; });
      }
      ensureMk().then(function (mk) {
        var batches = [], cur = [], sz = 0;
        files.forEach(function (x) { if (sz + x.f.size > 14 * 1048576 && cur.length) { batches.push(cur); cur = []; sz = 0; } cur.push(x); sz += x.f.size; }); if (cur.length) batches.push(cur);
        var done = 0, added = [];
        return batches.reduce(function (p, b) {
          return p.then(function () {
            return Promise.all(b.map(function (x) { return UK.b64(x.f); })).then(function (b64s) {
              var items = b.map(function (x, i) { var g = x.g; return { name: x.f.name, mime: x.f.type, b64: b64s[i], prodi: prodiV, mkId: mk.id, mk: mk.name, ta: g.ta || ta, semester: g.sem || sem, jenis: g.jenis || jenis, kelas: kelas, dosen: dm ? (dm.nama || dm.email) : dosen, dosenEmail: dm ? dm.email : '' }; });
              UK.$('#uProg', m.el).textContent = 'Mengunggah ' + (done + 1) + '–' + (done + b.length) + ' dari ' + files.length + '…';
              return UK.api('uploadBank', { items: items }, { timeout: 120000 });
            }).then(function (r) { if (!r.success) throw new Error(r.message || 'Gagal mengunggah.'); done += b.length; added = added.concat(r.data.rows); });
          });
        }, Promise.resolve()).then(function () { return added; });
      }).then(function (added) {
        commit((D.bank || []).concat(added)); UK.toast(added.length + ' berkas diunggah.', 'ok'); m.close();
      }).catch(function (e) { m.busy(btn, false); UK.$('#uProg', m.el).innerHTML = '<span style="color:var(--danger)">' + esc(e.message) + '</span>'; });
      return false;
    }
    return mod;
  }
})();
