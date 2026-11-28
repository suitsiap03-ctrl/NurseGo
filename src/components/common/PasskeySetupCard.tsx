import React, { useEffect, useState } from 'react';
import { Fingerprint, ShieldCheck, X, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSupabase } from '../../lib/supabaseClient';

/**
 * Lightweight enrollment prompt shown to authenticated real users.
 * Passkey material remains with the device/platform authenticator; NurseGo
 * only asks Supabase Auth to register and manage the public credential.
 */
export const PasskeySetupCard: React.FC = () => {
  const { user, role, isDemoMode, registerPasskey } = useAuth();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasPasskey, setHasPasskey] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!user || !role || isDemoMode || typeof window === 'undefined' ||
          !window.isSecureContext || !('PublicKeyCredential' in window)) {
        if (active) setChecking(false);
        return;
      }
      try {
        const { data, error: listError } = await getSupabase().auth.passkey.list();
        if (listError) throw listError;
        if (active) setHasPasskey(Array.isArray(data) && data.length > 0);
      } catch {
        // Do not block the app if listing credentials is unavailable.
        if (active) setHasPasskey(false);
      } finally {
        if (active) setChecking(false);
      }
    };
    void check();
    return () => { active = false; };
  }, [user?.id, role, isDemoMode]);

  if (!user || !role || isDemoMode || checking || hasPasskey || dismissed) return null;

  const handleEnable = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    const result = await registerPasskey();
    if (result.success) {
      setHasPasskey(true);
      setMessage('Passkey berhasil diaktifkan pada perangkat ini.');
    } else {
      setError(result.error || 'Passkey belum berhasil didaftarkan.');
    }
    setLoading(false);
  };

  return (
    <section className="mx-auto mb-4 w-full max-w-[1600px] px-4 sm:px-6 xl:px-8 2xl:px-10">
      <div className="relative flex flex-col gap-3 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <button type="button" onClick={() => setDismissed(true)} aria-label="Tutup pengingat Passkey" className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700">
          <X className="h-4 w-4" />
        </button>
        <div className="flex min-w-0 items-start gap-3 pr-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
            <Fingerprint className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Login lebih praktis dengan Passkey</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Aktifkan sekali untuk masuk berikutnya menggunakan sidik jari, pengenalan wajah, PIN perangkat, atau metode keamanan yang tersedia.
            </p>
            {error && <p role="alert" className="mt-2 text-xs font-medium text-rose-700">{error}</p>}
            {message && <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4" />{message}</p>}
          </div>
        </div>
        <button type="button" onClick={handleEnable} disabled={loading} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60 sm:mr-5">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {loading ? 'Menyiapkan...' : 'Aktifkan Passkey'}
        </button>
      </div>
    </section>
  );
};
