import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Database,
  FileCheck2,
  KeyRound,
  Layers,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

interface FlowStage {
  step: string;
  title: string;
  actor: string;
  output: string;
  statusAfter: string;
  detail: string;
  validations: string[];
}

const FLOW_STAGES: FlowStage[] = [
  {
    step: '01',
    title: 'Perencanaan Program & Kuota',
    actor: 'Administrator',
    output: 'Dokumen Kursus & Gelombang',
    statusAfter: 'dibuka',
    detail:
      'Admin mendefinisikan katalog program kursus (kode unik, level, jumlah pertemuan, biaya) serta membuka gelombang jadwal beserta instruktur dan kapasitas maksimum.',
    validations: [
      'Kode program mengikuti format huruf kapital & angka (contoh: WEB-201).',
      'Setiap gelombang wajib terhubung ke ID program kursus yang valid.',
      'Kapasitas kelas dibatasi 1–500 peserta dan tidak boleh di bawah jumlah terdaftar.',
    ],
  },
  {
    step: '02',
    title: 'Eksplorasi & Pemilihan Jadwal',
    actor: 'Calon Peserta',
    output: 'Pilihan Program & Gelombang',
    statusAfter: 'draft_form',
    detail:
      'Calon peserta melihat daftar kursus publik, membandingkan silabus, moda belajar (Online Live / Tatap Muka / Hybrid), dan memeriksa sisa kuota kursi.',
    validations: [
      'Akses katalog bersifat publik tanpa kewajiban login.',
      'Tombol pendaftaran otomatis terkunci jika gelombang penuh atau ditutup.',
    ],
  },
  {
    step: '03',
    title: 'Pengiriman Formulir Registrasi',
    actor: 'Peserta Terautentikasi',
    output: 'Kode Registrasi Unik (LK-...)',
    statusAfter: 'menunggu_pembayaran',
    detail:
      'Peserta masuk menggunakan akun Google terverifikasi, mengisi identitas kontak, pendidikan terakhir, kota domisili, dan mengirim pendaftaran ke database.',
    validations: [
      'Sistem memvalidasi format email, nomor telepon, dan keberadaan kursus/gelombang.',
      'Status awal dikunci pada menunggu_pembayaran & belum_bayar (tidak dapat dimanipulasi klien).',
      'Timestamp pencatatan menggunakan server timestamp resmi.',
    ],
  },
  {
    step: '04',
    title: 'Konfirmasi Pembayaran',
    actor: 'Peserta Terautentikasi',
    output: 'Referensi Pembayaran',
    statusAfter: 'menunggu_verifikasi',
    detail:
      'Peserta melakukan pembayaran ke rekening resmi lembaga sesuai nominal biaya kursus, lalu menginput metode dan nomor referensi transaksi melalui menu Data Pendaftar.',
    validations: [
      'Metode pembayaran diizinkan: Transfer Bank, Virtual Account, atau QRIS.',
      'Nomor referensi minimal 3 karakter dan status beralih ke menunggu_verifikasi.',
    ],
  },
  {
    step: '05',
    title: 'Verifikasi & Penempatan Kelas',
    actor: 'Administrator',
    output: 'Status Lunas / Catatan Admin',
    statusAfter: 'terverifikasi',
    detail:
      'Admin memeriksa kecocokan referensi pembayaran, menetapkan status akhir (Terverifikasi, Daftar Tunggu, atau Ditolak), memindahkan gelombang jika diperlukan, dan menambah catatan verifikasi.',
    validations: [
      'Seluruh keputusan admin tercatat permanen pada koleksi auditLogs.',
      'Peserta tidak dapat mengubah status pendaftaran setelah mencapai status final.',
    ],
  },
  {
    step: '06',
    title: 'Rekapitulasi & Ekspor Data',
    actor: 'Administrator',
    output: 'Laporan CSV & Audit Trail',
    statusAfter: 'pelaporan',
    detail:
      'Data pendaftar dapat difilter per status maupun program kursus, kemudian diekspor ke format CSV untuk kebutuhan absensi kelas, keuangan, dan sertifikat.',
    validations: [
      'Ekspor CSV menggunakan escaping karakter untuk kompatibilitas Excel/Sheets.',
      'Data pribadi (email, telepon) diisolasi hanya untuk pemilik data dan admin.',
    ],
  },
];

