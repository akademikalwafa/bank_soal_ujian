/* Buat Soal — unggah Word/PDF berantakan → dirapikan ke lembar A4 siap cetak (semua di browser) */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D, Acts = UK.Acts;
  var B = { jenis: 'UTS', jid: '', manual: {}, arab: null, kopOn: true, model: null, file: null, res: null, edited: false, busy: false, opts: null, integ: null, pv: 0, kops: null, err: '' };

  function row() { return (D.jadwal || []).filter(function (r) { return r.ID === B.jid; })[0] || null; }
  function isArab() { var r = row(); return B.arab == null ? !!(r && UK.isArab(r.KELAS)) : B.arab; }
  function presetOpts() { return Object.assign({ kolom: 2, font: 11, spasi: 1.15, margin: 15, gaya: 'a.', target: 4, renumber: true }, UK.jsonSetting('PRESET_RAPI', {}), B.opts || {}); }
  function meta() {
    var r = row() || {}, m = B.manual, ar = isArab(), per = UK.periode();
    var kopKey = B.jenis + (ar ? '_AR' : '');
    return {
      jenis: B.jenis, ta: per.ta + ' ' + per.smt, kop: B.kopOn && B.kops ? (B.kops[kopKey] || B.kops[B.jenis] || '') : '',
      mk: (ar && r.MATKUL_ARAB) || r.MATA_KULIAH || m.mk || '', dosen: (ar && r.DOSEN_ARAB) || r.DOSEN_1 || m.dosen || '',
      kelas: r.KELAS || m.kelas || '', smt: r.SMT ? (ar ? 'الفصل ' : 'Smt ') + r.SMT : (m.smt || ''),
      hari: (ar && r.HARI_ARAB) || r.HARI || m.hari || '', waktu: (ar && r.WAKTU_ARAB) || r.WAKTU || m.waktu || ''
    };
  }
  function fname() { var m = meta(); return (B.jenis + '-' + (m.mk || 'Soal') + '-' + (m.kelas || '')).replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim().replace(/ $/, '') || ('Soal-' + B.jenis); }

  UK.page({
    id: 'buat', deps: ['jadwal', 'pengaturan'], keep: true,
    render: function (el) { draw(el); UK.kopData().then(function (k) { B.kops = k; if (B.res) relayout(); }); },
    onShow: function (el) { if (!B.kops) UK.kopData().then(function (k) { B.kops = k; }); }
  });

  function root() { return UK.$('.page[data-page="buat"]'); }
  function draw(el) {
    el = el || root(); var ar = isArab(), r = row(), o = presetOpts(), jad = (D.jadwal || []).filter(function (x) { return x.ID; });
    var step = !B.model ? (B.jid || B.manual.mk ? 2 : 1) : (B.res ? 4 : 3);
    function st(n, t) { return '<div class="s ' + (n < step ? 'dn' : n === step ? 'on' : '') + '"><span class="no">' + (n < step ? ic('check', 'sm') : n) + '</span><span>' + t + '</span></div>'; }
    el.innerHTML = '<div class="mb16"><h1>Buat Soal</h1><p class="muted">Unggah soal dosen (Word/PDF) yang belum rapi → otomatis jadi lembar ujian A4 yang ringkas &amp; siap cetak. Berkas diproses di perangkat Anda dan <b>tidak diunggah</b> ke server.</p></div>' +
      '<div class="steps mb16">' + st(1, 'Pilih ujian') + st(2, 'Unggah soal') + st(3, 'Rapikan') + st(4, 'Periksa &amp; simpan') + '</div>' +
      '<div class="split split-l"><div class="col">' +
      '<div class="card"><h3>1 · Ujian</h3><div class="row mt8">' + ['UTS', 'UAS'].map(function (j) { return '<span class="chip' + (B.jenis === j ? ' on' : '') + '" data-act="bJenis" data-v="' + j + '">' + j + '</span>'; }).join('') + '</div>' +
      '<label class="f mt16">Jadwal / mata kuliah<select class="in" data-ch="bJid"><option value="">— isi manual —</option>' + jad.map(function (x) { return '<option value="' + esc(x.ID) + '"' + (x.ID === B.jid ? ' selected' : '') + '>' + esc((x.PRODI || '?') + ' · ' + x.MATA_KULIAH + (x.KELAS ? ' · ' + x.KELAS : '')) + '</option>'; }).join('') + '</select></label>' +
      (!B.jid ? '<div class="grid g2 mt8">' + [['mk', 'Mata kuliah'], ['dosen', 'Dosen'], ['kelas', 'Kelas'], ['smt', 'Semester'], ['hari', 'Hari'], ['waktu', 'Waktu']].map(function (f) { return '<label class="f">' + f[1] + '<input class="in" data-in="bMan" data-f="' + f[0] + '" value="' + esc(B.manual[f[0]] || '') + '"></label>'; }).join('') + '</div>' : '') +
      '<div class="row mt16" style="gap:10px"><label class="row" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bArab"' + (ar ? ' checked' : '') + '><i></i></span><span class="small"><b>Mode Arab</b> — kop &amp; identitas berbahasa Arab, arah kanan-ke-kiri' + (r && UK.isArab(r.KELAS) && B.arab == null ? ' <span class="muted">(otomatis: kelas Ma\'had)</span>' : '') + '</span></label></div>' +
      '<div class="row mt8" style="gap:10px"><label class="row" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bKop"' + (B.kopOn ? ' checked' : '') + '><i></i></span><span class="small">Pasang kop surat' + (B.kopOn && B.kops && !meta().kop ? ' <span style="color:var(--warn)">— kop belum diunggah (Pengaturan → Kop Surat)</span>' : '') + '</span></label></div></div>' +
      '<div class="card"><h3>2 · Berkas soal</h3><div class="dz mt8" id="bDz" data-act="bPick"><div>' + ic('file-up', 'lg') + '</div><div class="b">Tarik berkas ke sini atau klik</div><div class="small muted">Word (.docx) atau PDF</div></div><input type="file" id="bFile" accept=".docx,.pdf,application/pdf" hidden data-ch="bFile">' +
      (B.file ? '<div class="row mt8 small">' + ic('file-text', 'sm') + '<b>' + esc(B.file.name) + '</b><span class="muted">' + UK.fsize(B.file.size) + '</span></div>' : '') +
      '<div class="small muted mt8">atau</div><button class="btn sec sm mt8" data-act="bPaste">' + ic('clipboard-type', 'sm') + 'Tempel teks soal</button>' + (B.err ? '<div class="alert err mt8">' + ic('circle-x') + '<div>' + esc(B.err) + '</div></div>' : '') + (B.busy ? '<div class="mt8 small"><span class="spin"></span> Membaca &amp; merapikan…</div>' : '') + '</div>' +
      (B.model ? '<div class="card"><h3>3 · Pengaturan lembar</h3><div class="grid g2 mt8"><label class="f">Kolom<select class="in" data-ch="bO" data-f="kolom"><option value="1"' + (o.kolom == 1 ? ' selected' : '') + '>1 kolom</option><option value="2"' + (o.kolom == 2 ? ' selected' : '') + '>2 kolom</option></select></label><label class="f">Target halaman<input class="in" type="number" min="1" max="12" data-in="bOn" data-f="target" value="' + o.target + '"></label>' +
        '<label class="f">Font (pt)<select class="in" data-ch="bO" data-f="font">' + [10, 10.5, 11, 11.5, 12].map(function (v) { return '<option' + (o.font == v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label><label class="f">Gaya pilihan<select class="in" data-ch="bO" data-f="gaya">' + ['a.', 'a)', 'A.', 'A)'].map(function (v) { return '<option' + (o.gaya === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="row mt8" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bRen"' + (o.renumber ? ' checked' : '') + '><i></i></span><span class="small">Nomori ulang berurutan</span></label>' +
        '<div class="small muted mt8">Jika belum muat, font/spasi/margin diperkecil otomatis (font tidak di bawah 10 pt).</div><div class="row mt16"><button class="btn" data-act="bRe">' + ic('wand-sparkles') + 'Rapikan ulang</button><button class="btn ghost" disabled title="Segera hadir">' + ic('sparkles') + 'Bantuan AI <span class="badge b-neu">segera</span></button></div></div>' : '') +
      '</div><div class="col" id="bRight">' + (B.res ? '' : '<div class="card">' + UK.empty('wand-sparkles', 'Hasil akan tampil di sini', 'Pilih ujian, unggah berkas soal, lalu lembar rapi muncul otomatis.') + '</div>') + '</div></div>';
    if (B.res) drawRight();
    var dz = UK.$('#bDz', el); if (dz) {
      ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
      dz.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) load(f); });
    }
    UK.paint(el);
  }

  function chk() {
    var i = B.integ, q = (B.model.blocks || []).filter(function (b) { return b.t === 'q'; }), noopt = q.filter(function (b) { return !b.opts.length; }).length, r = B.res, items = [];
    items.push([r.muat ? 'ok' : 'warn', r.muat ? 'Muat ' + r.jumlah + ' halaman (target ≤ ' + presetOpts().target + ')' : 'Menjadi ' + r.jumlah + ' halaman — melebihi target ' + presetOpts().target + '. Coba 2 kolom atau naikkan target.']);
    items.push([i.persen >= 99.5 ? 'ok' : 'warn', 'Keutuhan teks ' + i.persen + '% (' + i.hilang + ' kata tidak ditemukan di hasil' + (i.contohHilang.length ? ': ' + i.contohHilang.slice(0, 6).join(', ') : '') + ')']);
    items.push(['ok', q.length + ' soal terdeteksi' + (noopt ? ', ' + noopt + ' tanpa pilihan (esai/isian)' : '') + '.']);
    if (B.model.src === 'pdf' && B.model.rawText && /[\u0600-\u06FF]/.test(B.model.rawText)) items.push(['warn', 'Teks Arab dari PDF kadang tidak sempurna. Periksa pratinjau — bagian yang salah bisa diketik langsung (klik teks).']);
    if (!B.model.blocks.length) items.push(['err', 'Tidak ada soal terdeteksi.']);
    return items;
  }
  function drawRight() {
    var box = UK.$('#bRight'); if (!box) return; var r = B.res, pages = r.pages, items = chk();
    B.pv = Math.min(B.pv, pages.length - 1);
    box.innerHTML = '<div class="card"><div class="row"><h3>Periksa hasil</h3><span class="sp"></span>' + UK.badge(r.jumlah + ' halaman', r.muat ? 'ok' : 'warn') + '</div><div class="col mt8" style="gap:6px">' + items.map(function (x) { return '<div class="alert ' + x[0] + '" style="padding:8px 12px">' + ic(x[0] === 'ok' ? 'circle-check' : x[0] === 'err' ? 'circle-x' : 'triangle-alert') + '<div class="small">' + esc(x[1]) + '</div></div>'; }).join('') + '</div></div>' +
      '<div class="card"><div class="row wrap"><h3>Pratinjau</h3><span class="small muted">Klik teks untuk memperbaiki langsung</span><span class="sp"></span><button class="btn ghost icon sm" data-act="bPv" data-d="-1"' + (B.pv ? '' : ' disabled') + '>' + ic('chevron-left') + '</button><span class="small">Hal. ' + (B.pv + 1) + ' / ' + pages.length + '</span><button class="btn ghost icon sm" data-act="bPv" data-d="1"' + (B.pv < pages.length - 1 ? '' : ' disabled') + '>' + ic('chevron-right') + '</button></div><div id="bPv" class="mt8" style="background:var(--canvas);border-radius:8px;padding:10px;overflow:hidden"></div>' + (B.edited ? '<div class="alert warn mt8">' + ic('triangle-alert') + '<div class="small">Anda mengedit teks langsung. Hasil <b>PDF / Cetak / Gambar</b> memuat perubahan ini; file <b>Word (.docx)</b> dibuat dari hasil bacaan awal dan tidak memuatnya.</div></div>' : '') + '</div>' +
      '<div class="card"><h3>Keluaran</h3><div class="grid g2 mt8"><button class="btn" data-act="bExp" data-k="pdf">' + ic('file-down') + 'Unduh PDF</button><button class="btn sec" data-act="bExp" data-k="print">' + ic('printer') + 'Cetak langsung</button><button class="btn sec" data-act="bExp" data-k="docx">' + ic('file-type') + 'Unduh Word (.docx)</button><button class="btn sec" data-act="bExp" data-k="png">' + ic('image') + 'Unduh gambar (PNG)</button></div><div class="small muted mt8">PDF berupa gambar tajam 200 dpi (teks tidak bisa diseleksi). Untuk teks tajam &amp; bisa diseleksi gunakan <b>Cetak langsung</b> → “Simpan sebagai PDF”. DOCX bisa disunting di Word; tata letaknya dapat berbeda sekitar satu halaman.</div>' +
      '<div class="row mt16" style="border-top:1px solid var(--border);padding-top:16px"><div class="grow"><div class="b">Simpan ke Bank Soal</div><div class="small muted">Arsipkan hasil rapi (PDF) agar dosen bisa mengunduhnya.</div></div><button class="btn" data-act="bSave">' + ic('library-big') + 'Simpan</button></div></div>';
    var pv = UK.$('#bPv'), sc = Math.min(1, (pv.clientWidth - 20) / 794);
    pv.innerHTML = '<div id="bPvS" style="width:' + 794 * sc + 'px;height:' + 1123 * sc + 'px;margin:0 auto;position:relative"><div style="transform:scale(' + sc + ');transform-origin:top left;position:absolute;left:0;top:0;box-shadow:0 2px 12px rgba(0,0,0,.18)"></div></div>';
    var pg = pages[B.pv]; UK.$('#bPvS > div').appendChild(pg);
    UK.$$('.pp-stem,.pp-ot,.pp-p,.pp-h,.pp-id td', pg).forEach(function (n) { n.contentEditable = 'true'; n.spellcheck = false; });
    pg.oninput = function () { if (!B.edited) { B.edited = true; drawRight2(); } };
    UK.paint(box);
  }
  function drawRight2() { var c = UK.$$('#bRight .card')[1]; if (c && !UK.$('.alert.warn', c)) { var d = document.createElement('div'); d.className = 'alert warn mt8'; d.innerHTML = ic('triangle-alert') + '<div class="small">Anda mengedit teks langsung. Hasil <b>PDF / Cetak / Gambar</b> memuat perubahan ini; file <b>Word (.docx)</b> tidak.</div>'; c.appendChild(d); UK.paint(d); } }

  function relayout() {
    if (!B.model) return Promise.resolve();
    var m = meta(), o = Object.assign({}, presetOpts(), { arab: isArab() });
    return UK.need('rapikan').then(function () { return new Promise(function (r) { setTimeout(r, 30); }); }).then(function () {
      B.res = window.Rapi.fit(B.model, m, o); B.integ = window.Rapi.integrity(B.model, o); B.edited = false; B.pv = 0; B.busy = false; draw();
    }).catch(function (e) { B.busy = false; B.err = e.message; draw(); });
  }
  function load(file) {
    B.err = ''; B.file = file; B.busy = true; B.res = null; draw();
    UK.need('rapikan').then(function () { return window.Rapi.readFile(file); }).then(function (model) {
      B.model = model; if (!B.jid && !B.manual.mk) B.manual.mk = file.name.replace(/\.[^.]+$/, '');
      if (B.arab == null && model.rawText && (model.rawText.match(/[\u0600-\u06FF]/g) || []).length > model.rawText.length * 0.5) B.arab = null;
      return relayout();
    }).catch(function (e) { B.busy = false; B.model = null; B.err = e.message || 'Gagal membaca berkas.'; draw(); });
  }

  Acts.bJenis = function (t) { B.jenis = t.dataset.v; B.res ? relayout() : draw(); };
  Acts.bPick = function () { UK.$('#bFile').click(); };
  UK.Chs.bFile = function (t) { var f = t.files[0]; t.value = ''; if (f) load(f); };
  UK.Chs.bJid = function (t) { B.jid = t.value; B.arab = null; B.res ? relayout() : draw(); };
  UK.Ins.bMan = UK.debounce(function (t) { B.manual[t.dataset.f] = t.value; if (B.res) relayout(); }, 500);
  UK.Chs.bArab = function (t) { B.arab = t.checked; B.res ? relayout() : draw(); };
  UK.Chs.bKop = function (t) { B.kopOn = t.checked; B.res ? relayout() : draw(); };
  UK.Chs.bO = function (t) { B.opts = Object.assign(B.opts || {}, (function (o) { o[t.dataset.f] = isNaN(+t.value) || t.dataset.f === 'gaya' ? t.value : +t.value; return o; })({})); };
  UK.Ins.bOn = function (t) { B.opts = Object.assign(B.opts || {}, { target: Math.max(1, Math.min(12, +t.value || 4)) }); };
  UK.Chs.bRen = function (t) { B.opts = Object.assign(B.opts || {}, { renumber: t.checked }); };
  Acts.bRe = function () {
    if (B.edited && !confirm('Rapikan ulang akan membuang perbaikan teks yang Anda ketik langsung. Lanjut?')) return;
    B.busy = true; draw(); relayout();
  };
  Acts.bPv = function (t) { B.pv = Math.max(0, Math.min(B.res.pages.length - 1, B.pv + (+t.dataset.d))); drawRight(); };
  Acts.bPaste = function () {
    UK.modal({ title: 'Tempel teks soal', size: 'lg', html: '<p class="muted small mb8">Tempel dari Word/Chat. Satu soal per nomor; pilihan a. b. c. d. di baris berikutnya.</p><textarea class="in" id="bTx" rows="14" dir="auto" style="width:100%;font-family:inherit"></textarea>', actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Rapikan', fn: function (m) { var v = UK.$('#bTx', m.el).value.trim(); if (!v) { UK.toast('Teks masih kosong.', 'warn'); return false; } B.file = null; B.err = ''; B.busy = true; UK.need('rapikan').then(function () { B.model = window.Rapi.fromText(v); B.model.rawText = v.replace(/\s+/g, ' '); B.model.src = 'txt'; if (!B.jid && !B.manual.mk) B.manual.mk = 'Soal'; return relayout(); }); draw(); } }] });
  };

  /* ---- keluaran ---- */
  function livePages() { return B.res.pages; }
  function runBusy(btn, p) { btn.disabled = true; btn.classList.add('load'); return p.then(function (v) { btn.disabled = false; btn.classList.remove('load'); return v; }, function (e) { btn.disabled = false; btn.classList.remove('load'); UK.toast(esc(e.message || 'Gagal membuat berkas.'), 'err'); throw e; }); }
  function sharpPages() { return B.res.pages.map(function (p) { return p; }); }
  Acts.bExp = function (t) {
    var k = t.dataset.k, R = window.Rapi, name = fname(), pages = sharpPages();
    if (k === 'print') { try { R.toPrint(pages); } catch (e) { UK.toast(esc(e.message), 'err'); } return; }
    if (k === 'pdf') return runBusy(t, R.toPdf(pages, name + '.pdf', 200)).catch(function () { });
    if (k === 'png') return runBusy(t, R.toImages(pages, name, 'png', 200)).catch(function () { });
    if (k === 'docx') { var m = meta(); return runBusy(t, R.toDocx(B.model, m, Object.assign({}, presetOpts(), { arab: isArab(), font: B.res.opts.font, spasi: B.res.opts.spasi, margin: B.res.opts.margin }), name + '.docx')).catch(function () { }); }
  };
  Acts.bSave = function (t) {
    var r = row(), name = fname();
    runBusy(t, window.Rapi.toPdf(sharpPages(), null, 200)).then(function (blob) {
      var f = new File([blob], name + '.pdf', { type: 'application/pdf' });
      if (UK.S.me.role !== 'admin') return UK.toast('Hanya admin yang dapat menyimpan ke Bank Soal.', 'warn');
      if (!UK.openBankUpload) return UK.loadScript('js/p-bank.js').then(function () { UK.openBankUpload(r ? r.PRODI : '', r ? (r.MK_ID || '') : '', [f]); });
      UK.openBankUpload(r ? r.PRODI : '', r ? (r.MK_ID || '') : '', [f]);
    }).catch(function () { });
  };
})();
