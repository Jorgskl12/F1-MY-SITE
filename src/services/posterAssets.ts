// src/services/posterAssets.ts - High-Fidelity Assets, Flags & Driver Identifiers for TikTok Studio
export interface DriverVisualProfile {
  sigla: string;
  nome: string;
  numero: number | string;
  pais: string;
  paisCode: string;
  team: string;
  teamLogo: string;
  teamColor: string;
  accentColor: string;
  portraitUrl: string;
}

export const DRIVER_PORTRAITS: Record<string, DriverVisualProfile> = {
  HAM: {
    sigla: 'HAM',
    nome: 'Lewis Hamilton',
    numero: 44,
    pais: 'Reino Unido',
    paisCode: 'gb',
    team: 'Mercedes',
    teamLogo: '/logos/mer.svg',
    teamColor: '#00D2BE',
    accentColor: '#FFFFFF',
    portraitUrl: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
  },
  ROS: {
    sigla: 'ROS',
    nome: 'Nico Rosberg',
    numero: 6,
    pais: 'Alemanha',
    paisCode: 'de',
    team: 'Mercedes',
    teamLogo: '/logos/mer.svg',
    teamColor: '#00D2BE',
    accentColor: '#10B981',
    portraitUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=80',
  },
  VET: {
    sigla: 'VET',
    nome: 'Sebastian Vettel',
    numero: 5,
    pais: 'Alemanha',
    paisCode: 'de',
    team: 'Ferrari',
    teamLogo: '/logos/fer.svg',
    teamColor: '#DC0000',
    accentColor: '#FFE000',
    portraitUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1200&q=80',
  },
  RAI: {
    sigla: 'RAI',
    nome: 'Kimi Räikkönen',
    numero: 7,
    pais: 'Finlândia',
    paisCode: 'fi',
    team: 'Ferrari',
    teamLogo: '/logos/fer.svg',
    teamColor: '#DC0000',
    accentColor: '#FFFFFF',
    portraitUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=1200&q=80',
  },
  RIC: {
    sigla: 'RIC',
    nome: 'Daniel Ricciardo',
    numero: 3,
    pais: 'Austrália',
    paisCode: 'au',
    team: 'Red Bull',
    teamLogo: '/logos/rb.svg',
    teamColor: '#1E41CC',
    accentColor: '#F59E0B',
    portraitUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
  },
  VER: {
    sigla: 'VER',
    nome: 'Max Verstappen',
    numero: 33,
    pais: 'Holanda',
    paisCode: 'nl',
    team: 'Red Bull',
    teamLogo: '/logos/rb.svg',
    teamColor: '#1E41CC',
    accentColor: '#EF4444',
    portraitUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=1200&q=80',
  },
  PER: {
    sigla: 'PER',
    nome: 'Sergio Pérez',
    numero: 11,
    pais: 'México',
    paisCode: 'mx',
    team: 'Force India',
    teamLogo: '/logos/For.svg',
    teamColor: '#FF80C7',
    accentColor: '#F97316',
    portraitUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=1200&q=80',
  },
  HUL: {
    sigla: 'HUL',
    nome: 'Nico Hülkenberg',
    numero: 27,
    pais: 'Alemanha',
    paisCode: 'de',
    team: 'Force India',
    teamLogo: '/logos/For.svg',
    teamColor: '#FF80C7',
    accentColor: '#10B981',
    portraitUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=1200&q=80',
  },
  BOT: {
    sigla: 'BOT',
    nome: 'Valtteri Bottas',
    numero: 77,
    pais: 'Finlândia',
    paisCode: 'fi',
    team: 'Williams',
    teamLogo: '/logos/wil.svg',
    teamColor: '#FFFFFF',
    accentColor: '#002B49',
    portraitUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1200&q=80',
  },
  MAS: {
    sigla: 'MAS',
    nome: 'Felipe Massa',
    numero: 19,
    pais: 'Brasil',
    paisCode: 'br',
    team: 'Williams',
    teamLogo: '/logos/wil.svg',
    teamColor: '#FFFFFF',
    accentColor: '#10B981',
    portraitUrl: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1200&q=80',
  },
  ALO: {
    sigla: 'ALO',
    nome: 'Fernando Alonso',
    numero: 14,
    pais: 'Espanha',
    paisCode: 'es',
    team: 'McLaren',
    teamLogo: '/logos/mcl.svg',
    teamColor: '#FF8700',
    accentColor: '#3B82F6',
    portraitUrl: 'https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?auto=format&fit=crop&w=1200&q=80',
  },
  BUT: {
    sigla: 'BUT',
    nome: 'Jenson Button',
    numero: 22,
    pais: 'Reino Unido',
    paisCode: 'gb',
    team: 'McLaren',
    teamLogo: '/logos/mcl.svg',
    teamColor: '#FF8700',
    accentColor: '#EF4444',
    portraitUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=1200&q=80',
  },
  SAI: {
    sigla: 'SAI',
    nome: 'Carlos Sainz',
    numero: 55,
    pais: 'Espanha',
    paisCode: 'es',
    team: 'Toro Rosso',
    teamLogo: '/logos/Tor.svg',
    teamColor: '#00327D',
    accentColor: '#EF4444',
    portraitUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1200&q=80',
  },
  GRO: {
    sigla: 'GRO',
    nome: 'Romain Grosjean',
    numero: 8,
    pais: 'França',
    paisCode: 'fr',
    team: 'Haas',
    teamLogo: '/logos/haas.svg',
    teamColor: '#7B7B7B',
    accentColor: '#DC0000',
    portraitUrl: 'https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&w=1200&q=80',
  },
};

