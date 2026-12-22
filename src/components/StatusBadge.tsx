import {
  CheckCircle2,
  Clock,
  Hourglass,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import type { CohortStatus, PaymentStatus, RegistrationStatus } from '../types';
import {
  COHORT_STATUS_META,
  PAYMENT_STATUS_META,
  REGISTRATION_STATUS_META,
} from '../lib/validation';

export function RegistrationStatusText({ status }: { status: RegistrationStatus }) {
  const meta = REGISTRATION_STATUS_META[status];
  const Icon =
    status === 'terverifikasi'
      ? CheckCircle2
      : status === 'menunggu_pembayaran'
        ? Clock
        : status === 'menunggu_verifikasi'
          ? Hourglass
          : status === 'ditolak'
            ? XCircle
            : MinusCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function PaymentStatusText({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
      {meta.label}
    </span>
  );
}

export function CohortStatusText({ status }: { status: CohortStatus }) {
  const meta = COHORT_STATUS_META[status];
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
      {meta.label}
    </span>
  );
}
