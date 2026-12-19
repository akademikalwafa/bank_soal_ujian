/* ============================================================
 *  rapikan.js — mesin "Rapikan Soal" (berjalan 100% di browser)
 *  Word/PDF berantakan → struktur soal → lembar A4 rapi (target ≤ N halaman)
 *  Berkas asli dosen TIDAK pernah diunggah ke server.
 * ============================================================ */
(function () {
  'use strict';
  var MM = 96 / 25.4;                                   // 1 mm = 3.7795 px
  var PAGE_W = 794, PAGE_H = 1123;                      // A4 @96dpi
  var AR_RE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var AR_RUN = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s\u200c\u200f\u060c\u061b\u061f.,:;()\u00ab\u00bb\u0640]+[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;
  var AR_DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  var OPT_AR = ['أ', 'ب', 'ج', 'د', 'هـ'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hasAr(s) { return AR_RE.test(s); }
  function normDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return AR_DIGITS[d]; }); }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = String(html).replace(/<br\s*\/?>/gi, ' '); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }

  /** bungkus rangkaian huruf Arab dengan <span class="ar" dir="rtl"> (teks biasa → HTML aman) */
  function arHtml(text) {
    var out = '', last = 0, m; AR_RUN.lastIndex = 0;
    text = String(text);
    while ((m = AR_RUN.exec(text))) {
      out += esc(text.slice(last, m.index)) + '<span class="ar" dir="rtl">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    return out + esc(text.slice(last));
  }

  /** sanitasi HTML hasil Word / suntingan: hanya tag aman */
  var OK_TAG = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, SUB: 1, SUP: 1, BR: 1, SPAN: 1, IMG: 1 };
  function clean(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          if (hasAr(c.nodeValue) && !(n.classList && n.classList.contains('ar'))) {
            var t = document.createElement('template'); t.innerHTML = arHtml(c.nodeValue);
            n.replaceChild(t.content, c);
          }
        } else if (c.nodeType === 1) {
          if (!OK_TAG[c.tagName]) { while (c.firstChild) n.insertBefore(c.firstChild, c); n.removeChild(c); return; }
          if (c.tagName === 'IMG') { var s = c.getAttribute('src') || ''; if (!/^data:image\//.test(s)) { n.removeChild(c); return; } c.removeAttribute('width'); c.removeAttribute('height'); c.removeAttribute('style'); return; }
          var keep = c.tagName === 'SPAN' && c.classList.contains('ar');
          Array.prototype.slice.call(c.attributes).forEach(function (a) { if (!(keep && (a.name === 'class' || a.name === 'dir'))) c.removeAttribute(a.name); });
          if (c.tagName === 'SPAN' && !keep) { while (c.firstChild) n.insertBefore(c.firstChild, c); n.removeChild(c); return; }
          if (!keep) walk(c);
        } else n.removeChild(c);
      });
    })(d);
    return d.innerHTML.replace(/\u00a0/g, ' ').replace(/\s{2,}/g, ' ').trim();
  }
  function cleanTable(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    var t = d.querySelector('table'); if (!t) return '';
    t.querySelectorAll('td,th').forEach(function (c) { c.innerHTML = clean(c.innerHTML); var cs = c.getAttribute('colspan'), rs = c.getAttribute('rowspan'); Array.prototype.slice.call(c.attributes).forEach(function (a) { c.removeAttribute(a.name); }); if (cs) c.setAttribute('colspan', cs); if (rs) c.setAttribute('rowspan', rs); });
    t.querySelectorAll('tr,tbody,thead,tfoot').forEach(function (c) { Array.prototype.slice.call(c.attributes).forEach(function (a) { c.removeAttribute(a.name); }); });
    Array.prototype.slice.call(t.attributes).forEach(function (a) { t.removeAttribute(a.name); });
    return t.outerHTML;
  }

  /* ---------- muat pustaka (sekali, malas) ---------- */
  var _libs = {};
  function loadScript(src) {
    if (_libs[src]) return _libs[src];
    return (_libs[src] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { delete _libs[src]; rej(new Error('Gagal memuat ' + src)); };
      document.head.appendChild(s);
    }));
  }
  var BASE = (window.UK_BASE || '') + 'js/vendor/';
  var LIBS = {
    mammoth: function () { return window.mammoth ? 1 : loadScript(BASE + 'mammoth.min.js'); },
    pdf: function () { return window.pdfjsLib ? Promise.resolve() : loadScript(BASE + 'pdf.min.js').then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.js'; }); },
    docx: function () { return window.docx ? 1 : loadScript(BASE + 'docx.min.js'); },
    h2c: function () { return window.html2canvas ? 1 : loadScript(BASE + 'html2canvas.min.js'); },
    jspdf: function () { return window.jspdf ? 1 : loadScript(BASE + 'jspdf.min.js'); },
    jszip: function () { return window.JSZip ? 1 : loadScript(BASE + 'jszip.min.js'); },
    xlsx: function () { return window.XLSX ? 1 : loadScript(BASE + 'xlsx.min.js'); }
  };
  function lib() { var a = Array.prototype.slice.call(arguments); return Promise.all(a.map(function (k) { return LIBS[k](); })); }

  /* ============================================================
   *  1. EKSTRAKSI → "baris" mentah
   *  baris = { html, text, bold, kind:'p'|'table'|'img', pre:true bila nomor otomatis }
   * ============================================================ */
  function linesFromHtml(html) {
    var root = document.createElement('div'); root.innerHTML = html;
    var out = [];
    function isBold(el) { var t = (el.textContent || '').trim(); if (!t) return false; var b = ''; el.querySelectorAll('strong,b').forEach(function (x) { b += x.textContent; }); return b.replace(/\s/g, '').length >= t.replace(/\s/g, '').length * 0.9; }
    function pushP(el, prefix) {
      var imgs = el.querySelectorAll('img').length, txt = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
      if (!txt && !imgs) return;
      var inner = clean(el.innerHTML);
      if (!txt && imgs) { out.push({ kind: 'img', html: inner, text: '' }); return; }
      var h = prefix ? prefix + ' ' + inner : inner;
      out.push({ kind: 'p', html: h, text: plain(h), bold: isBold(el) });
    }
    function walkList(list, depth, startPrev) {
      var ordered = list.tagName === 'OL', start = parseInt(list.getAttribute('start') || '1', 10), i = 0;
      Array.prototype.slice.call(list.children).forEach(function (li) {
        if (li.tagName !== 'LI') return;
        var own = li.cloneNode(true); own.querySelectorAll('ol,ul').forEach(function (n) { n.remove(); });
        var prefix = '';
        if (depth >= 1) prefix = String.fromCharCode(97 + (i % 26)) + '.';
        else if (ordered) prefix = (start + i) + '.';
        pushP(own, prefix);
        Array.prototype.slice.call(li.children).forEach(function (c) { if (c.tagName === 'OL' || c.tagName === 'UL') walkList(c, depth + 1); });
        i++;
      });
    }
    Array.prototype.slice.call(root.children).forEach(function (el) {
      var tg = el.tagName;
      if (tg === 'TABLE') out.push({ kind: 'table', html: cleanTable(el.outerHTML), text: plain(el.outerHTML) });
      else if (tg === 'OL' || tg === 'UL') {
        var prev = out[out.length - 1];
        // daftar bernomor Word tepat setelah soal bernomor ketik manual → itu pilihan (a,b,c…)
        if (tg === 'OL' && prev && prev.kind === 'p' && /^\s*\d{1,3}\s*[.)]\s+/.test(prev.text) && el.children.length <= 6 && el.querySelectorAll('ol,ul').length === 0) {
          var i = 0; Array.prototype.slice.call(el.children).forEach(function (li) { pushP(li, String.fromCharCode(97 + (i++)) + '.'); });
        } else walkList(el, 0);
      } else if (/^(P|H[1-6]|DIV)$/.test(tg)) pushP(el, '');
    });
    return out;
  }

  /** satu baris → daftar baris: pisahkan juga <br> di dalam paragraf Word */
  function splitBr(lines) {
    var out = [];
    lines.forEach(function (l) {
      if (l.kind !== 'p' || !/<br\s*\/?>/i.test(l.html)) { out.push(l); return; }
      l.html.split(/<br\s*\/?>/i).forEach(function (h) { var t = plain(h); if (t) out.push({ kind: 'p', html: h.trim(), text: t, bold: l.bold }); });
    });
    return out;
  }

  function parseDocx(buf) {
    return lib('mammoth').then(function () {
      return window.mammoth.convertToHtml({ arrayBuffer: buf }, {
        convertImage: window.mammoth.images.imgElement(function (img) { return img.read('base64').then(function (d) { return { src: 'data:' + img.contentType + ';base64,' + d }; }); })
      });
    }).then(function (r) { return { lines: splitBr(linesFromHtml(r.value)), src: 'docx', info: { pesan: r.messages.length } }; });
  }

  function parsePdf(buf) {
    return lib('pdf').then(function () { return window.pdfjsLib.getDocument({ data: buf }).promise; }).then(function (pdf) {
      var tasks = []; for (var i = 1; i <= pdf.numPages; i++) tasks.push(pdf.getPage(i).then(pageLines));
      return Promise.all(tasks).then(function (pages) {
        var lines = []; pages.forEach(function (pl) { lines = lines.concat(pl); });
        return { lines: lines, src: 'pdf', info: { halaman: pdf.numPages } };
      });
    });
  }
  function pageLines(page) {
    var vp = page.getViewport({ scale: 1 }), W = vp.width;
    return page.getTextContent().then(function (tc) {
      var its = tc.items.filter(function (i) { return i.str && i.str.trim() !== ''; }).map(function (i) {
        var fs = Math.hypot(i.transform[2], i.transform[3]) || i.height || 10;
        return { s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: fs, fn: i.fontName };
      });
      if (!its.length) return [];
      var mid = W / 2, left = 0, right = 0, span = 0;
      its.forEach(function (i) { if (i.x < mid && i.x + i.w > mid + W * 0.04 && i.x < mid - W * 0.04) span++; else if (i.x >= mid - 2) right++; else left++; });
      var two = left > 5 && right > 5 && right / (left + right) > 0.2 && span / its.length < 0.15;
      function group(arr) {
        arr = arr.slice().sort(function (a, b) { return b.y - a.y || a.x - b.x; });
        var rows = [];
        arr.forEach(function (i) {
          var r = rows[rows.length - 1];
          if (r && Math.abs(r.y - i.y) <= Math.max(2, i.h * 0.45)) r.items.push(i); else rows.push({ y: i.y, h: i.h, items: [i] });
        });
        return rows.map(function (r) {
          var rtl = r.items.filter(function (i) { return hasAr(i.s); }).length > r.items.length / 2;
          var its2 = r.items.slice().sort(function (a, b) { return rtl ? b.x - a.x : a.x - b.x; });
          var s = '', prev = null;
          its2.forEach(function (i) {
            if (prev) { var gap = rtl ? (prev.x - (i.x + i.w)) : (i.x - (prev.x + prev.w)); if (gap > prev.h * 0.15 && !/\s$/.test(s) && !/^\s/.test(i.s)) s += ' '; }
            s += i.s; prev = i;
          });
          var bold = r.items.every(function (i) { return /bold|black|heavy/i.test((i.fn || '')) || /\.B$|-B$/i.test(i.fn || ''); });
          return { kind: 'p', text: s.replace(/\s+/g, ' ').trim(), html: arHtml(s.replace(/\s+/g, ' ').trim()), bold: bold, y: r.y, h: r.h };
        }).filter(function (l) { return l.text; });
      }
      if (!two) return group(its);
      var lItems = [], rItems = [], head = [];
      var topY = Math.max.apply(null, its.map(function (i) { return i.y; }));
      its.forEach(function (i) { if (i.x < mid - W * 0.04 && i.x + i.w > mid + W * 0.04) head.push(i); else if (i.x >= mid - 2) rItems.push(i); else lItems.push(i); });
      var colTop = Math.max(rItems.length ? Math.max.apply(null, rItems.map(function (i) { return i.y; })) : 0, lItems.length ? Math.max.apply(null, lItems.map(function (i) { return i.y; })) : 0);
      var top = head.filter(function (i) { return i.y >= colTop - 1; }), rest = head.filter(function (i) { return i.y < colTop - 1; });
      return group(top).concat(group(lItems.concat(rest)), group(rItems));
    });
  }

  /* ============================================================
   *  2. REKONSTRUKSI STRUKTUR  (baris → blok)
   *  blok: {t:'h'|'p'|'table'|'img'} | {t:'q', n, stem, opts:[{l,html}], extra:[html], wide}
   * ============================================================ */
  var Q_RE = /^\s*([0-9٠-٩]{1,3})\s*[.)\-–]\s*(?=\S)/;
  var OPT_RE = /^\s*\(?([a-eA-E])[.)]\s*(?=\S)/;
  var OPT_AR_RE = /^\s*\(?(أ|ب|ج|د|هـ)\s*[.)\-–]\s*(?=\S)/;
  var HEAD_RE = /^(bagian|soal|section|part|petunjuk|perhatian|jawablah|kerjakan|pilihlah|isilah|essay|esai|uraian|pilihan ganda|benar|petunjuk umum|القسم|الجزء|السؤال|ملاحظة|تعليمات|أجب|اختر)/i;

  function removeLabel(html, labelRe) {
    // hapus label di awal HTML (boleh dibungkus <strong> dsb.)
    var d = document.createElement('div'); d.innerHTML = html;
    var w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (n.nodeValue.trim() === '') continue; n.nodeValue = n.nodeValue.replace(labelRe, ''); break; }
    return d.innerHTML.trim();
  }
  /** pisahkan beberapa pilihan dalam satu baris: "a. X b. Y c. Z" */
  function splitInlineOpts(text) {
    if (!OPT_RE.test(text)) return null;
    var parts = [], re = /(?:^|\s)\(?([a-eA-E])[.)]\s+/g, m, idx = [];
    while ((m = re.exec(text))) idx.push({ l: m[1].toLowerCase(), i: m.index + (m[0].match(/^\s/) ? 1 : 0), e: m.index + m[0].length });
    if (idx.length < 2) return null;
    for (var k = 0; k < idx.length; k++) if (idx[k].l.charCodeAt(0) !== 97 + k) { idx = idx.slice(0, k); break; }
    if (idx.length < 2) return null;
    for (var j = 0; j < idx.length; j++) parts.push({ l: idx[j].l, text: text.slice(idx[j].e, j + 1 < idx.length ? idx[j + 1].i : text.length).trim() });
    return parts;
  }

  function structure(lines, src, opt) {
    opt = opt || {};
    var blocks = [], q = null, last = 0, stats = { soal: 0, pilihan: 0, tabel: 0, gambar: 0, judul: 0, sisipan: 0 };
    var bodyStarted = false;
    function closeQ() { if (q) { blocks.push(q); q = null; } }
    function pushH(h) { var pb = blocks[blocks.length - 1]; if (pb && pb.t === 'h') pb.html += '<br>' + h; else { blocks.push({ t: 'h', html: h }); stats.judul++; } }
    function isHeading(l) {
      if (l.kind !== 'p') return false;
      var t = l.text; if (t.length > 110) return false;
      if (HEAD_RE.test(t) && !Q_RE.test(t) && !OPT_RE.test(t)) return true;
      if (l.bold && t.length < 80 && !Q_RE.test(t) && !OPT_RE.test(t) && (!q || q.opts.length)) return true;
      if (/^[A-Z0-9 .,:\-–()\/]{6,}$/.test(t) && t.length < 80 && !hasAr(t)) return true;
      return false;
    }
    lines.forEach(function (l) {
      if (l.kind === 'table') { stats.tabel++; if (q) { q.extra.push({ before: !q.opts.length, html: l.html }); q.wide = true; } else blocks.push({ t: 'table', html: l.html }); return; }
      if (l.kind === 'img') { stats.gambar++; if (q) { q.extra.push({ before: !q.opts.length, html: l.html, img: true }); } else blocks.push({ t: 'img', html: l.html }); return; }
      var t = normDigits(l.text), h = l.html;
      var qm = Q_RE.exec(t);
      if (qm) {
        var n = parseInt(qm[1], 10);
        if (n === last + 1 || (last === 0 && n <= 3)) {
          closeQ(); last = n; bodyStarted = true; stats.soal++;
          var stem = removeLabel(h, /^\s*[0-9٠-٩]{1,3}\s*[.)\-–]\s*/);
          q = { t: 'q', n: n, stem: stem, opts: [], extra: [], wide: false };
          // pilihan di baris yang sama dengan soal ("… a. X b. Y")
          return;
        }
      }
      if (q) {
        var inl = splitInlineOpts(t);
        if (inl && (q.opts.length === 0)) { inl.forEach(function (p) { q.opts.push({ l: p.l, html: arHtml(p.text) }); stats.pilihan++; }); return; }
        var om = OPT_RE.exec(t), oa = OPT_AR_RE.exec(t);
        if (om && (q.opts.length || /^a$/i.test(om[1]))) {
          var lab = om[1].toLowerCase();
          if (!q.opts.length ? lab === 'a' : lab.charCodeAt(0) === 97 + q.opts.length) {
            q.opts.push({ l: lab, html: removeLabel(h, /^\s*\(?[a-eA-E][.)]\s*/) }); stats.pilihan++; return;
          }
        }
        if (oa) { q.opts.push({ l: String.fromCharCode(97 + q.opts.length), html: removeLabel(h, /^\s*\(?(?:أ|ب|ج|د|هـ)\s*[.)\-–]\s*/) }); stats.pilihan++; return; }
        // judul bagian di antara soal
        if (isHeading(l) && (q.opts.length || /^(bagian|part|section|القسم|الجزء)/i.test(t))) { closeQ(); pushH(h); return; }
        // lanjutan baris
        if (q.opts.length) { var lo = q.opts[q.opts.length - 1]; lo.html += (src === 'pdf' || !lo.html ? ' ' : ' ') + h; }
        else q.stem += (src === 'pdf' ? ' ' : '<br>') + h;
        return;
      }
      // sebelum soal pertama / di antara blok
      if (isHeading(l)) pushH(h);
      else {
        var prev = blocks[blocks.length - 1];
        if (prev && prev.t === 'p' && src === 'pdf' && !/[.:;!?؟]$/.test(prev.text || '')) { prev.html += ' ' + h; prev.text = plain(prev.html); }
        else blocks.push({ t: 'p', html: h, text: l.text });
      }
    });
    closeQ();
    if (!stats.soal) stats.catatan = 'Nomor soal tidak terdeteksi. Teks tetap dimuat sebagai paragraf.';
    // pilihan Arab: label huruf a-e → tampilan menyesuaikan mode
    return { blocks: blocks, stats: stats };
  }

  /** teks polos / tempel */
  function fromText(raw) {
    var lines = String(raw).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { return { kind: 'p', text: s, html: arHtml(s), bold: false }; });
    return structure(lines, 'txt');
  }

  function readFile(file) {
    return file.arrayBuffer().then(function (buf) {
      var name = (file.name || '').toLowerCase();
      if (/\.docx$/.test(name)) return parseDocx(buf);
      if (/\.pdf$/.test(name)) return parsePdf(buf);
      if (/\.doc$/.test(name)) throw new Error('Format .doc (Word lama) belum bisa dibaca. Buka di Word → Simpan sebagai .docx, lalu unggah lagi.');
      throw new Error('Format berkas tidak didukung. Gunakan Word (.docx) atau PDF.');
    }).then(function (r) {
      var model = structure(r.lines, r.src);
      model.src = r.src; model.rawText = r.lines.map(function (l) { return l.text || ''; }).join(' ');
      model.info = r.info || {};
      return model;
    });
  }

  /* ============================================================
   *  3. TATA LETAK (ukur DOM → kemas ke lembar A4)
   * ============================================================ */
  var DEFAULTS = { kolom: 2, font: 11, spasi: 1.15, margin: 15, gaya: 'a.', target: 4, renumber: true, arab: false };
  var FIT_STEPS = [
    { font: 11, spasi: 1.15, margin: 15 }, { font: 10.5, spasi: 1.1, margin: 14 }, { font: 10, spasi: 1.05, margin: 12 }, { font: 10, spasi: 1.0, margin: 10 }
  ];

  function optLabel(i, o) {
    if (o.arab) return OPT_AR[i] + (o.gaya.indexOf(')') > -1 ? ')' : '.');
    var ch = String.fromCharCode((/[A-Z]/.test(o.gaya) ? 65 : 97) + i);
    return ch + (o.gaya.indexOf(')') > -1 ? ')' : '.');
  }

  function blockHtml(b, o, qn) {
    if (b.t === 'h') return '<div class="pp-h">' + b.html + '</div>';
    if (b.t === 'p') return '<div class="pp-p">' + b.html + '</div>';
    if (b.t === 'table') return '<div class="pp-tbl">' + b.html + '</div>';
    if (b.t === 'img') return '<div class="pp-img">' + b.html + '</div>';
    var n = o.renumber ? qn : b.n, h = '<div class="pp-q"><div class="pp-qrow"><span class="pp-n">' + n + '.</span><div class="pp-stem">' + b.stem + '</div></div>';
    b.extra.filter(function (e) { return e.before; }).forEach(function (e) { h += '<div class="pp-ex ' + (e.img ? 'pp-img' : 'pp-tbl') + '">' + e.html + '</div>'; });
    if (b.opts.length) {
      var maxL = Math.max.apply(null, b.opts.map(function (x) { return plain(x.html).length; }));
      var cls = (maxL <= 26 && b.opts.length >= 4) ? ' g2' : '';
      h += '<div class="pp-opts' + cls + '">' + b.opts.map(function (x, i) { return '<div class="pp-o"><span class="pp-l">' + optLabel(i, o) + '</span><span class="pp-ot">' + x.html + '</span></div>'; }).join('') + '</div>';
    }
    b.extra.filter(function (e) { return !e.before; }).forEach(function (e) { h += '<div class="pp-ex ' + (e.img ? 'pp-img' : 'pp-tbl') + '">' + e.html + '</div>'; });
    return h + '</div>';
  }

  /** CSS lembar (dipakai pratinjau, ekspor gambar & cetak) */
  var SHEET_CSS = [
    '.pp-sheet{position:relative;width:794px;height:1123px;background:#fff;color:#000;overflow:hidden;box-sizing:border-box;font-family:"Caladea","Cambria","Times New Roman",serif;}',
    '.pp-sheet *{box-sizing:border-box}',
    '.pp-rtl{direction:rtl}',
    '.pp-body{position:absolute;left:0;right:0}',
    '.pp-band{display:flex;gap:var(--gap);align-items:flex-start}',
    '.pp-col{flex:1 1 0;min-width:0}',
    '.pp-full{width:100%}',
    '.pp-q{margin:0 0 var(--qgap);break-inside:avoid}',
    '.pp-qrow{display:flex;gap:.35em}.pp-n{flex:0 0 auto;min-width:1.5em;font-weight:700}',
    '.pp-stem{flex:1;min-width:0;text-align:justify;text-justify:inter-word}',
    '.pp-opts{margin:.15em 0 0 1.85em}.pp-rtl .pp-opts{margin:.15em 1.85em 0 0}',
    '.pp-opts.g2{display:grid;grid-template-columns:1fr 1fr;column-gap:.8em}',
    '.pp-o{display:flex;gap:.3em}.pp-l{flex:0 0 auto;min-width:1.2em}.pp-ot{flex:1;min-width:0}',
    '.pp-h{font-weight:700;margin:.5em 0 .35em;break-after:avoid}',
    '.pp-p{margin:0 0 .4em;text-align:justify}',
    '.pp-tbl{margin:.3em 0 .5em}.pp-tbl table{border-collapse:collapse;width:100%;font-size:.95em}.pp-tbl td,.pp-tbl th{border:.6pt solid #000;padding:.15em .35em;vertical-align:top}',
    '.pp-img{margin:.3em 0;text-align:center}.pp-img img{max-width:100%;max-height:230px;object-fit:contain}',
    '.pp-ex{margin-left:1.85em}',
    '.ar{font-family:"Noto Naskh Arabic","Traditional Arabic","Amiri",serif;font-size:1.18em;line-height:1.5}',
    '.pp-kop img{display:block;width:100%;height:auto}',
    '.pp-id{width:100%;border-collapse:collapse;margin:6px 0 6px;font-size:1em}.pp-id td{padding:1.5px 4px;vertical-align:top}.pp-id td.k{width:26%;font-weight:700;white-space:nowrap}.pp-id td.c{width:2%}',
    '.pp-rule{border:0;border-top:1.5pt solid #000;margin:4px 0 8px}',
    '.pp-foot{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:9pt;color:#444}'
  ].join('\n');
  function ensureCss() {
    if (document.getElementById('pp-css')) return;
    var s = document.createElement('style'); s.id = 'pp-css'; s.textContent = SHEET_CSS; document.head.appendChild(s);
  }

  function headerHtml(meta, o) {
    if (!meta) return '';
    var rtl = o.arab, L = rtl
      ? { mk: 'المادة', dsn: 'المدرس', lvl: 'المستوى', cls: 'الصف', day: 'اليوم', time: 'الوقت', ex: 'الاختبار', uts: 'الاختبار النصفي', uas: 'الاختبار النهائي', ta: 'العام الدراسي' }
      : { mk: 'Mata Kuliah', dsn: 'Dosen', lvl: 'Semester', cls: 'Kelas', day: 'Hari / Waktu', time: '', ex: 'Ujian', uts: 'Ujian Tengah Semester (UTS)', uas: 'Ujian Akhir Semester (UAS)', ta: 'Tahun Akademik' };
    var h = '';
    if (meta.kop) h += '<div class="pp-kop"><img src="' + meta.kop + '" alt=""></div>';
    var jenis = meta.jenis === 'UAS' ? L.uas : L.uts;
    h += '<div style="text-align:center;font-weight:700;margin:6px 0 2px;font-size:1.08em">' + esc(jenis) + (meta.ta ? ' — ' + esc(meta.ta) : '') + '</div>';
    function row(k, v) { return v ? '<tr><td class="k">' + k + '</td><td class="c">:</td><td>' + (hasAr(v) ? arHtml(v) : esc(v)) + '</td></tr>' : ''; }
    var waktu = [meta.hari, meta.waktu].filter(Boolean).join(rtl ? ' / ' : ', ');
    h += '<table class="pp-id">' + row(L.mk, meta.mk) + row(L.dsn, meta.dosen) + row(L.cls + ' / ' + L.lvl, [meta.kelas, meta.smt].filter(Boolean).join(' / ')) + row(L.day, waktu) + '</table><hr class="pp-rule">';
    return h;
  }

  function mkSheet(o, px, rtl) {
    var s = document.createElement('div');
    s.className = 'pp-sheet' + (rtl ? ' pp-rtl' : '');
    s.style.fontSize = (o.font * 96 / 72) + 'px'; s.style.lineHeight = o.spasi;
    s.style.setProperty('--gap', px.gap + 'px'); s.style.setProperty('--qgap', px.qgap + 'px');
    s.style.padding = px.m + 'px';
    return s;
  }

  /** layout: kembalikan {pages:[HTMLElement], jumlah, overflow, opts} */
  function layout(model, meta, o) {
    ensureCss();
    o = Object.assign({}, DEFAULTS, o || {});
    var mPx = o.margin * MM, innerW = PAGE_W - 2 * mPx, gap = o.kolom === 2 ? 22 : 0, colW = o.kolom === 2 ? (innerW - gap) / 2 : innerW;
    var px = { m: mPx, gap: gap, qgap: Math.round(o.font * 0.55) };
    var footH = 22, usableH = PAGE_H - 2 * mPx - footH;

    var stage = document.createElement('div');
    stage.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(stage);
    function measurer(w) {
      var s = mkSheet(o, px, o.arab); s.style.width = (w + 2 * mPx) + 'px'; s.style.height = 'auto'; s.style.overflow = 'visible';
      var inner = document.createElement('div'); inner.style.width = w + 'px'; s.appendChild(inner); stage.appendChild(s); return inner;
    }
    var mCol = measurer(colW), mFull = measurer(innerW);
    function height(html, wide) {
      var m = wide ? mFull : mCol; m.innerHTML = html; var h = m.getBoundingClientRect().height;
      var cs = getComputedStyle(m.firstElementChild || m), mb = parseFloat(cs.marginBottom) || 0, mt = parseFloat(cs.marginTop) || 0;
      return Math.ceil(h + mb + mt);
    }
    // tinggi header (halaman 1)
    var hdrHtml = headerHtml(meta, o), hdrH = 0;
    if (hdrHtml) {
      mFull.innerHTML = hdrHtml; var imgs = mFull.querySelectorAll('img');
      hdrH = Math.ceil(mFull.getBoundingClientRect().height);
      if (imgs.length && !imgs[0].complete) hdrH += 90;       // perkiraan bila gambar belum siap (dikoreksi saat render akhir)
    }

    // siapkan item dengan tinggi
    var qn = 0, items = [];
    model.blocks.forEach(function (b) {
      if (b.t === 'q') qn++;
      var wide = b.t === 'table' || b.t === 'img' || (b.t === 'q' && b.wide);
      var html = blockHtml(b, o, qn), hgt = height(html, wide && o.kolom === 2);
      if (!wide && hgt > usableH * 0.98) wide = true;
      items.push({ b: b, html: html, wide: wide && o.kolom === 2, h: hgt });
    });

    // kemas
    var pages = [], cur = null, overflow = false;
    function newPage() {
      var first = pages.length === 0;
      cur = { top: first ? hdrH : 0, bands: [], first: first, y: 0, band: null, col: 0 };
      cur.avail = usableH - cur.top; cur.y = 0; pages.push(cur);
    }
    function newBand() { cur.band = { cols: [[], []], hs: [0, 0], y0: cur.y }; cur.bands.push(cur.band); cur.col = 0; }
    newPage(); newBand();
    items.forEach(function (it) {
      if (it.wide) {
        var used = cur.band && (cur.band.hs[0] || cur.band.hs[1]) ? Math.max(cur.band.hs[0], cur.band.hs[1]) : 0;
        if (cur.band && !cur.band.cols[0].length && !cur.band.cols[1].length) { cur.bands.pop(); }
        else cur.y = cur.band.y0 + used;
        if (cur.y + it.h > cur.avail && cur.y > 0) { newPage(); }
        cur.bands.push({ wide: it, y0: cur.y }); cur.y += it.h; if (cur.y > cur.avail) overflow = true;
        newBand(); cur.band.y0 = cur.y; return;
      }
      var b = cur.band, c = cur.col;
      if (b.hs[c] + it.h + b.y0 > cur.avail) {
        if (c === 0 && o.kolom === 2) { cur.col = 1; c = 1; }
        if (b.hs[c] + it.h + b.y0 > cur.avail) { newPage(); newBand(); b = cur.band; c = 0; if (it.h > cur.avail) overflow = true; }
      }
      b.cols[c].push(it); b.hs[c] += it.h;
    });
    document.body.removeChild(stage);

    // render
    var out = [], total = pages.length;
    pages.forEach(function (p, idx) {
      var s = mkSheet(o, px, o.arab);
      var body = document.createElement('div'); body.className = 'pp-body-wrap';
      var html = '';
      if (p.first && hdrHtml) html += '<div class="pp-head">' + hdrHtml + '</div>';
      p.bands.forEach(function (bd) {
        if (bd.wide) html += '<div class="pp-full">' + bd.wide.html + '</div>';
        else if (bd.cols[0].length || bd.cols[1].length) {
          html += '<div class="pp-band">' + bd.cols.slice(0, o.kolom).map(function (col) { return '<div class="pp-col">' + col.map(function (i) { return i.html; }).join('') + '</div>'; }).join('') + '</div>';
        }
      });
      body.innerHTML = html; s.appendChild(body);
      var f = document.createElement('div'); f.className = 'pp-foot'; f.style.bottom = (mPx * 0.45) + 'px';
      f.textContent = o.arab ? 'صفحة ' + (idx + 1) + ' من ' + total : 'Halaman ' + (idx + 1) + ' dari ' + total;
      s.appendChild(f); out.push(s);
    });
    return { pages: out, jumlah: total, overflow: overflow, opts: o };
  }

  /** cari pengaturan paling longgar yang muat ≤ target halaman */
  function fit(model, meta, o) {
    o = Object.assign({}, DEFAULTS, o || {});
    var steps = FIT_STEPS.filter(function (s, i) { return i === 0 || s.font <= o.font; });
    var best = null;
    for (var i = 0; i < steps.length; i++) {
      var r = layout(model, meta, Object.assign({}, o, steps[i], { font: Math.min(o.font, steps[i].font) }));
      best = r; best.langkah = i;
      if (r.jumlah <= o.target && !r.overflow) { best.muat = true; return best; }
    }
    best.muat = best.jumlah <= o.target && !best.overflow;
    return best;
  }

  /* ---------- pemeriksaan keutuhan teks ---------- */
  function tokens(s) { return (String(s).toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').match(/[\p{L}\p{N}]+/gu) || []); }
  function integrity(model, o) {
    var src = tokens(model.rawText || ''), dst = [];
    model.blocks.forEach(function (b) {
      if (b.t === 'q') { dst = dst.concat(tokens(String(b.n)), tokens(plain(b.stem))); b.opts.forEach(function (x, i) { dst = dst.concat([String.fromCharCode(97 + i)], tokens(plain(x.html))); }); b.extra.forEach(function (e) { dst = dst.concat(tokens(plain(e.html))); }); }
      else dst = dst.concat(tokens(plain(b.html)));
    });
    var bag = {}, miss = {}, extra = {};
    dst.forEach(function (w) { bag[w] = (bag[w] || 0) + 1; });
    src.forEach(function (w) { if (bag[w] > 0) bag[w]--; else miss[w] = (miss[w] || 0) + 1; });
    var ex = 0; Object.keys(bag).forEach(function (w) { if (bag[w] > 0) { extra[w] = bag[w]; ex += bag[w]; } });
    var m = Object.keys(miss).reduce(function (a, k) { return a + miss[k]; }, 0);
    var tot = Math.max(src.length, 1);
    return { sumber: src.length, hasil: dst.length, hilang: m, lebih: ex, persen: Math.max(0, Math.round((1 - m / tot) * 1000) / 10), contohHilang: Object.keys(miss).slice(0, 12), contohLebih: Object.keys(extra).slice(0, 12) };
  }

  /* ============================================================
   *  4. EKSPOR
   * ============================================================ */
  function nextFrame() { return new Promise(function (r) { requestAnimationFrame(function () { setTimeout(r, 0); }); }); }
  function waitImgs(el) { return Promise.all(Array.prototype.map.call(el.querySelectorAll('img'), function (i) { return i.complete ? 1 : new Promise(function (r) { i.onload = i.onerror = r; }); })); }

  function canvasOf(sheet, scale) {
    var wrap = document.createElement('div'); wrap.style.cssText = 'position:fixed;left:-99999px;top:0';
    var c = sheet.cloneNode(true); wrap.appendChild(c); document.body.appendChild(wrap);
    return Promise.all([lib('h2c'), document.fonts && document.fonts.ready, waitImgs(c)]).then(function () {
      return window.html2canvas(c, { scale: scale, backgroundColor: '#ffffff', useCORS: true, logging: false, width: PAGE_W, height: PAGE_H });
    }).then(function (cv) { document.body.removeChild(wrap); return cv; }, function (e) { document.body.removeChild(wrap); throw e; });
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function toPdf(pages, name, dpi, onProg) {
    var scale = (dpi || 200) / 96;
    return Promise.all([lib('jspdf'), lib('h2c')]).then(function () {
      var jsPDF = window.jspdf.jsPDF, pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
      var chain = Promise.resolve();
      pages.forEach(function (p, i) {
        chain = chain.then(function () { onProg && onProg(i, pages.length); return canvasOf(p, scale); }).then(function (cv) {
          if (i) pdf.addPage('a4', 'portrait');
          pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297, undefined, 'FAST'); cv.width = cv.height = 0;
          return nextFrame();
        });
      });
      return chain.then(function () { return pdf.output('blob'); });
    }).then(function (b) { if (name) download(b, name); return b; });
  }
  function toImages(pages, name, fmt, dpi) {
    var scale = (dpi || 200) / 96, mime = fmt === 'jpg' ? 'image/jpeg' : 'image/png';
    return Promise.all([lib('jszip'), lib('h2c')]).then(function () {
      var zip = new window.JSZip(), chain = Promise.resolve();
      pages.forEach(function (p, i) {
        chain = chain.then(function () { return canvasOf(p, scale); }).then(function (cv) {
          return new Promise(function (res) { cv.toBlob(function (b) { zip.file(name + '-hal' + (i + 1) + '.' + fmt, b); cv.width = cv.height = 0; res(); }, mime, 0.92); });
        });
      });
      return chain.then(function () { return pages.length === 1 ? null : zip.generateAsync({ type: 'blob' }); });
    }).then(function (zb) {
      if (zb) { download(zb, name + '-' + fmt + '.zip'); return; }
      return canvasOf(pages[0], scale).then(function (cv) { cv.toBlob(function (b) { download(b, name + '.' + fmt); }, mime, 0.92); });
    });
  }
  function toPrint(pages) {
    var w = window.open('', '_blank'); if (!w) throw new Error('Pop-up diblokir browser. Izinkan pop-up untuk situs ini lalu coba lagi.');
    var fonts = Array.prototype.map.call(document.querySelectorAll('style#ukfonts'), function (s) { return s.outerHTML; }).join('');
    var css = Array.prototype.map.call(document.querySelectorAll('link[rel=stylesheet]'), function (l) { return '<link rel="stylesheet" href="' + l.href + '">'; }).join('');
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Cetak Soal</title>' + css + fonts + '<style>' + SHEET_CSS + '@page{size:A4;margin:0}html,body{margin:0;background:#fff}.pp-sheet{page-break-after:always;break-after:page}.pp-sheet:last-child{page-break-after:auto}@media screen{body{background:#e9edf3;padding:12px}.pp-sheet{margin:0 auto 12px;box-shadow:0 2px 10px rgba(0,0,0,.2)}}</style></head><body>' + pages.map(function (p) { return p.outerHTML; }).join('') + '</body></html>');
    w.document.close();
    var go = function () { try { w.focus(); w.print(); } catch (e) { } };
    if (w.document.fonts && w.document.fonts.ready) w.document.fonts.ready.then(function () { setTimeout(go, 300); }); else setTimeout(go, 800);
  }

  /* ---- DOCX (dapat disunting di Word) ---- */
  function toDocx(model, meta, o, name) {
    o = Object.assign({}, DEFAULTS, o || {});
    return lib('docx').then(function () {
      var D = window.docx, rtl = !!o.arab, pt = o.font, sz = Math.round(pt * 2);
      function runsFrom(html, base) {
        var d = document.createElement('div'), runs = []; d.innerHTML = html;
        function walk(n, st) {
          n.childNodes.forEach(function (c) {
            if (c.nodeType === 3) {
              var t = c.nodeValue; if (!t) return;
              var re = new RegExp(AR_RUN.source, 'g'), last = 0, m;
              function push(txt, ar) { if (txt) runs.push(new D.TextRun(Object.assign({ text: txt, size: sz, bold: st.b, italics: st.i, underline: st.u ? {} : undefined, subScript: st.sub, superScript: st.sup, font: { ascii: 'Cambria', hAnsi: 'Cambria', cs: 'Traditional Arabic' } }, ar ? { rightToLeft: true, size: Math.round(sz * 1.15), font: { ascii: 'Traditional Arabic', hAnsi: 'Traditional Arabic', cs: 'Traditional Arabic' } } : {}, base || {}))); }
              while ((m = re.exec(t))) { push(t.slice(last, m.index), false); push(m[0], true); last = m.index + m[0].length; }
              push(t.slice(last), false);
            } else if (c.nodeType === 1) {
              if (c.tagName === 'BR') { runs.push(new D.TextRun({ break: 1 })); return; }
              if (c.tagName === 'IMG') { var im = imgRun(c); if (im) runs.push(im); return; }
              var s2 = Object.assign({}, st);
              if (/^(B|STRONG)$/.test(c.tagName)) s2.b = true; if (/^(I|EM)$/.test(c.tagName)) s2.i = true; if (c.tagName === 'U') s2.u = true; if (c.tagName === 'SUB') s2.sub = true; if (c.tagName === 'SUP') s2.sup = true;
              walk(c, s2);
            }
          });
        }
        walk(d, {}); return runs;
      }
      function imgRun(img) {
        try {
          var m = /^data:image\/(png|jpe?g|gif);base64,(.*)$/i.exec(img.getAttribute('src') || ''); if (!m) return null;
          var bin = atob(m[2]), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          var w = img.naturalWidth || 300, h = img.naturalHeight || 200, mw = o.kolom === 2 ? 240 : 480, sc = Math.min(1, mw / w, 220 / h);
          return new D.ImageRun({ data: u, transformation: { width: Math.round(w * sc), height: Math.round(h * sc) }, type: m[1].replace('jpeg', 'jpg') });
        } catch (e) { return null; }
      }
      function para(html, opt) { return new D.Paragraph(Object.assign({ children: runsFrom(html), spacing: { after: 60, line: Math.round(240 * o.spasi) }, bidirectional: rtl, alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.JUSTIFIED }, opt || {})); }
      function tableFrom(html) {
        var d = document.createElement('div'); d.innerHTML = html; var t = d.querySelector('table'); if (!t) return null;
        var rows = Array.prototype.map.call(t.querySelectorAll('tr'), function (tr) {
          return new D.TableRow({ children: Array.prototype.map.call(tr.children, function (td) { return new D.TableCell({ children: [new D.Paragraph({ children: runsFrom(td.innerHTML, { size: Math.round(sz * 0.95) }) })], columnSpan: parseInt(td.getAttribute('colspan') || '1', 10) }); }) });
        });
        return new D.Table({ rows: rows, width: { size: 100, type: D.WidthType.PERCENTAGE } });
      }
      var head = [];
      if (meta && meta.kop) {
        var m = /^data:image\/(png|jpe?g);base64,(.*)$/i.exec(meta.kop);
        if (m) { var bin = atob(m[2]), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); var tmp = new Image(); tmp.src = meta.kop; var ratio = (tmp.naturalHeight || 200) / (tmp.naturalWidth || 1240); var wpx = Math.round((PAGE_W - 2 * o.margin * MM)); head.push(new D.Paragraph({ children: [new D.ImageRun({ data: u, transformation: { width: wpx, height: Math.round(wpx * ratio) }, type: m[1].replace('jpeg', 'jpg') })] })); }
      }
      var hh = document.createElement('div'); hh.innerHTML = headerHtml(Object.assign({}, meta, { kop: '' }), o);
      var jt = hh.firstElementChild; if (jt) head.push(new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: 100, after: 60 }, children: [new D.TextRun({ text: jt.textContent, bold: true, size: sz + 2 })] }));
      hh.querySelectorAll('.pp-id tr').forEach(function (tr) { head.push(new D.Paragraph({ bidirectional: rtl, children: runsFrom('<b>' + tr.children[0].innerHTML + '</b> : ' + tr.children[2].innerHTML), spacing: { after: 20 } })); });
      head.push(new D.Paragraph({ border: { bottom: { style: D.BorderStyle.SINGLE, size: 8, color: '000000', space: 1 } }, spacing: { after: 100 } }));

      var body = [], qn = 0;
      model.blocks.forEach(function (b) {
        if (b.t === 'h') body.push(para('<b>' + b.html + '</b>', { spacing: { before: 100, after: 60 }, keepNext: true, alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT }));
        else if (b.t === 'p') body.push(para(b.html));
        else if (b.t === 'table') { var tb = tableFrom(b.html); if (tb) body.push(tb); }
        else if (b.t === 'img') { var d = document.createElement('div'); d.innerHTML = b.html; var im = d.querySelector('img'); var r = im && imgRun(im); if (r) body.push(new D.Paragraph({ children: [r], alignment: D.AlignmentType.CENTER })); }
        else {
          qn++; var n = o.renumber ? qn : b.n;
          body.push(new D.Paragraph({ children: [new D.TextRun({ text: n + '.\t', bold: true, size: sz })].concat(runsFrom(b.stem)), tabStops: [{ type: D.TabStopType.LEFT, position: 360 }], indent: { left: 360, hanging: 360 }, spacing: { before: 60, after: 20, line: Math.round(240 * o.spasi) }, keepNext: b.opts.length > 0, keepLines: true, bidirectional: rtl, alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.JUSTIFIED }));
          b.extra.filter(function (e) { return e.before; }).forEach(function (e) { var tb2 = e.img ? null : tableFrom(e.html); if (tb2) body.push(tb2); });
          b.opts.forEach(function (x, i) { body.push(new D.Paragraph({ children: [new D.TextRun({ text: optLabel(i, o) + '\t', size: sz })].concat(runsFrom(x.html)), tabStops: [{ type: D.TabStopType.LEFT, position: 720 }], indent: { left: 720, hanging: 360 }, spacing: { after: 10, line: Math.round(240 * o.spasi) }, keepNext: i < b.opts.length - 1, keepLines: true, bidirectional: rtl })); });
          b.extra.filter(function (e) { return !e.before; }).forEach(function (e) { var tb3 = e.img ? null : tableFrom(e.html); if (tb3) body.push(tb3); });
        }
      });
      var mar = Math.round(o.margin * 56.7), page = { size: { width: 11906, height: 16838 }, margin: { top: mar, bottom: mar, left: mar, right: mar } };
      var sections = [{ properties: { page: page }, children: head }, { properties: { type: D.SectionType.CONTINUOUS, page: page, column: o.kolom === 2 ? { count: 2, space: 400, equalWidth: true } : undefined }, children: body }];
      var doc = new D.Document({ creator: 'Ujian Kampus', styles: { default: { document: { run: { font: 'Cambria', size: sz } } } }, sections: sections });
      return D.Packer.toBlob(doc);
    }).then(function (b) { if (name) download(b, name); return b; });
  }

  window.Rapi = {
    DEFAULTS: DEFAULTS, readFile: readFile, fromText: fromText, structure: structure, layout: layout, fit: fit, integrity: integrity,
    toPdf: toPdf, canvasOf: canvasOf, toImages: toImages, toPrint: toPrint, toDocx: toDocx, lib: lib, esc: esc, arHtml: arHtml, clean: clean, plain: plain, hasAr: hasAr, download: download, SHEET_CSS: SHEET_CSS, ensureCss: ensureCss, blockHtml: blockHtml
  };
})();
