/* Assist Notaris — kerangka aplikasi: data, kunci kantor, login PIN, navigasi, sinkron, pengaturan */
(function () {
  'use strict';
  const C = window.Core, V = window.Vault, DS = window.DriveSync;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = window.localStorage;

  /* ================= DATA ================= */
  const S = { header: null, records: [], user: null, idx: null, dirty: false };
  const index = () => { if (!S.idx) S.idx = new Map(S.records.map((r) => [r.id, r])); return S.idx; };
  const get = (id) => index().get(id);
  const all = (type) => S.records.filter((r) => r.type === type && !r.deleted);
  const kantor = () => get('kantor') || {};
  const userName = (id) => (get(id) || {}).nama || '—';

  let persistT = null;
  function persist() {
    clearTimeout(persistT);
    persistT = setTimeout(async () => { try { await V.put('kv', 'data', await V.encryptJson(S.records)); } catch (e) { toast('Gagal menyimpan: ' + e.message); } }, 200);
  }
  function save(rec, opts = {}) {
    rec.updatedAt = Date.now(); if (S.user) rec.updatedBy = S.user.id;
    const i = S.records.findIndex((r) => r.id === rec.id);
    if (i >= 0) S.records[i] = rec; else S.records.push(rec);
    S.idx = null; S.dirty = true; persist();
    if (!opts.quiet) scheduleSync(2500);
    return rec;
  }
  function remove(rec) { rec.deleted = true; save(rec); }
  function log(aksi, ref) {
    if (!S.user) return;
    save({ id: C.uid(), type: 'log', at: Date.now(), by: S.user.id, aksi, ref: ref || '' }, { quiet: true });
  }
  const can = (perm) => C.can(S.user, perm);

  /* ================= UI helpers ================= */
  function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms); }
  const sheet = $('#sheet');
  function openSheet(title, body, foot, onMount) {
    sheet.innerHTML = `<div class="sh-h"><h2>${esc(title)}</h2><button class="btn ghost" data-close>✕</button></div><div class="sh-b">${body}</div>${foot ? `<div class="sh-f">${foot}</div>` : ''}`;
    if (!sheet.open) sheet.showModal();
    $$('[data-close]', sheet).forEach((b) => (b.onclick = () => sheet.close()));
    if (onMount) onMount(sheet);
  }
  const closeSheet = () => sheet.open && sheet.close();
  function formData(root) {
    const o = {};
    $$('[name]', root).forEach((el) => { o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
    return o;
  }
  const field = (name, label, val = '', opts = {}) => {
    const type = opts.type || 'text';
    let inp;
    if (type === 'select') inp = `<select name="${name}">${opts.options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    else if (type === 'textarea') inp = `<textarea name="${name}" ${opts.rows ? `rows="${opts.rows}"` : ''}>${esc(val)}</textarea>`;
    else inp = `<input name="${name}" type="${type}" value="${esc(val)}" ${opts.ph ? `placeholder="${esc(opts.ph)}"` : ''} ${opts.attr || ''}>`;
    return `<div class="f ${opts.cls || ''}"><label>${esc(label)}</label>${inp}${opts.hint ? `<span class="hint">${esc(opts.hint)}</span>` : ''}</div>`;
  };
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  const initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const ago = (t) => { const s = (Date.now() - t) / 1000; if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + ' mnt lalu'; if (s < 86400) return Math.floor(s / 3600) + ' jam lalu'; return C.fmtDate(C.isoDate(new Date(t))); };

  /* ================= GATE: buat/gabung/buka/login ================= */
  const gate = $('#gate'), shell = $('#shell');
  function showGate(html, onMount) { shell.hidden = true; gate.innerHTML = html; if (onMount) onMount(gate); }

  /* ---------- Update otomatis ke semua perangkat ----------
     Setiap rilis menaikkan version.json. Aplikasi mengecek tiap 2 menit & saat dibuka; bila ada versi baru,
     service worker diperbarui lalu halaman dimuat ulang sendiri. Pengguna yang sedang masuk tetap masuk (tanpa PIN ulang). */
  const APP_VERSION = 16;
  let updPending = false;
  async function checkUpdate() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const v = (await r.json()).v; if (!(v > APP_VERSION) || updPending) return;
      updPending = true;
      const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      if (reg) { try { await reg.update(); } catch (e) { /* abaikan */ } }
      let done = false; const go = () => { if (!done) { done = true; applyUpdate(); } };
      if (navigator.serviceWorker && reg) navigator.serviceWorker.addEventListener('controllerchange', go, { once: true });
      setTimeout(go, reg ? 15000 : 500);
    } catch (e) { /* offline: abaikan */ }
  }
  function applyUpdate() {
    const busy = sheet.open || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && S.user);
    if (busy) { const bn = $('#syncBanner'); if (bn && S.user) { bn.style.display = ''; bn.innerHTML = '<b>Versi baru Assist Notaris siap.</b> Akan diperbarui otomatis setelah Anda selesai mengisi. <u>Ketuk untuk perbarui sekarang</u>.'; bn.onclick = reloadNow; } return setTimeout(applyUpdate, 10000); }
    reloadNow();
  }
  function reloadNow() {
    try { if (S.user) sessionStorage.setItem('wn_resume', JSON.stringify({ u: S.user.id, h: location.hash, t: Date.now() })); } catch (e) { /* abaikan */ }
    location.reload();
  }
  function resumeAfterUpdate() {
    try {
      const r = JSON.parse(sessionStorage.getItem('wn_resume') || 'null'); sessionStorage.removeItem('wn_resume');
      if (!r || Date.now() - r.t > 120000) return false;
      const u = get(r.u); if (!u || u.aktif === false) return false;
      S.user = u; if (r.h) history.replaceState(null, '', r.h); startShell(); toast('Assist Notaris diperbarui ke versi terbaru'); return true;
    } catch (e) { return false; }
  }
  setInterval(checkUpdate, 120000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });

  async function boot() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    S.header = await V.get('kv', 'header');
    if (!S.header) { setTimeout(checkUpdate, 3000); return screenWelcome(); }
    const askPw = LS.getItem('wn_askpw') === '1';
    const raw = askPw ? null : await V.deviceUnwrap();
    if (raw) { await V.openRaw(raw); await loadData(); setTimeout(checkUpdate, 3000); if (resumeAfterUpdate()) return; return screenLogin(); }
    screenPassword();
  }
  async function loadData() {
    const obj = await V.get('kv', 'data');
    S.records = obj ? await V.decryptJson(obj) : []; S.idx = null;
  }

  function screenWelcome() {
    showGate(`<div class="gatebox"><span class="seal" style="margin-bottom:12px">A</span><h2>Assist Notaris</h2>
      <p class="muted">Asisten administrasi kantor Notaris &amp; PPAT. Data tersimpan terenkripsi di perangkat kantor dan Google Drive kantor Anda sendiri.</p>
      <div class="stack"><button class="btn pri" style="width:100%;justify-content:center;padding:11px" id="gNew">Buat kantor baru</button>
      <button class="btn" style="width:100%;justify-content:center;padding:11px" id="gJoin">Gabung kantor yang sudah ada (dari Google Drive)</button>
      <button class="btn ghost small" style="width:100%;justify-content:center" id="gImp">Pulihkan dari file cadangan (.anx)</button></div></div>`, (g) => {
      $('#gNew', g).onclick = screenCreate; $('#gJoin', g).onclick = screenJoin; $('#gImp', g).onclick = () => importBackup(true);
    });
  }

  function screenCreate() {
    showGate(`<div class="gatebox wide"><h2>Buat kantor baru</h2><p class="muted small">Isi data kantor. Semua bisa diubah lagi di Pengaturan, kecuali kata sandi yang hanya bisa diganti oleh notaris.</p>
      <form id="fNew"><div class="fg">
      ${field('namaNotaris', 'Nama notaris (tanpa gelar)', '', { ph: 'mis. ANI RAHMAWATI' })}${field('gelar', 'Gelar', 'Sarjana Hukum, Magister Kenotariatan')}
      ${field('kedudukan', 'Tempat kedudukan notaris', '', { ph: 'mis. Kabupaten Cianjur' })}${field('wilayah', 'Daerah kerja PPAT', '', { ph: 'mis. Kabupaten Cianjur' })}
      ${field('alamat', 'Alamat kantor', '', { cls: 'full' })}
      ${field('telepon', 'Telepon / WhatsApp kantor', '')}${field('zona', 'Zona waktu', 'WIB', { type: 'select', options: ['WIB', 'WITA', 'WIT'] })}
      </div><hr><div class="fg">
      ${field('pw1', 'Kata sandi kantor (min. 8 karakter)', '', { type: 'password', hint: 'Dipakai untuk mengenkripsi seluruh data kantor.' })}${field('pw2', 'Ulangi kata sandi', '', { type: 'password' })}
      ${field('pin', 'PIN Anda sebagai notaris (4–6 angka)', '', { type: 'password', attr: 'inputmode="numeric" maxlength="6"', hint: 'Untuk masuk sehari-hari di perangkat ini.' })}
      </div><div class="row"><button type="button" class="btn" id="back">Kembali</button><span class="sp"></span><button class="btn pri">Buat kantor</button></div></form></div>`, (g) => {
      $('#back', g).onclick = screenWelcome;
      $('#fNew', g).onsubmit = async (e) => {
        e.preventDefault(); const d = formData(e.target);
        if (!d.namaNotaris || !d.kedudukan) return toast('Nama notaris dan kedudukan wajib diisi');
        if (d.pw1.length < 8) return toast('Kata sandi minimal 8 karakter');
        if (d.pw1 !== d.pw2) return toast('Ulangan kata sandi tidak sama');
        if (!/^\d{4,6}$/.test(d.pin)) return toast('PIN harus 4–6 angka');
        const btn = $('button.pri', g); btn.disabled = true; btn.textContent = 'Menyiapkan enkripsi…';
        const { header, recovery } = await V.create(d.pw1);
        const raw = await V.unlock(header, d.pw1);
        S.header = header; await V.put('kv', 'header', header); await V.deviceWrap(raw);
        const now = Date.now();
        S.records = [
          { id: 'kantor', type: 'kantor', namaNotaris: d.namaNotaris.toUpperCase(), gelar: d.gelar, kedudukan: d.kedudukan, wilayah: d.wilayah || d.kedudukan, alamat: d.alamat, telepon: d.telepon, zona: d.zona, lockMin: 10, createdAt: now, updatedAt: now },
          { id: C.uid(), type: 'user', nama: d.namaNotaris.toUpperCase(), peran: 'notaris', aktif: true, pinHash: await V.sha(header.kantorId + ':' + d.pin), createdAt: now, updatedAt: now },
        ];
        S.idx = null; await V.put('kv', 'data', await V.encryptJson(S.records));
        screenRecovery(recovery);
      };
    });
  }
  function screenRecovery(code, after) {
    showGate(`<div class="gatebox"><h2>Kode pemulihan</h2>
      <p class="muted small">Jika kata sandi kantor lupa, <b>hanya kode ini</b> yang bisa membuka data. Tidak ada orang lain (termasuk pengembang) yang bisa memulihkannya.</p>
      <div class="code" id="rc">${esc(code)}</div>
      <p class="small">Cetak atau tulis, lalu simpan di brankas/tempat aman — jangan disimpan di HP atau email.</p>
      <div class="row"><button class="btn" id="pr">Cetak</button><span class="sp"></span></div><hr>
      <label class="check"><input type="checkbox" id="ok"> Kode sudah saya simpan dengan aman</label><br>
      <button class="btn pri" id="go" disabled style="width:100%;justify-content:center">Lanjut</button></div>`, (g) => {
      $('#ok', g).onchange = (e) => ($('#go', g).disabled = !e.target.checked);
      $('#pr', g).onclick = () => { const w = window.open('', '_blank'); w.document.write(`<h2 style="font-family:serif">Kode Pemulihan — ${esc(kantor().namaNotaris || 'Kantor Notaris')}</h2><p style="font:22px monospace">${esc(code)}</p><p>Dibuat ${new Date().toLocaleString('id-ID')}. Simpan di tempat aman.</p>`); w.document.close(); w.print(); };
      $('#go', g).onclick = after || screenLogin;
    });
  }

  function screenJoin() {
    showGate(`<div class="gatebox"><h2>Gabung kantor</h2>
      <p class="muted small">Untuk perangkat kedua dan seterusnya. Login dengan akun Google Anda sendiri yang <b>sudah diberi akses</b> dari perangkat pertama (Pengaturan → Sinkron Drive → Bagikan akses), atau akun Google yang sama dengan perangkat pertama.</p>
      ${field('client', 'Client ID Google', DS.clientId(), { ph: '…apps.googleusercontent.com', hint: 'Sama dengan yang dipakai di perangkat pertama (lihat Pengaturan → Sinkron).' })}
      <div class="row"><button class="btn" id="back">Kembali</button><span class="sp"></span><button class="btn pri" id="go">Hubungkan Google Drive</button></div>
      <p class="small muted" id="msg"></p></div>`, (g) => {
      $('#back', g).onclick = screenWelcome;
      $('#go', g).onclick = async () => {
        const id = $('[name=client]', g).value.replace(/\s+/g, '');
        LS.setItem(DS.K.client, id); $('#msg', g).textContent = 'Menghubungkan…';
        try {
          await DS.connect(); const header = await DS.fetchHeader();
          if (!header) { $('#msg', g).textContent = 'Belum ada data kantor yang bisa dibaca akun Google ini. Pastikan perangkat pertama sudah sinkron dan sudah membagikan akses ke akun ini (Pengaturan → Sinkron Drive), lalu coba lagi.'; return; }
          S.header = header; screenPassword(true);
        } catch (e) { $('#msg', g).textContent = e.message; }
      };
    });
  }

  function screenPassword(joining) {
    showGate(`<div class="gatebox"><span class="seal" style="margin-bottom:10px">A</span><h2>Buka data kantor</h2>
      <p class="muted small">${joining ? 'Masukkan kata sandi kantor untuk membuka data di perangkat ini.' : 'Perangkat ini meminta kata sandi kantor setiap dibuka.'}</p>
      <form id="f">${field('pw', 'Kata sandi kantor', '', { type: 'password', attr: 'autofocus' })}
      <label class="check small"><input type="checkbox" name="remember" ${LS.getItem('wn_askpw') === '1' ? '' : 'checked'}> Ingat di perangkat ini (selanjutnya cukup PIN)</label><br>
      <button class="btn pri" style="width:100%;justify-content:center">Buka</button></form>
      <hr><button class="btn ghost small" id="rc">Lupa kata sandi? Pakai kode pemulihan</button></div>`, (g) => {
      $('#f', g).onsubmit = async (e) => {
        e.preventDefault(); const d = formData(e.target); const b = $('button.pri', g); b.disabled = true; b.textContent = 'Membuka…';
        try {
          const raw = await V.unlock(S.header, d.pw);
          await afterUnlock(raw, d.remember, joining);
        } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Buka'; }
      };
      $('#rc', g).onclick = () => screenRecoverPw(joining);
    });
  }
  async function afterUnlock(raw, remember, joining) {
    await V.put('kv', 'header', S.header);
    if (remember) { await V.deviceWrap(raw); LS.removeItem('wn_askpw'); } else { await V.del('kv', 'devwrap'); LS.setItem('wn_askpw', '1'); }
    await loadData();
    if (joining) { await runSync(true); }
    screenLogin();
  }
  function screenRecoverPw(joining) {
    showGate(`<div class="gatebox"><h2>Pemulihan</h2><form id="f">
      ${field('code', 'Kode pemulihan', '', { ph: 'XXXX-XXXX-…' })}${field('pw1', 'Kata sandi kantor baru', '', { type: 'password' })}${field('pw2', 'Ulangi kata sandi baru', '', { type: 'password' })}
      <div class="row"><button type="button" class="btn" id="back">Kembali</button><span class="sp"></span><button class="btn pri">Pulihkan</button></div></form></div>`, (g) => {
      $('#back', g).onclick = () => screenPassword(joining);
      $('#f', g).onsubmit = async (e) => {
        e.preventDefault(); const d = formData(e.target);
        if (d.pw1.length < 8 || d.pw1 !== d.pw2) return toast('Kata sandi baru minimal 8 karakter dan harus sama');
        try {
          const raw = await V.unlock(S.header, d.code, 'rc');
          S.header = await V.rewrap(S.header, raw, d.pw1);
          await afterUnlock(raw, true, joining); toast('Kata sandi kantor diganti. Beri tahu semua perangkat.');
          scheduleSync(500);
        } catch (err) { toast(err.message); }
      };
    });
  }

  function screenLogin() {
    const users = all('user').filter((u) => u.aktif !== false);
    if (!users.length) return showGate(`<div class="gatebox"><h2>Belum ada pengguna</h2><p class="muted">Data pengguna belum tersinkron. Pastikan perangkat pertama sudah sinkron ke Drive.</p><button class="btn pri" id="r">Sinkron sekarang</button></div>`, (g) => { $('#r', g).onclick = async () => { await runSync(true); screenLogin(); }; });
    let sel = LS.getItem('wn_lastuser'); if (!users.find((u) => u.id === sel)) sel = users[0].id;
    const k = kantor();
    showGate(`<div class="gatebox wide"><div class="row"><span class="seal">A</span><div><h2 style="font-size:18px">${esc(k.namaNotaris || 'Kantor Notaris')}</h2><div class="muted small">Notaris di ${esc(k.kedudukan || '-')}</div></div></div>
      <div class="users">${users.map((u) => `<button type="button" data-u="${u.id}" class="${u.id === sel ? 'on' : ''}"><span class="av">${esc(initials(u.nama))}</span><b class="small">${esc(u.nama)}</b><span class="muted small">${esc(C.roleLabel(u.peran))}</span></button>`).join('')}</div>
      <form id="f" class="row" style="justify-content:center"><input class="in pin" name="pin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN" style="max-width:200px" autofocus><button class="btn pri">Masuk</button></form>
      <p class="center small muted" style="text-align:center;margin-top:14px"><a href="#" id="lockAll">Kunci perangkat (minta kata sandi kantor)</a></p></div>`, (g) => {
      $$('[data-u]', g).forEach((b) => (b.onclick = () => { sel = b.dataset.u; $$('[data-u]', g).forEach((x) => x.classList.toggle('on', x === b)); $('[name=pin]', g).focus(); }));
      $('#f', g).onsubmit = async (e) => {
        e.preventDefault(); const pin = $('[name=pin]', g).value; const u = get(sel);
        if (u && u.pinHash === (await V.sha(S.header.kantorId + ':' + pin))) {
          S.user = u; LS.setItem('wn_lastuser', u.id); log('Masuk'); startShell();
        } else { toast('PIN salah'); $('[name=pin]', g).value = ''; }
      };
      $('#lockAll', g).onclick = async (e) => { e.preventDefault(); await V.del('kv', 'devwrap'); LS.setItem('wn_askpw', '1'); V.lock(); S.records = []; S.idx = null; screenPassword(); };
    });
  }

  /* idle lock */
  let lastAct = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach((ev) => window.addEventListener(ev, () => (lastAct = Date.now()), { passive: true }));
  setInterval(() => {
    if (!S.user) return;
    const min = Number(kantor().lockMin) || 10;
    if (Date.now() - lastAct > min * 60000) { S.user = null; closeSheet(); screenLogin(); toast('Terkunci otomatis'); }
  }, 20000);
  function logout() { log('Keluar'); S.user = null; closeSheet(); screenLogin(); }

  /* ================= SHELL & ROUTER ================= */
  const NAV = [
    { id: 'dash', label: 'Dasbor', icon: '◧', perm: 'dash' },
    { id: 'berkas', label: 'Pekerjaan', icon: '▤', perm: 'berkas' },
    { id: 'pihak', label: 'Data Klien', icon: '☺', perm: 'pihak' },
    { id: 'akta', label: 'Akta & Draf', icon: '✎', perm: 'akta' },
    { id: 'ppat', label: 'Tracking PPAT', icon: '⇄', perm: 'ppat.view' },
    { id: 'keuangan', label: 'Invoice & Kwitansi', icon: '₨', perm: 'keuangan' },
    { sep: 'Protokol' },
    { id: 'protokol', label: 'Repertorium & Klapper', icon: '☰', perm: 'protokol' },
    { id: 'template', label: 'Template Akta', icon: '❏', perm: 'akta' },
    { id: 'format', label: 'Format untuk Claude', icon: '⇪', perm: 'format' },
    { sep: 'Kantor' },
    { id: 'pengaturan', label: 'Pengaturan', icon: '⚙', perm: 'dash' },
  ];
  function startShell() {
    gate.innerHTML = ''; shell.hidden = false;
    { const kk = get('kantor'); if (kk && !kk.kertasV3 && S.user && S.user.peran === 'notaris') { kk.kertas = 'A3B'; kk.kertasV3 = true; save(kk, { quiet: true }); } }
    const k = kantor(); $('#kantorNama').textContent = k.namaNotaris || 'Kantor Notaris'; $('#kantorSub').textContent = 'Notaris · ' + (k.kedudukan || '');
    $('#meBtn').innerHTML = `<span class="av" style="width:26px;height:26px;font-size:11px">${esc(initials(S.user.nama))}</span><span style="flex:1">${esc(S.user.nama)}<br><span style="opacity:.6;font-size:11px">${esc(C.roleLabel(S.user.peran))} · Keluar</span></span>`;
    $('#meBtn').onclick = logout;
    $('#syncBtn').onclick = () => runSync(true);
    $('#hamb').onclick = () => $('#side').classList.toggle('open');
    updateSyncUi(); route(); scheduleSync(800);
  }
  function renderNav(cur) {
    const badge = { akta: all('akta').filter((a) => a.status === 'review').length };
    const secHas = (i) => { for (let k = i + 1; k < NAV.length && !NAV[k].sep; k++) if (can(NAV[k].perm)) return true; return false; };
    $('#nav').innerHTML = NAV.filter((n, i) => (n.sep ? secHas(i) : can(n.perm))).map((n) => n.sep ? `<div class="sep">${n.sep}</div>` : `<a href="#/${n.id}" class="${cur === n.id ? 'on' : ''}"><span>${n.icon}</span>${n.label}${badge[n.id] && S.user.peran === 'notaris' ? `<span class="n">${badge[n.id]}</span>` : ''}</a>`).join('');
  }
  const Views = {}; // diisi oleh views.js
  function route() {
    if (!S.user) return;
    $('#side').classList.remove('open');
    const [page = 'dash', id, sub] = location.hash.replace(/^#\/?/, '').split('/');
    const nav = NAV.find((n) => n.id === page);
    if (nav && !can(nav.perm)) { location.hash = '#/dash'; return; }
    renderNav(page);
    const v = Views[page] || Views.dash;
    $('#topAct').innerHTML = ''; $('#topAct').onclick = null; $('#view').onclick = null; $('#view').oninput = null;
    try { v(id, sub); } catch (e) { console.error(e); $('#view').innerHTML = `<div class="card warnbox">Terjadi kesalahan: ${esc(e.message)}</div>`; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  const setTitle = (t, actions) => { $('#title').textContent = t; document.title = t + ' · Assist Notaris'; $('#topAct').innerHTML = actions || ''; };
  const rerender = () => route();

  /* ================= SINKRON ================= */
  let syncT = null, syncing = false, syncErr = '';
  function scheduleSync(ms) { if (!DS.isConnected()) return; clearTimeout(syncT); syncT = setTimeout(() => runSync(false), ms); }
  async function runSync(interactive) {
    if (!DS.isConnected()) { if (interactive && S.user) location.hash = '#/pengaturan/sinkron'; return; }
    if (syncing) return; syncing = true; syncErr = ''; updateSyncUi();
    try {
      const r = await DS.sync(() => S.records, async (recs, newHeader) => {
        S.records = recs; S.idx = null; await V.put('kv', 'data', await V.encryptJson(S.records));
        if (newHeader) { S.header = newHeader; await V.put('kv', 'header', newHeader); }
      }, S.header, interactive, { dirty: S.dirty });
      S.dirty = false;
      fixJobNumbers();
      await uploadPendingAttachments();
      if (r.toLocal && S.user) { const u = get(S.user.id); if (!u || u.aktif === false) { toast('Akun Anda dinonaktifkan'); S.user = null; return screenLogin(); } S.user = u; if (!sheet.open) rerender(); }
    } catch (e) { syncErr = e.message; if (interactive) toast('Sinkron: ' + e.message); }
    finally { syncing = false; updateSyncUi(); }
  }
  function fixJobNumbers() {
    const ch = C.dedupeJobNumbers(all('berkas'));
    ch.forEach((c) => { const b = get(c.id); if (!b) return; b.nomor = c.nomor; (b.riwayat = b.riwayat || []).push({ at: Date.now(), by: S.user ? S.user.id : '', teks: `Nomor diganti ${c.dari} → ${c.nomor} (nomor ganda dari perangkat lain)` }); save(b, { quiet: true }); });
    if (ch.length) { toast(`${ch.length} nomor pekerjaan ganda diperbaiki otomatis`); scheduleSync(1500); }
  }
  /* Token Google berlaku ±1 jam. Setelah habis, sinkron otomatis berhenti sampai ada ketukan pengguna
     (browser hanya mengizinkan jendela login Google dari ketukan). Ketukan pertama di mana saja menyambung lagi. */
  const needsLogin = () => DS.isConnected() && (!DS.hasToken() || /login/i.test(syncErr));
  let reauthBusy = false;
  async function reauth() {
    if (reauthBusy || !S.user) return; reauthBusy = true;
    try { await DS.getToken(true); syncErr = ''; await runSync(false); } catch (e) { syncErr = e.message; } finally { reauthBusy = false; updateSyncUi(); }
  }
  document.addEventListener('pointerdown', () => { if (S.user && needsLogin()) reauth(); }, true);
  function updateSyncUi() {
    const bn = $('#syncBanner');
    if (bn) { const show = S.user && needsLogin(); bn.style.display = show ? '' : 'none'; if (show) { bn.innerHTML = '<b>Sinkron otomatis berhenti</b> — sesi Google sudah berakhir (berlaku ±1 jam). <u>Ketuk di sini</u> untuk menyambung lagi; data terbaru dari perangkat lain akan langsung masuk.'; bn.onclick = reauth; } }
    const b = $('#syncBtn'); if (!b) return;
    b.className = 'sync ' + (syncing ? 'busy' : syncErr ? 'err' : DS.isConnected() ? 'ok' : '');
    $('#syncText').textContent = !DS.isConnected() ? 'Drive belum terhubung' : syncing ? 'Menyinkronkan…' : syncErr ? (/login/i.test(syncErr) ? 'Ketuk untuk sinkron' : 'Gagal: ' + syncErr.slice(0, 28)) : !navigator.onLine ? 'Offline · tersimpan lokal' : 'Tersinkron ' + (DS.lastSync() ? ago(DS.lastSync()) : '');
  }
  window.addEventListener('online', () => scheduleSync(500));
  window.addEventListener('offline', updateSyncUi);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) scheduleSync(800); });
  setInterval(() => { if (!document.hidden && S.user) { updateSyncUi(); scheduleSync(10); } }, 15000);
  window.addEventListener('online', () => { if (S.user) scheduleSync(500); });
  window.addEventListener('focus', () => { if (S.user) scheduleSync(500); });

  /* ================= LAMPIRAN ================= */
  async function addAttachment(file, link) {
    const blob = /^image\//.test(file.type) ? await window.Ocr.compress(file) : file;
    if (blob.size > 15e6) throw new Error('File terlalu besar (maks 15 MB)');
    const id = C.uid();
    const encObj = await V.encryptBytes(new Uint8Array(await blob.arrayBuffer()));
    await V.put('files', id, encObj);
    save(Object.assign({ id, type: 'lampiran', nama: file.name || 'lampiran', mime: blob.type || file.type, size: blob.size, at: Date.now(), by: S.user.id }, link));
    return id;
  }
  async function attachmentBlob(lamp) {
    let encObj = await V.get('files', lamp.id);
    if (!encObj) {
      if (!DS.isConnected()) throw new Error('Lampiran belum ada di perangkat ini; hubungkan Drive');
      await DS.getToken(true);
      encObj = await DS.getAttachment(lamp.id, lamp.driveId); await V.put('files', lamp.id, encObj);
    }
    return new Blob([await V.decryptBytes(encObj)], { type: lamp.mime || 'application/octet-stream' });
  }
  async function uploadPendingAttachments() {
    if (!DS.hasToken()) return;
    for (const l of all('lampiran').filter((x) => !x.driveId)) {
      const encObj = await V.get('files', l.id); if (!encObj) continue;
      try { l.driveId = await DS.putAttachment(l.id, encObj); save(l, { quiet: true }); } catch (e) { break; }
    }
  }

  /* ================= CADANGAN ================= */
  async function exportBackup() {
    const files = {};
    for (const l of all('lampiran')) { const e = await V.get('files', l.id); if (e) files[l.id] = e; }
    const payload = await V.encryptJson({ records: S.records, files });
    download(new Blob([JSON.stringify({ app: 'assist-notaris', backup: 1, savedAt: Date.now(), header: S.header, payload })], { type: 'application/octet-stream' }), `cadangan-assist-notaris-${C.isoDate()}.anx`);
    log('Ekspor cadangan');
  }
  function importBackup(fromGate) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.anx,application/octet-stream,application/json';
    inp.onchange = async () => {
      try {
        const data = JSON.parse(await inp.files[0].text());
        if (data.app !== 'assist-notaris' || !data.header) throw new Error('Bukan file cadangan Assist Notaris');
        if (fromGate) {
          S.header = data.header;
          showGate(`<div class="gatebox"><h2>Pulihkan cadangan</h2><form id="f">${field('pw', 'Kata sandi kantor saat cadangan dibuat', '', { type: 'password' })}<button class="btn pri">Pulihkan</button></form></div>`, (g) => {
            $('#f', g).onsubmit = async (e) => {
              e.preventDefault();
              try { const raw = await V.unlock(S.header, $('[name=pw]', g).value); await restore(data); await V.put('kv', 'header', S.header); await V.deviceWrap(raw); screenLogin(); } catch (err) { toast(err.message); }
            };
          });
        } else {
          if (data.header.kantorId !== S.header.kantorId) throw new Error('Cadangan ini milik kantor lain');
          if (!confirm('Gabungkan isi cadangan ke data sekarang? Data yang lebih baru tetap dipertahankan.')) return;
          await restore(data, true); toast('Cadangan digabungkan'); rerender();
        }
      } catch (e) { toast(e.message); }
    };
    inp.click();
  }
  async function restore(data, merge) {
    const inner = await V.decryptJson(data.payload);
    S.records = merge ? C.mergeRecords(S.records, inner.records).records : inner.records; S.idx = null; S.dirty = true;
    for (const [id, e] of Object.entries(inner.files || {})) await V.put('files', id, e);
    await V.put('kv', 'data', await V.encryptJson(S.records));
  }

  /* ================= PENGATURAN ================= */
  Views.pengaturan = function (tab) {
    const isN = S.user.peran === 'notaris';
    tab = tab || (isN ? 'kantor' : 'akun');
    const tabs = [['akun', 'Akun saya'], ...(isN ? [['kantor', 'Profil kantor'], ['kop', 'Kop & dokumen']] : []), ...(can('users') ? [['pengguna', 'Pengguna & peran']] : []), ...(can('tarif') ? [['tarif', 'Tarif layanan']] : []), ...(can('berkas.create') ? [['dokumen', 'Dokumen persyaratan']] : []), ['sinkron', 'Sinkron Drive'], ...(isN ? [['keamanan', 'Keamanan & cadangan'], ['log', 'Log audit']] : [])];
    if (!tabs.some(([t]) => t === tab)) tab = tabs[0][0];
    setTitle('Pengaturan');
    const k = kantor();
    let body = '';
    if (tab === 'akun') body = `<div class="card" style="max-width:520px"><h3>Akun saya</h3><p>${esc(S.user.nama)} · <span class="b acc">${esc(C.roleLabel(S.user.peran))}</span></p>
      <form id="fPin">${field('old', 'PIN lama', '', { type: 'password', attr: 'inputmode="numeric" maxlength="6"' })}${field('pin', 'PIN baru (4–6 angka)', '', { type: 'password', attr: 'inputmode="numeric" maxlength="6"' })}<button class="btn pri">Ganti PIN</button></form></div>`;
    if (tab === 'kantor') body = `<form class="card" id="fK" style="max-width:760px"><h3>Profil kantor</h3><div class="fg">
      ${field('namaNotaris', 'Nama notaris', k.namaNotaris)}${field('gelar', 'Gelar', k.gelar)}${field('kedudukan', 'Tempat kedudukan', k.kedudukan)}${field('wilayah', 'Daerah kerja PPAT', k.wilayah)}
      ${field('alamat', 'Alamat kantor', k.alamat, { cls: 'full' })}${field('telepon', 'Telepon/WA', k.telepon)}${field('email', 'Email kantor', k.email)}
      ${field('skNotaris', 'No. SK pengangkatan notaris', k.skNotaris)}${field('skPpat', 'No. SK pengangkatan PPAT', k.skPpat)}
      ${field('zona', 'Zona waktu', k.zona || 'WIB', { type: 'select', options: ['WIB', 'WITA', 'WIT'] })}${field('lockMin', 'Kunci otomatis setelah (menit)', k.lockMin || 10, { type: 'number' })}
      ${field('saksi1', 'Saksi tetap 1 (nama lengkap)', k.saksi1)}${field('saksi2', 'Saksi tetap 2 (nama lengkap)', k.saksi2)}
      ${field('wilayahNotaris', 'Wilayah jabatan notaris', k.wilayahNotaris, { ph: 'mis. Provinsi Kalimantan Barat' })}${field('gelarSingkat', 'Gelar singkat (tanda tangan)', k.gelarSingkat, { ph: 'mis. S.H., M.Kn.' })}
      ${field('kertas', 'Kertas akta (ekspor Word)', k.kertas || 'A3B', { type: 'select', options: [['A3B', 'A3 booklet — dilipat jadi halaman A4 (kertas akta)'], ['A3', 'A3 utuh (29,7 × 42 cm)'], ['F4', 'F4 / Folio (21,5 × 33 cm)'], ['A4', 'A4 (21 × 29,7 cm)']], hint: 'A3 booklet: di Word otomatis memakai Tata Letak → Beberapa halaman: Lipatan buku. Cetak bolak-balik di kertas A3, lalu lipat dua.' })}${field('hurufAkta', 'Huruf akta', k.hurufAkta || 'Courier New', { type: 'select', options: ['Courier New', 'Times New Roman', 'Bookman Old Style', 'Arial'] })}
      ${field('marginKiri', 'Margin kiri akta (cm)', k.marginKiri || '7', { hint: 'Format kantor: 7 cm' })}${field('marginKanan', 'Margin kanan akta (cm)', k.marginKanan || '0.75')}
      ${field('ukuranHuruf', 'Ukuran huruf (pt)', k.ukuranHuruf || '12')}${field('spasi', 'Spasi baris', k.spasi || '1.5', { type: 'select', options: [['1', '1'], ['1.15', '1,15'], ['1.5', '1,5'], ['2', '2']] })}
      ${field('garisAkhir', 'Garis "-----" di akhir paragraf', k.garisAkhir || 'ya', { type: 'select', options: [['ya', 'Ya, sampai tepi kanan'], ['tidak', 'Tidak']] })}
      </div><button class="btn pri">Simpan</button></form>`;
    if (tab === 'pengguna') {
      const us = S.records.filter((r) => r.type === 'user' && !r.deleted);
      body = `<div class="card"><h3>Pengguna<span class="sp"></span><button class="btn pri sm" data-act="uAdd">+ Tambah pengguna</button></h3>
        <table class="t"><tr><th>Nama</th><th>Peran</th><th>Email</th><th>Status</th><th></th></tr>${us.map((u) => `<tr><td><b>${esc(u.nama)}</b></td><td>${esc(C.roleLabel(u.peran))}${u.izin && Object.keys(u.izin).length ? ' <span class="b info">izin khusus</span>' : ''}</td><td>${esc(u.email || '-')}</td><td>${u.aktif === false ? '<span class="b bad">Nonaktif</span>' : '<span class="b ok">Aktif</span>'}</td><td class="right"><button class="btn sm" data-act="uEdit" data-id="${u.id}">Ubah</button></td></tr>`).join('')}</table>
        <hr><div class="small muted"><b>Hak akses bawaan:</b> Notaris — semua. Asisten — pekerjaan, klien, akta, PPAT, protokol, format (tanpa keuangan). Admin — pekerjaan, klien, invoice &amp; pembayaran, tarif, format, kelola pengguna selain notaris. Staff — pekerjaan yang ditugaskan, checklist, unggah dokumen. Notaris bisa menambah/mencabut izin tiap orang lewat tombol Ubah. Hanya notaris yang menyetujui draf dan memberi nomor akta.</div></div>`;
    }
    if (tab === 'sinkron') body = `<div class="card" style="max-width:760px"><h3>Sinkron Google Drive</h3>
      <p class="small muted">Data kantor disimpan terenkripsi di folder <b>Assist Notaris</b> di Google Drive akun yang pertama kali menghubungkan. Akun Google lain (notaris/staf di kota lain) bisa ikut memakai setelah folder dibagikan di bawah. Setiap orang tetap masuk dengan nama &amp; PIN sendiri.</p>
      ${field('client', 'Client ID Google', DS.clientId(), { ph: '…apps.googleusercontent.com', hint: 'Cara membuat: lihat PANDUAN.md langkah 2.' })}
      <div class="row">${DS.isConnected() ? `<span class="b ok">Terhubung</span><span class="small muted">Sinkron terakhir: ${DS.lastSync() ? ago(DS.lastSync()) : '-'}</span><span class="sp"></span><button class="btn" data-act="syncNow">Sinkron sekarang</button><button class="btn danger" data-act="driveOff">Putuskan</button>` : `<button class="btn pri" data-act="driveOn">Hubungkan Google Drive</button>`}</div>
      ${syncErr ? `<p class="warnbox small">${esc(syncErr)}</p>` : ''}
      ${DS.isConnected() ? `<div id="shareBox" class="small muted" style="margin-top:12px">Memuat akun yang memakai kantor ini…</div>` : ''}
      <hr><div class="small muted">Perangkat lain: buka aplikasi → <b>Gabung kantor yang sudah ada</b> → isi Client ID yang sama → login dengan akun Google yang sudah diberi akses → masukkan kata sandi kantor.</div></div>`;
    if (tab === 'keamanan') body = `<div class="grid g2"><form class="card" id="fPw"><h3>Ganti kata sandi kantor</h3>${field('old', 'Kata sandi lama', '', { type: 'password' })}${field('pw1', 'Kata sandi baru', '', { type: 'password' })}${field('pw2', 'Ulangi', '', { type: 'password' })}<button class="btn pri">Ganti</button><p class="small muted">Perangkat lain yang sudah "diingat" tetap bisa dibuka; perangkat yang meminta kata sandi memakai kata sandi baru setelah sinkron.</p></form>
      <div class="card"><h3>Cadangan</h3><p class="small muted">File cadangan berisi seluruh data + lampiran, terenkripsi dengan kunci kantor. Simpan juga di flashdisk/hard disk kantor secara berkala.</p><div class="row"><button class="btn pri" data-act="bExp">Unduh cadangan (.anx)</button><button class="btn" data-act="bImp">Gabungkan dari cadangan</button></div>
      <hr><h3>Perangkat ini</h3><label class="check"><input type="checkbox" id="askpw" ${LS.getItem('wn_askpw') === '1' ? 'checked' : ''}> Selalu minta kata sandi kantor saat aplikasi dibuka</label></div></div>`;
    if (tab === 'tarif') body = '<div id="tarifBox"></div>';
    if (tab === 'dokumen') body = '<div id="dokBox"></div>';
    if (tab === 'log') {
      const logs = all('log').sort((a, b) => b.at - a.at).slice(0, 300);
      body = `<div class="card"><h3>Log audit <span class="muted small">(300 terakhir)</span></h3><div class="tw"><table class="t"><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th></tr>${logs.map((l) => `<tr><td class="nowrap small">${new Date(l.at).toLocaleString('id-ID')}</td><td>${esc(userName(l.by))}</td><td>${esc(l.aksi)} ${l.ref ? `<span class="muted">· ${esc(l.ref)}</span>` : ''}</td></tr>`).join('')}</table></div></div>`;
    }
    $('#view').innerHTML = `<div class="tabs">${tabs.map(([id, l]) => `<button class="${tab === id ? 'on' : ''}" onclick="location.hash='#/pengaturan/${id}'">${l}</button>`).join('')}</div>${body}`;
    const v = $('#view');
    if (tab === 'kop' && A2().KU) A2().KU.kopSettings(v);
    if (tab === 'tarif' && A2().F3) A2().F3.tarifSettings(v);
    if (tab === 'dokumen' && A2().F3) A2().F3.dokSettings(v);
    const sb = $('#shareBox', v);
    if (sb) (async () => {
      try {
        const [me, perms] = await Promise.all([DS.whoami(), DS.listShares()]);
        const isN = S.user.peran === 'notaris';
        sb.className = '';
        sb.innerHTML = `<hr><h3>Akun Google yang memakai kantor ini</h3><p class="small muted">Perangkat ini login sebagai <b>${esc(me.emailAddress)}</b>.</p>
          <table class="t small">${perms.filter((p) => p.type === 'user').map((p) => `<tr><td>${esc(p.emailAddress || p.displayName || '-')}</td><td>${p.role === 'owner' ? '<span class="b acc">Pemilik folder</span>' : '<span class="b ok">Bisa sinkron</span>'}</td><td class="right">${isN && p.role !== 'owner' ? `<button class="btn sm danger" data-unshare="${esc(p.id)}">Cabut</button>` : ''}</td></tr>`).join('')}</table>
          ${isN ? `<form id="fShare" class="row" style="margin-top:10px"><input class="in" name="email" type="email" placeholder="gmail notaris / staf di kota lain" style="flex:1;min-width:220px" required><button class="btn pri">Bagikan akses</button></form>
          <p class="small muted">Akun yang diundang juga harus terdaftar sebagai <i>Test user</i> di Google Cloud selama aplikasi belum diverifikasi Google.</p>` : ''}`;
        const fs = $('#fShare', sb);
        if (fs) fs.onsubmit = async (e) => { e.preventDefault(); const em = fs.email.value.trim(); try { await DS.share(em); log('Bagikan kantor ke akun Google', em); toast('Akses dibagikan ke ' + em); rerender(); } catch (err) { toast(err.message); } };
        $$('[data-unshare]', sb).forEach((b) => (b.onclick = async () => { if (!confirm('Cabut akses akun ini dari folder kantor?')) return; try { await DS.unshare(b.dataset.unshare); log('Cabut akses akun Google'); rerender(); } catch (err) { toast(err.message); } }));
      } catch (err) { sb.innerHTML = `<p class="warnbox small">Daftar akun belum bisa dimuat: ${esc(err.message)}. Klik "Sinkron sekarang" lalu buka lagi tab ini.</p>`; }
    })();
    const fPin = $('#fPin', v); if (fPin) fPin.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(fPin);
      if (S.user.pinHash !== (await V.sha(S.header.kantorId + ':' + d.old))) return toast('PIN lama salah');
      if (!/^\d{4,6}$/.test(d.pin)) return toast('PIN harus 4–6 angka');
      S.user.pinHash = await V.sha(S.header.kantorId + ':' + d.pin); save(S.user); log('Ganti PIN'); toast('PIN diganti'); fPin.reset();
    };
    const fK = $('#fK', v); if (fK) fK.onsubmit = (e) => { e.preventDefault(); const d = formData(fK); d.namaNotaris = d.namaNotaris.toUpperCase(); save(Object.assign(kantor(), d)); log('Ubah profil kantor'); toast('Tersimpan'); startShell(); };
    const fPw = $('#fPw', v); if (fPw) fPw.onsubmit = async (e) => {
      e.preventDefault(); const d = formData(fPw);
      if (d.pw1.length < 8 || d.pw1 !== d.pw2) return toast('Kata sandi baru minimal 8 karakter dan harus sama');
      try { const raw = await V.unlock(S.header, d.old); S.header = await V.rewrap(S.header, raw, d.pw1); await V.put('kv', 'header', S.header); await V.deviceWrap(raw); S.dirty = true; log('Ganti kata sandi kantor'); toast('Kata sandi kantor diganti'); fPw.reset(); scheduleSync(300); } catch (err) { toast(err.message); }
    };
    const ap = $('#askpw', v); if (ap) ap.onchange = async () => { if (ap.checked) { await V.del('kv', 'devwrap'); LS.setItem('wn_askpw', '1'); toast('Kata sandi akan diminta saat aplikasi dibuka berikutnya'); } else { ap.checked = true; toast('Untuk mengingat lagi, centang "Ingat di perangkat ini" saat membuka dengan kata sandi'); } };
    v.onclick = async (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'uAdd' || act === 'uEdit') editUser(act === 'uEdit' ? get(b.dataset.id) : null);
      if (act === 'driveOn') { const id = $('[name=client]', v).value.replace(/\s+/g, ''); LS.setItem(DS.K.client, id); try { await DS.connect(); S.dirty = true; await runSync(true); log('Hubungkan Google Drive'); rerender(); } catch (err) { toast(err.message); } }
      if (act === 'driveOff') { if (confirm('Putuskan sinkron di perangkat ini? Data lokal tetap ada.')) { DS.disconnect(); rerender(); updateSyncUi(); } }
      if (act === 'syncNow') { await runSync(true); rerender(); }
      if (act === 'bExp') exportBackup();
      if (act === 'bImp') importBackup(false);
    };
  };
  function editUser(u) {
    const isNew = !u; u = u || { peran: 'staff', aktif: true };
    const self = u.id === S.user.id, meN = S.user.peran === 'notaris';
    if (!meN && C.roleOf(u) === 'notaris') return toast('Hanya notaris yang bisa mengubah akun notaris');
    const roleOpts = Object.entries(C.ROLES).filter(([k]) => meN || k !== 'notaris').map(([k, v]) => [k, v.label]);
    const izin = u.izin || {};
    const izinRows = C.PERMS.map(([k, lb]) => `<tr><td>${esc(lb)}</td><td class="nowrap"><select class="in" data-iz="${k}" style="width:auto">${[['', 'Ikut peran'], ['1', 'Diizinkan'], ['0', 'Dicabut']].map(([v, l]) => `<option value="${v}" ${(izin[k] === true && v === '1') || (izin[k] === false && v === '0') || (izin[k] == null && v === '') ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td class="small" data-def="${k}"></td></tr>`).join('');
    openSheet(isNew ? 'Tambah pengguna' : 'Ubah pengguna', `<form id="fU">${field('nama', 'Nama lengkap', u.nama)}${field('email', 'Email (opsional)', u.email, { type: 'email' })}
      ${field('peran', 'Peran', C.ROLES[u.peran] ? u.peran : C.LEGACY[u.peran] || 'staff', { type: 'select', options: roleOpts })}
      ${field('pin', isNew ? 'PIN awal (4–6 angka)' : 'PIN baru (kosongkan jika tidak diganti)', '', { type: 'password', attr: 'inputmode="numeric" maxlength="6"', hint: 'Sampaikan PIN ke staf; staf bisa menggantinya di Pengaturan → Akun saya.' })}
      ${!self ? `<label class="check"><input type="checkbox" name="aktif" ${u.aktif !== false ? 'checked' : ''}> Aktif (hilangkan centang untuk mencabut akses)</label>` : ''}</form>
      ${meN ? `<hr><h3 style="font-size:14px">Izin khusus</h3><p class="small muted">Kosongkan ("Ikut peran") untuk memakai hak bawaan peran. Kolom kanan menunjukkan hak bawaan peran yang dipilih.</p><div class="tw"><table class="t small">${izinRows}</table></div>` : ''}`,
      `<button class="btn" data-close>Batal</button><button class="btn pri" id="sv">Simpan</button>`, (sh) => {
        const showDef = () => { const r = $('[name=peran]', sh).value; $$('[data-def]', sh).forEach((td) => { const ok = C.can({ peran: r }, td.dataset.def); td.innerHTML = ok ? '<span class="b ok">bawaan: ya</span>' : '<span class="b">bawaan: tidak</span>'; }); };
        $('[name=peran]', sh).onchange = showDef; showDef();
        $('#sv', sh).onclick = async () => {
          const d = formData($('#fU', sh));
          if (!d.nama) return toast('Nama wajib');
          if ((isNew || d.pin) && !/^\d{4,6}$/.test(d.pin)) return toast('PIN harus 4–6 angka');
          if (self && d.peran !== 'notaris' && C.roleOf(u) === 'notaris' && !all('user').some((x) => x.id !== u.id && C.roleOf(x) === 'notaris' && x.aktif !== false)) return toast('Harus ada minimal satu notaris aktif');
          Object.assign(u, { nama: d.nama.toUpperCase(), email: d.email, peran: d.peran });
          if (meN) { const iz = {}; $$('[data-iz]', sh).forEach((el) => { if (el.value === '1') iz[el.dataset.iz] = true; if (el.value === '0') iz[el.dataset.iz] = false; }); u.izin = iz; }
          if (!self) u.aktif = !!d.aktif;
          if (d.pin) u.pinHash = await V.sha(S.header.kantorId + ':' + d.pin);
          if (isNew) { u.id = C.uid(); u.type = 'user'; u.createdAt = Date.now(); }
          save(u); log((isNew ? 'Tambah' : 'Ubah') + ' pengguna', u.nama + ' · ' + C.roleLabel(u.peran)); closeSheet(); rerender();
        };
      });
  }

  const A2 = () => window.App;
  window.App = { S, C, V, DS, $, $$, esc, get, all, kantor, userName, save, remove, log, can, toast, openSheet, closeSheet, formData, field, download, initials, ago, setTitle, rerender, Views, addAttachment, attachmentBlob, runSync };
  document.addEventListener('DOMContentLoaded', () => { if (window.AppViews) window.AppViews(window.App); if (window.AppFase3) window.AppFase3(window.App); boot().catch((e) => { gate.innerHTML = `<div class="gatebox"><h2>Gagal membuka</h2><p>${esc(e.message)}</p></div>`; }); });
})();
