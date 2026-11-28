/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { WelcomeScreen } from './components/common/WelcomeScreen';
import { NotificationDrawer } from './components/common/NotificationDrawer';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { GlobalChatLauncher } from './components/common/GlobalChatLauncher';
import { PasskeySetupCard } from './components/common/PasskeySetupCard';

// Auth Components
import { NurseLogin } from './components/auth/NurseLogin';
import { NurseRegister } from './components/auth/NurseRegister';
import { PatientLogin } from './components/auth/PatientLogin';
import { PatientActivation } from './components/auth/PatientActivation';
import { PasswordRecoveryModal } from './components/auth/PasswordRecoveryModal';
import { AuthCallback } from './components/auth/AuthCallback';

// Nurse Components
import { NurseDashboard } from './components/nurse/NurseDashboard';
import { PatientList } from './components/nurse/PatientList';
import { PatientDetail } from './components/nurse/PatientDetail';
import { NurseAlerts } from './components/nurse/NurseAlerts';
import { NurseDocumentation } from './components/nurse/NurseDocumentation';
import { NurseProfileView } from './components/nurse/NurseProfileView';
import { AddPatientModal } from './components/nurse/AddPatientModal';

// Patient Components
import { PatientDashboard } from './components/patient/PatientDashboard';
import { PatientCare } from './components/patient/PatientCare';
import { PatientMonitoringForm } from './components/patient/PatientMonitoringForm';
import { PatientHistory } from './components/patient/PatientHistory';
import { PatientProfileView } from './components/patient/PatientProfileView';

import { NotificationItem } from './types/database';
import { DEMO_NOTIFICATIONS_NURSE, DEMO_NOTIFICATIONS_PATIENT } from './data/mockData';
import { getSupabase } from './lib/supabaseClient';
import { AUTH_CALLBACK_PATH } from './lib/appUrl';
import { parseLinkTarget } from './lib/notifications';
import { useRealtimeSubscription } from './hooks/useRealtimeSubscription';
import { HeartPulse, Sparkles, LogOut, AlertCircle, X, KeyRound } from 'lucide-react';

type AuthView = 'welcome' | 'nurse_login' | 'nurse_register' | 'patient_login' | 'patient_activation';

function getActivationParamsFromUrl(): { hasActivation: boolean; token: string } {
  if (typeof window === 'undefined') return { hasActivation: false, token: '' };
  const params = new URLSearchParams(window.location.search);
  const token = (params.get('token') || '').trim();
  const view = params.get('view');
  return {
    hasActivation: Boolean(view === 'activate' || token),
    token,
  };
}

function detectAuthCallbackRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname === AUTH_CALLBACK_PATH) return true;
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return Boolean(
    searchParams.get('flow') === 'recovery' ||
      ['nurse', 'patient'].includes(searchParams.get('recovery_portal') || '') ||
      searchParams.get('type') === 'recovery' ||
      hashParams.get('type') === 'recovery' ||
      searchParams.get('code') ||
      searchParams.get('token_hash') ||
      searchParams.get('error') ||
      searchParams.get('error_description') ||
      hashParams.get('access_token') ||
      hashParams.get('error') ||
      hashParams.get('error_description')
  );
}

