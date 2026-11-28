import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VitalSignRecord, PainRecord } from '../../types/database';
import { HeartPulse, Activity, Thermometer, Flame, Wind, Droplets } from 'lucide-react';
import { ClinicalReferencePanel } from './ClinicalReferencePanel';

interface MetricChartProps {
  vitals: VitalSignRecord[];
  painRecords?: PainRecord[];
  isPatientView?: boolean;
}

type TimeRange = '7' | '14' | '30' | 'all';
type MetricKey = 'bp' | 'temp' | 'pulse' | 'resp' | 'spo2' | 'pain';
type ChartPoint = {
  id: string;
  label: string;
  fullDate: string;
  values: Record<string, number | null>;
};
type ChartSeries = { key: string; label: string; color: string };

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatDate = (iso: string, includeTime = false) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  const day = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  return includeTime
    ? day + ' ' + date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : day;
};

const formatFullDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Waktu tidak tersedia';
  return date.toLocaleString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

function ResponsiveTrendChart({
  data,
  series,
  min,
  max,
  unit,
  referenceLines = [],
  decimals = 0,
}: {
  data: ChartPoint[];
  series: ChartSeries[];
  min: number;
  max: number;
  unit: string;
  referenceLines?: Array<{ value: number; label: string; color: string }>;
  decimals?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const update = () => {
      const nextWidth = Math.floor(node.getBoundingClientRect().width);
      if (nextWidth > 0) setWidth(nextWidth);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setSelected(null);
  }, [data]);

  const chartHeight = 270;
  const left = 48;
  const right = Math.max(left + 100, width - 16);
  const top = 18;
  const bottom = 218;
  const safeRange = max > min ? max - min : 1;
  const xAt = (index: number) =>
    data.length <= 1 ? (left + right) / 2 : left + (index * (right - left)) / (data.length - 1);
  const yAt = (value: number) => bottom - ((value - min) / safeRange) * (bottom - top);
  const ticks = Array.from({ length: 5 }, (_, index) => max - (safeRange * index) / 4);
  const formatTick = (value: number) => decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));

  const pathFor = (key: string) => {
    let path = '';
    let drawing = false;
    data.forEach((point, index) => {
      const value = point.values[key];
      if (value === null || value === undefined || !Number.isFinite(value)) {
        drawing = false;
        return;
      }
      path += (drawing ? ' L ' : ' M ') + xAt(index) + ' ' + yAt(value);
      drawing = true;
    });
    return path.trim();
  };

  const labelIndexes = data.length <= 5
    ? data.map((_, index) => index)
    : Array.from(new Set([0, Math.round((data.length - 1) / 2), data.length - 1]));

  return (
    <div ref={containerRef} className="w-full min-w-0">
      <svg
        viewBox={'0 0 ' + width + ' ' + chartHeight}
        role="img"
        aria-label="Grafik perkembangan hasil pemantauan"
        className="block w-full h-[250px] sm:h-[270px] overflow-visible"
      >
        {ticks.map((tick, index) => {
          const y = top + (index * (bottom - top)) / 4;
          return (
            <g key={'tick-' + index}>
              <line x1={left} x2={right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
              <text x={left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                {formatTick(tick)}
              </text>
            </g>
          );
        })}

        {referenceLines.filter((line) => line.value >= min && line.value <= max).map((line) => (
          <g key={line.label}>
            <line x1={left} x2={right} y1={yAt(line.value)} y2={yAt(line.value)}
              stroke={line.color} strokeDasharray="5 4" strokeWidth="1.5" />
            <text x={right - 2} y={Math.max(top + 11, yAt(line.value) - 5)}
              textAnchor="end" fontSize="10" fill={line.color}>{line.label}</text>
          </g>
        ))}

        {series.map((item) => (
          <path key={item.key} d={pathFor(item.key)} fill="none" stroke={item.color}
            strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"
            className="nursego-patient-chart-line" />
        ))}

        {data.map((point, index) => (
          <g key={point.id}>
            {series.map((item) => {
              const value = point.values[item.key];
              if (value === null || value === undefined || !Number.isFinite(value)) return null;
              return (
                <circle key={item.key} cx={xAt(index)} cy={yAt(value)}
                  r={selected === index ? 6 : 4.2} fill={item.color} stroke="#fff" strokeWidth="2"
                  role="button" tabIndex={0}
                  aria-label={point.fullDate + ', ' + item.label + ': ' + value + ' ' + unit}
                  onClick={() => setSelected(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelected(index);
                    }
                  }}
                  style={{ cursor: 'pointer', outline: 'none' }}>
                  <title>{point.fullDate}: {item.label} {value} {unit}</title>
                </circle>
              );
            })}
          </g>
        ))}

        {labelIndexes.map((index) => (
          <text key={'date-' + index} x={xAt(index)} y="244" textAnchor="middle"
            fontSize="10" fill="#64748b">{data[index].label}</text>
        ))}
      </svg>

      <div className="mt-1 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[11px] text-slate-600">
        {series.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            {item.label}
          </span>
        ))}
      </div>

      {selected !== null && data[selected] && (
        <div className="mt-3 rounded-lg border border-teal-100 bg-white px-3 py-2 text-xs">
          <div className="mb-1 font-semibold text-slate-700">{data[selected].fullDate}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {series.map((item) => {
              const value = data[selected].values[item.key];
              return value === null || value === undefined ? null : (
                <span key={item.key} className="tabular-nums text-slate-600">
                  <span className="font-semibold" style={{ color: item.color }}>{item.label}:</span> {value} {unit}
                </span>
              );
            })}
          </div>
        </div>
      )}
      <style>{`
        @keyframes nursegoPatientLine { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
        .nursego-patient-chart-line { pathLength: 1; animation: nursegoPatientLine 1.1s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .nursego-patient-chart-line { animation: none; } }
      `}</style>
    </div>
  );
}

