/**
 * Nurse Documentation Overview in NurseGo
 *
 * - Displays all nursing care plans across nurse's patients
 * - Search by patient name or diagnosis
 * - Allows creating new SOAP care plans directly from this page
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSupabase } from '../../lib/supabaseClient';
import { useRealtimeSubscription } from '../../hooks/useRealtimeSubscription';
import { fetchNurseRelationships } from '../../lib/nurseRelationships';
import { DEMO_PATIENTS } from '../../data/mockData';
import { getCareDiagnosisTemplate, getCareDiagnosisTemplates, getSurgerySop } from '../../data/nursingCareCatalog';
import { FileText, RefreshCw, ArrowRight, Plus, Search, AlertCircle, ChevronDown, Check } from 'lucide-react';

interface NurseDocumentationProps {
  onSelectPatient: (patientId: string) => void;
}

export const NurseDocumentation: React.FC<NurseDocumentationProps> = ({ onSelectPatient }) => {
  const { user, isDemoMode } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [carePlans, setCarePlans] = useState<any[]>([]);
  const [assignedPatients, setAssignedPatients] = useState<{ id: string; full_name: string; surgery_name?: string; medical_record_number?: string }[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create new care plan form
  const [isCreating, setIsCreating] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [subjectiveData, setSubjectiveData] = useState('');
  const [objectiveData, setObjectiveData] = useState('');
  const [assessment, setAssessment] = useState('');
  const [nursingDiagnosis, setNursingDiagnosis] = useState('');
  const [selectedCareTemplateId, setSelectedCareTemplateId] = useState('');
  const [showDiagnosisPicker, setShowDiagnosisPicker] = useState(false);
  const [diagnosisSearch, setDiagnosisSearch] = useState('');
  const [goalsOutcomes, setGoalsOutcomes] = useState('');
  const [interventions, setInterventions] = useState('');
  const [procedureProtocol, setProcedureProtocol] = useState('');
  const [implementation, setImplementation] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const [soapS, setSoapS] = useState('');
  const [soapO, setSoapO] = useState('');
  const [soapA, setSoapA] = useState('');
  const [soapP, setSoapP] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCarePlans = useCallback(async () => {
    if (!user) return;

    if (isDemoMode) {
      const demoPlans = DEMO_PATIENTS.flatMap((dp) =>
        dp.carePlans.map((cp) => ({
          ...cp,
          patient: { ...dp.profile, patient_profile: dp.patient_profile },
        }))
      );
      setCarePlans(demoPlans);
      setAssignedPatients(DEMO_PATIENTS.map((dp) => ({ id: dp.profile.id, full_name: dp.profile.full_name, surgery_name: dp.surgery?.surgery_type?.name, medical_record_number: dp.patient_profile.medical_record_number })));
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    const supabase = getSupabase();

    try {
      const [{ data, error }, relResult] = await Promise.all([
        supabase
          .from('nursing_care_plans')
          .select('*')
          .eq('nurse_id', user.id)
          .order('created_at', { ascending: false }),
        fetchNurseRelationships(supabase, user.id),
      ]);

      if (error) throw error;
      if (relResult.error) throw new Error(relResult.error);

      const assignIds = relResult.active.map((a) => a.patient_id);
      const cpPatientIds = (data || []).map((cp: any) => cp.patient_id);
      const allPatientIds = Array.from(new Set([...assignIds, ...cpPatientIds]));

      let profiles: any[] = [];
      let patientProfiles: any[] = [];
      let surgeries: any[] = [];
      if (allPatientIds.length > 0) {
        const [{ data: profData, error: profErr }, { data: patientProfileData, error: patientProfileErr }, { data: surgeryData, error: surgeryErr }] = await Promise.all([
          supabase.from('profiles').select('id, full_name, email').in('id', allPatientIds),
          supabase.from('patient_profiles').select('id, medical_record_number').in('id', allPatientIds),
          supabase.from('patient_surgeries').select('patient_id, surgery_date, surgery_type:surgery_types(name)').in('patient_id', allPatientIds).order('surgery_date', { ascending: false }),
        ]);
        if (profErr) setErrorMsg(`Sebagian data nama pasien gagal dimuat: ${profErr.message}`);
        if (patientProfileErr) setErrorMsg(`Nomor rekam medis pasien gagal dimuat: ${patientProfileErr.message}`);
        if (surgeryErr) setErrorMsg(`Jenis operasi pasien belum dapat dimuat: ${surgeryErr.message}`);
        profiles = profData || [];
        patientProfiles = patientProfileData || [];
        surgeries = surgeryData || [];
      }

      setAssignedPatients(
        assignIds.map((pid: string) => {
          const p = profiles.find((pr) => pr.id === pid);
          const surgery = surgeries.find((item) => item.patient_id === pid);
          const patientProfile = patientProfiles.find((item) => item.id === pid);
          return { id: pid, full_name: p?.full_name || 'Pasien', surgery_name: surgery?.surgery_type?.name, medical_record_number: patientProfile?.medical_record_number || '' };
        })
      );
      setSelectedPatientId((prev) => (assignIds.includes(prev) ? prev : assignIds[0] || ''));

      const merged = (data || []).map((cp: any) => ({
        ...cp,
        patient: { ...profiles.find((p) => p.id === cp.patient_id), patient_profile: patientProfiles.find((p) => p.id === cp.patient_id) },
      }));
      setCarePlans(merged);
    } catch (err: any) {
      setErrorMsg(`Gagal memuat dokumentasi: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [user, isDemoMode]);

  useEffect(() => {
    fetchCarePlans();
  }, [fetchCarePlans]);

  useRealtimeSubscription(
    `nurse-docs-${user?.id || 'anon'}`,
    user && !isDemoMode
      ? [
          { table: 'nursing_care_plans', filter: `nurse_id=eq.${user.id}` },
          { table: 'patient_nurse_assignments', filter: `nurse_id=eq.${user.id}` },
          { table: 'patient_profiles' },
        ]
      : [],
    fetchCarePlans,
    Boolean(user && !isDemoMode)
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedPatientId || !selectedCareTemplateId || !assessment.trim() || !nursingDiagnosis.trim() || isDemoMode) return;
    setSaving(true);
    setErrorMsg(null);
    const supabase = getSupabase();
    try {
      const fullPayload = {
        patient_id: selectedPatientId,
        nurse_id: user.id,
        subjective_data: subjectiveData.trim() || null,
        objective_data: objectiveData.trim() || null,
        assessment: assessment.trim(),
        nursing_diagnosis: nursingDiagnosis.trim(),
        diagnosis_code: getCareDiagnosisTemplate(selectedCareTemplateId)?.code || null,
        diagnosis_label: getCareDiagnosisTemplate(selectedCareTemplateId)?.name || nursingDiagnosis.trim(),
        goals_outcomes: goalsOutcomes.trim(),
        interventions: interventions.trim(),
        procedure_protocol: procedureProtocol.trim() || null,
        implementation: implementation.trim(),
        evaluation: [soapS.trim() ? `S: ${soapS.trim()}` : '', soapO.trim() ? `O: ${soapO.trim()}` : '', soapA.trim() ? `A: ${soapA.trim()}` : '', soapP.trim() ? `P: ${soapP.trim()}` : ''].filter(Boolean).join('\n') || evaluation.trim(),
        soap_s: soapS.trim() || null,
        soap_o: soapO.trim() || null,
        soap_a: soapA.trim() || null,
        soap_p: soapP.trim() || null,
      };

      let { error } = await supabase.from('nursing_care_plans').insert(fullPayload);
      if (
        error &&
        (error.message.includes('subjective_data') ||
          error.message.includes('objective_data') ||
          error.code === 'PGRST204' ||
          error.code === '42703')
      ) {
        const combinedAssessment = [
          subjectiveData.trim() ? `S: ${subjectiveData.trim()}` : '',
          objectiveData.trim() ? `O: ${objectiveData.trim()}` : '',
          `A: ${assessment.trim()}`,
        ]
          .filter(Boolean)
          .join('\n');
        const { subjective_data: _s, objective_data: _o, ...legacyPayload } = fullPayload;
        const retry = await supabase.from('nursing_care_plans').insert({
          ...legacyPayload,
          assessment: combinedAssessment,
        });
        error = retry.error;
      }
      if (error) throw error;

      setIsCreating(false);
      setSubjectiveData('');
      setObjectiveData('');
      setAssessment('');
      setNursingDiagnosis('');
      setSelectedCareTemplateId('');
      setShowDiagnosisPicker(false);
      setDiagnosisSearch('');
      setGoalsOutcomes('');
      setInterventions('');
      setImplementation('');
      setEvaluation('');
      setSoapS('');
      setSoapO('');
      setSoapA('');
      setSoapP('');
      fetchCarePlans();
    } catch (err: any) {
      setErrorMsg(`Gagal menyimpan dokumentasi: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const selectedPatient = assignedPatients.find((patient) => patient.id === selectedPatientId);

  useEffect(() => {
    const sop = getSurgerySop(selectedPatient?.surgery_name);
    setProcedureProtocol(sop ? sop.steps.map((step, index) => `${index + 1}. ${step}`).join('\n') : '');
    setSelectedCareTemplateId('');
  }, [selectedPatientId, assignedPatients]);

  const filtered = carePlans.filter(
    (cp) =>
      (cp.patient?.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (cp.patient?.patient_profile?.medical_record_number || '').toLowerCase().includes(search.toLowerCase()) ||
      (cp.nursing_diagnosis || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Dokumentasi Asuhan Keperawatan
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Arsip pengkajian, diagnosis (SDKI), intervensi (SIKI), dan evaluasi (SOAP).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchCarePlans()}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            title="Muat ulang dokumentasi"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {!isDemoMode && assignedPatients.length > 0 && (
            <button
              onClick={() => setIsCreating(!isCreating)}
              className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tulis Catatan Baru</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isCreating && (
        <form onSubmit={handleCreate} className="bg-white p-5 rounded-xl border-2 border-teal-500 space-y-3 text-xs">
          <div className="font-bold text-sm text-teal-900">Buat Dokumentasi Asuhan Baru</div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Pilih Pasien *</label>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
            >
              {assignedPatients.map((ap) => (
                <option key={ap.id} value={ap.id}>
                  {ap.full_name}{ap.medical_record_number ? ` · No. RM: ${ap.medical_record_number}` : ' · No. RM belum diisi'}
                </option>
              ))}
            </select>
          </div>
          {selectedPatient?.surgery_name && (
            <p className="text-[11px] text-teal-800 bg-teal-50 border border-teal-100 rounded-lg px-3 py-2">
              Jenis operasi pasien: <strong>{selectedPatient.surgery_name}</strong>. Daftar diagnosis dan panduan SOP disesuaikan dengan data operasi ini.
            </p>
          )}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Pilih Diagnosis Keperawatan (SDKI) *</label>
            <div className="relative">
              <button type="button" onClick={() => { setShowDiagnosisPicker((value) => !value); setDiagnosisSearch(''); }} aria-expanded={showDiagnosisPicker} aria-haspopup="listbox" className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${selectedCareTemplateId ? 'border-teal-300 bg-teal-50/70' : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50'}`}>
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Diagnosis terpilih</span>
                  <span className={`mt-0.5 block truncate text-sm font-bold ${selectedCareTemplateId ? 'text-teal-900' : 'text-slate-500'}`}>{getCareDiagnosisTemplate(selectedCareTemplateId) ? `${getCareDiagnosisTemplate(selectedCareTemplateId)?.code} · ${getCareDiagnosisTemplate(selectedCareTemplateId)?.name}` : 'Pilih diagnosis berdasarkan hasil pengkajian'}</span>
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${showDiagnosisPicker ? 'rotate-180' : ''}`} />
              </button>
              {showDiagnosisPicker && (
                <div className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  <div className="border-b border-slate-100 bg-slate-50 p-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input value={diagnosisSearch} onChange={(e) => setDiagnosisSearch(e.target.value)} autoFocus placeholder="Cari nama atau kode diagnosis..." aria-label="Cari diagnosis keperawatan" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100" />
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-500">Pilihan mengikuti jenis operasi pasien. Tetapkan diagnosis berdasarkan data pengkajian, bukan semata-mata jenis operasi.</p>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-2" role="listbox" aria-label="Daftar diagnosis keperawatan">
                    {getCareDiagnosisTemplates(selectedPatient?.surgery_name).filter((template) => `${template.code} ${template.name} ${template.category}`.toLowerCase().includes(diagnosisSearch.trim().toLowerCase())).map((template) => (
                      <button key={template.id} type="button" role="option" aria-selected={selectedCareTemplateId === template.id} onClick={() => {
                        setSelectedCareTemplateId(template.id);
                        setNursingDiagnosis(template.diagnosisDraft);
                        setGoalsOutcomes(`${template.outcomeName} (${template.outcomeCode})\nKriteria hasil: ${template.outcomeIndicators.join('; ')}\nTarget dan waktu evaluasi ditetapkan berdasarkan kondisi pasien.`);
                        const groups = template.interventionGroups;
                        setInterventions(`${template.interventionName} (${template.interventionCode})\nObservasi: ${groups.observasi.join('; ')}\nTerapeutik: ${groups.terapeutik.join('; ')}\nEdukasi: ${groups.edukasi.join('; ')}\nKolaborasi: ${groups.kolaborasi.join('; ')}`);
                        setShowDiagnosisPicker(false); setDiagnosisSearch('');
                      }} className={`mb-1 flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors ${selectedCareTemplateId === template.id ? 'bg-teal-50 text-teal-950 ring-1 ring-teal-200' : 'text-slate-700 hover:bg-slate-50'}`}>
                        <span className="min-w-0"><span className="block text-[10px] font-bold tracking-wide text-teal-700">{template.code} · {template.category}</span><span className="mt-0.5 block text-sm font-semibold">{template.name}</span><span className="mt-0.5 block text-[10px] text-slate-500">Luaran: {template.outcomeName}</span></span>
                        {selectedCareTemplateId === template.id && <Check className="h-4 w-4 shrink-0 text-teal-600" />}
                      </button>
                    ))}
                    {getCareDiagnosisTemplates(selectedPatient?.surgery_name).filter((template) => `${template.code} ${template.name} ${template.category}`.toLowerCase().includes(diagnosisSearch.trim().toLowerCase())).length === 0 && <p className="p-5 text-center text-xs text-slate-500">Diagnosis tidak ditemukan. Coba kata kunci lain.</p>}
                  </div>
                </div>
              )}
            </div>
            {nursingDiagnosis && <p className="mt-2 text-[11px] text-slate-600">{nursingDiagnosis}</p>}
            {selectedCareTemplateId && <p className="mt-1 text-[11px] text-amber-700">{getCareDiagnosisTemplate(selectedCareTemplateId)?.clinicalCheck}</p>}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Data Subjektif (S)</label>
              <textarea rows={2} value={subjectiveData} onChange={(e) => setSubjectiveData(e.target.value)} placeholder="Keluhan yang disampaikan pasien (nyeri, mual, dll)..." className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Data Objektif (O)</label>
              <textarea rows={2} value={objectiveData} onChange={(e) => setObjectiveData(e.target.value)} placeholder="Hasil observasi tanda vital, kondisi luka, skala nyeri..." className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pengkajian & Analisis (A) *</label>
              <textarea required rows={2} value={assessment} onChange={(e) => setAssessment(e.target.value)} className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Luaran Keperawatan (SLKI)</label>
              {getCareDiagnosisTemplate(selectedCareTemplateId) ? (
                <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4 space-y-2">
                  <p className="font-bold text-sky-950">{getCareDiagnosisTemplate(selectedCareTemplateId)?.outcomeName}</p>
                  <p className="text-[11px] font-semibold text-slate-600">Kode: {getCareDiagnosisTemplate(selectedCareTemplateId)?.outcomeCode}</p>
                  <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-700">
                    {getCareDiagnosisTemplate(selectedCareTemplateId)?.outcomeIndicators.map((item, index) => <li key={index}>{item}</li>)}
                  </ul>
                  <p className="text-[10px] text-slate-500">Target nilai dan waktu pencapaian ditetapkan per pasien berdasarkan hasil pengkajian.</p>
                </div>
              ) : <p className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-500">Pilih diagnosis terlebih dahulu untuk menampilkan luaran yang sesuai.</p>}
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Intervensi Keperawatan (SIKI)</label>
              {getCareDiagnosisTemplate(selectedCareTemplateId) ? (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
                  <div><p className="font-bold text-indigo-950">{getCareDiagnosisTemplate(selectedCareTemplateId)?.interventionName}</p><p className="text-[11px] text-slate-500">Kode: {getCareDiagnosisTemplate(selectedCareTemplateId)?.interventionCode}</p></div>
                  {(['observasi', 'terapeutik', 'edukasi', 'kolaborasi'] as const).map((group) => (
                    <div key={group}>
                      <p className="font-semibold text-slate-700 capitalize">{group}</p>
                      <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-700">
                        {getCareDiagnosisTemplate(selectedCareTemplateId)?.interventionGroups[group].map((item, index) => <li key={index}>{item}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : <p className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-500">Pilih diagnosis terlebih dahulu untuk menampilkan intervensi yang sesuai.</p>}
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-2">Panduan Pemantauan Pascaoperasi</label>
              <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4 space-y-3">
                <p className="text-[11px] text-slate-600">Panduan ringkas sesuai jenis operasi pasien. Seluruh poin ditampilkan langsung.</p>
                <ol className="list-decimal pl-5 space-y-2 text-[11px] leading-relaxed text-slate-700">
                  {getSurgerySop(selectedPatient?.surgery_name)?.steps.map((step, index) => <li key={index}>{step}</li>)}
                </ol>
                {getSurgerySop(selectedPatient?.surgery_name)?.escalation?.length ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="font-bold text-amber-900 mb-1">Tanda bahaya yang perlu dieskalasikan</p>
                    <ul className="list-disc pl-5 space-y-1 text-[11px] text-amber-900">
                      {getSurgerySop(selectedPatient?.surgery_name)?.escalation.map((item, index) => <li key={index}>{item}</li>)}
                    </ul>
                  </div>
                ) : null}
                <p className="text-[10px] text-slate-500">Panduan edukatif NurseGo, bukan SOP resmi fasilitas atau pengganti instruksi dokter/operator.</p>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pelaksanaan / Implementasi Keperawatan</label>
              <textarea rows={2} value={implementation} onChange={(e) => setImplementation(e.target.value)} placeholder="Tuliskan tindakan yang benar-benar dilaksanakan, waktu pelaksanaan, dan respons langsung pasien. Contoh: membantu pasien berjalan 5 meter dengan walker; pasien toleransi baik." className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="space-y-2">
            <div><p className="font-bold text-slate-800">Evaluasi / Catatan Perkembangan (SOAP)</p><p className="text-[10px] text-slate-500">Catat respons pasien setelah tindakan. Implementasi dicatat terpisah pada bagian pelaksanaan.</p></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><label className="block font-semibold text-slate-700 mb-1">S — Subjektif</label><textarea rows={3} value={soapS} onChange={(e) => setSoapS(e.target.value)} placeholder="Keluhan atau respons pasien..." className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">O — Objektif</label><textarea rows={3} value={soapO} onChange={(e) => setSoapO(e.target.value)} placeholder="Hasil observasi atau pengukuran..." className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">A — Analisis</label><textarea rows={3} value={soapA} onChange={(e) => setSoapA(e.target.value)} placeholder="Status masalah dibandingkan luaran..." className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">P — Perencanaan</label><textarea rows={3} value={soapP} onChange={(e) => setSoapP(e.target.value)} placeholder="Rencana tindak lanjut..." className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" /></div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIsCreating(false)} className="px-3 py-1.5 text-slate-600">Batal</button>
            <button type="submit" disabled={saving} className="px-4 py-1.5 bg-teal-600 text-white rounded-lg font-semibold">
              {saving ? 'Menyimpan...' : 'Simpan Dokumentasi'}
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan nama pasien atau diagnosis keperawatan..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto text-teal-600 mb-2" />
            <span>Mengambil arsip dokumentasi keperawatan...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-slate-300" />
            <p className="font-medium text-slate-700">Belum ada dokumentasi asuhan keperawatan.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((cp) => (
              <div key={cp.id} className="p-5 space-y-3 hover:bg-slate-50/50 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center flex-wrap gap-2">
                    <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm text-slate-900">{cp.patient?.full_name || 'Pasien'}</span>
                    <span className="text-[11px] font-mono text-teal-700">No. RM: {cp.patient?.patient_profile?.medical_record_number || 'Belum diisi'}</span>
                    {cp.patient?.email && <span className="text-xs text-slate-400">({cp.patient.email})</span>}
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {new Date(cp.created_at).toLocaleDateString('id-ID')}{' '}
                    {new Date(cp.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-slate-500 font-semibold">Diagnosis Keperawatan:</span>
                  <p className="text-xs font-bold text-teal-900 mt-0.5">{cp.nursing_diagnosis}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100 text-slate-700">
                  {cp.subjective_data && (
                    <div>
                      <strong>Data Subjektif (S):</strong>
                      <p className="text-[11px] text-slate-600 mt-0.5">{cp.subjective_data}</p>
                    </div>
                  )}
                  {cp.objective_data && (
                    <div>
                      <strong>Data Objektif (O):</strong>
                      <p className="text-[11px] text-slate-600 mt-0.5">{cp.objective_data}</p>
                    </div>
                  )}
                  <div>
                    <strong>Pengkajian:</strong>
                    <p className="text-[11px] text-slate-600 mt-0.5">{cp.assessment}</p>
                  </div>
                  {cp.goals_outcomes && (
                    <div>
                      <strong>Luaran (SLKI):</strong>
                      <p className="text-[11px] text-slate-600 mt-0.5">{cp.goals_outcomes}</p>
                    </div>
                  )}
                  <div>
                    <strong>Intervensi (SIKI):</strong>
                    <p className="text-[11px] text-slate-600 mt-0.5 whitespace-pre-line">{cp.interventions || '-'}</p>
                  </div>
                  {cp.procedure_protocol && (
                    <div className="md:col-span-2">
                      <strong>Panduan SOP:</strong>
                      <p className="text-[11px] text-slate-600 mt-0.5 whitespace-pre-line">{cp.procedure_protocol}</p>
                    </div>
                  )}
                  {cp.implementation && (
                    <div>
                      <strong>Implementasi:</strong>
                      <p className="text-[11px] text-slate-600 mt-0.5">{cp.implementation}</p>
                    </div>
                  )}
                </div>

                {(cp.soap_s || cp.soap_o || cp.soap_a || cp.soap_p || cp.evaluation) && (
                  <div className="text-xs text-teal-900 bg-teal-50/70 p-3 rounded-lg border border-teal-100 space-y-2">
                    <strong>Evaluasi / Catatan Perkembangan (SOAP)</strong>
                    {cp.soap_s || cp.soap_o || cp.soap_a || cp.soap_p ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div><b>S — Subjektif</b><p className="whitespace-pre-line">{cp.soap_s || '-'}</p></div>
                        <div><b>O — Objektif</b><p className="whitespace-pre-line">{cp.soap_o || '-'}</p></div>
                        <div><b>A — Analisis</b><p className="whitespace-pre-line">{cp.soap_a || '-'}</p></div>
                        <div><b>P — Perencanaan</b><p className="whitespace-pre-line">{cp.soap_p || '-'}</p></div>
                      </div>
                    ) : <p className="whitespace-pre-line">{cp.evaluation}</p>}
                  </div>
                )}

                <div className="pt-1">
                  <button
                    onClick={() => onSelectPatient(cp.patient_id)}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
                  >
                    <span>Lihat Rekam Medis Pasien</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