interface EntityNode {
  id: string;
  collection: string;
  title: string;
  cardinality: string;
  access: string;
  description: string;
  fields: { name: string; type: string; key?: 'PK' | 'FK' | 'PII' }[];
}

const ENTITIES: EntityNode[] = [
  {
    id: 'courses',
    collection: '/courses/{courseId}',
    title: 'Program Kursus',
    cardinality: '1 : N ke Gelombang',
    access: 'Baca: Publik · Tulis: Admin',
    description: 'Master katalog kursus komputer beserta tarif, level, durasi, dan ringkasan silabus.',
    fields: [
      { name: 'courseId', type: 'string', key: 'PK' },
      { name: 'code', type: 'string (A-Z0-9-)' },
      { name: 'title', type: 'string (3–120)' },
      { name: 'category / level', type: 'enum' },
      { name: 'feeIdr', type: 'number' },
      { name: 'isActive', type: 'boolean' },
    ],
  },
  {
    id: 'cohorts',
    collection: '/cohorts/{cohortId}',
    title: 'Gelombang & Jadwal',
    cardinality: 'N : 1 ke Program',
    access: 'Baca: Publik · Tulis: Admin',
    description: 'Sesi pelaksanaan kelas spesifik dengan tanggal mulai, instruktur, lokasi, dan kontrol kuota.',
    fields: [
      { name: 'cohortId', type: 'string', key: 'PK' },
      { name: 'courseId', type: 'string', key: 'FK' },
      { name: 'batchName', type: 'string' },
      { name: 'mode', type: 'Online Live | Tatap Muka | Hybrid' },
      { name: 'capacity / enrolledCount', type: 'number' },
      { name: 'status', type: 'dibuka | penuh | ditutup' },
    ],
  },
  {
    id: 'registrations',
    collection: '/registrations/{id}',
    title: 'Pendaftaran Peserta',
    cardinality: 'N : 1 ke Gelombang & User',
    access: 'Baca/Tulis: Pemilik & Admin',
    description: 'Transaksi inti pendaftaran peserta yang mengikat identitas pemohon, pilihan kelas, dan bukti bayar.',
    fields: [
      { name: 'registrationId', type: 'string', key: 'PK' },
      { name: 'applicantUid', type: 'string', key: 'FK' },
      { name: 'courseId / cohortId', type: 'string', key: 'FK' },
      { name: 'fullName / email / phone', type: 'string', key: 'PII' },
      { name: 'status', type: 'enum lifecycle' },
      { name: 'paymentStatus / paymentRef', type: 'enum / string' },
    ],
  },
  {
    id: 'users',
    collection: '/users/{userId}',
    title: 'Profil Pengguna',
    cardinality: '1 : N ke Pendaftaran',
    access: 'Baca/Tulis: Pemilik & Admin',
    description: 'Profil dasar hasil autentikasi Google. Dipisahkan dari tabel hak akses admin.',
    fields: [
      { name: 'uid', type: 'string', key: 'PK' },
      { name: 'displayName', type: 'string' },
      { name: 'email', type: 'string', key: 'PII' },
      { name: 'photoURL', type: 'string (opsional)' },
      { name: 'lastLoginAt', type: 'timestamp' },
    ],
  },
  {
    id: 'config',
    collection: '/registrationConfig/default',
    title: 'Konfigurasi Periode',
    cardinality: 'Singleton (1 Dokumen)',
    access: 'Baca: Publik · Tulis: Admin',
    description: 'Menyimpan identitas lembaga, periode aktif, nomor rekening resmi, dan saklar buka/tutup pendaftaran.',
    fields: [
      { name: 'institutionName', type: 'string' },
      { name: 'academicYear', type: 'string' },
      { name: 'bankName / Account', type: 'string' },
      { name: 'contactWhatsapp', type: 'string' },
      { name: 'registrationOpen', type: 'boolean' },
    ],
  },
  {
    id: 'auditLogs',
    collection: '/auditLogs/{logId}',
    title: 'Log Aktivitas Admin',
    cardinality: 'Append-Only (Immutable)',
    access: 'Baca/Tambah: Admin',
    description: 'Jejak audit permanen setiap verifikasi peserta, perubahan kursus, dan pembaruan jadwal.',
    fields: [
      { name: 'logId', type: 'string', key: 'PK' },
      { name: 'actorUid / actorEmail', type: 'string' },
      { name: 'action', type: 'string' },
      { name: 'targetType / targetId', type: 'enum / string' },
      { name: 'summary', type: 'string' },
      { name: 'createdAt', type: 'timestamp' },
    ],
  },
];

