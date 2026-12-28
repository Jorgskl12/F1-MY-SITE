// src/components/F1CarSilhouette.jsx
// Ilustração Vetorial de Perfil Lateral de Carro de F1 no estilo DeltaData
import React from 'react';

const TEAM_CAR_THEMES = {
  'Mercedes': {
    primary: '#00D2BE',
    secondary: '#C0C0C0',
    accent: '#00A19B',
    halo: '#00D2BE',
    sponsor: '#FFFFFF',
    rim: '#00D2BE',
    number: '44'
  },
  'Ferrari': {
    primary: '#DC0000',
    secondary: '#FFFFFF',
    accent: '#8B0000',
    halo: '#DC0000',
    sponsor: '#FFFFFF',
    rim: '#DC0000',
    number: '5'
  },
  'Red Bull': {
    primary: '#1E41CC',
    secondary: '#FF1801',
    accent: '#FFD700',
    halo: '#1E41CC',
    sponsor: '#FFD700',
    rim: '#FF1801',
    number: '33'
  },
  'Racing Point': {
    primary: '#F596C8',
    secondary: '#FFFFFF',
    accent: '#004A97',
    halo: '#F596C8',
    sponsor: '#004A97',
    rim: '#F596C8',
    number: '11'
  },
  'Force India': {
    primary: '#F596C8',
    secondary: '#FFFFFF',
    accent: '#004A97',
    halo: '#F596C8',
    sponsor: '#004A97',
    rim: '#F596C8',
    number: '11'
  },
  'Williams': {
    primary: '#005AFF',
    secondary: '#FFFFFF',
    accent: '#E60000',
    halo: '#005AFF',
    sponsor: '#FFFFFF',
    rim: '#005AFF',
    number: '19'
  },
  'Renault': {
    primary: '#FFF500',
    secondary: '#1A1A1A',
    accent: '#FFF500',
    halo: '#FFF500',
    sponsor: '#1A1A1A',
    rim: '#FFF500',
    number: '27'
  },
  'Toro Rosso': {
    primary: '#469BFF',
    secondary: '#FF1801',
    accent: '#C0C0C0',
    halo: '#469BFF',
    sponsor: '#C0C0C0',
    rim: '#FF1801',
    number: '55'
  },
  'Haas': {
    primary: '#787878',
    secondary: '#E60000',
    accent: '#1A1A1A',
    halo: '#787878',
    sponsor: '#E60000',
    rim: '#E60000',
    number: '8'
  },
  'McLaren': {
    primary: '#FF8700',
    secondary: '#1A1A1A',
    accent: '#FFFFFF',
    halo: '#FF8700',
    sponsor: '#FFFFFF',
    rim: '#FF8700',
    number: '14'
  },
  'Sauber': {
    primary: '#006EFF',
    secondary: '#FFD700',
    accent: '#FFFFFF',
    halo: '#006EFF',
    sponsor: '#FFD700',
    rim: '#FFD700',
    number: '9'
  }
};