export const MetricChartsView: React.FC<MetricChartProps> = ({
  vitals,
  painRecords = [],
  isPatientView = false,
}) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('14');
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('bp');

  const filteredVitals = useMemo(() => {
    const now = Date.now();
    const limit = timeRange === 'all' ? 0 : Number(timeRange) * 86400000;
    return [...vitals]
      .filter((record) => {
        const timestamp = new Date(record.recorded_at).getTime();
        return Number.isFinite(timestamp) && timestamp <= now &&
          (timeRange === 'all' || now - timestamp <= limit);
      })
      .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());
  }, [vitals, timeRange]);

  const filteredPain = useMemo(() => {
    const now = Date.now();
    const limit = timeRange === 'all' ? 0 : Number(timeRange) * 86400000;
    return [...painRecords]
      .filter((record) => {
        const timestamp = new Date(record.recorded_at).getTime();
        return Number.isFinite(timestamp) && timestamp <= now &&
          (timeRange === 'all' || now - timestamp <= limit);
      })
      .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());
  }, [painRecords, timeRange]);

  const rangeLabel = timeRange === 'all' ? 'seluruh riwayat' : timeRange + ' hari terakhir';

  const singleConfig = {
    temp: {
      key: 'body_temperature' as const, label: 'Suhu Tubuh', unit: '°C', color: '#f97316',
      target: '36,5–37,5 °C', pad: 0.5, floor: 34, ceiling: 41, reference: 37.5, decimals: 1,
    },
    pulse: {
      key: 'heart_rate' as const, label: 'Denyut Nadi', unit: 'bpm', color: '#e11d48',
      target: '60–100 bpm', pad: 8, floor: 40, ceiling: 180, reference: 100, decimals: 0,
    },
    resp: {
      key: 'respiratory_rate' as const, label: 'Frekuensi Napas', unit: 'x/menit', color: '#0284c7',
      target: '12–20 x/menit', pad: 3, floor: 8, ceiling: 40, reference: 20, decimals: 0,
    },
    spo2: {
      key: 'oxygen_saturation' as const, label: 'Saturasi Oksigen (SpO₂)', unit: '%', color: '#10b981',
      target: '95–100%', pad: 2, floor: 80, ceiling: 100, reference: 94, decimals: 0,
    },
  };

  const renderEmpty = (message: string) => (
    <div className="flex min-h-[250px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center text-xs text-slate-500">
      <HeartPulse className="mb-2 h-8 w-8 text-slate-300" />
      <span>{message}</span>
    </div>
  );

  const renderChartBody = () => {
    if (selectedMetric === 'pain') {
      const valid = filteredPain
        .map((record) => ({ record, value: toNumber(record.pain_scale) }))
        .filter((item): item is { record: PainRecord; value: number } => item.value !== null && item.value >= 0 && item.value <= 10);
      if (valid.length === 0) return renderEmpty('Belum ada data pemantauan nyeri pada ' + rangeLabel + '.');
      const data: ChartPoint[] = valid.map(({ record, value }, index) => ({
        id: record.id || String(index),
        label: formatDate(record.recorded_at),
        fullDate: formatFullDate(record.recorded_at),
        values: { pain: value },
      }));
      const average = (valid.reduce((sum, item) => sum + item.value, 0) / valid.length).toFixed(1);
      return (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2 sm:p-4">
            <ResponsiveTrendChart data={data} series={[{ key: 'pain', label: 'Skala Nyeri', color: '#0d9488' }]}
              min={0} max={10} unit='/10' referenceLines={[{ value: 7, label: 'Nyeri berat (7)', color: '#d97706' }]} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
            <span className="font-bold tabular-nums text-teal-800">Rata-rata: {average}/10</span>
          </div>
          <ClinicalReferencePanel metric="pain" />
        </div>
      );
    }

    if (filteredVitals.length === 0) return renderEmpty('Belum ada data tanda vital pada ' + rangeLabel + '.');

    if (selectedMetric === 'bp') {
      const data: ChartPoint[] = filteredVitals.map((record, index) => ({
        id: record.id || String(index),
        label: formatDate(record.recorded_at),
        fullDate: formatFullDate(record.recorded_at),
        values: {
          systolic: toNumber(record.systolic_bp),
          diastolic: toNumber(record.diastolic_bp),
        },
      })).filter((point) => point.values.systolic !== null || point.values.diastolic !== null);
      if (data.length === 0) return renderEmpty('Belum ada data tekanan darah pada ' + rangeLabel + '.');
      const values = data.flatMap((point) => [point.values.systolic, point.values.diastolic])
        .filter((value): value is number => value !== null);
      const min = Math.max(40, Math.floor((Math.min(...values) - 10) / 10) * 10);
      const max = Math.min(240, Math.ceil((Math.max(...values) + 10) / 10) * 10);
      const latest = data[data.length - 1];
      return (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2 sm:p-4">
            <ResponsiveTrendChart data={data}
              series={[
                { key: 'systolic', label: 'Sistolik', color: '#0d9488' },
                { key: 'diastolic', label: 'Diastolik', color: '#3b82f6' },
              ]}
              min={min} max={Math.max(min + 20, max)} unit='mmHg'
              referenceLines={[{ value: 120, label: 'Sistolik 120', color: '#d97706' }, { value: 80, label: 'Diastolik 80', color: '#2563eb' }]} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
            <span>Bandingkan sistolik dan diastolik secara terpisah</span>
            <span className="font-bold tabular-nums text-slate-900">
              Terakhir: {latest.values.systolic ?? '—'}/{latest.values.diastolic ?? '—'} mmHg
            </span>
          </div>
          <ClinicalReferencePanel metric="bp" />
        </div>
      );
    }

    const config = singleConfig[selectedMetric];
    const data: ChartPoint[] = filteredVitals.map((record, index) => ({
      id: record.id || String(index),
      label: formatDate(record.recorded_at),
      fullDate: formatFullDate(record.recorded_at),
      values: { value: toNumber(record[config.key]) },
    })).filter((point) => point.values.value !== null);
    if (data.length === 0) return renderEmpty('Belum ada data ' + config.label.toLowerCase() + ' pada ' + rangeLabel + '.');

    const values = data.map((point) => point.values.value as number);
    const min = Math.max(config.floor, Number((Math.min(...values, config.reference) - config.pad).toFixed(config.decimals)));
    const max = Math.min(config.ceiling, Number((Math.max(...values, config.reference) + config.pad).toFixed(config.decimals)));
    const latestValue = values[values.length - 1];

    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2 sm:p-4">
          <ResponsiveTrendChart data={data}
            series={[{ key: 'value', label: config.label, color: config.color }]}
            min={min} max={Math.max(min + (config.decimals ? 0.5 : 2), max)} unit={config.unit}
            decimals={config.decimals}
            referenceLines={[{ value: config.reference, label: selectedMetric === 'spo2' ? 'Waspada (94%)' : 'Batas acuan', color: '#d97706' }]} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
          <span className="font-bold tabular-nums text-slate-900">Terakhir: {latestValue} {config.unit}</span>
        </div>
        <ClinicalReferencePanel metric={selectedMetric} />
      </div>
    );
  };

  const metricButtons: Array<{ id: MetricKey; label: string; icon: React.ElementType; active: string }> = [
    { id: 'bp', label: 'Tekanan Darah', icon: HeartPulse, active: 'border-teal-500 bg-teal-50 text-teal-900' },
    { id: 'temp', label: 'Suhu Tubuh', icon: Thermometer, active: 'border-orange-500 bg-orange-50 text-orange-900' },
    { id: 'pulse', label: 'Denyut Nadi', icon: Activity, active: 'border-rose-500 bg-rose-50 text-rose-900' },
    { id: 'resp', label: 'Pernapasan', icon: Wind, active: 'border-blue-500 bg-blue-50 text-blue-900' },
    { id: 'spo2', label: 'SpO₂', icon: Droplets, active: 'border-emerald-500 bg-emerald-50 text-emerald-900' },
    { id: 'pain', label: 'Skala Nyeri', icon: Flame, active: 'border-teal-500 bg-teal-50 text-teal-900' },
  ];

  return (
    <section className="w-full min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900">
            {isPatientView ? 'Grafik Perkembangan Pemulihan Anda' : 'Grafik Pemantauan Parameter Klinis'}
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Pilih titik pada grafik untuk melihat waktu dan nilai pengukuran.
          </p>
        </div>
        <div className="flex w-full items-center gap-1 rounded-lg bg-slate-100 p-1 sm:w-auto">
          {([
            { id: '7', label: '7 Hari' },
            { id: '14', label: '14 Hari' },
            { id: '30', label: '30 Hari' },
            { id: 'all', label: 'Semua' },
          ] as const).map((range) => (
            <button key={range.id} type="button" onClick={() => setTimeRange(range.id)}
              aria-pressed={timeRange === range.id}
              className={'flex-1 rounded-md px-2 py-2 text-[11px] font-semibold transition-colors sm:flex-none ' +
                (timeRange === range.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900')}>
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 pb-2">
        {metricButtons.map((item) => {
          const Icon = item.icon;
          const active = selectedMetric === item.id;
          return (
            <button key={item.id} type="button" onClick={() => setSelectedMetric(item.id)}
              aria-pressed={active}
              className={'inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition-colors ' +
                (active ? item.active : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100')}>
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {renderChartBody()}
    </section>
  );
};
