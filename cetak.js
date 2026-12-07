/* Assist Notaris — cetak PDF: invoice, kwitansi, tanda terima dengan kop PPAT / Notaris (jsPDF lokal di lib/) */
(function () {
  'use strict';
  const C = window.Core;
  const BASE = new URL('lib/', document.baseURI).href;
  let libP = null;
  function loadLib() {
    if (window.jspdf) return Promise.resolve();
    if (libP) return libP;
    libP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = BASE + 'jspdf.umd.min.js'; s.onload = () => res(); s.onerror = () => { libP = null; rej(new Error('Pustaka PDF gagal dimuat')); }; document.head.appendChild(s); });
    return libP;
  }
  const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const rp = (n) => C.fmtRp(n).replace('Rp ', '') + ',00';
  const tglSlash = (iso) => { const d = C.parseIso(iso); return d ? `${C.pad(d.getDate())}/${C.pad(d.getMonth() + 1)}/${d.getFullYear()}` : ''; };
  const hex = (h, f) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const v = m ? m[1] : f; return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)]; };

  /** Nomor dokumen: 01/INV/PPAT-ESM/XII/2026 — urut per jenis + kop per tahun */
  function nextNomor(records, jenis, kopKey, prefix, tanggal) {
    const y = String(tanggal).slice(0, 4), m = Number(String(tanggal).slice(5, 7));
    const n = records.filter((r) => !r.deleted && r.kop === kopKey && r.nomorUrut && String(r.tanggal).slice(0, 4) === y).reduce((a, r) => Math.max(a, r.nomorUrut), 0) + 1;
    return { nomorUrut: n, nomor: `${C.pad(n)}/${jenis}/${prefix || 'KTR'}/${ROMAWI[m - 1] || ''}/${y}` };
  }
  function invoiceTotals(inv, payments) {
    const items = inv.items || [];
    const sum = (k) => items.filter((i) => (i.kelompok || 'jasa') === k).reduce((s, i) => s + (Number(i.qty) || 1) * (Number(i.harga) || 0), 0);
    const jasaBruto = sum('jasa'), titipan = sum('titipan'), diskon = Math.min(Number(inv.diskon) || 0, jasaBruto), jasa = jasaBruto - diskon, total = jasa + titipan;
    const dibayar = (payments || []).filter((p) => !p.deleted && p.invoiceId === inv.id).reduce((s, p) => s + (Number(p.jumlah) || 0), 0);
    return { jasaBruto, diskon, jasa, titipan, total, dibayar, sisa: Math.max(0, total - dibayar), lunas: total > 0 && dibayar >= total };
  }

  /* ---------- kop ---------- */
  function imgSize(dataUrl) {
    return new Promise((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res(null); im.src = dataUrl; });
  }
  async function kopHeader(doc, kop) {
    const W = 210, L = 18, R = 192;
    const gaya = kop.gaya || 'tengah';
    const ink = hex(kop.warnaNama, '1f1f1f'), aksen = hex(kop.warna, 'c39a35');
    let size = kop.logo ? await imgSize(kop.logo) : null;
    if (gaya === 'kiri') {
      if (size) { const h = 22, w = Math.min(34, (size.w / size.h) * h); doc.addImage(kop.logo, 'PNG', L, 9, w, h); }
      const cx = size ? 120 : W / 2;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...ink); doc.text(kop.nama || '', cx, 19, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...aksen); if (kop.tagline) doc.text(kop.tagline, cx, 25, { align: 'center' });
      doc.setFontSize(7.5); doc.setTextColor(40); if (kop.sub) doc.text(kop.sub, cx, 30, { align: 'center' });
      doc.setDrawColor(30); doc.setLineWidth(0.9); doc.line(L, 35, R, 35); doc.setLineWidth(0.25); doc.line(L, 36.4, R, 36.4);
      doc.setTextColor(0); return 42;
    }
    let y = 9;
    if (size) { const h = 17, w = (size.w / size.h) * h; doc.addImage(kop.logo, 'PNG', W / 2 - w / 2, y, w, h); y += h + 6; } else y += 4;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(...ink); doc.text(kop.nama || '', W / 2, y, { align: 'center' });
    if (kop.tagline) { y += 5; doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...aksen); doc.text(kop.tagline, W / 2, y, { align: 'center' }); }
    if (kop.sub) { y += 4.8; doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(30); doc.text(kop.sub, W / 2, y, { align: 'center' }); }
    y += 3.5; doc.setDrawColor(60); doc.setLineWidth(0.5); doc.line(L, y, R, y); doc.setTextColor(0);
    return y + 6;
  }
  function bankLines(kop) { return (kop.bank || []).filter((b) => b.bank || b.rek); }
  function footerKiri(doc, kop) {
    const y = 268, L = 18, R = 192;
    doc.setDrawColor(30); doc.setLineWidth(0.9); doc.line(L, y, R, y); doc.setLineWidth(0.25); doc.line(L, y + 1.3, R, y + 1.3);
    doc.setFontSize(8.5); doc.setFont('helvetica', 'bold');
    doc.text('Phone :', L, y + 7); doc.text('Bank Detail :', 100, y + 7); doc.text('Account Number :', 140, y + 7);
    doc.setFont('times', 'normal'); doc.setFontSize(8);
    if (kop.telepon) doc.text(kop.telepon, L, y + 12);
    bankLines(kop).forEach((b, i) => { doc.text(b.bank || '', 100, y + 12 + i * 4.5); doc.text(`${b.rek || ''}${b.an ? '/ ' + b.an : ''}`, 140, y + 12 + i * 4.5); });
  }
  function blokBank(doc, kop, y) {
    const L = 18;
    doc.setFontSize(8.5); doc.setFont('helvetica', 'bold'); doc.text('Phone :', L, y); doc.text('Bank Detail :', 100, y);
    doc.setFont('helvetica', 'normal'); if (kop.telepon) doc.text(kop.telepon, L, y + 5);
    bankLines(kop).forEach((b, i) => { doc.text(b.bank || '', 100, y + 5 + i * 4.6); if (b.rek) doc.text(`${b.rek}${b.an ? '/' + b.an : ''}`, 192, y + 5 + i * 4.6, { align: 'right' }); });
    return y + 8 + bankLines(kop).length * 4.6;
  }
  function tandaTangan(doc, kop, y, kiri, kanan, tanggal, namaKiri, namaKanan) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text(`${kop.kota || ''}, ${C.fmtDateLong(tanggal)}`, 160, y, { align: 'center' });
    doc.text(kiri, 50, y + 5, { align: 'center' }); doc.text(kanan, 160, y + 5, { align: 'center' });
    if (namaKiri || namaKanan) {
      doc.setFont('helvetica', 'bold');
      if (namaKiri) { doc.text(namaKiri, 50, y + 30, { align: 'center' }); const w = doc.getTextWidth(namaKiri); doc.line(50 - w / 2, y + 31, 50 + w / 2, y + 31); }
      if (namaKanan) { doc.text(namaKanan, 160, y + 30, { align: 'center' }); const w = doc.getTextWidth(namaKanan); doc.line(160 - w / 2, y + 31, 160 + w / 2, y + 31); }
      doc.setFont('helvetica', 'normal');
    }
    return y + 36;
  }
  function judul(doc, kop, teks, y) {
    if ((kop.gaya || 'tengah') === 'kiri') { doc.setFont('times', 'bold'); doc.setFontSize(18); } else { doc.setFont('helvetica', 'bold'); doc.setFontSize(13); }
    doc.text(teks, 105, y, { align: 'center' }); doc.setFont('helvetica', 'normal');
    return y + 7;
  }
  function newDoc() { const { jsPDF } = window.jspdf; return new jsPDF({ unit: 'mm', format: 'a4' }); }

  /* ---------- INVOICE ---------- */
  async function invoice(inv, kop, payments) {
    await loadLib(); const doc = newDoc(); const L = 18, R = 192; const gaya = kop.gaya || 'tengah';
    let y = await kopHeader(doc, kop);
    y = judul(doc, kop, 'INVOICE', y + 2);
    doc.setFontSize(9);
    if (gaya === 'kiri') {
      const rows = [['Nomor', inv.nomor], ['Tanggal', C.fmtDateLong(inv.tanggal)], ['Kepada', inv.kepada]];
      if (inv.alamat) rows.push(['Alamat', inv.alamat]);
      if (inv.jatuhTempo) rows.push(['Jatuh tempo', C.fmtDateLong(inv.jatuhTempo)]);
      let yy = y;
      rows.forEach(([a, b]) => { const ls = doc.splitTextToSize(String(b || ''), R - 152); doc.text(a, 112, yy); doc.text(':', 148, yy); doc.text(ls, 150, yy); yy += ls.length * 5; });
      y = Math.max(y + 18, yy + 3);
    } else {
      const al = String(kop.alamat || '').split('\n').filter(Boolean);
      al.forEach((t, i) => { doc.setFont('times', i === al.length - 1 ? 'italic' : 'normal'); doc.text(t, L, y + i * 4.6); });
      doc.setFont('times', 'normal');
      const rows = [['Invoice', inv.nomor], ['Tanggal', tglSlash(inv.tanggal)], ['Kepada', inv.kepada]];
      if (inv.alamat) rows.push(['Alamat', inv.alamat]);
      if (inv.jatuhTempo) rows.push(['Jatuh tempo', tglSlash(inv.jatuhTempo)]);
      let yy = y;
      rows.forEach(([a, b]) => { const ls = doc.splitTextToSize(String(b || ''), R - 147); doc.text(a, 125, yy); doc.text(':', 143.5, yy); doc.text(ls, 147, yy); yy += ls.length * 4.6; });
      y = Math.max(y + al.length * 4.6, yy) + 4;
    }
    // tabel
    const X = { no: L, desk: L + 9, price: L + 103, amt: L + 133, rp: L + 135 };
    doc.setFont('helvetica', 'normal'); doc.setFontSize(gaya === 'kiri' ? 9 : 8.5); doc.setLineWidth(0.2); doc.setDrawColor(40);
    const head = (yy) => {
      doc.setFont('helvetica', 'bold'); const h = 6.5;
      doc.rect(L, yy, R - L, h); [X.desk, X.price, X.amt].forEach((x) => doc.line(x, yy, x, yy + h));
      const cy = yy + 4.5;
      if (gaya === 'kiri') { doc.text('No.', X.no + 1, cy); doc.text('Deskripsi', (X.desk + X.price) / 2, cy, { align: 'center' }); doc.text('Price', (X.price + X.amt) / 2, cy, { align: 'center' }); doc.text('Amount', (X.amt + R) / 2, cy, { align: 'center' }); }
      else { doc.setFont('helvetica', 'normal'); doc.text('No', X.no + 1, cy); doc.text('Deskripsi', X.desk + 1, cy); doc.text('Price @', X.price + 1, cy); doc.text('Amount', (X.amt + R) / 2, cy, { align: 'center' }); }
      doc.setFont('helvetica', 'normal'); return yy + h;
    };
    const row = (yy, no, desk, price, amount, opts = {}) => {
      let lines = doc.splitTextToSize(String(desk || ''), X.price - X.desk - 2);
      if (opts.rincian) String(opts.rincian).split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => { lines = lines.concat(doc.splitTextToSize('- ' + l, X.price - X.desk - 5).map((t, i) => (i ? '  ' : '') + t)); });
      const h = Math.max(5.2, lines.length * 4.2 + 1.2);
      if (yy + h > 255) { doc.addPage(); yy = 20; yy = head(yy); }
      [L, X.desk, X.price, X.amt, R].forEach((x) => doc.line(x, yy, x, yy + h));
      if (opts.bottom !== false) doc.line(L, yy + h, R, yy + h);
      const cy = yy + 3.8;
      if (opts.bold) doc.setFont('helvetica', 'bold');
      if (no !== '' && no != null) doc.text(String(no), X.no + 2.5, cy);
      doc.text(lines, X.desk + 1, cy);
      if (price !== '' && price != null) doc.text(String(price), X.amt - 1.5, cy, { align: 'right' });
      if (amount !== '' && amount != null) { doc.text('Rp', X.rp, cy); doc.text(String(amount), R - 1.5, cy, { align: 'right' }); }
      doc.setFont('helvetica', 'normal');
      return yy + h;
    };
    const sumRow = (yy, label, amount, italic) => {
      const h = 5.2; doc.rect(X.price, yy, R - X.price, h); doc.line(X.amt, yy, X.amt, yy + h);
      doc.text(label, X.amt - 1.5, yy + 3.8, { align: 'right' }); doc.setFont('helvetica', italic ? 'italic' : 'normal');
      doc.text('Rp', X.rp, yy + 3.8); doc.text(amount, R - 1.5, yy + 3.8, { align: 'right' }); doc.setFont('helvetica', 'normal');
      return yy + h;
    };
    y = head(y);
    const groups = [['jasa', inv.labelJasa || ''], ['titipan', inv.labelTitipan || 'PPH dan BPHTB']].map(([k, lb]) => [k, lb, (inv.items || []).filter((i) => (i.kelompok || 'jasa') === k)]).filter((g) => g[2].length);
    const t = invoiceTotals(inv, payments);
    groups.forEach(([k, lb, items], gi) => {
      if (gi === 0 && inv.info) y = row(y, '', inv.info, '', '');
      if (lb && (gi > 0 || groups.length > 1)) y = row(y, '', lb, '', '');
      items.forEach((it, i) => {
        const q = Number(it.qty) || 1, h = Number(it.harga) || 0;
        const sat = it.satuan ? ' ' + it.satuan : '';
        const price = gaya === 'kiri' && q === 1 && !sat ? '' : (q > 1 || sat ? `${String(q).replace(".", ",")}${sat} x ${C.fmtRp(h).replace('Rp ', '')}` : C.fmtRp(h).replace('Rp ', ''));
        y = row(y, i + 1, it.desk, price, rp(q * h), { rincian: it.rincian });
      });
      if (groups.length > 1) y = sumRow(y, 'SUB TOTAL', rp(k === 'jasa' ? t.jasaBruto : t.titipan), true);
    });
    if (t.diskon) y = sumRow(y, 'DISKON', '- ' + rp(t.diskon));
    if (gaya === 'kiri') {
      doc.setLineWidth(0.6); doc.rect(L, y + 1, R - L, 6.5); doc.line(X.amt, y + 1, X.amt, y + 7.5); doc.setLineWidth(0.2);
      doc.setFont('helvetica', 'bold'); doc.text('TOTAL', (L + X.amt) / 2, y + 5.6, { align: 'center' }); doc.text('Rp', X.rp, y + 5.6); doc.text(rp(t.total), R - 1.5, y + 5.6, { align: 'right' });
      y += 13;
      [['Grand Total', rp(t.total)], ['Sudah Dibayarkan', t.dibayar ? rp(t.dibayar) : '-'], ['Pembayaran Selanjutnya', rp(t.sisa)]].forEach(([a, b]) => { doc.text(a, 52, y); doc.text('Rp', X.rp, y); doc.text(b, R - 1.5, y, { align: 'right' }); y += 5.5; });
      doc.setFont('helvetica', 'normal');
    } else {
      y = sumRow(y, 'TOTAL', rp(t.total), true);
      if (t.dibayar) { y = sumRow(y, 'DIBAYAR', rp(t.dibayar)); y = sumRow(y, 'SISA', rp(t.sisa)); }
    }
    if (inv.catatan) {
      y += 6; doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.text('note :', L, y); doc.setFont('helvetica', 'normal');
      String(inv.catatan).split('\n').forEach((ln) => { doc.splitTextToSize(ln, R - L - 10).forEach((s) => { y += 4.6; doc.text(s, L + 8, y); }); });
    }
    y += 9;
    if (gaya !== 'kiri') { y = blokBank(doc, kop, y) + 6; }
    if (y > 235) { doc.addPage(); y = 25; }
    tandaTangan(doc, kop, y, 'Yang Menyerahkan', 'Yang Menerima', inv.tanggal, inv.ttdKiri, inv.ttdKanan);
    if (gaya === 'kiri') footerKiri(doc, kop);
    return doc;
  }

  /* ---------- KWITANSI ---------- */
  async function kwitansi(pay, kop, opts = {}) {
    await loadLib(); const doc = newDoc(); const L = 18, R = 192;
    let y = await kopHeader(doc, kop);
    y = judul(doc, kop, 'KWITANSI', y + 3);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(`No. ${pay.nomor || ''}`, 105, y, { align: 'center' }); y += 9;
    const lab = (t, yy) => { doc.setFont('helvetica', 'normal'); doc.text(t, L, yy); doc.text(':', L + 38, yy); };
    lab('Sudah terima dari', y); doc.setFont('helvetica', 'bold'); doc.text(String(pay.dari || ''), L + 42, y); y += 9;
    lab('Uang sejumlah', y);
    const terb = (C.rupiahHuruf(pay.jumlah || 0) + '').replace(/^./, (c) => c.toUpperCase());
    const tl = doc.splitTextToSize('# ' + terb + ' #', R - L - 44);
    doc.setFillColor(...hex(kop.warnaLatar, 'f3efe4')); doc.rect(L + 41, y - 4.5, R - L - 41, tl.length * 5 + 2.5, 'F');
    doc.setFont('helvetica', 'bolditalic'); doc.text(tl, L + 43, y); y += tl.length * 5 + 6;
    lab('Untuk pembayaran', y); doc.setFont('helvetica', 'normal');
    const ul = doc.splitTextToSize(String(pay.untuk || ''), R - L - 44); doc.text(ul, L + 42, y); y += ul.length * 5 + 3;
    if (pay.metode) { lab('Cara pembayaran', y); doc.text(String(pay.metode), L + 42, y); y += 8; }
    y += 6;
    // kotak nominal
    doc.setLineWidth(0.6); doc.rect(L, y, 70, 13); doc.setLineWidth(0.2);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(C.fmtRp(pay.jumlah || 0) + ',-', L + 35, y + 8.7, { align: 'center' });
    doc.setFontSize(9.5); doc.setFont('helvetica', 'normal');
    doc.text(`${kop.kota || ''}, ${C.fmtDateLong(pay.tanggal)}`, 160, y + 1, { align: 'center' });
    doc.text('Yang Menerima,', 160, y + 7, { align: 'center' });
    if (opts.penerima) { doc.setFont('helvetica', 'bold'); doc.text(opts.penerima, 160, y + 33, { align: 'center' }); const w = doc.getTextWidth(opts.penerima); doc.line(160 - w / 2, y + 34, 160 + w / 2, y + 34); }
    y += 44;
    if (pay.ref) { doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(90); doc.text(pay.ref, L, y); doc.setTextColor(0); }
    if ((kop.gaya || 'tengah') === 'kiri') footerKiri(doc, kop); else blokBank(doc, kop, Math.max(y + 8, 240));
    return doc;
  }

  /* ---------- TANDA TERIMA ---------- */
  async function tandaTerima(tt, kop) {
    await loadLib(); const doc = newDoc(); const L = 18, R = 192;
    let y = await kopHeader(doc, kop);
    y = judul(doc, kop, 'TANDA TERIMA', y + 3);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(`No. ${tt.nomor || ''}`, 105, y, { align: 'center' }); y += 9;
    const serah = tt.arah === 'serah';
    const kv = [[serah ? 'Diserahkan kepada' : 'Telah terima dari', tt.pihak], ['Berkas', tt.berkas], ['Tanggal', C.fmtDateLong(tt.tanggal)]].filter((r) => r[1]);
    kv.forEach(([a, b]) => { doc.text(a, L, y); doc.text(':', L + 38, y); doc.setFont('helvetica', 'bold'); doc.splitTextToSize(String(b), R - L - 44).forEach((s, i) => doc.text(s, L + 42, y + i * 4.6)); doc.setFont('helvetica', 'normal'); y += 6; });
    y += 2; doc.text(serah ? 'Dokumen-dokumen sebagai berikut telah diserahkan:' : 'Berupa dokumen-dokumen sebagai berikut:', L, y); y += 4;
    const X = { no: L, nama: L + 10, jml: L + 118, ket: L + 136 };
    const hd = (yy) => { doc.setFont('helvetica', 'bold'); doc.setFillColor(238, 238, 238); doc.rect(L, yy, R - L, 6.5, 'FD'); [X.nama, X.jml, X.ket].forEach((x) => doc.line(x, yy, x, yy + 6.5)); doc.text('No', X.no + 2, yy + 4.5); doc.text('Nama Dokumen', X.nama + 1.5, yy + 4.5); doc.text('Jumlah', X.jml + 1.5, yy + 4.5); doc.text('Keterangan', X.ket + 1.5, yy + 4.5); doc.setFont('helvetica', 'normal'); return yy + 6.5; };
    y = hd(y + 1);
    (tt.items || []).forEach((it, i) => {
      const nl = doc.splitTextToSize(String(it.nama || ''), X.jml - X.nama - 3), kl = doc.splitTextToSize(String(it.ket || ''), R - X.ket - 3);
      const h = Math.max(nl.length, kl.length) * 4.3 + 2.2;
      if (y + h > 225) { doc.addPage(); y = hd(20); }
      doc.rect(L, y, R - L, h); [X.nama, X.jml, X.ket].forEach((x) => doc.line(x, y, x, y + h));
      doc.text(String(i + 1), X.no + 2.5, y + 4.2); doc.text(nl, X.nama + 1.5, y + 4.2); doc.text(String(it.jumlah || '1'), X.jml + 1.5, y + 4.2); doc.text(kl, X.ket + 1.5, y + 4.2);
      y += h;
    });
    if (tt.catatan) { y += 6; doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.splitTextToSize('Catatan: ' + tt.catatan, R - L).forEach((s) => { doc.text(s, L, y); y += 4.4; }); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); }
    y += 10; if (y > 228) { doc.addPage(); y = 25; }
    const kiri = serah ? tt.petugas : tt.pihak, kanan = serah ? tt.pihak : tt.petugas;
    tandaTangan(doc, kop, y, 'Yang Menyerahkan', 'Yang Menerima', tt.tanggal, kiri, kanan);
    if ((kop.gaya || 'tengah') === 'kiri') footerKiri(doc, kop);
    return doc;
  }

  async function toBlob(doc) { return doc.output('blob'); }
  async function assetDataUrl(path) {
    const b = await (await fetch(path)).blob();
    return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
  }
  async function fileToPngDataUrl(file, max = 500) {
    const url = URL.createObjectURL(file); const im = new Image();
    await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(new Error('Gambar tidak bisa dibaca')); im.src = url; });
    const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return c.toDataURL('image/png');
  }
  window.Cetak = { invoice, kwitansi, tandaTerima, toBlob, nextNomor, invoiceTotals, assetDataUrl, fileToPngDataUrl, ROMAWI };
})();
