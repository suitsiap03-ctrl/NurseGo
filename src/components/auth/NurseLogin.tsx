/**
 * Nurse Login Page for NurseGo
 *
 * - Real Supabase Auth login with strict 'nurse' role check
 * - Real Supabase resetPasswordForEmail & resend verification email UI
 * - Clear separation of Academic Demo button
 */

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { PasswordInput } from '../common/PasswordInput';
import {
  Stethoscope,
  Lock,
  Fingerprint,
  Mail,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Send
} from 'lucide-react';

interface NurseLoginProps {
  onBackToPortalSelector: () => void;
  onGoToRegister: () => void;
  onSelectDemo: () => void;
  externalSuccessMsg?: string | null;
  onDismissExternalSuccess?: () => void;
}

export const NurseLogin: React.FC<NurseLoginProps> = ({
  onBackToPortalSelector,
  onGoToRegister,
  onSelectDemo,
  externalSuccessMsg,
  onDismissExternalSuccess,
}) => {
  const { signIn, signInWithPasskey, resetPassword, resendVerificationEmail, authError, setAuthError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);

  // Real Password Reset State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetStatus, setResetStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Resend verification state
  const [resendLoading, setResendLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setAuthError(null);
    setResendStatus(null);
    try {
      await signIn(email, password, 'nurse', rememberMe);
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setPasskeyLoading(true);
    setAuthError(null);
    try {
      await signInWithPasskey('nurse');
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetLoading(true);
    setResetStatus(null);
    try {
      const res = await resetPassword(resetEmail.trim(), 'nurse');
      if (res.success) {
        setResetStatus({
          type: 'success',
          text: `Jika alamat email terdaftar, tautan untuk membuat kata sandi baru akan dikirim ke kotak masuk Anda. Periksa juga folder spam.`,
        });
      } else {
        setResetStatus({
          type: 'error',
          text: res.error || 'Gagal mengirim email reset kata sandi.',
        });
      }
    } finally {
      setResetLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) return;
    setResendLoading(true);
    setResendStatus(null);
    try {
      const res = await resendVerificationEmail(email.trim());
      if (res.success) {
        setResendStatus({
          type: 'success',
          text: `Tautan verifikasi baru dikirim ulang ke ${email.trim()}. Periksa kotak masuk atau folder spam Anda.`,
        });
      } else {
        setResendStatus({
          type: 'error',
          text: res.error || 'Gagal mengirim ulang email verifikasi.',
        });
      }
    } finally {
      setResendLoading(false);
    }
  };

  const needsEmailConfirm = Boolean(authError && authError.toLowerCase().includes('belum dikonfirmasi'));

  return (
    <div className="nursego-auth-screen min-h-screen relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#d9f3ef_0%,_#f4f8fa_42%,_#eef4f8_100%)] flex flex-col justify-center py-8 sm:py-12 px-3 sm:px-6">
      <div className="relative z-10 mx-auto w-full max-w-[440px] px-1 sm:px-0">
        <button
          onClick={() => {
            setAuthError(null);
            onBackToPortalSelector();
          }}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Pilihan Peran</span>
        </button>

        <div className="nursego-auth-card bg-white/95 backdrop-blur-sm py-7 px-5 sm:py-9 sm:px-9 shadow-[0_24px_70px_-28px_rgba(15,76,80,0.28)] rounded-[28px] border border-white/80 ring-1 ring-slate-200/70">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto mb-3">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Masuk sebagai Perawat</h2>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              Portal Asuhan & Pemantauan Pasien Pascaoperasi
            </p>
          </div>

          {externalSuccessMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{externalSuccessMsg}</span>
              </div>
              {onDismissExternalSuccess && (
                <button
                  type="button"
                  onClick={onDismissExternalSuccess}
                  className="text-[11px] font-semibold text-emerald-700 hover:underline shrink-0"
                >
                  Tutup
                </button>
              )}
            </div>
          )}

          {authError && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
              {needsEmailConfirm && email.trim() && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendLoading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-rose-300 text-rose-700 rounded-md font-semibold hover:bg-rose-100 disabled:opacity-50"
                >
                  <Send className="w-3 h-3" />
                  <span>{resendLoading ? 'Mengirim...' : 'Kirim Ulang Email Verifikasi'}</span>
                </button>
              )}
            </div>
          )}

          {resendStatus && (
            <div
              className={`mb-4 p-3 rounded-lg text-xs border flex items-start gap-2 ${
                resendStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {resendStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{resendStatus.text}</span>
            </div>
          )}

          {showForgotPassword && (
            <form
              onSubmit={handleResetPassword}
              className="mb-5 p-4 bg-sky-50 border border-sky-200 rounded-2xl text-sm text-sky-950 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold">Reset Kata Sandi via Email</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    setResetStatus(null);
                  }}
                  className="text-[11px] text-blue-700 underline font-semibold"
                >
                  Tutup
                </button>
              </div>
              <p className="text-[11px] text-blue-800">
                Masukkan alamat email akun perawat Anda untuk menerima tautan pemulihan kata sandi melalui email.
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="perawat@rumah-sakit.id"
                  className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-blue-300 rounded-lg text-slate-900"
                />
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg disabled:opacity-50"
                >
                  {resetLoading ? 'Mengirim...' : 'Kirim'}
                </button>
              </div>
              {resetStatus && (
                <p
                  className={`text-[11px] p-2 rounded-lg border ${
                    resetStatus.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {resetStatus.text}
                </p>
              )}
            </form>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Alamat Email Perawat
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="perawat@rumah-sakit.id"
                  className="w-full pl-10 pr-3 py-3 text-sm bg-slate-50/80 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/15 focus:border-teal-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kata Sandi
              </label>
              <PasswordInput
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                leftIcon={<Lock className="w-4 h-4" />}
                className="w-full pl-9 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                <span>Ingat sesi masuk</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setShowForgotPassword(true);
                }}
                className="font-medium text-teal-700 hover:text-teal-900 hover:underline"
              >
                Lupa password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-800 hover:to-teal-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-teal-700/15 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading ? 'Memverifikasi...' : 'Masuk sebagai Perawat'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={handlePasskeyLogin}
            disabled={passkeyLoading || loading}
            className="mt-3 w-full py-3 px-4 bg-white hover:bg-teal-50 border border-teal-200 text-teal-800 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Fingerprint className="w-4 h-4" />
            <span>{passkeyLoading ? 'Memverifikasi Passkey...' : 'Masuk dengan Passkey'}</span>
          </button>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-3">
            <p className="text-xs text-slate-600">
              Belum memiliki akun perawat?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  onGoToRegister();
                }}
                className="font-bold text-teal-700 hover:text-teal-900 hover:underline"
              >
                Daftar sekarang
              </button>
            </p>

            <div className="pt-2 border-t border-dashed border-slate-200">
              <span className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-2">
                Mode Pratinjau Offline (Tanpa Database)
              </span>
              <button
                type="button"
                onClick={onSelectDemo}
                className="w-full py-2 px-3 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors border border-teal-200/80 inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                <span>Coba Demo Perawat (Data Simulasi)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
