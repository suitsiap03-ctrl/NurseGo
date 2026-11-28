import React, { useCallback, useEffect, useState } from 'react';
import {
  Fingerprint, ShieldCheck, Loader2, CheckCircle2, Plus, Pencil,
  Trash2, X, Check, RefreshCw, KeyRound, Clock3
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSupabase } from '../../lib/supabaseClient';

type PasskeyRecord = {
  id: string;
  friendly_name?: string | null;
  created_at?: string;
  last_used_at?: string | null;
};

/**
 * Passkey manager for the currently authenticated NurseGo account.
 * Biometric templates/private keys remain with the device or passkey provider.
 * NurseGo only manages the public credential metadata through Supabase Auth.
 */
export const PasskeySetupCard: React.FC = () => {
  const { user, role, isDemoMode, registerPasskey } = useAuth();
  const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const supported = typeof window !== 'undefined' &&
    window.isSecureContext && 'PublicKeyCredential' in window;

  const loadPasskeys = useCallback(async () => {
    if (!user || isDemoMode || !supported) {
      setPasskeys([]);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    setError(null);
    try {
      const { data, error: listError } = await getSupabase().auth.passkey.list();
      if (listError) throw listError;
      setPasskeys(Array.isArray(data) ? data as PasskeyRecord[] : []);
    } catch (err: any) {
      setError(err?.message || 'Daftar Passkey belum dapat dimuat. Coba muat ulang.');
    } finally {
      setLoadingList(false);
    }
  }, [user?.id, isDemoMode, supported]);

  useEffect(() => {
    void loadPasskeys();
  }, [loadPasskeys]);

  if (!user || !role || isDemoMode) return null;

  const handleAdd = async () => {
    setAdding(true);
    setError(null);
    setNotice(null);
    const result = await registerPasskey();
    if (result.success) {
      setNotice('Passkey baru berhasil ditambahkan.');
      await loadPasskeys();
    } else {
      setError(result.error || 'Passkey belum berhasil didaftarkan.');
    }
    setAdding(false);
  };

  const startRename = (passkey: PasskeyRecord) => {
    setEditingId(passkey.id);
    setEditName(passkey.friendly_name || 'Perangkat baru');
    setError(null);
    setNotice(null);
  };

  const handleRename = async (passkeyId: string) => {
    const friendlyName = editName.trim();
    if (!friendlyName) {
      setError('Nama perangkat tidak boleh kosong.');
      return;
    }
    if (friendlyName.length > 120) {
      setError('Nama perangkat maksimal 120 karakter.');
      return;
    }
    setSavingId(passkeyId);
    setError(null);
    setNotice(null);
    try {
      const { error: updateError } = await getSupabase().auth.passkey.update({
        passkeyId,
        friendlyName,
      });
      if (updateError) throw updateError;
      setEditingId(null);
      setNotice('Nama perangkat berhasil diperbarui.');
      await loadPasskeys();
    } catch (err: any) {
      setError(err?.message || 'Nama perangkat gagal diperbarui.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (passkey: PasskeyRecord) => {
    const name = passkey.friendly_name || 'perangkat ini';
    const confirmed = window.confirm(
      `Hapus Passkey "${name}"? Perangkat ini tidak dapat digunakan lagi untuk masuk ke akun NurseGo. Kamu tetap bisa masuk menggunakan metode login lain.`
    );
    if (!confirmed) return;

    setDeletingId(passkey.id);
    setError(null);
    setNotice(null);
    try {
      const { error: deleteError } = await getSupabase().auth.passkey.delete({
        passkeyId: passkey.id,
      });
      if (deleteError) throw deleteError;
      setNotice('Passkey berhasil dihapus dari akun.');
      await loadPasskeys();
    } catch (err: any) {
      setError(err?.message || 'Passkey gagal dihapus.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (value?: string | null) => {
    if (!value) return 'Belum ada informasi';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Belum ada informasi';
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  };

  return (
    <section className="mx-auto mb-5 w-full max-w-[1600px] px-4 sm:px-6 xl:px-8 2xl:px-10">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-gradient-to-r from-teal-50 to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Keamanan akun · Passkey</h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
                Kelola perangkat yang dapat digunakan untuk masuk dengan sidik jari, pengenalan wajah, PIN perangkat, atau kunci keamanan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding || !supported}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {adding ? 'Menambahkan...' : 'Tambah Passkey'}
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {!supported && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Browser atau perangkat ini belum mendukung Passkey. Coba gunakan browser modern pada koneksi HTTPS.
            </p>
          )}

          {error && (
            <div role="alert" className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} aria-label="Tutup pesan" className="shrink-0 rounded p-0.5 hover:bg-rose-100"><X className="h-4 w-4" /></button>
            </div>
          )}
          {notice && (
            <div role="status" className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />{notice}
            </div>
          )}

          {loadingList ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar perangkat...
            </div>
          ) : passkeys.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
              <Fingerprint className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">Belum ada Passkey terdaftar</p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                Tambahkan Passkey pada perangkat ini atau perangkat lain yang mendukung agar login berikutnya lebih praktis.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {passkeys.map((passkey) => {
                const isEditing = editingId === passkey.id;
                return (
                  <div key={passkey.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                        <KeyRound className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              autoFocus
                              value={editName}
                              onChange={(event) => setEditName(event.target.value)}
                              maxLength={120}
                              aria-label="Nama perangkat"
                              className="min-w-0 rounded-lg border border-teal-300 px-3 py-2 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-teal-100"
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') void handleRename(passkey.id);
                                if (event.key === 'Escape') setEditingId(null);
                              }}
                            />
                            <div className="flex gap-1">
                              <button type="button" onClick={() => void handleRename(passkey.id)} disabled={savingId === passkey.id} className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                                {savingId === passkey.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Simpan
                              </button>
                              <button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Batal</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="truncate text-sm font-semibold text-slate-900">{passkey.friendly_name || 'Passkey perangkat'}</p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                              <span>Ditambahkan: {formatDate(passkey.created_at)}</span>
                              <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />Terakhir digunakan: {formatDate(passkey.last_used_at)}</span>
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                    {!isEditing && (
                      <div className="flex shrink-0 items-center gap-2 sm:pl-3">
                        <button type="button" onClick={() => startRename(passkey)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700">
                          <Pencil className="h-3.5 w-3.5" /> Ubah nama
                        </button>
                        <button type="button" onClick={() => void handleDelete(passkey)} disabled={deletingId === passkey.id} aria-label={`Hapus ${passkey.friendly_name || 'Passkey'}`} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50">
                          {deletingId === passkey.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Hapus
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-relaxed text-slate-500">
              {passkeys.length} Passkey terdaftar. Data biometrik dan kunci privat tetap tersimpan pada perangkat atau penyedia Passkey, bukan di NurseGo.
            </p>
            <button type="button" onClick={() => void loadPasskeys()} disabled={loadingList} className="inline-flex items-center gap-1.5 self-start rounded-lg px-2 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50 disabled:opacity-50 sm:self-auto">
              <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} /> Muat ulang
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
