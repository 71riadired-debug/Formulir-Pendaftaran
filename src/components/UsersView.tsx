import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import {
  ADMIN_EMAIL,
  USER_ROLE_LABELS,
  type RoleMember,
  type StaffInvite,
  type UserProfile,
  type UserRole,
} from '../types';

interface UsersViewProps {
  users: UserProfile[];
  roleMembers: RoleMember[];
  staffInvites: StaffInvite[];
  loading: boolean;
  onSaveRole: (input: {
    uid: string;
    email: string;
    displayName: string;
    role: UserRole;
    isActive: boolean;
    notes?: string;
  }) => Promise<void>;
  onRemoveRole: (uid: string, email: string) => Promise<void>;
  onCreateInvite: (input: {
    email: string;
    displayName: string;
    role: UserRole;
    notes?: string;
  }) => Promise<void>;
  onDeleteInvite: (id: string, email: string) => Promise<void>;
}

const ASSIGNABLE_ROLES: UserRole[] = ['super_admin', 'operator', 'instruktur', 'peserta'];

export function UsersView({
  users,
  roleMembers,
  staffInvites,
  loading,
  onSaveRole,
  onRemoveRole,
  onCreateInvite,
  onDeleteInvite,
}: UsersViewProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('operator');
  const [inviteNotes, setInviteNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingUid, setSavingUid] = useState<string | null>(null);

  const roleMap = useMemo(() => {
    const map = new Map<string, RoleMember>();
    for (const rm of roleMembers) {
      map.set(rm.uid, rm);
    }
    return map;
  }, [roleMembers]);

  const mergedUsers = useMemo(() => {
    return users.map((u) => {
      const assigned = roleMap.get(u.uid);
      const isBootstrap = u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      const effectiveRole: UserRole = isBootstrap
        ? 'super_admin'
        : assigned?.role || 'peserta';
      const isActive = isBootstrap ? true : assigned ? assigned.isActive : true;
      const inviteMatch = staffInvites.find(
        (inv) => inv.email.toLowerCase() === u.email.toLowerCase()
      );
      return {
        ...u,
        isBootstrap,
        effectiveRole,
        isActive,
        notes: assigned?.notes || inviteMatch?.notes || '',
        hasExplicitDoc: Boolean(assigned),
        inviteMatch,
      };
    });
  }, [users, roleMap, staffInvites]);

  const counts = useMemo(() => {
    let superAdmin = 0;
    let operator = 0;
    let instruktur = 0;
    let peserta = 0;
    for (const u of mergedUsers) {
      if (u.effectiveRole === 'super_admin') superAdmin++;
      else if (u.effectiveRole === 'operator') operator++;
      else if (u.effectiveRole === 'instruktur') instruktur++;
      else peserta++;
    }
    return { total: mergedUsers.length, superAdmin, operator, instruktur, peserta };
  }, [mergedUsers]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const email = inviteEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError('Masukkan alamat email Google yang valid.');
      return;
    }
    if (inviteName.trim().length < 2) {
      setError('Nama pengguna minimal 2 karakter.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateInvite({
        email,
        displayName: inviteName.trim(),
        role: inviteRole,
        notes: inviteNotes.trim(),
      });
      setInviteEmail('');
      setInviteName('');
      setInviteNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan undangan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyRole = async (
    u: (typeof mergedUsers)[number],
    nextActive?: boolean,
    explicitRole?: UserRole
  ) => {
    setSavingUid(u.uid);
    setError(null);
    try {
      const targetRole = explicitRole ?? draftRoles[u.uid] ?? u.effectiveRole;
      const targetNotes = draftNotes[u.uid] ?? u.notes;
      await onSaveRole({
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        role: targetRole,
        isActive: nextActive ?? u.isActive,
        notes: targetNotes,
      });
      if (u.inviteMatch) {
        await onDeleteInvite(u.inviteMatch.id, u.inviteMatch.email);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui peran pengguna.');
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-1 max-w-3xl">
        <p className="text-xs font-medium text-blue-700">Kontrol Akses Multi-User (RBAC)</p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight">
          Kelola Pengguna & Peran Akses
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Tetapkan peran <strong>Super Admin</strong>, <strong>Operator Pendaftaran</strong>, <strong>Instruktur</strong>, atau <strong>Peserta</strong> untuk setiap akun Google yang masuk ke sistem.
        </p>
      </section>

      {error && (
        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
          {error}
        </div>
      )}

      {/* KPI Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Total Pengguna Login</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {loading ? '—' : counts.total}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Super Admin</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-blue-700">
            {loading ? '—' : counts.superAdmin}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Operator Pendaftaran</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-emerald-700">
            {loading ? '—' : counts.operator}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Instruktur</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {loading ? '—' : counts.instruktur}
          </div>
        </div>
      </section>

      {/* Invite / Pre-assign Role Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Plus className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <h2 className="text-base font-semibold">Pra-Daftarkan Email Staff / Instruktur</h2>
        </div>
        <p className="text-xs text-slate-500">
          Catat email Google operator atau instruktur sebelum mereka login pertama kali. Setelah mereka login, peran dapat langsung diaktifkan dari tabel pengguna di bawah.
        </p>

        <form onSubmit={handleInviteSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap</label>
            <input
              required
              maxLength={120}
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Rendra Pratama"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Google</label>
            <input
              required
              type="email"
              maxLength={160}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="operator@gmail.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Peran</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="operator">Operator</option>
              <option value="instruktur">Instruktur</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan (Opsional)
            </label>
            <input
              maxLength={200}
              value={inviteNotes}
              onChange={(e) => setInviteNotes(e.target.value)}
              placeholder="Kelas Web / TU"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {submitting ? 'Menyimpan…' : 'Simpan Undangan'}
            </button>
          </div>
        </form>

        {staffInvites.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              Daftar Undangan Menunggu Aktivasi ({staffInvites.length})
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {staffInvites.map((inv) => {
                const matchedUser = mergedUsers.find(
                  (u) => u.email.toLowerCase() === inv.email.toLowerCase()
                );
                return (
                  <div
                    key={inv.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-medium text-slate-900">{inv.displayName}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-600">{inv.email}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className={`font-medium ${USER_ROLE_LABELS[inv.role].badgeClass}`}>
                        {USER_ROLE_LABELS[inv.role].label}
                      </span>
                      {inv.notes && (
                        <span className="text-slate-500"> · {inv.notes}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {matchedUser && (
                        <button
                          type="button"
                          onClick={() => void handleApplyRole(matchedUser, true, inv.role)}
                          disabled={savingUid === matchedUser.uid}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Aktifkan Sekarang
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onDeleteInvite(inv.id, inv.email)}
                        aria-label={`Hapus undangan ${inv.email}`}
                        className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Registered Users Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-100 flex items-center gap-2">
          <UserCog className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Pengguna yang Telah Login ({mergedUsers.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : mergedUsers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada pengguna yang tercatat login.
          </div>
        ) : (
          <>
            {/* Mobile / Android User Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {mergedUsers.map((u) => {
                const selectedRole = draftRoles[u.uid] ?? u.effectiveRole;
                const noteVal = draftNotes[u.uid] ?? u.notes;
                return (
                  <div key={u.uid} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span className="truncate">{u.displayName}</span>
                          {u.isBootstrap && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-blue-700 font-medium">
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Utama
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 break-all">{u.email}</div>
                      </div>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          u.isActive ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>

                    {u.isBootstrap ? (
                      <div className="text-xs text-slate-500">
                        Peran: <strong className="text-blue-700">Super Admin</strong> · Akun pemilik sistem (Terkunci)
                      </div>
                    ) : (
                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-1 gap-2">
                          <select
                            value={selectedRole}
                            onChange={(e) =>
                              setDraftRoles({
                                ...draftRoles,
                                [u.uid]: e.target.value as UserRole,
                              })
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {USER_ROLE_LABELS[r].label}
                              </option>
                            ))}
                          </select>
                          <input
                            value={noteVal}
                            maxLength={200}
                            onChange={(e) =>
                              setDraftNotes({ ...draftNotes, [u.uid]: e.target.value })
                            }
                            placeholder="Divisi / mata kursus"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingUid === u.uid}
                            onClick={() => void handleApplyRole(u)}
                            className="flex-1 py-2 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg cursor-pointer"
                          >
                            {savingUid === u.uid ? 'Menyimpan…' : 'Simpan'}
                          </button>
                          {u.hasExplicitDoc && (
                            <button
                              type="button"
                              disabled={savingUid === u.uid}
                              onClick={() => void handleApplyRole(u, !u.isActive)}
                              className="py-2 px-3 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                            >
                              {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          )}
                          {u.hasExplicitDoc && (
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Cabut peran khusus ${u.email} dan kembalikan ke Peserta?`
                                  )
                                ) {
                                  void onRemoveRole(u.uid, u.email);
                                }
                              }}
                              aria-label={`Cabut peran ${u.email}`}
                              className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Tablet / Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Pengguna</th>
                    <th className="py-3 px-4">Peran Akses</th>
                    <th className="py-3 px-4">Catatan</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mergedUsers.map((u) => {
                    const selectedRole = draftRoles[u.uid] ?? u.effectiveRole;
                    const noteVal = draftNotes[u.uid] ?? u.notes;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-6">
                          <div className="font-medium text-slate-900 flex items-center gap-2">
                            {u.displayName}
                            {u.isBootstrap && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-blue-700 font-medium">
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                Utama
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          {u.isBootstrap ? (
                            <span className="text-xs font-medium text-blue-700">Super Admin</span>
                          ) : (
                            <select
                              value={selectedRole}
                              onChange={(e) =>
                                setDraftRoles({
                                  ...draftRoles,
                                  [u.uid]: e.target.value as UserRole,
                                })
                              }
                              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              {ASSIGNABLE_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {USER_ROLE_LABELS[r].label}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {u.isBootstrap ? (
                            <span className="text-xs text-slate-400">Akun pemilik sistem</span>
                          ) : (
                            <input
                              value={noteVal}
                              maxLength={200}
                              onChange={(e) =>
                                setDraftNotes({ ...draftNotes, [u.uid]: e.target.value })
                              }
                              placeholder="Divisi / mata kursus"
                              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg w-44"
                            />
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {u.isActive ? (
                            <span className="text-emerald-700 font-medium">Aktif</span>
                          ) : (
                            <span className="text-rose-700 font-medium">Nonaktif</span>
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          {u.isBootstrap ? (
                            <span className="text-xs text-slate-400">Terkunci</span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingUid === u.uid}
                                onClick={() => void handleApplyRole(u)}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md cursor-pointer"
                              >
                                {savingUid === u.uid ? 'Menyimpan…' : 'Simpan'}
                              </button>
                              {u.hasExplicitDoc && (
                                <button
                                  type="button"
                                  disabled={savingUid === u.uid}
                                  onClick={() => void handleApplyRole(u, !u.isActive)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
                                >
                                  {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                                </button>
                              )}
                              {u.hasExplicitDoc && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `Cabut peran khusus ${u.email} dan kembalikan ke Peserta?`
                                      )
                                    ) {
                                      void onRemoveRole(u.uid, u.email);
                                    }
                                  }}
                                  aria-label={`Cabut peran ${u.email}`}
                                  className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
