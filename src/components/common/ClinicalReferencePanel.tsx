import React from 'react';

export type ClinicalMetric = 'bp' | 'temp' | 'pulse' | 'resp' | 'spo2' | 'pain';

const REFERENCE: Record<ClinicalMetric, { title: string; range: string; caution: string; note?: string }> = {
  bp: {
    title: 'Tekanan darah',
    range: 'Sekitar 90/60 hingga di bawah 120/80 mmHg',
    caution: 'Perlu evaluasi bila berulang ≥130 sistolik atau ≥85 diastolik; nilai <90/60 juga perlu dinilai.',
    note: 'Angka sistolik dan diastolik dinilai terpisah, bukan digabung menjadi satu batas.',
  },
  temp: {
    title: 'Suhu tubuh',
    range: '36,5–37,5 °C',
    caution: 'Di luar rentang perlu dinilai bersama lokasi dan cara pengukuran serta gejala.',
  },
  pulse: {
    title: 'Denyut nadi',
    range: '60–100 kali/menit',
    caution: 'Di luar rentang perlu dinilai sesuai kondisi istirahat, obat, dan gejala.',
  },
  resp: {
    title: 'Frekuensi napas',
    range: '12–20 kali/menit',
    caution: 'Di luar rentang perlu dinilai bersama pola dan usaha napas.',
  },
  spo2: {
    title: 'Saturasi oksigen (SpO₂)',
    range: '95–100%',
    caution: '94% merupakan batas kewaspadaan; nilai lebih rendah perlu penilaian klinis segera sesuai kondisi.',
    note: 'Target dapat berbeda pada pasien dengan penyakit paru kronis atau instruksi oksigen khusus.',
  },
  pain: {
    title: 'Skala nyeri',
    range: '0 tidak nyeri · 1–3 ringan · 4–6 sedang · 7–10 berat',
    caution: 'Skor 6 masih termasuk nyeri sedang; skor 7 mulai kategori berat.',
    note: 'Nilai nyeri bukan tanda vital, tetapi dipantau sebagai gejala penting pascaoperasi.',
  },
};

export const getClinicalReference = (metric: ClinicalMetric) => REFERENCE[metric];

export const ClinicalReferencePanel: React.FC<{ metric: ClinicalMetric }> = ({ metric }) => {
  const item = REFERENCE[metric];
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
      <div className="font-semibold text-slate-800">Acuan umum dewasa saat istirahat · {item.title}</div>
      <div className="mt-1"><span className="font-semibold text-slate-700">Rentang:</span> {item.range}</div>
      <div className="mt-1"><span className="font-semibold text-amber-800">Perhatian:</span> {item.caution}</div>
      {item.note && <div className="mt-1 text-[11px] text-slate-500">{item.note}</div>}
      <div className="mt-2 border-t border-slate-100 pt-2 text-[10px] leading-relaxed text-slate-500">
        Acuan edukasi umum, bukan batas diagnosis atau keputusan otomatis. Interpretasikan bersama kondisi, tren, nilai dasar, instruksi klinis, dan gejala pasien.
      </div>
    </div>
  );
};