export function F1CarSilhouette({ teamName = 'Mercedes', className = 'w-36 h-10', isBestCar = false }) {
  const normKey = Object.keys(TEAM_CAR_THEMES).find(
    k => k.toLowerCase() === (teamName || '').toLowerCase()
  ) || 'Mercedes';

  const theme = TEAM_CAR_THEMES[normKey] || TEAM_CAR_THEMES['Mercedes'];

  return (
    <svg 
      viewBox="0 0 320 80" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} transition-transform duration-300 hover:scale-105 filter drop-`}
    >
      <defs>
        <linearGradient id={`grad-${normKey}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={theme.secondary} stopOpacity="0.8" />
          <stop offset="30%" stopColor={theme.primary} />
          <stop offset="85%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.accent} />
        </linearGradient>
        {isBestCar && (
          <filter id={`glow-${normKey}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        )}
      </defs>

      {/* Sombra no solo */}
      <ellipse cx="160" cy="74" rx="145" ry="4" fill="black" fillOpacity="0.6" />

      {/* Chassi Principal / Aerodinâmica */}
      <path 
        d="M 12 60 L 38 60 L 52 53 L 80 53 L 95 44 L 135 44 L 165 41 L 225 43 L 260 48 L 298 52 L 314 60 L 318 64 L 305 64 L 285 64 L 235 63 L 140 64 L 85 64 L 50 64 L 15 64 Z" 
        fill={`url(#grad-${normKey})`}
        filter={isBestCar ? `url(#glow-${normKey})` : undefined}
      />

      {/* Bico Dianteiro Afilado (Nosecone) */}
      <path 
        d="M 285 52 L 312 59 L 318 63 L 285 58 Z" 
        fill={theme.primary} 
      />

      {/* Asa Dianteira (Front Wing) */}
      <path 
        d="M 288 64 L 318 64 L 320 60 L 312 58 L 285 60 Z" 
        fill="#111827" 
      />
      <rect x="312" y="55" width="4" height="11" rx="1" fill={theme.primary} />

      {/* Sidepod & Bargeboards */}
      <path 
        d="M 125 48 C 150 43, 195 44, 225 50 L 220 63 L 130 63 Z" 
        fill="#0b0b0d" 
        fillOpacity="0.4"
      />
      <path 
        d="M 140 48 L 195 48 L 210 58 L 135 58 Z" 
        fill={theme.primary}
        fillOpacity="0.85"
      />

      {/* Linha de Destaque / Livery Accent Stripe */}
      <path 
        d="M 95 47 L 175 44 L 245 49 L 290 55" 
        stroke={theme.secondary} 
        strokeWidth="2" 
        strokeLinecap="round"
      />

      {/* Entrada de Ar / Airbox Superior */}
      <path 
        d="M 130 43 L 145 28 L 162 28 L 168 41 Z" 
        fill={theme.primary} 
      />
      <ellipse cx="148" cy="34" rx="4" ry="5" fill="#000000" />

      {/* Barbatana de Tubarão (Shark Fin - Característica do Regulamento 2017) */}
      <path 
        d="M 72 32 L 138 28 L 135 44 L 72 44 Z" 
        fill={theme.primary} 
        fillOpacity="0.8" 
        stroke="#000000" 
        strokeWidth="0.5"
      />

      {/* Piloto / Capacete (Helmet) */}
      <ellipse cx="160" cy="36" rx="6" ry="6.5" fill={theme.secondary} />
      <path d="M 158 35 L 165 35 L 164 38 L 158 38 Z" fill="#111827" />

      {/* Halo / Cockpit Surround */}
      <path 
        d="M 148 40 L 168 40 L 180 43 L 145 43 Z" 
        fill={theme.halo} 
        fillOpacity="0.9"
      />

      {/* Asa Traseira (Rear Wing & Endplate) */}
      <rect x="20" y="24" width="8" height="38" rx="1.5" fill="#111827" />
      <rect x="18" y="22" width="45" height="7" rx="1.5" fill={theme.primary} />
      <rect x="22" y="32" width="38" height="4" rx="1" fill="#111827" />

      {/* Roda Traseira (Rear Wheel & Tire) */}
      <g>
        {/* Pneu */}
        <circle cx="68" cy="58" r="18" fill="#1A1A1A" stroke="#262626" strokeWidth="2" />
        {/* Faixa Pirelli Compound (Amarela/Vermelha) */}
        <circle cx="68" cy="58" r="14.5" stroke={theme.rim} strokeWidth="1.2" fill="none" opacity="0.9" />
        {/* Roda / Calota Central */}
        <circle cx="68" cy="58" r="9" fill="#0A0A0A" />
        <circle cx="68" cy="58" r="3.5" fill={theme.rim} />
      </g>

      {/* Roda Dianteira (Front Wheel & Tire) */}
      <g>
        {/* Pneu */}
        <circle cx="264" cy="58" r="18" fill="#1A1A1A" stroke="#262626" strokeWidth="2" />
        {/* Faixa Pirelli Compound */}
        <circle cx="264" cy="58" r="14.5" stroke={theme.rim} strokeWidth="1.2" fill="none" opacity="0.9" />
        {/* Roda / Calota Central */}
        <circle cx="264" cy="58" r="9" fill="#0A0A0A" />
        <circle cx="264" cy="58" r="3.5" fill={theme.rim} />
      </g>

      {/* Halo Glow se for Best Car */}
      {isBestCar && (
        <circle cx="30" cy="25" r="2" fill="#FFFFFF" opacity="0.8" />
      )}
    </svg>
  );
}
