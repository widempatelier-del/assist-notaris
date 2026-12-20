/* Sinkron Google Drive. Folder kantor bisa dibagikan ke akun Google lain (mis. notaris & staf beda Gmail).
   Scope "drive" dipakai agar folder yang dibagikan ke akun lain bisa dibaca; aplikasi hanya membuka folder "Assist Notaris".
   Isi file di Drive selalu terenkripsi:
   { app, schema, header, payload: {iv, ct} }  — header berisi salt + kunci terbungkus (tanpa kata sandi). */
(function () {
  'use strict';
  const SCOPE = 'https://www.googleapis.com/auth/drive';
  const FOLDER_NAME = 'Assist Notaris';
  const FILE_NAME = 'notaris-data.anx';
  const SCHEMA = 1;
  const LS = window.localStorage;
  const K = { client: 'wn_client_id', on: 'wn_drive_on', folder: 'wn_folder_id', file: 'wn_file_id', last: 'wn_last_sync', ver: 'wn_remote_ver', att: 'wn_att_dir' };
  const D = 'https://www.googleapis.com/drive/v3/files', U = 'https://www.googleapis.com/upload/drive/v3/files';

  let tokenClient = null, tokenClientFor = '', token = null, tokenExp = 0, gsiPromise = null;
  try { const t = LS.getItem('wn_tok'), e = Number(LS.getItem('wn_tok_exp')) || 0; if (t && Date.now() < e && LS.getItem('wn_tok_scope') === SCOPE) { token = t; tokenExp = e; } } catch (err) { /* abaikan */ }
  const keepToken = () => { try { if (token) { LS.setItem('wn_tok', token); LS.setItem('wn_tok_exp', String(tokenExp)); LS.setItem('wn_tok_scope', SCOPE); } else { LS.removeItem('wn_tok'); LS.removeItem('wn_tok_exp'); } } catch (err) { /* abaikan */ } };
  const DEFAULT_CLIENT = '894146044930-ht49a4qde5dq1ke97h1hahk9csejnt1v.apps.googleusercontent.com';
  const clientId = () => DEFAULT_CLIENT; // satu Client ID untuk semua perangkat kantor ini
  const isConnected = () => LS.getItem(K.on) === '1' && !!clientId();
  const hasToken = () => !!token && Date.now() < tokenExp;
  const lastSync = () => Number(LS.getItem(K.last)) || 0;

  function loadGsi() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
    if (gsiPromise) return gsiPromise;
    gsiPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gsiPromise = null; rej(new Error('Tidak bisa memuat login Google (periksa internet)')); };
      document.head.appendChild(s);
    });
    return gsiPromise;
  }
  async function getToken(interactive, prompt = '') {
    if (hasToken() && !prompt) return token;
    if (!interactive) throw new Error('Perlu login');
    const id = clientId(); if (!id) throw new Error('Client ID Google belum diisi');
    await loadGsi();
    return new Promise((res, rej) => {
      if (!tokenClient || tokenClientFor !== id) { tokenClient = window.google.accounts.oauth2.initTokenClient({ client_id: id, scope: SCOPE, callback: () => {} }); tokenClientFor = id; }
      tokenClient.callback = (r) => {
        if (r.error) return rej(new Error(r.error === 'access_denied' ? 'Izin ditolak' : 'Perlu login: ' + r.error));
        token = r.access_token; tokenExp = Date.now() + ((Number(r.expires_in) || 3600) - 90) * 1000; keepToken(); res(token);
      };
      tokenClient.error_callback = (e) => rej(new Error('Perlu login (' + ((e && e.type) || 'popup') + ')'));
      tokenClient.requestAccessToken({ prompt });
    });
  }
  async function api(url, opts = {}) {
    const res = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {}) }));
    if (res.status === 401) { token = null; tokenExp = 0; keepToken(); throw new Error('Perlu login'); }
    if (!res.ok) { let msg = ''; try { msg = (await res.json()).error.message; } catch (e) { /* abaikan */ } const err = new Error(msg || 'Drive error ' + res.status); err.status = res.status; throw err; }
    return res;
  }
  const j = async (url, opts) => (await api(url, opts)).json();

  async function ensure(name, mime, parent, cacheKey) {
    const cached = LS.getItem(cacheKey);
    if (cached) {
      try { const m = await j(`${D}/${cached}?fields=id,trashed`); if (!m.trashed) return cached; } catch (e) { if (e.status !== 404) throw e; }
      LS.removeItem(cacheKey);
    }
    const q = `name='${name}' and mimeType='${mime}' and trashed=false` + (parent ? ` and '${parent}' in parents` : '');
    const find = async () => (await j(`${D}?q=${encodeURIComponent(q)}&orderBy=createdTime&fields=files(id,createdTime)&spaces=drive`)).files || [];
    let files = await find();
    if (!files.length) {
      const body = { name, mimeType: mime }; if (parent) body.parents = [parent];
      const mine = await j(`${D}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      files = await find();
      if (files.length && files[0].id !== mine.id) { try { await api(`${D}/${mine.id}`, { method: 'DELETE' }); } catch (e) { /* abaikan */ } }
      if (!files.length) files = [mine];
    }
    LS.setItem(cacheKey, files[0].id);
    return files[0].id;
  }
  async function dataFileId() {
    const f = LS.getItem(K.file); if (f && LS.getItem(K.folder)) return f;
    const folderId = await ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder);
    return ensure(FILE_NAME, 'application/octet-stream', folderId, K.file);
  }
  async function download(fileId) {
    const txt = await (await api(`${D}/${fileId}?alt=media`)).text();
    if (!txt.trim()) return null;
    const data = JSON.parse(txt);
    if ((data.schema || 1) > SCHEMA) throw new Error('Data di Drive dibuat versi aplikasi yang lebih baru — perbarui aplikasi');
    return data;
  }
  const upload = (fileId, payload) => api(`${U}/${fileId}?uploadType=media&fields=version`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: JSON.stringify(payload) });

  async function connect() { token = null; tokenExp = 0; await getToken(true, 'select_account'); LS.setItem(K.on, '1'); }
  function disconnect() { [K.on, K.folder, K.file, K.last, K.ver, K.att].forEach((k) => LS.removeItem(k)); token = null; tokenExp = 0; keepToken(); }

  /** Ambil header kantor dari Drive (untuk perangkat baru). null = belum ada data kantor di Drive ini. */
  async function fetchHeader() {
    await getToken(true);
    [K.folder, K.file, K.ver, K.att].forEach((k) => LS.removeItem(k));
    // hanya mencari (tidak membuat) — folder bisa milik akun lain yang membagikannya
    const q1 = `name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const folders = (await j(`${D}?q=${encodeURIComponent(q1)}&fields=files(id,owners(emailAddress))&spaces=drive&includeItemsFromAllDrives=true&supportsAllDrives=true`)).files || [];
    // bila akun ini bisa membuka beberapa folder kantor (mis. kantor lama + kantor baru), pakai data yang paling baru diperbarui
    const cand = [];
    for (const f of folders) {
      const q2 = `name='${FILE_NAME}' and '${f.id}' in parents and trashed=false`;
      const file = ((await j(`${D}?q=${encodeURIComponent(q2)}&orderBy=modifiedTime desc&fields=files(id,modifiedTime)&spaces=drive`)).files || [])[0];
      if (file) cand.push({ f, file });
    }
    cand.sort((a, b) => String(b.file.modifiedTime).localeCompare(String(a.file.modifiedTime)));
    for (const { f, file } of cand) {
      const remote = await download(file.id);
      if (remote && remote.header) { LS.setItem(K.folder, f.id); LS.setItem(K.file, file.id); return remote.header; }
    }
    return null;
  }

  /** getLocal(): array record; applyMerged(array); header: header kantor; opts.dirty */
  async function sync(getLocal, applyMerged, header, interactive, opts = {}) {
    await getToken(!!interactive);
    let fileId = await dataFileId();
    for (let attempt = 0; attempt < 4; attempt++) {
      let v1, remote;
      try {
        if (!opts.dirty) {
          v1 = (await j(`${D}/${fileId}?fields=version`)).version;
          if (v1 && v1 === LS.getItem(K.ver)) { LS.setItem(K.last, String(Date.now())); return { toLocal: 0, toRemote: 0, skipped: true }; }
        } else v1 = (await j(`${D}/${fileId}?fields=version`)).version;
        remote = await download(fileId);
      } catch (e) {
        if (e.status === 404 && attempt === 0) { [K.file, K.folder, K.ver].forEach((k) => LS.removeItem(k)); fileId = await dataFileId(); continue; }
        throw e;
      }
      let remoteRecords = [];
      let useHeader = header, newHeaderFromRemote = null, pushHeader = !remote;
      if (remote) {
        if (remote.header && remote.header.kantorId !== header.kantorId) throw new Error('Drive ini berisi data kantor lain — gunakan akun Google kantor yang benar');
        // header terbaru (mis. kata sandi diganti di perangkat lain) dipakai
        const rc = (remote.header && remote.header.changedAt) || 0, lc = header.changedAt || 0;
        if (rc > lc) { useHeader = remote.header; newHeaderFromRemote = remote.header; }
        else if (lc > rc) pushHeader = true;
        remoteRecords = await window.Vault.decryptJson(remote.payload);
      }
      const m = window.Core.mergeRecords(getLocal(), remoteRecords);
      if (m.toLocal || newHeaderFromRemote) await applyMerged(m.records, newHeaderFromRemote);
      const remoteHeader = useHeader;
      if (m.toRemote || pushHeader) {
        const v2 = (await j(`${D}/${fileId}?fields=version`)).version;
        if (v2 !== v1) { opts = Object.assign({}, opts, { dirty: true }); continue; }
        const payload = await window.Vault.encryptJson(m.records);
        const res = await upload(fileId, { app: 'assist-notaris', schema: SCHEMA, savedAt: Date.now(), header: remoteHeader, payload });
        try { const nv = (await res.json()).version; if (nv) LS.setItem(K.ver, String(nv)); else LS.removeItem(K.ver); } catch (e) { LS.removeItem(K.ver); }
      } else LS.setItem(K.ver, String(v1));
      LS.setItem(K.last, String(Date.now()));
      return { toLocal: m.toLocal, toRemote: m.toRemote };
    }
    throw new Error('Sinkron bentrok, coba lagi');
  }

  /* ---------- Lampiran terenkripsi: Assist Notaris/Lampiran/<id>.wna ---------- */
  async function attDir() {
    const root = await ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder);
    return ensure('Lampiran', 'application/vnd.google-apps.folder', root, K.att);
  }
  async function putAttachment(id, encObj) {
    await getToken(false);
    const dir = await attDir();
    const meta = await j(`${D}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: id + '.wna', parents: [dir], mimeType: 'application/octet-stream' }) });
    await api(`${U}/${meta.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: JSON.stringify(encObj) });
    return meta.id;
  }
  async function getAttachment(id, driveId) {
    await getToken(false);
    let fid = driveId;
    if (!fid) {
      const dir = await attDir();
      const q = `name='${id}.wna' and '${dir}' in parents and trashed=false`;
      const f = ((await j(`${D}?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`)).files || [])[0];
      if (!f) throw new Error('Lampiran belum ada di Drive');
      fid = f.id;
    }
    return JSON.parse(await (await api(`${D}/${fid}?alt=media`)).text());
  }

  /* ---------- PDF dokumen (tidak terenkripsi, untuk dibuka langsung): Assist Notaris/Dokumen/<jenis>/<nama>.pdf ---------- */
  async function putPdf(sub, name, blob) {
    await getToken(true);
    const root = await ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder);
    const docs = await ensure('Dokumen', 'application/vnd.google-apps.folder', root, 'wn_dok_dir');
    const dir = await ensure(sub, 'application/vnd.google-apps.folder', docs, 'wn_dok_' + sub.replace(/\W+/g, '_'));
    const q = `name='${name.replace(/'/g, "\\'")}' and '${dir}' in parents and trashed=false`;
    const old = ((await j(`${D}?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`)).files || [])[0];
    const id = old ? old.id : (await j(`${D}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, parents: [dir], mimeType: 'application/pdf' }) })).id;
    await api(`${U}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/pdf' }, body: blob });
    return id;
  }

  /* ---------- Format untuk Claude (tidak terenkripsi): Assist Notaris/08_FORMAT_CLAUDE/<jenis>/<nama> ---------- */
  const FMT_DIR = '08_FORMAT_CLAUDE';
  async function formatDir(jenis) {
    const root = await ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder);
    const base = await ensure(FMT_DIR, 'application/vnd.google-apps.folder', root, 'wn_fmt_dir');
    if (!LS.getItem('wn_fmt_readme')) {
      const txt = 'Folder ini berisi contoh format (template akta, laporan MPD/PPAT, kop, dll.) yang diunggah dari Assist Notaris\nuntuk dibaca Claude dan dipasang sebagai template/laporan di aplikasi.\nIsi folder ini TIDAK dienkripsi. Samarkan data klien sebelum mengunggah.\n';
      const q = `name='BACA-SAYA.txt' and '${base}' in parents and trashed=false`;
      const has = ((await j(`${D}?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`)).files || [])[0];
      if (!has) { const m = await j(`${D}?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'BACA-SAYA.txt', parents: [base], mimeType: 'text/plain' }) }); await api(`${U}/${m.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'text/plain' }, body: txt }); }
      LS.setItem('wn_fmt_readme', '1');
    }
    return ensure(jenis, 'application/vnd.google-apps.folder', base, 'wn_fmt_' + jenis.replace(/\W+/g, '_'));
  }
  async function putFormat(jenis, name, blob) {
    await getToken(true);
    const dir = await formatDir(jenis);
    const mime = blob.type || 'application/octet-stream';
    const meta = await j(`${D}?fields=id,webViewLink`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, parents: [dir], mimeType: mime }) });
    await api(`${U}/${meta.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': mime }, body: blob });
    return meta;
  }
  async function trashFile(id) { await getToken(true); await api(`${D}/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }); }

  /* ---------- Berbagi folder kantor ke akun Google lain ---------- */
  async function rootFolder() { return ensure(FOLDER_NAME, 'application/vnd.google-apps.folder', null, K.folder); }
  async function listShares() {
    await getToken(true);
    const id = await rootFolder();
    const r = await j(`${D}/${id}/permissions?fields=permissions(id,emailAddress,role,displayName,type)`);
    return r.permissions || [];
  }
  async function share(email) {
    await getToken(true);
    const id = await rootFolder();
    const msg = 'Anda diundang memakai Assist Notaris. Buka aplikasinya, pilih "Gabung kantor yang sudah ada", lalu login dengan akun Google ini.';
    await j(`${D}/${id}/permissions?sendNotificationEmail=true&emailMessage=${encodeURIComponent(msg)}&fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'user', role: 'writer', emailAddress: email }) });
  }
  async function unshare(permId) {
    await getToken(true);
    const id = await rootFolder();
    await api(`${D}/${id}/permissions/${permId}`, { method: 'DELETE' });
  }
  async function whoami() {
    await getToken(true);
    return (await j('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)')).user;
  }

  let lastRefresh = 0;
  function refreshToken() {
    if (hasToken() || !isConnected() || Date.now() - lastRefresh < 60000) return Promise.resolve(token);
    lastRefresh = Date.now(); return getToken(false).catch(() => null);
  }
  const warmup = () => (isConnected() ? loadGsi().catch(() => {}) : Promise.resolve());

  window.DriveSync = { listShares, share, unshare, whoami, K, clientId, isConnected, hasToken, lastSync, connect, disconnect, sync, fetchHeader, putAttachment, getAttachment, putPdf, putFormat, trashFile, refreshToken, warmup, getToken };
})();