const RBAC_ROWS = [
  { capability: 'Melihat katalog program & jadwal kelas', public: true, student: true, admin: true },
  { capability: 'Melihat konfigurasi rekening & periode', public: true, student: true, admin: true },
  { capability: 'Mengirim formulir pendaftaran online', public: false, student: true, admin: true },
  { capability: 'Mengirim bukti bayar / batal milik sendiri', public: false, student: true, admin: true },
  { capability: 'Melihat & memverifikasi seluruh pendaftar', public: false, student: false, admin: true },
  { capability: 'Tambah / edit / hapus kursus & gelombang', public: false, student: false, admin: true },
  { capability: 'Ekspor CSV & membaca log audit admin', public: false, student: false, admin: true },
  { capability: 'Mengubah informasi rekening & status buka', public: false, student: false, admin: true },
];

export function StructureView() {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [selectedEntityId, setSelectedEntityId] = useState<string>('registrations');

  const activeStage = FLOW_STAGES[activeStageIdx];
  const selectedEntity = ENTITIES.find((e) => e.id === selectedEntityId) || ENTITIES[0];

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-blue-700">Arsitektur Sistem & Tata Kelola</p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
          Struktur Manajemen Pendaftaran Online
        </h1>
        <p className="text-sm lg:text-[15px] text-slate-600 leading-relaxed">
          Rancangan lengkap alur operasional pendaftaran dari perencanaan kelas hingga pelaporan, skema relasi data Firestore, siklus status, dan pembagian hak akses pengguna.
        </p>
      </section>

      {/* Section 1: End-to-End Operational Flow */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 text-slate-900">
            <Layers className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-semibold">01. Alur Operasional Pendaftaran (6 Tahap)</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pilih setiap tahap untuk meninjau aktor penanggung jawab, keluaran data, dan aturan validasinya.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 divide-y divide-slate-100 border-b lg:border-b-0 lg:border-r border-slate-100">
            {FLOW_STAGES.map((stage, idx) => {
              const isActive = idx === activeStageIdx;
              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => setActiveStageIdx(idx)}
                  className={`w-full text-left px-6 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums mt-0.5 ${
                        isActive ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      {stage.step}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          isActive ? 'text-blue-900' : 'text-slate-900'
                        }`}
                      >
                        {stage.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{stage.actor}</div>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 p-6 lg:p-8 space-y-6 bg-slate-50/40">
            <div className="space-y-2">
              <div className="text-xs text-slate-500 font-medium">
                Tahap {activeStage.step} · Aktor: {activeStage.actor}
              </div>
              <h3 className="text-xl font-semibold text-slate-900">{activeStage.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{activeStage.detail}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200/80">
              <div>
                <div className="text-xs text-slate-500 mb-1">Keluaran Utama</div>
                <div className="text-sm font-medium text-slate-900 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  {activeStage.output}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Transisi Status</div>
                <div className="font-mono text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded inline-block">
                  {activeStage.statusAfter}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">Aturan & Validasi Sistem</div>
              <ul className="space-y-2">
                {activeStage.validations.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Data Hierarchy & ERD */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Database className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <h2 className="text-base font-semibold">02. Struktur Entitas Data & Relasi Database</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ENTITIES.map((entity) => {
            const isSelected = entity.id === selectedEntity.id;
            return (
              <button
                key={entity.id}
                type="button"
                onClick={() => setSelectedEntityId(entity.id)}
                className={`text-left bg-white rounded-xl p-5 border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 ring-1 ring-blue-600/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="font-mono text-[11px] text-blue-700 mb-1.5">
                  {entity.collection}
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{entity.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {entity.description}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{entity.cardinality}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Entity Schema Inspector */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="font-mono text-xs text-blue-700">{selectedEntity.collection}</div>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                Rincian Atribut: {selectedEntity.title}
              </h3>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              {selectedEntity.access}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6">Nama Field</th>
                  <th className="py-2.5 px-4">Tipe / Batasan</th>
                  <th className="py-2.5 px-6">Klasifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedEntity.fields.map((field) => (
                  <tr key={field.name}>
                    <td className="py-2.5 px-6 font-mono text-xs text-slate-900">{field.name}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600">{field.type}</td>
                    <td className="py-2.5 px-6 text-xs text-slate-600">
                      {field.key === 'PK'
                        ? 'Primary Key'
                        : field.key === 'FK'
                          ? 'Foreign Key (Relasi)'
                          : field.key === 'PII'
                            ? 'Data Pribadi Terlindungi'
                            : 'Atribut Domain'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Status Lifecycle */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-slate-900">
          <UserCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <h2 className="text-base font-semibold">03. Siklus Status Pendaftaran</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {[
            {
              title: 'Menunggu Pembayaran',
              sub: 'Form terkirim, menunggu transfer & kode referensi.',
              tone: 'border-amber-200 bg-amber-50/50 text-amber-900',
            },
            {
              title: 'Menunggu Verifikasi',
              sub: 'Peserta mengirim bukti, menunggu tinjauan admin.',
              tone: 'border-sky-200 bg-sky-50/50 text-sky-900',
            },
            {
              title: 'Terverifikasi (Final)',
              sub: 'Pembayaran lunas & resmi masuk gelombang kelas.',
              tone: 'border-emerald-200 bg-emerald-50/50 text-emerald-900',
            },
            {
              title: 'Daftar Tunggu',
              sub: 'Alternatif sementara bila kuota kelas penuh.',
              tone: 'border-slate-200 bg-slate-50 text-slate-800',
            },
            {
              title: 'Ditolak / Dibatalkan',
              sub: 'Status akhir terkunci dari edit mandiri peserta.',
              tone: 'border-rose-200 bg-rose-50/50 text-rose-900',
            },
          ].map((node) => (
            <div key={node.title} className={`border rounded-lg p-4 space-y-1.5 ${node.tone}`}>
              <div className="text-xs font-semibold">{node.title}</div>
              <p className="text-xs opacity-85 leading-relaxed">{node.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: RBAC Permission Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-slate-900">
            <ShieldCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-semibold">04. Matriks Hak Akses (RBAC)</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Seluruh batasan akses diterapkan langsung pada aturan keamanan server Firestore, bukan hanya di tampilan antarmuka.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Hak Akses / Operasi</th>
                <th className="py-3 px-4 text-center">Pengunjung</th>
                <th className="py-3 px-4 text-center">Peserta</th>
                <th className="py-3 px-6 text-center">Administrator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RBAC_ROWS.map((row) => (
                <tr key={row.capability} className="hover:bg-slate-50/70">
                  <td className="py-3 px-6 text-slate-800">{row.capability}</td>
                  <td className="py-3 px-4 text-center text-xs">
                    {row.public ? (
                      <span className="text-emerald-700 font-medium">Diizinkan</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center text-xs">
                    {row.student ? (
                      <span className="text-emerald-700 font-medium">Diizinkan</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-6 text-center text-xs">
                    {row.admin ? (
                      <span className="text-blue-700 font-medium">Diizinkan</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Google Sheets & Apps Script Architecture */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            05. Pemetaan Arsitektur Google Sheet & Apps Script
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Seluruh entitas di atas telah dipetakan 1:1 ke 5 tab Google Sheet (<span className="font-mono text-slate-800">Courses</span>, <span className="font-mono text-slate-800">Cohorts</span>, <span className="font-mono text-slate-800">Registrations</span>, <span className="font-mono text-slate-800">Config</span>, <span className="font-mono text-slate-800">AuditLogs</span>) yang diakses melalui endpoint Web App <span className="font-mono text-slate-800">Code.gs</span>. Buka menu <strong>Sheet & Apps Script</strong> untuk menyalin kode, menguji koneksi, dan mengaktifkan database Google Sheet.
          </p>
        </div>
      </section>
    </div>
  );
}
