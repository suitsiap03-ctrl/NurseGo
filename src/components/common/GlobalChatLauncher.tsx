import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle, ArrowLeft, X, Users, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSupabase } from '../../lib/supabaseClient';
import { PatientNurseChat } from './PatientNurseChat';
import { DEMO_PATIENTS, DEMO_NURSE } from '../../data/mockData';

type ChatRelationship = {
  id: string;
  patient_id: string;
  nurse_id: string;
  is_active: boolean;
  status: string;
  ended_at?: string | null;
  counterpart_id?: string;
  counterpart_role?: 'patient' | 'nurse';
  counterpart_name?: string;
  professional_title?: string;
  relationship_role?: string;
};

export const GlobalChatLauncher: React.FC = () => {
  const { user, role, profile, isDemoMode } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [relationships, setRelationships] = useState<ChatRelationship[]>([]);
  const [selected, setSelected] = useState<ChatRelationship | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRelationships = useCallback(async () => {
    if (!user || !role) return;
    setLoading(true);
    setError(null);

    if (isDemoMode) {
      const demoPatient = DEMO_PATIENTS[0];
      const demoRelation: ChatRelationship = {
        id: 'demo-chat-assignment',
        patient_id: demoPatient.profile.id,
        nurse_id: DEMO_NURSE.id,
        is_active: true,
        status: 'active',
        counterpart_id: role === 'patient' ? DEMO_NURSE.id : demoPatient.profile.id,
        counterpart_role: role === 'patient' ? 'nurse' : 'patient',
        counterpart_name: role === 'patient'
          ? (DEMO_NURSE.nurse_profile.professional_title || DEMO_NURSE.full_name)
          : demoPatient.profile.full_name,
      };
      setRelationships([demoRelation]);
      setSelected((current) => current ? demoRelation : null);
      setLoading(false);
      return;
    }

    try {
      const { data, error: rpcError } = await getSupabase().rpc('get_my_nurse_patient_relationships');
      if (rpcError) throw rpcError;
      const active = ((Array.isArray(data) ? data : []) as ChatRelationship[]).filter(
        (item) => item.status === 'active' && item.is_active && !item.ended_at
      );
      setRelationships(active);
      setSelected((current) => current
        ? active.find((item) => item.id === current.id) || null
        : null
      );
    } catch (err: any) {
      setRelationships([]);
      setSelected(null);
      setError(err?.message || 'Daftar percakapan tidak dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [user, role, isDemoMode]);

  useEffect(() => {
    if (isOpen) void loadRelationships();
  }, [isOpen, loadRelationships]);

  // Android/browser back should dismiss the chat overlay before navigating away.
  useEffect(() => {
    if (!isOpen) return;
    const closeChat = () => setIsOpen(false);
    window.addEventListener('popstate', closeChat);
    window.addEventListener('nursego:close-chat', closeChat);
    return () => {
      window.removeEventListener('popstate', closeChat);
      window.removeEventListener('nursego:close-chat', closeChat);
    };
  }, [isOpen]);

  if (!user || (role !== 'patient' && role !== 'nurse')) return null;

  const openChat = () => {
    if (!isOpen) {
      window.history.pushState(
        { nursegoOverlay: 'chat', identity: `${user?.id}:${role}` },
        '',
        window.location.href
      );
    }
    setIsOpen(true);
    setSelected(null);
  };

  const closeChat = () => {
    if (window.history.state?.nursegoOverlay === 'chat') {
      window.history.back();
    } else {
      setIsOpen(false);
    }
  };

  const activeName = selected?.counterpart_name || (role === 'patient' ? 'Perawat' : 'Pasien');
  const patientId = role === 'patient' ? user.id : selected?.patient_id || '';
  const nurseId = role === 'nurse' ? user.id : selected?.nurse_id || '';

  return (
    <>
      <button
        type="button"
        onClick={openChat}
        aria-label="Buka pesan"
        title="Buka pesan"
        className="fixed z-[60] right-4 bottom-[max(6.5rem,calc(env(safe-area-inset-bottom)+5.5rem))] md:bottom-6 flex items-center gap-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white px-4 py-3 shadow-xl shadow-teal-900/20 transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-teal-200"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="text-sm font-semibold">Chat</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[70] pointer-events-none">
          <button
            type="button"
            aria-label="Tutup jendela chat"
            onClick={closeChat}
            className="nursego-chat-backdrop absolute inset-0 bg-slate-950/20 pointer-events-auto"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Pesan NurseGo"
            className="nursego-chat-panel pointer-events-auto absolute right-3 left-3 bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] md:left-auto md:right-5 md:bottom-5 w-auto md:w-[min(440px,calc(100vw-2.5rem))] h-[min(620px,calc(100dvh-8.5rem))] md:h-[min(680px,calc(100dvh-2.5rem))] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
          >
            <header className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 bg-white border-b border-slate-200">
              <div className="flex items-center gap-2 min-w-0">
                {selected && (
                  <button type="button" onClick={() => setSelected(null)} className="p-1.5 -ml-1 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Kembali ke daftar percakapan">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-900 truncate">{selected ? activeName : 'Pesan'}</h2>
                  <p className="text-[11px] text-slate-500">{selected ? 'Percakapan pasien dan perawat' : 'Hubungi tim perawatan Anda'}</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Tutup chat">
                <X className="w-4 h-4" />
              </button>
            </header>

            {selected ? (
              <div className="flex-1 min-h-0 p-3">
                <PatientNurseChat
                  patientId={patientId}
                  nurseId={nurseId}
                  currentUserId={user.id}
                  currentUserRole={role}
                  currentUserName={profile?.full_name || (role === 'nurse' ? 'Perawat' : 'Pasien')}
                  counterpartName={activeName}
                  isDemoMode={isDemoMode}
                />
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto p-4">
                {loading ? (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
                    <p className="text-xs">Memuat daftar percakapan...</p>
                  </div>
                ) : error ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>
                ) : relationships.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-5">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3"><Users className="w-6 h-6" /></div>
                    <p className="text-sm font-semibold text-slate-800">Belum ada percakapan tersedia</p>
                    <p className="text-xs text-slate-500 mt-1">{role === 'patient' ? 'Percakapan akan tersedia setelah perawat pendamping terhubung dan disetujui.' : 'Percakapan akan tersedia setelah Anda terhubung dengan pasien.'}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-3">{role === 'patient' ? 'Perawat Pendamping' : 'Pasien Terhubung'}</p>
                    {relationships.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => setSelected(item)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/60 text-left transition-colors"
                      >
                        <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
                          {(item.counterpart_name || (role === 'patient' ? 'P' : 'N')).trim().charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.counterpart_name || (role === 'patient' ? 'Perawat' : 'Pasien')}</p>
                          <p className="text-[11px] text-slate-500">{role === 'patient' ? (item.relationship_role === 'perawat_pendamping' ? 'Perawat Pendamping' : 'Perawat Penanggung Jawab') : 'Percakapan perawatan'}</p>
                        </div>
                        <MessageCircle className="w-4 h-4 text-teal-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
};

export default GlobalChatLauncher;
