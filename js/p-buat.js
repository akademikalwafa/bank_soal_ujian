// ikon dinamis: ic('stamp') ic('pencil-line') ic('wand-sparkles') ic('file') ic('columns-2') ic('heading') ic('text')
/* Buat Soal — 3 cara: (1) Otomatis: unggah Word/PDF berantakan → dirapikan, (2) Manual: ketik soal sendiri, (3) Kop & identitas saja: PDF/gambar jadi tanpa mengubah isi.
   Semua diproses di browser; berkas dosen tidak diunggah ke server. */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D, Acts = UK.Acts;
  var B = {
    mode: 'auto', jenis: 'UTS', jid: '', manual: {}, arab: null, kopOn: true, kopStyle: 'auto', model: null, file: null, res: null, edited: false, busy: false, opts: null, integ: null, pv: 0, kops: null, err: '',
    flt: { prodi: '', smt: '', kelas: '', q: '', tugas: true }, items: [], src: null, ko: { mode: 'skala', dy: 0, dx: 0, cover: 0, gap: 2, mb: 8, mt: 10, ml: 15, mr: 15 }, kpv: 0, kBusy: false
  };
  var TUGAS_DEF = 'tugas, take home, takehome, تكليف, واجب';

  function row() { return (D.jadwal || []).filter(function (r) { return r.ID === B.jid; })[0] || null; }
  function isArab() { var r = row(); return B.arab == null ? !!(r && UK.isArab(r.KELAS)) : B.arab; }
  function basePreset() { return Object.assign({ kolom: 2, font: 11, spasi: 1.15, margin: 15, gaya: 'a.', target: 4, renumber: true }, UK.jsonSetting('PRESET_RAPI', {})); }
  function presetOpts() {
    var o = Object.assign(basePreset(), B.opts || {});
    if (B.mode === 'manual' && !(B.opts && 'auto' in B.opts)) o.auto = false;
    return o;
  }
  /* ---- filter mata kuliah ---- */
  function tugasWords() { return String(UK.jsonSetting('PRESET_RAPI', {}).tugasKata || TUGAS_DEF).split(/[,;\n]/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function isTugas(r) { var w = tugasWords(), t = [r.MATA_KULIAH, r.MATKUL_ARAB, r.WAKTU, r.HARI, r.KELAS].join(' | ').toLowerCase(); return w.some(function (k) { return t.indexOf(k) > -1; }); }
  function uniq(a) { var m = {}; return a.filter(function (x) { return x !== '' && x != null && !m[x] && (m[x] = 1); }); }
  function jadList() {
    var f = B.flt, all = (D.jadwal || []).filter(function (x) { return x.ID; }), hidden = 0;
    var list = all.filter(function (r) {
      if (r.ID === B.jid) return true;
      if (f.prodi && r.PRODI !== f.prodi) return false; if (f.smt && String(r.SMT) !== f.smt) return false; if (f.kelas && r.KELAS !== f.kelas) return false;
      if (f.q && [r.MATA_KULIAH, r.DOSEN_1, r.MATKUL_ARAB].join(' ').toLowerCase().indexOf(f.q.toLowerCase()) < 0) return false;
      if (isTugas(r)) { hidden++; return !f.tugas; }
      return true;
    });
    list.sort(function (a, b) { return String(a.PRODI).localeCompare(b.PRODI) || (+a.SMT || 0) - (+b.SMT || 0) || String(a.MATA_KULIAH).localeCompare(b.MATA_KULIAH) || String(a.KELAS).localeCompare(b.KELAS); });
    return { list: list, hidden: hidden, total: all.length, all: all };
  }
  function jidOptions(L) {
    return '<option value="">— isi manual —</option>' + L.list.map(function (x) { return '<option value="' + esc(x.ID) + '"' + (x.ID === B.jid ? ' selected' : '') + '>' + esc((x.PRODI || '?') + (x.SMT ? ' · Smt ' + x.SMT : '') + ' · ' + x.MATA_KULIAH + (x.KELAS ? ' · ' + x.KELAS : '')) + '</option>'; }).join('');
  }

  /* ---- identitas / meta ---- */
  function digCfg() {
    var c = UK.jsonSetting('KOPCFG', {}), d = c.dig && c.dig.on !== false ? c.dig : null;
    if (!B.kopOn || B.kopStyle === 'img') return null;
    if (d) return Object.assign({}, window.Rapi ? window.Rapi.DEFAULT_DIG : {}, d);
    if (B.mode === 'kop' && !(B.kops && (B.kops.UTS || B.kops.UAS)) && window.Rapi) return window.Rapi.DEFAULT_DIG;
    return null;
  }
  function meta() {
    var r = row() || {}, m = B.manual, ar = isArab(), per = UK.periode(), dig = digCfg();
    var kopKey = B.jenis + (ar ? '_AR' : '');
    var iso = r['TGL_' + B.jenis], tg;
    if (m.hari || m.tanggal) tg = { hari: m.hari || (ar && r.HARI_ARAB) || r.HARI || '', tanggal: m.tanggal || '' };
    else if (UK.tglParts(iso)) tg = { hari: '', tanggal: UK.fmtTgl(iso, ar) };
    else tg = { hari: (ar && r.HARI_ARAB) || r.HARI || '', tanggal: '' };
    return {
      jenis: B.jenis, ta: per.ta + ' ' + per.smt, per: per, dig: dig, logo: dig && B.kops ? (B.kops.LOGO || '') : '',
      kop: !dig && B.kopOn && B.kops ? (B.kops[kopKey] || B.kops[B.jenis] || '') : '',
      mk: m.mk || (ar && r.MATKUL_ARAB) || r.MATA_KULIAH || '', dosen: m.dosen || (ar && r.DOSEN_ARAB) || r.DOSEN_1 || '',
      kelas: m.kelas || r.KELAS || '', smtNo: String(m.smt || r.SMT || '').replace(/\D+/g, '') || '', prodi: r.PRODI || m.prodi || '',
      smt: (m.smt || r.SMT) ? (ar ? 'الفصل ' : 'Smt ') + (m.smt || r.SMT) : '',
      hari: tg.hari, tanggal: tg.tanggal, waktu: m.waktu || (ar && r.WAKTU_ARAB) || r.WAKTU || '',
      sifat: m.sifat || (dig && dig.sifat) || 'Tutup Buku'
    };
  }
  function fname() { var m = meta(); return (B.jenis + '-' + (m.mk || 'Soal') + '-' + (m.kelas || '')).replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim().replace(/ $/, '') || ('Soal-' + B.jenis); }

  UK.page({
    id: 'buat', deps: ['jadwal', 'pengaturan'], keep: true,
    render: function (el) { draw(el); kopsLoad(); },
    onShow: function (el) { if (!B.kops) kopsLoad(); }
  });

  function kopsLoad() {
    var p = UK.kopData ? Promise.resolve() : UK.loadScript('js/p-pengaturan.js');
    p.then(function () { return UK.kopData(); }).then(function (k) { B.kops = k; if (B.res || B.src) relayout(); }).catch(function () { });
  }
  function root() { return UK.$('.page[data-page="buat"]'); }
  var TIPE = { q: 'Soal', h: 'Judul bagian', p: 'Paragraf / petunjuk' };

  function manualEditor() {
    if (!B.items.length) B.items.push({ k: 'q', stem: '', opts: ['', '', '', ''] });
    var n = 0;
    return '<div class="card"><div class="row wrap"><h3>2 · Isi soal</h3><span class="sp"></span><button class="btn sec sm" data-act="bPasteM">' + ic('clipboard-type', 'sm') + 'Tempel banyak soal</button></div><p class="muted small mt8">Ketik langsung. Teks Arab otomatis berarah kanan-ke-kiri. Nomor dibuat otomatis. Pilihan dikosongkan = soal esai/isian.</p><div class="col mt8" style="gap:10px">' +
      B.items.map(function (it, i) {
        if (it.k === 'q') n++;
        var head = '<div class="row" style="gap:6px"><b class="small">' + (it.k === 'q' ? 'Soal ' + n : TIPE[it.k]) + '</b><span class="sp"></span><button class="btn ghost icon sm" data-act="bUp" data-i="' + i + '" title="Naikkan"' + (i ? '' : ' disabled') + '>' + ic('chevron-up', 'sm') + '</button><button class="btn ghost icon sm" data-act="bDn" data-i="' + i + '" title="Turunkan"' + (i < B.items.length - 1 ? '' : ' disabled') + '>' + ic('chevron-down', 'sm') + '</button><button class="btn ghost icon sm" data-act="bDel" data-i="' + i + '" title="Hapus">' + ic('trash-2', 'sm') + '</button></div>';
        var body = '<textarea class="in" dir="auto" rows="' + (it.k === 'q' ? 2 : 2) + '" data-in="bIt" data-i="' + i + '" data-f="stem" placeholder="' + (it.k === 'q' ? 'Tulis pertanyaan…' : it.k === 'h' ? 'mis. A. Pilihlah jawaban yang paling tepat!' : 'Tulis teks…') + '" style="width:100%;resize:vertical">' + esc(it.stem) + '</textarea>';
        if (it.k === 'q') body += '<div class="col mt8" style="gap:6px">' + it.opts.map(function (o, j) { return '<div class="row" style="gap:6px"><span class="small b" style="width:22px;text-align:center">' + String.fromCharCode(97 + j) + '.</span><input class="in" dir="auto" data-in="bIt" data-i="' + i + '" data-f="opt" data-j="' + j + '" value="' + esc(o) + '" placeholder="Pilihan ' + String.fromCharCode(97 + j) + '"><button class="btn ghost icon sm" data-act="bOptDel" data-i="' + i + '" data-j="' + j + '" title="Hapus pilihan">' + ic('x', 'sm') + '</button></div>'; }).join('') + '<div><button class="btn ghost sm" data-act="bOptAdd" data-i="' + i + '">' + ic('plus', 'sm') + 'Tambah pilihan</button></div></div>';
        return '<div style="border:1px solid var(--border);border-radius:10px;padding:10px;background:#fff">' + head + body + '</div>';
      }).join('') + '</div><div class="row wrap mt16"><button class="btn" data-act="bAdd" data-k="q">' + ic('plus') + 'Soal</button><button class="btn sec" data-act="bAdd" data-k="h">' + ic('heading', 'sm') + 'Judul bagian</button><button class="btn sec" data-act="bAdd" data-k="p">' + ic('text', 'sm') + 'Paragraf</button></div></div>';
  }

  function numF(f, lab, o, ph, step) { return '<label class="f">' + lab + '<input class="in" type="number" step="' + (step || 1) + '" data-ch="bO" data-f="' + f + '" value="' + (o[f] == null ? '' : o[f]) + '" placeholder="' + (ph == null ? '' : ph) + '"></label>'; }
  function sel2(f, lab, o, list) { return '<label class="f">' + lab + '<select class="in" data-ch="bO" data-f="' + f + '">' + list.map(function (x) { return '<option value="' + x[0] + '"' + (String(o[f] == null ? list[0][0] : o[f]) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; }

  function sheetCard(o) {
    var ready = B.mode === 'manual' || B.model;
    if (!ready) return '';
    return '<div class="card"><h3>' + (B.mode === 'manual' ? '3' : '3') + ' · Pengaturan lembar</h3>' +
      '<div class="row mt8" style="gap:8px"><span class="chip' + (o.kolom == 1 ? ' on' : '') + '" data-act="bKol" data-v="1">' + ic('file', 'sm') + '1 kertas penuh</span><span class="chip' + (o.kolom == 2 ? ' on' : '') + '" data-act="bKol" data-v="2">' + ic('columns-2', 'sm') + '1 kertas dibagi 2</span></div>' +
      '<div class="grid g2 mt16"><label class="f">Ukuran huruf isi (pt)<input class="in" type="number" min="8" max="16" step="0.5" data-ch="bO" data-f="font" value="' + o.font + '"></label>' +
      '<label class="f">Target halaman<input class="in" type="number" min="1" max="12" data-in="bOn" data-f="target" value="' + o.target + '"></label>' +
      sel2('fontFamily', 'Jenis huruf isi', o, [['serif', 'Serif — Caladea (mirip Cambria)'], ['sans', 'Sans — Plus Jakarta Sans']]) +
      '<label class="f">Gaya pilihan<select class="in" data-ch="bO" data-f="gaya">' + ['a.', 'a)', 'A.', 'A)'].map(function (v) { return '<option' + (o.gaya === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="row mt8" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bRen"' + (o.renumber ? ' checked' : '') + '><i></i></span><span class="small">Nomori ulang berurutan</span></label>' +
      '<details class="mt16"><summary class="b small" style="cursor:pointer">Lanjutan: font, ukuran, lebar &amp; posisi tab</summary><div class="grid g2 mt8">' +
      sel2('spasi', 'Spasi baris', o, [[1, '1,0 (rapat)'], [1.05, '1,05'], [1.1, '1,1'], [1.15, '1,15'], [1.25, '1,25'], [1.4, '1,4 (longgar)']]) +
      numF('qgap', 'Jarak antar soal (pt)', o, 'otomatis', 0.5) + numF('mt', 'Margin atas (mm)', o, o.margin) + numF('mb', 'Margin bawah (mm)', o, o.margin) + numF('ml', 'Margin kiri (mm)', o, o.margin) + numF('mr', 'Margin kanan (mm)', o, o.margin) +
      numF('gapCol', 'Jarak antar kolom (px)', o, 22) + numF('numW', 'Lebar kolom nomor (mm)', o, 'otomatis', 0.5) + numF('optIn', 'Posisi tab / inden pilihan (mm)', o, 'otomatis', 0.5) +
      sel2('optCols', 'Susunan pilihan', o, [['auto', 'Otomatis'], [1, '1 kolom (ke bawah)'], [2, '2 kolom'], [4, '4 kolom (sejajar)']]) + sel2('align', 'Rata teks', o, [['justify', 'Rata kiri-kanan'], ['left', 'Rata kiri']]) +
      numF('kopScale', 'Lebar gambar kop (%)', o, 100) + '</div>' +
      '<label class="row mt8" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bO" data-f="auto"' + (o.auto === false ? '' : ' checked') + '><i></i></span><span class="small">Perkecil otomatis bila belum muat (font tidak di bawah 10 pt)</span></label>' +
      '<div class="small muted mt8">Kolom kosong = pakai nilai standar. Ukuran kop digital diatur di Pengaturan → Kop Surat.</div>' +
      '<div class="row wrap mt8"><button class="btn sec sm" data-act="bSavePre">' + ic('save', 'sm') + 'Simpan sebagai preset</button><button class="btn ghost sm" data-act="bResetO">Kembalikan standar</button></div></details>' +
      (B.mode === 'auto' ? '<div class="row mt16"><button class="btn" data-act="bRe">' + ic('wand-sparkles') + 'Rapikan ulang</button><button class="btn ghost" disabled title="Segera hadir">' + ic('sparkles') + 'Bantuan AI <span class="badge b-neu">segera</span></button></div>' : '') + '</div>';
  }

  function kopCard() {
    var k = B.ko;
    function nf(f, lab, st) { return '<label class="f">' + lab + '<input class="in" type="number" step="' + (st || 1) + '" data-ch="bK" data-f="' + f + '" value="' + k[f] + '"></label>'; }
    return '<div class="card"><h3>3 · Penempatan kop</h3>' +
      '<div class="col mt8" style="gap:8px"><label class="row" style="gap:8px;cursor:pointer;align-items:flex-start"><input type="radio" name="kmode" class="ck" data-ch="bK" data-f="mode" value="skala"' + (k.mode === 'skala' ? ' checked' : '') + ' style="margin-top:3px"><span class="small"><b>Kecilkan isi halaman 1</b> agar muat di bawah kop (disarankan, tidak ada yang tertutup)</span></label>' +
      '<label class="row" style="gap:8px;cursor:pointer;align-items:flex-start"><input type="radio" name="kmode" class="ck" data-ch="bK" data-f="mode" value="timpa"' + (k.mode === 'timpa' ? ' checked' : '') + ' style="margin-top:3px"><span class="small"><b>Tutup bagian atas</b> halaman asli (hanya bila bagian atasnya kosong atau berisi kop lama)</span></label></div>' +
      '<div class="grid g2 mt16">' + nf('mt', 'Margin atas kop (mm)') + nf('ml', 'Margin kiri kop (mm)') + nf('mr', 'Margin kanan kop (mm)') + nf('gap', 'Jarak bawah kop (mm)', 0.5) + nf('dy', 'Geser isi ke bawah (mm)', 0.5) + nf('dx', 'Geser isi ke kanan (mm)', 0.5) + (k.mode === 'timpa' ? nf('cover', 'Tambah area tertutup (mm)', 0.5) : nf('mb', 'Margin bawah isi (mm)', 0.5)) + '</div>' +
      '<div class="small muted mt8">Isi soal asli disisipkan apa adanya (teks PDF tetap bisa diseleksi). Hanya halaman 1 yang diberi kop &amp; identitas.</div></div>';
  }

  function draw(el) {
    el = el || root(); var ar = isArab(), r = row(), o = presetOpts(), L = jadList(), cfg = UK.jsonSetting('KOPCFG', {}), manual = B.mode === 'manual', kopm = B.mode === 'kop';
    var step = !B.model ? (B.jid || B.manual.mk ? 2 : 1) : (B.res ? 4 : 3);
    function st(n, t) { return '<div class="s ' + (n < step ? 'dn' : n === step ? 'on' : '') + '"><span class="no">' + (n < step ? ic('check', 'sm') : n) + '</span><span>' + t + '</span></div>'; }
    var sub = { auto: 'Unggah soal dosen (Word/PDF) yang belum rapi → otomatis jadi lembar ujian A4 yang ringkas &amp; siap cetak.', manual: 'Ketik soal sendiri, lalu susun di 1 kertas penuh atau 1 kertas dibagi 2 dengan kop &amp; identitas otomatis.', kop: 'Sudah punya soal jadi (PDF/gambar)? Cukup pasang kop &amp; identitas lembar ujian — isi soal tidak diubah.' }[B.mode];
    var flt = B.flt, prodis = uniq(L.all.map(function (x) { return x.PRODI; })).sort(), smts = uniq(L.all.map(function (x) { return String(x.SMT || ''); })).sort(function (a, b) { return a - b; }), kls = uniq(L.all.map(function (x) { return x.KELAS; })).sort();
    function fsel(f, lab, vals) { return '<label class="f">' + lab + '<select class="in" data-ch="bF" data-f="' + f + '"><option value="">Semua</option>' + vals.map(function (v) { return '<option value="' + esc(v) + '"' + (flt[f] === v ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></label>'; }
    var idFields = [['mk', 'Mata kuliah'], ['dosen', 'Dosen'], ['kelas', 'Kelas'], ['smt', 'Semester (angka)'], ['hari', 'Hari'], ['tanggal', 'Tanggal'], ['waktu', 'Waktu / jam'], ['sifat', 'Sifat ujian']];
    var m0 = r ? meta() : {};
    el.innerHTML = '<div class="mb16"><h1>Buat Soal</h1><p class="muted">' + sub + ' Berkas diproses di perangkat Anda dan <b>tidak diunggah</b> ke server.</p></div>' +
      '<div class="row wrap mb16" style="gap:8px">' + [['auto', 'wand-sparkles', 'Otomatis (rapikan berkas)'], ['manual', 'pencil-line', 'Susun manual'], ['kop', 'stamp', 'Kop &amp; identitas saja']].map(function (x) { return '<span class="chip' + (B.mode === x[0] ? ' on' : '') + '" data-act="bMode" data-v="' + x[0] + '" style="height:36px;padding:0 16px">' + ic(x[1], 'sm') + x[2] + '</span>'; }).join('') + '</div>' +
      (B.mode === 'auto' ? '<div class="steps mb16">' + st(1, 'Pilih ujian') + st(2, 'Unggah soal') + st(3, 'Rapikan') + st(4, 'Periksa &amp; simpan') + '</div>' : '') +
      '<div class="split split-l"><div class="col">' +
      '<div class="card"><h3>1 · Ujian</h3><div class="row mt8">' + ['UTS', 'UAS'].map(function (j) { return '<span class="chip' + (B.jenis === j ? ' on' : '') + '" data-act="bJenis" data-v="' + j + '">' + j + '</span>'; }).join('') + '</div>' +
      '<div class="grid g3 mt16">' + fsel('prodi', 'Prodi', prodis) + fsel('smt', 'Semester', smts) + fsel('kelas', 'Kelas', kls) + '</div>' +
      '<label class="f mt8">Cari mata kuliah / dosen<input class="in" data-in="bFq" value="' + esc(flt.q) + '" placeholder="Ketik untuk menyaring…"></label>' +
      '<div class="row mt8" style="gap:10px"><label class="row" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bTg"' + (flt.tugas ? ' checked' : '') + '><i></i></span><span class="small">Sembunyikan mata kuliah <b>tugas</b></span></label><span class="sp"></span><span class="small muted" id="bCnt"></span></div>' +
      '<details class="mt8"><summary class="small muted" style="cursor:pointer">Atur kata penanda tugas</summary><div class="row mt8" style="gap:8px"><input class="in" id="bTgW" value="' + esc(tugasWords().join(', ')) + '"><button class="btn sec sm" data-act="bTgSave">Simpan</button></div><div class="small muted mt8">Mata kuliah yang namanya, kelasnya, harinya atau waktunya memuat salah satu kata ini disembunyikan dari daftar. Pisahkan dengan koma.</div></details>' +
      '<label class="f mt16">Jadwal / mata kuliah<select class="in" id="bJidSel" data-ch="bJid">' + jidOptions(L) + '</select></label>' +
      '<details class="mt8"' + (!B.jid ? ' open' : '') + '><summary class="small b" style="cursor:pointer">' + (B.jid ? 'Ubah identitas lembar (opsional)' : 'Identitas lembar') + '</summary><div class="grid g2 mt8">' + idFields.map(function (f) { return '<label class="f">' + f[1] + '<input class="in" data-in="bMan" data-f="' + f[0] + '" value="' + esc(B.manual[f[0]] || '') + '" placeholder="' + esc(r ? (m0[f[0]] || '') : (f[0] === 'sifat' ? 'Tutup Buku' : '')) + '"></label>'; }).join('') + '</div>' + (B.jid ? '<div class="small muted mt8">Kolom kosong memakai data jadwal.</div>' : '') + '</details>' +
      '<div class="row mt16" style="gap:10px"><label class="row" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bArab"' + (ar ? ' checked' : '') + '><i></i></span><span class="small"><b>Mode Arab</b> — kop &amp; identitas berbahasa Arab, arah kanan-ke-kiri' + (r && UK.isArab(r.KELAS) && B.arab == null ? ' <span class="muted">(otomatis: kelas Ma\'had)</span>' : '') + '</span></label></div>' +
      '<div class="row mt8" style="gap:10px"><label class="row" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="bKop"' + (B.kopOn ? ' checked' : '') + '><i></i></span><span class="small">Pasang kop surat' + (B.kopOn && !digCfg() && B.kops && !meta().kop ? ' <span style="color:var(--warn)">— kop belum diatur (Pengaturan → Kop Surat)</span>' : '') + '</span></label></div>' +
      (cfg.dig && cfg.dig.on !== false ? '<label class="f mt8">Gaya kop<select class="in" data-ch="bKs"><option value="auto"' + (B.kopStyle !== 'img' ? ' selected' : '') + '>Kop digital (logo + identitas rapi)</option><option value="img"' + (B.kopStyle === 'img' ? ' selected' : '') + '>Gambar kop yang diunggah</option></select></label>' : '') + '</div>' +
      (manual ? manualEditor() :
        '<div class="card"><h3>2 · Berkas soal' + (kopm ? ' (PDF / gambar)' : '') + '</h3><div class="dz mt8" id="bDz" data-act="bPick"><div>' + ic('file-up', 'lg') + '</div><div class="b">Tarik berkas ke sini atau klik</div><div class="small muted">' + (kopm ? 'PDF, PNG, atau JPG' : 'Word (.docx) atau PDF') + '</div></div><input type="file" id="bFile" accept="' + (kopm ? '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg' : '.docx,.pdf,application/pdf') + '" hidden data-ch="bFile">' +
        ((kopm ? B.src : B.file) ? '<div class="row mt8 small">' + ic('file-text', 'sm') + '<b>' + esc((kopm ? B.src : B.file).name) + '</b><span class="muted">' + UK.fsize((kopm ? B.src : B.file).size) + (kopm && B.src && B.src.n ? ' · ' + B.src.n + ' halaman' : '') + '</span></div>' : '') +
        (kopm ? '<div class="small muted mt8">Untuk file Word, simpan dulu sebagai PDF (Word → Simpan sebagai → PDF), atau pakai mode Otomatis.</div>' : '<div class="small muted mt8">atau</div><button class="btn sec sm mt8" data-act="bPaste">' + ic('clipboard-type', 'sm') + 'Tempel teks soal</button>') +
        (B.err ? '<div class="alert err mt8">' + ic('circle-x') + '<div>' + esc(B.err) + '</div></div>' : '') + (B.busy ? '<div class="mt8 small"><span class="spin"></span> Membaca &amp; merapikan…</div>' : '') + '</div>') +
      (kopm ? (B.src ? kopCard() : '') : sheetCard(o)) +
      '</div><div class="col" id="bRight">' + ((B.res && !kopm) || (kopm && B.src) ? '' : '<div class="card">' + UK.empty(kopm ? 'stamp' : 'wand-sparkles', 'Hasil akan tampil di sini', kopm ? 'Pilih ujian, unggah PDF/gambar soal, lalu kop &amp; identitas terpasang di halaman 1.' : manual ? 'Ketik soal di kiri, lembar tersusun otomatis.' : 'Pilih ujian, unggah berkas soal, lalu lembar rapi muncul otomatis.') + '</div>') + '</div></div>';
    cnt();
    if (kopm) { if (B.src) drawKop(); } else if (B.res) drawRight();
    var dz = UK.$('#bDz', el); if (dz) {
      ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); }); });
      dz.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) pickFile(f); });
    }
    UK.paint(el);
  }
  function cnt() { var c = UK.$('#bCnt'); if (!c) return; var L = jadList(); c.textContent = L.list.length + ' dari ' + L.total + ' mata kuliah' + (B.flt.tugas && L.hidden ? ' · ' + L.hidden + ' tugas disembunyikan' : ''); }
  function refreshSel() { var s = UK.$('#bJidSel'); if (s) s.innerHTML = jidOptions(jadList()); cnt(); }

  /* ---- pemeriksaan & panel kanan (mode auto/manual) ---- */
  function chk() {
    var i = B.integ, q = (B.model.blocks || []).filter(function (b) { return b.t === 'q'; }), noopt = q.filter(function (b) { return !b.opts.length; }).length, r = B.res, items = [], t = presetOpts().target;
    items.push([r.muat ? 'ok' : 'warn', r.muat ? 'Muat ' + r.jumlah + ' halaman (target ≤ ' + t + ')' : 'Menjadi ' + r.jumlah + ' halaman — melebihi target ' + t + '. Coba 2 kolom, perkecil font/margin, atau naikkan target.']);
    if (i) items.push([i.persen >= 99.5 ? 'ok' : 'warn', 'Keutuhan teks ' + i.persen + '% (' + i.hilang + ' kata tidak ditemukan di hasil' + (i.contohHilang.length ? ': ' + i.contohHilang.slice(0, 6).join(', ') : '') + ')']);
    items.push([q.length ? 'ok' : 'warn', q.length + ' soal' + (B.mode === 'auto' ? ' terdeteksi' : '') + (noopt ? ', ' + noopt + ' tanpa pilihan (esai/isian)' : '') + '.']);
    if (B.model.src === 'pdf' && B.model.rawText && /[\u0600-\u06FF]/.test(B.model.rawText)) items.push(['warn', 'Teks Arab dari PDF kadang tidak sempurna. Periksa pratinjau — bagian yang salah bisa diketik langsung (klik teks).']);
    if (!B.model.blocks.length) items.push(['err', 'Belum ada soal.']);
    return items;
  }
  function pvBox(inner) { return '<div id="bPv" class="mt8" style="background:var(--canvas);border-radius:8px;padding:10px;overflow:hidden">' + (inner || '') + '</div>'; }
  function drawRight() {
    var box = UK.$('#bRight'); if (!box) return; var r = B.res, pages = r.pages, items = chk(), auto = B.mode === 'auto';
    B.pv = Math.min(B.pv, pages.length - 1);
    box.innerHTML = '<div class="card"><div class="row"><h3>Periksa hasil</h3><span class="sp"></span>' + UK.badge(r.jumlah + ' halaman', r.muat ? 'ok' : 'warn') + '</div><div class="col mt8" style="gap:6px">' + items.map(function (x) { return '<div class="alert ' + x[0] + '" style="padding:8px 12px">' + ic(x[0] === 'ok' ? 'circle-check' : x[0] === 'err' ? 'circle-x' : 'triangle-alert') + '<div class="small">' + esc(x[1]) + '</div></div>'; }).join('') + '</div></div>' +
      '<div class="card"><div class="row wrap"><h3>Pratinjau</h3>' + (auto ? '<span class="small muted">Klik teks untuk memperbaiki langsung</span>' : '') + '<span class="sp"></span><button class="btn ghost icon sm" data-act="bPv" data-d="-1"' + (B.pv ? '' : ' disabled') + '>' + ic('chevron-left') + '</button><span class="small">Hal. ' + (B.pv + 1) + ' / ' + pages.length + '</span><button class="btn ghost icon sm" data-act="bPv" data-d="1"' + (B.pv < pages.length - 1 ? '' : ' disabled') + '>' + ic('chevron-right') + '</button></div>' + pvBox() + (B.edited ? '<div class="alert warn mt8">' + ic('triangle-alert') + '<div class="small">Anda mengedit teks langsung. Hasil <b>PDF / Cetak / Gambar</b> memuat perubahan ini; file <b>Word (.docx)</b> dibuat dari hasil bacaan awal dan tidak memuatnya.</div></div>' : '') + '</div>' +
      '<div class="card"><h3>Keluaran</h3><div class="grid g2 mt8"><button class="btn" data-act="bExp" data-k="pdf">' + ic('file-down') + 'Unduh PDF</button><button class="btn sec" data-act="bExp" data-k="print">' + ic('printer') + 'Cetak langsung</button><button class="btn sec" data-act="bExp" data-k="docx">' + ic('file-type') + 'Unduh Word (.docx)</button><button class="btn sec" data-act="bExp" data-k="png">' + ic('image') + 'Unduh gambar (PNG)</button></div><div class="small muted mt8">PDF berupa gambar tajam 200 dpi (teks tidak bisa diseleksi). Untuk teks tajam &amp; bisa diseleksi gunakan <b>Cetak langsung</b> → “Simpan sebagai PDF”. DOCX bisa disunting di Word; tata letaknya dapat berbeda sekitar satu halaman.</div>' + saveRow() + '</div>';
    var pv = UK.$('#bPv'), sc = Math.min(1, (pv.clientWidth - 20) / 794);
    pv.innerHTML = '<div id="bPvS" style="width:' + 794 * sc + 'px;height:' + 1123 * sc + 'px;margin:0 auto;position:relative"><div style="transform:scale(' + sc + ');transform-origin:top left;position:absolute;left:0;top:0;box-shadow:0 2px 12px rgba(0,0,0,.18)"></div></div>';
    var pg = pages[B.pv]; UK.$('#bPvS > div').appendChild(pg);
    if (auto) {
      UK.$$('.pp-stem,.pp-ot,.pp-p,.pp-h,.pp-id td', pg).forEach(function (n) { n.contentEditable = 'true'; n.spellcheck = false; });
      pg.oninput = function () { if (!B.edited) { B.edited = true; drawRight2(); } };
    }
    UK.paint(box);
  }
  function saveRow() { return '<div class="row mt16" style="border-top:1px solid var(--border);padding-top:16px"><div class="grow"><div class="b">Simpan ke Bank Soal</div><div class="small muted">Arsipkan hasil rapi (PDF) agar dosen bisa mengunduhnya.</div></div><button class="btn" data-act="bSave">' + ic('library-big') + 'Simpan</button></div>'; }
  function drawRight2() { var c = UK.$$('#bRight .card')[1]; if (c && !UK.$('.alert.warn', c)) { var d = document.createElement('div'); d.className = 'alert warn mt8'; d.innerHTML = ic('triangle-alert') + '<div class="small">Anda mengedit teks langsung. Hasil <b>PDF / Cetak / Gambar</b> memuat perubahan ini; file <b>Word (.docx)</b> tidak.</div>'; c.appendChild(d); UK.paint(d); } }

  /* ---- mode kop saja ---- */
  function kopOptsForHeader() { var k = B.ko; return { arab: isArab(), mt: k.mt, ml: k.ml, mr: k.mr, margin: 15, font: 11, spasi: 1.15, fontFamily: 'serif', kopScale: 100 }; }
  function srcCanvas(n) {
    var S = B.src;
    if (S.kind === 'img') return Promise.resolve({ cv: S.cv, w: S.w, h: S.h });
    return S.pdf.getPage(n + 1).then(function (pg) {
      var v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 1.5 }), cv = document.createElement('canvas'); cv.width = Math.ceil(v.width); cv.height = Math.ceil(v.height);
      return pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise.then(function () { return { cv: cv, w: v1.width, h: v1.height }; });
    });
  }
  function drawKop() {
    var box = UK.$('#bRight'); if (!box || !B.src) return; var S = B.src, n = S.n || 1;
    B.kpv = Math.min(B.kpv, n - 1);
    box.innerHTML = '<div class="card"><div class="row wrap"><h3>Pratinjau</h3><span class="small muted">Geser/atur di panel kiri</span><span class="sp"></span><button class="btn ghost icon sm" data-act="bKpv" data-d="-1"' + (B.kpv ? '' : ' disabled') + '>' + ic('chevron-left') + '</button><span class="small">Hal. ' + (B.kpv + 1) + ' / ' + n + '</span><button class="btn ghost icon sm" data-act="bKpv" data-d="1"' + (B.kpv < n - 1 ? '' : ' disabled') + '>' + ic('chevron-right') + '</button></div>' + pvBox('<div class="small muted" style="padding:30px;text-align:center"><span class="spin"></span> Menyiapkan pratinjau…</div>') + '</div>' +
      '<div class="card"><h3>Keluaran</h3><div class="grid g2 mt8"><button class="btn" data-act="bKExp" data-k="pdf">' + ic('file-down') + 'Unduh PDF</button><button class="btn sec" data-act="bKExp" data-k="open">' + ic('printer') + 'Buka untuk cetak</button></div><div class="small muted mt8">Isi soal asli tidak diubah. Kop &amp; identitas ditempel di halaman 1, sisanya disalin apa adanya (semua halaman disesuaikan ke kertas A4).</div>' + saveRow() + '</div>';
    UK.paint(box);
    var tk = ++B.kTok;
    UK.need('rapikan').then(function () { return Promise.all([window.Rapi.headerBlock(meta(), kopOptsForHeader()), srcCanvas(B.kpv)]); }).then(function (r) {
      if (tk !== B.kTok) return; var blk = r[0], g = r[1], pv = UK.$('#bPv'); if (!pv) return;
      var sc = Math.min(1, (pv.clientWidth - 20) / 794), first = B.kpv === 0, geo, k = B.ko;
      if (first) geo = window.Rapi.stampGeom(g.w, g.h, blk.h, k);
      else { var b = Math.min(595.276 / g.w, 841.89 / g.h); geo = { s: b, x: (595.276 - g.w * b) / 2, yTop: (841.89 - g.h * b) / 2 }; }
      var P = 1 / 0.75, st = document.createElement('div'); st.style.cssText = 'position:relative;width:794px;height:1123px;background:#fff;transform:scale(' + sc + ');transform-origin:top left;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.18)';
      g.cv.style.cssText = 'position:absolute;left:' + geo.x * P + 'px;top:' + geo.yTop * P + 'px;width:' + g.w * geo.s * P + 'px;height:' + g.h * geo.s * P + 'px';
      var cvc = document.createElement('canvas'); cvc.width = g.cv.width; cvc.height = g.cv.height; cvc.getContext('2d').drawImage(g.cv, 0, 0); cvc.style.cssText = g.cv.style.cssText; st.appendChild(cvc);
      if (first) { var cov = document.createElement('div'); cov.style.cssText = 'position:absolute;left:0;top:0;width:794px;height:' + geo.cover * P + 'px;background:#fff'; st.appendChild(cov); blk.el.style.position = 'absolute'; blk.el.style.left = '0'; blk.el.style.top = '0'; st.appendChild(blk.el); }
      var wrap = document.createElement('div'); wrap.style.cssText = 'width:' + 794 * sc + 'px;height:' + 1123 * sc + 'px;margin:0 auto;position:relative'; wrap.appendChild(st); pv.innerHTML = ''; pv.appendChild(wrap);
    }).catch(function (e) { var pv = UK.$('#bPv'); if (pv) pv.innerHTML = '<div class="alert err">' + ic('circle-x') + '<div>' + esc(e.message || 'Gagal membuat pratinjau.') + '</div></div>'; });
  }
  B.kTok = 0;
  var liveKop = UK.debounce(function () { if (B.mode === 'kop' && B.src) drawKop(); }, 300);

  function pickFile(f) { if (B.mode === 'kop') loadKop(f); else load(f); }
  function loadKop(f) {
    B.err = ''; B.busy = true; B.src = null; draw();
    var name = (f.name || '').toLowerCase();
    f.arrayBuffer().then(function (buf) {
      if (/\.pdf$/.test(name)) return UK.need('rapikan').then(function () { return window.Rapi.pdfInfo(buf); }).then(function (pdf) { B.src = { kind: 'pdf', buf: buf, pdf: pdf, n: pdf.numPages, name: f.name, size: f.size }; });
      if (/\.(png|jpe?g)$/.test(name)) {
        var mime = /png$/.test(name) ? 'image/png' : 'image/jpeg', url = URL.createObjectURL(new Blob([buf], { type: mime }));
        return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(url); B.src = { kind: 'img', buf: buf, mime: mime, cv: cv, w: im.naturalWidth, h: im.naturalHeight, n: 1, name: f.name, size: f.size }; ok(); }; im.onerror = function () { no(new Error('Gambar tidak bisa dibaca.')); }; im.src = url; });
      }
      throw new Error(/\.docx?$/.test(name) ? 'Berkas Word tidak bisa dipasangi kop tanpa mengubah tata letaknya. Simpan sebagai PDF dulu (Word → Simpan sebagai → PDF), atau pakai mode Otomatis.' : 'Format tidak didukung. Gunakan PDF, PNG, atau JPG.');
    }).then(function () { B.busy = false; B.kpv = 0; UK.need('rapikan').then(function () { draw(); }); }).catch(function (e) { B.busy = false; B.src = null; B.err = e.message || 'Gagal membaca berkas.'; draw(); });
  }
  function kopBlob() { return UK.need('rapikan').then(function () { return window.Rapi.stamp(B.src, meta(), kopOptsForHeader(), B.ko, 200); }); }

  /* ---- tata letak (auto & manual) ---- */
  function relayout(light) {
    if (B.mode === 'kop') { liveKop(); return Promise.resolve(); }
    if (B.mode === 'manual') { return UK.need('rapikan').then(function () { B.model = window.Rapi.fromManual(B.items); if (!B.model.blocks.length) { B.res = null; if (!light) draw(); else { var b = UK.$('#bRight'); if (b) b.innerHTML = '<div class="card">' + UK.empty('pencil-line', 'Belum ada soal', 'Isi soal di kiri.') + '</div>'; } return; } return doFit(light); }); }
    if (!B.model) return Promise.resolve();
    return UK.need('rapikan').then(function () { return doFit(light); }).catch(function (e) { B.busy = false; B.err = e.message; draw(); });
  }
  function doFit(light) {
    var m = meta(), o = Object.assign({}, presetOpts(), { arab: isArab() }), had = !!B.res;
    return new Promise(function (r) { setTimeout(r, 30); }).then(function () {
      B.res = window.Rapi.fit(B.model, m, o); B.integ = B.mode === 'auto' ? window.Rapi.integrity(B.model, o) : null; B.edited = false; B.pv = light ? Math.min(B.pv, B.res.pages.length - 1) : 0; B.busy = false;
      if (light && had && UK.$('#bPv')) drawRight(); else draw();
    });
  }
  function load(file) {
    B.err = ''; B.file = file; B.busy = true; B.res = null; draw();
    UK.need('rapikan').then(function () { return window.Rapi.readFile(file); }).then(function (model) {
      B.model = model; if (!B.jid && !B.manual.mk) B.manual.mk = file.name.replace(/\.[^.]+$/, '');
      return relayout();
    }).catch(function (e) { B.busy = false; B.model = null; B.err = e.message || 'Gagal membaca berkas.'; draw(); });
  }
  var liveFit = UK.debounce(function () { relayout(true); }, 350);
  function live() { if (B.mode === 'kop') return liveKop(); if (B.mode === 'manual' ? B.items.length : B.res) { if (B.mode === 'auto' && B.edited) return; liveFit(); } }

  /* ---- aksi ---- */
  Acts.bMode = function (t) { if (B.mode === t.dataset.v) return; B.mode = t.dataset.v; B.err = ''; B.res = null; B.model = null; B.file = null; B.pv = 0; if (B.mode === 'manual') { UK.need('rapikan').then(function () { B.model = window.Rapi.fromManual(B.items); draw(); relayout(); }); } else draw(); };
  Acts.bJenis = function (t) { B.jenis = t.dataset.v; refresh(); };
  Acts.bPick = function () { UK.$('#bFile').click(); };
  UK.Chs.bFile = function (t) { var f = t.files[0]; t.value = ''; if (f) pickFile(f); };
  function refresh() { if (B.mode !== 'kop' && B.res) relayout(); else draw(); }
  UK.Chs.bJid = function (t) { B.jid = t.value; B.arab = null; refresh(); };
  UK.Chs.bF = function (t) { B.flt[t.dataset.f] = t.value; refreshSel(); };
  UK.Ins.bFq = UK.debounce(function (t) { B.flt.q = t.value; refreshSel(); }, 200);
  UK.Chs.bTg = function (t) { B.flt.tugas = t.checked; refreshSel(); };
  Acts.bTgSave = function (t) {
    var v = (UK.$('#bTgW').value || '').trim(), cur = UK.jsonSetting('PRESET_RAPI', {}); cur.tugasKata = v; t.disabled = true;
    UK.api('saveSet', { pairs: { PRESET_RAPI: JSON.stringify(cur) } }).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.setSlice('pengaturan', r.data); UK.saveBootCache(); refreshSel(); UK.toast('Kata penanda tugas disimpan.', 'ok'); });
  };
  UK.Ins.bMan = UK.debounce(function (t) { B.manual[t.dataset.f] = t.value; if (B.res || B.src) relayout(true); }, 500);
  UK.Chs.bArab = function (t) { B.arab = t.checked; refresh(); };
  UK.Chs.bKop = function (t) { B.kopOn = t.checked; refresh(); };
  UK.Chs.bKs = function (t) { B.kopStyle = t.value; refresh(); };
  var STRF = { gaya: 1, fontFamily: 1, align: 1 };
  UK.Chs.bO = function (t) {
    var f = t.dataset.f, v = t.value, o = {};
    if (t.type === 'checkbox') o[f] = t.checked; else if (v === '') o[f] = null; else if (STRF[f] || (f === 'optCols' && v === 'auto')) o[f] = v; else o[f] = isNaN(+v) ? v : +v;
    B.opts = Object.assign(B.opts || {}, o); live();
  };
  UK.Ins.bOn = function (t) { B.opts = Object.assign(B.opts || {}, { target: Math.max(1, Math.min(12, +t.value || 4)) }); live(); };
  UK.Chs.bRen = function (t) { B.opts = Object.assign(B.opts || {}, { renumber: t.checked }); live(); };
  Acts.bKol = function (t) { B.opts = Object.assign(B.opts || {}, { kolom: +t.dataset.v }); if (B.res || B.mode === 'manual') { if (B.mode === 'auto' && B.edited) return draw(); relayout(); } else draw(); };
  Acts.bResetO = function () { B.opts = { kolom: presetOpts().kolom, target: presetOpts().target }; ['font', 'spasi', 'margin', 'gaya', 'renumber'].forEach(function (k) { B.opts[k] = basePreset()[k]; }); ['mt', 'mb', 'ml', 'mr', 'gapCol', 'numW', 'optIn', 'qgap'].forEach(function (k) { B.opts[k] = null; }); B.opts.fontFamily = 'serif'; B.opts.optCols = 'auto'; B.opts.align = 'justify'; B.opts.kopScale = 100; B.opts.auto = true; B.res || B.mode === 'manual' ? relayout() : draw(); };
  Acts.bSavePre = function (t) {
    var o = presetOpts(), cur = UK.jsonSetting('PRESET_RAPI', {}), keep = ['kolom', 'font', 'spasi', 'margin', 'gaya', 'target', 'renumber', 'fontFamily', 'mt', 'mb', 'ml', 'mr', 'gapCol', 'numW', 'optIn', 'optCols', 'align', 'qgap', 'kopScale'];
    keep.forEach(function (k) { cur[k] = o[k] == null ? null : o[k]; }); t.disabled = true;
    UK.api('saveSet', { pairs: { PRESET_RAPI: JSON.stringify(cur) } }).then(function (r) { t.disabled = false; if (!r.success) return UK.err(r); UK.setSlice('pengaturan', r.data); UK.saveBootCache(); B.opts = null; UK.toast('Preset disimpan — jadi nilai awal berikutnya.', 'ok'); });
  };
  Acts.bRe = function () {
    if (B.edited && !confirm('Rapikan ulang akan membuang perbaikan teks yang Anda ketik langsung. Lanjut?')) return;
    B.busy = true; draw(); relayout();
  };
  Acts.bPv = function (t) { B.pv = Math.max(0, Math.min(B.res.pages.length - 1, B.pv + (+t.dataset.d))); drawRight(); };
  Acts.bKpv = function (t) { B.kpv = Math.max(0, Math.min(B.src.n - 1, B.kpv + (+t.dataset.d))); drawKop(); };
  UK.Chs.bK = function (t) { var f = t.dataset.f; if (t.type === 'radio') { B.ko.mode = t.value; return draw(); } B.ko[f] = +t.value || 0; liveKop(); };
  Acts.bPaste = function () {
    UK.modal({ title: 'Tempel teks soal', size: 'lg', html: '<p class="muted small mb8">Tempel dari Word/Chat. Satu soal per nomor; pilihan a. b. c. d. di baris berikutnya.</p><textarea class="in" id="bTx" rows="14" dir="auto" style="width:100%;font-family:inherit"></textarea>', actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Rapikan', fn: function (m) { var v = UK.$('#bTx', m.el).value.trim(); if (!v) { UK.toast('Teks masih kosong.', 'warn'); return false; } B.file = null; B.err = ''; B.busy = true; UK.need('rapikan').then(function () { B.model = window.Rapi.fromText(v); B.model.rawText = v.replace(/\s+/g, ' '); B.model.src = 'txt'; if (!B.jid && !B.manual.mk) B.manual.mk = 'Soal'; return relayout(); }); draw(); } }] });
  };

  /* ---- editor manual ---- */
  function addItem(k) { B.items.push(k === 'q' ? { k: 'q', stem: '', opts: ['', '', '', ''] } : { k: k, stem: '' }); }
  Acts.bAdd = function (t) { addItem(t.dataset.k); draw(); var ta = UK.$$('textarea[data-in="bIt"]'); if (ta.length) ta[ta.length - 1].focus(); };
  Acts.bDel = function (t) { B.items.splice(+t.dataset.i, 1); draw(); relayout(); };
  Acts.bUp = function (t) { var i = +t.dataset.i, a = B.items; if (i > 0) { var x = a[i]; a[i] = a[i - 1]; a[i - 1] = x; draw(); relayout(); } };
  Acts.bDn = function (t) { var i = +t.dataset.i, a = B.items; if (i < a.length - 1) { var x = a[i]; a[i] = a[i + 1]; a[i + 1] = x; draw(); relayout(); } };
  Acts.bOptAdd = function (t) { var it = B.items[+t.dataset.i]; if (it.opts.length < 8) { it.opts.push(''); draw(); } };
  Acts.bOptDel = function (t) { var it = B.items[+t.dataset.i]; it.opts.splice(+t.dataset.j, 1); draw(); relayout(); };
  var liveMan = UK.debounce(function () { relayout(true); }, 600);
  UK.Ins.bIt = function (t) { var it = B.items[+t.dataset.i]; if (!it) return; if (t.dataset.f === 'stem') it.stem = t.value; else it.opts[+t.dataset.j] = t.value; liveMan(); };
  Acts.bPasteM = function () {
    UK.modal({ title: 'Tempel banyak soal', size: 'lg', html: '<p class="muted small mb8">Tempel dari Word/Chat. Satu soal per nomor; pilihan a. b. c. d. di baris berikutnya. Hasilnya masuk ke editor sehingga bisa diubah satu per satu.</p><textarea class="in" id="bTx" rows="14" dir="auto" style="width:100%;font-family:inherit"></textarea>', actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Masukkan', fn: function (m) {
      var v = UK.$('#bTx', m.el).value.trim(); if (!v) { UK.toast('Teks masih kosong.', 'warn'); return false; }
      UK.need('rapikan').then(function () {
        var mod = window.Rapi.fromText(v), P = window.Rapi.plain; if (B.items.length === 1 && !B.items[0].stem && !B.items[0].opts.filter(Boolean).length) B.items = [];
        mod.blocks.forEach(function (b) { if (b.t === 'q') B.items.push({ k: 'q', stem: P(b.stem), opts: b.opts.map(function (x) { return P(x.html); }) }); else if (b.t === 'h') B.items.push({ k: 'h', stem: P(b.html) }); else if (b.t === 'p') B.items.push({ k: 'p', stem: P(b.html) }); });
        draw(); relayout();
      });
    } }] });
  };

  /* ---- keluaran ---- */
  function runBusy(btn, p) { btn.disabled = true; btn.classList.add('load'); return p.then(function (v) { btn.disabled = false; btn.classList.remove('load'); return v; }, function (e) { btn.disabled = false; btn.classList.remove('load'); UK.toast(esc(e.message || 'Gagal membuat berkas.'), 'err'); throw e; }); }
  function sharpPages() { return B.res.pages.map(function (p) { return p; }); }
  Acts.bExp = function (t) {
    var k = t.dataset.k, R = window.Rapi, name = fname(), pages = sharpPages();
    if (k === 'print') { try { R.toPrint(pages); } catch (e) { UK.toast(esc(e.message), 'err'); } return; }
    if (k === 'pdf') return runBusy(t, R.toPdf(pages, name + '.pdf', 200)).catch(function () { });
    if (k === 'png') return runBusy(t, R.toImages(pages, name, 'png', 200)).catch(function () { });
    if (k === 'docx') { var m = meta(); return runBusy(t, R.toDocx(B.model, m, Object.assign({}, presetOpts(), { arab: isArab(), font: B.res.opts.font, spasi: B.res.opts.spasi, margin: B.res.opts.margin }), name + '.docx')).catch(function () { }); }
  };
  Acts.bKExp = function (t) {
    var name = fname() + '-berkop';
    runBusy(t, kopBlob()).then(function (blob) {
      if (t.dataset.k === 'pdf') window.Rapi.download(blob, name + '.pdf');
      else { var u = URL.createObjectURL(blob), w = window.open(u, '_blank'); if (!w) UK.toast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'err'); setTimeout(function () { URL.revokeObjectURL(u); }, 120000); }
    }).catch(function () { });
  };
  Acts.bSave = function (t) {
    var r = row(), name = fname(), kopm = B.mode === 'kop';
    if (UK.S.me.role !== 'admin') return UK.toast('Hanya admin yang dapat menyimpan ke Bank Soal.', 'warn');
    runBusy(t, kopm ? kopBlob() : window.Rapi.toPdf(sharpPages(), null, 200)).then(function (blob) {
      var f = new File([blob], name + (kopm ? '-berkop' : '') + '.pdf', { type: 'application/pdf' });
      if (!UK.openBankUpload) return UK.loadScript('js/p-bank.js').then(function () { UK.openBankUpload(r ? r.PRODI : '', r ? (r.MK_ID || '') : '', [f]); });
      UK.openBankUpload(r ? r.PRODI : '', r ? (r.MK_ID || '') : '', [f]);
    }).catch(function () { });
  };
})();
