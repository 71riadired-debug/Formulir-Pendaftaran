/**
 * Vercel Serverless Function Proxy untuk Google Apps Script Web App.
 * Membaca process.env.APPS_SCRIPT_URL sehingga URL deployment tidak diekspos ke bundle klien
 * dan menghindari kendala CORS preflight di browser produksi.
 */

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => {
    json: (body: unknown) => void;
    end: () => void;
  };
}

const GAS_URL_PATTERN =
  /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_\-]+\/exec$/;

const ALLOWED_GET_ACTIONS = new Set([
  'ping',
  'getCatalog',
  'getRegistrations',
  'getAuditLogs',
]);

const ALLOWED_POST_ACTIONS = new Set([
  'setupDatabase',
  'seedCatalog',
  'saveCourse',
  'deleteCourse',
  'saveCohort',
  'deleteCohort',
  'createRegistration',
  'submitPaymentProof',
  'cancelRegistration',
  'adminUpdateRegistration',
  'deleteRegistration',
  'saveConfig',
]);

function pickSingle(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return String(val[0] || '');
  return String(val || '');
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  const gasUrl = String(process.env.APPS_SCRIPT_URL || '').trim();
  if (!gasUrl || !GAS_URL_PATTERN.test(gasUrl)) {
    return res.status(503).json({
      ok: false,
      error:
        'Environment variable APPS_SCRIPT_URL belum diatur di Vercel atau format URL tidak valid.',
    });
  }

  try {
    if (req.method === 'GET') {
      const action = pickSingle(req.query?.action) || 'ping';
      if (!ALLOWED_GET_ACTIONS.has(action)) {
        return res.status(400).json({ ok: false, error: 'Aksi GET tidak diizinkan.' });
      }
      const params = new URLSearchParams();
      if (req.query) {
        for (const [k, v] of Object.entries(req.query)) {
          if (k === 'target') continue;
          const strVal = pickSingle(v);
          if (strVal) params.set(k, strVal);
        }
      }
      const sep = gasUrl.includes('?') ? '&' : '?';
      const upstream = await fetch(`${gasUrl}${sep}${params.toString()}`, {
        method: 'GET',
        redirect: 'follow',
      });
      const text = await upstream.text();
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        return res.status(502).json({
          ok: false,
          error: 'Respons Google Apps Script bukan JSON valid. Pastikan akses Web app diatur ke "Anyone".',
        });
      }
      return res.status(upstream.ok ? 200 : 502).json(data);
    }

    if (req.method === 'POST') {
      const rawBody =
        typeof req.body === 'string'
          ? JSON.parse(req.body)
          : (req.body as Record<string, unknown> | undefined);
      if (!rawBody || typeof rawBody !== 'object') {
        return res.status(400).json({ ok: false, error: 'Body JSON tidak valid.' });
      }
      const action = String((rawBody as Record<string, unknown>).action || '');
      if (!ALLOWED_POST_ACTIONS.has(action)) {
        return res.status(400).json({ ok: false, error: 'Aksi POST tidak diizinkan.' });
      }

      const upstream = await fetch(gasUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(rawBody),
      });
      const text = await upstream.text();
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        return res.status(502).json({
          ok: false,
          error: 'Respons Google Apps Script bukan JSON valid.',
        });
      }
      return res.status(upstream.ok ? 200 : 502).json(data);
    }

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    return res.status(405).json({ ok: false, error: 'Metode HTTP tidak didukung.' });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal meneruskan permintaan ke Google Apps Script.',
    });
  }
}
