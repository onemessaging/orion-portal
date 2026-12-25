================================================================
ORION DIGITAL APPS PORTAL — PANDUAN DEPLOYMENT GOOGLE APPS SCRIPT
PT. Orion Neoteknologi Ekosistem (ONE Messaging Workspace v1.0)
================================================================

ISI PAKET ZIP:
1. appsscript.json      -> Konfigurasi runtime V8, timezone Asia/Jakarta, & webapp
2. Code.gs              -> Backend GAS (Auth, Session, Google Sheets DB, CacheService)
3. Index.html           -> Shell utama SPA (Single-Page Application)
4. CSS.html             -> Konfigurasi Tailwind CSS & token warna brand Orion
5. Logo.html            -> Aset logo Orion ONE Messaging (disimpan 1x, tidak diduplikasi)
6. ViewSignIn.html      -> Tampilan halaman Masuk (Sign In)
7. ViewSignUp.html      -> Tampilan halaman Daftar Akun (Sign Up)
8. ViewBeranda.html     -> Tampilan Portal Utama (Beranda)
9. ViewProfil.html      -> Tampilan Pengaturan Profil & Preferensi
10. ViewTambahLink.html -> Tampilan Form Tambah Link Aplikasi
11. JS.html             -> Router SPA, RPC wrapper, SWR cache, & renderer ikon dinamis

LANGKAH PEMASANGAN:
1. Buka https://script.google.com/ lalu klik "Proyek Baru".
2. Beri nama proyek: "Orion Digital Apps Portal".
3. Pada menu Pengaturan Proyek (ikon roda gigi), centang:
   "Tampilkan file manifes 'appsscript.json' di editor".
4. Salin isi setiap file di atas ke editor Apps Script dengan nama file yang sama:
   - File kode (.gs)   : Code.gs
   - File HTML (.html) : Index, CSS, Logo, ViewSignIn, ViewSignUp, ViewBeranda, ViewProfil, ViewTambahLink, JS
   - File manifes      : appsscript.json
5. Klik tombol "Simpan" (Ctrl+S).
6. Pilih fungsi "setupDatabase" pada dropdown toolbar editor, lalu klik "Jalankan".
   - Berikan izin akses Google Sheets saat diminta.
   - Fungsi ini otomatis membuat/memeriksa tab Users, Apps, Sessions, dan Logs di spreadsheet:
     https://docs.google.com/spreadsheets/d/1UqEDaLAPkY846bOW1b6nweI8RN8Yevb7ko6qFcjicuQ/edit?gid=0#gid=0
   - Tab bawaan (seperti Sheet1) tidak dihapus agar data existing tetap aman.
7. Klik "Terapkan" > "Deployment baru":
   - Jenis         : Aplikasi web
   - Jalankan sebagai : Saya (akun pemilik skrip)
   - Yang memiliki akses : Siapa saja (ANYONE_ANONYMOUS) atau sesuai kebijakan domain Google Workspace Anda
   - Klik "Terapkan" dan salin URL /exec hasil deployment.

AKUN ADMIN AWAL (SEGERA GANTI KATA SANDI):
- Email     : admin@orion.co.id
- Kata Sandi: Orion@2026
Setelah berhasil masuk, segera ganti kata sandi melalui menu Profil > Keamanan & Sesi.

PENGISIAN URL 11 APLIKASI INTERNAL:
1. Buka spreadsheet yang sudah terhubung:
   https://docs.google.com/spreadsheets/d/1UqEDaLAPkY846bOW1b6nweI8RN8Yevb7ko6qFcjicuQ/edit?gid=0#gid=0
2. Masuk ke tab "Apps".
3. Isi kolom "URL" (dimulai dengan https://...) untuk 11 aplikasi bawaan.
   Selama kolom URL masih kosong, kartu akan menampilkan badge "URL Belum Diisi"
   dan memunculkan notifikasi pengingat saat diklik.
4. Setelah mengubah data di tab Apps, klik ikon Refresh pada Beranda Portal
   (atau tunggu maksimal 5 menit agar CacheService diperbarui otomatis).

CATATAN TAMBAHAN:
- Portal ini menggunakan XFrameOptionsMode.ALLOWALL sehingga dapat disematkan
  menggunakan <iframe> di domain internal perusahaan.
- Kata sandi di-hash menggunakan SHA-256 + salt acak per pengguna (tidak pernah disimpan plaintext).
