import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import {
  BarChart3, TrendingUp, AlertCircle, RefreshCw, HeartPulse,
  Thermometer, Activity, Droplets, Flame, ChevronDown, Check,
  Wind,
} from 'lucide-react';
import { PainRecord, PatientAlert, VitalSignRecord } from '../../types/database';
import { getLocalDateInputValue } from '../../lib/dateUtils';
import { ClinicalReferencePanel, ClinicalMetric } from '../common/ClinicalReferencePanel';

export interface DashboardPatientOption {
  patientId: string;
  fullName: string;
}

interface NurseDashboardChartsProps {
  patients: DashboardPatientOption[];
  vitals: VitalSignRecord[];
  painRecords: PainRecord[];
  alerts: PatientAlert[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

type ChartMode = 'activity' | 'vitals';
type VitalMetric = 'bp' | 'temp' | 'pulse' | 'resp' | 'spo2' | 'pain';
type RangeDays = 7 | 14 | 30;

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const localDateLabel = (date: Date, includeYear = false) =>
  date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  });

const localTimeLabel = (date: Date) =>
  date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

const formatRecordDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? 'Waktu tidak tersedia'
    : date.toLocaleString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
};

interface DailyActivityPoint {
  dateKey: string;
  label: string;
  fullDate: string;
  monitoringCount: number;
  alertCount: number;
}

export function buildDailyActivitySeries(
  vitals: VitalSignRecord[],
  painRecords: PainRecord[],
  alerts: PatientAlert[],
  days: RangeDays
): DailyActivityPoint[] {
  const now = new Date();
  const buckets = new Map<string, {
    label: string;
    fullDate: string;
    monitoringKeys: Set<string>;
    alertCount: number;
  }>();

  for (let offset = days - 1; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = getLocalDateInputValue(date);
    buckets.set(key, {
      label: localDateLabel(date),
      fullDate: date.toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      }),
      monitoringKeys: new Set<string>(),
      alertCount: 0,
    });
  }

  const addMonitoring = (patientId: string, recordedAt: string) => {
    const date = new Date(recordedAt);
    if (Number.isNaN(date.getTime())) return;
    const bucket = buckets.get(getLocalDateInputValue(date));
    if (!bucket) return;
    // Use local date + minute to group measurements submitted in one monitoring session.
    const localMinute = [
      date.getFullYear(), date.getMonth(), date.getDate(),
      date.getHours(), date.getMinutes(),
    ].join('-');
    bucket.monitoringKeys.add(patientId + ':' + localMinute);
  };

  vitals.forEach((record) => addMonitoring(record.patient_id, record.recorded_at));
  painRecords.forEach((record) => addMonitoring(record.patient_id, record.recorded_at));

  alerts.forEach((alert) => {
    const date = new Date(alert.created_at);
    if (Number.isNaN(date.getTime())) return;
    const bucket = buckets.get(getLocalDateInputValue(date));
    if (bucket) bucket.alertCount += 1;
  });

  return Array.from(buckets.entries()).map(([dateKey, bucket]) => ({
    dateKey,
    label: bucket.label,
    fullDate: bucket.fullDate,
    monitoringCount: bucket.monitoringKeys.size,
    alertCount: bucket.alertCount,
  }));
}

