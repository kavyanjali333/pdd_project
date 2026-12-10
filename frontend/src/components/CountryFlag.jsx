import { useState } from 'react';

const FLAG_PALETTES = {
  US: ['#1E3A8A', '#DC2626', '#FFFFFF'],
  GB: ['#1E3A8A', '#DC2626', '#FFFFFF'],
  CA: ['#DC2626', '#FFFFFF', '#DC2626'],
  AU: ['#0F294A', '#DC2626', '#FFFFFF'],
  DE: ['#111827', '#DC2626', '#F59E0B'],
  FR: ['#1D4ED8', '#FFFFFF', '#DC2626'],
  IT: ['#16A34A', '#FFFFFF', '#DC2626'],
  JP: ['#FFFFFF', '#DC2626', '#FFFFFF'],
  SG: ['#DC2626', '#FFFFFF', '#DC2626'],
  AE: ['#16A34A', '#FFFFFF', '#111827'],
  NZ: ['#0F294A', '#DC2626', '#FFFFFF'],
  CH: ['#DC2626', '#FFFFFF', '#DC2626'],
  ES: ['#DC2626', '#FACC15', '#DC2626'],
  KR: ['#FFFFFF', '#1D4ED8', '#DC2626'],
  IE: ['#16A34A', '#FFFFFF', '#F97316'],
};

export default function CountryFlag({ isoCode = 'US', name = '', className = 'h-7 w-10' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const code = String(isoCode || 'US').toUpperCase();
  const lower = code.toLowerCase();
  const palette = FLAG_PALETTES[code] || ['#0F294A', '#0284C7', '#E0F2FE'];

  if (imgFailed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-md border border-slate-200 font-bold text-[11px] tracking-wider shadow-xs overflow-hidden ${className}`}
        title={name || code}
        style={{
          background: `linear-gradient(135deg, ${palette[0]} 33%, ${palette[1]} 33%, ${palette[1]} 66%, ${palette[2]} 66%)`,
        }}
      >
        <span className="rounded bg-white/90 px-1 text-navy-900">{code}</span>
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/${lower}.svg`}
      alt={`${name || code} flag`}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className={`inline-block rounded-md border border-slate-200/80 object-cover shadow-xs ${className}`}
    />
  );
}
