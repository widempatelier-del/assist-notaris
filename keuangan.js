/* Assist Notaris — Fase 2: invoice, pembayaran/kwitansi, setoran pajak titipan, tanda terima, kop dokumen */
window.AppKeuangan = function (A, H) {
  'use strict';
  const { C, $, $$, esc, get, all, kantor, userName, save, log, can, toast, openSheet, closeSheet, formData, field, download, setTitle, rerender, Views } = A;
  const K = window.Cetak;
  const today = () => C.isoDate();
  const KOP_LABEL = { ppat: 'Kop PPAT', notaris: 'Kop Notaris' };
  const kopOf = (key) => Object.assign({ gaya: key === 'notaris' ? 'kiri' : 'tengah', prefix: key === 'notaris' ? 'NOT' : 'PPAT', nama: kantor().namaNotaris || '', kota: '', bank: [] }, (kantor().kop || {})[key] || {});
  const kopKeyFor = (b) => (b && b.kategori === 'ppat' ? 'ppat' : 'notaris');
  const pays = () => all('bayar');
  const tot = (inv) => K.invoiceTotals(inv, pays());
  const setorOf = (inv) => all('setor').filter((s) => s.invoiceId === inv.id).reduce((a, s) => a + (Number(s.jumlah) || 0), 0);
  const titipanDiterima = (inv) => { const t = tot(inv); return Math.min(t.titipan, t.dibayar); };
  const statusBadge = (inv) => { const t = tot(inv); return t.lunas ? '<span class="b ok">Lunas</span>' : t.dibayar ? '<span class="b warn">Sebagian</span>' : '<span class="b bad">Belum bayar</span>'; };
  const fileName = (s) => String(s).replace(/[\\/:*?"<>|]+/g, '-');
  const canKeu = () => can('keuangan');

  const PRESET = {
    ajb: { info: 'NJOP Rp. ', items: [['Validasi SPPT dan Pengecekan Sertipikat', 'jasa'], ['Validasi dan Verifikasi BPHTB, PPh', 'jasa'], ['Biaya AJB', 'jasa'], ['Balik Nama di BPN', 'jasa'], ['Pajak PPh', 'titipan'], ['BPHTB', 'titipan']] },
    hibah: { info: 'NJOP Rp. ', items: [['Validasi SPPT dan Pengecekan Sertipikat', 'jasa'], ['Validasi dan Verifikasi BPHTB', 'jasa'], ['Biaya Akta Hibah', 'jasa'], ['Balik Nama di BPN', 'jasa'], ['BPHTB', 'titipan']] },
    aphb: { info: 'NJOP Rp. ', items: [['Pengecekan Sertipikat', 'jasa'], ['Biaya APHB', 'jasa'], ['Pendaftaran di BPN', 'jasa'], ['BPHTB', 'titipan']] },
    apht: { info: '', items: [['Pengecekan Sertipikat', 'jasa'], ['Biaya APHT / SKMHT', 'jasa'], ['Pendaftaran Hak Tanggungan (HT-el)', 'jasa']] },
    pt: { info: '', items: [['Biaya Akta Pendirian PT', 'jasa'], ['Pengesahan Kemenkum (AHU)', 'jasa'], ['NIB / OSS', 'jasa'], ['NPWP Badan', 'jasa']] },
    cv: { info: '', items: [['Biaya Akta Pendirian CV', 'jasa'], ['Pendaftaran SABU (AHU)', 'jasa'], ['NIB / OSS', 'jasa'], ['NPWP Badan', 'jasa']] },
  };

  async function downloadPdf(promise, name) {
    try { toast('Menyiapkan PDF…', 1500); const doc = await promise; download(doc.output('blob'), fileName(name) + '.pdf'); }
    catch (e) { toast('PDF gagal: ' + e.message); }
  }
  const pdfInvoice = (inv) => downloadPdf(K.invoice(inv, kopOf(inv.kop), pays()), `Invoice ${inv.nomor}`).then(() => log('Unduh invoice', inv.nomor));
  const pdfKwitansi = (p) => downloadPdf(K.kwitansi(p, kopOf(p.kop), { penerima: kopOf(p.kop).penerima || kantor().namaNotaris }), `Kwitansi ${p.nomor}`).then(() => log('Unduh kwitansi', p.nomor));
  const pdfTT = (tt) => downloadPdf(K.tandaTerima(tt, kopOf(tt.kop)), `Tanda Terima ${tt.nomor}`).then(() => log('Unduh tanda terima', tt.nomor));

  /* ================= TAB KEUANGAN DI BERKAS ================= */
  function berkasBody(b) {
    const invs = all('invoice').filter((i) => i.berkasId === b.id).sort((a, c) => String(a.tanggal).localeCompare(String(c.tanggal)));
    const ps = pays().filter((p) => p.berkasId === b.id).sort((a, c) => String(c.tanggal).localeCompare(String(a.tanggal)));
    const ss = all('setor').filter((s) => s.berkasId === b.id);
    const tts = all('tandaterima').filter((t) => t.berkasId === b.id).sort((a, c) => String(c.tanggal).localeCompare(String(a.tanggal)));
    const sum = invs.reduce((a, i) => { const t = tot(i); a.total += t.total; a.dibayar += t.dibayar; a.sisa += t.sisa; a.tit += titipanDiterima(i) - setorOf(i); return a; }, { total: 0, dibayar: 0, sisa: 0, tit: 0 });
    return `${canKeu() ? `<div class="grid g4" style="margin-bottom:14px"><div class="card kpi"><span>Total tagihan</span><b style="font-size:20px">${C.fmtRp(sum.total)}</b></div><div class="card kpi"><span>Sudah dibayar</span><b style="font-size:20px">${C.fmtRp(sum.dibayar)}</b></div><div class="card kpi ${sum.sisa ? 'bad' : ''}"><span>Sisa tagihan</span><b style="font-size:20px">${C.fmtRp(sum.sisa)}</b></div><div class="card kpi ${sum.tit > 0 ? 'warn' : ''}"><span>Titipan pajak belum disetor</span><b style="font-size:20px">${C.fmtRp(sum.tit)}</b></div></div>
      <div class="card" style="margin-bottom:14px"><h3>Invoice<span class="sp"></span><button class="btn sm pri" data-ku="invNew">+ Invoice</button></h3>
      ${invs.length ? `<div class="tw"><table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Kop</th><th class="right">Total</th><th class="right">Dibayar</th><th class="right">Sisa</th><th>Status</th><th></th></tr>${invs.map((i) => { const t = tot(i); return `<tr><td class="mono small nowrap">${esc(i.nomor)}</td><td class="nowrap">${C.fmtDate(i.tanggal)}</td><td class="small">${KOP_LABEL[i.kop]}</td><td class="right nowrap">${C.fmtRp(t.total)}</td><td class="right nowrap">${C.fmtRp(t.dibayar)}</td><td class="right nowrap">${C.fmtRp(t.sisa)}</td><td>${statusBadge(i)}</td><td class="right nowrap"><button class="btn sm" data-ku="invPdf" data-id="${i.id}">PDF</button><button class="btn sm" data-ku="invEdit" data-id="${i.id}">Ubah</button>${!t.lunas ? `<button class="btn sm ok" data-ku="bayar" data-id="${i.id}">Catat bayar</button>` : ''}${t.titipan ? `<button class="btn sm" data-ku="setor" data-id="${i.id}">Setor pajak</button>` : ''}</td></tr>`; }).join('')}</table></div>` : '<div class="empty">Belum ada invoice untuk berkas ini.</div>'}</div>
      <div class="card" style="margin-bottom:14px"><h3>Pembayaran &amp; kwitansi</h3>${ps.length ? `<table class="t"><tr><th>Tanggal</th><th>No. Kwitansi</th><th>Dari</th><th>Cara</th><th class="right">Jumlah</th><th></th></tr>${ps.map((p) => `<tr><td class="nowrap">${C.fmtDate(p.tanggal)}</td><td class="mono small">${esc(p.nomor)}</td><td>${esc(p.dari)}</td><td class="small">${esc(p.metode || '-')}</td><td class="right nowrap">${C.fmtRp(p.jumlah)}</td><td class="right nowrap"><button class="btn sm" data-ku="kwPdf" data-id="${p.id}">Kwitansi PDF</button>${H.isN() ? `<button class="btn sm ghost" data-ku="bayarDel" data-id="${p.id}">Hapus</button>` : ''}</td></tr>`).join('')}</table>` : '<div class="empty small">Belum ada pembayaran.</div>'}
      ${ss.length ? `<hr><h3 style="font-size:14px">Setoran pajak titipan</h3><table class="t small"><tr><th>Tanggal</th><th>Untuk</th><th>No. bukti</th><th class="right">Jumlah</th><th></th></tr>${ss.map((s) => `<tr><td>${C.fmtDate(s.tanggal)}</td><td>${esc(s.tujuan)}</td><td class="mono">${esc(s.bukti || '-')}</td><td class="right">${C.fmtRp(s.jumlah)}</td><td class="right">${H.isN() ? `<button class="btn sm ghost" data-ku="setorDel" data-id="${s.id}">Hapus</button>` : ''}</td></tr>`).join('')}</table>` : ''}</div>` : ''}
      <div class="card"><h3>Tanda terima dokumen<span class="sp"></span><button class="btn sm pri" data-ku="ttNew">+ Tanda terima</button></h3>${tts.length ? `<table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Jenis</th><th>Pihak</th><th>Dokumen</th><th></th></tr>${tts.map((t) => `<tr><td class="mono small">${esc(t.nomor)}</td><td>${C.fmtDate(t.tanggal)}</td><td>${t.arah === 'serah' ? '<span class="b info">Serah ke klien</span>' : '<span class="b acc">Terima dari klien</span>'}</td><td>${esc(t.pihak)}</td><td>${(t.items || []).length}</td><td class="right nowrap"><button class="btn sm" data-ku="ttPdf" data-id="${t.id}">PDF</button><button class="btn sm" data-ku="ttEdit" data-id="${t.id}">Ubah</button></td></tr>`).join('')}</table>` : '<div class="empty small">Belum ada tanda terima.</div>'}</div>`;
  }
  function bind(b, v) {
    $$('[data-ku]', v).forEach((btn) => (btn.onclick = (e) => {
      e.stopPropagation();
      const id = btn.dataset.id, act = btn.dataset.ku;
      if (act === 'invNew') editInvoice(null, b);
      if (act === 'invEdit') editInvoice(get(id), b);
      if (act === 'invPdf') pdfInvoice(get(id));
      if (act === 'bayar') addPayment(get(id), b);
      if (act === 'setor') addSetor(get(id), b);
      if (act === 'kwPdf') pdfKwitansi(get(id));
      if (act === 'ttNew') editTT(null, b);
      if (act === 'ttEdit') editTT(get(id), b);
      if (act === 'ttPdf') pdfTT(get(id));
      if (act === 'bayarDel' && confirm('Hapus pembayaran ini? Nomor kwitansinya tidak dipakai ulang.')) { A.remove(get(id)); log('Hapus pembayaran'); rerender(); }
      if (act === 'setorDel' && confirm('Hapus catatan setoran ini?')) { A.remove(get(id)); rerender(); }
    }));
  }
  const klien = (b) => { const ps = (b.pihak || []).map((bp) => get(bp.pihakId)).filter(Boolean); const p = ps.find((x) => /pembeli|klien|penerima|pemohon/i.test(((b.pihak || []).find((bp) => bp.pihakId === x.id) || {}).peran || '')) || ps[0]; return p ? `${p.jenis === 'badan' ? '' : C.sebutan(p) === 'Tuan' ? 'Bapak ' : 'Ibu '}${C.titleCase(p.nama)}` : ''; };

  /* ---------- editor invoice ---------- */
  function editInvoice(inv, b) {
    const isNew = !inv;
    if (isNew) {
      const pre = PRESET[b.layanan] || { info: '', items: [] };
      inv = { kop: kopKeyFor(b), tanggal: today(), kepada: klien(b), info: pre.info, labelJasa: '', labelTitipan: 'PPH dan BPHTB', items: pre.items.map(([desk, kelompok]) => ({ desk, kelompok, qty: 1, harga: '' })), catatan: '' };
      if (!inv.items.length) inv.items = [{ desk: '', kelompok: 'jasa', qty: 1, harga: '' }];
    }
    const items = JSON.parse(JSON.stringify(inv.items || []));
    const rowsHtml = () => items.map((it, i) => `<tr data-i="${i}"><td><input class="in" data-f="desk" value="${esc(it.desk)}" placeholder="Deskripsi"></td><td style="width:62px"><input class="in" data-f="qty" value="${esc(it.qty || 1)}" inputmode="numeric"></td><td style="width:140px"><input class="in" data-f="harga" value="${esc(it.harga === '' ? '' : C.fmtRp(it.harga).replace('Rp ', ''))}" inputmode="numeric" placeholder="0"></td><td style="width:130px"><select class="in" data-f="kelompok"><option value="jasa" ${it.kelompok !== 'titipan' ? 'selected' : ''}>Biaya jasa</option><option value="titipan" ${it.kelompok === 'titipan' ? 'selected' : ''}>Titipan pajak/instansi</option></select></td><td><button type="button" class="btn sm ghost" data-del="${i}">✕</button></td></tr>`).join('');
    const totalNow = () => items.reduce((s, it) => s + (Number(it.qty) || 1) * (Number(it.harga) || 0), 0);
    openSheet(isNew ? 'Invoice baru' : 'Ubah invoice ' + inv.nomor, `<form id="fI"><div class="fg">
      ${field('kop', 'Kop', inv.kop, { type: 'select', options: [['ppat', 'Kop PPAT'], ['notaris', 'Kop Notaris']] })}${field('tanggal', 'Tanggal', inv.tanggal, { type: 'date' })}
      ${field('kepada', 'Kepada', inv.kepada, { cls: 'full' })}
      ${field('info', 'Baris keterangan di atas rincian (opsional)', inv.info, { ph: 'mis. NJOP Rp. 232.878.000,-', cls: 'full' })}
      ${field('labelJasa', 'Judul kelompok biaya jasa (opsional)', inv.labelJasa)}${field('labelTitipan', 'Judul kelompok titipan', inv.labelTitipan)}
      </div><div class="f"><label>Rincian</label><div class="tw"><table class="t" style="min-width:560px"><tr><th>Deskripsi</th><th>Qty</th><th>Harga (Rp)</th><th>Kelompok</th><th></th></tr><tbody id="rows">${rowsHtml()}</tbody></table></div>
      <div class="row" style="margin-top:6px"><button type="button" class="btn sm" id="addRow">+ Baris</button><span class="sp"></span><b>Total: <span id="tot">${C.fmtRp(totalNow())}</span></b></div></div>
      ${field('catatan', 'Catatan / note (opsional)', inv.catatan, { type: 'textarea', rows: 3 })}
      <p class="small muted">Kelompok <b>Titipan pajak/instansi</b> (PPh, BPHTB, PNBP) dicatat sebagai dana titipan klien, bukan pendapatan kantor.</p></form>`,
      `${!isNew && H.isN() ? '<button class="btn danger" id="del" style="margin-right:auto">Hapus</button>' : ''}<button class="btn" data-close>Batal</button><button class="btn" id="svPdf">Simpan &amp; PDF</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        const tb = $('#rows', sh);
        const sync = () => { $$('tr[data-i]', tb).forEach((tr) => { const it = items[+tr.dataset.i]; $$('[data-f]', tr).forEach((el) => { it[el.dataset.f] = el.dataset.f === 'harga' ? C.parseNum(el.value) : el.dataset.f === 'qty' ? (Number(el.value) || 1) : el.value; }); }); $('#tot', sh).textContent = C.fmtRp(totalNow()); };
        tb.oninput = sync; tb.onchange = sync;
        tb.onclick = (e) => { const d = e.target.closest('[data-del]'); if (!d) return; sync(); items.splice(+d.dataset.del, 1); tb.innerHTML = rowsHtml(); $('#tot', sh).textContent = C.fmtRp(totalNow()); };
        $('#addRow', sh).onclick = () => { sync(); items.push({ desk: '', kelompok: 'jasa', qty: 1, harga: '' }); tb.innerHTML = rowsHtml(); };
        const doSave = () => {
          sync(); const d = formData($('#fI', sh));
          const clean = items.filter((it) => String(it.desk).trim() || Number(it.harga));
          if (!clean.length) { toast('Isi minimal satu rincian'); return null; }
          if (!d.kepada) { toast('Isi "Kepada"'); return null; }
          Object.assign(inv, { kop: d.kop, tanggal: d.tanggal, kepada: d.kepada, info: d.info.replace(/^NJOP Rp\.\s*$/, ''), labelJasa: d.labelJasa, labelTitipan: d.labelTitipan, catatan: d['catatan'], items: clean });
          if (isNew || inv.kopNomor !== d.kop) {
            const n = K.nextNomor(all('invoice'), 'INV', d.kop, kopOf(d.kop).prefix, d.tanggal);
            Object.assign(inv, n, { kopNomor: d.kop });
          }
          if (isNew) { inv.id = C.uid(); inv.type = 'invoice'; inv.berkasId = b.id; }
          save(inv); H.riwayat(b, `${isNew ? 'Buat' : 'Ubah'} invoice ${inv.nomor} (${C.fmtRp(tot(inv).total)})`); save(b); log((isNew ? 'Buat' : 'Ubah') + ' invoice', inv.nomor);
          return inv;
        };
        $('#sv', sh).onclick = () => { if (doSave()) { closeSheet(); rerender(); } };
        $('#svPdf', sh).onclick = () => { const r = doSave(); if (r) { closeSheet(); rerender(); pdfInvoice(r); } };
        const del = $('#del', sh); if (del) del.onclick = () => { if (pays().some((p) => p.invoiceId === inv.id)) return toast('Invoice sudah ada pembayaran; hapus pembayarannya dulu'); if (confirm('Hapus invoice ' + inv.nomor + '?')) { A.remove(inv); log('Hapus invoice', inv.nomor); closeSheet(); rerender(); } };
      });
  }

  /* ---------- pembayaran → kwitansi ---------- */
  function addPayment(inv, b) {
    const t = tot(inv);
    const ks = kopOf(inv.kop); const banks = (ks.bank || []).map((x) => 'Transfer ' + x.bank);
    openSheet('Catat pembayaran', `<p class="small muted">Invoice <b>${esc(inv.nomor)}</b> · total ${C.fmtRp(t.total)} · sisa <b>${C.fmtRp(t.sisa)}</b></p><form id="fP"><div class="fg">
      ${field('tanggal', 'Tanggal terima', today(), { type: 'date' })}${field('jumlah', 'Jumlah (Rp)', C.fmtRp(t.sisa).replace('Rp ', ''), { attr: 'inputmode="numeric"' })}
      ${field('dari', 'Sudah terima dari', inv.kepada, { cls: 'full' })}
      ${field('untuk', 'Untuk pembayaran', `Pembayaran ${b.judul} (Invoice No. ${inv.nomor})`, { type: 'textarea', rows: 2, cls: 'full' })}
      ${field('metode', 'Cara pembayaran', banks[0] || 'Tunai', { type: 'select', options: ['Tunai'].concat(banks) })}</div></form>
      <div class="small muted" id="terb"></div>`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan &amp; unduh kwitansi</button>`, (sh) => {
        const f = $('#fP', sh); const upd = () => ($('#terb', sh).textContent = 'Terbilang: ' + C.rupiahHuruf(C.parseNum(f.jumlah.value))); f.oninput = upd; upd();
        $('#sv', sh).onclick = () => {
          const d = formData(f); const jml = C.parseNum(d.jumlah);
          if (!jml) return toast('Isi jumlah');
          if (jml > t.sisa && !confirm(`Jumlah melebihi sisa tagihan (${C.fmtRp(t.sisa)}). Tetap simpan?`)) return;
          const n = K.nextNomor(pays(), 'KW', inv.kop, ks.prefix, d.tanggal);
          const p = Object.assign({ id: C.uid(), type: 'bayar', invoiceId: inv.id, berkasId: b.id, kop: inv.kop, tanggal: d.tanggal, jumlah: jml, dari: d.dari, untuk: d.untuk, metode: d.metode, by: A.S.user.id, ref: `Ref. Invoice ${inv.nomor} · Berkas ${b.nomor}` }, n);
          save(p); H.riwayat(b, `Terima pembayaran ${C.fmtRp(jml)} (Kwitansi ${p.nomor})`); save(b); log('Catat pembayaran', `${p.nomor} ${C.fmtRp(jml)}`);
          closeSheet(); rerender(); pdfKwitansi(p);
        };
      });
  }
  function addSetor(inv, b) {
    const sudah = setorOf(inv), ter = titipanDiterima(inv), tt = tot(inv).titipan;
    const tujuan = (inv.items || []).filter((i) => i.kelompok === 'titipan').map((i) => i.desk);
    openSheet('Catat setoran pajak / instansi', `<p class="small muted">Titipan di invoice ${C.fmtRp(tt)} · sudah diterima dari klien ${C.fmtRp(ter)} · sudah disetor ${C.fmtRp(sudah)}</p><form id="fS"><div class="fg">
      ${field('tanggal', 'Tanggal setor', today(), { type: 'date' })}${field('jumlah', 'Jumlah (Rp)', C.fmtRp(Math.max(0, ter - sudah)).replace('Rp ', ''), { attr: 'inputmode="numeric"' })}
      ${field('tujuan', 'Untuk', tujuan[0] || 'BPHTB', { type: 'select', options: tujuan.concat(['BPHTB', 'PPh', 'PNBP', 'Lainnya']).filter((x, i, a) => a.indexOf(x) === i) })}${field('bukti', 'No. bukti setor / NTPN (opsional)', '')}</div></form>`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        $('#sv', sh).onclick = () => {
          const d = formData($('#fS', sh)); const jml = C.parseNum(d.jumlah); if (!jml) return toast('Isi jumlah');
          save({ id: C.uid(), type: 'setor', invoiceId: inv.id, berkasId: b.id, tanggal: d.tanggal, jumlah: jml, tujuan: d.tujuan, bukti: d.bukti, by: A.S.user.id });
          H.riwayat(b, `Setor ${d.tujuan} ${C.fmtRp(jml)}`); save(b); log('Catat setoran', `${d.tujuan} ${C.fmtRp(jml)}`); closeSheet(); rerender();
        };
      });
  }

  /* ---------- tanda terima ---------- */
  function editTT(tt, b) {
    const isNew = !tt;
    if (isNew) {
      Object.assign(C.DOK, b.dokLabel || {});
      const dok = Object.entries(b.dok || {}).filter(([, v]) => v.ada).map(([k]) => ({ nama: C.DOK[k] || k, jumlah: '1', ket: 'Asli' }));
      tt = { kop: kopKeyFor(b), arah: 'terima', tanggal: today(), pihak: klien(b).replace(/^(Bapak|Ibu) /, ''), petugas: A.S.user.nama, catatan: '', items: dok.length ? dok : [{ nama: '', jumlah: '1', ket: 'Asli' }] };
    }
    const items = JSON.parse(JSON.stringify(tt.items || []));
    const rowsHtml = () => items.map((it, i) => `<tr data-i="${i}"><td><input class="in" data-f="nama" value="${esc(it.nama)}" placeholder="Nama dokumen"></td><td style="width:70px"><input class="in" data-f="jumlah" value="${esc(it.jumlah)}"></td><td style="width:150px"><input class="in" data-f="ket" value="${esc(it.ket)}" list="ketList"></td><td><button type="button" class="btn sm ghost" data-del="${i}">✕</button></td></tr>`).join('');
    openSheet(isNew ? 'Tanda terima baru' : 'Ubah tanda terima ' + tt.nomor, `<form id="fT"><div class="fg">
      ${field('kop', 'Kop', tt.kop, { type: 'select', options: [['ppat', 'Kop PPAT'], ['notaris', 'Kop Notaris']] })}${field('arah', 'Jenis', tt.arah, { type: 'select', options: [['terima', 'Kantor menerima dokumen dari klien'], ['serah', 'Kantor menyerahkan dokumen ke klien']] })}
      ${field('tanggal', 'Tanggal', tt.tanggal, { type: 'date' })}${field('pihak', 'Nama klien / pihak', tt.pihak)}
      ${field('petugas', 'Petugas kantor', tt.petugas)}${field('catatan', 'Catatan (opsional)', tt.catatan)}
      </div><datalist id="ketList"><option>Asli</option><option>Fotokopi</option><option>Fotokopi legalisir</option><option>Scan</option></datalist>
      <div class="f"><label>Daftar dokumen</label><table class="t"><tr><th>Nama dokumen</th><th>Jumlah</th><th>Keterangan</th><th></th></tr><tbody id="rows">${rowsHtml()}</tbody></table><button type="button" class="btn sm" id="addRow" style="margin-top:6px">+ Baris</button></div>
      <p class="small muted">Baris awal diambil dari checklist dokumen berkas yang sudah dicentang.</p></form>`,
      `${!isNew ? '<button class="btn danger" id="del" style="margin-right:auto">Hapus</button>' : ''}<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan &amp; PDF</button>`, (sh) => {
        const tb = $('#rows', sh);
        const sync = () => $$('tr[data-i]', tb).forEach((tr) => { const it = items[+tr.dataset.i]; $$('[data-f]', tr).forEach((el) => (it[el.dataset.f] = el.value)); });
        tb.oninput = sync;
        tb.onclick = (e) => { const d = e.target.closest('[data-del]'); if (!d) return; sync(); items.splice(+d.dataset.del, 1); tb.innerHTML = rowsHtml(); };
        $('#addRow', sh).onclick = () => { sync(); items.push({ nama: '', jumlah: '1', ket: 'Asli' }); tb.innerHTML = rowsHtml(); };
        $('#sv', sh).onclick = () => {
          sync(); const d = formData($('#fT', sh)); const clean = items.filter((it) => String(it.nama).trim());
          if (!clean.length) return toast('Isi minimal satu dokumen'); if (!d.pihak) return toast('Isi nama klien/pihak');
          Object.assign(tt, d, { items: clean, berkas: `${b.nomor} · ${b.judul}` });
          if (isNew || tt.kopNomor !== d.kop) Object.assign(tt, K.nextNomor(all('tandaterima'), 'TT', d.kop, kopOf(d.kop).prefix, d.tanggal), { kopNomor: d.kop });
          if (isNew) { tt.id = C.uid(); tt.type = 'tandaterima'; tt.berkasId = b.id; }
          save(tt); H.riwayat(b, `${d.arah === 'serah' ? 'Serah' : 'Terima'} ${clean.length} dokumen (Tanda terima ${tt.nomor})`); save(b); log('Tanda terima', tt.nomor);
          closeSheet(); rerender(); pdfTT(tt);
        };
        const del = $('#del', sh); if (del) del.onclick = () => { if (confirm('Hapus tanda terima ini?')) { A.remove(tt); closeSheet(); rerender(); } };
      });
  }

  /* ================= HALAMAN KEUANGAN ================= */
  Views.keuangan = function () {
    setTitle('Keuangan', `<button class="btn" data-k="csv">Unduh CSV</button>`);
    const ym = localStorage.getItem('wn_kym') || C.isoDate().slice(0, 7), st = localStorage.getItem('wn_kst') || 'belum';
    const invs = all('invoice');
    const piutang = invs.reduce((a, i) => a + tot(i).sisa, 0);
    const masuk = pays().filter((p) => String(p.tanggal).slice(0, 7) === ym);
    const masukSum = masuk.reduce((a, p) => a + (Number(p.jumlah) || 0), 0);
    const titip = invs.reduce((a, i) => a + Math.max(0, titipanDiterima(i) - setorOf(i)), 0);
    const jasaBulan = invs.filter((i) => String(i.tanggal).slice(0, 7) === ym).reduce((a, i) => a + tot(i).jasa, 0);
    let list = invs.filter((i) => st === 'semua' || (st === 'belum' ? !tot(i).lunas : tot(i).lunas)).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
    const [yy, mm] = ym.split('-');
    $('#view').innerHTML = `<div class="grid g4"><div class="card kpi ${piutang ? 'bad' : ''}"><span>Tagihan belum dibayar</span><b style="font-size:22px">${C.fmtRp(piutang)}</b></div>
      <div class="card kpi"><span>Uang masuk ${C.BULAN[+mm - 1]}</span><b style="font-size:22px">${C.fmtRp(masukSum)}</b></div>
      <div class="card kpi"><span>Biaya jasa ditagih ${C.BULAN[+mm - 1]}</span><b style="font-size:22px">${C.fmtRp(jasaBulan)}</b></div>
      <div class="card kpi ${titip ? 'warn' : ''}"><span>Titipan pajak belum disetor</span><b style="font-size:22px">${C.fmtRp(titip)}</b></div></div>
      <div class="row" style="margin:14px 0"><input class="in" type="month" id="ym" value="${ym}" style="width:auto"><select class="in" id="st" style="width:auto">${[['belum', 'Belum lunas'], ['lunas', 'Lunas'], ['semua', 'Semua invoice']].map(([v, l]) => `<option value="${v}" ${st === v ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="small muted">Titipan pajak dianggap terbayar lebih dulu dari setiap pembayaran klien.</span></div>
      <div class="card tw" style="margin-bottom:14px"><h3>Invoice</h3>${list.length ? `<table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Berkas</th><th>Kepada</th><th class="right">Total</th><th class="right">Sisa</th><th>Status</th></tr>${list.map((i) => { const b = get(i.berkasId) || {}; const t = tot(i); return `<tr class="click" data-go="${i.berkasId}"><td class="mono small nowrap">${esc(i.nomor)}</td><td class="nowrap">${C.fmtDate(i.tanggal)}</td><td class="small">${esc(b.nomor || '')} ${esc(b.judul || '')}</td><td>${esc(i.kepada)}</td><td class="right nowrap">${C.fmtRp(t.total)}</td><td class="right nowrap">${C.fmtRp(t.sisa)}</td><td>${statusBadge(i)}</td></tr>`; }).join('')}</table>` : '<div class="empty">Tidak ada invoice.</div>'}</div>
      <div class="card tw"><h3>Uang masuk ${C.BULAN[+mm - 1]} ${yy}</h3>${masuk.length ? `<table class="t"><tr><th>Tanggal</th><th>Kwitansi</th><th>Dari</th><th>Cara</th><th class="right">Jumlah</th><th></th></tr>${masuk.sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal))).map((p) => `<tr><td>${C.fmtDate(p.tanggal)}</td><td class="mono small">${esc(p.nomor)}</td><td>${esc(p.dari)}</td><td class="small">${esc(p.metode || '')}</td><td class="right">${C.fmtRp(p.jumlah)}</td><td class="right"><button class="btn sm" data-kw="${p.id}">Kwitansi</button></td></tr>`).join('')}</table>` : '<div class="empty small">Belum ada uang masuk bulan ini.</div>'}</div>`;
    $('#ym').onchange = (e) => { localStorage.setItem('wn_kym', e.target.value); rerender(); };
    $('#st').onchange = (e) => { localStorage.setItem('wn_kst', e.target.value); rerender(); };
    $$('[data-go]').forEach((el) => (el.onclick = () => (location.hash = '#/berkas/' + el.dataset.go + '/keuangan')));
    $$('[data-kw]').forEach((el) => (el.onclick = () => pdfKwitansi(get(el.dataset.kw))));
    $('#topAct').onclick = (e) => {
      if (!e.target.closest('[data-k=csv]')) return;
      const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
      const rows = [['Nomor', 'Tanggal', 'Berkas', 'Kepada', 'Biaya jasa', 'Titipan', 'Total', 'Dibayar', 'Sisa']].concat(invs.map((i) => { const t = tot(i); const b = get(i.berkasId) || {}; return [i.nomor, i.tanggal, b.nomor || '', i.kepada, t.jasa, t.titipan, t.total, t.dibayar, t.sisa]; }));
      download(new Blob(['﻿' + rows.map((r) => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `invoice-${C.isoDate()}.csv`);
    };
  };

  /* ================= PENGATURAN: KOP ================= */
  function kopSettings(v) {
    const k = kantor();
    const card = (key) => {
      const p = kopOf(key);
      return `<form class="card" data-kop="${key}"><h3>${KOP_LABEL[key]}<span class="sp"></span><button type="button" class="btn sm" data-prev="${key}">Contoh PDF</button></h3>
        <div class="row" style="margin-bottom:10px"><div style="width:110px;height:80px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;background:#fff;overflow:hidden">${p.logo ? `<img src="${p.logo}" style="max-width:100%;max-height:100%">` : '<span class="small muted">Tanpa logo</span>'}</div>
        <div class="stack" style="flex:1"><button type="button" class="btn sm" data-logo="${key}">Unggah logo</button> <button type="button" class="btn sm" data-logodef="${key}">Pakai logo ${key === 'ppat' ? 'INI' : 'timbangan emas'}</button> ${p.logo ? `<button type="button" class="btn sm ghost" data-logodel="${key}">Hapus logo</button>` : ''}</div></div>
        <div class="fg">${field('nama', 'Nama di kop', p.nama, { cls: 'full', ph: key === 'ppat' ? 'mis. NAMA NOTARIS, S.H., M.Kn.' : 'mis. Nama Law Office' })}
        ${field('tagline', 'Tagline (opsional)', p.tagline, { ph: 'mis. Education, Consultant, Attorney' })}${field('sub', 'Baris kecil (SK / email)', p.sub, { ph: key === 'ppat' ? 'No. SK : AHU-…' : 'email: …' })}
        ${field('alamat', 'Alamat (per baris)', p.alamat, { type: 'textarea', rows: 3, cls: 'full' })}
        ${field('telepon', 'Telepon', p.telepon)}${field('kota', 'Kota tanda tangan', p.kota, { ph: 'mis. Sintang' })}
        ${field('bank', 'Rekening (per baris: Bank | No. Rekening | Atas nama)', (p.bank || []).map((b) => [b.bank, b.rek, b.an].join(' | ')).join('\n'), { type: 'textarea', rows: 3, cls: 'full' })}
        ${field('prefix', 'Kode nomor dokumen', p.prefix, { hint: `Contoh nomor: 01/INV/${p.prefix || 'KODE'}/${K.ROMAWI[new Date().getMonth()]}/${new Date().getFullYear()}` })}${field('penerima', 'Nama penerima di kwitansi', p.penerima || k.namaNotaris)}
        ${field('gaya', 'Tata letak', p.gaya, { type: 'select', options: [['tengah', 'Logo di tengah, rekening di bawah tabel'], ['kiri', 'Logo di kiri, rekening di kaki halaman']] })}${field('warna', 'Warna tagline', p.warna || (key === 'notaris' ? '#e8b923' : '#8c6a1c'), { type: 'color' })}
        </div><button class="btn pri">Simpan ${KOP_LABEL[key]}</button></form>`;
    };
    v.innerHTML += `<p class="small muted" style="margin:0 0 12px">Kop dipakai untuk invoice, kwitansi dan tanda terima. Berkas PPAT memakai Kop PPAT, berkas notaris memakai Kop Notaris (bisa diganti per dokumen).</p><div class="grid g2">${card('ppat')}${card('notaris')}</div>`;
    const upd = (key, patch) => { const kk = kantor(); kk.kop = kk.kop || {}; kk.kop[key] = Object.assign(kopOf(key), patch); save(kk); };
    $$('form[data-kop]', v).forEach((f) => (f.onsubmit = (e) => {
      e.preventDefault(); const key = f.dataset.kop; const d = formData(f);
      d.bank = d.bank.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x[0]).map(([bank, rek, an]) => ({ bank, rek: rek || '', an: an || '' }));
      d.prefix = d.prefix.replace(/\s+/g, '').toUpperCase();
      upd(key, d); log('Ubah ' + KOP_LABEL[key]); toast(KOP_LABEL[key] + ' disimpan');
    }));
    $$('[data-logo]', v).forEach((b) => (b.onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { try { upd(b.dataset.logo, { logo: await K.fileToPngDataUrl(i.files[0]) }); rerender(); } catch (e) { toast(e.message); } }; i.click(); }));
    $$('[data-logodef]', v).forEach((b) => (b.onclick = async () => { upd(b.dataset.logodef, { logo: await K.assetDataUrl(b.dataset.logodef === 'ppat' ? 'assets/logo-ppat.png' : 'assets/logo-notaris.png') }); rerender(); }));
    $$('[data-logodel]', v).forEach((b) => (b.onclick = () => { upd(b.dataset.logodel, { logo: '' }); rerender(); }));
    $$('[data-prev]', v).forEach((b) => (b.onclick = () => {
      const key = b.dataset.prev;
      const inv = { kop: key, nomor: `01/INV/${kopOf(key).prefix}/${K.ROMAWI[new Date().getMonth()]}/${new Date().getFullYear()}`, tanggal: today(), kepada: 'Contoh Klien', info: key === 'ppat' ? 'NJOP Rp. 232.878.000,-' : '', labelTitipan: 'PPH dan BPHTB', items: [{ desk: 'Biaya jasa contoh', kelompok: 'jasa', qty: 1, harga: 2500000 }, { desk: 'Biaya kedua', kelompok: 'jasa', qty: 1, harga: 1500000 }].concat(key === 'ppat' ? [{ desk: 'BPHTB', kelompok: 'titipan', qty: 1, harga: 2000000 }] : []), catatan: key === 'notaris' ? 'Contoh catatan pembayaran bertahap' : '' };
      downloadPdf(K.invoice(inv, kopOf(key), []), 'Contoh invoice ' + KOP_LABEL[key]);
    }));
  }

  return { berkasBody, bind, kopSettings };
};