const EmptyChart: React.FC<{ title: string; detail?: string }> = ({ title, detail }) => (
  <div className="flex h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center">
    <Activity className="mb-3 h-8 w-8 text-slate-300" />
    <p className="text-sm font-semibold text-slate-700">{title}</p>
    {detail && <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">{detail}</p>}
  </div>
);

export const NurseDashboardCharts: React.FC<NurseDashboardChartsProps> = ({
  patients, vitals, painRecords, alerts, loading, error, onRetry,
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('activity');
  const [vitalMetric, setVitalMetric] = useState<VitalMetric>('bp');
  const [rangeDays, setRangeDays] = useState<RangeDays>(14);
  const [selectedPatientId, setSelectedPatientId] = useState('all');
  const [patientPickerOpen, setPatientPickerOpen] = useState(false);

  const patientNameMap = useMemo(() => {
    const map = new Map<string, string>();
    patients.forEach((patient) => map.set(patient.patientId, patient.fullName));
    return map;
  }, [patients]);

  const effectivePatientId =
    selectedPatientId === 'all' || patientNameMap.has(selectedPatientId)
      ? selectedPatientId
      : 'all';

  // Recalculate the window on every render. A memoized "now" becomes stale:
  // Realtime can deliver a new record whose timestamp is later than the old end,
  // causing the newest measurement to be silently filtered out.
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(startOfToday);
  start.setDate(start.getDate() - (rangeDays - 1));
  const dateWindow = { start: start.getTime(), end: now.getTime() };

  const scopedVitals = useMemo(() => vitals
    .filter((record) => {
      const time = new Date(record.recorded_at).getTime();
      return Number.isFinite(time) && time >= dateWindow.start && time <= dateWindow.end &&
        (effectivePatientId === 'all' || record.patient_id === effectivePatientId);
    })
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()),
  [vitals, dateWindow, effectivePatientId]);

  const scopedPain = useMemo(() => painRecords
    .filter((record) => {
      const time = new Date(record.recorded_at).getTime();
      return Number.isFinite(time) && time >= dateWindow.start && time <= dateWindow.end &&
        (effectivePatientId === 'all' || record.patient_id === effectivePatientId);
    })
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()),
  [painRecords, dateWindow, effectivePatientId]);

  const scopedAlerts = useMemo(() => alerts.filter((record) => {
    const time = new Date(record.created_at).getTime();
    return Number.isFinite(time) && time >= dateWindow.start && time <= dateWindow.end &&
      (effectivePatientId === 'all' || record.patient_id === effectivePatientId);
  }), [alerts, dateWindow, effectivePatientId]);

  const activityData = useMemo(
    () => buildDailyActivitySeries(scopedVitals, scopedPain, scopedAlerts, rangeDays),
    [scopedVitals, scopedPain, scopedAlerts, rangeDays]
  );

  const trendData = useMemo<Array<Record<string, any>>>(() => {
    if (effectivePatientId === 'all') return [];
    if (vitalMetric === 'pain') {
      return scopedPain.map((record) => {
        const date = new Date(record.recorded_at);
        return {
          timestamp: date.getTime(),
          label: localDateLabel(date) + ' ' + localTimeLabel(date),
          detailDate: formatRecordDate(record.recorded_at),
          value: toNumber(record.pain_scale),
        };
      });
    }
    return scopedVitals.map((record) => {
      const date = new Date(record.recorded_at);
      return {
        timestamp: date.getTime(),
        label: localDateLabel(date) + ' ' + localTimeLabel(date),
        detailDate: formatRecordDate(record.recorded_at),
        systolic: toNumber(record.systolic_bp),
        diastolic: toNumber(record.diastolic_bp),
        temp: toNumber(record.body_temperature),
        pulse: toNumber(record.heart_rate),
        resp: toNumber(record.respiratory_rate),
        spo2: toNumber(record.oxygen_saturation),
      };
    });
  }, [effectivePatientId, vitalMetric, scopedVitals, scopedPain]);

  const metricConfig: Record<Exclude<VitalMetric, 'bp'>, {
    key: string; label: string; unit: string; color: string;
  }> = {
    temp: { key: 'temp', label: 'Suhu Tubuh', unit: '°C', color: '#ea580c' },
    pulse: { key: 'pulse', label: 'Denyut Nadi', unit: 'kali/menit', color: '#e11d48' },
    resp: { key: 'resp', label: 'Frekuensi Napas', unit: 'kali/menit', color: '#7c3aed' },
    spo2: { key: 'spo2', label: 'Saturasi Oksigen (SpO₂)', unit: '%', color: '#059669' },
    pain: { key: 'value', label: 'Skala Nyeri', unit: '/ 10', color: '#8b5cf6' },
  };

  const hasTrendValues = trendData.some((point) => {
    if (vitalMetric === 'bp') {
      return point.systolic !== null || point.diastolic !== null;
    }
    return toNumber(point[metricConfig[vitalMetric].key]) !== null;
  });

  const selectedPatientName = effectivePatientId === 'all'
    ? 'Semua Pasien'
    : patientNameMap.get(effectivePatientId) || 'Pasien';

  const renderTrendChart = () => {
    if (effectivePatientId === 'all') {
      return <EmptyChart
        title="Pilih satu pasien untuk melihat tren klinis"
        detail="Data tekanan darah, suhu, nadi, frekuensi napas, SpO₂, dan nyeri tidak dicampur antar pasien agar perubahan kondisi setiap orang terbaca dengan benar."
      />;
    }
    if (!hasTrendValues) {
      return <EmptyChart
        title={'Belum ada data ' + (vitalMetric === 'bp' ? 'tekanan darah' : metricConfig[vitalMetric].label.toLowerCase())}
        detail="Data yang belum dicatat akan dibiarkan kosong, bukan dianggap bernilai nol."
      />;
    }

    const config = vitalMetric === 'bp' ? null : metricConfig[vitalMetric];
    const series = vitalMetric === 'bp'
      ? [
          { key: 'systolic', name: 'Sistolik', color: '#0d9488' },
          { key: 'diastolic', name: 'Diastolik', color: '#3b82f6' },
        ]
      : [{ key: config!.key, name: config!.label, color: config!.color }];
    const values = trendData.flatMap((point) => series
      .map((item) => toNumber(point[item.key]))
      .filter((value): value is number => value !== null));
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const padding = Math.max((maxValue - minValue) * 0.18, vitalMetric === 'temp' ? 0.3 : 2);
    const low = minValue - padding;
    const high = maxValue + padding;
    const xAt = (index: number) => 58 + (trendData.length <= 1 ? 0 : index * 620 / (trendData.length - 1));
    const yAt = (value: number) => 224 - ((value - low) / (high - low || 1)) * 184;
    const referenceValues: Array<{ value: number; label: string; color: string }> = vitalMetric === 'bp'
      ? [{ value: 120, label: 'Sistolik 120', color: '#d97706' }, { value: 80, label: 'Diastolik 80', color: '#2563eb' }]
      : vitalMetric === 'pain' ? [{ value: 7, label: 'Nyeri berat (7)', color: '#d97706' }]
      : vitalMetric === 'temp' ? [{ value: 37.5, label: '37,5 °C', color: '#d97706' }]
      : vitalMetric === 'pulse' ? [{ value: 100, label: '100 kali/menit', color: '#d97706' }]
      : vitalMetric === 'resp' ? [{ value: 20, label: '20 kali/menit', color: '#d97706' }]
      : [{ value: 94, label: 'Waspada 94%', color: '#d97706' }];
    return (
      <div className="w-full min-w-0">
        <style>{`@keyframes nursegoLineDraw{to{stroke-dashoffset:0}}@keyframes nursegoPointIn{0%{opacity:0;transform:scale(.35)}100%{opacity:1;transform:scale(1)}}@keyframes nursegoBarRise{0%{transform:scaleY(.02);opacity:.35}100%{transform:scaleY(1);opacity:1}}.nursego-chart-line{animation:nursegoLineDraw 1.35s cubic-bezier(.22,.7,.25,1) both}.nursego-chart-point{transform-box:fill-box;transform-origin:center;animation:nursegoPointIn .35s ease-out both}.nursego-chart-bar{transform-box:fill-box;transform-origin:bottom;animation:nursegoBarRise .75s cubic-bezier(.2,.75,.25,1) both}@media(prefers-reduced-motion:reduce){.nursego-chart-line,.nursego-chart-point,.nursego-chart-bar{animation:none;stroke-dashoffset:0;opacity:1;transform:none}}`}</style>
        <svg viewBox="0 0 720 280" role="img" aria-label={'Grafik tren ' + (vitalMetric === 'bp' ? 'tekanan darah' : config?.label)}
          className="block h-auto min-h-[220px] w-full overflow-visible">
          {[0, 1, 2, 3, 4].map((tick) => {
            const y = 40 + tick * 46;
            const value = high - tick * (high - low) / 4;
            return <g key={tick}>
              <line x1="54" x2="690" y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
              <text x="46" y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">{value.toFixed(vitalMetric === 'temp' ? 1 : 0)}</text>
            </g>;
          })}
          {referenceValues.filter((line) => line.value >= low && line.value <= high).map((line) => (
            <g key={line.label}>
              <line x1="54" x2="690" y1={yAt(line.value)} y2={yAt(line.value)} stroke={line.color} strokeDasharray="5 4" strokeWidth="1.5" />
              <text x="686" y={Math.max(42, yAt(line.value) - 5)} textAnchor="end" fontSize="10" fill={line.color}>{line.label}</text>
            </g>
          ))}
          {series.map((item) => {
            const points = trendData.map((point, index) => {
              const value = toNumber(point[item.key]);
              return value === null ? null : xAt(index) + ',' + yAt(value);
            }).filter(Boolean).join(' ');
            return <g key={item.key + '-' + points}>
              <polyline points={points} pathLength="1" strokeDasharray="1" strokeDashoffset="1"
                className="nursego-chart-line" fill="none" stroke={item.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {trendData.map((point, index) => {
                const value = toNumber(point[item.key]);
                return value === null ? null : <circle key={index + '-' + value} className="nursego-chart-point"
                  style={{ animationDelay: (index * 55) + 'ms' }}
                  cx={xAt(index)} cy={yAt(value)} r="4" fill={item.color} stroke="white" strokeWidth="1.5">
                  <title>{point.detailDate}: {value} {vitalMetric === 'bp' ? 'mmHg' : config?.unit}</title>
                </circle>;
              })}
            </g>;
          })}
          {trendData.map((point, index) => trendData.length < 9 || index % Math.ceil(trendData.length / 7) === 0
            ? <text key={index} x={xAt(index)} y="252" textAnchor="middle" fontSize="9" fill="#64748b">{localDateLabel(new Date(point.timestamp))}</text>
            : null)}
        </svg>
        <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-slate-600">
          {series.map((item) => <span key={item.key} className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.name}
          </span>)}
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (loading) {
      return <div className="flex h-[320px] items-center justify-center gap-2 rounded-xl bg-slate-50 text-xs text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin text-teal-600" /> Memuat data grafik...
      </div>;
    }
    if (error) {
      return <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-800">
        <AlertCircle className="h-7 w-7 text-rose-600" />
        <p className="font-semibold">Data grafik tidak dapat dimuat</p>
        <p>{error}</p>
        <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">
          <RefreshCw className="h-3.5 w-3.5" /> Coba Muat Ulang
        </button>
      </div>;
    }

    if (chartMode === 'vitals') return renderTrendChart();

    const hasActivity = activityData.some((point) => point.monitoringCount > 0 || point.alertCount > 0);
    if (!hasActivity) return <EmptyChart
      title="Belum ada aktivitas pemantauan pada periode ini"
      detail="Grafik akan terisi setelah pasien atau perawat mencatat laporan pemantauan."
    />;

    const maxCount = Math.max(1, ...activityData.map((point) => Math.max(point.monitoringCount, point.alertCount)));
    return (
      <div className="w-full min-w-0 px-1">
        <style>{`@keyframes nursegoLineDraw{to{stroke-dashoffset:0}}@keyframes nursegoPointIn{0%{opacity:0;transform:scale(.35)}100%{opacity:1;transform:scale(1)}}@keyframes nursegoBarRise{0%{transform:scaleY(.02);opacity:.35}100%{transform:scaleY(1);opacity:1}}.nursego-chart-line{animation:nursegoLineDraw 1.35s cubic-bezier(.22,.7,.25,1) both}.nursego-chart-point{transform-box:fill-box;transform-origin:center;animation:nursegoPointIn .35s ease-out both}.nursego-chart-bar{transform-box:fill-box;transform-origin:bottom;animation:nursegoBarRise .75s cubic-bezier(.2,.75,.25,1) both}@media(prefers-reduced-motion:reduce){.nursego-chart-line,.nursego-chart-point,.nursego-chart-bar{animation:none;stroke-dashoffset:0;opacity:1;transform:none}}`}</style>
        <svg viewBox="0 0 720 300" role="img" aria-label="Grafik aktivitas pemantauan dan peringatan"
          className="block h-auto min-h-[220px] w-full">
          {[0, 1, 2, 3, 4].map((tick) => {
            const y = 238 - tick * 48;
            return <g key={tick}>
              <line x1="48" x2="700" y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
              <text x="38" y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">{Math.round(maxCount * tick / 4)}</text>
            </g>;
          })}
          {activityData.map((point, index) => {
            const slot = 652 / Math.max(activityData.length, 1);
            const barWidth = Math.max(4, Math.min(18, slot * 0.32));
            const x = 48 + index * slot + slot / 2;
            const monitoringHeight = point.monitoringCount / maxCount * 192;
            const alertHeight = point.alertCount / maxCount * 192;
            return <g key={point.dateKey}>
              <rect className="nursego-chart-bar" style={{ animationDelay: (index * 35) + 'ms' }} x={x - barWidth - 1} y={238 - monitoringHeight} width={barWidth} height={Math.max(point.monitoringCount ? 2 : 0, monitoringHeight)} rx="3" fill="#0d9488">
                <title>{point.fullDate}: {point.monitoringCount} laporan monitoring</title>
              </rect>
              <rect className="nursego-chart-bar" style={{ animationDelay: (index * 35 + 80) + 'ms' }} x={x + 1} y={238 - alertHeight} width={barWidth} height={Math.max(point.alertCount ? 2 : 0, alertHeight)} rx="3" fill="#f97316">
                <title>{point.fullDate}: {point.alertCount} peringatan</title>
              </rect>
              {(activityData.length <= 10 || index % Math.ceil(activityData.length / 7) === 0) &&
                <text x={x} y="260" textAnchor="middle" fontSize="9" fill="#64748b">{point.label}</text>}
            </g>;
          })}
        </svg>
        <div className="mt-1 flex flex-wrap justify-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />Laporan Monitoring</span>
          <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />Peringatan</span>
        </div>
      </div>
    );
  };

  return (
    <section className="w-full min-w-0 overflow-visible rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <BarChart3 className="h-4 w-4 text-teal-600" />
            Grafik Pemantauan Klinis Pasien
          </h2>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Ringkasan aktivitas seluruh pasien atau tren tanda vital pasien secara individual.
          </p>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {patients.length > 0 && (
            <div className="relative z-[95] min-w-0">
              <button type="button" aria-label="Pilih pasien untuk grafik"
                aria-expanded={patientPickerOpen}
                onClick={() => setPatientPickerOpen((open) => !open)}
                className="inline-flex min-h-10 max-w-[min(260px,calc(100vw-48px))] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
                <span className="truncate">{effectivePatientId === 'all' ? 'Semua Pasien (' + patients.length + ')' : selectedPatientName}</span>
                <ChevronDown className={'h-3.5 w-3.5 shrink-0 transition-transform ' + (patientPickerOpen ? 'rotate-180' : '')} />
              </button>
              {patientPickerOpen && createPortal(
                <>
                  <button type="button" aria-label="Tutup pilihan pasien"
                    className="fixed inset-0 z-[9998] cursor-default bg-slate-950/15"
                    onClick={() => setPatientPickerOpen(false)} />
                  <div role="listbox" aria-label="Daftar pasien grafik"
                    className="fixed left-1/2 top-1/2 z-[9999] max-h-[min(60vh,420px)] w-[min(360px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                    <button type="button" role="option" aria-selected={effectivePatientId === 'all'}
                      onClick={() => { setSelectedPatientId('all'); setPatientPickerOpen(false); }}
                      className={'flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-xs ' + (effectivePatientId === 'all' ? 'bg-teal-50 font-bold text-teal-800' : 'text-slate-700 hover:bg-slate-50')}>
                      Semua Pasien ({patients.length})
                      {effectivePatientId === 'all' && <Check className="h-3.5 w-3.5" />}
                    </button>
                    {patients.map((patient) => (
                      <button key={patient.patientId} type="button" role="option"
                        aria-selected={effectivePatientId === patient.patientId}
                        onClick={() => { setSelectedPatientId(patient.patientId); setPatientPickerOpen(false); }}
                        className={'flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-xs ' + (effectivePatientId === patient.patientId ? 'bg-teal-50 font-bold text-teal-800' : 'text-slate-700 hover:bg-slate-50')}>
                        <span className="truncate">{patient.fullName}</span>
                        {effectivePatientId === patient.patientId && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </>,
                document.body
              )}
            </div>
          )}

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {([7, 14, 30] as const).map((days) => (
              <button key={days} type="button" onClick={() => setRangeDays(days)}
                aria-pressed={rangeDays === days}
                className={'rounded-lg px-2.5 py-2 text-[11px] font-semibold ' + (rangeDays === days ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
                {days} Hari
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setChartMode('activity')}
            aria-pressed={chartMode === 'activity'}
            className={'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ' + (chartMode === 'activity' ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>
            <BarChart3 className="h-3.5 w-3.5" /> Aktivitas
          </button>
          <button type="button" onClick={() => setChartMode('vitals')}
            aria-pressed={chartMode === 'vitals'}
            className={'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ' + (chartMode === 'vitals' ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>
            <TrendingUp className="h-3.5 w-3.5" /> Tren Klinis
          </button>
        </div>

        {chartMode === 'vitals' && (
          <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1">
            {([
              { id: 'bp', label: 'Tekanan Darah', icon: HeartPulse },
              { id: 'temp', label: 'Suhu', icon: Thermometer },
              { id: 'pulse', label: 'Nadi', icon: Activity },
              { id: 'resp', label: 'Napas', icon: Wind },
              { id: 'spo2', label: 'SpO₂', icon: Droplets },
              { id: 'pain', label: 'Nyeri', icon: Flame },
            ] as const).map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" onClick={() => setVitalMetric(item.id)}
                  aria-pressed={vitalMetric === item.id}
                  className={'inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-semibold ' + (vitalMetric === item.id ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>
                  <Icon className="h-3 w-3" /> {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 min-w-0 rounded-xl border border-slate-100 bg-slate-50/50 p-2 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2 text-[10px] text-slate-500">
          <span>{chartMode === 'activity' ? 'Data seluruh pasien' : 'Data pasien terpilih'}</span>
          <span className="tabular-nums">
            {scopedVitals.length} data tanda vital · {scopedPain.length} data nyeri · {scopedAlerts.length} peringatan
          </span>
        </div>
        {chartMode === 'vitals' && effectivePatientId !== 'all' && (
          <div className="mb-2 px-2 text-xs font-semibold text-slate-700">
            {selectedPatientName}
            <span className="ml-2 font-normal text-slate-400">· {rangeDays} hari terakhir</span>
          </div>
        )}
        {renderContent()}
        {chartMode === 'vitals' && effectivePatientId !== 'all' && hasTrendValues && (
          <div className="mt-3">
            <ClinicalReferencePanel metric={vitalMetric as ClinicalMetric} />
          </div>
        )}
      </div>
    </section>
  );
};
