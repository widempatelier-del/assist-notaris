# Assist Notaris — Panduan Pemasangan

## Yang baru di Fase 3
- **Peran baru:** Notaris, Asisten Notaris, Admin, Staff. Peran lama (staf akta, staf PPAT, keuangan) otomatis dianggap Asisten/Admin.
- **Izin khusus per orang:** Pengaturan → Pengguna & peran → Ubah → bagian "Izin khusus" (hanya notaris).
- **Admin** hanya melihat invoice & pembayaran; laporan keuangan dan titipan pajak perlu izin "Laporan keuangan & titipan pajak".
- **Nomor pekerjaan JOB/YYYY/NNNN.** Kalau dua perangkat membuat nomor yang sama saat offline, nomor yang dibuat belakangan diganti otomatis setelah sinkron (tercatat di riwayat).
- **7 status pekerjaan** (Baru, Menunggu dokumen, Dalam proses, Ditunda, Selesai, Sudah diserahkan, Dibatalkan) dan **penugasan staf**.
- **Dasbor per peran**, termasuk "Tugas saya" untuk staff.
- **Data klien:** paspor (WNA), akta perubahan, pengurus/pemegang saham, **hubungan antarklien**, dan riwayat pekerjaan per klien.
- **Tarif layanan** (Pengaturan → Tarif layanan): harga otomatis terisi di invoice.
- **Format untuk Claude:** menu baru untuk mengunggah contoh format ke Drive `Assist Notaris/08_FORMAT_CLAUDE/<jenis>` (tidak dienkripsi), lalu minta Claude membacanya.
- Nomor akta notaris kembali ke 1 setiap bulan (dikonfirmasi notaris).
- **Pekerjaan baru** dimulai dengan memilih **Pekerjaan Notaris** atau **Pekerjaan PPAT**; daftar layanan menyesuaikan (PPAT: AJB, hibah, APHB, APHT/SKMHT, tukar menukar, inbreng, HGB/HP atas HM).
- **Dokumen persyaratan** per layanan diatur di Pengaturan → Dokumen persyaratan. Di tiap pekerjaan, siapa pun yang punya akses bisa mengunggah sendiri (foto HP/PDF/Word), item otomatis tercentang, dan item bisa ditambah/dihapus.
- **Sinkron otomatis**: perubahan dikirim ke Drive 2–3 detik setelah disimpan; perangkat lain memeriksa pembaruan setiap 15 detik dan saat aplikasi dibuka/kembali online. Tombol **⟳ Sinkronkan** di kiri bawah memaksa sinkron saat itu juga.

## Update otomatis
Setiap kali ada versi baru, semua perangkat yang membuka aplikasi memperbarui sendiri dalam ±2 menit (atau saat aplikasi dibuka lagi). Pengguna yang sedang masuk tetap masuk; kalau sedang mengisi formulir, pembaruan menunggu sampai selesai.

## Pindah Drive kantor ke databasenotarislina@gmail.com
1. Unduh cadangan: Pengaturan → Keamanan & cadangan → **Unduh cadangan (.anx)**.
2. Pengaturan → Sinkron Drive → **Putuskan**, lalu **Hubungkan Google Drive** dan login dengan **databasenotarislina@gmail.com**. Data kantor terunggah ke Drive akun itu.
3. Di bagian "Akun Google yang memakai kantor ini", **Bagikan akses** ke Gmail notaris (notppateshokam@gmail.com) dan ke widempatelier@gmail.com (agar Claude bisa membaca folder format).
4. Di perangkat lain: Putuskan lalu Hubungkan lagi dengan akun yang sudah diberi akses.

---

# Panduan pemasangan awal (Fase 1)

Isi Fase 1:
- Kantor terenkripsi dengan kode pemulihan
- Pengguna dan peran (notaris, staf akta, staf PPAT, keuangan), masuk dengan PIN, kunci otomatis
- Berkas: papan per tahap, checklist dokumen, lampiran, riwayat
- Data pihak dengan baca KTP otomatis **offline**, plus cek silang NIK, tanggal lahir, dan jenis kelamin
- 5 template akta, isi otomatis dari data pihak, ekspor Word (kertas F4)
- Alur review notaris → setujui → nomor akta otomatis (notaris: per bulan; PPAT: per tahun)
- Repertorium, klapper, dan daftar akta PPAT (cetak / CSV untuk Excel)
- Tracking PPAT per instansi, dasbor, pengingat laporan bulanan, log audit
- Sinkron Google Drive (terenkripsi) dan file cadangan

Invoice, kwitansi, dan keuangan menyusul di Fase 2.

---

## Langkah 1 — Hosting di GitHub Pages

1. Di akun GitHub (mis. `widempatelier-del`), buat repository baru bernama **`assist-notaris`**, pilih **Public**.
2. Unggah **semua file dan folder** dari zip ini, **termasuk folder `lib/`** (berisi pembaca KTP offline ±9 MB).
3. Buka **Settings → Pages**, lalu pilih *Deploy from a branch* → **main** → **/(root)** → **Save**.
4. Setelah 1–2 menit, aplikasi bisa dibuka di `https://widempatelier-del.github.io/assist-notaris/`

