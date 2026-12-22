import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  RefreshCw,
  Table2,
} from 'lucide-react';
import { CODE_GS_CONTENT, GOOGLE_SHEET_SCHEMA } from '../lib/appsScriptTemplate';
import { downloadDatabaseExcelTemplate } from '../lib/excelTemplate';
import { escapeCsvCell } from '../lib/validation';
import {
  getEnvSheetsUrl,
  isValidAppsScriptUrl,
  pingSheetsBackend,
  VERCEL_PROXY_PATH,
  type DatabaseBackend,
  type SheetsPingResult,
} from '../services/sheetsService';

interface SheetsIntegrationViewProps {
  dbBackend: DatabaseBackend;
  sheetsUrl: string;
  onActivateSheets: (url: string) => Promise<void>;
  onSwitchToFirestore: () => void;
  onSeedSheets: () => Promise<void>;
  seeding: boolean;
}

const SETUP_STEPS = [
  {
    step: '01',
    title: 'Buat Google Sheet Baru',
    detail:
      'Buka Google Drive lalu buat file Spreadsheet baru, misalnya "Database LokaKomputer".',
  },
  {
    step: '02',
    title: 'Tempel Kode Google Apps Script',
    detail:
      'Di Google Sheet, klik Ekstensi → Apps Script. Hapus kode awal lalu salin dan tempel isi Code.gs di bawah ini.',
  },
  {
    step: '03',
    title: 'Jalankan setupDatabase()',
    detail:
      'Pilih fungsi setupDatabase pada toolbar atas lalu klik Jalankan satu kali untuk membuat 5 tab otomatis. Opsional: atur ADMIN_EMAIL di Project Settings → Script Properties.',
  },
  {
    step: '04',
    title: 'Deploy sebagai Web App',
    detail:
      'Klik Deploy → New deployment → jenis "Web app", Execute as: Me, Who has access: Anyone. Salin URL berakhiran /exec lalu tempel pada kolom koneksi di atas.',
  },
];