// Known Track Country Codes
const TRACK_COUNTRY_MAP: Record<string, string> = {
  melbourne: 'au',
  albert_park: 'au',
  sepang: 'my',
  shanghai: 'cn',
  suzuka: 'jp',
  'fuji speedway': 'jp',
  fuji: 'jp',
  sakhir: 'bh',
  'sakhir outer': 'bh',
  bahrain: 'bh',
  jeddah: 'sa',
  buddh: 'in',
  yeongam: 'kr',
  'marina bay': 'sg',
  singapura: 'sg',
  baku: 'az',
  imola: 'it',
  mugello: 'it',
  monza: 'it',
  barcelona: 'es',
  'madrid street': 'es',
  madrid: 'es',
  portimão: 'pt',
  portimao: 'pt',
  kaligano: 'bg',
  bulgaria: 'bg',
  'paul ricard': 'fr',
  silverstone: 'gb',
  'heart lake': 'gr',
  grecia: 'gr',
  zandvoort: 'nl',
  'spa-francorchamps': 'be',
  spa: 'be',
  hockenheim: 'de',
  nürburgring: 'de',
  nurburgring: 'de',
  'red bull ring': 'at',
  hungaroring: 'hu',
  'istanbul park': 'tr',
  istanbul: 'tr',
  sochi: 'ru',
  montreal: 'ca',
  'miami autodrome': 'us',
  miami: 'us',
  cota: 'us',
  austin: 'us',
  'las vegas strip': 'us',
  'las vegas': 'us',
  'hermanos rodríguez': 'mx',
  'hermanos rodriguez': 'mx',
  interlagos: 'br',
  'são paulo': 'br',
  'buenos aires': 'ar',
  losail: 'qa',
  qatar: 'qa',
  'yas marina': 'ae',
  'abu dhabi': 'ae',
};

