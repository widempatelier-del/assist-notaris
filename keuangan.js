/* Assist Notaris — Invoice, Kwitansi & Tanda Terima (alur seperti Widemp Keuangan):
   halaman daftar dengan tab + cari, tombol "+ Buat", formulir yang bisa dipakai dengan/tanpa berkas,
   nomor otomatis yang bisa diubah, rincian per item, diskon, jatuh tempo, lalu lembar detail
   (Unduh PDF / Bagikan / Simpan ke Drive / Catat bayar / Ubah / Hapus). Kop PPAT & Notaris tetap. */
window.AppKeuangan = function (A, H) {
  'use strict';
  const { C, $, $$, esc, get, all, kantor, save, log, can, toast, openSheet, closeSheet, formData, field, download, setTitle, rerender, Views } = A;
  const K = window.Cetak, DS = window.DriveSync;
  const today = () => C.isoDate();
  const KOP_LABEL = { ppat: 'Kop PPAT', notaris: 'Kop Notaris' };
  const JENIS = { invoice: 'INV', bayar: 'KW', tandaterima: 'TT' };
  const NAMA = { invoice: 'Invoice', bayar: 'Kwitansi', tandaterima: 'Tanda terima' };
  const kopOf = (key) => Object.assign({ gaya: key === 'notaris' ? 'kiri' : 'tengah', prefix: key === 'notaris' ? 'NOT' : 'PPAT', nama: kantor().namaNotaris || '', kota: '', bank: [], catatan: '', tempo: '' }, (kantor().kop || {})[key] || {});
  const kopKeyFor = (b) => (b && b.kategori === 'ppat' ? 'ppat' : 'notaris');
  const pays = () => all('bayar');
  const tot = (inv) => K.invoiceTotals(inv, pays());
  const setorOf = (inv) => all('setor').filter((s) => s.invoiceId === inv.id).reduce((a, s) => a + (Number(s.jumlah) || 0), 0);
  const titipanDiterima = (inv) => { const t = tot(inv); return Math.min(t.titipan, t.dibayar); };
  const telat = (inv) => inv.jatuhTempo && inv.jatuhTempo < today() && !tot(inv).lunas;
  const statusBadge = (inv) => { const t = tot(inv); return t.lunas ? '<span class="b ok">Lunas</span>' : telat(inv) ? '<span class="b bad">Lewat tempo</span>' : t.dibayar ? '<span class="b warn">Sebagian</span>' : '<span class="b bad">Belum bayar</span>'; };
  const fileName = (s) => String(s).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim();
  const canKeu = () => can('keuangan');
  const rpIn = (n) => (n === '' || n == null || !Number(n) ? '' : C.fmtRp(n).replace('Rp ', ''));
  const dec = (v) => { const n = parseFloat(String(v || '').replace(/\./g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 1; };
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + (Number(n) || 0)); return C.isoDate(d); };
  const berkasList = () => all('berkas').sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const bLabel = (b) => (b ? `${b.nomor || ''} · ${b.judul || ''}` : '');

  const PRESET = {
    ajb: { info: 'NJOP Rp. ', items: [['Validasi SPPT dan Pengecekan Sertipikat', 'jasa'], ['Validasi dan Verifikasi BPHTB, PPh', 'jasa'], ['Biaya AJB', 'jasa'], ['Balik Nama di BPN', 'jasa'], ['Pajak PPh', 'titipan'], ['BPHTB', 'titipan']] },
    hibah: { info: 'NJOP Rp. ', items: [['Validasi SPPT dan Pengecekan Sertipikat', 'jasa'], ['Validasi dan Verifikasi BPHTB', 'jasa'], ['Biaya Akta Hibah', 'jasa'], ['Balik Nama di BPN', 'jasa'], ['BPHTB', 'titipan']] },
    aphb: { info: 'NJOP Rp. ', items: [['Pengecekan Sertipikat', 'jasa'], ['Biaya APHB', 'jasa'], ['Pendaftaran di BPN', 'jasa'], ['BPHTB', 'titipan']] },
    apht: { info: '', items: [['Pengecekan Sertipikat', 'jasa'], ['Biaya APHT / SKMHT', 'jasa'], ['Pendaftaran Hak Tanggungan (HT-el)', 'jasa']] },
    pt: { info: '', items: [['Biaya Akta Pendirian PT', 'jasa'], ['Pengesahan Kemenkum (AHU)', 'jasa'], ['NIB / OSS', 'jasa'], ['NPWP Badan', 'jasa']] },
    cv: { info: '', items: [['Biaya Akta Pendirian CV', 'jasa'], ['Pendaftaran SABU (AHU)', 'jasa'], ['NIB / OSS', 'jasa'], ['NPWP Badan', 'jasa']] },
  };
  const tarif = (desk) => (A.F3 ? A.F3.tarifHarga(desk) : '');
  const presetItems = (b) => { const p = (b && PRESET[b.layanan]) || { info: '', items: [] }; return { info: p.info, items: p.items.map(([desk, kelompok]) => ({ desk, kelompok, qty: 1, harga: kelompok === 'jasa' ? tarif(desk) : '' })) }; };
  const klien = (b) => {
    if (!b) return '';
    const ps = (b.pihak || []).map((bp) => get(bp.pihakId)).filter(Boolean);
    const p = ps.find((x) => /pembeli|klien|penerima|pemohon/i.test(((b.pihak || []).find((bp) => bp.pihakId === x.id) || {}).peran || '')) || ps[0];
    return p ? `${p.jenis === 'badan' ? '' : C.sebutan(p) === 'Tuan' ? 'Bapak ' : 'Ibu '}${C.titleCase(p.nama)}` : '';
  };
  const alamatKlien = (b) => { const ps = ((b && b.pihak) || []).map((bp) => get(bp.pihakId)).filter(Boolean); return ps[0] && ps[0].alamat ? C.titleCase(ps[0].alamat) : ''; };
  const riwayat = (rec, teks) => { const b = rec.berkasId && get(rec.berkasId); if (b) { H.riwayat(b, teks); save(b); } };

  /* ---------- nomor otomatis (bisa diubah manual) ---------- */
  const autoNomor = (type, kop, tanggal) => K.nextNomor(all(type), JENIS[type], kop, kopOf(kop).prefix, tanggal);
  function nomorField(sh, f, type, rec) {
    // nomor ikut berubah saat kop/tanggal diganti, kecuali sudah diketik sendiri
    const inp = f.nomor; let manual = !!(rec && rec.id);
    inp.oninput = () => (manual = true);
    const refresh = () => { if (!manual) inp.value = autoNomor(type, f.kop.value, f.tanggal.value || today()).nomor; };
    f.kop.addEventListener('change', refresh); f.tanggal.addEventListener('change', refresh);
    return refresh;
  }
  function applyNomor(rec, type, nomor, kop, tanggal) {
    const auto = autoNomor(type, kop, tanggal);
    if (!nomor || nomor === auto.nomor) { if (!rec.nomor || rec.nomor !== nomor || rec.kopNomor !== kop) Object.assign(rec, auto); }
    else { rec.nomor = nomor; const m = /^(\d+)\//.exec(nomor); rec.nomorUrut = m ? Number(m[1]) : rec.nomorUrut || 0; }
    rec.kopNomor = kop;
  }
  const dupNomor = (type, nomor, id) => all(type).some((x) => x.nomor === nomor && x.id !== id);

  /* ---------- PDF ---------- */
  const pdfDoc = (r) => (r.type === 'invoice' ? K.invoice(r, kopOf(r.kop), pays()) : r.type === 'bayar' ? K.kwitansi(r, kopOf(r.kop), { penerima: kopOf(r.kop).penerima || kantor().namaNotaris }) : K.tandaTerima(r, kopOf(r.kop)));
  const pdfName = (r) => fileName(`${NAMA[r.type]} ${r.nomor} ${r.type === 'invoice' ? r.kepada : r.type === 'bayar' ? r.dari : r.pihak || ''}`).slice(0, 120) + '.pdf';
  async function pdfAction(act, r, btn) {
    const label = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Menyiapkan…'; }
    try {
      const blob = (await pdfDoc(r)).output('blob'), name = pdfName(r);
      if (act === 'dl') { download(blob, name); log('Unduh ' + NAMA[r.type].toLowerCase(), r.nomor); }
      else if (act === 'share') {
        const file = new File([blob], name, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: `${NAMA[r.type]} ${r.nomor}` });
        else { download(blob, name); toast('Perangkat ini tidak bisa berbagi file, PDF diunduh'); }
      } else if (act === 'drive') {
        if (!navigator.onLine) throw new Error('Sedang offline');
        await DS.putPdf(NAMA[r.type], name, blob);
        r.driveSaved = Date.now(); save(r); log('Simpan PDF ke Drive', r.nomor);
        toast(`Tersimpan di Drive: Assist Notaris/Dokumen/${NAMA[r.type]}`); docView(r); return;
      }
    } catch (e) { if (!(e && e.name === 'AbortError')) toast('Gagal: ' + e.message); }
    finally { if (btn) { btn.disabled = false; btn.textContent = label; } }
  }

  /* ================= LEMBAR DETAIL ================= */
  const kv = (a, b) => `<tr><td class="muted small" style="width:38%">${a}</td><td>${b}</td></tr>`;
  function docView(r) {
    if (!r || r.deleted) return;
    const b = r.berkasId ? get(r.berkasId) : null;
    const share = !!(navigator.canShare && navigator.share);
    let body = '', aksi = '';
    if (r.type === 'invoice') {
      const t = tot(r), ps = pays().filter((p) => p.invoiceId === r.id).sort((x, y) => String(x.tanggal).localeCompare(String(y.tanggal)));
      const ss = all('setor').filter((s) => s.invoiceId === r.id);
      body = `<table class="t">${kv('Kepada', `<b>${esc(r.kepada)}</b>`)}${b ? kv('Berkas', `<a href="#/berkas/${b.id}/keuangan" data-close>${esc(bLabel(b))}</a>`) : ''}${kv('Tanggal', C.fmtDate(r.tanggal))}${r.jatuhTempo ? kv('Jatuh tempo', C.fmtDate(r.jatuhTempo) + (telat(r) ? ' <span class="b bad">lewat</span>' : '')) : ''}${kv('Kop', KOP_LABEL[r.kop])}
        ${t.titipan ? kv('Biaya jasa', C.fmtRp(t.jasa)) + kv('Titipan pajak/instansi', C.fmtRp(t.titipan)) : ''}${t.diskon ? kv('Diskon', '- ' + C.fmtRp(t.diskon)) : ''}
        ${kv('Total', `<b style="font-size:17px">${C.fmtRp(t.total)}</b>`)}${kv('Sudah dibayar', C.fmtRp(t.dibayar))}${kv('Sisa', `<b>${C.fmtRp(t.sisa)}</b> ${statusBadge(r)}`)}</table>
        <p class="small muted" style="font-style:italic">${esc((C.rupiahHuruf(t.total) + '').replace(/^./, (c) => c.toUpperCase()))}</p>
        ${ps.length ? `<h3 style="font-size:14px;margin-top:12px">Pembayaran</h3><table class="t small">${ps.map((p) => `<tr class="click" data-open="${p.id}"><td>${C.fmtDate(p.tanggal)}</td><td class="mono">${esc(p.nomor)}</td><td>${esc(p.metode || '')}</td><td class="right">${C.fmtRp(p.jumlah)}</td></tr>`).join('')}</table>` : ''}
        ${ss.length ? `<h3 style="font-size:14px;margin-top:12px">Setoran titipan</h3><table class="t small">${ss.map((s) => `<tr><td>${C.fmtDate(s.tanggal)}</td><td>${esc(s.tujuan)}</td><td class="mono">${esc(s.bukti || '-')}</td><td class="right">${C.fmtRp(s.jumlah)}</td>${H.isN() ? `<td class="right"><button class="btn sm ghost" data-delsetor="${s.id}">✕</button></td>` : ''}</tr>`).join('')}</table>` : ''}`;
      aksi = `${!t.lunas && can('pay.record') ? '<button class="btn ok" data-a="bayar">Catat pembayaran → kwitansi</button>' : ''}${t.titipan && titipanDiterima(r) > setorOf(r) && can('fin.report') ? '<button class="btn" data-a="setor">Catat setor pajak</button>' : ''}`;
    } else if (r.type === 'bayar') {
      const inv = r.invoiceId ? get(r.invoiceId) : null;
      body = `<table class="t">${kv('Sudah terima dari', `<b>${esc(r.dari)}</b>`)}${kv('Jumlah', `<b style="font-size:17px">${C.fmtRp(r.jumlah)}</b>`)}${kv('Tanggal', C.fmtDate(r.tanggal))}${kv('Untuk pembayaran', esc(r.untuk || '-'))}${kv('Cara bayar', esc(r.metode || '-'))}
        ${inv ? kv('Invoice', `<a href="#" data-open="${inv.id}">${esc(inv.nomor)}</a>`) : ''}${b ? kv('Berkas', `<a href="#/berkas/${b.id}/keuangan" data-close>${esc(bLabel(b))}</a>`) : ''}${kv('Kop', KOP_LABEL[r.kop])}</table>
        <p class="small muted" style="font-style:italic">${esc((C.rupiahHuruf(r.jumlah) + '').replace(/^./, (c) => c.toUpperCase()))}</p>`;
    } else {
      body = `<table class="t">${kv(r.arah === 'serah' ? 'Diserahkan kepada' : 'Diterima dari', `<b>${esc(r.pihak)}</b>`)}${kv('Jenis', r.arah === 'serah' ? 'Kantor menyerahkan dokumen' : 'Kantor menerima dokumen')}${kv('Tanggal', C.fmtDate(r.tanggal))}${kv('Petugas', esc(r.petugas || '-'))}${b ? kv('Berkas', `<a href="#/berkas/${b.id}/keuangan" data-close>${esc(bLabel(b))}</a>`) : ''}${kv('Kop', KOP_LABEL[r.kop])}</table>
        <table class="t small" style="margin-top:8px"><tr><th>Dokumen</th><th>Jml</th><th>Ket.</th></tr>${(r.items || []).map((it) => `<tr><td>${esc(it.nama)}</td><td>${esc(it.jumlah)}</td><td>${esc(it.ket)}</td></tr>`).join('')}</table>`;
    }
    const boleh = r.type === 'tandaterima' || can('inv.edit');
    openSheet(`${NAMA[r.type]} ${r.nomor}`, `${body}
      <div class="row" style="margin-top:14px"><button class="btn pri" data-pdf="dl">Unduh PDF</button>${share ? '<button class="btn" data-pdf="share">Bagikan</button>' : ''}${DS && DS.isConnected() ? '<button class="btn" data-pdf="drive">Simpan ke Drive</button>' : ''}</div>
      ${aksi ? `<div class="row" style="margin-top:8px">${aksi}</div>` : ''}
      ${r.driveSaved ? `<p class="small muted">Tersimpan di Drive ${new Date(r.driveSaved).toLocaleString('id-ID')}</p>` : ''}`,
      `${boleh && (r.type === 'tandaterima' || H.isN()) ? '<button class="btn danger" data-a="hapus" style="margin-right:auto">Hapus</button>' : ''}${boleh ? '<button class="btn" data-a="ubah">Ubah</button>' : ''}<button class="btn" data-close>Tutup</button>`, (sh) => {
        $$('[data-pdf]', sh).forEach((btn) => (btn.onclick = () => pdfAction(btn.dataset.pdf, r, btn)));
        $$('[data-open]', sh).forEach((el) => (el.onclick = (e) => { e.preventDefault(); docView(get(el.dataset.open)); }));
        $$('[data-delsetor]', sh).forEach((el) => (el.onclick = () => { if (confirm('Hapus catatan setoran ini?')) { A.remove(get(el.dataset.delsetor)); rerender(); docView(r); } }));
        $$('[data-a]', sh).forEach((btn) => (btn.onclick = () => {
          const a = btn.dataset.a;
          if (a === 'bayar') payForm(null, { invoiceId: r.id });
          if (a === 'setor') setorForm(r);
          if (a === 'ubah') (r.type === 'invoice' ? invoiceForm : r.type === 'bayar' ? payForm : ttForm)(r);
          if (a === 'hapus') hapus(r);
        }));
      });
  }
  function hapus(r) {
    if (r.type === 'invoice' && pays().some((p) => p.invoiceId === r.id)) return toast('Invoice sudah ada pembayaran; hapus kwitansinya dulu');
    if (!confirm(`Hapus ${NAMA[r.type].toLowerCase()} ${r.nomor}?${r.type === 'bayar' ? ' Nomor kwitansinya tidak dipakai ulang.' : ''}`)) return;
    A.remove(r); riwayat(r, `Hapus ${NAMA[r.type].toLowerCase()} ${r.nomor}`); log('Hapus ' + NAMA[r.type].toLowerCase(), r.nomor); closeSheet(); rerender();
  }

  /* ================= FORMULIR INVOICE ================= */
  const itemCard = (it, i) => `<div class="card itemrow" data-i="${i}">
    <div class="row"><b class="small muted" style="width:18px">${i + 1}.</b><input class="in" data-f="desk" list="tarifList" value="${esc(it.desk || '')}" placeholder="Uraian, mis. Biaya AJB" style="flex:1;min-width:180px">
      <select class="in" data-f="kelompok" style="width:auto"><option value="jasa" ${it.kelompok !== 'titipan' ? 'selected' : ''}>Biaya jasa</option><option value="titipan" ${it.kelompok === 'titipan' ? 'selected' : ''}>Titipan pajak/instansi</option></select>
      <button type="button" class="btn sm ghost" data-del="${i}" title="Hapus item">✕</button></div>
    <textarea class="in" data-f="rincian" rows="${it.rincian ? String(it.rincian).split('\n').length : 1}" placeholder="Rincian (opsional, satu per baris — tampil di bawah uraian)">${esc(it.rincian || '')}</textarea>
    <div class="igrid"><label>Qty<input class="in" data-f="qty" value="${esc(String(it.qty || 1).replace('.', ','))}" inputmode="decimal"></label>
      <label>Satuan<input class="in" data-f="satuan" value="${esc(it.satuan || '')}" placeholder="—"></label>
      <label>Harga satuan (Rp)<input class="in money" data-f="harga" value="${esc(rpIn(it.harga))}" inputmode="numeric" placeholder="0"></label>
      <div class="isub"><span>Jumlah</span><b data-sub>${C.fmtRp(dec(it.qty) * (Number(it.harga) || 0))}</b></div></div></div>`;

  function invoiceForm(inv, pre = {}) {
    if (!can(inv ? 'inv.edit' : 'inv.create')) return toast('Anda tidak punya izin ' + (inv ? 'mengubah' : 'membuat') + ' invoice');
    const isNew = !inv;
    let d;
    if (isNew) {
      const b = pre.berkasId ? get(pre.berkasId) : null, kop = kopKeyFor(b), ks = kopOf(kop), p = presetItems(b);
      d = { kop, tanggal: today(), jatuhTempo: ks.tempo ? addDays(today(), ks.tempo) : '', berkasId: b ? b.id : '', kepada: klien(b), alamat: alamatKlien(b), info: p.info, labelJasa: '', labelTitipan: 'PPH dan BPHTB', items: p.items.length ? p.items : [{ desk: '', kelompok: 'jasa', qty: 1, harga: '' }], diskon: 0, catatan: ks.catatan || '' };
      d.nomor = autoNomor('invoice', kop, d.tanggal).nomor;
    } else d = JSON.parse(JSON.stringify(inv));
    const items = d.items;
    const opts = [['', '— tanpa berkas —']].concat(berkasList().map((b) => [b.id, bLabel(b)]));
    openSheet(isNew ? 'Invoice baru' : 'Ubah invoice ' + inv.nomor, `<form id="fI"><div class="fg">
      ${field('berkasId', 'Berkas (opsional — mengisi otomatis klien & rincian)', d.berkasId, { type: 'select', options: opts, cls: 'full' })}
      ${field('nomor', 'Nomor invoice', d.nomor, { hint: 'Otomatis; boleh diubah' })}${field('kop', 'Kop', d.kop, { type: 'select', options: [['ppat', 'Kop PPAT'], ['notaris', 'Kop Notaris']] })}
      ${field('tanggal', 'Tanggal', d.tanggal, { type: 'date' })}${field('jatuhTempo', 'Jatuh tempo (opsional)', d.jatuhTempo, { type: 'date' })}
      ${field('kepada', 'Ditagihkan kepada', d.kepada)}${field('alamat', 'Alamat (opsional)', d.alamat)}
      ${field('info', 'Baris keterangan di atas rincian (opsional)', d.info, { ph: 'mis. NJOP Rp. 232.878.000,-', cls: 'full' })}
      ${field('labelJasa', 'Judul kelompok biaya jasa (opsional)', d.labelJasa)}${field('labelTitipan', 'Judul kelompok titipan', d.labelTitipan)}</div>
      <div class="f"><label>Rincian</label><div id="rows"></div><button type="button" class="btn sm" id="addRow">+ Item</button></div>
      <div class="fg">${field('diskon', 'Diskon biaya jasa (Rp, opsional)', rpIn(d.diskon), { attr: 'inputmode="numeric" class="money"' })}
      <div class="f"><label>Total</label><div class="card" style="padding:10px;box-shadow:none"><b id="tot" style="font-size:20px"></b><div class="small muted" id="terb" style="font-style:italic"></div></div></div></div>
      ${field('catatan', 'Catatan / note (opsional)', d.catatan, { type: 'textarea', rows: 3 })}
      <p class="small muted">Kelompok <b>Titipan pajak/instansi</b> (PPh, BPHTB, PNBP) dicatat sebagai dana titipan klien, bukan pendapatan kantor. Catatan & jatuh tempo bawaan diatur di Pengaturan → Kop dokumen.</p></form>`,
      `${!isNew && H.isN() ? '<button class="btn danger" id="del" style="margin-right:auto">Hapus</button>' : ''}<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        const f = $('#fI', sh), box = $('#rows', sh);
        const draw = () => (box.innerHTML = items.map(itemCard).join(''));
        const read = () => $$('.itemrow', box).forEach((row) => { const it = items[+row.dataset.i]; $$('[data-f]', row).forEach((el) => { const k = el.dataset.f; it[k] = k === 'harga' ? C.parseNum(el.value) : k === 'qty' ? dec(el.value) : el.value; }); row.querySelector('[data-sub]').textContent = C.fmtRp(dec(it.qty) * (Number(it.harga) || 0)); });
        const total = () => { read(); const t = K.invoiceTotals({ items, diskon: C.parseNum(f.diskon.value) }, []); $('#tot', sh).textContent = C.fmtRp(t.total); $('#terb', sh).textContent = t.total ? (C.rupiahHuruf(t.total) + '').replace(/^./, (c) => c.toUpperCase()) : ''; };
        draw(); total();
        f.addEventListener('input', total);
        if (!document.getElementById('tarifList') && A.F3) { const dl = document.createElement('datalist'); dl.id = 'tarifList'; dl.innerHTML = A.F3.tarifNames().map((n) => `<option value="${esc(n)}">`).join(''); document.body.appendChild(dl); }
        box.addEventListener('change', (e) => { const el = e.target; if (!el.matches('[data-f=desk]')) return; const row = el.closest('.itemrow'), h = row.querySelector('[data-f=harga]'); const t = tarif(el.value); if (t && !C.parseNum(h.value)) { h.value = rpIn(t); total(); } });
        box.onclick = (e) => { const x = e.target.closest('[data-del]'); if (!x) return; read(); items.splice(+x.dataset.del, 1); if (!items.length) items.push({ desk: '', kelompok: 'jasa', qty: 1, harga: '' }); draw(); total(); };
        $('#addRow', sh).onclick = () => { read(); items.push({ desk: '', kelompok: 'jasa', qty: 1, harga: '' }); draw(); total(); $$('[data-f=desk]', box).pop().focus(); };
        const refreshNo = nomorField(sh, f, 'invoice', inv);
        f.berkasId.onchange = () => {
          const b = get(f.berkasId.value); if (!b) return;
          f.kepada.value = klien(b) || f.kepada.value; f.alamat.value = alamatKlien(b) || f.alamat.value;
          f.kop.value = kopKeyFor(b); refreshNo();
          read(); const kosong = !items.some((it) => Number(it.harga));
          const p = presetItems(b); if (kosong && p.items.length) { items.splice(0, items.length, ...p.items); f.info.value = p.info; draw(); }
          total();
        };
        f.kop.addEventListener('change', () => { const ks = kopOf(f.kop.value); if (isNew && !f.catatan.value && ks.catatan) f.catatan.value = ks.catatan; });
        $('#sv', sh).onclick = () => {
          read(); const v = formData(f);
          const clean = items.filter((it) => String(it.desk).trim() || Number(it.harga));
          if (!clean.length) return toast('Isi minimal satu item');
          if (!v.kepada) return toast('Isi "Ditagihkan kepada"');
          if (dupNomor('invoice', v.nomor, inv && inv.id) && !confirm(`Nomor ${v.nomor} sudah dipakai. Tetap simpan?`)) return;
          const rec = inv || { id: C.uid(), type: 'invoice' };
          const oldBerkas = rec.berkasId;
          Object.assign(rec, { kop: v.kop, tanggal: v.tanggal, jatuhTempo: v.jatuhTempo, berkasId: v.berkasId, kepada: v.kepada, alamat: v.alamat, info: v.info.replace(/^NJOP Rp\.\s*$/, ''), labelJasa: v.labelJasa, labelTitipan: v.labelTitipan, catatan: v.catatan, diskon: C.parseNum(v.diskon), items: clean });
          applyNomor(rec, 'invoice', v.nomor, v.kop, v.tanggal);
          save(rec);
          pays().filter((p) => p.invoiceId === rec.id && p.berkasId !== rec.berkasId).forEach((p) => { p.berkasId = rec.berkasId; save(p); });
          riwayat(rec, `${isNew || oldBerkas !== rec.berkasId ? 'Buat' : 'Ubah'} invoice ${rec.nomor} (${C.fmtRp(tot(rec).total)})`);
          log((isNew ? 'Buat' : 'Ubah') + ' invoice', rec.nomor); rerender(); docView(rec);
        };
        const del = $('#del', sh); if (del) del.onclick = () => hapus(inv);
      });
  }

  /* ================= FORMULIR KWITANSI (pembayaran) ================= */
  function payForm(pay, pre = {}) {
    if (!can(pay ? 'inv.edit' : 'pay.record')) return toast('Anda tidak punya izin ' + (pay ? 'mengubah kwitansi' : 'mencatat pembayaran'));
    const isNew = !pay;
    const invs = all('invoice').filter((i) => !tot(i).lunas || (pay && pay.invoiceId === i.id) || pre.invoiceId === i.id).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
    const fromInv = (inv) => { const t = tot(inv), b = inv.berkasId ? get(inv.berkasId) : null; return { invoiceId: inv.id, berkasId: inv.berkasId || '', kop: inv.kop, jumlah: t.sisa, dari: inv.kepada, untuk: `Pembayaran ${b ? b.judul : 'jasa'} (Invoice No. ${inv.nomor})` }; };
    let d;
    if (isNew) {
      const inv = pre.invoiceId ? get(pre.invoiceId) : null, b = pre.berkasId ? get(pre.berkasId) : null;
      d = Object.assign({ tanggal: today(), kop: kopKeyFor(b), berkasId: b ? b.id : '', invoiceId: '', jumlah: '', dari: klien(b), untuk: b ? `Pembayaran ${b.judul}` : '', metode: 'Tunai' }, inv ? fromInv(inv) : {});
      const banks = (kopOf(d.kop).bank || []); if (banks[0] && inv) d.metode = 'Transfer ' + banks[0].bank;
      d.nomor = autoNomor('bayar', d.kop, d.tanggal).nomor;
    } else d = Object.assign({}, pay);
    const metodeOpts = (kop) => ['Tunai'].concat((kopOf(kop).bank || []).map((x) => 'Transfer ' + x.bank), ['Transfer', 'QRIS', 'Cek / Giro']).filter((x, i, a) => a.indexOf(x) === i);
    const mo = metodeOpts(d.kop); if (d.metode && !mo.includes(d.metode)) mo.push(d.metode);
    openSheet(isNew ? 'Kwitansi baru' : 'Ubah kwitansi ' + pay.nomor, `<form id="fP"><div class="fg">
      ${field('invoiceId', 'Untuk invoice (opsional)', d.invoiceId, { type: 'select', options: [['', '— tanpa invoice —']].concat(invs.map((i) => [i.id, `${i.nomor} · ${i.kepada} · sisa ${C.fmtRp(tot(i).sisa)}`])), cls: 'full' })}
      ${field('berkasId', 'Berkas (opsional)', d.berkasId, { type: 'select', options: [['', '— tanpa berkas —']].concat(berkasList().map((b) => [b.id, bLabel(b)])), cls: 'full' })}
      ${field('nomor', 'Nomor kwitansi', d.nomor, { hint: 'Otomatis; boleh diubah' })}${field('kop', 'Kop', d.kop, { type: 'select', options: [['ppat', 'Kop PPAT'], ['notaris', 'Kop Notaris']] })}
      ${field('tanggal', 'Tanggal terima', d.tanggal, { type: 'date' })}${field('jumlah', 'Jumlah (Rp)', rpIn(d.jumlah), { attr: 'inputmode="numeric" class="money"' })}
      ${field('dari', 'Sudah terima dari', d.dari, { cls: 'full' })}
      ${field('untuk', 'Untuk pembayaran', d.untuk, { type: 'textarea', rows: 2, cls: 'full' })}
      ${field('metode', 'Cara pembayaran', d.metode, { type: 'select', options: mo })}</div></form>
      <div class="small muted" id="terb" style="font-style:italic"></div><div class="small" id="sisaInfo"></div>`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        const f = $('#fP', sh);
        const upd = () => { const j = C.parseNum(f.jumlah.value); $('#terb', sh).textContent = j ? 'Terbilang: ' + C.rupiahHuruf(j) : ''; const inv = get(f.invoiceId.value); $('#sisaInfo', sh).innerHTML = inv ? `Invoice ${esc(inv.nomor)}: total ${C.fmtRp(tot(inv).total)} · sisa <b>${C.fmtRp(tot(inv).sisa + (pay && pay.invoiceId === inv.id ? Number(pay.jumlah) || 0 : 0))}</b>` : '<span class="muted">Kwitansi tanpa invoice tetap tercatat sebagai uang masuk.</span>'; };
        f.addEventListener('input', upd); upd();
        const refreshNo = nomorField(sh, f, 'bayar', pay);
        f.invoiceId.onchange = () => { const inv = get(f.invoiceId.value); if (inv) { const x = fromInv(inv); f.berkasId.value = x.berkasId; f.kop.value = x.kop; f.jumlah.value = rpIn(x.jumlah); f.dari.value = x.dari; f.untuk.value = x.untuk; refreshNo(); } upd(); };
        f.berkasId.onchange = () => { const b = get(f.berkasId.value); if (b && !f.invoiceId.value) { f.kop.value = kopKeyFor(b); if (!f.dari.value) f.dari.value = klien(b); if (!f.untuk.value) f.untuk.value = `Pembayaran ${b.judul}`; refreshNo(); } };
        $('#sv', sh).onclick = () => {
          const v = formData(f); const jml = C.parseNum(v.jumlah);
          if (!jml) return toast('Isi jumlah'); if (!v.dari) return toast('Isi "Sudah terima dari"');
          const inv = get(v.invoiceId);
          if (inv) { const sisa = tot(inv).sisa + (pay && pay.invoiceId === inv.id ? Number(pay.jumlah) || 0 : 0); if (jml > sisa && !confirm(`Jumlah melebihi sisa tagihan (${C.fmtRp(sisa)}). Tetap simpan?`)) return; }
          if (dupNomor('bayar', v.nomor, pay && pay.id) && !confirm(`Nomor ${v.nomor} sudah dipakai. Tetap simpan?`)) return;
          const rec = pay || { id: C.uid(), type: 'bayar', by: A.S.user.id };
          Object.assign(rec, { invoiceId: v.invoiceId, berkasId: v.berkasId, kop: v.kop, tanggal: v.tanggal, jumlah: jml, dari: v.dari, untuk: v.untuk, metode: v.metode });
          const b = get(v.berkasId); rec.ref = [inv ? `Ref. Invoice ${inv.nomor}` : '', b ? `Berkas ${b.nomor}` : ''].filter(Boolean).join(' · ');
          applyNomor(rec, 'bayar', v.nomor, v.kop, v.tanggal);
          save(rec); riwayat(rec, `${isNew ? 'Terima pembayaran' : 'Ubah kwitansi'} ${C.fmtRp(jml)} (Kwitansi ${rec.nomor})`); log(isNew ? 'Catat pembayaran' : 'Ubah kwitansi', `${rec.nomor} ${C.fmtRp(jml)}`);
          rerender(); docView(rec);
        };
      });
  }

  function setorForm(inv) {
    const sudah = setorOf(inv), ter = titipanDiterima(inv), tt = tot(inv).titipan;
    const tujuan = (inv.items || []).filter((i) => i.kelompok === 'titipan').map((i) => i.desk);
    openSheet('Catat setoran pajak / instansi', `<p class="small muted">Titipan di invoice ${C.fmtRp(tt)} · sudah diterima dari klien ${C.fmtRp(ter)} · sudah disetor ${C.fmtRp(sudah)}</p><form id="fS"><div class="fg">
      ${field('tanggal', 'Tanggal setor', today(), { type: 'date' })}${field('jumlah', 'Jumlah (Rp)', rpIn(Math.max(0, ter - sudah)), { attr: 'inputmode="numeric"' })}
      ${field('tujuan', 'Untuk', tujuan[0] || 'BPHTB', { type: 'select', options: tujuan.concat(['BPHTB', 'PPh', 'PNBP', 'Lainnya']).filter((x, i, a) => a.indexOf(x) === i) })}${field('bukti', 'No. bukti setor / NTPN (opsional)', '')}</div></form>`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        $('#sv', sh).onclick = () => {
          const d = formData($('#fS', sh)); const jml = C.parseNum(d.jumlah); if (!jml) return toast('Isi jumlah');
          const s = save({ id: C.uid(), type: 'setor', invoiceId: inv.id, berkasId: inv.berkasId || '', tanggal: d.tanggal, jumlah: jml, tujuan: d.tujuan, bukti: d.bukti, by: A.S.user.id });
          riwayat(s, `Setor ${d.tujuan} ${C.fmtRp(jml)}`); log('Catat setoran', `${d.tujuan} ${C.fmtRp(jml)}`); rerender(); docView(inv);
        };
      });
  }

  /* ================= FORMULIR TANDA TERIMA ================= */
  const dokDariBerkas = (b) => { if (!b) return []; Object.assign(C.DOK, b.dokLabel || {}); return Object.entries(b.dok || {}).filter(([, v]) => v.ada).map(([k]) => ({ nama: C.DOK[k] || k, jumlah: '1', ket: 'Asli' })); };
  function ttForm(tt, pre = {}) {
    const isNew = !tt;
    let d;
    if (isNew) {
      const b = pre.berkasId ? get(pre.berkasId) : null, dok = dokDariBerkas(b);
      d = { kop: kopKeyFor(b), arah: 'terima', tanggal: today(), berkasId: b ? b.id : '', pihak: klien(b).replace(/^(Bapak|Ibu) /, ''), petugas: A.S.user.nama, catatan: '', items: dok.length ? dok : [{ nama: '', jumlah: '1', ket: 'Asli' }] };
      d.nomor = autoNomor('tandaterima', d.kop, d.tanggal).nomor;
    } else d = JSON.parse(JSON.stringify(tt));
    const items = d.items;
    const rowsHtml = () => items.map((it, i) => `<tr data-i="${i}"><td><input class="in" data-f="nama" value="${esc(it.nama)}" placeholder="Nama dokumen"></td><td style="width:70px"><input class="in" data-f="jumlah" value="${esc(it.jumlah)}"></td><td style="width:150px"><input class="in" data-f="ket" value="${esc(it.ket)}" list="ketList"></td><td><button type="button" class="btn sm ghost" data-del="${i}">✕</button></td></tr>`).join('');
    openSheet(isNew ? 'Tanda terima baru' : 'Ubah tanda terima ' + tt.nomor, `<form id="fT"><div class="fg">
      ${field('berkasId', 'Berkas (opsional — mengisi daftar dokumen)', d.berkasId, { type: 'select', options: [['', '— tanpa berkas —']].concat(berkasList().map((b) => [b.id, bLabel(b)])), cls: 'full' })}
      ${field('nomor', 'Nomor', d.nomor, { hint: 'Otomatis; boleh diubah' })}${field('kop', 'Kop', d.kop, { type: 'select', options: [['ppat', 'Kop PPAT'], ['notaris', 'Kop Notaris']] })}
      ${field('arah', 'Jenis', d.arah, { type: 'select', options: [['terima', 'Kantor menerima dokumen dari klien'], ['serah', 'Kantor menyerahkan dokumen ke klien']] })}${field('tanggal', 'Tanggal', d.tanggal, { type: 'date' })}
      ${field('pihak', 'Nama klien / pihak', d.pihak)}${field('petugas', 'Petugas kantor', d.petugas)}
      ${field('catatan', 'Catatan (opsional)', d.catatan, { cls: 'full' })}
      </div><datalist id="ketList"><option>Asli</option><option>Fotokopi</option><option>Fotokopi legalisir</option><option>Scan</option></datalist>
      <div class="f"><label>Daftar dokumen</label><div class="tw"><table class="t"><tr><th>Nama dokumen</th><th>Jumlah</th><th>Keterangan</th><th></th></tr><tbody id="rows">${rowsHtml()}</tbody></table></div><button type="button" class="btn sm" id="addRow" style="margin-top:6px">+ Dokumen</button></div></form>`,
      `${!isNew ? '<button class="btn danger" id="del" style="margin-right:auto">Hapus</button>' : ''}<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        const f = $('#fT', sh), tb = $('#rows', sh);
        const sync = () => $$('tr[data-i]', tb).forEach((tr) => { const it = items[+tr.dataset.i]; $$('[data-f]', tr).forEach((el) => (it[el.dataset.f] = el.value)); });
        tb.oninput = sync;
        tb.onclick = (e) => { const x = e.target.closest('[data-del]'); if (!x) return; sync(); items.splice(+x.dataset.del, 1); tb.innerHTML = rowsHtml(); };
        $('#addRow', sh).onclick = () => { sync(); items.push({ nama: '', jumlah: '1', ket: 'Asli' }); tb.innerHTML = rowsHtml(); };
        const refreshNo = nomorField(sh, f, 'tandaterima', tt);
        f.berkasId.onchange = () => {
          const b = get(f.berkasId.value); if (!b) return;
          f.kop.value = kopKeyFor(b); refreshNo(); if (!f.pihak.value) f.pihak.value = klien(b).replace(/^(Bapak|Ibu) /, '');
          sync(); const dok = dokDariBerkas(b); if (dok.length && !items.some((it) => String(it.nama).trim())) { items.splice(0, items.length, ...dok); tb.innerHTML = rowsHtml(); }
        };
        $('#sv', sh).onclick = () => {
          sync(); const v = formData(f); const clean = items.filter((it) => String(it.nama).trim());
          if (!clean.length) return toast('Isi minimal satu dokumen'); if (!v.pihak) return toast('Isi nama klien/pihak');
          if (dupNomor('tandaterima', v.nomor, tt && tt.id) && !confirm(`Nomor ${v.nomor} sudah dipakai. Tetap simpan?`)) return;
          const rec = tt || { id: C.uid(), type: 'tandaterima' };
          const b = get(v.berkasId);
          Object.assign(rec, { kop: v.kop, arah: v.arah, tanggal: v.tanggal, berkasId: v.berkasId, pihak: v.pihak, petugas: v.petugas, catatan: v.catatan, items: clean, berkas: b ? bLabel(b) : '' });
          applyNomor(rec, 'tandaterima', v.nomor, v.kop, v.tanggal);
          save(rec); riwayat(rec, `${v.arah === 'serah' ? 'Serah' : 'Terima'} ${clean.length} dokumen (Tanda terima ${rec.nomor})`); log('Tanda terima', rec.nomor);
          rerender(); docView(rec);
        };
        const del = $('#del', sh); if (del) del.onclick = () => hapus(tt);
      });
  }

  /* ---------- menu "+ Buat" ---------- */
  function newMenu(pre = {}) {
    const opsi = (can('inv.create') ? [['invoice', '▤', 'Invoice', 'Tagihan dengan rincian biaya jasa & titipan pajak']] : []).concat(can('pay.record') ? [['bayar', '✓', 'Kwitansi', 'Bukti terima uang (dari invoice atau langsung)']] : []).concat([['tandaterima', '⇄', 'Tanda terima', 'Serah / terima dokumen klien']]);
    openSheet('Buat dokumen', `<div class="kmenu">${opsi.map(([k, i, t, s]) => `<button class="card click" data-new="${k}" style="display:flex;gap:12px;align-items:center;text-align:left;width:100%;border:1px solid var(--line);cursor:pointer"><span style="font-size:22px;width:28px;text-align:center;color:var(--acc)">${i}</span><span><b>${t}</b><br><span class="small muted">${s}</span></span></button>`).join('')}</div>`, '', (sh) => {
      $$('[data-new]', sh).forEach((b) => (b.onclick = () => openNew(b.dataset.new, pre)));
    });
  }
  const openNew = (k, pre = {}) => (k === 'invoice' ? invoiceForm(null, pre) : k === 'bayar' ? payForm(null, pre) : ttForm(null, pre));

  /* ================= TAB KEUANGAN DI BERKAS ================= */
  function berkasBody(b) {
    const invs = all('invoice').filter((i) => i.berkasId === b.id).sort((a, c) => String(a.tanggal).localeCompare(String(c.tanggal)));
    const ps = pays().filter((p) => p.berkasId === b.id).sort((a, c) => String(c.tanggal).localeCompare(String(a.tanggal)));
    const tts = all('tandaterima').filter((t) => t.berkasId === b.id).sort((a, c) => String(c.tanggal).localeCompare(String(a.tanggal)));
    const sum = invs.reduce((a, i) => { const t = tot(i); a.total += t.total; a.dibayar += t.dibayar; a.sisa += t.sisa; a.tit += titipanDiterima(i) - setorOf(i); return a; }, { total: 0, dibayar: 0, sisa: 0, tit: 0 });
    return `${canKeu() ? `<div class="grid g4" style="margin-bottom:14px"><div class="card kpi"><span>Total tagihan</span><b style="font-size:20px">${C.fmtRp(sum.total)}</b></div><div class="card kpi"><span>Sudah dibayar</span><b style="font-size:20px">${C.fmtRp(sum.dibayar)}</b></div><div class="card kpi ${sum.sisa ? 'bad' : ''}"><span>Sisa tagihan</span><b style="font-size:20px">${C.fmtRp(sum.sisa)}</b></div>${can('fin.report') ? `<div class="card kpi ${sum.tit > 0 ? 'warn' : ''}"><span>Titipan pajak belum disetor</span><b style="font-size:20px">${C.fmtRp(sum.tit)}</b></div>` : ''}</div>
      <div class="card" style="margin-bottom:14px"><h3>Invoice<span class="sp"></span>${can('inv.create') ? '<button class="btn sm pri" data-ku="new" data-k="invoice">+ Invoice</button>' : ''}</h3>
      ${invs.length ? `<div class="tw"><table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Kepada</th><th class="right">Total</th><th class="right">Sisa</th><th>Status</th><th></th></tr>${invs.map((i) => { const t = tot(i); return `<tr class="click" data-ku="view" data-id="${i.id}"><td class="mono small nowrap">${esc(i.nomor)}</td><td class="nowrap">${C.fmtDate(i.tanggal)}</td><td>${esc(i.kepada)}</td><td class="right nowrap">${C.fmtRp(t.total)}</td><td class="right nowrap">${C.fmtRp(t.sisa)}</td><td>${statusBadge(i)}</td><td class="right nowrap">${!t.lunas && can('pay.record') ? `<button class="btn sm ok" data-ku="bayar" data-id="${i.id}">Catat bayar</button>` : ''}</td></tr>`; }).join('')}</table></div>` : '<div class="empty">Belum ada invoice untuk berkas ini.</div>'}</div>
      <div class="card" style="margin-bottom:14px"><h3>Kwitansi / pembayaran<span class="sp"></span>${can('pay.record') ? '<button class="btn sm" data-ku="new" data-k="bayar">+ Kwitansi</button>' : ''}</h3>${ps.length ? `<div class="tw"><table class="t"><tr><th>Tanggal</th><th>No. Kwitansi</th><th>Dari</th><th>Cara</th><th class="right">Jumlah</th></tr>${ps.map((p) => `<tr class="click" data-ku="view" data-id="${p.id}"><td class="nowrap">${C.fmtDate(p.tanggal)}</td><td class="mono small">${esc(p.nomor)}</td><td>${esc(p.dari)}</td><td class="small">${esc(p.metode || '-')}</td><td class="right nowrap">${C.fmtRp(p.jumlah)}</td></tr>`).join('')}</table></div>` : '<div class="empty small">Belum ada pembayaran.</div>'}</div>` : ''}
      <div class="card"><h3>Tanda terima dokumen<span class="sp"></span><button class="btn sm" data-ku="new" data-k="tandaterima">+ Tanda terima</button></h3>${tts.length ? `<div class="tw"><table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Jenis</th><th>Pihak</th><th>Dokumen</th></tr>${tts.map((t) => `<tr class="click" data-ku="view" data-id="${t.id}"><td class="mono small">${esc(t.nomor)}</td><td>${C.fmtDate(t.tanggal)}</td><td>${t.arah === 'serah' ? '<span class="b info">Serah ke klien</span>' : '<span class="b acc">Terima dari klien</span>'}</td><td>${esc(t.pihak)}</td><td>${(t.items || []).length}</td></tr>`).join('')}</table></div>` : '<div class="empty small">Belum ada tanda terima.</div>'}</div>`;
  }
  function bind(b, v) {
    $$('[data-ku]', v).forEach((el) => (el.onclick = (e) => {
      e.stopPropagation();
      const act = el.dataset.ku, id = el.dataset.id;
      if (act === 'view') docView(get(id));
      if (act === 'new') openNew(el.dataset.k, { berkasId: b.id });
      if (act === 'bayar') payForm(null, { invoiceId: id });
    }));
  }

  /* ================= HALAMAN INVOICE & KWITANSI ================= */
  const LSget = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const LSset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* abaikan */ } };
  Views.keuangan = function () {
    setTitle('Invoice & Kwitansi', `<button class="btn" data-k="csv">Unduh CSV</button>${can('inv.create') || can('pay.record') ? '<button class="btn pri" data-k="new">+ Buat</button>' : ''}`);
    const tab = LSget('wn_kdoc', 'invoice'), ym = LSget('wn_kym', C.isoDate().slice(0, 7)), st = LSget('wn_kst', 'belum'), q = (LSget('wn_kq', '') || '').toLowerCase();
    const [yy, mm] = ym.split('-'), bln = `${C.BULAN[+mm - 1]} ${yy}`;
    const invs = all('invoice');
    const piutang = invs.reduce((a, i) => a + tot(i).sisa, 0), lewat = invs.filter(telat).length;
    const masukSum = pays().filter((p) => String(p.tanggal).slice(0, 7) === ym).reduce((a, p) => a + (Number(p.jumlah) || 0), 0);
    const titip = invs.reduce((a, i) => a + Math.max(0, titipanDiterima(i) - setorOf(i)), 0);
    const jasaBulan = invs.filter((i) => String(i.tanggal).slice(0, 7) === ym).reduce((a, i) => a + tot(i).jasa, 0);
    const cocok = (...xs) => !q || xs.some((x) => String(x || '').toLowerCase().includes(q));
    const brk = (r) => { const b = r.berkasId && get(r.berkasId); return b ? `${b.nomor} ${b.judul}` : ''; };
    let list = '', count = 0;
    if (tab === 'invoice') {
      const inMonth = (i) => String(i.tanggal).slice(0, 7) === ym;
      const L = invs.filter((i) => (st === 'belum' ? !tot(i).lunas : st === 'lewat' ? telat(i) : st === 'lunas' ? tot(i).lunas && inMonth(i) : inMonth(i)) && cocok(i.nomor, i.kepada, brk(i))).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)) || (b.nomorUrut || 0) - (a.nomorUrut || 0));
      count = L.length;
      list = L.length ? `<table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Kepada</th><th>Berkas</th><th class="right">Total</th><th class="right">Sisa</th><th>Status</th></tr>${L.map((i) => { const t = tot(i); return `<tr class="click" data-view="${i.id}"><td class="mono small nowrap">${esc(i.nomor)}</td><td class="nowrap">${C.fmtDate(i.tanggal)}</td><td>${esc(i.kepada)}</td><td class="small muted">${esc(brk(i))}</td><td class="right nowrap">${C.fmtRp(t.total)}</td><td class="right nowrap">${C.fmtRp(t.sisa)}</td><td>${statusBadge(i)}</td></tr>`; }).join('')}</table>` : `<div class="empty">Tidak ada invoice${q ? ' yang cocok' : ''}.<br><button class="btn pri" data-newk="invoice" style="margin-top:10px">+ Buat invoice</button></div>`;
    } else if (tab === 'bayar') {
      const L = pays().filter((p) => String(p.tanggal).slice(0, 7) === ym && cocok(p.nomor, p.dari, p.untuk, brk(p))).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)) || (b.nomorUrut || 0) - (a.nomorUrut || 0));
      count = L.length;
      list = L.length ? `<table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Dari</th><th>Untuk</th><th>Cara</th><th class="right">Jumlah</th></tr>${L.map((p) => `<tr class="click" data-view="${p.id}"><td class="mono small nowrap">${esc(p.nomor)}</td><td class="nowrap">${C.fmtDate(p.tanggal)}</td><td>${esc(p.dari)}</td><td class="small muted">${esc(p.untuk || '')}</td><td class="small">${esc(p.metode || '')}</td><td class="right nowrap">${C.fmtRp(p.jumlah)}</td></tr>`).join('')}<tr><td colspan="5" class="right"><b>Jumlah ${bln}</b></td><td class="right nowrap"><b>${C.fmtRp(L.reduce((a, p) => a + (Number(p.jumlah) || 0), 0))}</b></td></tr></table>` : `<div class="empty">Belum ada kwitansi ${bln}${q ? ' yang cocok' : ''}.<br><button class="btn pri" data-newk="bayar" style="margin-top:10px">+ Buat kwitansi</button></div>`;
    } else {
      const L = all('tandaterima').filter((t) => String(t.tanggal).slice(0, 7) === ym && cocok(t.nomor, t.pihak, t.berkas)).sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
      count = L.length;
      list = L.length ? `<table class="t"><tr><th>Nomor</th><th>Tanggal</th><th>Jenis</th><th>Pihak</th><th>Berkas</th><th>Dok.</th></tr>${L.map((t) => `<tr class="click" data-view="${t.id}"><td class="mono small nowrap">${esc(t.nomor)}</td><td class="nowrap">${C.fmtDate(t.tanggal)}</td><td>${t.arah === 'serah' ? '<span class="b info">Serah</span>' : '<span class="b acc">Terima</span>'}</td><td>${esc(t.pihak)}</td><td class="small muted">${esc(t.berkas || '')}</td><td>${(t.items || []).length}</td></tr>`).join('')}</table>` : `<div class="empty">Belum ada tanda terima ${bln}${q ? ' yang cocok' : ''}.<br><button class="btn pri" data-newk="tandaterima" style="margin-top:10px">+ Buat tanda terima</button></div>`;
    }
    $('#view').innerHTML = `<div class="grid g4"><div class="card kpi ${piutang ? 'bad' : ''} click" data-goto="belum"><span>Tagihan belum dibayar${lewat ? ` · ${lewat} lewat tempo` : ''}</span><b style="font-size:22px">${C.fmtRp(piutang)}</b></div>
      <div class="card kpi click" data-goto="bayar"><span>Uang masuk ${C.BULAN[+mm - 1]}</span><b style="font-size:22px">${C.fmtRp(masukSum)}</b></div>
      ${can('fin.report') ? `<div class="card kpi"><span>Biaya jasa ditagih ${C.BULAN[+mm - 1]}</span><b style="font-size:22px">${C.fmtRp(jasaBulan)}</b></div>
      <div class="card kpi ${titip ? 'warn' : ''}"><span>Titipan pajak belum disetor</span><b style="font-size:22px">${C.fmtRp(titip)}</b></div>` : ''}</div>
      <div class="tabs" style="margin-top:16px">${[['invoice', 'Invoice'], ['bayar', 'Kwitansi'], ['tandaterima', 'Tanda terima']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="row" style="margin-bottom:12px"><input class="in" type="search" id="kq" placeholder="Cari nomor, nama klien, berkas…" value="${esc(LSget('wn_kq', ''))}" style="flex:1;min-width:200px">
        <input class="in" type="month" id="ym" value="${ym}" style="width:auto" title="Bulan">
        ${tab === 'invoice' ? `<select class="in" id="st" style="width:auto">${[['belum', 'Belum lunas'], ['lewat', 'Lewat jatuh tempo'], ['lunas', 'Lunas'], ['semua', 'Semua']].map(([v, l]) => `<option value="${v}" ${st === v ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        <span class="small muted">${count} dokumen</span></div>
      <div class="card tw">${list}</div>
      <p class="small muted">Ketuk baris untuk melihat, mengunduh PDF, membagikan, mencatat pembayaran, atau mengubah. ${tab === 'invoice' && (st === 'belum' || st === 'lewat') ? 'Invoice belum lunas tampil dari semua bulan; pilihan Lunas/Semua mengikuti bulan.' : ''} Titipan pajak dianggap terbayar lebih dulu dari setiap pembayaran klien.</p>
      <button class="fabk" data-newmenu aria-label="Buat dokumen">+</button>`;
    let tq;
    $('#kq').oninput = (e) => { clearTimeout(tq); tq = setTimeout(() => { LSset('wn_kq', e.target.value); rerender(); setTimeout(() => { const i = $('#kq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); }, 300); };
    $('#ym').onchange = (e) => { LSset('wn_kym', e.target.value || C.isoDate().slice(0, 7)); rerender(); };
    if ($('#st')) $('#st').onchange = (e) => { LSset('wn_kst', e.target.value); rerender(); };
    $$('[data-tab]').forEach((b) => (b.onclick = () => { LSset('wn_kdoc', b.dataset.tab); rerender(); }));
    $$('[data-goto]').forEach((b) => (b.onclick = () => { if (b.dataset.goto === 'bayar') LSset('wn_kdoc', 'bayar'); else { LSset('wn_kdoc', 'invoice'); LSset('wn_kst', 'belum'); } rerender(); }));
    $$('[data-view]').forEach((el) => (el.onclick = () => docView(get(el.dataset.view))));
    $$('[data-newk]').forEach((el) => (el.onclick = () => openNew(el.dataset.newk)));
    $('[data-newmenu]').onclick = () => newMenu();
    $('#topAct').onclick = (e) => {
      if (e.target.closest('[data-k=new]')) return newMenu();
      if (!e.target.closest('[data-k=csv]')) return;
      const qq = (s) => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
      let rows;
      if (tab === 'bayar') rows = [['Nomor', 'Tanggal', 'Dari', 'Untuk', 'Cara', 'Jumlah', 'Invoice', 'Berkas']].concat(pays().filter((p) => String(p.tanggal).slice(0, 7) === ym).map((p) => [p.nomor, p.tanggal, p.dari, p.untuk, p.metode, p.jumlah, (get(p.invoiceId) || {}).nomor || '', brk(p)]));
      else if (tab === 'tandaterima') rows = [['Nomor', 'Tanggal', 'Jenis', 'Pihak', 'Berkas', 'Dokumen']].concat(all('tandaterima').filter((t) => String(t.tanggal).slice(0, 7) === ym).map((t) => [t.nomor, t.tanggal, t.arah, t.pihak, t.berkas, (t.items || []).map((i) => i.nama).join(', ')]));
      else rows = [['Nomor', 'Tanggal', 'Jatuh tempo', 'Berkas', 'Kepada', 'Biaya jasa', 'Diskon', 'Titipan', 'Total', 'Dibayar', 'Sisa']].concat(invs.map((i) => { const t = tot(i); return [i.nomor, i.tanggal, i.jatuhTempo || '', brk(i), i.kepada, t.jasa, t.diskon, t.titipan, t.total, t.dibayar, t.sisa]; }));
      download(new Blob(['﻿' + rows.map((r) => r.map(qq).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${NAMA[tab].toLowerCase().replace(' ', '-')}-${tab === 'invoice' ? C.isoDate() : ym}.csv`);
    };
  };

  // angka uang otomatis bertitik saat kolom ditinggalkan
  document.addEventListener('focusout', (e) => { const t = e.target; if (t && t.matches && t.matches('#sheet input.money, #sheet input[data-f=harga]') && t.value.trim()) t.value = rpIn(C.parseNum(t.value)) || t.value; });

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
        ${field('tempo', 'Jatuh tempo invoice bawaan (hari, kosongkan bila tidak ada)', p.tempo, { attr: 'inputmode="numeric"' })}${field('gaya', 'Tata letak', p.gaya, { type: 'select', options: [['tengah', 'Logo di tengah, rekening di bawah tabel'], ['kiri', 'Logo di kiri, rekening di kaki halaman']] })}
        ${field('catatan', 'Catatan bawaan invoice (opsional)', p.catatan, { type: 'textarea', rows: 2, cls: 'full', ph: 'mis. Pembayaran dapat dilakukan bertahap' })}
        ${field('warna', 'Warna tagline', p.warna || (key === 'notaris' ? '#e8b923' : '#8c6a1c'), { type: 'color' })}
        </div><button class="btn pri">Simpan ${KOP_LABEL[key]}</button></form>`;
    };
    v.innerHTML += `<p class="small muted" style="margin:0 0 12px">Kop dipakai untuk invoice, kwitansi dan tanda terima. Berkas PPAT memakai Kop PPAT, berkas notaris memakai Kop Notaris (bisa diganti per dokumen).</p><div class="grid g2">${card('ppat')}${card('notaris')}</div>`;
    const upd = (key, patch) => { const kk = kantor(); kk.kop = kk.kop || {}; kk.kop[key] = Object.assign(kopOf(key), patch); save(kk); };
    $$('form[data-kop]', v).forEach((f) => (f.onsubmit = (e) => {
      e.preventDefault(); const key = f.dataset.kop; const d = formData(f);
      d.bank = d.bank.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x[0]).map(([bank, rek, an]) => ({ bank, rek: rek || '', an: an || '' }));
      d.prefix = d.prefix.replace(/\s+/g, '').toUpperCase(); d.tempo = String(parseInt(d.tempo, 10) || '');
      upd(key, d); log('Ubah ' + KOP_LABEL[key]); toast(KOP_LABEL[key] + ' disimpan');
    }));
    $$('[data-logo]', v).forEach((b) => (b.onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { try { upd(b.dataset.logo, { logo: await K.fileToPngDataUrl(i.files[0]) }); rerender(); } catch (e) { toast(e.message); } }; i.click(); }));
    $$('[data-logodef]', v).forEach((b) => (b.onclick = async () => { upd(b.dataset.logodef, { logo: await K.assetDataUrl(b.dataset.logodef === 'ppat' ? 'assets/logo-ppat.png' : 'assets/logo-notaris.png') }); rerender(); }));
    $$('[data-logodel]', v).forEach((b) => (b.onclick = () => { upd(b.dataset.logodel, { logo: '' }); rerender(); }));
    $$('[data-prev]', v).forEach((b) => (b.onclick = async () => {
      const key = b.dataset.prev;
      const inv = { kop: key, nomor: `01/INV/${kopOf(key).prefix}/${K.ROMAWI[new Date().getMonth()]}/${new Date().getFullYear()}`, tanggal: today(), kepada: 'Contoh Klien', info: key === 'ppat' ? 'NJOP Rp. 232.878.000,-' : '', labelTitipan: 'PPH dan BPHTB', items: [{ desk: 'Biaya jasa contoh', kelompok: 'jasa', qty: 1, harga: 2500000 }, { desk: 'Biaya kedua', kelompok: 'jasa', qty: 1, harga: 1500000 }].concat(key === 'ppat' ? [{ desk: 'BPHTB', kelompok: 'titipan', qty: 1, harga: 2000000 }] : []), catatan: kopOf(key).catatan || (key === 'notaris' ? 'Contoh catatan pembayaran bertahap' : '') };
      try { download((await K.invoice(inv, kopOf(key), [])).output('blob'), `Contoh invoice ${KOP_LABEL[key]}.pdf`); } catch (e) { toast('PDF gagal: ' + e.message); }
    }));
  }

  function ringkas() {
    const invs = all('invoice'), ym = today().slice(0, 7);
    const piutang = invs.reduce((a, i) => a + tot(i).sisa, 0), lewat = invs.filter(telat).length;
    const masuk = pays().filter((p) => String(p.tanggal).slice(0, 7) === ym).reduce((a, p) => a + (Number(p.jumlah) || 0), 0);
    const titip = invs.reduce((a, i) => a + Math.max(0, titipanDiterima(i) - setorOf(i)), 0);
    return `<div class="grid g4" style="margin-top:14px"><a class="card kpi ${piutang ? 'bad' : ''}" href="#/keuangan" style="text-decoration:none;color:inherit"><span>Piutang (belum dibayar)</span><b style="font-size:20px">${C.fmtRp(piutang)}</b></a>
      <div class="card kpi ${lewat ? 'bad' : ''}"><span>Invoice lewat tempo</span><b>${lewat}</b></div>
      <div class="card kpi"><span>Uang masuk bulan ini</span><b style="font-size:20px">${C.fmtRp(masuk)}</b></div>
      ${can('fin.report') ? `<div class="card kpi ${titip ? 'warn' : ''}"><span>Titipan pajak belum disetor</span><b style="font-size:20px">${C.fmtRp(titip)}</b></div>` : ''}</div>`;
  }
  return { berkasBody, bind, kopSettings, docView, newMenu, ringkas };
};