const MainAppContent: React.FC = () => {
  const {
    user,
    role,
    isDemoMode,
    isLoading,
    isPasswordRecovery,
    authError,
    setAuthError,
    loginAsDemo,
    signOut,
  } = useAuth();
  const [loginSuccessNotice, setLoginSuccessNotice] = useState<string | null>(null);
  const [showDemoLogoutConfirm, setShowDemoLogoutConfirm] = useState(false);

  const [isAuthCallback, setIsAuthCallback] = useState<boolean>(() => detectAuthCallbackRoute());

  const [authView, setAuthView] = useState<AuthView>(() => {
    return getActivationParamsFromUrl().hasActivation ? 'patient_activation' : 'welcome';
  });
  const [activationBannerToken, setActivationBannerToken] = useState<string | null>(() => {
    const info = getActivationParamsFromUrl();
    return info.hasActivation ? info.token || 'UNDANGAN' : null;
  });

  const handleCompleteAuthCallback = useCallback(
    (target?: 'portal' | 'recovery' | 'welcome' | 'nurse_login' | 'patient_login') => {
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, document.title, '/');
      }
      setIsAuthCallback(false);
      if (target && target !== 'portal' && target !== 'recovery') {
        setAuthView(target);
      }
    },
    []
  );

  const [currentTab, setCurrentTab] = useState<string>('beranda');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedPatientSubtab, setSelectedPatientSubtab] = useState<string | undefined>(undefined);
  const [selectedCareSubtab, setSelectedCareSubtab] = useState<string | undefined>(undefined);
  const [restoredNavigationKey, setRestoredNavigationKey] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState<number>(0);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState<boolean>(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const lastHistorySnapshotRef = useRef<string>('');
  const navigationIdentity = user?.id && role ? `${user.id}:${role}` : '';

  // Restore the last open screen for this signed-in account after refresh/reopen.
  useEffect(() => {
    if (!user?.id || !role) {
      setRestoredNavigationKey(null);
      return;
    }

    const storageKey = `nursego:last-view:${user.id}:${role}`;
    try {
      const saved = window.localStorage.getItem(storageKey);
      const parsed = saved ? JSON.parse(saved) : null;
      const allowedTabs = role === 'nurse'
        ? ['beranda', 'pasien', 'peringatan', 'dokumentasi', 'profil']
        : ['beranda', 'perawatan', 'pantau', 'riwayat', 'profil'];

      if (parsed && allowedTabs.includes(parsed.currentTab)) {
        setCurrentTab(parsed.currentTab);
        setSelectedPatientId(typeof parsed.selectedPatientId === 'string' ? parsed.selectedPatientId : null);
        setSelectedPatientSubtab(typeof parsed.selectedPatientSubtab === 'string' ? parsed.selectedPatientSubtab : undefined);
        setSelectedCareSubtab(typeof parsed.selectedCareSubtab === 'string' ? parsed.selectedCareSubtab : undefined);
      } else {
        setCurrentTab('beranda');
        setSelectedPatientId(null);
        setSelectedPatientSubtab(undefined);
        setSelectedCareSubtab(undefined);
      }
    } catch (error) {
      console.warn('Tidak dapat memulihkan halaman terakhir NurseGo:', error);
      setCurrentTab('beranda');
      setSelectedPatientId(null);
      setSelectedPatientSubtab(undefined);
      setSelectedCareSubtab(undefined);
    }
    setRestoredNavigationKey(storageKey);
  }, [user?.id, role]);

  // Save navigation independently per account and portal.
  useEffect(() => {
    if (!user?.id || !role) return;
    const storageKey = `nursego:last-view:${user.id}:${role}`;
    if (restoredNavigationKey !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        currentTab,
        selectedPatientId,
        selectedPatientSubtab,
        selectedCareSubtab,
      }));
    } catch (error) {
      console.warn('Tidak dapat menyimpan halaman terakhir NurseGo:', error);
    }
  }, [restoredNavigationKey, user?.id, role, currentTab, selectedPatientId, selectedPatientSubtab, selectedCareSubtab]);

  // Keep Android system/browser back gestures inside the app navigation.
  // A fresh session starts with a sensible parent screen behind the restored view.
  useEffect(() => {
    if (!navigationIdentity || restoredNavigationKey !== `nursego:last-view:${user?.id}:${role}`) return;

    const makeSnapshot = (tab: string, patientId: string | null, patientSubtab?: string, careSubtab?: string) => ({
      nursegoNavigation: true,
      identity: navigationIdentity,
      currentTab: tab,
      selectedPatientId: patientId,
      selectedPatientSubtab: patientSubtab,
      selectedCareSubtab: careSubtab,
    });
    const currentState = makeSnapshot(currentTab, selectedPatientId, selectedPatientSubtab, selectedCareSubtab);
    const currentKey = JSON.stringify(currentState);

    // Replace the current document entry with the parent view, then place the
    // restored page above it so one Android back gesture returns to the app menu.
    const parentState = currentTab === 'pasien' && selectedPatientId
      ? makeSnapshot('pasien', null)
      : makeSnapshot('beranda', null);
    window.history.replaceState(parentState, '', window.location.href);
    if (JSON.stringify(parentState) !== currentKey) {
      window.history.pushState(currentState, '', window.location.href);
    }
    lastHistorySnapshotRef.current = currentKey;

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state?.nursegoOverlay && state.identity === navigationIdentity) {
        if (state.nursegoOverlay === 'notification') setIsNotificationOpen(false);
        if (state.nursegoOverlay === 'chat') {
          window.dispatchEvent(new CustomEvent('nursego:close-chat'));
        }
        return;
      }
      if (state?.nursegoNavigation && state.identity === navigationIdentity) {
        const restored = makeSnapshot(
          typeof state.currentTab === 'string' ? state.currentTab : 'beranda',
          typeof state.selectedPatientId === 'string' ? state.selectedPatientId : null,
          typeof state.selectedPatientSubtab === 'string' ? state.selectedPatientSubtab : undefined,
          typeof state.selectedCareSubtab === 'string' ? state.selectedCareSubtab : undefined
        );
        lastHistorySnapshotRef.current = JSON.stringify(restored);
        setCurrentTab(restored.currentTab);
        setSelectedPatientId(restored.selectedPatientId);
        setSelectedPatientSubtab(restored.selectedPatientSubtab);
        setSelectedCareSubtab(restored.selectedCareSubtab);
        setIsNotificationOpen(false);
        return;
      }

      // If the browser reaches an entry outside NurseGo while a user is inside
      // a section, keep the gesture in the app and return to its home screen.
      const homeState = makeSnapshot('beranda', null);
      window.history.pushState(homeState, '', window.location.href);
      lastHistorySnapshotRef.current = JSON.stringify(homeState);
      setCurrentTab('beranda');
      setSelectedPatientId(null);
      setSelectedPatientSubtab(undefined);
      setSelectedCareSubtab(undefined);
      setIsNotificationOpen(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  // Initialize once per authenticated account/portal after its saved page is restored.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigationIdentity, restoredNavigationKey]);

  // Each in-app navigation becomes a browser history entry, enabling Android swipe-back.
  useEffect(() => {
    if (!navigationIdentity || restoredNavigationKey !== `nursego:last-view:${user?.id}:${role}`) return;
    const snapshot = {
      nursegoNavigation: true,
      identity: navigationIdentity,
      currentTab,
      selectedPatientId,
      selectedPatientSubtab,
      selectedCareSubtab,
    };
    const snapshotKey = JSON.stringify(snapshot);
    if (!lastHistorySnapshotRef.current) {
      lastHistorySnapshotRef.current = snapshotKey;
      return;
    }
    if (lastHistorySnapshotRef.current === snapshotKey) return;
    window.history.pushState(snapshot, '', window.location.href);
    lastHistorySnapshotRef.current = snapshotKey;
  }, [navigationIdentity, restoredNavigationKey, user?.id, role, currentTab, selectedPatientId, selectedPatientSubtab, selectedCareSubtab]);

  const loadNotifications = useCallback(async () => {
    if (!user || !role) {
      setNotifications([]);
      return;
    }

    if (isDemoMode) {
      setNotifications(role === 'nurse' ? DEMO_NOTIFICATIONS_NURSE : DEMO_NOTIFICATIONS_PATIENT);
      return;
    }

    const supabase = getSupabase();
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && data) {
        setNotifications(data as NotificationItem[]);
      } else {
        setNotifications([]);
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
      setNotifications([]);
    }
  }, [user, role, isDemoMode]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleNotificationsRealtime = useCallback(() => {
    loadNotifications();
    setRefreshNonce((prev) => prev + 1);
  }, [loadNotifications]);

  useRealtimeSubscription(
    `notifications-${user?.id || 'anon'}`,
    user && !isDemoMode ? [{ table: 'notifications', filter: `user_id=eq.${user.id}` }] : [],
    handleNotificationsRealtime,
    Boolean(user && !isDemoMode)
  );

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    if (!isDemoMode && user) {
      const supabase = getSupabase();
      await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', user.id);
    }
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (!isDemoMode && user) {
      const supabase = getSupabase();
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
    }
  };

  const handleSelectNotificationTarget = (targetRaw: string) => {
    setIsNotificationOpen(false);
    const parsed = parseLinkTarget(targetRaw);

    if (role === 'nurse') {
      if (parsed.kind === 'patient' && parsed.patientId) {
        setSelectedPatientId(parsed.patientId);
        setSelectedPatientSubtab(parsed.subtab);
        setCurrentTab('pasien');
      } else if (parsed.kind === 'tab' && parsed.tab) {
        if (parsed.tab === 'patients' || parsed.tab.startsWith('patients:')) {
          setSelectedPatientId(null);
          setSelectedPatientSubtab(undefined);
          setCurrentTab('pasien');
        } else {
          setCurrentTab(parsed.tab);
        }
      } else {
        setSelectedPatientId(null);
        setCurrentTab('pasien');
      }
    } else {
      if (parsed.kind === 'tab' && parsed.tab) {
        setCurrentTab(parsed.tab);
        if (parsed.tab === 'perawatan') {
          setSelectedCareSubtab(parsed.subtab);
        }
      } else {
        setCurrentTab('perawatan');
      }
    }
  };

  const handleSelectPatient = (pId: string) => {
    setSelectedPatientId(pId);
    setSelectedPatientSubtab(undefined);
    setCurrentTab('pasien');
  };

  const handleTabChange = (tabSpec: string) => {
    const [tab, subtab] = tabSpec.split(':');
    setCurrentTab(tab);
    if (tab !== 'pasien') {
      setSelectedPatientId(null);
      setSelectedPatientSubtab(undefined);
    }
    if (tab === 'perawatan') {
      setSelectedCareSubtab(subtab);
    } else {
      setSelectedCareSubtab(undefined);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-teal-600 flex items-center justify-center text-white mb-4 animate-pulse">
          <HeartPulse className="w-7 h-7" />
        </div>
        <p className="text-sm font-semibold text-slate-800">Menghubungkan ke NurseGo...</p>
        <p className="text-xs text-slate-400 mt-1">Memeriksa sesi akun</p>
      </div>
    );
  }

  if (isAuthCallback) {
    return (
      <>
        <AuthCallback onComplete={handleCompleteAuthCallback} />
        <OfflineIndicator />
      </>
    );
  }

  // CRITICAL: Handle password recovery in isolation BEFORE any role-based dashboard routing
  if (isPasswordRecovery) {
    return (
      <>
        <PasswordRecoveryModal
          onRedirectToLogin={(targetPortal, successMessage) => {
            if (successMessage) {
              setLoginSuccessNotice(successMessage);
            }
            if (targetPortal === 'nurse') {
              setAuthView('nurse_login');
            } else if (targetPortal === 'patient') {
              setAuthView('patient_login');
            } else {
              setAuthView('welcome');
            }
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        {authView === 'welcome' && (
          <WelcomeScreen
            onSelectRole={(selectedRole) => {
              if (selectedRole === 'nurse') {
                setAuthView('nurse_login');
              } else {
                setAuthView('patient_login');
              }
            }}
            onSelectDemo={(demoRole) => {
              loginAsDemo(demoRole);
            }}
          />
        )}

        {authView === 'nurse_login' && (
          <NurseLogin
            onBackToPortalSelector={() => {
              setLoginSuccessNotice(null);
              setAuthView('welcome');
            }}
            onGoToRegister={() => {
              setLoginSuccessNotice(null);
              setAuthView('nurse_register');
            }}
            onSelectDemo={() => loginAsDemo('nurse')}
            externalSuccessMsg={loginSuccessNotice}
            onDismissExternalSuccess={() => setLoginSuccessNotice(null)}
          />
        )}

        {authView === 'nurse_register' && (
          <NurseRegister onBackToLogin={() => setAuthView('nurse_login')} />
        )}

        {authView === 'patient_login' && (
          <PatientLogin
            onBackToPortalSelector={() => {
              setLoginSuccessNotice(null);
              setAuthView('welcome');
            }}
            onGoToActivation={() => {
              setLoginSuccessNotice(null);
              setAuthView('patient_activation');
            }}
            onSelectDemo={() => loginAsDemo('patient')}
            externalSuccessMsg={loginSuccessNotice}
            onDismissExternalSuccess={() => setLoginSuccessNotice(null)}
          />
        )}

        {authView === 'patient_activation' && (
          <PatientActivation
            onBackToLogin={() => setAuthView('patient_login')}
            onActivationSuccess={() => setAuthView('patient_login')}
          />
        )}

        <OfflineIndicator />
      </div>
    );
  }

  const unreadNotifsCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleTabChange}
        onOpenNotifications={() => {
          if (!isNotificationOpen) {
            window.history.pushState(
              { nursegoOverlay: 'notification', identity: navigationIdentity },
              '',
              window.location.href
            );
            setIsNotificationOpen(true);
          }
        }}
        unreadCount={unreadNotifsCount}
      />

      {isDemoMode && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 xl:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Mode Pratinjau Demo Offline:</strong> Data tidak disimpan ke penyimpanan online. Masuk dengan akun terdaftar untuk menyinkronkan
                data antara perawat dan pasien.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDemoLogoutConfirm(true)}
              className="self-start sm:self-center px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Mode Demo</span>
            </button>
          </div>
        </div>
      )}

      {activationBannerToken && getActivationParamsFromUrl().hasActivation && (
        <div className="bg-teal-50 border-b border-teal-200 px-4 py-2.5 text-xs text-teal-950">
          <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 xl:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2">
              <KeyRound className="w-4 h-4 text-teal-700 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Tautan aktivasi akun pasien (<strong>{activationBannerToken}</strong>) terdeteksi,
                namun Anda masih masuk sebagai <strong>{user.email}</strong>. Keluar terlebih dahulu
                untuk mengaktifkan akun pasien baru.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  setActivationBannerToken(null);
                  await signOut();
                  setAuthView('patient_activation');
                }}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold"
              >
                Keluar &amp; Buka Aktivasi
              </button>
              <button
                type="button"
                onClick={() => {
                  setActivationBannerToken(null);
                  if (typeof window !== 'undefined') {
                    const url = new URL(window.location.href);
                    url.searchParams.delete('view');
                    url.searchParams.delete('token');
                    url.searchParams.delete('email');
                    const cleanSearch = url.searchParams.toString();
                    window.history.replaceState(
                      {},
                      document.title,
                      `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`
                    );
                  }
                }}
                className="px-2.5 py-1.5 text-teal-800 hover:bg-teal-100 rounded-lg font-medium"
              >
                Abaikan
              </button>
            </div>
          </div>
        </div>
      )}

      {authError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 text-xs text-rose-900">
          <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 xl:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="p-1 text-rose-600 hover:bg-rose-100 rounded"
              aria-label="Tutup pemberitahuan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <PasskeySetupCard />

      <main key={String(role) + '-' + currentTab + '-' + (selectedPatientId || 'none')} className="nursego-page-enter flex-1 w-full max-w-[1600px] min-w-0 mx-auto px-4 sm:px-6 xl:px-8 2xl:px-10 py-6 pb-24 md:pb-8">
        {/* NURSE VIEWS */}
        {role === 'nurse' && (
          <>
            {currentTab === 'beranda' && (
              <NurseDashboard
                onSelectPatient={handleSelectPatient}
                onNavigateTab={handleTabChange}
                onOpenAddPatient={() => setIsAddPatientOpen(true)}
                refreshTrigger={refreshNonce}
              />
            )}

            {currentTab === 'pasien' &&
              (selectedPatientId ? (
                <PatientDetail
                  patientId={selectedPatientId}
                  initialTab={selectedPatientSubtab}
                  onBack={() => {
                    setSelectedPatientId(null);
                    setSelectedPatientSubtab(undefined);
                    setRefreshNonce((prev) => prev + 1);
                  }}
                />
              ) : (
                <PatientList
                  onSelectPatient={handleSelectPatient}
                  onOpenAddPatient={() => setIsAddPatientOpen(true)}
                  refreshTrigger={refreshNonce}
                />
              ))}

            {currentTab === 'peringatan' && (
              <NurseAlerts onSelectPatient={handleSelectPatient} />
            )}

            {currentTab === 'dokumentasi' && (
              <NurseDocumentation onSelectPatient={handleSelectPatient} />
            )}

            {currentTab === 'profil' && (
              <NurseProfileView />
            )}
          </>
        )}

        {/* PATIENT VIEWS */}
        {role === 'patient' && (
          <>
            {currentTab === 'beranda' && <PatientDashboard onNavigateTab={handleTabChange} />}

            {currentTab === 'perawatan' && <PatientCare initialSubTab={selectedCareSubtab} />}

            {currentTab === 'pantau' && (
              <PatientMonitoringForm
                onSuccess={() => {
                  setRefreshNonce((prev) => prev + 1);
                  handleTabChange('beranda');
                }}
              />
            )}

            {currentTab === 'riwayat' && <PatientHistory />}

            {currentTab === 'profil' && (
              <PatientProfileView />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto py-4 bg-white border-t border-slate-200 text-center text-[11px] text-slate-500 px-4">
        <p className="max-w-2xl mx-auto leading-relaxed">
          <strong>NurseGo</strong> – Sistem Informasi Pemantauan Pascaoperasi di Rumah. Bantuan
          pemantauan klinis berbasis web, bukan pengganti pemeriksaan langsung tenaga medis.
        </p>
      </footer>

      {showDemoLogoutConfirm && isDemoMode && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setShowDemoLogoutConfirm(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="demo-logout-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 animate-modal-pop" onClick={(event) => event.stopPropagation()}>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"><LogOut className="h-5 w-5" /></div>
            <h2 id="demo-logout-title" className="text-center text-base font-bold text-slate-900">Keluar dari mode demo?</h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-slate-500">Anda akan kembali ke halaman awal NurseGo. Data demo tidak akan disimpan.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setShowDemoLogoutConfirm(false)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Tetap di sini</button>
              <button type="button" onClick={() => { setShowDemoLogoutConfirm(false); void signOut(); }} className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700">Ya, keluar</button>
            </div>
          </section>
        </div>
      )}

      {/* Persistent chat access across both portals */}
      <GlobalChatLauncher />

      {/* Notification Drawer */}
      <NotificationDrawer
        isOpen={isNotificationOpen}
        onClose={() => {
          if (window.history.state?.nursegoOverlay === 'notification') {
            window.history.back();
          } else {
            setIsNotificationOpen(false);
          }
        }}
        notifications={notifications}
        role={role || 'patient'}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
        onSelectTarget={handleSelectNotificationTarget}
      />


      {/* Add Patient Modal (Nurse only) */}
      <AddPatientModal
        isOpen={isAddPatientOpen}
        onClose={() => setIsAddPatientOpen(false)}
        onPatientAdded={() => {
          setRefreshNonce((prev) => prev + 1);
        }}
      />

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
