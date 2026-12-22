# Security Specification — LokaKomputer Registration Management

## 1. Data Invariants
1. Setiap `registrations/{id}` wajib mereferensikan `courses/{courseId}` dan `cohorts/{cohortId}` yang benar-benar ada (`exists()`).
2. Field identitas (`applicantUid`) pada pendaftaran harus sama dengan `request.auth.uid` saat pembuatan dan bersifat kekal (immutable) saat pembaruan.
3. Peserta baru tidak dapat menetapkan status selain `menunggu_pembayaran` dan `paymentStatus: 'belum_bayar'` saat registrasi dibuat.
4. Data pribadi (PII: `email`, `phone`, `fullName`, `city`) pada `registrations` dan `users` hanya dapat dibaca oleh pemilik dokumen atau administrator terverifikasi.
5. `admins/{uid}` tidak dapat ditulis oleh klien; admin utama di-bootstrap dengan verifikasi ketat `request.auth.token.email == '71riadi.red@gmail.com' && request.auth.token.email_verified == true`.
6. Semua timestamp (`createdAt`, `updatedAt`, `lastLoginAt`) wajib cocok dengan `request.time`.
7. Semua ID dokumen dan field string divalidasi ukuran maksimumnya untuk mencegah serangan Resource Poisoning.

## 2. Dirty Dozen Payloads (Harus Ditolak `PERMISSION_DENIED`)
1. **Identity Spoofing pada Registrasi**: Peserta A membuat registrasi dengan `applicantUid: "uid_peserta_B"`.
2. **Self-Verification Shortcut**: Peserta membuat registrasi langsung dengan `status: "terverifikasi"` dan `paymentStatus: "lunas"`.
3. **Shadow Field Injection**: Peserta menambahkan field `isApproved: true` atau `role: "admin"` pada dokumen pendaftaran atau profil user.
4. **Cross-User PII Read**: Peserta A memanggil `getDoc` atau `getDocs` tanpa filter pada registrasi milik Peserta B.
5. **Email Spoofing Admin**: Pengguna dengan email `71riadi.red@gmail.com` tetapi `email_verified: false` mencoba menulis `courses`.
6. **Orphan Registration**: Peserta mengirim `courseId: "kursus_fiktif"` yang tidak ada di `/courses`.
7. **Unauthorized Status Override**: Peserta mengubah status dari `menunggu_pembayaran` langsung menjadi `terverifikasi` lewat `updateDoc`.
8. **Terminal State Tampering**: Peserta membatalkan atau mengubah registrasi yang statusnya sudah `terverifikasi` atau `ditolak`.
9. **ID Poisoning**: Penyerang membuat dokumen dengan ID 200 karakter atau mengandung karakter ilegal `$`, `/`, spasi.
10. **Client Timestamp Forgery**: Peserta mengirim `createdAt: "2020-01-01T00:00:00Z"` alih-alih `serverTimestamp()`.
11. **Non-Admin Catalog Mutation**: Peserta biasa mencoba membuat atau menghapus dokumen di `/courses` atau `/cohorts`.
12. **Audit Log Forgery / Tampering**: Peserta biasa menulis `/auditLogs`, atau admin mencoba mengedit/menghapus log historis.

## 3. Verifikasi Rule Matrix
- `courses`, `cohorts`, `registrationConfig`: `get/list` publik (tanpa PII), `create/update/delete` khusus `isAdmin()`.
- `users`: `get` khusus pemilik atau admin, `list` khusus admin, `create/update` khusus pemilik (tanpa field `role`).
- `registrations`: `get/list` khusus admin atau pemilik (`existing().applicantUid == request.auth.uid`), `create` terverifikasi dengan `status == 'menunggu_pembayaran'`, `update` berbasis aksi (konfirmasi bayar / batal / verifikasi admin), `delete` khusus admin.
- `auditLogs`: `get/list/create` khusus admin, `update/delete` ditolak permanen.
- `admins`: `get` khusus pemilik atau admin, `list` khusus admin, semua write ditolak dari klien.
