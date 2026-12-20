/* Template akta bawaan. Notaris bisa menyalin & mengubahnya di menu Template.
   Variabel: {{peran.field}}, {{#each peran}}..{{this.field}}..{{/each}}, {{#if x}}..{{else}}..{{/if}},
   angka otomatis jadi huruf dengan akhiran _huruf, mis. {{harga_huruf}}. Baris diawali "# " = judul tengah tebal. */
(function (root) {
  'use strict';
  const PEMBUKA = `Nomor : {{akta.nomor}}.

Pada hari ini, {{akta.hari}}, tanggal {{akta.tanggal_huruf}}, pukul {{akta.jam_huruf}}.
Berhadapan dengan saya, {{notaris.nama}}, {{notaris.gelar}}, Notaris di {{notaris.kedudukan}}, dengan dihadiri oleh saksi-saksi yang saya, Notaris, kenal dan akan disebutkan pada bagian akhir akta ini:`;

  const PENUTUP = `Para penghadap telah dikenal oleh saya, Notaris, dari identitasnya yang diperlihatkan kepada saya, Notaris.

## DEMIKIANLAH AKTA INI
Dibuat sebagai minuta dan dilangsungkan di {{notaris.kedudukan}}, pada hari dan tanggal serta jam sebagaimana disebutkan pada bagian awal akta ini, dengan dihadiri oleh:
1. {{saksi1}}, pegawai kantor Notaris, bertempat tinggal di {{notaris.kedudukan}};
2. {{saksi2}}, pegawai kantor Notaris, bertempat tinggal di {{notaris.kedudukan}};
keduanya sebagai saksi-saksi.
Segera setelah akta ini dibacakan oleh saya, Notaris, kepada para penghadap dan saksi-saksi, maka akta ini ditandatangani oleh para penghadap, saksi-saksi dan saya, Notaris.
Dilangsungkan tanpa perubahan.
Minuta akta ini telah ditandatangani dengan sempurna.`;

  const SAKSI = [
    { key: 'saksi1', label: 'Saksi 1 (nama lengkap)' },
    { key: 'saksi2', label: 'Saksi 2 (nama lengkap)' },
  ];
  const OBJEK = [
    { key: 'objek.jenis_hak', label: 'Jenis hak (Hak Milik/HGB)', def: 'Hak Milik' },
    { key: 'objek.nomor_hak', label: 'Nomor hak / sertifikat' },
    { key: 'objek.desa', label: 'Desa/Kelurahan objek' },
    { key: 'objek.kecamatan', label: 'Kecamatan objek' },
    { key: 'objek.kabupaten', label: 'Kabupaten/Kota objek' },
    { key: 'objek.surat_ukur', label: 'Surat Ukur (nomor & tanggal)' },
    { key: 'objek.luas', label: 'Luas tanah (m²)', type: 'number' },
    { key: 'objek.nib', label: 'NIB' },
    { key: 'objek.nop', label: 'NOP PBB' },
    { key: 'objek.atas_nama', label: 'Tercatat atas nama' },
    { key: 'objek.letak', label: 'Letak / alamat objek' },
  ];

  const T = [
    {
      id: 'ppjb', nama: 'Perjanjian Pengikatan Jual Beli', layanan: 'ppjb', kategori: 'notaris',
      roles: [{ key: 'penjual', label: 'Pihak Penjual' }, { key: 'pembeli', label: 'Pihak Pembeli' }, { key: 'pasangan_penjual', label: 'Pasangan Penjual (persetujuan)', optional: true }],
      fields: OBJEK.concat([
        { key: 'harga', label: 'Harga jual (Rp)', type: 'money' },
        { key: 'uang_muka', label: 'Uang muka dibayar (Rp)', type: 'money' },
        { key: 'sisa', label: 'Sisa pembayaran (Rp)', type: 'money' },
        { key: 'batas_lunas', label: 'Batas pelunasan (tanggal, huruf)' },
      ], SAKSI),
      body: `# PERJANJIAN PENGIKATAN JUAL BELI
${PEMBUKA}
{{#each penjual}}
{{no}}. {{this.komparisi}};
{{/each}}
{{#if pasangan_penjual}}- Menurut keterangannya dalam hal ini bertindak dengan persetujuan dari isteri/suaminya, yaitu {{#each pasangan_penjual}}{{this.komparisi}}{{/each}}, yang turut hadir di hadapan saya, Notaris, dan turut menandatangani akta ini;
{{/if}}- untuk selanjutnya disebut "PIHAK PERTAMA" atau "PENJUAL".
{{#each pembeli}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PIHAK KEDUA" atau "PEMBELI".
Para penghadap menerangkan terlebih dahulu bahwa PIHAK PERTAMA adalah pemilik sah atas sebidang tanah {{objek.jenis_hak}} Nomor {{objek.nomor_hak}}/{{objek.desa}}, terletak di Desa/Kelurahan {{objek.desa}}, Kecamatan {{objek.kecamatan}}, {{objek.kabupaten}}, sebagaimana diuraikan dalam Surat Ukur {{objek.surat_ukur}}, seluas {{objek.luas}} m² ({{objek.luas_huruf}} meter persegi), dengan Nomor Identifikasi Bidang Tanah (NIB) {{objek.nib}}, tercatat atas nama {{objek.atas_nama}}, setempat dikenal sebagai {{objek.letak}}, dengan Nomor Objek Pajak (NOP) {{objek.nop}}.
Selanjutnya para penghadap menerangkan bahwa PIHAK PERTAMA berjanji dan mengikatkan diri untuk menjual kepada PIHAK KEDUA, dan PIHAK KEDUA berjanji dan mengikatkan diri untuk membeli dari PIHAK PERTAMA, tanah tersebut di atas dengan syarat-syarat dan ketentuan sebagai berikut:
## Pasal 1
Harga jual beli atas tanah tersebut disepakati sebesar {{harga}} ({{harga_huruf}}).
## Pasal 2
PIHAK KEDUA telah membayar uang muka sebesar {{uang_muka}} ({{uang_muka_huruf}}) kepada PIHAK PERTAMA, dan akta ini berlaku pula sebagai tanda penerimaan (kwitansi) yang sah atas pembayaran tersebut. Sisa pembayaran sebesar {{sisa}} ({{sisa_huruf}}) akan dibayar paling lambat tanggal {{batas_lunas}}.
## Pasal 3
Setelah harga dibayar lunas, PIHAK PERTAMA wajib menghadap Pejabat Pembuat Akta Tanah yang berwenang untuk menandatangani Akta Jual Beli atas tanah tersebut.
## Pasal 4
PIHAK PERTAMA menjamin bahwa tanah tersebut tidak dalam sengketa, tidak dijaminkan, dan tidak dalam sitaan.
## Pasal 5
Mengenai perjanjian ini dan segala akibatnya, para pihak memilih tempat kedudukan hukum yang umum dan tetap di Kepaniteraan Pengadilan Negeri {{objek.kabupaten}}.
${PENUTUP}`,
    },
    {
      id: 'kuasa', nama: 'Kuasa Menjual', layanan: 'kuasa', kategori: 'notaris',
      roles: [{ key: 'pemberi', label: 'Pemberi Kuasa' }, { key: 'penerima', label: 'Penerima Kuasa' }, { key: 'pasangan_pemberi', label: 'Pasangan Pemberi Kuasa', optional: true }],
      fields: OBJEK.concat([{ key: 'harga_minimal', label: 'Harga minimal (Rp, opsional)', type: 'money' }], SAKSI),
      body: `# KUASA MENJUAL
${PEMBUKA}
{{#each pemberi}}
{{no}}. {{this.komparisi}};
{{/each}}
{{#if pasangan_pemberi}}- dalam hal ini bertindak dengan persetujuan isteri/suaminya, {{#each pasangan_pemberi}}{{this.komparisi}}{{/each}};
{{/if}}- untuk selanjutnya disebut "PEMBERI KUASA".
Penghadap menerangkan dengan akta ini memberi kuasa kepada:
{{#each penerima}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PENERIMA KUASA".
## KHUSUS
Untuk dan atas nama PEMBERI KUASA menjual, melepaskan, atau dengan cara lain mengalihkan hak kepada siapa pun juga, termasuk kepada PENERIMA KUASA sendiri, atas sebidang tanah {{objek.jenis_hak}} Nomor {{objek.nomor_hak}}/{{objek.desa}}, terletak di Desa/Kelurahan {{objek.desa}}, Kecamatan {{objek.kecamatan}}, {{objek.kabupaten}}, seluas {{objek.luas}} m² ({{objek.luas_huruf}} meter persegi), NIB {{objek.nib}}, tercatat atas nama {{objek.atas_nama}}{{#if harga_minimal}}, dengan harga tidak kurang dari {{harga_minimal}} ({{harga_minimal_huruf}}){{/if}}.
Untuk keperluan tersebut PENERIMA KUASA dikuasakan menghadap pejabat dan instansi yang berwenang, menandatangani akta jual beli dan surat-surat lain, menerima harga penjualan dan memberikan tanda terimanya, serta melakukan segala tindakan yang diperlukan, tidak ada yang dikecualikan.
Kuasa ini diberikan dengan hak substitusi dan tidak dapat ditarik kembali serta tidak berakhir karena sebab-sebab sebagaimana dimaksud dalam Pasal 1813 Kitab Undang-Undang Hukum Perdata.
${PENUTUP}`,
    },
    {
      id: 'sewa', nama: 'Perjanjian Sewa Menyewa', layanan: 'sewa', kategori: 'notaris',
      roles: [{ key: 'pemilik', label: 'Pihak Yang Menyewakan' }, { key: 'penyewa', label: 'Pihak Penyewa' }],
      fields: [
        { key: 'objek.uraian', label: 'Uraian objek sewa (bangunan/ruko/tanah)' },
        { key: 'objek.letak', label: 'Letak / alamat objek' },
        { key: 'objek.bukti_hak', label: 'Bukti hak (mis. SHM No. ...)' },
        { key: 'jangka', label: 'Jangka waktu (tahun)', type: 'number' },
        { key: 'mulai', label: 'Mulai sewa (tanggal, huruf)' },
        { key: 'berakhir', label: 'Berakhir sewa (tanggal, huruf)' },
        { key: 'harga_sewa', label: 'Harga sewa seluruhnya (Rp)', type: 'money' },
        { key: 'cara_bayar', label: 'Cara pembayaran', def: 'dibayar lunas pada saat penandatanganan akta ini' },
      ].concat(SAKSI),
      body: `# PERJANJIAN SEWA MENYEWA
${PEMBUKA}
{{#each pemilik}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PIHAK PERTAMA" atau "YANG MENYEWAKAN".
{{#each penyewa}}
{{no}}. {{this.komparisi}};
{{/each}}
- untuk selanjutnya disebut "PIHAK KEDUA" atau "PENYEWA".
Para penghadap menerangkan bahwa PIHAK PERTAMA menyewakan kepada PIHAK KEDUA, dan PIHAK KEDUA menyewa dari PIHAK PERTAMA, {{objek.uraian}}, terletak di {{objek.letak}}, berdasarkan {{objek.bukti_hak}}, dengan ketentuan sebagai berikut:
## Pasal 1 — Jangka Waktu
Sewa menyewa ini berlangsung selama {{jangka}} ({{jangka_huruf}}) tahun, terhitung mulai tanggal {{mulai}} dan berakhir pada tanggal {{berakhir}}.
## Pasal 2 — Harga Sewa
Harga sewa untuk seluruh jangka waktu tersebut adalah sebesar {{harga_sewa}} ({{harga_sewa_huruf}}), {{cara_bayar}}.
## Pasal 3 — Pemakaian
PIHAK KEDUA wajib memakai objek sewa dengan baik, tidak mengubah konstruksi tanpa izin tertulis PIHAK PERTAMA, dan tidak menyewakan kembali kepada pihak lain.
## Pasal 4 — Biaya
Biaya listrik, air, telepon dan keamanan selama masa sewa ditanggung oleh PIHAK KEDUA. Pajak Bumi dan Bangunan ditanggung oleh PIHAK PERTAMA.
## Pasal 5 — Berakhirnya Sewa
Pada saat sewa berakhir, PIHAK KEDUA wajib menyerahkan kembali objek sewa dalam keadaan baik dan kosong kepada PIHAK PERTAMA.
## Pasal 6 — Domisili
Mengenai perjanjian ini dan segala akibatnya, para pihak memilih tempat kedudukan hukum yang umum dan tetap di Kepaniteraan Pengadilan Negeri setempat.
${PENUTUP}`,
    },
    {
      id: 'cv', nama: 'Pendirian Persekutuan Komanditer (CV)', layanan: 'cv', kategori: 'notaris',
      roles: [{ key: 'aktif', label: 'Sekutu Aktif (Pengurus)' }, { key: 'pasif', label: 'Sekutu Komanditer (Pasif)' }],
      fields: [
        { key: 'nama_cv', label: 'Nama CV (tanpa "CV")' },
        { key: 'kedudukan_cv', label: 'Tempat kedudukan' },
        { key: 'alamat_cv', label: 'Alamat kantor' },
        { key: 'maksud', label: 'Maksud dan tujuan / bidang usaha' },
        { key: 'modal_aktif', label: 'Modal sekutu aktif (Rp)', type: 'money' },
        { key: 'modal_pasif', label: 'Modal sekutu komanditer (Rp)', type: 'money' },
      ].concat(SAKSI),
      body: `# PENDIRIAN PERSEKUTUAN KOMANDITER
# CV {{nama_cv}}
${PEMBUKA}
{{#each aktif}}
{{no}}. {{this.komparisi}};
{{/each}}
{{#each pasif}}
- {{this.komparisi}};
{{/each}}
Para penghadap menerangkan dengan ini telah sepakat untuk mendirikan suatu Persekutuan Komanditer dengan anggaran dasar sebagai berikut:
## Pasal 1 — Nama dan Tempat Kedudukan
Persekutuan ini bernama Persekutuan Komanditer CV {{nama_cv}}, berkedudukan di {{kedudukan_cv}}, beralamat di {{alamat_cv}}.
## Pasal 2 — Waktu
Persekutuan ini didirikan untuk jangka waktu yang tidak ditentukan lamanya, dimulai pada tanggal akta ini.
## Pasal 3 — Maksud dan Tujuan
Maksud dan tujuan persekutuan ini ialah berusaha dalam bidang {{maksud}}.
## Pasal 4 — Modal
Modal persekutuan dimasukkan oleh para sekutu sebagai berikut: sekutu pengurus sebesar {{modal_aktif}} ({{modal_aktif_huruf}}) dan sekutu komanditer sebesar {{modal_pasif}} ({{modal_pasif_huruf}}).
## Pasal 5 — Pengurusan
Persekutuan diurus dan diwakili oleh {{#each aktif}}{{this.sebutan}} {{this.nama}}{{#if !terakhir}}, {{/if}}{{/each}} selaku Direktur, yang berhak bertindak untuk dan atas nama persekutuan. Sekutu komanditer tidak turut mengurus persekutuan.
## Pasal 6 — Keuntungan dan Kerugian
Keuntungan dan kerugian persekutuan dibagi di antara para sekutu menurut perbandingan modal yang dimasukkan, dengan ketentuan sekutu komanditer hanya menanggung kerugian sebesar modal yang dimasukkannya.
## Pasal 7 — Pembukuan
Tahun buku persekutuan berjalan dari tanggal satu Januari sampai dengan tanggal tiga puluh satu Desember.
${PENUTUP}`,
    },
    {
      id: 'ajb', nama: 'Draf Akta Jual Beli (PPAT)', layanan: 'ajb', kategori: 'ppat',
      roles: [{ key: 'penjual', label: 'Penjual (Pihak Pertama)' }, { key: 'pembeli', label: 'Pembeli (Pihak Kedua)' }, { key: 'pasangan_penjual', label: 'Pasangan Penjual (persetujuan)', optional: true }],
      fields: OBJEK.concat([
        { key: 'objek.bangunan', label: 'Bangunan di atasnya (kosongkan jika tidak ada)' },
        { key: 'harga', label: 'Harga transaksi (Rp)', type: 'money' },
      ], SAKSI),
      body: `# AKTA JUAL BELI
Nomor : {{akta.nomor}}.
Lembar Pertama/Kedua
Pada hari ini, {{akta.hari}}, tanggal {{akta.tanggal_huruf}}, hadir di hadapan saya, {{notaris.nama}}, {{notaris.gelar}}, yang berdasarkan Surat Keputusan Menteri Agraria dan Tata Ruang/Kepala Badan Pertanahan Nasional diangkat sebagai Pejabat Pembuat Akta Tanah, yang selanjutnya disebut PPAT, dengan daerah kerja {{notaris.wilayah}} dan berkantor di {{notaris.alamat}}, dengan dihadiri oleh saksi-saksi yang saya kenal dan akan disebut pada bagian akhir akta ini:
I. {{#each penjual}}{{this.komparisi}};
{{/each}}{{#if pasangan_penjual}}- yang dalam melakukan tindakan hukum dalam akta ini telah mendapat persetujuan dari isteri/suaminya, {{#each pasangan_penjual}}{{this.komparisi}}{{/each}};
{{/if}}- selaku Penjual, untuk selanjutnya disebut PIHAK PERTAMA;
II. {{#each pembeli}}{{this.komparisi}};
{{/each}}- selaku Pembeli, untuk selanjutnya disebut PIHAK KEDUA.
Para penghadap dikenal oleh saya/diperkenalkan kepada saya oleh saksi-saksi.
PIHAK PERTAMA menerangkan dengan akta ini menjual kepada PIHAK KEDUA dan PIHAK KEDUA menerangkan dengan akta ini membeli dari PIHAK PERTAMA:
- {{objek.jenis_hak}} Nomor {{objek.nomor_hak}}/{{objek.desa}} atas sebidang tanah sebagaimana diuraikan dalam Surat Ukur {{objek.surat_ukur}}, seluas {{objek.luas}} m² ({{objek.luas_huruf}} meter persegi), dengan Nomor Identifikasi Bidang Tanah (NIB) {{objek.nib}} dan Nomor Objek Pajak (NOP) {{objek.nop}}{{#if objek.bangunan}}, berikut {{objek.bangunan}} yang berdiri di atasnya{{/if}};
- terletak di Desa/Kelurahan {{objek.desa}}, Kecamatan {{objek.kecamatan}}, {{objek.kabupaten}}, setempat dikenal sebagai {{objek.letak}}.
Jual beli ini dilakukan dengan harga {{harga}} ({{harga_huruf}}).
PIHAK PERTAMA mengaku telah menerima sepenuhnya uang tersebut di atas dari PIHAK KEDUA dan untuk penerimaan uang tersebut akta ini berlaku pula sebagai tanda penerimaan yang sah (kwitansi).
[Pasal 1 s.d. Pasal 9 mengikuti blanko/format resmi Akta Jual Beli yang berlaku — salin dari format kantor sebelum dicetak.]
Demikianlah akta ini dibuat di hadapan para pihak dan saksi-saksi:
1. {{saksi1}};
2. {{saksi2}};
sebagai saksi-saksi, dan setelah dibacakan serta dijelaskan, maka sebagai bukti kebenaran pernyataan yang dikemukakan oleh PIHAK PERTAMA dan PIHAK KEDUA tersebut di atas, akta ini ditandatangani/dibubuhi cap ibu jari oleh PIHAK PERTAMA, PIHAK KEDUA, para saksi dan saya, PPAT.`,
    },
    {
      id: 'sirkuler-pt', nama: 'Sirkuler Pemegang Saham — Pendirian PT', layanan: 'pt', kategori: 'notaris',
      roles: [
        { key: 'pemegang', label: 'Pemegang Saham', attrs: [{ key: 'saham', label: 'Jumlah saham (lembar)', type: 'number' }] },
        { key: 'pengurus', label: 'Pengurus (Direksi & Komisaris)', attrs: [{ key: 'jabatan', label: 'Jabatan', list: true }] },
        { key: 'kuasa', label: 'Penerima kuasa untuk menghadap Notaris', optional: true },
      ],
      fields: [
        { key: 'nama_pt', label: 'Nama PT (lengkap, mis. PT ZHANATU ZAHRA MANDIRI)' },
        { key: 'kedudukan_pt', label: 'Alamat kedudukan PT (lengkap)' },
        { key: 'tempat_rapat', label: 'Tempat rapat (kota & alamat)' },
        { key: 'modal_dasar', label: 'Modal dasar (Rp)', type: 'money' },
        { key: 'nominal', label: 'Nilai nominal per lembar saham (Rp)', type: 'money' },
        { key: 'kbli', label: 'Bidang usaha / KBLI (satu per baris)', type: 'list' },
      ],
      body: `# SIRKULER PARA PEMEGANG SAHAM
# {{nama_pt}}
Pada hari ini, {{akta.hari}}, tanggal {{akta.tanggal_angka}} ({{akta.tanggal_huruf_saja}}), pukul {{akta.jam_huruf}}; bertempat di {{tempat_rapat}}, telah diselenggarakan Rapat Umum Pemegang Saham (RUPS) PERSEROAN TERBATAS {{nama_pt}}. Rapat ini dihadiri oleh:
{{#each pemegang}}
{{no}}. {{this.komparisi}};
>- sebagai pemilik dari/yang berhak atas {{this.saham}} ({{this.saham_huruf}}) lembar saham dalam Perseroan dengan nilai nominal seluruhnya sebesar {{this.nilai_saham}} ({{this.nilai_saham_huruf}});
{{/each}}
{{#if kuasa}}{{#each kuasa}}- {{this.komparisi}};
{{/each}}{{/if}}- Para Pemegang Saham dengan ini memutuskan:
1. Menyepakati pendirian perseroan dengan nama {{nama_pt}}, berkedudukan di {{kedudukan_pt}}.
2. Menyetujui modal dasar Perseroan sebesar {{modal_dasar}} ({{modal_dasar_huruf}}), terbagi atas saham-saham dengan nilai nominal {{nominal}} ({{nominal_huruf}}) per lembar; dari modal dasar tersebut telah ditempatkan dan disetor {{total_saham}} ({{total_saham_huruf}}) lembar saham dengan nilai nominal seluruhnya sebesar {{total_nilai}} ({{total_nilai_huruf}}), oleh para pemegang saham sebagaimana disebutkan di atas.
3. Menyepakati penunjukan pengurus Perseroan sebagai berikut:
{{#each pengurus}}
- {{this.sebutan}} {{this.nama}} : {{this.jabatan}};
{{/each}}
4. Menyepakati Perseroan bergerak di bidang usaha:
{{#each kbli}}
{{no}}. {{this}};
{{/each}}
5. Menyepakati dan menunjuk {{#each kuasa}}{{this.sebutan}} {{this.nama}}{{/each}} untuk menghadap dan menandatangani dokumen-dokumen yang diperlukan, termasuk menghadap Notaris guna proses pembuatan Akta Pendirian {{nama_pt}}, guna tercapainya maksud dan tujuan sebagaimana tertuang dalam keputusan sirkuler ini.
6. Para Pemegang Saham dengan ini menjamin keabsahan dan kesepakatan yang tertuang dalam keputusan ini, serta menjamin keaslian identitas dan tanda tangan dari masing-masing pihak.
- Keputusan ini dibuat untuk memenuhi ketentuan anggaran dasar Perseroan dan berlaku sejak pembubuhan tanda tangan terakhir para pemegang saham.

# PARA PEMEGANG SAHAM
{{#each pemegang}}


!{{no}}. ( {{this.nama}} )
{{/each}}`,
    },
    {
      id: 'pendirian-pt', nama: 'Akta Pendirian Perseroan Terbatas', layanan: 'pt', kategori: 'notaris',
      roles: [
        { key: 'kuasa', label: 'Penghadap / penerima kuasa para pendiri', optional: true },
        { key: 'pendiri', label: 'Pendiri / Pemegang Saham', attrs: [{ key: 'saham', label: 'Jumlah saham (lembar)', type: 'number' }] },
        { key: 'direksi', label: 'Direksi', attrs: [{ key: 'jabatan', label: 'Jabatan (Direktur Utama / Direktur)', list: true }] },
        { key: 'komisaris', label: 'Dewan Komisaris', attrs: [{ key: 'jabatan', label: 'Jabatan (Komisaris Utama / Komisaris)', list: true }] },
      ],
      fields: [
        { key: 'nama_pt', label: 'Nama PT (mis. PT ZHANATU ZAHRA MANDIRI)' },
        { key: 'kedudukan_pt', label: 'Tempat kedudukan (mis. Kota Bandung)' },
        { key: 'tgl_kuasa', label: 'Tanggal surat kuasa (huruf & angka)', def: '' },
        { key: 'modal_dasar', label: 'Modal dasar (Rp)', type: 'money' },
        { key: 'nominal', label: 'Nilai nominal per lembar saham (Rp)', type: 'money' },
        { key: 'kbli', label: 'Bidang usaha, satu per baris: Judul | Kode KBLI | Uraian kegiatan', type: 'list', cols: ['judul', 'kode', 'uraian'] },
        { key: 'tutup_buku', label: 'Tutup buku pertama (huruf & angka)', def: '' },
        { key: 'saksi1', label: 'Saksi 1 (identitas lengkap)' },
        { key: 'saksi2', label: 'Saksi 2 (identitas lengkap)' },
      ],
      body: `# PENDIRIAN PERSEROAN TERBATAS
# “{{nama_pt}}”
# Nomor : {{akta.nomor}},-
Pada hari ini, {{akta.hari}}, {{akta.tanggal_angka}} ({{akta.tanggal_huruf_saja}}).
Pukul {{akta.jam_huruf}}.
-Hadir dihadapan saya, **{{notaris.nama}}, {{notaris.gelar}}**, Notaris di {{notaris.kedudukan}}, dengan wilayah kerja {{notaris.wilayah_jabatan}}.
Dengan dihadiri oleh 2 (dua) orang saksi yang saya, Notaris kenal dan akan disebut pada bagian akhir akta ini:
{{#if kuasa}}{{#each kuasa}}
>{{no}}. {{this.komparisi}};
{{/each}}- Penghadap saya, Notaris kenal berdasarkan kartu identitas yang diperlihatkan kepada saya, Notaris; menurut keterangannya dalam hal ini bertindak berdasarkan surat kuasa yang dibuat dibawah tangan, bermeterai cukup tanggal {{tgl_kuasa}} dan dilekatkan pada minuta akta ini, selaku kuasa dari dan sebagai demikian sah mewakili dan bertindak untuk dan atas nama para pendiri perseroan “**{{nama_pt}}**”, yang akan disebut dibawah ini:
{{#each pendiri}}
>{{no}}. {{this.komparisi}};
{{/each}}>- Pemberi Kuasa bertindak untuk diri sendiri sebagaimana tersebut di atas dengan ini menerangkan, bahwa dengan tidak mengurangi izin dari pihak yang berwenang, telah sepakat dan setuju untuk bersama-sama mendirikan suatu Perseroan Terbatas dengan Anggaran Dasar sebagaimana yang termuat dalam Akta Pendirian ini, untuk selanjutnya cukup disingkat dengan (“**Anggaran Dasar**”) sebagai berikut :
{{else}}{{#each pendiri}}
>{{no}}. {{this.komparisi}};
{{/each}}- Para penghadap saya, Notaris kenal berdasarkan kartu identitas yang diperlihatkan kepada saya, Notaris; para penghadap bertindak untuk diri sendiri dan dengan ini menerangkan, bahwa dengan tidak mengurangi izin dari pihak yang berwenang, telah sepakat dan setuju untuk bersama-sama mendirikan suatu Perseroan Terbatas dengan Anggaran Dasar sebagaimana yang termuat dalam Akta Pendirian ini, untuk selanjutnya cukup disingkat dengan (“**Anggaran Dasar**”) sebagai berikut :
{{/if}}## NAMA DAN TEMPAT KEDUDUKAN
## Pasal 1
1. Perseroan Terbatas ini bernama “**{{nama_pt}}**” (selanjutnya cukup disingkat dengan “**Perseroan**”), berkedudukan di {{kedudukan_pt}}.
2. Perseroan dapat membuka kantor cabang atau kantor perwakilan, baik didalam maupun diluar wilayah Republik Indonesia sebagaimana ditetapkan oleh Direksi.
## JANGKA WAKTU BERDIRINYA PERSEROAN
## Pasal 2
Perseroan didirikan untuk waktu yang tidak ditentukan lamanya.
## MAKSUD DAN TUJUAN SERTA KEGIATAN USAHA
## Pasal 3
1. Maksud dan tujuan perseroan adalah menjalankan usaha dalam bidang :
{{#each kbli}}
>{{no}}. {{this.judul}} (KBLI Nomor {{this.kode}}).
{{/each}}2. Untuk mencapai maksud dan tujuan tersebut diatas Perseroan dapat melaksanakan kegiatan usaha sebagai berikut :
{{#each kbli}}
>{{no}}. {{this.uraian}}
{{/each}}## M O D A L
## Pasal 4
1. Modal dasar perseroan berjumlah **{{modal_dasar}},- ({{modal_dasar_huruf}})** terbagi atas {{lembar_dasar}} ({{lembar_dasar_huruf}}) lembar saham, masing-masing saham bernilai nominal {{nominal}},- ({{nominal_huruf}}).
2. Dari modal dasar tersebut telah ditempatkan dan disetor sebesar {{persen_disetor}}% ({{persen_disetor_huruf}} persen) atau sejumlah {{total_saham}} ({{total_saham_huruf}}) lembar saham, dengan nilai seluruhnya {{total_nilai}},- ({{total_nilai_huruf}}) oleh para pendiri yang telah mengambil bagian saham dan rincian serta nilai nominal saham yang disebutkan pada akhir akta.
3. Saham yang masih dalam simpanan akan dikeluarkan oleh perseroan menurut keperluan modal perseroan, dengan persetujuan Rapat Umum Pemegang Saham. Para pemegang saham yang namanya tercatat dalam Daftar Pemegang Saham mempunyai hak terlebih dahulu untuk mengambil bagian atas saham yang hendak dikeluarkan dalam jangka waktu 14 (empat belas) hari sejak tanggal penawaran dilakukan dan masing-masing pemegang saham berhak mengambil bagian seimbang dengan jumlah saham yang mereka miliki (proporsional) baik terhadap saham yang menjadi bagiannya maupun terhadap sisa saham yang tidak diambil oleh pemegang saham lainnya. Jika setelah lewat jangka waktu penawaran 14 (empat belas) hari tersebut, ternyata masih ada sisa saham yang belum diambil bagian maka Direksi berhak menawarkan sisa saham tersebut kepada pihak ketiga.
## S A H A M
## Pasal 5
1. Semua saham yang dikeluarkan oleh Perseroan adalah saham atas nama.
2. Yang boleh memiliki dan mempergunakan hak atas saham adalah Warga Negara Indonesia dan/atau badan hukum Indonesia.
3. Bukti pemilikan saham dapat berupa surat saham.
4. Dalam hal Perseroan tidak menerbitkan surat saham, pemilikan saham dapat dibuktikan dengan surat keterangan atau catatan yang dikeluarkan oleh Perseroan.
5. Jika dikeluarkan surat saham, maka untuk setiap surat saham diberi sehelai surat saham.
6. Surat kolektif saham dapat dikeluarkan sebagai bukti pemilikan 2 (dua) atau lebih saham yang dimiliki oleh seorang pemegang saham.
7. Pada surat saham harus dicantumkan sekurangnya:
>a. nama dan alamat pemegang saham.
>b. nomor surat saham.
>c. nilai nominal saham.
>d. tanggal pengeluaran surat saham.
8. Pada surat kolektif saham sekurangnya harus dicantumkan :
>a. nama dan alamat pemegang saham.
>b. nomor surat kolektif saham.
>c. nomor surat saham dan jumlah saham.
>d. nilai nominal saham.
>e. tanggal pengeluaran surat kolektif saham.
9. Surat saham dan surat kolektif saham harus ditandatangani oleh Direksi.
## PENGGANTI SURAT SAHAM
## Pasal 6
1. Jika surat saham rusak atau tidak dapat dipakai, atas permintaan mereka yang berkepentingan Direksi mengeluarkan surat saham pengganti, setelah surat saham yang rusak atau tidak dapat dipakai tersebut diserahkan kembali kepada Direksi.
2. Surat saham sebagaimana dimaksud dalam ayat (1) harus dimusnahkan dan dibuat berita acara oleh Direksi untuk dilaporkan dalam RUPS berikutnya.
3. Jika surat saham hilang, atas permintaan mereka yang berkepentingan, Direksi mengeluarkan surat saham pengganti setelah menurut pendapat Direksi kehilangan tersebut cukup dibuktikan dan dengan jaminan yang dipandang perlu oleh Direksi untuk tiap peristiwa yang khusus.
4. Setelah surat saham pengganti dikeluarkan, surat saham yang dinyatakan hilang tersebut, tidak berlaku lagi terhadap perseroan.
5. Semua biaya yang berhubungan dengan pengeluaran surat saham pengganti, ditanggung oleh pemegang saham yang berkepentingan.
6. Ketentuan sebagaimana dimaksud pada ayat (1), ayat (2), ayat (3), ayat (4) dan ayat (5) mutatis mutandis berlaku bagi pengeluaran surat kolektif saham pengganti.
## PEMINDAHAN HAK ATAS SAHAM
## Pasal 7
1. Pemindahan hak atas saham, harus berdasarkan akta pemindahan hak yang ditandatangani oleh yang memindahkan dan yang menerima pemindahan atau kuasanya yang sah.
2. Pemegang saham yang hendak memindahkan hak atas saham, harus menawarkan terlebih dahulu kepada pemegang saham lain dengan menyebutkan harga serta persyaratan penjualan dan memberitahukan kepada Direksi secara tertulis tentang penawaran tersebut.
3. Pemindahan hak atas saham harus mendapat persetujuan dari Rapat Umum Pemegang Saham dan instansi yang berwenang, jika peraturan perundang-undangan mensyaratkan hal tersebut.
4. Mulai hari panggilan Rapat Umum Pemegang Saham sampai dengan hari dilaksanakan Rapat Umum Pemegang Saham pemindahan hak atas saham tidak diperkenankan.
5. Apabila karena warisan, perkawinan atau sebab lain saham tidak lagi menjadi milik warga negara Indonesia atau badan hukum Indonesia, maka dalam jangka waktu 1 (satu) tahun orang atau badan hukum tersebut wajib memindahkan hak atas sahamnya kepada warga negara Indonesia atau badan hukum Indonesia, sesuai ketentuan Anggaran Dasar.
## RAPAT UMUM PEMEGANG SAHAM
## Pasal 8
1. Rapat Umum Pemegang Saham yang selanjutnya disebut RUPS adalah :
>a. RUPS tahunan;
>b. RUPS lainnya, yang dalam Anggaran Dasar ini disebut juga RUPS luar biasa.
2. Istilah RUPS dalam Anggaran Dasar ini berarti keduanya, yaitu RUPS tahunan dan RUPS luar biasa kecuali dengan tegas ditentukan lain.
3. Dalam RUPS tahunan :
>a. Direksi menyampaikan :
>>- laporan tahunan yang telah ditelaah oleh Dewan Komisaris untuk mendapat persetujuan RUPS.
>>- laporan keuangan untuk mendapat pengesahan rapat.
>b. Ditetapkan penggunaan laba, jika Perseroan mempunyai saldo laba yang positif.
>c. Diputuskan mata acara RUPS lainnya yang telah diajukan sebagaimana mestinya dengan memperhatikan ketentuan anggaran dasar.
4. Persetujuan laporan tahunan dan pengesahan laporan keuangan oleh RUPS tahunan berarti memberikan pelunasan dan pembebasan tanggung jawab sepenuhnya kepada anggota Direksi dan Dewan Komisaris atas pengurusan dan pengawasan yang telah dijalankan selama tahun yang lalu, sejauh tindakan tersebut tercermin dalam Laporan Tahunan dan Laporan Keuangan.
5. RUPS luar biasa dapat diselenggarakan sewaktu-waktu berdasarkan kebutuhan untuk membicarakan dan memutuskan mata acara rapat kecuali mata acara rapat yang dimaksud pada ayat (3) huruf a dan huruf b, dengan memperhatikan peraturan perundang-undangan serta Anggaran Dasar.
## TEMPAT, PEMANGGILAN DAN PIMPINAN RUPS
## Pasal 9
1. RUPS diadakan di tempat kedudukan perseroan.
2. RUPS diselenggarakan dengan melakukan pemanggilan terlebih dahulu kepada para pemegang saham dengan surat tercatat dan/atau dengan iklan dalam surat kabar.
3. Pemanggilan dilakukan paling lambat 14 (empat belas) hari sebelum tanggal RUPS diadakan dengan tidak memperhitungkan tanggal pemanggilan dan tanggal RUPS diadakan.
4. RUPS dipimpin oleh Direktur Utama. Selain itu sebagai alternatif lain RUPS dapat dipimpin oleh Komisaris Utama.
5. Jika Direktur Utama tidak ada atau berhalangan karena sebab apapun yang tidak perlu dibuktikan kepada pihak ketiga RUPS dipimpin oleh Direktur.
6. Jika semua Direktur tidak hadir atau berhalangan karena sebab apapun yang tidak perlu dibuktikan kepada pihak ketiga RUPS dipimpin oleh salah seorang anggota Dewan Komisaris.
7. Jika semua anggota Dewan Komisaris tidak hadir atau berhalangan karena sebab apapun yang tidak perlu dibuktikan kepada pihak ketiga, RUPS dipimpin oleh seorang yang dipilih oleh dan diantara mereka yang hadir dalam rapat.
## KORUM, HAK SUARA, DAN KEPUTUSAN RUPS
## Pasal 10
1. RUPS dapat dilangsungkan apabila korum kehadiran sebagaimana disyaratkan dalam undang-undang tentang Perseroan Terbatas telah dipenuhi.
2. Pemungutan suara mengenai diri orang dilakukan dengan surat tertutup yang tidak ditandatangani dan mengenai hal lain secara lisan, kecuali apabila ketua RUPS menentukan lain tanpa ada keberatan dari pemegang saham yang hadir dalam RUPS.
3. Suara blanko atau suara yang tidak sah dianggap tidak ada dan tidak dihitung dalam menentukan jumlah suara yang dikeluarkan dalam RUPS.
4. RUPS dapat mengambil keputusan berdasarkan musyawarah untuk mufakat atau berdasarkan suara setuju dari jumlah suara yang dikeluarkan dalam RUPS sebagaimana ditentukan dalam Undang-Undang Nomor 40 Tahun 2007 (dua ribu tujuh) tentang Perseroan Terbatas.
5. Pemegang saham dapat juga mengambil keputusan yang mengikat di luar RUPS dengan syarat semua pemegang saham dengan hak suara yang sah menyetujui secara tertulis dengan menandatangani usul yang bersangkutan sesuai dengan ketentuan Undang-Undang Nomor 40 Tahun 2007 (dua ribu tujuh) tentang Perseroan Terbatas.
## D I R E K S I
## Pasal 11
1. Perseroan diurus dan dipimpin oleh Direksi yang terdiri dari seorang anggota Direksi atau lebih.
2. Jika diangkat lebih dari seorang Direktur, maka seorang diantaranya dapat diangkat sebagai Direktur Utama.
3. Anggota Direksi diangkat oleh Rapat Umum Pemegang Saham, untuk jangka waktu 5 (lima) tahun dengan tidak mengurangi hak Rapat Umum Pemegang Saham untuk memberhentikannya sewaktu-waktu.
4. Jika oleh suatu sebab apapun jabatan seorang atau lebih atau semua anggota Direksi lowong, maka dalam jangka waktu 30 (tiga puluh) hari sejak terjadi lowongan harus diselenggarakan Rapat Umum Pemegang Saham, untuk mengisi lowongan itu dengan memperhatikan ketentuan peraturan perundang-undangan dan Anggaran Dasar.
5. Jika oleh suatu sebab apapun semua jabatan anggota Direksi lowong, untuk sementara Perseroan diurus oleh anggota Dewan Komisaris yang ditunjuk oleh rapat Dewan Komisaris.
6. Anggota direksi berhak mengundurkan diri dari jabatannya dengan memberitahukan secara tertulis kepada Perseroan paling kurang 30 (tiga puluh) hari sebelum tanggal pengunduran dirinya.
7. Jabatan anggota Direksi berakhir, jika :
>a. mengundurkan diri sesuai ketentuan ayat (6);
>b. tidak lagi memenuhi persyaratan peraturan perundang-undangan;
>c. meninggal dunia;
>d. diberhentikan berdasarkan keputusan Rapat Umum Pemegang Saham.
## TUGAS DAN WEWENANG DIREKSI
## Pasal 12
1. Direksi berhak mewakili Perseroan didalam dan diluar pengadilan tentang segala hal dan dalam segala kejadian, mengikat Perseroan dengan pihak lain dan pihak lain dengan Perseroan, serta menjalankan segala tindakan, baik yang mengenai kepengurusan maupun kepemilikan, akan tetapi dengan pembatasan bahwa untuk :
>a. meminjam atau meminjamkan uang atas nama Perseroan (tidak termasuk mengambil uang Perseroan di Bank);
>b. mendirikan suatu usaha atau turut serta pada perusahaan lain baik di dalam maupun di luar negeri;
>c. mengalihkan, melepaskan hak atau menjadikan jaminan utang atas harta kekayaan perseroan yang jumlah/besarnya tidak lebih dari 50% (lima puluh persen) dari dan/atau tidak merupakan sebagian besar dari harta kekayaan perseroan;
>-harus dengan persetujuan Dewan Komisaris.
2. a. Direktur Utama berhak dan berwenang bertindak untuk dan atas nama Direksi serta mewakili Perseroan.
>b. Dalam hal Direktur Utama tidak hadir atau berhalangan karena sebab apapun juga, yang tidak perlu dibuktikan kepada pihak ketiga, maka salah seorang anggota Direksi lainnya berhak dan berwenang bertindak untuk dan atas nama Direksi serta mewakili Perseroan.
## RAPAT DIREKSI
## Pasal 13
1. Penyelenggaraan Rapat Direksi dapat dilakukan setiap waktu apabila dipandang perlu :
>a. oleh seorang atau lebih anggota Direksi;
>b. atas permintaan tertulis dari seorang atau lebih anggota Dewan Komisaris; atau
>c. atas permintaan tertulis dari 1 (satu) pemegang saham atau lebih yang bersama-sama mewakili 1/10 (satu per sepuluh) atau lebih dari jumlah seluruh saham dengan hak suara.
2. Panggilan Rapat Direksi dilakukan oleh anggota Direksi yang berhak bertindak untuk dan atas nama Direksi menurut ketentuan pasal 9 Anggaran Dasar ini.
3. Panggilan Rapat Direksi disampaikan dengan surat tercatat atau dengan surat yang disampaikan langsung kepada setiap anggota Direksi dengan mendapat tanda terima paling lambat 3 (tiga) hari sebelum Rapat diadakan, dengan tidak memperhitungkan tanggal panggilan dan tanggal rapat.
4. Panggilan rapat itu harus mencantumkan acara, tanggal, waktu dan tempat rapat.
5. Rapat direksi diadakan ditempat kedudukan Perseroan atau tempat kegiatan usaha Perseroan. Apabila semua anggota Direksi hadir atau diwakili, panggilan terlebih dahulu tersebut tidak disyaratkan dan rapat direksi dapat diadakan dimanapun juga dan berhak mengambil keputusan yang sah dan mengikat.
6. Rapat Direksi dipimpin oleh Direktur Utama dalam hal Direktur Utama tidak dapat hadir atau berhalangan yang tidak perlu dibuktikan kepada pihak ketiga, Rapat Direksi dipimpin oleh seorang anggota Direksi yang dipilih oleh dan dari antara anggota Direksi yang hadir.
7. Seorang anggota Direksi dapat diwakili dalam Rapat Direksi hanya oleh anggota Direksi lainnya berdasarkan surat kuasa.
8. Rapat Direksi adalah sah dan berhak mengambil keputusan yang mengikat apabila lebih dari ½ (satu per dua) dari jumlah anggota Direksi hadir atau diwakili dalam rapat.
9. Keputusan rapat Direksi harus diambil berdasarkan musyawarah untuk mufakat. Apabila tidak tercapai maka keputusan diambil dengan pemungutan suara berdasarkan suara setuju paling sedikit lebih dari 1/2 (satu per dua) dari jumlah suara yang dikeluarkan dalam rapat.
10. Apabila suara yang setuju dan yang tidak setuju berimbang, ketua Rapat Direksi yang akan menentukan.
11. Setiap anggota Direksi yang hadir berhak:
>a. Mengeluarkan 1 (satu) suara dan tambahan 1 (satu) suara untuk setiap anggota Direksi lain yang diwakilinya.
>b. Pemungutan suara mengenai diri orang dilakukan dengan surat suara tertutup tanpa tanda-tangan, sedangkan pemungutan suara mengenai hal-hal lain dilakukan secara lisan kecuali ketua rapat menentukan lain tanpa ada keberatan dari yang hadir.
>c. Suara blanko dan suara yang tidak sah dianggap tidak dikeluarkan secara sah dan dianggap tidak ada serta tidak dihitung dalam menentukan jumlah suara yang dikeluarkan.
12. Direksi dapat juga mengambil keputusan yang sah tanpa mengadakan rapat direksi, dengan ketentuan semua anggota Direksi telah diberitahu secara tertulis dan semua anggota Direksi memberikan persetujuan mengenai usul yang diajukan secara tertulis dengan menandatangani persetujuan tersebut. Keputusan yang diambil dengan cara demikian mempunyai kekuatan yang sama dengan keputusan yang diambil dengan sah dalam Rapat Direksi.
## DEWAN KOMISARIS
## Pasal 14
1. Dewan Komisaris terdiri dari seorang atau lebih anggota Dewan Komisaris, apabila diangkat lebih dari seorang anggota Dewan Komisaris, maka seorang diantaranya dapat diangkat sebagai Komisaris Utama.
2. Yang boleh diangkat sebagai anggota Dewan Komisaris hanya Warga Negara Indonesia yang memenuhi persyaratan yang ditentukan peraturan perundang-undangan yang berlaku.
3. Anggota Dewan Komisaris diangkat oleh Rapat Umum Pemegang Saham untuk jangka waktu 5 (lima) tahun dengan tidak mengurangi hak Rapat Umum Pemegang Saham untuk memberhentikan sewaktu-waktu.
4. Jika oleh suatu sebab jabatan anggota Dewan Komisaris lowong, maka dalam jangka waktu 30 (tiga puluh) hari setelah terjadinya lowongan, harus diselenggarakan Rapat Umum Pemegang Saham untuk mengisi lowongan itu dengan memperhatikan ketentuan ayat 2 pasal ini.
5. Seorang anggota Dewan Komisaris berhak mengundurkan diri dari jabatannya dengan memberitahukan secara tertulis mengenai maksud tersebut kepada perseroan sekurangnya 30 (tiga puluh) hari sebelum tanggal pengunduran dirinya.
6. Jabatan anggota Dewan Komisaris berakhir apabila:
>a. kehilangan Kewarganegaraan Indonesia;
>b. mengundurkan diri sesuai dengan ketentuan ayat 5;
>c. tidak lagi memenuhi persyaratan perundang-undangan yang berlaku;
>d. meninggal dunia;
>e. diberhentikan berdasarkan keputusan Rapat Umum Pemegang Saham.
## TUGAS DAN WEWENANG DEWAN KOMISARIS
## Pasal 15
1. Dewan Komisaris setiap waktu dalam jam kerja kantor Perseroan berhak memasuki bangunan dan halaman atau tempat lain yang dipergunakan atau yang dikuasai oleh perseroan dan berhak memeriksa semua pembukuan, surat dan alat bukti lainnya, memeriksa dan mencocokkan keadaan uang kas dan lain-lain serta berhak untuk mengetahui segala tindakan yang telah dijalankan oleh Direksi.
2. Direksi dan setiap anggota Direksi wajib untuk memberikan penjelasan tentang segala hal yang ditanyakan oleh Dewan Komisaris.
3. Apabila seluruh anggota Direksi diberhentikan sementara dan Perseroan tidak mempunyai seorangpun anggota Direksi maka untuk sementara Dewan Komisaris diwajibkan untuk mengurus Perseroan.
4. Dalam hal demikian Dewan Komisaris berhak untuk memberikan kekuasaan sementara kepada seorang atau lebih diantara anggota Dewan Komisaris atas tanggungan Dewan Komisaris.
5. Dalam hal hanya ada seorang Dewan Komisaris, segala tugas dan wewenang yang diberikan kepada Komisaris Utama atau anggota Dewan Komisaris dalam anggaran dasar ini berlaku pula baginya.
## RAPAT DEWAN KOMISARIS
## Pasal 16
Ketentuan sebagaimana dimaksud dalam Pasal 13 mutatis mutandis berlaku bagi rapat Dewan Komisaris.
## RENCANA KERJA, TAHUN BUKU DAN LAPORAN TAHUNAN
## Pasal 17
1. Direksi menyampaikan rencana kerja yang memuat juga anggaran tahunan Perseroan kepada Dewan Komisaris untuk mendapat persetujuan, sebelum tahun buku dimulai.
2. Rencana kerja sebagaimana dimaksud pada ayat (1) harus disampaikan paling lambat 30 (tiga puluh) hari sebelum dimulainya tahun buku yang akan datang.
3. Tahun buku Perseroan berjalan dari tanggal 1 (satu) Januari sampai dengan tanggal 31 (tiga puluh satu) Desember. Pada akhir bulan Desember tiap tahun, buku Perseroan ditutup. Untuk pertama kalinya buku Perseroan dimulai pada tanggal dari akta pendirian ini dan ditutup pada tanggal {{tutup_buku}}.
4. Direksi menyusun laporan tahunan dan menyediakannya di kantor Perseroan untuk dapat diperiksa oleh para pemegang saham terhitung sejak tanggal panggilan RUPS tahunan.
## PENGGUNAAN LABA DAN PEMBAGIAN DIVIDEN
## Pasal 18
1. Laba bersih Perseroan dalam suatu tahun buku seperti tercantum dalam neraca dan perhitungan laba rugi yang telah disahkan oleh RUPS tahunan dan merupakan saldo laba yang positif, dibagi menurut cara penggunaannya yang ditentukan oleh RUPS tersebut.
2. Jika perhitungan laba rugi pada suatu tahun buku menunjukkan kerugian yang tidak dapat ditutup dengan dana cadangan, maka kerugian itu akan tetap dicatat dan dimasukkan dalam perhitungan laba rugi dan dalam tahun buku selanjutnya Perseroan dianggap tidak mendapat laba selama kerugian yang tercatat dan dimasukkan dalam perhitungan laba rugi itu belum sama sekali tertutup.
## PENGGUNAAN CADANGAN
## Pasal 19
1. Penyisihan laba bersih untuk cadangan dilakukan sampai mencapai 20% (dua puluh persen) dari jumlah modal ditempatkan dan disetor hanya boleh dipergunakan untuk menutup kerugian yang tidak dipenuhi oleh cadangan lain.
2. Jika jumlah cadangan telah melebihi jumlah 20% (dua puluh persen), RUPS dapat memutuskan agar jumlah kelebihannya digunakan bagi keperluan Perseroan.
3. Cadangan sebagaimana dimaksud pada ayat (1) yang belum dipergunakan untuk menutup kerugian dan kelebihan cadangan sebagaimana dimaksud pada ayat (2) yang penggunaannya belum ditentukan oleh RUPS harus dikelola oleh Direksi dengan cara yang tepat menurut pertimbangan Direksi, setelah memperoleh persetujuan Dewan Komisaris dan memperhatikan peraturan perundang-undangan agar memperoleh laba.
## KETENTUAN PENUTUP
## Pasal 20
Segala sesuatu yang tidak atau belum cukup diatur dalam Anggaran Dasar ini, akan diputus dalam RUPS.
-Akhirnya para penghadap untuk diri sendiri dan bertindak dalam kedudukannya sebagaimana tersebut di atas menerangkan bahwa :
1. Untuk pertama kalinya telah diambil bagian dan disetor dengan uang tunai melalui kas Perseroan sejumlah {{total_saham}} ({{total_saham_huruf}}) lembar saham dengan nilai nominal seluruhnya {{total_nilai}},- ({{total_nilai_huruf}}) yaitu oleh para pendiri:
{{#each pendiri}}
>- {{this.sebutan}} **{{this.nama}}**, tersebut diatas, sejumlah {{this.saham}} ({{this.saham_huruf}}) lembar saham dengan nilai nominal seluruhnya sebesar **{{this.nilai_saham}},- ({{this.nilai_saham_huruf}})** atau sebesar **{{this.persen}}% ({{this.persen_huruf}} persen)** saham dalam perseroan.
{{/each}}2. Menyimpang dari ketentuan dalam Pasal 11 dan Pasal 14 Anggaran Dasar ini mengenai tata cara pengangkatan anggota Direksi dan Komisaris, telah diangkat sebagai :
>**-DIREKSI:**
{{#each direksi}}
>**{{this.jabatan}}** :: {{this.sebutan}} **{{this.nama}}**, tersebut diatas.
{{/each}}>**-DEWAN KOMISARIS:**
{{#each komisaris}}
>**{{this.jabatan}}** :: {{this.sebutan}} **{{this.nama}}**, tersebut diatas.
{{/each}}-Pengangkatan anggota Direksi dan Dewan Komisaris tersebut telah diterima oleh masing-masing yang bersangkutan.
-Para penghadap bertindak dalam kedudukannya sebagaimana tersebut diatas menerangkan dengan ini memberikan kuasa kepada saya, Notaris, dengan hak substitusi untuk mengajukan permohonan untuk memperoleh pengesahan sebuah perseroan terbatas dalam akta ini kepada Menteri Hukum Republik Indonesia dan membuat pengubahan dan/atau penambahan dalam bentuk apapun sehubungan dengan Anggaran Dasar ini dan melakukan tindakan lainnya yang dianggap perlu untuk memperoleh pengesahan tersebut, dan selanjutnya mendaftarkannya dalam Daftar Perseroan serta mengumumkannya dalam Berita Negara Republik Indonesia; dan sehubungan dengan itu untuk mengajukan permohonan, menandatangani surat permohonan dan surat lainnya, untuk memilih tempat kedudukan serta melakukan segala tindakan yang diperlukan sesuai dengan peraturan perundang-undangan di negara Republik Indonesia.
-Para penghadap menyatakan dengan ini menjamin akan:
a. Informasi dan/atau data dan/atau dokumen yang disampaikan, diberikan dan dipertunjukkan kepada saya, Notaris dalam pembuatan akta ini adalah yang sebenarnya, tidak lain dari yang sebenarnya dan sah serta berlaku terakhir pada saat menandatangani akta ini serta kebenaran identitas para penghadap sesuai tanda pengenal yang disampaikan kepada saya, Notaris dan bertanggung jawab sepenuhnya atas hal tersebut.
b. Kewenangan para penghadap adalah sah dan/atau secara sah mewakili pihak-pihak yang disebutkan dalam akta ini, bila dikemudian hari ternyata para penghadap tidak sah atau tidak berwenang mewakili pemegang saham dan/atau anggota Direksi dan/atau anggota dewan komisaris yang sah maka penghadap memberikan kuasa dan kewenangan kepada saya, Notaris untuk membatalkan pendaftaran akta saya dan/atau memberikan kewenangan kepada Kementerian Hukum Republik Indonesia untuk membatalkan pendaftaran tersebut.
c. Pemesanan nama perseroan tidak bertentangan dengan peraturan perundang-undangan yang berlaku dan para penghadap bertanggung jawab secara penuh terhadap penggunaan nama perseroan tersebut.
d. Setoran modal yang disetorkan merupakan hasil usaha yang bersih dan dapat dipertanggungjawabkan dan bukan merupakan pencucian uang dan/atau hasil pencucian uang, hasil tindak pidana korupsi dan/atau hasil tindak pidana lainnya baik nasional maupun internasional;
e. Para penghadap menjamin akan melakukan penyetoran modal sesuai porsi mereka kedalam kas perseroan dan akan disetorkan pada rekening perseroan.
f. Anggota direksi dan anggota dewan komisaris yang ditunjuk dan diangkat berdasarkan akta ini setuju atas jabatannya dan menyatakan bahwa mereka tidak termasuk orang-orang yang secara peraturan perundang-undangan dilarang untuk menjabat.
-Selanjutnya para penghadap menyatakan telah membaca dengan cermat serta mengetahui seluruh isi akta ini, baik secara langsung maupun melalui penerjemah dari para penghadap sendiri, serta telah mengerti dan memahami isi akta ini.
-Bahwa apabila dalam pengeluaran salinan/ kutipan/petikan dari minuta akta (Akta autentik) terdapat kekeliruan atau kesalahan ketik, maka notaris akan melakukan pembetulan atas kesalahan ketik yang disesuaikan pada minuta akta (Akta autentiknya).
-Para Penghadap menyatakan dengan ini menjamin kebenaran, keaslian dan kelengkapan identitas pihak-pihak yang namanya tersebut dalam akta ini dan seluruh dokumen yang menjadi dasar dibuatnya akta ini tanpa ada yang dikecualikan, yang disampaikan kepada saya, Notaris, sehingga apabila dikemudian hari sejak ditandatangani akta ini timbul sengketa dengan nama dan dalam bentuk apapun yang disebabkan karena akta ini, maka Para Penghadap yang membuat keterangan dengan ini berjanji mengikatkan dirinya untuk bertanggung jawab dan bersedia menanggung resiko yang timbul dan dengan ini Para Penghadap menyatakan dengan tegas membebaskan saya, Notaris dan para saksi dari turut bertanggung jawab dan memikul baik sebagian maupun seluruhnya akibat hukum yang timbul karena sengketa tersebut.
-Selanjutnya akta ini dibacakan oleh saya, Notaris, kemudian Para Penghadap menyatakan dengan ini telah mengerti, memahami dan menyetujui isi akta ini dan kemudian Para Penghadap membubuhkan sidik jari, jempol kanan dan kirinya pada lembaran tersendiri dihadapan saya, Notaris, dan saksi-saksi, yang dilekatkan pada minuta akta ini.
Akta ini diselesaikan pada waktu yang sama dengan tanggal dan waktu tersebut pada awal akta ini.
## DEMIKIANLAH AKTA INI
-Dibuat sebagai minuta dan dilangsungkan di {{notaris.kedudukan}}, pada hari dan tanggal tersebut dalam kepala akta ini, dengan dihadiri oleh saksi-saksi :
1. {{saksi1}}
2. {{saksi2}}
-Keduanya karyawan Kantor Notaris;
-Segera setelah akta ini saya, Notaris bacakan kepada para penghadap dan saksi-saksi, maka akta ini ditandatangani oleh para penghadap, saksi-saksi dan saya, Notaris.
-Dilangsungkan dengan tanpa perubahan.


!>>>>Notaris di {{notaris.kedudukan}}



!>>>>**{{notaris.nama}}, {{notaris.gelar_singkat}}**`,
    },
    {
      id: 'sirkuler-perubahan', nama: 'Keputusan Sirkuler Para Pemegang Saham PT (di bawah tangan)', layanan: 'perubahan', kategori: 'notaris',
      roles: [
        { key: 'pemegang', label: 'Pemegang Saham', attrs: [{ key: 'saham', label: 'Jumlah saham (lembar)', type: 'number' }] },
        { key: 'direksi', label: 'Direksi baru (kosongkan jika tidak ada perubahan pengurus)', optional: true, attrs: [{ key: 'jabatan', label: 'Jabatan (Direktur Utama / Direktur)', list: true }] },
        { key: 'komisaris', label: 'Dewan Komisaris baru (opsional)', optional: true, attrs: [{ key: 'jabatan', label: 'Jabatan (Komisaris Utama / Komisaris)', list: true }] },
        { key: 'kuasa', label: 'Penerima kuasa untuk menghadap Notaris' },
      ],
      fields: [
        { key: 'nama_pt', label: 'Nama PT (lengkap, mis. PT ZHANATU ZAHRA MANDIRI)' },
        { key: 'kedudukan_pt', label: 'Tempat kedudukan PT (mis. Kabupaten Sintang)' },
        { key: 'akta_pendirian', label: 'Akta pendirian (nomor, tanggal, notaris)', def: 'Nomor __ tanggal __, dibuat di hadapan __, Notaris di __' },
        { key: 'sk_pengesahan', label: 'SK pengesahan Menteri (nomor & tanggal)', def: 'Nomor AHU-__.AH.01.01.Tahun __ tanggal __' },
        { key: 'akta_perubahan', label: 'Akta perubahan terakhir (opsional)' },
        { key: 'nominal', label: 'Nilai nominal per lembar saham (Rp)', type: 'money' },
        { key: 'keputusan', label: 'Keputusan yang diambil (satu per baris)', type: 'list' },
      ],
      body: `# KEPUTUSAN SIRKULER PARA PEMEGANG SAHAM
# PERSEROAN TERBATAS {{nama_pt}}
# (SEBAGAI PENGGANTI RAPAT UMUM PEMEGANG SAHAM)
Kami, yang bertanda tangan di bawah ini, para pemegang saham Perseroan Terbatas **{{nama_pt}}**, berkedudukan di {{kedudukan_pt}}, yang didirikan berdasarkan akta {{akta_pendirian}}, yang telah memperoleh pengesahan dari Menteri Hukum Republik Indonesia berdasarkan Keputusan {{sk_pengesahan}}{{#if akta_perubahan}}, dan anggaran dasarnya terakhir diubah dengan akta {{akta_perubahan}}{{/if}} (selanjutnya disebut "**Perseroan**"), yaitu:
{{#each pemegang}}
{{no}}. {{this.komparisi}};
>- pemilik {{this.saham}} ({{this.saham_huruf}}) lembar saham dalam Perseroan{{#if this.nilai_saham}}, dengan nilai nominal seluruhnya {{this.nilai_saham}} ({{this.nilai_saham_huruf}}){{/if}};
{{/each}}- yang bersama-sama mewakili {{total_saham}} ({{total_saham_huruf}}) lembar saham atau 100% (seratus persen) dari seluruh saham yang telah dikeluarkan Perseroan.
- Dengan memperhatikan ketentuan Pasal 91 Undang-Undang Nomor 40 Tahun 2007 tentang Perseroan Terbatas sebagaimana telah diubah, serta anggaran dasar Perseroan, bahwa pemegang saham dapat juga mengambil keputusan yang mengikat di luar Rapat Umum Pemegang Saham dengan syarat semua pemegang saham dengan hak suara menyetujui secara tertulis dengan menandatangani usul yang bersangkutan, maka dengan ini kami secara bulat memutuskan:
{{#each keputusan}}
{{no}}. {{this}};
{{/each}}{{#if direksi}}- Menyetujui susunan anggota Direksi dan Dewan Komisaris Perseroan menjadi sebagai berikut:
>**DIREKSI:**
{{#each direksi}}
>{{this.jabatan}} : {{this.sebutan}} {{this.nama}};
{{/each}}{{#if komisaris}}>**DEWAN KOMISARIS:**
{{#each komisaris}}
>{{this.jabatan}} : {{this.sebutan}} {{this.nama}};
{{/each}}{{/if}}{{/if}}- Memberikan kuasa dengan hak substitusi kepada {{#each kuasa}}{{this.sebutan}} **{{this.nama}}**{{/each}} untuk menghadap Notaris guna menyatakan keputusan ini dalam akta Notaris, serta melakukan segala tindakan yang diperlukan termasuk memberitahukan dan/atau memohon persetujuan perubahan data Perseroan kepada Menteri Hukum Republik Indonesia.
- Keputusan ini mempunyai kekuatan yang sama dengan keputusan yang diambil dengan sah dalam Rapat Umum Pemegang Saham, dan berlaku sejak ditandatangani oleh seluruh pemegang saham.
Ditandatangani di {{kedudukan_pt}}, pada tanggal {{akta.tanggal_angka}}.

# PARA PEMEGANG SAHAM
{{#each pemegang}}


!{{no}}. ( {{this.nama}} )
{{/each}}`,
    },
    {
      id: 'pkr-pt', nama: 'Akta Pernyataan Keputusan Rapat / Keputusan Sirkuler Para Pemegang Saham PT', layanan: 'perubahan', kategori: 'notaris',
      roles: [
        { key: 'penghadap', label: 'Penghadap (penerima kuasa dari keputusan)' },
        { key: 'pemegang', label: 'Pemegang Saham yang hadir / menandatangani', attrs: [{ key: 'saham', label: 'Jumlah saham (lembar)', type: 'number' }] },
        { key: 'direksi', label: 'Direksi baru (kosongkan jika tidak ada perubahan pengurus)', optional: true, attrs: [{ key: 'jabatan', label: 'Jabatan (Direktur Utama / Direktur)', list: true }] },
        { key: 'komisaris', label: 'Dewan Komisaris baru (opsional)', optional: true, attrs: [{ key: 'jabatan', label: 'Jabatan (Komisaris Utama / Komisaris)', list: true }] },
      ],
      fields: [
        { key: 'nama_pt', label: 'Nama PT (lengkap, mis. PT ZHANATU ZAHRA MANDIRI)' },
        { key: 'kedudukan_pt', label: 'Tempat kedudukan PT (mis. Kabupaten Sintang)' },
        { key: 'akta_pendirian', label: 'Akta pendirian (nomor, tanggal, notaris)', def: 'Nomor __ tanggal __, dibuat di hadapan __, Notaris di __' },
        { key: 'sk_pengesahan', label: 'SK pengesahan Menteri (nomor & tanggal)', def: 'Nomor AHU-__.AH.01.01.Tahun __ tanggal __' },
        { key: 'akta_perubahan', label: 'Akta perubahan terakhir beserta penerimaan/persetujuan Menteri (opsional)' },
        { key: 'tgl_keputusan', label: 'Tanggal keputusan / rapat (huruf & angka)', def: '' },
        { key: 'tempat_rapat', label: 'Tempat & jam rapat — ISI hanya jika berupa RUPS; KOSONGKAN jika Keputusan Sirkuler' },
        { key: 'jenis_rapat', label: 'Jenis rapat (jika RUPS)', def: 'Rapat Umum Pemegang Saham Luar Biasa' },
        { key: 'jumlah_saham_pt', label: 'Jumlah seluruh saham yang telah dikeluarkan (lembar)', type: 'number' },
        { key: 'nominal', label: 'Nilai nominal per lembar saham (Rp)', type: 'money' },
        { key: 'keputusan', label: 'Keputusan / agenda yang disetujui (satu per baris)', type: 'list' },
        { key: 'saksi1', label: 'Saksi 1 (identitas lengkap)' },
        { key: 'saksi2', label: 'Saksi 2 (identitas lengkap)' },
      ],
      body: `{{#if tempat_rapat}}# PERNYATAAN KEPUTUSAN RAPAT
# {{jenis_rapat}}{{else}}# PERNYATAAN KEPUTUSAN PARA PEMEGANG SAHAM
# SEBAGAI PENGGANTI RAPAT UMUM PEMEGANG SAHAM (SIRKULER){{/if}}
# PERSEROAN TERBATAS “{{nama_pt}}”
# Nomor : {{akta.nomor}},-
Pada hari ini, {{akta.hari}}, {{akta.tanggal_angka}} ({{akta.tanggal_huruf_saja}}).
Pukul {{akta.jam_huruf}}.
-Hadir dihadapan saya, **{{notaris.nama}}, {{notaris.gelar}}**, Notaris di {{notaris.kedudukan}}, dengan wilayah kerja {{notaris.wilayah_jabatan}}, dengan dihadiri oleh 2 (dua) orang saksi yang saya, Notaris kenal dan akan disebut pada bagian akhir akta ini:
{{#each penghadap}}
>{{no}}. {{this.komparisi}};
{{/each}}-Penghadap saya, Notaris kenal berdasarkan kartu identitas yang diperlihatkan kepada saya, Notaris.
-Penghadap bertindak dalam kedudukannya selaku penerima kuasa berdasarkan {{#if tempat_rapat}}keputusan {{jenis_rapat}}{{else}}Keputusan Para Pemegang Saham Sebagai Pengganti Rapat Umum Pemegang Saham (Keputusan Sirkuler){{/if}} Perseroan Terbatas **“{{nama_pt}}”** yang akan disebut di bawah ini, dan dengan demikian sah mewakili serta bertindak untuk dan atas nama Perseroan Terbatas **“{{nama_pt}}”**, berkedudukan di {{kedudukan_pt}}, yang didirikan berdasarkan akta {{akta_pendirian}}, yang telah memperoleh pengesahan dari Menteri Hukum Republik Indonesia berdasarkan Keputusan {{sk_pengesahan}}{{#if akta_perubahan}}, dan anggaran dasarnya terakhir diubah dengan akta {{akta_perubahan}}{{/if}} (selanjutnya disebut “**Perseroan**”).
-Penghadap dalam kedudukannya tersebut menerangkan terlebih dahulu:
{{#if tempat_rapat}}-Bahwa pada hari dan tanggal {{tgl_keputusan}}, bertempat di {{tempat_rapat}}, telah diselenggarakan {{jenis_rapat}} Perseroan (selanjutnya disebut “**Rapat**”), yang dihadiri oleh para pemegang saham dan/atau kuasanya, yaitu:
{{else}}-Bahwa para pemegang saham Perseroan telah mengambil keputusan di luar Rapat Umum Pemegang Saham sebagaimana dimaksud dalam Pasal 91 Undang-Undang Nomor 40 Tahun 2007 tentang Perseroan Terbatas sebagaimana telah diubah, sebagaimana ternyata dalam Keputusan Para Pemegang Saham Sebagai Pengganti Rapat Umum Pemegang Saham tertanggal {{tgl_keputusan}}, yang dibuat di bawah tangan, bermeterai cukup dan aslinya dilekatkan pada minuta akta ini (selanjutnya disebut “**Keputusan Sirkuler**”), yang ditandatangani oleh seluruh pemegang saham Perseroan, yaitu:
{{/if}}{{#each pemegang}}
>{{no}}. {{this.sebutan}} **{{this.nama}}**, pemilik {{this.saham}} ({{this.saham_huruf}}) lembar saham{{#if this.nilai_saham}}, dengan nilai nominal seluruhnya {{this.nilai_saham}} ({{this.nilai_saham_huruf}}){{/if}};
{{/each}}-Sehingga seluruhnya mewakili {{total_saham}} ({{total_saham_huruf}}) lembar saham{{#if jumlah_saham_pt}} dari {{jumlah_saham_pt}} ({{jumlah_saham_pt_huruf}}) lembar saham yang telah dikeluarkan oleh Perseroan{{/if}}{{#if tempat_rapat}}, sehingga ketentuan mengenai kuorum kehadiran sebagaimana diatur dalam anggaran dasar Perseroan telah terpenuhi dan Rapat berhak mengambil keputusan yang sah dan mengikat{{else}}, yaitu seluruh pemegang saham Perseroan dengan hak suara yang sah, sehingga Keputusan Sirkuler tersebut mempunyai kekuatan yang sama dengan keputusan Rapat Umum Pemegang Saham yang diambil dengan sah{{/if}}.
-Selanjutnya penghadap bertindak dalam kedudukannya tersebut menerangkan bahwa {{#if tempat_rapat}}Rapat{{else}}para pemegang saham{{/if}} telah memutuskan dengan suara bulat:
{{#each keputusan}}
>{{no}}. {{this}};
{{/each}}{{#if direksi}}-Menyetujui susunan anggota Direksi dan Dewan Komisaris Perseroan terhitung sejak tanggal {{#if tempat_rapat}}Rapat{{else}}Keputusan Sirkuler{{/if}} tersebut, dengan masa jabatan sebagaimana ditentukan dalam anggaran dasar Perseroan, menjadi sebagai berikut:
>**-DIREKSI:**
{{#each direksi}}
>**{{this.jabatan}}** :: {{this.sebutan}} **{{this.nama}}**;
{{/each}}{{#if komisaris}}>**-DEWAN KOMISARIS:**
{{#each komisaris}}
>**{{this.jabatan}}** :: {{this.sebutan}} **{{this.nama}}**;
{{/each}}{{/if}}-Pengangkatan anggota Direksi dan Dewan Komisaris tersebut telah diterima oleh masing-masing yang bersangkutan.
{{/if}}-Memberikan kuasa dengan hak substitusi kepada penghadap untuk menyatakan keputusan tersebut di atas dalam suatu akta yang dibuat di hadapan Notaris, serta memberitahukan dan/atau memohon persetujuan atas perubahan anggaran dasar dan/atau perubahan data Perseroan kepada Menteri Hukum Republik Indonesia, dan untuk itu melakukan segala tindakan yang diperlukan.
-Selanjutnya penghadap bertindak dalam kedudukannya tersebut menerangkan dengan ini memberikan kuasa kepada saya, Notaris, dengan hak substitusi untuk mengajukan permohonan persetujuan dan/atau menyampaikan pemberitahuan atas perubahan anggaran dasar dan/atau perubahan data Perseroan sebagaimana termuat dalam akta ini kepada Menteri Hukum Republik Indonesia, membuat perubahan dan/atau tambahan dalam bentuk apapun yang diperlukan untuk memperoleh persetujuan atau penerimaan pemberitahuan tersebut, serta melakukan segala tindakan yang diperlukan sesuai peraturan perundang-undangan.
-Penghadap menyatakan dengan ini menjamin akan:
a. Informasi dan/atau data dan/atau dokumen yang disampaikan, diberikan dan dipertunjukkan kepada saya, Notaris dalam pembuatan akta ini adalah yang sebenarnya, sah serta berlaku terakhir pada saat menandatangani akta ini, serta kebenaran identitas penghadap dan para pemegang saham sesuai tanda pengenal yang disampaikan kepada saya, Notaris, dan bertanggung jawab sepenuhnya atas hal tersebut.
b. Kewenangan penghadap adalah sah dan secara sah mewakili Perseroan; apabila di kemudian hari ternyata penghadap tidak sah atau tidak berwenang, maka penghadap memberikan kuasa dan kewenangan kepada saya, Notaris untuk membatalkan pendaftaran akta ini dan/atau memberikan kewenangan kepada Kementerian Hukum Republik Indonesia untuk membatalkan pendaftaran tersebut.
c. Anggota Direksi dan anggota Dewan Komisaris yang diangkat berdasarkan keputusan tersebut (jika ada) setuju atas jabatannya dan tidak termasuk orang-orang yang menurut peraturan perundang-undangan dilarang untuk menjabat.
-Penghadap menyatakan telah membaca dengan cermat serta mengetahui seluruh isi akta ini, serta telah mengerti dan memahami isi akta ini.
-Bahwa apabila dalam pengeluaran salinan/kutipan/petikan dari minuta akta terdapat kekeliruan atau kesalahan ketik, maka Notaris akan melakukan pembetulan atas kesalahan ketik yang disesuaikan pada minuta akta.
-Penghadap menyatakan dengan ini menjamin kebenaran, keaslian dan kelengkapan identitas pihak-pihak yang namanya tersebut dalam akta ini dan seluruh dokumen yang menjadi dasar dibuatnya akta ini, sehingga apabila di kemudian hari timbul sengketa dalam bentuk apapun karena akta ini, maka penghadap berjanji bertanggung jawab dan menanggung segala risiko yang timbul, serta membebaskan saya, Notaris dan para saksi dari segala tanggung jawab atas akibat hukum yang timbul karena sengketa tersebut.
-Selanjutnya akta ini dibacakan oleh saya, Notaris, kemudian penghadap menyatakan telah mengerti, memahami dan menyetujui isi akta ini, dan kemudian penghadap membubuhkan sidik jari jempol kanan dan kirinya pada lembaran tersendiri di hadapan saya, Notaris, dan saksi-saksi, yang dilekatkan pada minuta akta ini.
Akta ini diselesaikan pada waktu yang sama dengan tanggal dan waktu tersebut pada awal akta ini.
## DEMIKIANLAH AKTA INI
-Dibuat sebagai minuta dan dilangsungkan di {{notaris.kedudukan}}, pada hari dan tanggal tersebut dalam kepala akta ini, dengan dihadiri oleh saksi-saksi :
1. {{saksi1}}
2. {{saksi2}}
-Keduanya karyawan Kantor Notaris;
-Segera setelah akta ini saya, Notaris bacakan kepada penghadap dan saksi-saksi, maka akta ini ditandatangani oleh penghadap, saksi-saksi dan saya, Notaris.
-Dilangsungkan dengan tanpa perubahan.


!>>>>Notaris di {{notaris.kedudukan}}



!>>>>**{{notaris.nama}}, {{notaris.gelar_singkat}}**`,
    },
  ];
  root.DefaultTemplates = T;
})(typeof self !== 'undefined' ? self : this);