// Official Flags by Year and Race ID
export const OFFICIAL_SEASON_FLAGS: Record<number, Record<number, string>> = {
  2015: {
    1: 'au', 2: 'cn', 3: 'jp', 4: 'jp', 5: 'bh', 6: 'bh', 7: 'sa', 8: 'in', 9: 'kr', 10: 'my',
    11: 'sg', 12: 'az', 13: 'it', 14: 'it', 15: 'es', 16: 'es', 17: 'pt', 18: 'bg', 19: 'fr',
    20: 'gb', 21: 'gr', 22: 'nl', 23: 'be', 24: 'de', 25: 'de', 26: 'at', 27: 'at', 28: 'hu',
    29: 'it', 30: 'tr', 31: 'ru', 32: 'ca', 33: 'us', 34: 'us', 35: 'us', 36: 'mx', 37: 'br',
    38: 'ar', 39: 'qa', 40: 'ae',
  },
  2016: {
    1: 'au', 2: 'my', 3: 'cn', 4: 'jp', 5: 'jp', 6: 'sa', 7: 'in', 8: 'kr', 9: 'sg', 10: 'az',
    11: 'it', 12: 'it', 13: 'es', 14: 'es', 15: 'pt', 16: 'bg', 17: 'fr', 18: 'gb', 19: 'gr', 20: 'nl',
    21: 'be', 22: 'de', 23: 'de', 24: 'at', 25: 'at', 26: 'hu', 27: 'it', 28: 'tr', 29: 'ru', 30: 'ca',
    31: 'us', 32: 'us', 33: 'us', 34: 'mx', 35: 'br', 36: 'ar', 37: 'qa', 38: 'ae',
  },
};

/**
 * Resolves country flag code for any GP
 */
export function getRaceFlagCode(year: number, raceId: number, trackName?: string): string {
  if (OFFICIAL_SEASON_FLAGS[year] && OFFICIAL_SEASON_FLAGS[year][raceId]) {
    return OFFICIAL_SEASON_FLAGS[year][raceId];
  }

  if (trackName) {
    const cleanTrack = trackName.toLowerCase().trim();
    for (const [key, code] of Object.entries(TRACK_COUNTRY_MAP)) {
      if (cleanTrack.includes(key)) return code;
    }
  }

  return 'un'; // United Nations / Neutral fallback
}

/**
 * Formats ordinal positions: 1 -> 1ST, 2 -> 2ND, etc.
 */
export function formatOrdinal(n: number | string): string {
  const num = typeof n === 'number' ? n : parseInt(n as string, 10);
  if (isNaN(num)) return String(n);
  const s = ['th', 'st', 'nd', 'rd'];
  const v = num % 100;
  return num + (s[(v - 20) % 10] || s[v] || s[0]).toUpperCase();
}

export interface CoronationData {
  isComplete: boolean;
  championDriverSigla?: string;
  championDriverName?: string;
  driverCoronationRaceId?: number;
  driverCoronationRound?: number;
  driverCoronationGpName?: string;
  driverCoronationTrack?: string;
  championTeamName?: string;
  teamCoronationRaceId?: number;
  teamCoronationRound?: number;
  teamCoronationGpName?: string;
  teamCoronationTrack?: string;
}

/**
 * Returns exact championship coronation data and GP where title was clinched
 * Returns null if the season is in progress / not complete.
 */
export function getCoronationData(year: number): CoronationData | null {
  if (year === 2015) {
    // In 2015, Hamilton mathematically clinched the title at GP #35 (GP de Las Vegas)!
    // Mercedes clinched the Constructors title at GP #28 (GP da Hungria)!
    return {
      isComplete: true,
      championDriverSigla: 'HAM',
      championDriverName: 'Lewis Hamilton',
      driverCoronationRaceId: 35,
      driverCoronationRound: 35,
      driverCoronationGpName: 'GP de Las Vegas',
      driverCoronationTrack: 'Las Vegas Strip',
      championTeamName: 'Mercedes',
      teamCoronationRaceId: 28,
      teamCoronationRound: 28,
      teamCoronationGpName: 'GP da Hungria',
      teamCoronationTrack: 'Hungaroring',
    };
  }

  // 2016 Season: Season is in progress (22 of 38 races completed).
  // No driver has clinched the championship yet!
  return null;
}

/**
 * Clean short name for circuit display
 */
export function getShortTrackName(circuito?: string, gpNome?: string): string {
  if (circuito && circuito.length > 0) {
    return circuito.replace('Autódromo', '').replace('International', '').replace('Speedway', '').trim();
  }
  if (gpNome) {
    return gpNome.replace('GP de ', '').replace('GP do ', '').replace('GP da ', '').replace('GP dos ', '').trim();
  }
  return 'GP';
}

