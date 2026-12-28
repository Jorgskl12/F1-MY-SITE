// src/components/TeamLogo.jsx - Reusable Team Badge & Logo Component
import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';

const TEAM_LOGO_MAP = {
  // Siglas oficiais
  alp: '/logos/alp.svg',
  alpha: '/logos/alpha.svg',
  at: '/logos/alpha.svg',
  ast: '/logos/ast.svg',
  amr: '/logos/ast.svg',
  audi: '/logos/audi.svg',
  aud: '/logos/audi.svg',
  cad: '/logos/cad.svg',
  fer: '/logos/fer.svg',
  For: '/logos/For.svg',
  for: '/logos/For.svg',
  fi: '/logos/For.svg',
  haas: '/logos/haas.svg',
  haa: '/logos/haas.svg',
  lot: '/logos/lot.svg',
  Mar: '/logos/Mar.svg',
  mar: '/logos/Mar.svg',
  mcl: '/logos/mcl.svg',
  mer: '/logos/mer.svg',
  rb: '/logos/rb.svg',
  rbr: '/logos/rb.svg',
  rp: '/logos/rp.svg',
  REN: '/logos/REN.svg',
  ren: '/logos/REN.svg',
  RRB: '/logos/RRB.svg',
  rrb: '/logos/RRB.svg',
  vcarb: '/logos/RRB.svg',
  sau: '/logos/sau.svg',
  SBR: '/logos/SBR.svg',
  sbr: '/logos/SBR.svg',
  Tor: '/logos/Tor.svg',
  tor: '/logos/Tor.svg',
  str: '/logos/Tor.svg',
  wil: '/logos/wil.svg',
  ben: '/logos/ben.svg',
  brawn: '/logos/brawn.svg',
  bra: '/logos/brawn.svg',
  tyr: '/logos/tyr.svg',
  alfa: '/logos/alfa.svg',
  alf: '/logos/alfa.svg',
};

// Regras em ordem de especificidade para resolver nomes reais/completos (2015–2026 & RaceReport)
const TEAM_FUZZY_RULES = [
  [/alpha\s*tauri|alphatauri|\bscuderia\s+at\b/i, '/logos/alpha.svg'],
  [/racing\s*point|\brp\s*20|\brp\s*19|\bbwt\s*racing/i, '/logos/rp.svg'],
  [/racing\s*bulls|\bvcarb\b|\bvisa\s*cash\s*app|\brb\s*f1\s*team\b|\brrb\b/i, '/logos/RRB.svg'],
  [/toro\s*rosso|\bstr\d+/i, '/logos/Tor.svg'],
  [/force\s*india|\bvjm\d+/i, '/logos/For.svg'],
  [/red\s*bull|\brbr\b|oracle\s*red/i, '/logos/rb.svg'],
  [/mercedes|\bamg\s*petronas|\bw\d{2}\b/i, '/logos/mer.svg'],
  [/ferrari|\bscuderia\s*ferrari|\bsf-?\d+/i, '/logos/fer.svg'],
  [/mclaren|\bmcl\d+/i, '/logos/mcl.svg'],
  [/aston\s*martin|\bamr\d+/i, '/logos/ast.svg'],
  [/alpine|\ba5\d{2}\b/i, '/logos/alp.svg'],
  [/williams|\bfw\d+/i, '/logos/wil.svg'],
  [/haas|\bvf-?\d+/i, '/logos/haas.svg'],
  [/alfa\s*romeo|\bc4[123]\b/i, '/logos/alfa.svg'],
  [/kick\s*sauber|stake\s*f1|\bsbr\b|\bc4[45]\b/i, '/logos/SBR.svg'],
  [/audi|\br26\b/i, '/logos/audi.svg'],
  [/cadillac|andretti/i, '/logos/cad.svg'],
  [/sauber|\bc3\d\b/i, '/logos/sau.svg'],
  [/renault|\brs\d+/i, '/logos/REN.svg'],
  [/manor|marussia|\bmrt\d+/i, '/logos/Mar.svg'],
  [/lotus/i, '/logos/lot.svg'],
  [/benetton/i, '/logos/ben.svg'],
  [/brawn/i, '/logos/brawn.svg'],
  [/tyrrell/i, '/logos/tyr.svg'],
];

export function resolveTeamLogoPath(siglaOrName) {
  if (!siglaOrName) return null;
  const raw = String(siglaOrName).trim();
  if (!raw) return null;

  if (TEAM_LOGO_MAP[raw]) return TEAM_LOGO_MAP[raw];
  const lower = raw.toLowerCase();
  if (TEAM_LOGO_MAP[lower]) return TEAM_LOGO_MAP[lower];
  const upper = raw.toUpperCase();
  if (TEAM_LOGO_MAP[upper]) return TEAM_LOGO_MAP[upper];

  for (const [pattern, path] of TEAM_FUZZY_RULES) {
    if (pattern.test(raw)) return path;
  }

  return null;
}

export function TeamLogo({ siglaOrName, className = 'w-6 h-6', alt = 'Team Logo' }) {
  const [hasError, setHasError] = useState(false);
  const logoPath = resolveTeamLogoPath(siglaOrName);

  useEffect(() => {
    setHasError(false);
  }, [logoPath]);

  if (!siglaOrName) {
    return <Shield className={`${className} text-zinc-600 shrink-0`} />;
  }

  if (!logoPath || hasError) {
    const label = String(siglaOrName).trim().slice(0, 3).toUpperCase();
    return (
      <div
        className={`rounded-none bg-[#131316] border border-white/[0.08] flex items-center justify-center shrink-0 font-mono font-semibold text-[9px] tracking-wider text-zinc-300 uppercase ${className}`}
      >
        {label}
      </div>
    );
  }

  return (
    <img
      src={logoPath}
      alt={alt || String(siglaOrName)}
      onError={() => setHasError(true)}
      draggable={false}
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}
