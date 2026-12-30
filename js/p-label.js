/* Label Map — preset Tom & Jerry 101, tanda "sudah dicetak" (centang + warna), cetak / PDF / cetak uji */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D, Acts = UK.Acts;
  var st = { jenis: 'UTS', prodi: '', kelas: '', smt: '', q: '', hide: false, sel: {}, start: 1, guide: false, pv: 0 };
  var PRC = { ES: '#1F4FFF', HES: '#DC2626', PAI: '#15803D', IAT: '#38BDF8' };
  var PRT = { ES: '#fff', HES: '#fff', PAI: '#fff', IAT: '#0C4A6E' };

  function presets() { return UK.jsonSetting('PRESET_LABEL_DATA', {}); }
  function active() { var all = presets(), id = UK.setting('PRESET_LABEL_AKTIF', 'tj101'); return { id: id, p: all[id] || all.tj101 || Object.values(all)[0] }; }
  function printed() { var m = {}; (D.label || []).forEach(function (x) { m[x.JADWAL_ID + '|' + x.JENIS] = x; }); return m; }
  function rows() {
    var q = UK.norm(st.q), pr = printed();
    return (D.jadwal || []).filter(function (r) {
      return r.ID && (!st.prodi || r.PRODI === st.prodi) && (!st.kelas || r.KELAS === st.kelas) && (!st.smt || String(r.SMT) === st.smt) && (!q || UK.norm(r.MATA_KULIAH + r.DOSEN_1).indexOf(q) > -1) && (!st.hide || !pr[r.ID + '|' + st.jenis]);
    });
  }

  /* ---- isi label ---- */
  function labelHtml(r, p, jenis) {
    var ar = UK.isArab(r.KELAS) && (r.MATKUL_ARAB || r.DOSEN_ARAB), per = UK.periode();
    var mk = ar && r.MATKUL_ARAB ? r.MATKUL_ARAB : r.MATA_KULIAH, dsn = ar && r.DOSEN_ARAB ? r.DOSEN_ARAB : r.DOSEN_1;
    var hari = ar && r.HARI_ARAB ? r.HARI_ARAB : r.HARI, waktu = ar && r.WAKTU_ARAB ? r.WAKTU_ARAB : r.WAKTU;
    var col = PRC[r.PRODI] || '#64748b', tc = PRT[r.PRODI] || '#fff';
    var len = String(mk || '').length, k = p.h / 50, fs = (len > 60 ? 10 : len > 38 ? 12.5 : 15) * k;
    var tab = Math.min(p.w, Number(UK.setting(ar ? 'TAB_LABEL_AR' : 'TAB_LABEL_ID', 38)) || 38);
    var jn = ar ? (jenis === 'UAS' ? 'اختبار نهائي' : 'اختبار نصفي') : jenis;
    var tgl = UK.fmtTgl(r['TGL_' + jenis], ar);       // tanggal ujian dari Data Jadwal (kosong bila belum diisi)
    var meta = tgl ? [r.KELAS, [tgl, waktu].filter(Boolean).join(ar ? ' / ' : ' · ')].filter(Boolean).join(' · ') : [r.KELAS, [hari, waktu].filter(Boolean).join(ar ? ' / ' : ', ')].filter(Boolean).join(' · ');
    var cls = ar ? ' ar' : '';
    return '<div style="position:absolute;left:0;top:0;width:' + tab + 'mm;height:' + (7 * k) + 'mm;background:' + col + ';color:' + tc + ';font-weight:700;font-size:' + (10 * k) + 'pt;display:flex;align-items:center;justify-content:center;gap:2mm;border-bottom-right-radius:2mm">' + esc(r.PRODI || '—') + '<span style="font-weight:600;opacity:.9">' + esc(jn) + '</span></div>' +
      '<div style="position:absolute;inset:' + (8.5 * k) + 'mm ' + (3 * k) + 'mm ' + (2.5 * k) + 'mm ' + (3 * k) + 'mm;display:flex;flex-direction:column;justify-content:center;gap:' + (1.4 * k) + 'mm;' + (ar ? 'direction:rtl;text-align:right' : '') + '">' +
      '<div class="' + cls + '" style="font-weight:800;line-height:1.15;font-size:' + fs + 'pt;' + (ar ? 'font-weight:700;font-size:' + (fs * 1.12) + 'pt;line-height:1.4' : '') + '">' + esc(mk) + '</div>' +
      '<div class="' + cls + '" style="font-size:' + (10 * k) + 'pt;line-height:1.25">' + esc(dsn || '') + '</div>' +
      '<div style="font-size:' + (8.5 * k) + 'pt;color:#333' + '">' + esc(meta) + '</div>' +
      '<div style="font-size:' + (8 * k) + 'pt;color:#555">' + esc('Smt ' + (r.SMT || '-') + ' · ' + per.ta + ' ' + per.smt) + '</div></div>';
  }
  /** susun lembar A4 (satuan mm → sama untuk pratinjau, cetak & PDF) */
  function sheets(items, p, o) {
    o = o || {}; var perPage = p.kolom * p.baris, off = Number(UK.setting('OFFSET_ATAS', 0)) || 0, start = Math.max(1, Math.min(perPage, o.start || 1)) - 1;
    var out = [], total = items.length + start, n = Math.max(1, Math.ceil(total / perPage));
    for (var s = 0; s < n; s++) {
      var el = document.createElement('div'); el.className = 'lbsheet' + (o.guide ? ' guide' : ''); el.style.cssText = 'width:210mm;height:297mm';
      var h = '';
      for (var i = 0; i < perPage; i++) {
        var gi = s * perPage + i - start, r = p.putar ? 0 : 0;
        var col = i % p.kolom, row = Math.floor(i / p.kolom);
        var x = p.ml + col * (p.w + p.gx), y = p.mt + off + row * (p.h + p.gy);
        var inner = '';
        if (o.test) inner = '<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:9pt;color:#64748b;text-align:center">#' + (i + 1) + '<br>' + p.w + '×' + p.h + ' mm</div><div style="position:absolute;left:0;top:0;width:100%;height:100%;border:.3mm solid #1E3A5F"></div>';
        else if (gi >= 0 && gi < items.length) inner = labelHtml(items[gi], p, o.jenis);
        else continue;
        h += '<div class="lbcell" style="left:' + x + 'mm;top:' + y + 'mm;width:' + p.w + 'mm;height:' + p.h + 'mm' + (p.putar ? ';transform:rotate(180deg)' : '') + '">' + inner + '</div>';
      }
      el.innerHTML = h; out.push(el);
    }
    return out;
  }

  UK.page({
    id: 'label', deps: ['jadwal', 'label', 'pengaturan'], sig: function () { return JSON.stringify([st.jenis, st.prodi, st.kelas, st.smt, st.q, st.hide, st.start, st.guide, Object.keys(st.sel).length]); },
    render: function (el, params, first) {
      var pr = printed(), list = rows(), a = active(), p = a.p || {}, all = presets();
      var chosen = list.filter(function (r) { return st.sel[r.ID]; }), smts = {}; (D.jadwal || []).forEach(function (r) { if (r.SMT !== '') smts[r.SMT] = 1; });
      var doneN = list.filter(function (r) { return pr[r.ID + '|' + st.jenis]; }).length;
      var keepFocus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.in === 'lQ';
      el.innerHTML = '<div class="row wrap mb16"><div><h1>Label Map</h1><p class="muted">Pilih jadwal → cetak label → yang sudah dicetak otomatis ditandai <b style="color:var(--ok)">✓ hijau</b>.</p></div><span class="sp"></span><div class="row" style="gap:6px">' + ['UTS', 'UAS'].map(function (j) { return '<span class="chip' + (st.jenis === j ? ' on' : '') + '" data-act="lJenis" data-v="' + j + '">' + j + '</span>'; }).join('') + '</div></div>' +
        '<div class="split split-r"><div class="card pad0"><div class="row wrap" style="padding:14px 16px;border-bottom:1px solid var(--border)">' +
        '<input class="in" style="max-width:220px" data-in="lQ" placeholder="Cari mata kuliah / dosen…" value="' + esc(st.q) + '">' +
        sel('prodi', 'Semua prodi', UK.PRODI) + sel('kelas', 'Semua kelas', UK.KELAS) + sel('smt', 'Semua smt', Object.keys(smts).sort(function (a, b) { return a - b; })) +
        '<label class="row small" style="gap:8px;cursor:pointer"><span class="switch"><input type="checkbox" data-ch="lHide"' + (st.hide ? ' checked' : '') + '><i></i></span>Sembunyikan yang sudah dicetak</label></div>' +
        '<div class="row wrap small" style="padding:10px 16px;background:var(--bg);border-bottom:1px solid var(--border)"><button class="btn sm sec" data-act="lSelAll">Pilih semua yang belum dicetak</button><button class="btn sm ghost" data-act="lSelNone">Kosongkan</button><span class="sp"></span><span class="muted">' + list.length + ' jadwal · <b style="color:var(--ok)">' + doneN + ' sudah dicetak</b> · ' + chosen.length + ' dipilih</span></div>' +
        (list.length ? '<div class="tw" style="max-height:62vh;overflow:auto"><table class="t"><thead><tr><th style="width:40px"></th><th>Mata Kuliah</th><th>Dosen</th><th>Kelas</th><th>Jadwal</th><th>Status</th></tr></thead><tbody>' + list.map(function (r) {
          var d = pr[r.ID + '|' + st.jenis];
          return '<tr class="' + (d ? 'done' : '') + '"><td><input type="checkbox" class="ck" data-ch="lSel" data-id="' + esc(r.ID) + '"' + (st.sel[r.ID] ? ' checked' : '') + '></td><td><div class="row gap8">' + UK.prodiBadge(r.PRODI) + '<b>' + esc(r.MATA_KULIAH) + '</b></div></td><td>' + esc(r.DOSEN_1 || '—') + '</td><td>' + esc(r.KELAS || '') + '</td><td class="muted">' + esc([r.HARI, r.WAKTU].filter(Boolean).join(', ')) + '</td><td>' + (d ? '<button class="badge b-ok" style="border:0;cursor:pointer" data-act="lUnmark" data-id="' + esc(r.ID) + '" title="Klik untuk membatalkan tanda">' + ic('check', 'sm') + ' Dicetak' + (Number(d.JUMLAH_CETAK) > 1 ? ' ' + d.JUMLAH_CETAK + '×' : '') + '</button>' : '<button class="badge b-neu" style="border:0;cursor:pointer" data-act="lMark" data-id="' + esc(r.ID) + '" title="Tandai sudah dicetak">Belum</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : UK.empty('tag', (D.jadwal || []).length ? 'Tidak ada jadwal yang cocok' : 'Belum ada jadwal', 'Isi dulu di Data Jadwal.', '<a class="btn" href="#/jadwal">Buka Data Jadwal</a>')) + '</div>' +
        '<div class="col" style="position:sticky;top:calc(var(--top) + 16px)"><div class="card"><h3>Kertas stiker</h3><label class="f mt8">Preset<select class="in" data-ch="lPreset">' + Object.keys(all).map(function (k) { return '<option value="' + esc(k) + '"' + (k === a.id ? ' selected' : '') + '>' + esc(all[k].nama || k) + '</option>'; }).join('') + '</select></label><p class="small muted mt8">' + (p.w || '?') + '×' + (p.h || '?') + ' mm · ' + p.kolom + ' kolom × ' + p.baris + ' baris = ' + (p.kolom * p.baris) + ' label/lembar · margin kiri ' + p.ml + ' atas ' + p.mt + ' mm</p>' +
        '<div class="grid g2 mt8"><label class="f">Mulai dari label ke-<input class="in" type="number" min="1" max="' + (p.kolom * p.baris) + '" value="' + st.start + '" data-in="lStart"><span class="hint">untuk lembar yang sudah terpakai sebagian</span></label><label class="f">Garis bantu<span class="row" style="height:40px"><span class="switch"><input type="checkbox" data-ch="lGuide"' + (st.guide ? ' checked' : '') + '><i></i></span></span></label></div></div>' +
        '<div class="card"><div class="row"><h3>Pratinjau</h3><span class="sp"></span><span class="small muted" id="lPvInfo"></span></div><div id="lPv" class="mt8" style="background:var(--canvas);border-radius:8px;padding:8px;overflow:hidden"></div><div class="row mt8" id="lPvNav" style="justify-content:center"></div></div>' +
        '<div class="card"><div class="col" style="gap:8px"><button class="btn" data-act="lPrint"' + (chosen.length ? '' : ' disabled') + '>' + ic('printer') + 'Cetak ' + chosen.length + ' label</button><button class="btn sec" data-act="lPdf"' + (chosen.length ? '' : ' disabled') + '>' + ic('file-down') + 'Unduh PDF</button><button class="btn ghost" data-act="lTest">' + ic('ruler') + 'Cetak Uji (cek posisi kertas)</button></div></div></div></div>';
      function sel(f, ph, opts) { return '<select class="in" style="width:auto" data-ch="lF" data-f="' + f + '"><option value="">' + ph + '</option>' + opts.map(function (o) { return '<option' + (String(st[f]) === String(o) ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>'; }
      pv(el, chosen, p);
      if (keepFocus) { var n = UK.$('[data-in="lQ"]', el); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
    }
  });

  function pv(el, chosen, p) {
    var box = UK.$('#lPv', el); if (!box) return;
    var items = chosen.length ? chosen : rows().slice(0, p.kolom * p.baris), demo = !chosen.length;
    var pages = sheets(items, p, { jenis: st.jenis, start: st.start, guide: st.guide });
    st.pv = Math.min(st.pv, pages.length - 1); var w = box.clientWidth - 16 || 330, sc = Math.min(1, w / 794);
    box.innerHTML = '<div style="width:' + (794 * sc) + 'px;height:' + (1123 * sc) + 'px;margin:0 auto;position:relative"><div style="transform:scale(' + sc + ');transform-origin:top left;position:absolute;left:0;top:0"></div></div>';
    UK.$('div > div', box).appendChild(pages[st.pv]);
    UK.$('#lPvInfo', el).textContent = demo ? 'contoh (belum ada yang dipilih)' : pages.length + ' lembar A4';
    UK.$('#lPvNav', el).innerHTML = pages.length > 1 ? '<button class="btn ghost icon sm" data-act="lPv" data-d="-1">' + ic('chevron-left') + '</button><span class="small">Lembar ' + (st.pv + 1) + ' / ' + pages.length + '</span><button class="btn ghost icon sm" data-act="lPv" data-d="1">' + ic('chevron-right') + '</button>' : '';
    UK.paint(UK.$('#lPvNav', el));
  }
  function refresh() { var el = UK.$('.page[data-page="label"]'); el._sig = null; UK.render(true); }
  Acts.lJenis = function (t) { st.jenis = t.dataset.v; st.sel = {}; st.pv = 0; refresh(); };
  UK.Ins.lQ = UK.debounce(function (t) { st.q = t.value; refresh(); }, 220);
  UK.Ins.lStart = UK.debounce(function (t) { st.start = Math.max(1, +t.value || 1); refresh(); }, 300);
  UK.Chs.lF = function (t) { st[t.dataset.f] = t.value; refresh(); };
  UK.Chs.lHide = function (t) { st.hide = t.checked; refresh(); };
  UK.Chs.lGuide = function (t) { st.guide = t.checked; refresh(); };
  UK.Chs.lSel = function (t) { if (t.checked) st.sel[t.dataset.id] = 1; else delete st.sel[t.dataset.id]; st.pv = 0; refresh(); };
  Acts.lSelAll = function () { var pr = printed(); rows().forEach(function (r) { if (!pr[r.ID + '|' + st.jenis]) st.sel[r.ID] = 1; }); st.pv = 0; refresh(); };
  Acts.lSelNone = function () { st.sel = {}; refresh(); };
  Acts.lPv = function (t) { st.pv = Math.max(0, st.pv + (+t.dataset.d)); var el = UK.$('.page[data-page="label"]'); pv(el, rows().filter(function (r) { return st.sel[r.ID]; }), active().p); };
  UK.Chs.lPreset = function (t) {
    var prev = UK.setting('PRESET_LABEL_AKTIF', 'tj101'); D.pengaturan.PRESET_LABEL_AKTIF = t.value; UK.touch('pengaturan'); refresh();
    UK.api('saveSet', { pairs: { PRESET_LABEL_AKTIF: t.value } }).then(function (r) { if (!r.success) { D.pengaturan.PRESET_LABEL_AKTIF = prev; UK.touch('pengaturan'); refresh(); UK.err(r); } else { UK.setSlice('pengaturan', r.data); UK.saveBootCache(); } });
  };

  /* ---- tanda dicetak (optimistis) ---- */
  function mark(ids, on) {
    var prev = (D.label || []).slice(), per = UK.periodeKey(), jenis = st.jenis, now = new Date().toISOString();
    var next = prev.filter(function (x) { return !(ids.indexOf(x.JADWAL_ID) > -1 && x.JENIS === jenis && !on); });
    if (on) ids.forEach(function (id) { var e = next.filter(function (x) { return x.JADWAL_ID === id && x.JENIS === jenis; })[0]; if (e) e.JUMLAH_CETAK = (Number(e.JUMLAH_CETAK) || 0) + 1; else next.push({ ID: 'tmp-' + id, PERIODE: per, JADWAL_ID: id, JENIS: jenis, TGL_CETAK: now, DICETAK_OLEH: UK.S.me.email, JUMLAH_CETAK: 1 }); });
    UK.setSlice('label', next); refresh();
    return UK.api('labelMark', { periode: per, tandai: on, items: ids.map(function (id) { return { jadwalId: id, jenis: jenis }; }) }).then(function (r) {
      if (!r.success) { UK.setSlice('label', prev); refresh(); UK.err(r); return false; }
      UK.setSlice('label', r.data.label); UK.saveBootCache(); refresh(); return true;
    });
  }
  Acts.lMark = function (t) { mark([t.dataset.id], true); };
  Acts.lUnmark = function (t) { mark([t.dataset.id], false); };
  function askMark(ids) {
    return UK.confirm('Tandai sudah dicetak?', 'Tandai <b>' + ids.length + ' label ' + st.jenis + '</b> sebagai <b>sudah dicetak</b>? Barisnya akan berubah hijau dengan centang.', { ok: 'Ya, tandai' }).then(function (y) { if (y) { st.sel = {}; return mark(ids, true); } });
  }

  /* ---- keluaran ---- */
  function chosenRows() { return (D.jadwal || []).filter(function (r) { return st.sel[r.ID]; }); }
  function build(test) { var p = active().p, items = test ? [] : chosenRows(); return { p: p, items: items, pages: sheets(items, p, { jenis: st.jenis, start: st.start, guide: st.guide && !test, test: test }) }; }
  function printPages(pages) {
    var w = window.open('', '_blank'); if (!w) { UK.toast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'err'); return false; }
    var css = UK.$$('link[rel=stylesheet]').map(function (l) { return '<link rel="stylesheet" href="' + l.href + '">'; }).join('');
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Cetak Label</title>' + css + '<style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}.lbsheet{box-shadow:none!important;page-break-after:always;break-after:page}.lbsheet:last-child{page-break-after:auto}@media screen{body{background:#e9edf3;padding:10px}.lbsheet{margin:0 auto 10px;box-shadow:0 2px 10px rgba(0,0,0,.2)!important}}</style></head><body>' + pages.map(function (p) { return p.outerHTML; }).join('') + '</body></html>');
    w.document.close();
    var go = function () { try { w.focus(); w.print(); } catch (e) { } };
    if (w.document.fonts && w.document.fonts.ready) w.document.fonts.ready.then(function () { setTimeout(go, 300); }); else setTimeout(go, 800);
    return true;
  }
  Acts.lPrint = function () {
    var b = build(false); if (!b.items.length) return;
    UK.modal({
      title: 'Cetak label', size: 'sm', html: '<p>Jendela cetak akan terbuka. Pada dialog cetak, pilih <b>Skala 100% / Ukuran sebenarnya</b> dan matikan "Header &amp; footer", agar posisi label presisi.</p>', actions: [{ label: 'Batal', cls: 'sec' }, {
        label: 'Buka dialog cetak', fn: function () { if (!printPages(b.pages)) return false; setTimeout(function () { askMark(b.items.map(function (r) { return r.ID; })); }, 1500); }
      }]
    });
  };
  Acts.lTest = function () { var b = build(true); UK.modal({ title: 'Cetak Uji', size: 'sm', html: '<p>Mencetak <b>satu lembar kotak bergaris</b> sesuai preset. Tempelkan di atas lembar stiker (atau kertas biasa lalu terawang ke arah cahaya) untuk memeriksa apakah posisinya pas. Jika meleset, ubah <b>Margin atas/kiri</b> preset atau <b>Offset atas</b> di Pengaturan → Format &amp; Rapikan.</p>', actions: [{ label: 'Batal', cls: 'sec' }, { label: 'Cetak lembar uji', fn: function () { printPages(b.pages.slice(0, 1)); } }] }); };
  Acts.lPdf = function (btn) {
    var b = build(false); if (!b.items.length) return;
    btn.disabled = true; btn.classList.add('load');
    UK.need('rapikan').then(function () { return window.Rapi.toPdf(b.pages, null, 220); }).then(function (blob) {
      UK.dl(blob, 'Label-' + st.jenis + '-' + UK.periode().ta.replace('/', '-') + '.pdf'); btn.disabled = false; btn.classList.remove('load');
      askMark(b.items.map(function (r) { return r.ID; }));
    }).catch(function (e) { btn.disabled = false; btn.classList.remove('load'); UK.toast(esc(e.message || 'Gagal membuat PDF'), 'err'); });
  };
  UK.labelSheets = sheets;     // dipakai Pengaturan → Label (Cetak Uji)
})();
