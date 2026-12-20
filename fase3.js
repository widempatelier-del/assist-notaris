/* Assist Notaris — Fase 3: Format untuk Claude & Tarif layanan */
window.AppFase3 = function (A) {
  'use strict';
  const { C, $, $$, esc, get, all, save, log, can, toast, openSheet, closeSheet, formData, field, setTitle, rerender, Views, userName } = A;
  const DS = window.DriveSync;
  const JENIS = Object.fromEntries(C.FORMAT_JENIS);
  const STATUS = { baru: ['Baru, belum dibaca Claude', 'warn'], dibaca: ['Sudah dibaca Claude', 'info'], dipasang: ['Sudah dipasang di aplikasi', 'ok'], revisi: ['Perlu perbaikan', 'bad'] };
  const badge = (s) => `<span class="b ${(STATUS[s] || STATUS.baru)[1]}">${(STATUS[s] || STATUS.baru)[0]}</span>`;
  const size = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');

  /* ================= FORMAT UNTUK CLAUDE ================= */
  Views.format = function () {
    setTitle('Format untuk Claude', `<button class="btn pri" data-f="up">+ Unggah format</button>`);
    const list = all('format').sort((a, b) => (b.at || 0) - (a.at || 0));
    const isN = A.S.user.peran === 'notaris';
    $('#view').innerHTML = `<div class="card" style="margin-bottom:14px"><h3>Cara kerja</h3>
      <ol class="small" style="margin:6px 0 0;padding-left:18px;line-height:1.8">
        <li>Unggah contoh format: draf akta (Word), laporan MPD/PPAT, kop, atau format lain.</li>
        <li>File disimpan apa adanya di Google Drive kantor: <b>Assist Notaris / 08_FORMAT_CLAUDE / &lt;jenis&gt;</b>.</li>
        <li>Di chat Claude, tulis: <i>"baca format baru Assist Notaris"</i>. Claude membaca folder itu dan memasangnya sebagai template atau laporan.</li>
        <li>Coba hasilnya. Kalau belum sesuai, ubah status menjadi <b>Perlu perbaikan</b> dan tulis catatannya.</li></ol>
      <p class="warnbox small" style="margin-top:10px">File di folder ini <b>tidak dienkripsi</b>. Sebaiknya samarkan data klien (nama, NIK, alamat) sebelum mengunggah. Data klien di aplikasi tetap terenkripsi dan tidak bisa dibaca Claude.</p>
      ${!DS.isConnected() ? '<p class="warnbox small">Google Drive belum terhubung di perangkat ini. Hubungkan dulu di Pengaturan → Sinkron Drive.</p>' : ''}</div>
      <div class="card tw"><h3>Daftar format (${list.length})</h3>${list.length ? `<table class="t"><tr><th>Jenis</th><th>File</th><th>Diunggah</th><th>Status</th><th>Catatan</th><th></th></tr>${list.map((r) => `<tr>
        <td><span class="b acc">${esc(JENIS[r.jenis] || r.jenis)}</span></td><td><b>${esc(r.nama)}</b><div class="small muted">${size(r.size || 0)}${r.link ? ` · <a href="${esc(r.link)}" target="_blank" rel="noopener">buka di Drive</a>` : ''}</div></td>
        <td class="small nowrap">${esc(userName(r.by))}<br>${new Date(r.at).toLocaleString('id-ID')}</td><td>${badge(r.status)}</td><td class="small">${esc(r.catatan || '')}</td>
        <td class="right nowrap"><button class="btn sm" data-f="st" data-id="${r.id}">Ubah status</button>${isN || r.by === A.S.user.id ? ` <button class="btn sm ghost" data-f="del" data-id="${r.id}">✕</button>` : ''}</td></tr>`).join('')}</table>` : '<div class="empty">Belum ada format yang diunggah.</div>'}</div>`;
    $('#topAct').onclick = (e) => { if (e.target.closest('[data-f=up]')) upload(); };
    $('#view').onclick = (e) => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      const r = get(b.dataset.id);
      if (b.dataset.f === 'st') setStatus(r);
      if (b.dataset.f === 'del') hapus(r);
    };
  };
  function upload() {
    if (!DS.isConnected()) return toast('Hubungkan Google Drive dulu (Pengaturan → Sinkron Drive)');
    openSheet('Unggah format', `<form id="fF">${field('jenis', 'Jenis format', 'akta', { type: 'select', options: C.FORMAT_JENIS })}
      ${field('catatan', 'Keterangan untuk Claude (opsional)', '', { type: 'textarea', rows: 3, ph: 'mis. Akta Hibah yang biasa dipakai; bagian saksi selalu sama' })}
      <div class="f"><label>File (Word, PDF, Excel, atau foto; bisa lebih dari satu)</label><input type="file" name="file" multiple accept=".doc,.docx,.pdf,.xls,.xlsx,.csv,.txt,.rtf,.odt,image/*"></div>
      <label class="check small"><input type="checkbox" name="samar"> Data klien di file ini sudah disamarkan, atau saya setuju file disimpan tanpa enkripsi</label></form><p class="small muted" id="msg"></p>`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="go">Unggah</button>`, (sh) => {
        $('#go', sh).onclick = async () => {
          const f = $('#fF', sh), files = Array.from(f.file.files || []), d = formData(f);
          if (!files.length) return toast('Pilih file dulu');
          if (!f.samar.checked) return toast('Centang pernyataan data klien dulu');
          if (files.some((x) => x.size > 25e6)) return toast('Ukuran maksimum 25 MB per file');
          const btn = $('#go', sh); btn.disabled = true;
          try {
            for (const [i, file] of files.entries()) {
              $('#msg', sh).textContent = `Mengunggah ${i + 1}/${files.length}: ${file.name}…`;
              const stamp = C.isoDate() + ' ';
              const meta = await DS.putFormat(d.jenis, stamp + file.name, file);
              save({ id: C.uid(), type: 'format', jenis: d.jenis, nama: file.name, size: file.size, mime: file.type, driveId: meta.id, link: meta.webViewLink || '', catatan: d.catatan, status: 'baru', at: Date.now(), by: A.S.user.id });
              log('Unggah format untuk Claude', `${JENIS[d.jenis]} · ${file.name}`);
            }
            closeSheet(); toast('Format terunggah. Minta Claude membacanya di chat.'); rerender();
          } catch (err) { $('#msg', sh).textContent = 'Gagal: ' + err.message; btn.disabled = false; }
        };
      });
  }
  function setStatus(r) {
    openSheet('Status format', `<p><b>${esc(r.nama)}</b></p>${field('status', 'Status', r.status || 'baru', { type: 'select', options: Object.entries(STATUS).map(([k, v]) => [k, v[0]]) })}${field('catatan', 'Catatan', r.catatan || '', { type: 'textarea', rows: 3 })}`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Simpan</button>`, (sh) => {
        $('#ok', sh).onclick = () => { const d = formData(sh); Object.assign(r, d); save(r); log('Status format', `${r.nama} → ${STATUS[d.status][0]}`); closeSheet(); rerender(); };
      });
  }
  async function hapus(r) {
    if (!confirm(`Hapus format "${r.nama}"? File di Drive dipindah ke tempat sampah.`)) return;
    try { if (r.driveId && DS.isConnected()) await DS.trashFile(r.driveId); } catch (e) { toast('File Drive tidak bisa dihapus: ' + e.message); }
    A.remove(r); log('Hapus format', r.nama); rerender();
  }

  /* ================= TARIF LAYANAN ================= */
  const DEFAULT_TARIF = [
    'Validasi SPPT dan Pengecekan Sertipikat', 'Validasi dan Verifikasi BPHTB, PPh', 'Biaya AJB', 'Biaya Akta Hibah', 'Biaya APHB', 'Biaya APHT / SKMHT', 'Balik Nama di BPN',
    'Pendaftaran Hak Tanggungan (HT-el)', 'Biaya Akta Pendirian PT', 'Biaya Akta Pendirian CV', 'Pengesahan Kemenkum (AHU)', 'Pendaftaran SABU (AHU)', 'NIB / OSS', 'NPWP Badan',
    'Biaya Akta PPJB', 'Biaya Akta Kuasa Menjual', 'Biaya Akta Sewa Menyewa', 'Biaya Akta Perubahan', 'Keterangan Hak Waris', 'Legalisasi', 'Waarmerking', 'Fidusia',
  ];
  const tarifRec = () => get('tarif') || { id: 'tarif', type: 'tarif', rows: DEFAULT_TARIF.map((desk) => ({ desk, harga: 0 })) };
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  function tarifHarga(desk) { const r = tarifRec().rows.find((x) => norm(x.desk) === norm(desk)); return r && Number(r.harga) ? Number(r.harga) : ''; }
  const tarifNames = () => tarifRec().rows.map((r) => r.desk).filter(Boolean);
  function tarifSettings(v) {
    const box = $('#tarifBox', v); if (!box) return;
    const rec = tarifRec(); const rows = rec.rows.slice();
    const draw = () => {
      box.innerHTML = `<div class="card" style="max-width:820px"><h3>Tarif layanan</h3><p class="small muted">Honor bawaan per uraian. Saat membuat invoice, uraian yang namanya sama otomatis terisi harga ini (tetap bisa diubah per invoice).</p>
        <table class="t">${rows.map((r, i) => `<tr data-i="${i}"><td><input class="in" data-k="desk" value="${esc(r.desk)}"></td><td style="width:200px"><input class="in money" data-k="harga" inputmode="numeric" value="${Number(r.harga) ? C.fmtRp(r.harga).replace('Rp ', '') : ''}" placeholder="0"></td><td class="right" style="width:40px"><button class="btn sm ghost" data-del="${i}">✕</button></td></tr>`).join('')}</table>
        <div class="row" style="margin-top:10px"><button class="btn" id="tAdd">+ Baris</button><span class="sp"></span><button class="btn pri" id="tSave">Simpan tarif</button></div></div>`;
      const read = () => $$('tr[data-i]', box).forEach((tr) => { const r = rows[+tr.dataset.i]; r.desk = $('[data-k=desk]', tr).value.trim(); r.harga = C.parseNum($('[data-k=harga]', tr).value); });
      $('#tAdd', box).onclick = () => { read(); rows.push({ desk: '', harga: 0 }); draw(); };
      $$('[data-del]', box).forEach((b) => (b.onclick = () => { read(); rows.splice(+b.dataset.del, 1); draw(); }));
      $$('.money', box).forEach((inp) => (inp.onblur = () => { const n = C.parseNum(inp.value); inp.value = n ? C.fmtRp(n).replace('Rp ', '') : ''; }));
      $('#tSave', box).onclick = () => { read(); rec.rows = rows.filter((r) => r.desk); save(rec); log('Ubah tarif layanan'); toast('Tarif tersimpan'); };
    };
    draw();
  }


  /* ================= DOKUMEN PERSYARATAN PER LAYANAN ================= */
  function dokSettings(v) {
    const box = $('#dokBox', v); if (!box) return;
    const rec = get('dokcfg') || { id: 'dokcfg', type: 'dokcfg', custom: {}, per: {} };
    rec.custom = rec.custom || {}; rec.per = rec.per || {};
    let cur = box.dataset.l || C.LAYANAN[0].id;
    const draw = () => {
      Object.assign(C.DOK, rec.custom);
      const l = C.layanan(cur), list = rec.per[cur] || l.dok.slice();
      const keys = Object.keys(C.DOK);
      box.innerHTML = `<div class="card" style="max-width:820px"><h3>Dokumen persyaratan</h3>
        <p class="small muted">Atur dokumen yang harus dikumpulkan untuk setiap jenis layanan. Daftar ini dipakai otomatis saat membuat pekerjaan baru. Pekerjaan yang sudah ada tidak berubah; di sana item bisa ditambah atau dihapus langsung di tab Dokumen.</p>
        ${field('l', 'Jenis layanan', cur, { type: 'select', options: C.LAYANAN.map((x) => [x.id, (x.kategori === 'ppat' ? 'PPAT · ' : 'Notaris · ') + x.label.replace(' (PPAT)', '')]) })}
        <table class="t">${keys.map((k) => `<tr><td style="width:32px"><input type="checkbox" data-k="${k}" ${list.includes(k) ? 'checked' : ''}></td><td>${esc(C.DOK[k])}${rec.custom[k] ? ' <span class="b">tambahan</span>' : ''}</td></tr>`).join('')}</table>
        <div class="row" style="margin-top:10px"><input class="in" id="newDok" placeholder="Nama dokumen baru, mis. Surat roya dari bank" style="flex:1;min-width:200px"><button class="btn" id="addDok">+ Tambah</button></div>
        <div class="row" style="margin-top:10px"><button class="btn ghost" id="resetDok">Kembalikan bawaan</button><span class="sp"></span><button class="btn pri" id="saveDok">Simpan untuk ${esc(l.label.replace(' (PPAT)', ''))}</button></div></div>`;
      const read = () => $$('[data-k]', box).filter((x) => x.checked).map((x) => x.dataset.k);
      $('[name=l]', box).onchange = (e) => { cur = box.dataset.l = e.target.value; draw(); };
      $('#addDok', box).onclick = () => { const t = $('#newDok', box).value.trim(); if (!t) return; const sel = read(); const k = 'c' + C.uid().slice(-6); rec.custom[k] = t; rec.per[cur] = sel.concat([k]); draw(); };
      $('#resetDok', box).onclick = () => { delete rec.per[cur]; draw(); };
      $('#saveDok', box).onclick = () => { rec.per[cur] = read(); save(rec); log('Ubah dokumen persyaratan', l.label); toast('Tersimpan'); };
    };
    draw();
  }

  A.F3 = { tarifSettings, tarifHarga, tarifNames, dokSettings };
};
