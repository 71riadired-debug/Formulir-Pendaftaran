import { isSafeLogoUrl } from '../components/SchoolLogo';
import { COURSE_IMAGE_MAP } from './seedData';
import type { Course } from '../types';

export interface CourseThumbnailPreset {
  id: string;
  label: string;
  url: string;
}

export const COURSE_THUMBNAIL_PRESETS: CourseThumbnailPreset[] = [
  {
    id: 'office',
    label: 'Perkantoran',
    url: '/src/assets/images/course_office_admin_1797953258815.jpg',
  },
  {
    id: 'web',
    label: 'Pemrograman',
    url: '/src/assets/images/course_web_dev_1797953258438.jpg',
  },
  {
    id: 'design',
    label: 'Desain Grafis',
    url: '/src/assets/images/course_graphic_design_1797953260472.jpg',
  },
  {
    id: 'data',
    label: 'Data & Analitik',
    url: '/src/assets/images/course_data_analytics_1797953260593.jpg',
  },
];

const STORAGE_KEY_THUMBS = 'lokakomputer_course_thumbnails_v1';

function readMap(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_THUMBS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, string>;
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, string>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_THUMBS, JSON.stringify(map));
  } catch {
    // Abaikan jika kapasitas localStorage penuh
  }
}

export function getCourseLocalThumbnail(courseCode: string): string | null {
  const key = (courseCode || '').trim().toUpperCase();
  if (!key) return null;
  const val = readMap()[key];
  return typeof val === 'string' && isSafeLogoUrl(val) ? val : null;
}

export function saveCourseLocalThumbnail(courseCode: string, dataUrl: string): void {
  const key = (courseCode || '').trim().toUpperCase();
  if (!key || !isSafeLogoUrl(dataUrl)) return;
  const map = readMap();
  map[key] = dataUrl;
  writeMap(map);
}

export function removeCourseLocalThumbnail(courseCode: string): void {
  const key = (courseCode || '').trim().toUpperCase();
  if (!key) return;
  const map = readMap();
  if (key in map) {
    delete map[key];
    writeMap(map);
  }
}

export function resolveCourseThumbnail(course: Pick<Course, 'code' | 'category' | 'imageUrl'>): string {
  const local = getCourseLocalThumbnail(course.code);
  if (local) return local;
  if (course.imageUrl && isSafeLogoUrl(course.imageUrl)) return course.imageUrl;
  return COURSE_IMAGE_MAP[course.category] || '';
}

export function compressImageFileToDataUrl(file: File, maxWidth = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('File gambar kosong.'));
        return;
      }
      // SVG can be returned directly if safe & small
      if (file.type === 'image/svg+xml') {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
