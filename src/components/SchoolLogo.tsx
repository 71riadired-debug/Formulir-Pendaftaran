import { useEffect, useState } from 'react';

export const DEFAULT_SCHOOL_LOGO =
  '/src/assets/images/school_logo_emblem_1797955118455.jpg';

const STORAGE_KEY_LOGO = 'lokakomputer_school_logo';

export function getSavedSchoolLogo(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY_LOGO) || DEFAULT_SCHOOL_LOGO;
  } catch {
    return DEFAULT_SCHOOL_LOGO;
  }
}

export function saveSchoolLogo(dataUrl: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_LOGO, dataUrl);
  } catch {
    // Abaikan jika kapasitas localStorage penuh
  }
}

export function resetSchoolLogo(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY_LOGO);
  } catch {
    // Abaikan
  }
}

interface SchoolLogoProps {
  src?: string;
  alt?: string;
  className?: string;
}

export function SchoolLogo({
  src = DEFAULT_SCHOOL_LOGO,
  alt = 'Logo Sekolah',
  className = 'w-9 h-9',
}: SchoolLogoProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        aria-label={alt}
        className={`${className} rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0`}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M12 3L4 6v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V6l-8-3z" />
          <path d="M9 11h6M12 8v8" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain rounded-md bg-white shrink-0`}
    />
  );
}