> Repository hanya berisi **kode**. Data kantor notaris tidak pernah masuk ke GitHub.

## Langkah 2 — Client ID Google (untuk sinkron antarperangkat)

Jika sudah punya Client ID untuk Widemp Keuangan dengan origin `https://widempatelier-del.github.io`, Client ID itu **bisa dipakai juga** karena origin-nya sama.

Jika belum punya:
1. Buka https://console.cloud.google.com, buat proyek, lalu aktifkan **Google Drive API**.
2. Buka **Google Auth Platform**: pilih *External*, lalu tambahkan email Google kantor notaris di **Test users**.
3. Buka **Clients → Create client → Web application**, lalu tambahkan **Authorized JavaScript origins**: `https://widempatelier-del.github.io`
4. Salin Client ID-nya.

> Aplikasi meminta izin Google Drive agar folder kantor yang dibagikan antarakun bisa dibaca. Aplikasi hanya membuka folder **Assist Notaris**, dan semua isinya terenkripsi.
> Untuk dijual ke banyak kantor, tambahkan email Google tiap kantor di *Test users* (maksimal 100). Bisa juga ajukan verifikasi aplikasi ke Google supaya batas itu hilang.

## Langkah 3 — Perangkat pertama (komputer notaris)

1. Buka alamat aplikasi, lalu pilih **Buat kantor baru**.
2. Isi data notaris, **kata sandi kantor** (min. 8 karakter), dan **PIN** notaris.
3. **Cetak kode pemulihan** dan simpan di brankas. Tanpa kata sandi dan tanpa kode ini, data tidak bisa dibuka oleh siapa pun.
4. Buka **Pengaturan → Profil kantor**, lalu isi saksi tetap, SK, dan data lain.
5. Buka **Pengaturan → Pengguna & peran**, lalu tambahkan staf beserta PIN awalnya.
6. Buka **Pengaturan → Sinkron Drive**, tempel Client ID, lalu klik **Hubungkan**. Gunakan **akun Google kantor**.

## Langkah 3b — Memakai bersama dari kota lain (akun Google berbeda)

Contoh: perangkat pertama memakai akun Widemp di Cianjur, sedangkan Ibu notaris di Jakarta memakai Gmail sendiri.
1. Daftarkan Gmail Ibu di Google Cloud → **Audience → Test users**.
2. Di perangkat pertama, buka **Pengaturan → Sinkron Drive → Bagikan akses**, lalu isi Gmail Ibu. Ibu akan menerima email undangan dari Google Drive.
3. Di laptop Ibu, lanjutkan ke Langkah 4 dengan **Gmail Ibu sendiri**.

## Langkah 4 — Perangkat lain (PC staf, HP notaris)

1. Buka alamat aplikasi, lalu pilih **Gabung kantor yang sudah ada**.
2. Isi Client ID yang sama, lalu login dengan akun Google yang **sudah diberi akses** (atau akun yang sama dengan perangkat pertama).
3. Masukkan **kata sandi kantor**. Centang "Ingat di perangkat ini" supaya selanjutnya cukup memakai PIN.
4. Staf memilih namanya, lalu masuk dengan PIN.

Untuk memasang sebagai aplikasi:

| Perangkat | Cara |
|---|---|
| Windows (Chrome/Edge) | Klik ikon **Install** di kolom alamat |
| Android (Chrome) | Menu ⋮ → **Install app** |
| iPhone (Safari) | Tombol **Bagikan** → **Tambah ke Layar Utama** |

---

## Cara kerja data

- Semua data tersimpan **terenkripsi** di perangkat, lalu dikirim ke Drive (folder **Assist Notaris**) bila online. File di Drive juga terenkripsi.
- Saat offline aplikasi tetap bisa dipakai, termasuk baca KTP. Perubahan terkirim saat internet kembali.
- Bila dua perangkat mengubah **data yang sama**, perubahan terakhir yang dipakai.
- **Staf berhenti**: di Pengaturan → Pengguna, hilangkan centang "Aktif". Di perangkat mana pun, ia tidak bisa masuk lagi setelah sinkron.
- **Cadangan**: Pengaturan → Keamanan & cadangan → *Unduh cadangan (.anx)*. Simpan berkala di flashdisk atau hard disk kantor.

## Batasan Fase 1

- Baca KTP berjalan di perangkat. Hasil terbaik didapat dari foto tegak, terang, dan tidak silau. Selalu periksa kolom yang ditandai kuning.
- Template AJB/APHB/APHT harus mengikuti blanko resmi BPN. Template bawaan AJB baru berupa draf dan bagian pasal-pasalnya perlu disalin dari format kantor.
- Format repertorium dan laporan mengikuti bentuk umum. Jika MPD/BPN setempat meminta format lain, kirimkan contohnya.
- Minuta tetap dibuat, dibacakan, dan ditandatangani secara fisik. Aplikasi ini hanya alat bantu administrasi.
