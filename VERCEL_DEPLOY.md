# Panduan Deploy LokaKomputer ke Vercel (Google Sheets + Apps Script)

## 1. Siapkan Database Google Sheets & Apps Script
1. Unduh file **`Template-Database-LokaKomputer.xlsx`** dari menu **Sheet & Apps Script** di aplikasi (atau buat Google Sheet baru kosong).
2. Unggah ke Google Drive → buka dengan **Google Sheets** → **File → Simpan sebagai Google Sheets**.
3. Klik menu **Ekstensi → Apps Script**, hapus kode default, lalu tempel seluruh isi file `google-apps-script/Code.gs`.
4. Jalankan fungsi **`setupDatabase()`** satu kali untuk memastikan 5 tab (`Courses`, `Cohorts`, `Registrations`, `Config`, `AuditLogs`) dan header siap.
5. Buka **Project Settings → Script Properties** dan tambahkan:
   - `ADMIN_EMAIL` = `email-admin-anda@gmail.com`
6. Klik **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
7. Salin URL deployment berakhiran `/exec`.

## 2. Deploy Aplikasi ke Vercel
1. Push repositori proyek ini ke **GitHub**.
2. Buka [vercel.com](https://vercel.com) → **Add New → Project** → pilih repositori GitHub Anda.
3. Pastikan pengaturan build (sudah otomatis dari `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Di bagian **Environment Variables**, tambahkan:
   - `APPS_SCRIPT_URL` = `https://script.google.com/macros/s/DEPLOYMENT_ID/exec` *(digunakan oleh proxy serverless `/api/sheets` di Vercel)*
   - *(Opsional)* `VITE_APPS_SCRIPT_URL` = `https://script.google.com/macros/s/DEPLOYMENT_ID/exec` *(jika ingin koneksi langsung dari browser & otomatis mengaktifkan mode Google Sheet saat halaman dibuka)*
5. Klik **Deploy**.

## 3. Verifikasi di Produksi
1. Buka URL Vercel Anda (`https://nama-proyek.vercel.app`).
2. Masuk ke menu **Sheet & Apps Script** → klik **Uji Koneksi** (atau pilih **Gunakan Proxy Vercel `/api/sheets`**).
3. Jika berhasil, aplikasi akan membaca dan menyimpan seluruh data program kursus, jadwal gelombang, pendaftar, dan log aktivitas langsung ke Google Sheet Anda.

## 4. Izinkan Domain Vercel di Firebase Authentication (Wajib untuk Login Google)
Jika muncul error `Firebase: Error (auth/unauthorized-domain)` saat login Google dari URL Vercel atau domain kustom:
1. Buka [Firebase Console](https://console.firebase.google.com/) → pilih project **`winged-figure-wtpdm`**.
2. Masuk ke **Authentication → Settings → Authorized domains**.
3. Klik **Add domain** lalu masukkan hostname Vercel Anda (tanpa `https://`, contoh: `nama-proyek.vercel.app`) dan domain kustom jika ada.
4. Simpan perubahan, lalu muat ulang halaman dan coba login Google kembali.

