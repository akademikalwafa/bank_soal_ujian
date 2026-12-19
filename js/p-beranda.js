/* Beranda admin — ringkasan, progres, hal yang perlu perhatian */
(function () {
  var UK = window.UK, esc = UK.esc, ic = UK.ic, D = UK.D;
  UK.page({
    id: 'beranda', deps: ['jadwal', 'mk', 'bank', 'label', 'dosen', 'pengaturan', 'sumberDosen'],
    render: function (el) {
      var jd = D.jadwal || [], mk = (D.mk || []).filter(function (m) { return m.AKTIF !== 'FALSE'; }), bank = D.bank || [], dosen = D.dosen || [], lbl = D.label || [], set = D.pengaturan || {};
      var p = UK.periode(), aktif = dosen.filter(function (d) { return d.terdaftar && d.aktif; });
      function done(j) { return lbl.filter(function (x) { return x.JENIS === j; }).length; }
      var tot = jd.length, uts = done('UTS'), uas = done('UAS');
      function pct(n) { return tot ? Math.min(100, Math.round(n * 100 / tot)) : 0; }
      var warn = [];
      var tanpaDosen = jd.filter(function (j) { return j.DOSEN_1 && !j.DOSEN_1_EMAIL; }).length;
      var tanpaProdi = jd.filter(function (j) { return UK.PRODI.indexOf(j.PRODI) === -1; }).length;
      var bankTanpa = bank.filter(function (b) { return !b.PRODI; }).length;
      var tanpaPin = aktif.filter(function (d) { return !d.pinSet; }).length;
      var sd = D.sumberDosen || {};
      if (!sd.terhubung) warn.push(['warn', 'Data dosen belum ditautkan ke spreadsheet dosen Anda.', '#/pengaturan/sumber', 'Tautkan']);
      else if (sd.stale) warn.push(['warn', 'Data dosen memakai salinan lama (spreadsheet dosen tidak terbaca).', '#/pengaturan/sumber', 'Periksa']);
      if (!set.KOP_ID_UTS && !set.KOP_ID_UAS) warn.push(['info', 'Kop surat belum diunggah — lembar soal akan tanpa kop.', '#/pengaturan/kop', 'Atur kop']);
      if (!tot) warn.push(['info', 'Data jadwal masih kosong.', '#/jadwal', 'Isi jadwal']);
      if (tanpaDosen) warn.push(['warn', tanpaDosen + ' baris jadwal belum cocok dengan data dosen (nama beda ejaan).', '#/jadwal', 'Rapikan']);
      if (tanpaProdi) warn.push(['warn', tanpaProdi + ' baris jadwal belum punya prodi yang dikenali.', '#/jadwal', 'Rapikan']);
      if (bankTanpa) warn.push(['warn', bankTanpa + ' berkas Bank Soal belum dikelompokkan ke prodi.', '#/bank/belum', 'Kelompokkan']);
      if (tanpaPin) warn.push(['warn', tanpaPin + ' dosen aktif belum punya PIN.', '#/pengaturan/dosen', 'Buat PIN']);

      var boxes = UK.PRODI.map(function (c) {
        var m = mk.filter(function (x) { return x.PRODI === c; }).length, f = bank.filter(function (x) { return x.PRODI === c; }).length;
        return '<a class="prodi-box pb-' + c + '" href="#/bank/' + c + '" style="text-decoration:none"><div class="hd"><span class="code">' + c + '</span><span class="small" style="opacity:.9">' + esc(UK.PRODI_NAMA[c]) + '</span></div><div class="bd2"><div><b>' + m + '</b><span>Mata kuliah</span></div><div><b>' + f + '</b><span>Berkas soal</span></div></div></a>';
      }).join('');

      el.innerHTML =
        '<div class="row wrap mb16"><div><h1>Beranda</h1><p class="muted">Periode aktif <b>' + esc(p.ta || '—') + ' ' + esc(p.smt) + '</b></p></div><span class="sp"></span>' +
        '<a class="btn acc" href="#/buat">' + ic('file-pen-line') + 'Buat Soal Baru</a><a class="btn sec" href="#/label">' + ic('tag') + 'Cetak Label</a></div>' +
        '<div class="grid g4 mb16">' +
        stat('calendar-days', tot, 'Baris jadwal') + stat('book-open', mk.length, 'Mata kuliah') + stat('files', bank.length, 'Berkas Bank Soal') + stat('users', aktif.length, 'Dosen aktif') + '</div>' +
        '<div class="grid g2 mb16"><div class="card"><h3>Progres cetak label</h3><p class="muted small">Jadwal yang labelnya sudah dicetak pada periode ini</p>' +
        prog('UTS', uts, tot, pct(uts)) + prog('UAS', uas, tot, pct(uas)) + '<a class="btn ghost sm mt8" href="#/label">Buka Label Map →</a></div>' +
        '<div class="card"><h3>Perlu perhatian</h3>' + (warn.length ? '<div class="col mt8" style="gap:8px">' + warn.map(function (w) { return '<div class="alert ' + w[0] + '">' + ic(w[0] === 'warn' ? 'triangle-alert' : 'info') + '<div style="flex:1">' + w[1] + '</div><a href="' + w[2] + '" class="b" style="white-space:nowrap">' + w[3] + '</a></div>'; }).join('') + '</div>' : '<div class="alert ok mt8">' + ic('circle-check') + '<div>Semua data terlihat rapi.</div></div>') + '</div></div>' +
        '<h2 class="mb8">Bank Soal per prodi</h2><div class="grid g4">' + boxes + '</div>';
      function stat(i, n, l) { return '<div class="card stat"><div class="ico">' + ic(i, 'lg') + '</div><div><div class="n">' + n + '</div><div class="l">' + l + '</div></div></div>'; }
      function prog(l, n, t, pc) { return '<div class="mt16"><div class="row small"><b>' + l + '</b><span class="sp"></span><span class="muted">' + n + ' / ' + t + ' · ' + pc + '%</span></div><div class="bar mt8"><i style="width:' + pc + '%"></i></div></div>'; }
    }
  });
})();
