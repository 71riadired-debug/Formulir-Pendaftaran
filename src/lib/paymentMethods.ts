import { isSafeLogoUrl } from '../components/SchoolLogo';
import type { PaymentMethod, RegistrationConfig } from '../types';

export type PaymentCategory = Exclude<PaymentMethod, ''>;

export interface PaymentChannel {
  id: string;
  category: PaymentCategory;
  name: string;
  provider: string;
  accountNumber: string;
  accountHolder: string;
  instructions: string;
  qrisImageUrl?: string;
  isActive: boolean;
  isPrimary?: boolean;
}

const STORAGE_KEY_CHANNELS = 'lokakomputer_payment_channels_v1';

export function buildDefaultPaymentChannels(
  config: RegistrationConfig | null,
  institutionName: string
): PaymentChannel[] {
  const bankName = config?.bankName || 'Bank Mandiri';
  const accountNumber = config?.bankAccountNumber || '124-00-0987654-3';
  const accountHolder = config?.bankAccountHolder || `LKP ${institutionName} Nusantara`;

  return [
    {
      id: 'primary-bank',
      category: 'Transfer Bank',
      name: `Transfer ${bankName}`,
      provider: bankName,
      accountNumber,
      accountHolder,
      instructions:
        'Transfer sesuai nominal total biaya kursus melalui ATM, m-Banking, atau Internet Banking. Simpan nomor referensi/struk untuk dikonfirmasi.',
      isActive: true,
      isPrimary: true,
    },
    {
      id: 'default-va-bca',
      category: 'Virtual Account',
      name: 'BCA Virtual Account',
      provider: 'Bank BCA',
      accountNumber: '88012-000-098765',
      accountHolder: accountHolder,
      instructions:
        'Pilih menu m-Transfer > BCA Virtual Account, masukkan nomor VA di atas, pastikan nama lembaga sesuai, lalu selesaikan pembayaran.',
      isActive: true,
    },
    {
      id: 'default-qris',
      category: 'QRIS',
      name: 'QRIS (Semua E-Wallet & Bank)',
      provider: 'GoPay / OVO / DANA / ShopeePay / m-Banking',
      accountNumber: 'ID10202700019283',
      accountHolder: accountHolder,
      instructions:
        'Scan kode QRIS melalui aplikasi e-wallet atau mobile banking Anda, masukkan nominal tepat sesuai biaya kursus, lalu simpan ID transaksi.',
      isActive: true,
    },
  ];
}

export function loadPaymentChannels(
  config: RegistrationConfig | null,
  institutionName: string
): PaymentChannel[] {
  const defaults = buildDefaultPaymentChannels(config, institutionName);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CHANNELS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return defaults;

    const valid: PaymentChannel[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Partial<PaymentChannel>;
      if (
        typeof c.id !== 'string' ||
        (c.category !== 'Transfer Bank' &&
          c.category !== 'Virtual Account' &&
          c.category !== 'QRIS') ||
        typeof c.name !== 'string' ||
        typeof c.provider !== 'string' ||
        typeof c.accountNumber !== 'string' ||
        typeof c.accountHolder !== 'string'
      ) {
        continue;
      }
      const qris =
        typeof c.qrisImageUrl === 'string' && isSafeLogoUrl(c.qrisImageUrl)
          ? c.qrisImageUrl
          : undefined;
      valid.push({
        id: c.id,
        category: c.category,
        name: c.name.slice(0, 80),
        provider: c.provider.slice(0, 80),
        accountNumber: c.accountNumber.slice(0, 60),
        accountHolder: c.accountHolder.slice(0, 120),
        instructions: typeof c.instructions === 'string' ? c.instructions.slice(0, 400) : '',
        qrisImageUrl: qris,
        isActive: c.isActive !== false,
        isPrimary: Boolean(c.isPrimary),
      });
    }

    if (valid.length === 0) return defaults;

    // Keep primary bank channel synced with authoritative registrationConfig when present
    if (config) {
      const idx = valid.findIndex((x) => x.isPrimary);
      if (idx >= 0) {
        valid[idx] = {
          ...valid[idx],
          name: `Transfer ${config.bankName}`,
          provider: config.bankName,
          accountNumber: config.bankAccountNumber,
          accountHolder: config.bankAccountHolder,
        };
      }
    }

    return valid;
  } catch {
    return defaults;
  }
}

export function savePaymentChannels(channels: PaymentChannel[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_CHANNELS, JSON.stringify(channels));
  } catch {
    // Abaikan jika kapasitas penyimpanan penuh
  }
}

export function resetPaymentChannels(
  config: RegistrationConfig | null,
  institutionName: string
): PaymentChannel[] {
  try {
    window.localStorage.removeItem(STORAGE_KEY_CHANNELS);
  } catch {
    // Abaikan
  }
  return buildDefaultPaymentChannels(config, institutionName);
}

export const PAYMENT_CATEGORIES: PaymentCategory[] = [
  'Transfer Bank',
  'Virtual Account',
  'QRIS',
];