export function SheetsIntegrationView({
  dbBackend,
  sheetsUrl,
  onActivateSheets,
  onSwitchToFirestore,
  onSeedSheets,
  seeding,
}: SheetsIntegrationViewProps) {
  const [urlInput, setUrlInput] = useState(sheetsUrl);
  const [testing, setTesting] = useState(false);
  const [activating, setActivating] = useState(false);
  const [pingResult, setPingResult] = useState<SheetsPingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTabIdx, setActiveTabIdx] = useState(0);

  const handleTest = async () => {
    setError(null);
    setPingResult(null);
    const trimmed = urlInput.trim();
    if (!isValidAppsScriptUrl(trimmed)) {
      setError(
        'URL harus berformat https://script.google.com/macros/s/.../exec dari deployment Web app.'
      );
      return;
    }
    setTesting(true);
    try {
      const result = await pingSheetsBackend(trimmed);
      setPingResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi Web app.');
    } finally {
      setTesting(false);
    }
  };

  const handleActivate = async () => {
    setError(null);
    const trimmed = urlInput.trim();
    if (!isValidAppsScriptUrl(trimmed)) {
      setError('Masukkan URL Web app Google Apps Script (.../exec) yang valid.');
      return;
    }
    setActivating(true);
    try {
      const result = await pingSheetsBackend(trimmed);
      setPingResult(result);
      await onActivateSheets(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktifkan database Google Sheet.');
    } finally {
      setActivating(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS_CONTENT);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setError('Tidak dapat menyalin otomatis. Silakan gunakan tombol Unduh Code.gs.');
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([CODE_GS_CONTENT], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsvTemplate = (tabName: string, columns: string[], sampleRow: string[]) => {
    const csv = [columns, sampleRow].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tabName}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const selectedTab = GOOGLE_SHEET_SCHEMA[activeTabIdx] || GOOGLE_SHEET_SCHEMA[0];

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-medium text-blue-700">Integrasi Database Eksternal</p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight">
            Google Sheets & Google Apps Script
          </h1>
          <p className="text-sm lg:text-[15px] text-slate-600 leading-relaxed">
            Unduh template Excel (.xlsx) siap pakai untuk diunggah ke Google Sheets, lalu hubungkan melalui deployment Web app Google Apps Script (<span className="font-mono text-xs text-slate-800">Code.gs</span>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => downloadDatabaseExcelTemplate(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Template Kosong (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => downloadDatabaseExcelTemplate(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Template Excel (.xlsx)
          </button>
        </div>
      </section>

      {/* Connection Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="text-xs text-slate-500">Sumber Database Aktif</div>
            <div className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-700" aria-hidden="true" />
              {dbBackend === 'sheets'
                ? 'Google Sheet + Apps Script Web App'
                : 'Firebase Firestore (Default)'}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {dbBackend === 'sheets' && (
              <>
                <button
                  type="button"
                  onClick={() => void onSeedSheets()}
                  disabled={seeding}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {seeding ? 'Mengisi Sheet…' : 'Isi Data Awal ke Sheet'}
                </button>
                <button
                  type="button"
                  onClick={onSwitchToFirestore}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  Gunakan Firestore
                </button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="gas-webapp-url"
            className="block text-xs font-medium text-slate-700"
          >
            URL Web App Google Apps Script
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="gas-webapp-url"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="flex-1 px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <button
              type="button"
              onClick={() => void handleTest()}
              disabled={testing || activating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              {testing ? 'Menguji…' : 'Uji Koneksi'}
            </button>
            <button
              type="button"
              onClick={() => void handleActivate()}
              disabled={activating || testing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activating ? 'Menghubungkan…' : 'Aktifkan Google Sheet'}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {getEnvSheetsUrl()
                ? 'Variabel VITE_APPS_SCRIPT_URL terdeteksi dari konfigurasi environment.'
                : 'Masukkan URL Web app (.../exec) atau gunakan proxy serverless Vercel (/api/sheets).'}
            </p>
            <button
              type="button"
              onClick={() => setUrlInput(VERCEL_PROXY_PATH)}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Gunakan Proxy Vercel (/api/sheets)
            </button>
          </div>
        </div>

        {error && (
          <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
            {error}
          </div>
        )}

        {pingResult && pingResult.ok && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-1.5 text-xs text-emerald-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              Koneksi ke Google Sheet berhasil ({pingResult.spreadsheetName || 'Spreadsheet'})
            </div>
            <div className="text-emerald-800">
              Versi skrip: <span className="font-mono">{pingResult.version}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Tab terdeteksi: <span className="font-mono">{(pingResult.sheets || []).join(', ') || '-'}</span>
            </div>
            {pingResult.missingSheets && pingResult.missingSheets.length > 0 && (
              <div className="text-amber-800 font-medium pt-1">
                Tab belum dibuat: {pingResult.missingSheets.join(', ')}. Jalankan fungsi{' '}
                <span className="font-mono">setupDatabase()</span> di Apps Script atau klik{' '}
                <span className="font-semibold">Isi Data Awal ke Sheet</span>.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Vercel Deployment Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Siap Deploy ke Vercel
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Repositori telah dilengkapi <span className="font-mono text-slate-800">vercel.json</span>, proxy serverless <span className="font-mono text-slate-800">api/sheets.ts</span> (<span className="font-mono text-slate-800">/api/sheets</span>), serta panduan lengkap di <span className="font-mono text-slate-800">VERCEL_DEPLOY.md</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-1">
            <div className="text-xs font-semibold text-slate-900">1. Import ke Vercel</div>
            <p className="text-xs text-slate-600">
              Hubungkan repositori GitHub ke Vercel dengan preset Vite (<span className="font-mono">npm run build</span> → <span className="font-mono">dist</span>).
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-1">
            <div className="text-xs font-semibold text-slate-900">2. Environment Variable</div>
            <p className="text-xs text-slate-600">
              Tambahkan <span className="font-mono">APPS_SCRIPT_URL</span> (untuk proxy <span className="font-mono">/api/sheets</span>) atau <span className="font-mono">VITE_APPS_SCRIPT_URL</span> (koneksi langsung).
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-1">
            <div className="text-xs font-semibold text-slate-900">3. Deploy & Aktifkan</div>
            <p className="text-xs text-slate-600">
              Setelah build selesai, tekan <strong>Uji Koneksi</strong> lalu <strong>Aktifkan Google Sheet</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Setup Steps */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {SETUP_STEPS.map((item) => (
          <div
            key={item.step}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
          >
            <div className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
              {item.step}
            </div>
            <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
          </div>
        ))}
      </section>

      {/* 5-Tab Google Sheet Schema */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <Table2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-base font-semibold">Struktur 5 Tab Google Sheet</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh tab dan baris header ini dibuat otomatis saat menjalankan{' '}
              <span className="font-mono text-slate-700">setupDatabase()</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleDownloadCsvTemplate(
                selectedTab.tabName,
                selectedTab.columns,
                selectedTab.sampleRow
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Template {selectedTab.tabName}.csv
          </button>
        </div>

        <div className="px-6 pt-4 pb-2 flex items-center gap-1 overflow-x-auto border-b border-slate-100">
          {GOOGLE_SHEET_SCHEMA.map((tab, idx) => (
            <button
              key={tab.tabName}
              type="button"
              onClick={() => setActiveTabIdx(idx)}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                idx === activeTabIdx
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.tabName}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">{selectedTab.purpose}</p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-medium w-12">#</th>
                  <th className="py-2.5 px-4 font-medium">Nama Kolom (Baris 1)</th>
                  <th className="py-2.5 px-4 font-medium">Contoh Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedTab.columns.map((col, idx) => (
                  <tr key={col}>
                    <td className="py-2 px-4 font-mono text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-4 font-mono text-slate-900 font-medium">{col}</td>
                    <td className="py-2 px-4 text-slate-600 truncate max-w-md">
                      {selectedTab.sampleRow[idx] || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Code.gs Preview & Copy/Download */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Kode Backend: <span className="font-mono">google-apps-script/Code.gs</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dilengkapi penguncian <span className="font-mono">LockService</span>, sanitasi formula injection, validasi email admin via Script Properties, dan dukungan penuh CRUD.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://script.google.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              Buka Apps Script
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Tersalin' : 'Salin Kode'}
            </button>
            <button
              type="button"
              onClick={handleDownloadCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Code.gs
            </button>
          </div>
        </div>

        <pre className="p-6 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto max-h-[420px] overflow-y-auto">
          {CODE_GS_CONTENT}
        </pre>
      </section>
    </div>
  );
}
