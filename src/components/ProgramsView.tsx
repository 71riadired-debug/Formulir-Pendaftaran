import React, { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Monitor, Pencil, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { isSafeLogoUrl } from './SchoolLogo';
import { CohortStatusText } from './StatusBadge';
import {
  compressImageFileToDataUrl,
  COURSE_THUMBNAIL_PRESETS,
  getCourseLocalThumbnail,
  removeCourseLocalThumbnail,
  resolveCourseThumbnail,
  saveCourseLocalThumbnail,
} from '../lib/courseThumbnails';
import {
  COHORT_MODES,
  COURSE_CATEGORIES,
  COURSE_LEVELS,
  formatDateId,
  formatRupiah,
} from '../lib/validation';
import { COURSE_IMAGE_MAP } from '../lib/seedData';
import type {
  Cohort,
  CohortMode,
  CohortStatus,
  Course,
  CourseCategory,
  CourseLevel,
} from '../types';
import type { CohortInput, CourseInput } from '../services/firestoreService';

interface ProgramsViewProps {
  courses: Course[];
  cohorts: Cohort[];
  isAdmin: boolean;
  loading: boolean;
  onSelectRegisterCohort: (courseId: string, cohortId: string) => void;
  onCreateCourse: (input: CourseInput) => Promise<void>;
  onUpdateCourse: (id: string, input: CourseInput) => Promise<void>;
  onDeleteCourse: (id: string, title: string) => Promise<void>;
  onCreateCohort: (input: CohortInput) => Promise<void>;
  onUpdateCohort: (id: string, input: CohortInput) => Promise<void>;
  onDeleteCohort: (id: string, batchName: string) => Promise<void>;
  onSeedCatalog: () => Promise<void>;
  seeding: boolean;
}

function CourseThumbnail({
  course,
  version,
  isAdmin,
  onQuickEditThumbnail,
}: {
  course: Course;
  version: number;
  isAdmin: boolean;
  onQuickEditThumbnail: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = useMemo(() => resolveCourseThumbnail(course), [course, version]);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  return (
    <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden group">
      {!src || imgFailed ? (
        <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-4 text-center">
          <Monitor className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
          <span className="text-xs font-medium text-slate-600 line-clamp-2">
            {course.title}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={course.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
      {isAdmin && (
        <button
          type="button"
          onClick={onQuickEditThumbnail}
          aria-label={`Ubah thumbnail ${course.title}`}
          className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-800 bg-white/95 hover:bg-white border border-slate-200/90 rounded-lg shadow-sm cursor-pointer transition-opacity sm:opacity-90 sm:group-hover:opacity-100"
        >
          <ImagePlus className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
          Thumbnail
        </button>
      )}
    </div>
  );
}

export function ProgramsView({
  courses,
  cohorts,
  isAdmin,
  loading,
  onSelectRegisterCohort,
  onCreateCourse,
  onUpdateCourse,
  onDeleteCourse,
  onCreateCohort,
  onUpdateCohort,
  onDeleteCohort,
  onSeedCatalog,
  seeding,
}: ProgramsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [cohortModalOpen, setCohortModalOpen] = useState(false);
  const [editingCohort, setEditingCohort] = useState<Cohort | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [thumbVersion, setThumbVersion] = useState(0);
  const [localThumbDraft, setLocalThumbDraft] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const [courseForm, setCourseForm] = useState<CourseInput>({
    code: '',
    title: '',
    category: 'Perkantoran',
    level: 'Pemula',
    durationWeeks: 6,
    sessionsCount: 12,
    feeIdr: 850000,
    description: '',
    syllabusSummary: '',
    imageUrl: COURSE_IMAGE_MAP.Perkantoran,
    isActive: true,
  });

  const [cohortForm, setCohortForm] = useState<CohortInput>({
    courseId: '',
    courseTitle: '',
    batchName: '',
    instructorName: '',
    mode: 'Online Live',
    scheduleText: '',
    startDate: '2027-02-01',
    endDate: '2027-03-15',
    capacity: 20,
    enrolledCount: 0,
    status: 'dibuka',
    meetingLocation: 'Zoom Live',
  });

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (!isAdmin && !c.isActive) return false;
      if (categoryFilter === 'all') return true;
      return c.category === categoryFilter;
    });
  }, [courses, categoryFilter, isAdmin]);

  const openNewCourse = () => {
    setEditingCourse(null);
    setFormError(null);
    setThumbError(null);
    setLocalThumbDraft(null);
    setPreviewFailed(false);
    setCourseForm({
      code: '',
      title: '',
      category: 'Perkantoran',
      level: 'Pemula',
      durationWeeks: 6,
      sessionsCount: 12,
      feeIdr: 850000,
      description: '',
      syllabusSummary: '',
      imageUrl: COURSE_IMAGE_MAP.Perkantoran,
      isActive: true,
    });
    setCourseModalOpen(true);
  };

  const openEditCourse = (c: Course) => {
    setEditingCourse(c);
    setFormError(null);
    setThumbError(null);
    setLocalThumbDraft(getCourseLocalThumbnail(c.code));
    setPreviewFailed(false);
    setCourseForm({
      code: c.code,
      title: c.title,
      category: c.category,
      level: c.level,
      durationWeeks: c.durationWeeks,
      sessionsCount: c.sessionsCount,
      feeIdr: c.feeIdr,
      description: c.description,
      syllabusSummary: c.syllabusSummary,
      imageUrl: c.imageUrl || COURSE_IMAGE_MAP[c.category] || '',
      isActive: c.isActive,
    });
    setCourseModalOpen(true);
  };

  const openNewCohort = (preselectedCourse?: Course) => {
    const first = preselectedCourse || courses[0];
    setEditingCohort(null);
    setFormError(null);
    setCohortForm({
      courseId: first?.id || '',
      courseTitle: first?.title || '',
      batchName: '',
      instructorName: '',
      mode: 'Online Live',
      scheduleText: 'Senin & Rabu · 19.00 – 21.00 WIB',
      startDate: '2027-02-01',
      endDate: '2027-03-15',
      capacity: 20,
      enrolledCount: 0,
      status: 'dibuka',
      meetingLocation: 'Zoom Live',
    });
    setCohortModalOpen(true);
  };

  const openEditCohort = (ch: Cohort) => {
    setEditingCohort(ch);
    setFormError(null);
    setCohortForm({
      courseId: ch.courseId,
      courseTitle: ch.courseTitle,
      batchName: ch.batchName,
      instructorName: ch.instructorName,
      mode: ch.mode,
      scheduleText: ch.scheduleText,
      startDate: ch.startDate,
      endDate: ch.endDate,
      capacity: ch.capacity,
      enrolledCount: ch.enrolledCount,
      status: ch.status,
      meetingLocation: ch.meetingLocation,
    });
    setCohortModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const code = courseForm.code.trim().toUpperCase();
    if (!/^[A-Z0-9\-]{2,24}$/.test(code)) {
      setFormError('Kode kursus hanya boleh huruf kapital, angka, dan tanda hubung (2–24 karakter).');
      return;
    }
    if (courseForm.title.trim().length < 3) {
      setFormError('Nama program minimal 3 karakter.');
      return;
    }
    if (courseForm.description.trim().length < 10) {
      setFormError('Deskripsi program minimal 10 karakter.');
      return;
    }
    if (courseForm.syllabusSummary.trim().length < 5) {
      setFormError('Ringkasan silabus minimal 5 karakter.');
      return;
    }
    const rawImg = (courseForm.imageUrl || '').trim();
    if (rawImg) {
      if (rawImg.length > 400) {
        setFormError(
          'URL thumbnail maksimal 400 karakter. Untuk gambar dari perangkat, gunakan tombol Unggah Gambar.'
        );
        return;
      }
      if (!isSafeLogoUrl(rawImg)) {
        setFormError('URL thumbnail harus diawali https:// atau http:// yang valid.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload: CourseInput = {
        ...courseForm,
        code,
        title: courseForm.title.trim(),
        imageUrl: rawImg || COURSE_IMAGE_MAP[courseForm.category] || '',
      };
      if (editingCourse) {
        await onUpdateCourse(editingCourse.id, payload);
        if (editingCourse.code.toUpperCase() !== code) {
          removeCourseLocalThumbnail(editingCourse.code);
        }
      } else {
        await onCreateCourse(payload);
      }
      if (localThumbDraft) {
        saveCourseLocalThumbnail(code, localThumbDraft);
      } else {
        removeCourseLocalThumbnail(code);
      }
      setThumbVersion((v) => v + 1);
      setCourseModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan program kursus.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const selected = courses.find((c) => c.id === cohortForm.courseId);
    if (!selected) {
      setFormError('Pilih program kursus terlebih dahulu.');
      return;
    }
    if (cohortForm.enrolledCount > cohortForm.capacity) {
      setFormError('Jumlah peserta terdaftar tidak boleh melebihi kapasitas kelas.');
      return;
    }
    setSaving(true);
    try {
      const payload: CohortInput = {
        ...cohortForm,
        courseTitle: selected.title,
      };
      if (editingCohort) {
        await onUpdateCohort(editingCohort.id, payload);
      } else {
        await onCreateCohort(payload);
      }
      setCohortModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan gelombang jadwal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Program Kursus & Jadwal Gelombang
          </h1>
          <p className="text-sm text-slate-600">
            Pilih program sesuai tingkat keahlian atau kelola kurikulum dan kuota kelas.
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2.5 shrink-0">
            {courses.length === 0 && (
              <button
                type="button"
                onClick={onSeedCatalog}
                disabled={seeding}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {seeding ? 'Memuat…' : 'Muat Data Awal'}
              </button>
            )}
            <button
              type="button"
              onClick={() => openNewCohort()}
              disabled={courses.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Gelombang Baru
            </button>
            <button
              type="button"
              onClick={openNewCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Program Baru
            </button>
          </div>
        )}
      </div>

      {/* Category Segmented Filter */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full w-fit">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Semua Bidang
        </button>
        {COURSE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Courses Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-900 mb-1">
            Belum ada program kursus pada kategori ini
          </p>
          <p className="text-xs text-slate-500">
            {isAdmin
              ? 'Klik "Program Baru" atau "Muat Data Awal" untuk menambahkan katalog kursus.'
              : 'Pilih kategori lain atau tunggu jadwal gelombang berikutnya.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCourses.map((course) => {
            const openBatch = cohorts.find(
              (c) =>
                c.courseId === course.id &&
                c.status === 'dibuka' &&
                c.capacity - c.enrolledCount > 0
            );
            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <CourseThumbnail
                  course={course}
                  version={thumbVersion}
                  isAdmin={isAdmin}
                  onQuickEditThumbnail={() => openEditCourse(course)}
                />
                <div className="p-6 flex flex-col flex-1 gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-slate-700">{course.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.level}</span>
                      {!course.isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-rose-700 font-medium">Nonaktif</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 leading-snug">
                      {course.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {course.description}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-100 pt-3">
                    <span className="font-medium text-slate-700">Silabus: </span>
                    {course.syllabusSummary}
                  </p>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">
                        {course.durationWeeks} Minggu · {course.sessionsCount} Pertemuan
                      </div>
                      <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                        {formatRupiah(course.feeIdr)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditCourse(course)}
                            aria-label={`Edit ${course.title}`}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Hapus program "${course.title}"?`)) {
                                void onDeleteCourse(course.id, course.title);
                              }
                            }}
                            aria-label={`Hapus ${course.title}`}
                            className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={!openBatch}
                        onClick={() => openBatch && onSelectRegisterCohort(course.id, openBatch.id)}
                        className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                      >
                        {openBatch ? 'Daftar Gelombang' : 'Jadwal Penuh'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cohorts Schedule Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daftar Gelombang & Jadwal Kelas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh sesi aktif beserta instruktur, moda pelaksanaan, dan sisa kuota kursi.
            </p>
          </div>
        </div>

        {cohorts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada gelombang kelas yang dijadwalkan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Gelombang & Program</th>
                  <th className="py-3 px-4">Instruktur</th>
                  <th className="py-3 px-4">Jadwal & Moda</th>
                  <th className="py-3 px-4">Mulai</th>
                  <th className="py-3 px-4 text-right">Kuota</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cohorts.map((ch) => {
                  const remaining = Math.max(0, ch.capacity - ch.enrolledCount);
                  return (
                    <tr key={ch.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-900">{ch.batchName}</div>
                        <div className="text-xs text-slate-500 truncate max-w-[230px]">
                          {ch.courseTitle}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {ch.instructorName}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs text-slate-800">{ch.scheduleText}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {ch.mode} · {ch.meetingLocation}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatDateId(ch.startDate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                        {ch.enrolledCount}/{ch.capacity}
                        <span className="block text-[11px] text-slate-400">
                          Sisa {remaining}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <CohortStatusText status={ch.status} />
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditCohort(ch)}
                                aria-label={`Edit ${ch.batchName}`}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Hapus gelombang "${ch.batchName}"?`)) {
                                    void onDeleteCohort(ch.id, ch.batchName);
                                  }
                                }}
                                aria-label={`Hapus ${ch.batchName}`}
                                className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={ch.status !== 'dibuka' || remaining === 0}
                            onClick={() => onSelectRegisterCohort(ch.courseId, ch.id)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:text-slate-400 disabled:hover:bg-transparent rounded-md cursor-pointer disabled:cursor-not-allowed"
                          >
                            Daftar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Course Modal (Admin) */}
      {courseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingCourse ? 'Edit Program Kursus' : 'Tambah Program Kursus'}
              </h2>
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode Program
                  </label>
                  <input
                    required
                    value={courseForm.code}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() })
                    }
                    placeholder="WEB-201"
                    maxLength={24}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Program
                  </label>
                  <input
                    required
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    placeholder="Pengembangan Web Modern"
                    maxLength={120}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
                  <select
                    value={courseForm.category}
                    onChange={(e) => {
                      const cat = e.target.value as CourseCategory;
                      setCourseForm((prev) => ({
                        ...prev,
                        category: cat,
                        imageUrl:
                          !prev.imageUrl || Object.values(COURSE_IMAGE_MAP).includes(prev.imageUrl)
                            ? COURSE_IMAGE_MAP[cat] || ''
                            : prev.imageUrl,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {COURSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tingkat</label>
                  <select
                    value={courseForm.level}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, level: e.target.value as CourseLevel })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {COURSE_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Durasi (Minggu)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={104}
                    required
                    value={courseForm.durationWeeks}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, durationWeeks: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jumlah Sesi
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    required
                    value={courseForm.sessionsCount}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, sessionsCount: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Biaya (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000000}
                    required
                    value={courseForm.feeIdr}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, feeIdr: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deskripsi Program
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={1200}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ringkasan Silabus
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={1000}
                  value={courseForm.syllabusSummary}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, syllabusSummary: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {/* Thumbnail Editor */}
              <div className="space-y-3 p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Thumbnail Mata Pelajaran
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Pilih gambar preset, tempel URL, atau unggah gambar dari perangkat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalThumbDraft(null);
                      setThumbError(null);
                      setPreviewFailed(false);
                      setCourseForm((prev) => ({
                        ...prev,
                        imageUrl: COURSE_IMAGE_MAP[prev.category] || '',
                      }));
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70 rounded-md cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>

                {thumbError && (
                  <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {thumbError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3.5 items-start">
                  {/* Live preview */}
                  <div className="w-full sm:w-40 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
                    {(() => {
                      const activePreview =
                        localThumbDraft || (courseForm.imageUrl || '').trim();
                      if (!activePreview || previewFailed) {
                        return (
                          <div className="text-center p-2">
                            <Monitor className="w-6 h-6 text-slate-300 mx-auto mb-1" />
                            <span className="text-[10px] text-slate-400">
                              Pratinjau Thumbnail
                            </span>
                          </div>
                        );
                      }
                      return (
                        <img
                          src={activePreview}
                          alt="Pratinjau thumbnail"
                          referrerPolicy="no-referrer"
                          onError={() => setPreviewFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      );
                    })()}
                  </div>

                  {/* Upload & URL controls */}
                  <div className="flex-1 w-full space-y-2.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Unggah Gambar
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            if (file.size > 2 * 1024 * 1024) {
                              setThumbError('Ukuran file gambar maksimal 2 MB.');
                              return;
                            }
                            try {
                              const compressed = await compressImageFileToDataUrl(file);
                              setThumbError(null);
                              setPreviewFailed(false);
                              setLocalThumbDraft(compressed);
                            } catch (err) {
                              setThumbError(
                                err instanceof Error
                                  ? err.message
                                  : 'Gagal memproses gambar.'
                              );
                            }
                          }}
                        />
                      </label>
                      {localThumbDraft && (
                        <button
                          type="button"
                          onClick={() => {
                            setLocalThumbDraft(null);
                            setPreviewFailed(false);
                          }}
                          className="text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                        >
                          Hapus Unggahan
                        </button>
                      )}
                    </div>

                    <div>
                      <input
                        type="url"
                        maxLength={400}
                        value={
                          localThumbDraft
                            ? ''
                            : (courseForm.imageUrl || '').startsWith('/src/assets/')
                              ? ''
                              : courseForm.imageUrl || ''
                        }
                        onChange={(e) => {
                          setLocalThumbDraft(null);
                          setThumbError(null);
                          setPreviewFailed(false);
                          setCourseForm({ ...courseForm, imageUrl: e.target.value });
                        }}
                        placeholder="Atau tempel URL gambar (https://...)"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        {localThumbDraft
                          ? 'Gambar unggahan siap disimpan di perangkat ini.'
                          : 'URL gambar & preset otomatis tersinkronisasi ke seluruh perangkat.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Preset gallery */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                  <div className="text-[11px] font-medium text-slate-600">
                    Pilih Cepat dari Galeri Preset
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {COURSE_THUMBNAIL_PRESETS.map((preset) => {
                      const isSelected =
                        !localThumbDraft && courseForm.imageUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setLocalThumbDraft(null);
                            setThumbError(null);
                            setPreviewFailed(false);
                            setCourseForm({ ...courseForm, imageUrl: preset.url });
                          }}
                          className={`group/preset rounded-lg overflow-hidden border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-blue-700 ring-2 ring-blue-600/20 bg-white'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                            <img
                              src={preset.url}
                              alt={preset.label}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="px-2 py-1 text-[10px] font-medium text-slate-700 truncate">
                            {preset.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={courseForm.isActive}
                  onChange={(e) => setCourseForm({ ...courseForm, isActive: e.target.checked })}
                  className="rounded border-slate-300 text-blue-700"
                />
                Tampilkan program secara aktif di katalog publik
              </label>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan…' : 'Simpan Program'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cohort Modal (Admin) */}
      {cohortModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingCohort ? 'Edit Gelombang Jadwal' : 'Tambah Gelombang Jadwal'}
              </h2>
              <button
                type="button"
                onClick={() => setCohortModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveCohort} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Program Kursus
                </label>
                <select
                  required
                  value={cohortForm.courseId}
                  onChange={(e) => {
                    const selected = courses.find((c) => c.id === e.target.value);
                    setCohortForm({
                      ...cohortForm,
                      courseId: e.target.value,
                      courseTitle: selected?.title || '',
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Gelombang
                  </label>
                  <input
                    required
                    maxLength={80}
                    placeholder="Gelombang 13 — Pagi"
                    value={cohortForm.batchName}
                    onChange={(e) => setCohortForm({ ...cohortForm, batchName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Instruktur
                  </label>
                  <input
                    required
                    maxLength={100}
                    placeholder="Rendra Pratama, S.Kom"
                    value={cohortForm.instructorName}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, instructorName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Moda Kelas</label>
                  <select
                    value={cohortForm.mode}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, mode: e.target.value as CohortMode })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {COHORT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={cohortForm.status}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, status: e.target.value as CohortStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="dibuka">Dibuka</option>
                    <option value="penuh">Penuh</option>
                    <option value="berlangsung">Berlangsung</option>
                    <option value="selesai">Selesai</option>
                    <option value="ditutup">Ditutup</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jadwal Hari & Jam
                  </label>
                  <input
                    required
                    maxLength={120}
                    value={cohortForm.scheduleText}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, scheduleText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Lokasi / Tautan Kelas
                  </label>
                  <input
                    required
                    maxLength={160}
                    value={cohortForm.meetingLocation}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, meetingLocation: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mulai</label>
                  <input
                    type="date"
                    required
                    value={cohortForm.startDate}
                    onChange={(e) => setCohortForm({ ...cohortForm, startDate: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Selesai</label>
                  <input
                    type="date"
                    required
                    value={cohortForm.endDate}
                    onChange={(e) => setCohortForm({ ...cohortForm, endDate: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kapasitas
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={cohortForm.capacity}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, capacity: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Terdaftar
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    required
                    value={cohortForm.enrolledCount}
                    onChange={(e) =>
                      setCohortForm({ ...cohortForm, enrolledCount: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCohortModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan…' : 'Simpan Gelombang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
