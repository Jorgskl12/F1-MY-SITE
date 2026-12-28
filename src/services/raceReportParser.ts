// src/services/raceReportParser.ts
// Parser Adaptativo Universal para relatórios RaceReport/3.4 (.txt e .json),
// Assetto Corsa JSON padrão e arquivos otimizados .f1vault (.gz / .json).
// Projetado para lidar com arquivos pesados (5MB+ / 180k+ linhas) sem travar a UI
// e compactar a telemetria preservando 100% dos dados analíticos essenciais.

import { getCircuitDetails, CIRCUITS_DATA } from './circuitDatabase';
import type {
  TelemetryPaceSummary,
  DriverPaceReport,
  TeamPaceReport,
  ClassifiedLap,
  StintAnalysis,
} from './telemetryPaceAnalyzer';

export type DetectedSourceFormat =
  | 'racereport_txt'
  | 'qualyreport_txt'
  | 'practice_txt'
  | 'racereport_json'
  | 'ac_json'
  | 'f1vault'
  | 'text_fallback';

export type SessionSlotKey =
  | 'tl1'
  | 'tl2'
  | 'tl3'
  | 'sprint_qualy'
  | 'qualy'
  | 'sprint'
  | 'race';

export type SessionCategory = 'PRACTICE' | 'QUALY' | 'RACE';

export interface CompactConditionsSample {
  t: number; // timeSeconds rounded
  amb: number; // ambientTemperatureC
  road: number; // roadTemperatureC
  grip: number; // roadGrip
  rain: number; // rainIntensity
}

export interface CompactStint {
  id: number;
  tyre: string;
  start: number;
  end: number;
  laps: number;
  clean: number;
  avgMs: number;
  bestMs: number;
  degMs: number;
}

export interface CompactPitStop {
  lap: number;
  from: string;
  to: string;
  laneSec: number;
  stopSec: number;
  done: boolean;
}

export interface CompactCornerBand {
  avgKmh: number;
  avgLatG: number;
  pctTime?: number;
}

export interface CompactSectorTelemetry {
  avgKmh: number;
  maxKmh: number;
  throttlePct: number;
  brakePct: number;
  avgLatG: number;
}

export interface CompactDriverDynamics {
  samples: number;
  fullThrottlePct: number;
  avgThrottlePct: number;
  fullThrottleAvgKmh: number;
  straightLineAvgKmh: number;
  straightLineTopKmh: number;
  brakingPct: number;
  brakingAvgKmh: number;
  maxAccelG: number;
  avgAccelG: number;
  maxBrakeG: number;
  avgBrakeDecelG: number;
  corners: {
    low: CompactCornerBand;
    medium: CompactCornerBand;
    high: CompactCornerBand;
  };
  sectors: {
    s1?: CompactSectorTelemetry;
    s2?: CompactSectorTelemetry;
    s3?: CompactSectorTelemetry;
  };
  trackZones?: Array<{
    name: string;
    avgKmh: number;
    avgLatG: number;
    samples: number;
  }>;
}

export interface CompactDriverRecord {
  idx: number;
  sigla: string;
  name: string;
  number: number;
  team: string;
  teamColor: string;
  carModel: string;
  skin: string;
  isAI: boolean;
  pos: number;
  grid: number;
  gained: number;
  laps: number;
  cleanLaps: number;
  lapsLed: number;
  bestMs: number;
  bestLapNum: number;
  avgCleanMs: number;
  sdMs: number;
  cv: number;
  gapMs: number;
  gapFormatted: string;
  avgSpeed: number;
  maxSpeed: number;
  bestSectors: [number, number, number];
  avgSectors: [number, number, number];
  overtakes: number;
  overtaken: number;
  score: number | null;
  dnf: boolean;
  tyre: string;
  stints: CompactStint[];
  pits: CompactPitStop[];
  posByLap?: number[];
  points: number;
  dynamics?: CompactDriverDynamics;
  tyreStats?: {
    coreTempC: number;
    wear: number;
    driftMsPerLap: number | null;
  };
  paceByHalf?: {
    firstHalfMs: number | null;
    secondHalfMs: number | null;
    improvementMs: number | null;
  };
  perfComponents?: Record<string, number>;
  engineLifeMin?: number | null;
  gearboxDmgMax?: number | null;
  timeLeadingSec?: number;
}

export interface CompactTeamPerf {
  team: string;
  color: string;
  drivers: string[];
  bestLapMs: number;
  avgCleanMs: number;
  avgSectors: [number, number, number];
  avgSpeed: number;
  avgTopSpeed: number;
  maxTopSpeed: number;
  topSpeedGap: number;
  paceRank: number | null;
  paceGapMs: number | null;
  dynamics?: {
    fullThrottleAvgKmh: number;
    straightLineAvgKmh: number;
    brakingAvgKmh: number;
    accelG: number;
    brakeDecelG: number | null;
    corners: {
      low: CompactCornerBand;
      medium: CompactCornerBand;
      high: CompactCornerBand;
    };
  };
}

export interface CompactCompoundSummary {
  compound: string;
  cleanLapCount: number;
  driverCount: number;
  bestDriver: string;
  bestLapMs: number;
  averageLapMs: number;
  standardDeviationMs: number | null;
  deltaToFastestAvgMs: number;
  averageSectorMs: [number, number, number];
}

export interface CompactStructuredInsight {
  title: string;
  detail: string;
  confidence: string;
}

export interface CompactEvent {
  t: number;
  lap: number;
  type: string;
  driver: string;
  pos: number;
  detail?: string;
}

export interface CompactOvertake {
  lap: number;
  t: number;
  driver: string;
  passed: string;
  from: number;
  to: number;
  speedDelta: number;
}

// Tuple colunar de volta para economia máxima de espaço (10x menor que objetos repetidos)
// [driverIdx, lapNum, timeMs, s1Ms, s2Ms, s3Ms, cuts, tyre, flags(1=best,2=pace,4=in,8=out), topSpeed, fuelUsed]
export type CompactLapTuple = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number,
  number,
  number
];

export interface CompactSessionRecord {
  v: 1;
  key: string; // `${year}_${gpId}_${slot}`
  year: number;
  gpId: number;
  gpName: string;
  circuitName: string;
  flagEmoji: string;
  slot: SessionSlotKey;
  category: SessionCategory;
  isSprint: boolean;
  sourceFormat: DetectedSourceFormat;
  fileName: string;
  savedAt: string;
  capturedAt?: string;
  trackKey: string;
  trackLengthM: number;
  sessionName: string;
  durationSeconds: number;
  durationTargetMinutes: number;
  lapTarget: number;
  completedLaps: number;
  distanceKm: number;
  isDistanceEstimated: boolean;
  distanceBasis: 'target' | 'completed';
  rainIntensity: number;
  roadGrip: number;
  fastestLap: {
    driver: string;
    sigla: string;
    team: string;
    lap: number;
    timeMs: number;
    timeFormatted: string;
  };
  fastestSectors: Array<{
    sector: number;
    driver: string;
    sigla: string;
    lap: number;
    timeMs: number;
    timeFormatted: string;
  }>;
  drivers: CompactDriverRecord[];
  teams: CompactTeamPerf[];
  laps: CompactLapTuple[];
  conditions: CompactConditionsSample[];
  events: CompactEvent[];
  overtakes: CompactOvertake[];
  awards: Array<{ title: string; driver: string | null; status: string; explanation: string }>;
  insights: string[];
  structuredInsights?: CompactStructuredInsight[];
  compounds?: CompactCompoundSummary[];
  warnings: string[];
  stats: {
    rawBytes: number;
    optimizedBytes: number;
    compressionPct: number;
    conditionsOriginal: number;
    conditionsKept: number;
    excludedHosts: number;
    totalLapsRecorded: number;
  };
}

export interface TrackMatchInfo {
  gpId: number;
  circuitKey: string;
  gpName: string;
  circuitName: string;
  flagEmoji: string;
  circuitLengthKm: number;
  scheduledLaps: number;
  confidence: number;
  matchSource: string;
}

export interface ParsedImportCandidate {
  id: string;
  fileName: string;
  sourceFormat: DetectedSourceFormat;
  rawBytes: number;
  estimatedOptimizedBytes: number;
  compressionPct: number;
  trackRaw: string;
  trackLengthM: number;
  detectedTrack: TrackMatchInfo | null;
  category: SessionCategory;
  suggestedSlot: SessionSlotKey;
  selectedGpId: number;
  selectedSlot: SessionSlotKey;
  lapTarget: number;
  completedLaps: number;
  durationSeconds: number;
  durationTargetMinutes: number;
  configuredDistanceKm: number;
  completedDistanceKm: number;
  sprintConfidenceReason: string;
  isAutoSprint: boolean;
  driversCount: number;
  activeDriversCount: number;
  excludedHosts: number;
  conditionsOriginal: number;
  conditionsKept: number;
  capturedAt?: string;
  sessionName: string;
  leaderPreview: {
    name: string;
    team: string;
    timeFormatted: string;
    lap?: number;
  } | null;
  warnings: string[];
  // Payload intermediário leve (já sem os 21k conditionsSamples crus!)
  compact: CompactSessionRecord;
}

export const RR_JSON_START = '<!-- RR_DASHBOARD_DATA_BEGIN -->';
export const RR_JSON_END = '<!-- RR_DASHBOARD_DATA_END -->';

const F1_RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const F1_SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1];

// Dicionário abrangente de pilotos F1 (2015–2026) para resolver sigla e número
const KNOWN_DRIVERS: Record<string, { sigla: string; number: number; team: string }> = {
  // 2015–2017
  'lewis hamilton': { sigla: 'HAM', number: 44, team: 'Mercedes' },
  'nico rosberg': { sigla: 'ROS', number: 6, team: 'Mercedes' },
  'valtteri bottas': { sigla: 'BOT', number: 77, team: 'Mercedes' },
  'sebastian vettel': { sigla: 'VET', number: 5, team: 'Ferrari' },
  'kimi raikkonen': { sigla: 'RAI', number: 7, team: 'Ferrari' },
  'daniel ricciardo': { sigla: 'RIC', number: 3, team: 'Red Bull' },
  'max verstappen': { sigla: 'VER', number: 33, team: 'Red Bull' },
  'daniil kvyat': { sigla: 'KVY', number: 26, team: 'Toro Rosso' },
  'sergio perez': { sigla: 'PER', number: 11, team: 'Red Bull' },
  'esteban ocon': { sigla: 'OCO', number: 31, team: 'Alpine' },
  'felipe massa': { sigla: 'MAS', number: 19, team: 'Williams' },
  'lance stroll': { sigla: 'STR', number: 18, team: 'Aston Martin' },
  'paul di resta': { sigla: 'DIR', number: 40, team: 'Williams' },
  'carlos sainz': { sigla: 'SAI', number: 55, team: 'Ferrari' },
  'nico hulkenberg': { sigla: 'HUL', number: 27, team: 'Renault' },
  'jolyon palmer': { sigla: 'PAL', number: 30, team: 'Renault' },
  'romain grosjean': { sigla: 'GRO', number: 8, team: 'Haas' },
  'kevin magnussen': { sigla: 'MAG', number: 20, team: 'Haas' },
  'fernando alonso': { sigla: 'ALO', number: 14, team: 'Aston Martin' },
  'stoffel vandoorne': { sigla: 'VAN', number: 2, team: 'McLaren' },
  'jenson button': { sigla: 'BUT', number: 22, team: 'McLaren' },
  'marcus ericsson': { sigla: 'ERI', number: 9, team: 'Sauber' },
  'pascal wehrlein': { sigla: 'WEH', number: 94, team: 'Sauber' },
  'antonio giovinazzi': { sigla: 'GIO', number: 99, team: 'Alfa Romeo' },
  'brendon hartley': { sigla: 'HAR', number: 28, team: 'Toro Rosso' },
  'pierre gasly': { sigla: 'GAS', number: 10, team: 'Alpine' },
  // 2018–2026
  'charles leclerc': { sigla: 'LEC', number: 16, team: 'Ferrari' },
  'lando norris': { sigla: 'NOR', number: 4, team: 'McLaren' },
  'george russell': { sigla: 'RUS', number: 63, team: 'Mercedes' },
  'alex albon': { sigla: 'ALB', number: 23, team: 'Williams' },
  'alexander albon': { sigla: 'ALB', number: 23, team: 'Williams' },
  'yuki tsunoda': { sigla: 'TSU', number: 22, team: 'AlphaTauri' },
  'nicholas latifi': { sigla: 'LAT', number: 6, team: 'Williams' },
  'nikita mazepin': { sigla: 'MAZ', number: 9, team: 'Haas' },
  'mick schumacher': { sigla: 'MSC', number: 47, team: 'Haas' },
  'guanyu zhou': { sigla: 'ZHO', number: 24, team: 'Sauber' },
  'zhou guanyu': { sigla: 'ZHO', number: 24, team: 'Sauber' },
  'logan sargeant': { sigla: 'SAR', number: 2, team: 'Williams' },
  'oscar piastri': { sigla: 'PIA', number: 81, team: 'McLaren' },
  'piastri': { sigla: 'PIA', number: 81, team: 'McLaren' },
  'liam lawson': { sigla: 'LAW', number: 30, team: 'VCARB' },
  'lawson': { sigla: 'LAW', number: 30, team: 'VCARB' },
  'franco colapinto': { sigla: 'COL', number: 43, team: 'Alpine' },
  'oliver bearman': { sigla: 'BEA', number: 87, team: 'Haas' },
  'andrea kimi antonelli': { sigla: 'ANT', number: 12, team: 'Mercedes' },
  'kimi antonelli': { sigla: 'ANT', number: 12, team: 'Mercedes' },
  'isack hadjar': { sigla: 'HAD', number: 6, team: 'Red Bull' },
  'gabriel bortoleto': { sigla: 'BOR', number: 5, team: 'Audi' },
  'arvid lindblad': { sigla: 'LIN', number: 41, team: 'VCARB' },
  'lindblad': { sigla: 'LIN', number: 41, team: 'VCARB' },
  'jack doohan': { sigla: 'DOO', number: 7, team: 'Alpine' },
  'nyck de vries': { sigla: 'DEV', number: 21, team: 'AlphaTauri' },
};

const TEAM_COLORS: Array<{ match: RegExp; color: string }> = [
  { match: /ferrari|sf-?26|sf70|sf16|sf15/i, color: '#DC0000' },
  { match: /mercedes|w17|w08|w07|w06/i, color: '#00D2BE' },
  { match: /red\s*bull|rb22|rb16|rb13|rb12|rb11/i, color: '#1E41CC' },
  { match: /mclaren|mcl/i, color: '#FF8700' },
  { match: /aston\s*martin|amr/i, color: '#006F62' },
  { match: /alpine|a52/i, color: '#0090FF' },
  { match: /alphatauri|toro\s*rosso|vcarb|racing\s*bulls|str1/i, color: '#469BFF' },
  { match: /williams|fw4|fw3/i, color: '#005AFF' },
  { match: /haas|vf-?\d/i, color: '#9CA3AF' },
  { match: /alfa\s*romeo|sauber|c3[4-9]|c4\d/i, color: '#900000' },
  { match: /audi|r26/i, color: '#E11D48' },
  { match: /cadillac|mac-?2/i, color: '#D4AF37' },
  { match: /renault|rs1/i, color: '#FFF500' },
  { match: /force\s*india|racing\s*point|vjm/i, color: '#F596C8' },
  { match: /lotus/i, color: '#FFB800' },
  { match: /manor|marussia/i, color: '#F04E23' },
];

// Palavras-chave expandidas para identificar pistas mesmo em nomes compactados (ex: fn_albertpark, ks_suzuka, etc.)
const TRACK_KEYWORDS: Array<{ id: number; key: string; name: string; circuit: string; flag: string; keywords: string[] }> = [
  { id: 1, key: 'melbourne', name: 'GP da Austrália', circuit: 'Albert Park, Melbourne', flag: '🇦🇺', keywords: ['albertpark', 'albert_park', 'albert park', 'melbourne', 'australia', 'fn_albertpark'] },
  { id: 2, key: 'shanghai', name: 'GP da China', circuit: 'Circuito Internacional de Xangai', flag: '🇨🇳', keywords: ['shanghai', 'xangai', 'china'] },
  { id: 3, key: 'suzuka', name: 'GP do Japão', circuit: 'Suzuka International Racing Course', flag: '🇯🇵', keywords: ['suzuka', 'japan', 'japao'] },
  { id: 4, key: 'fuji', name: 'GP de Fuji', circuit: 'Fuji Speedway', flag: '🇯🇵', keywords: ['fuji', 'fujispeedway'] },
  { id: 5, key: 'sakhir', name: 'GP do Bahrain', circuit: 'Bahrain International Circuit (Sakhir)', flag: '🇧🇭', keywords: ['sakhir', 'bahrain', 'bahrein'] },
  { id: 6, key: 'sakhir_outer', name: 'GP de Sakhir Outer', circuit: 'Sakhir Outer Circuit', flag: '🇧🇭', keywords: ['sakhirouter', 'sakhir_outer', 'outertrack'] },
  { id: 7, key: 'jeddah', name: 'GP da Arábia Saudita', circuit: 'Jeddah Corniche Circuit', flag: '🇸🇦', keywords: ['jeddah', 'jiddah', 'corniche', 'saudi'] },
  { id: 8, key: 'buddh', name: 'GP da Índia', circuit: 'Buddh International Circuit', flag: '🇮🇳', keywords: ['buddh', 'india'] },
  { id: 9, key: 'yeongam', name: 'GP da Coreia do Sul', circuit: 'Korean International Circuit', flag: '🇰🇷', keywords: ['yeongam', 'korea', 'coreia'] },
  { id: 10, key: 'sepang', name: 'GP da Malásia', circuit: 'Sepang International Circuit', flag: '🇲🇾', keywords: ['sepang', 'malaysia', 'malasia'] },
  { id: 11, key: 'marina_bay', name: 'GP de Singapura', circuit: 'Marina Bay Street Circuit', flag: '🇸🇬', keywords: ['marinabay', 'marina_bay', 'singapore', 'singapura'] },
  { id: 12, key: 'baku', name: 'GP do Azerbaijão', circuit: 'Baku City Circuit', flag: '🇦🇿', keywords: ['baku', 'azerbaijan', 'azerbaijao'] },
  { id: 13, key: 'imola', name: 'GP da Emilia-Romagna', circuit: 'Autodromo Enzo e Dino Ferrari (Imola)', flag: '🇮🇹', keywords: ['imola', 'emilia'] },
  { id: 14, key: 'mugello', name: 'GP da Toscana', circuit: 'Autodromo Internazionale del Mugello', flag: '🇮🇹', keywords: ['mugello', 'toscana', 'tuscany'] },
  { id: 15, key: 'barcelona', name: 'GP da Espanha', circuit: 'Circuit de Barcelona-Catalunya', flag: '🇪🇸', keywords: ['barcelona', 'catalunya', 'catalonia', 'montmelo', 'spain', 'espanha'] },
  { id: 16, key: 'madrid', name: 'GP de Madrid', circuit: 'Circuito Urbano de Madrid', flag: '🇪🇸', keywords: ['madrid'] },
  { id: 17, key: 'portimao', name: 'GP de Portugal', circuit: 'Autódromo Internacional do Algarve (Portimão)', flag: '🇵🇹', keywords: ['portimao', 'algarve', 'portugal'] },
  { id: 18, key: 'kaligano', name: 'GP da Bulgária', circuit: 'Kaligano Ring', flag: '🇧🇬', keywords: ['kaligano', 'bulgaria'] },
  { id: 19, key: 'paul_ricard', name: 'GP da França', circuit: 'Circuit Paul Ricard (Le Castellet)', flag: '🇫🇷', keywords: ['paulricard', 'paul_ricard', 'castellet', 'france', 'franca'] },
  { id: 20, key: 'silverstone', name: 'GP da Grã-Bretanha', circuit: 'Silverstone Circuit', flag: '🇬🇧', keywords: ['silverstone', 'britain', 'england', 'inglaterra'] },
  { id: 21, key: 'heart_lake', name: 'GP da Grécia', circuit: 'Heart Lake Circuit', flag: '🇬🇷', keywords: ['heartlake', 'heart_lake', 'grecia', 'greece'] },
  { id: 22, key: 'zandvoort', name: 'GP da Holanda', circuit: 'Circuit Zandvoort', flag: '🇳🇱', keywords: ['zandvoort', 'netherlands', 'holanda', 'dutch'] },
  { id: 23, key: 'spa', name: 'GP da Bélgica', circuit: 'Circuit de Spa-Francorchamps', flag: '🇧🇪', keywords: ['francorchamps', 'spa', 'belgium', 'belgica'] },
  { id: 24, key: 'hockenheim', name: 'GP da Alemanha', circuit: 'Hockenheimring', flag: '🇩🇪', keywords: ['hockenheim', 'germany', 'alemanha'] },
  { id: 25, key: 'nurburgring', name: 'GP de Eifel', circuit: 'Nürburgring GP-Strecke', flag: '🇩🇪', keywords: ['nurburgring', 'eifel'] },
  { id: 26, key: 'red_bull_ring', name: 'GP da Áustria', circuit: 'Red Bull Ring (Spielberg)', flag: '🇦🇹', keywords: ['redbullring', 'red_bull_ring', 'spielberg', 'austria', 'zeltweg'] },
  { id: 27, key: 'red_bull_ring', name: 'GP da Estíria', circuit: 'Red Bull Ring (Spielberg)', flag: '🇦🇹', keywords: ['estiria', 'styria'] },
  { id: 28, key: 'hungaroring', name: 'GP da Hungria', circuit: 'Hungaroring (Budapeste)', flag: '🇭🇺', keywords: ['hungaroring', 'budapest', 'budapeste', 'hungary', 'hungria'] },
  { id: 29, key: 'monza', name: 'GP da Itália', circuit: 'Autodromo Nazionale Monza', flag: '🇮🇹', keywords: ['monza', 'italy', 'italia'] },
  { id: 30, key: 'istanbul', name: 'GP da Turquia', circuit: 'Intercity Istanbul Park', flag: '🇹🇷', keywords: ['istanbul', 'istambul', 'turkey', 'turquia'] },
  { id: 31, key: 'sochi', name: 'GP da Rússia', circuit: 'Sochi Autodrom', flag: '🇷🇺', keywords: ['sochi', 'russia'] },
  { id: 32, key: 'montreal', name: 'GP do Canadá', circuit: 'Circuit Gilles Villeneuve (Montreal)', flag: '🇨🇦', keywords: ['montreal', 'villeneuve', 'canada'] },
  { id: 33, key: 'miami', name: 'GP de Miami', circuit: 'Miami International Autodrome', flag: '🇺🇸', keywords: ['miami'] },
  { id: 34, key: 'cota', name: 'GP dos Estados Unidos', circuit: 'Circuit of the Americas (COTA, Austin)', flag: '🇺🇸', keywords: ['cota', 'austin', 'americas'] },
  { id: 35, key: 'las_vegas', name: 'GP de Las Vegas', circuit: 'Las Vegas Strip Circuit', flag: '🇺🇸', keywords: ['lasvegas', 'las_vegas', 'vegas'] },
  { id: 36, key: 'hermanos_rodriguez', name: 'GP do México', circuit: 'Autódromo Hermanos Rodríguez', flag: '🇲🇽', keywords: ['hermanosrodriguez', 'mexico'] },
  { id: 37, key: 'interlagos', name: 'GP de São Paulo', circuit: 'Autódromo de Interlagos', flag: '🇧🇷', keywords: ['interlagos', 'saopaulo', 'brasil', 'brazil', 'carlospace'] },
  { id: 38, key: 'buenos_aires', name: 'GP da Argentina', circuit: 'Autódromo Oscar y Juan Gálvez', flag: '🇦🇷', keywords: ['buenosaires', 'galvez', 'argentina'] },
  { id: 39, key: 'losail', name: 'GP do Qatar', circuit: 'Lusail International Circuit', flag: '🇶🇦', keywords: ['losail', 'lusail', 'qatar', 'catar'] },
  { id: 40, key: 'yas_marina', name: 'GP de Abu Dhabi', circuit: 'Yas Marina Circuit', flag: '🇦🇪', keywords: ['yasmarina', 'yas_marina', 'abudhabi', 'abu_dhabi'] },
];

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMs(ms: number | null | undefined): string {
  if (!ms || ms <= 0 || !isFinite(ms)) return '—';
  const rounded = Math.round(ms);
  const mins = Math.floor(rounded / 60000);
  const secs = Math.floor((rounded % 60000) / 1000);
  const millis = rounded % 1000;
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }
  return `${secs}.${String(millis).padStart(3, '0')}`;
}

export function parseTimeStrToMs(str: string): number {
  if (!str) return 0;
  const s = str.trim();
  if (!s || s === 'N/A' || s === '-' || s === '—') return 0;
  const minMatch = s.match(/^(\d+):(\d{1,2})(?:\.(\d+))?$/);
  if (minMatch) {
    const m = parseInt(minMatch[1], 10);
    const sec = parseInt(minMatch[2], 10);
    const frac = (minMatch[3] || '0').padEnd(3, '0').slice(0, 3);
    return m * 60000 + sec * 1000 + parseInt(frac, 10);
  }
  const secMatch = s.match(/^(\d+)(?:\.(\d+))?$/);
  if (secMatch) {
    const sec = parseInt(secMatch[1], 10);
    const frac = (secMatch[2] || '0').padEnd(3, '0').slice(0, 3);
    return sec * 1000 + parseInt(frac, 10);
  }
  return 0;
}

function normalizeStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function isHostSlot(name: string, skin: string = ''): boolean {
  const combined = `${name} ${skin}`.toLowerCase();
  return /jorgskl|jorgsk1|jorgens|germano|spectator|host/i.test(combined);
}

export function resolveTeamColor(team: string, carModel: string = ''): string {
  const combined = `${team} ${carModel}`;
  for (const entry of TEAM_COLORS) {
    if (entry.match.test(combined)) return entry.color;
  }
  return '#e10600';
}

export function resolveDriverMeta(
  name: string,
  driverNumberRaw: any,
  teamFallback: string = ''
): { sigla: string; number: number; team: string } {
  const norm = normalizeStr(name);
  const found = KNOWN_DRIVERS[norm];
  const parsedNum = parseInt(String(driverNumberRaw || '').replace(/\D+/g, ''), 10);

  if (found) {
    return {
      sigla: found.sigla,
      number: isFinite(parsedNum) && parsedNum > 0 ? parsedNum : found.number,
      team: teamFallback || found.team,
    };
  }

  // Fallback por sobrenome para futuros pilotos
  const parts = norm.split(/\s+/).filter(Boolean);
  const surname = parts.length > 0 ? parts[parts.length - 1] : 'drv';
  const sigla = surname.replace(/[^a-z0-9]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
  return {
    sigla,
    number: isFinite(parsedNum) && parsedNum > 0 ? parsedNum : 0,
    team: teamFallback || 'Equipe',
  };
}

/**
 * Reduz milhares de amostras de clima/pista (ex: 21.622 ticks em 0.2s) para no máximo
 * ~64 keyframes representativos mantendo início, fim e transições de chuva/grip.
 */
function downsampleConditions(samples: any[], maxPoints: number = 64): CompactConditionsSample[] {
  if (!Array.isArray(samples) || samples.length === 0) return [];
  const toCompact = (s: any): CompactConditionsSample => ({
    t: Math.round((Number(s.timeSeconds) || 0) * 10) / 10,
    amb: Math.round((Number(s.ambientTemperatureC) || 0) * 10) / 10,
    road: Math.round((Number(s.roadTemperatureC) || 0) * 10) / 10,
    grip: Math.round((Number(s.roadGrip) || 0) * 1000) / 1000,
    rain: Math.round((Number(s.rainIntensity) || 0) * 1000) / 1000,
  });

  if (samples.length <= maxPoints) {
    return samples.map(toCompact);
  }

  const kept: CompactConditionsSample[] = [];
  const step = (samples.length - 1) / (maxPoints - 1);
  let lastRain = Number(samples[0]?.rainIntensity) || 0;

  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round(i * step);
    kept.push(toCompact(samples[idx]));
  }

  // Preserva transições bruscas de chuva que poderiam cair entre keyframes
  for (let i = 1; i < samples.length - 1; i++) {
    const rain = Number(samples[i]?.rainIntensity) || 0;
    if (Math.abs(rain - lastRain) >= 0.15) {
      kept.push(toCompact(samples[i]));
      lastRain = rain;
      if (kept.length >= maxPoints + 16) break;
    }
  }

  kept.sort((a, b) => a.t - b.t);
  return kept;
}

/**
 * Identificação inteligente de pista (funciona com fn_albertpark, ks_suzuka, monza, etc.)
 */
export function matchTrackToCalendar(
  rawTrack: string,
  fileName: string = '',
  seasonRaces: any[] = [],
  trackLengthM: number = 0
): TrackMatchInfo | null {
  const normTrack = normalizeStr(rawTrack);
  const compactTrack = normTrack.replace(/[^a-z0-9]/g, '');
  const normFile = normalizeStr(fileName);
  const compactFile = normFile.replace(/[^a-z0-9]/g, '');

  const buildResult = (
    item: (typeof TRACK_KEYWORDS)[0],
    confidence: number,
    matchSource: string
  ): TrackMatchInfo => {
    const seasonRace =
      seasonRaces.find((r) => r.id === item.id) ||
      seasonRaces.find((r) => {
        const rn = normalizeStr(`${r.gp_nome} ${r.circuito}`).replace(/[^a-z0-9]/g, '');
        return rn.includes(item.key.replace(/_/g, ''));
      });
    const cMeta = CIRCUITS_DATA[item.key] || getCircuitDetails(seasonRace?.circuito || item.circuit, seasonRace?.gp_nome || item.name);
    const lengthKm = trackLengthM > 1000 ? trackLengthM / 1000 : cMeta?.lengthKm || 5.2;
    const scheduledLaps =
      seasonRace?.lapsCount ||
      cMeta?.laps ||
      Math.max(1, Math.round(305 / Math.max(lengthKm, 2.5)));

    return {
      gpId: seasonRace ? seasonRace.id : item.id,
      circuitKey: item.key,
      gpName: seasonRace ? seasonRace.gp_nome : item.name,
      circuitName: seasonRace ? seasonRace.circuito : item.circuit,
      flagEmoji: cMeta?.flagEmoji || item.flag || '🏁',
      circuitLengthKm: Math.round(lengthKm * 1000) / 1000,
      scheduledLaps,
      confidence,
      matchSource,
    };
  };

  // 1. Match direto no campo track (prioridade absoluta)
  let bestItem: (typeof TRACK_KEYWORDS)[0] | null = null;
  let bestScore = 0;
  let bestSource = '';

  for (const item of TRACK_KEYWORDS) {
    let score = 0;
    let source = '';
    for (const kw of item.keywords) {
      const compactKw = normalizeStr(kw).replace(/[^a-z0-9]/g, '');
      if (compactKw.length < 3) continue;

      if (compactTrack && compactTrack === compactKw) {
        score = Math.max(score, 1000);
        source = `Circuito exato (${rawTrack})`;
      } else if (compactTrack && compactTrack.includes(compactKw)) {
        // Evita falso positivo curto tipo 'spa' dentro de 'spain'
        const lenScore = 400 + compactKw.length * 10;
        if (compactKw === 'spa' && /spain|espanha/.test(normTrack)) continue;
        if (lenScore > score) {
          score = lenScore;
          source = `Circuito identificado (${rawTrack})`;
        }
      } else if (compactFile && compactFile.includes(compactKw)) {
        if (compactKw === 'spa' && /spain|espanha/.test(normFile)) continue;
        const lenScore = 200 + compactKw.length * 8;
        if (lenScore > score) {
          score = lenScore;
          source = `Nome do arquivo (${fileName})`;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
      bestSource = source;
    }
  }

  if (bestItem && bestScore >= 200) {
    return buildResult(bestItem, bestScore >= 400 ? 100 : 90, bestSource);
  }

  // 2. Match por número de etapa no nome do arquivo (GP01, R03, Etapa 2)
  const roundMatch = fileName.match(/(?:gp|r|etapa|round)[-_ ]*0*([1-9]|[1-3][0-9]|40)\b/i);
  if (roundMatch) {
    const roundId = parseInt(roundMatch[1], 10);
    const race = seasonRaces.find((r) => r.id === roundId);
    if (race) {
      const cMeta = getCircuitDetails(race.circuito, race.gp_nome);
      const lengthKm = trackLengthM > 1000 ? trackLengthM / 1000 : cMeta?.lengthKm || 5.2;
      return {
        gpId: race.id,
        circuitKey: cMeta?.id || `gp_${roundId}`,
        gpName: race.gp_nome,
        circuitName: race.circuito,
        flagEmoji: cMeta?.flagEmoji || '🏁',
        circuitLengthKm: Math.round(lengthKm * 1000) / 1000,
        scheduledLaps: race.lapsCount || cMeta?.laps || Math.round(305 / lengthKm),
        confidence: 85,
        matchSource: `Número da etapa no arquivo (#${roundId})`,
      };
    }
  }

  return null;
}

/**
 * Detecta categoria (PRACTICE | QUALY | RACE), tipo Sprint vs GP pela distância real em km (~100 km)
 * e sugere o slot exato da programação do fim de semana.
 */
function detectSessionClassification(opts: {
  sourceFormat: DetectedSourceFormat;
  sessionTypeRaw: string;
  sessionTypeCode: number;
  sessionName: string;
  fileName: string;
  lapTarget: number;
  completedLaps: number;
  durationTargetMinutes: number;
  durationSeconds: number;
  trackLengthM: number;
  scheduledRaceLaps: number;
  existingPracticeSlots?: Partial<Record<'tl1' | 'tl2' | 'tl3', any>>;
}): {
  category: SessionCategory;
  suggestedSlot: SessionSlotKey;
  isAutoSprint: boolean;
  configuredDistanceKm: number;
  completedDistanceKm: number;
  sprintConfidenceReason: string;
} {
  const hint = normalizeStr(`${opts.fileName} ${opts.sessionName} ${opts.sessionTypeRaw}`);
  const lenKm = opts.trackLengthM > 500 ? opts.trackLengthM / 1000 : 5.2;
  const configuredDistanceKm = Math.round(opts.lapTarget * lenKm * 10) / 10;
  const completedDistanceKm = Math.round(opts.completedLaps * lenKm * 10) / 10;
  const fullRaceDistanceKm = Math.round((opts.scheduledRaceLaps || Math.round(305 / lenKm)) * lenKm * 10) / 10;

  // 1. PRACTICE
  const isPractice =
    opts.sourceFormat === 'practice_txt' ||
    opts.sessionTypeCode === 1 ||
    hint.includes('practice') ||
    /\b(tl1|tl2|tl3|fp1|fp2|fp3|treino)\b/.test(hint);

  if (isPractice) {
    let slot: SessionSlotKey = 'tl1';
    if (/\b(tl3|fp3)\b/.test(hint)) slot = 'tl3';
    else if (/\b(tl2|fp2)\b/.test(hint)) slot = 'tl2';
    else if (/\b(tl1|fp1)\b/.test(hint)) slot = 'tl1';
    else if (opts.existingPracticeSlots) {
      if (!opts.existingPracticeSlots.tl1?.length) slot = 'tl1';
      else if (!opts.existingPracticeSlots.tl2?.length) slot = 'tl2';
      else if (!opts.existingPracticeSlots.tl3?.length) slot = 'tl3';
      else slot = 'tl1';
    }
    return {
      category: 'PRACTICE',
      suggestedSlot: slot,
      isAutoSprint: false,
      configuredDistanceKm,
      completedDistanceKm,
      sprintConfidenceReason: `Treino Livre (${opts.durationTargetMinutes || Math.round(opts.durationSeconds / 60) || 60} min)`,
    };
  }

  // 2. QUALY (Normal ou Sprint Qualy — usuário pode alternar!)
  const isQualy =
    opts.sourceFormat === 'qualyreport_txt' ||
    opts.sessionTypeCode === 2 ||
    hint.includes('qualy') ||
    hint.includes('qualif') ||
    hint.includes('shootout') ||
    /\b(sq|sq1|sq2|sq3)\b/.test(hint);

  if (isQualy) {
    const looksSprintQualy =
      hint.includes('sprint') ||
      hint.includes('shootout') ||
      /\b(sq|sq1|sq2|sq3)\b/.test(hint) ||
      (opts.durationTargetMinutes > 0 && opts.durationTargetMinutes <= 25);

    return {
      category: 'QUALY',
      suggestedSlot: looksSprintQualy ? 'sprint_qualy' : 'qualy',
      isAutoSprint: looksSprintQualy,
      configuredDistanceKm,
      completedDistanceKm,
      sprintConfidenceReason: looksSprintQualy
        ? 'Detectado como Sprint Qualy (SQ) — pode alternar para Qualy Normal'
        : 'Detectado como Qualy Normal (Q) — pode alternar para Sprint Qualy',
    };
  }

  // 3. RACE vs SPRINT (~100 km rule!)
  const hasSprintHint =
    hint.includes('sprint') || hint.includes('curta') || hint.includes('short');
  const hasFeatureHint =
    hint.includes('principal') || hint.includes('feature') || hint.includes('main race') || hint.includes('grand prix');

  let isAutoSprint = false;
  let reason = '';

  if (hasSprintHint) {
    isAutoSprint = true;
    reason = `Identificado como Sprint pelo nome (${configuredDistanceKm || completedDistanceKm} km)`;
  } else if (hasFeatureHint) {
    isAutoSprint = false;
    reason = `Identificado como Corrida Principal pelo nome (${configuredDistanceKm || completedDistanceKm} km)`;
  } else if (opts.lapTarget > 0) {
    // Regra oficial F1: Sprint ~100 km (até ~145 km ou <= 45% da distância cheia do GP)
    const pct = fullRaceDistanceKm > 0 ? configuredDistanceKm / fullRaceDistanceKm : 0;
    if (configuredDistanceKm <= 145 || pct <= 0.45) {
      isAutoSprint = true;
      reason = `Sprint detectada pela distância: ${opts.lapTarget} voltas ≈ ${configuredDistanceKm.toFixed(1)} km (~100 km)`;
    } else {
      isAutoSprint = false;
      reason = `GP Principal pela distância: ${opts.lapTarget} voltas ≈ ${configuredDistanceKm.toFixed(1)} km (~${Math.round(fullRaceDistanceKm)} km)`;
    }
  } else if (opts.completedLaps > 0) {
    if (completedDistanceKm <= 145) {
      isAutoSprint = true;
      reason = `Sprint estimada pelas voltas: ${opts.completedLaps} voltas ≈ ${completedDistanceKm.toFixed(1)} km`;
    } else {
      isAutoSprint = false;
      reason = `GP Principal pelas voltas: ${opts.completedLaps} voltas ≈ ${completedDistanceKm.toFixed(1)} km`;
    }
  } else {
    reason = 'Distância não informada — confirme se é Corrida Principal ou Sprint';
  }

  return {
    category: 'RACE',
    suggestedSlot: isAutoSprint ? 'sprint' : 'race',
    isAutoSprint,
    configuredDistanceKm,
    completedDistanceKm,
    sprintConfidenceReason: reason,
  };
}

/**
 * Parser fallback linha-a-linha caso um arquivo .txt futuro não possua o bloco JSON embutido.
 */
function parseTextReportFallback(rawText: string, fileName: string) {
  const lines = rawText.split(/\r?\n/);
  const firstLine = (lines[0] || '').toUpperCase();

  let sourceFormat: DetectedSourceFormat = 'text_fallback';
  let sessionType = 'RACE';
  let sessionTypeCode = 3;
  if (firstLine.startsWith('PRACTICE')) {
    sourceFormat = 'practice_txt';
    sessionType = 'PRACTICE';
    sessionTypeCode = 1;
  } else if (firstLine.startsWith('QUALYREPORT')) {
    sourceFormat = 'qualyreport_txt';
    sessionType = 'QUALIFY';
    sessionTypeCode = 2;
  } else if (firstLine.startsWith('RACEREPORT')) {
    sourceFormat = 'racereport_txt';
    sessionType = 'RACE';
    sessionTypeCode = 3;
  }

  let track = '';
  let sessionName = '';
  let capturedAt = '';
  let lapTarget = 0;
  let durationTargetMinutes = 0;
  let durationSeconds = 0;

  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const l = lines[i];
    const tM = l.match(/Track:\s*([^|]+)/i);
    if (tM) track = tM[1].trim();
    const sM = l.match(/Session:\s*([^|]+)/i);
    if (sM && !/FINISHED/i.test(sM[1])) sessionName = sM[1].trim();
    const cM = l.match(/Captured:\s*(.+)$/i);
    if (cM) capturedAt = cM[1].trim();
    const ltM = l.match(/Lap target:\s*(\d+)/i);
    if (ltM) lapTarget = parseInt(ltM[1], 10);
    const dtM = l.match(/Duration target:\s*(\d+)\s*min/i);
    if (dtM) durationTargetMinutes = parseInt(dtM[1], 10);
    const elM = l.match(/Elapsed:\s*([\d.]+)\s*s/i);
    if (elM) durationSeconds = parseFloat(elM[1]);
    const durMinM = l.match(/Recorded duration:\s*([\d.]+)\s*minutes/i);
    if (durMinM) durationSeconds = parseFloat(durMinM[1]) * 60;
  }

  const drivers: CompactDriverRecord[] = [];
  let inClassTable = false;
  for (const line of lines) {
    if (/^(POS|RANK)\s+DRIVER/i.test(line.trim())) {
      inClassTable = true;
      continue;
    }
    if (inClassTable) {
      if (line.trim().startsWith('===') || line.trim().startsWith('Fastest lap:')) {
        inClassTable = false;
        continue;
      }
      // Extrai linha tabular por múltiplos espaços
      const cols = line.trim().split(/\s{2,}/);
      if (cols.length >= 4) {
        const posRaw = cols[0].replace(/^P/i, '');
        const pos = parseInt(posRaw, 10) || drivers.length + 1;
        const name = cols[1].trim();
        const team = cols[2].trim();
        if (isHostSlot(name)) continue;

        const bestMatch = line.match(/(\d+:\d{2}\.\d{2,3})/);
        const bestMs = bestMatch ? parseTimeStrToMs(bestMatch[1]) : 0;
        const meta = resolveDriverMeta(name, 0, team);

        drivers.push({
          idx: drivers.length,
          sigla: meta.sigla,
          name,
          number: meta.number,
          team,
          teamColor: resolveTeamColor(team),
          carModel: team,
          skin: '',
          isAI: true,
          pos,
          grid: pos,
          gained: 0,
          laps: 0,
          cleanLaps: 0,
          lapsLed: 0,
          bestMs,
          bestLapNum: 0,
          avgCleanMs: 0,
          sdMs: 0,
          cv: 0,
          gapMs: 0,
          gapFormatted: '—',
          avgSpeed: 0,
          maxSpeed: 0,
          bestSectors: [0, 0, 0],
          avgSectors: [0, 0, 0],
          overtakes: 0,
          overtaken: 0,
          score: null,
          dnf: false,
          tyre: '—',
          stints: [],
          pits: [],
          points: 0,
        });
      }
    }
  }

  return {
    sourceFormat,
    track,
    sessionName: sessionName || fileName,
    sessionType,
    sessionTypeCode,
    capturedAt,
    lapTarget,
    durationTargetMinutes,
    durationSeconds,
    drivers,
  };
}

/**
 * Converte JSON RaceReport/3.4 (ou AC padrão) em estrutura CompactSessionRecord ultra-otimizada
 */
function extractFromDashboardJson(
  data: any,
  sourceFormat: DetectedSourceFormat,
  rawText: string,
  fileName: string,
  rawBytes: number,
  seasonRaces: any[],
  year: number
): ParsedImportCandidate {
  const rr = data._raceReport || null;
  const session0 = data.sessions?.[0] || {};
  const rrSession = rr?.session || {};

  const trackRaw = String(data.track || rr?.track || 'Circuito Desconhecido').trim();
  const trackLengthM = Number(rr?.trackLengthM) || 0;
  const sessionName = String(rrSession.name || session0.name || 'Sessão').trim();
  const sessionTypeRaw = String(rrSession.type || '').toUpperCase();
  const sessionTypeCode = Number(rrSession.typeCode ?? session0.type ?? 0);
  const lapTarget = Number(rrSession.lapTarget || (sessionTypeCode === 3 ? session0.lapsCount : 0) || 0);
  const durationTargetMinutes = Number(rrSession.durationTargetMinutes || 0);
  const durationSeconds = Number(rrSession.durationSeconds || 0);
  const capturedAt = rr?.generatedAt || undefined;

  const detectedTrack = matchTrackToCalendar(trackRaw, fileName, seasonRaces, trackLengthM);
  const targetRace = detectedTrack
    ? seasonRaces.find((r) => r.id === detectedTrack.gpId)
    : seasonRaces[0];
  const scheduledRaceLaps =
    detectedTrack?.scheduledLaps || targetRace?.lapsCount || 56;
  const existingPracticeSlots = targetRace?.results?.practice_sessions || undefined;

  // Mapeia jogadores/carros crus
  const players: any[] = Array.isArray(data.players) ? data.players : [];
  const rrDrivers: any[] = Array.isArray(rr?.drivers) ? rr.drivers : [];
  const lapDetails: any[] = Array.isArray(rr?.lapDetails) ? rr.lapDetails : [];
  const acLaps: any[] = Array.isArray(session0.laps) ? session0.laps : [];

  // Constroi índice de voltas válidas e melhores tempos a partir de lapDetails ou acLaps
  const lapsByDriverName = new Map<string, any[]>();
  if (lapDetails.length > 0) {
    for (const l of lapDetails) {
      const k = normalizeStr(l.driver || '');
      if (!lapsByDriverName.has(k)) lapsByDriverName.set(k, []);
      lapsByDriverName.get(k)!.push(l);
    }
  }

  let excludedHosts = 0;
  const driversRaw: CompactDriverRecord[] = [];
  const driverIndexByName = new Map<string, number>();

  if (rrDrivers.length > 0) {
    for (const d of rrDrivers) {
      const name = String(d.name || '').trim();
      const skin = String(d.skin || '').trim();
      const lapsCompleted = Number(d.lapsCompleted || 0);
      const lapsCaptured = Number(d.lapsCaptured || 0);

      // Sempre ignora slots de host/observador (ex: Jorgskl) em qualquer sessão
      if (isHostSlot(name, skin)) {
        excludedHosts++;
        continue;
      }

      const team = String(d.team || 'Equipe').trim();
      const carModel = String(d.carModel || '').trim();
      const meta = resolveDriverMeta(name, d.driverNumber, team);
      const dLaps = lapsByDriverName.get(normalizeStr(name)) || [];

      const bestMs = Number(d.bestLap || d.acReportedBestLapTimeMs || 0);
      const bestLapNum = Number(d.bestLapNumber || 0);
      const avgCleanMs = Number(d.averageCleanLap || 0);
      const sdMs = Number(d.standardDeviationCleanLap || 0);
      const cv = Number(d.consistencyCoefficient || 0);
      const gapMs = Number(d.gapToSessionBestMs || 0);
      const cleanLapsCount = dLaps.filter((l) => l.validForPace || l.validForBest).length;

      const bestSectorsRaw = d.sectorStats?.bestMs || [0, 0, 0];
      const avgSectorsRaw = d.sectorStats?.averageMs || [0, 0, 0];

      const stints: CompactStint[] = Array.isArray(d.stints)
        ? d.stints.map((s: any, si: number) => ({
            id: Number(s.id ?? si + 1),
            tyre: String(s.compound || '—'),
            start: Number(s.startLap || 1),
            end: Number(s.endLap || 1),
            laps: Number(s.lapCount || 0),
            clean: Number(s.cleanLapCount || 0),
            avgMs: Math.round(Number(s.averageCleanLapMs || s.averageLapMs || 0)),
            bestMs: Math.round(Number(s.bestLapMs || 0)),
            degMs: Math.round(Number(s.degradationMsPerLap || 0)),
          }))
        : [];

      const pits: CompactPitStop[] = Array.isArray(d.pitStops)
        ? d.pitStops.map((p: any) => ({
            lap: Number(p.lap || 0),
            from: String(p.compoundBefore || ''),
            to: String(p.compoundAfter || ''),
            laneSec: Math.round((Number(p.pitLaneDurationSeconds) || 0) * 100) / 100,
            stopSec: Math.round((Number(p.stationaryDurationSeconds) || 0) * 100) / 100,
            done: Boolean(p.completed),
          }))
        : [];

      const mainTyre =
        stints[stints.length - 1]?.tyre ||
        dLaps[dLaps.length - 1]?.tyre ||
        '—';

      // Dinâmica avançada RaceReport 3.4
      const vd = d.vehicleDynamics;
      let dynamics: CompactDriverDynamics | undefined;
      if (vd && Number(vd.durationSeconds || 0) > 0 && Number(vd.samples || 0) > 0) {
        const dur = Number(vd.durationSeconds);
        const r1 = (n: number) => Math.round(n * 10) / 10;
        const r2 = (n: number) => Math.round(n * 100) / 100;
        const parseBand = (b: any): CompactCornerBand => {
          const sec = Number(b?.seconds || 0);
          return {
            avgKmh: sec > 0 ? r1(Number(b.speedWeighted || 0) / sec) : 0,
            avgLatG: sec > 0 ? r2(Number(b.lateralGWeighted || 0) / sec) : 0,
            pctTime: dur > 0 ? r1((sec / dur) * 100) : 0,
          };
        };
        const parseSecTel = (secObj: any): CompactSectorTelemetry | undefined => {
          const sDur = Number(secObj?.seconds || 0);
          if (!secObj || sDur <= 0) return undefined;
          return {
            avgKmh: r1(Number(secObj.speedWeighted || 0) / sDur),
            maxKmh: r1(Number(secObj.maxSpeedKmh || 0)),
            throttlePct: r1((Number(secObj.throttleWeighted || 0) / sDur) * 100),
            brakePct: r1((Number(secObj.brakeWeighted || 0) / sDur) * 100),
            avgLatG: r2(Number(secObj.lateralGWeighted || 0) / sDur),
          };
        };
        const tzRaw = vd.trackZones && typeof vd.trackZones === 'object' ? Object.entries(vd.trackZones) : [];
        const trackZones = tzRaw
          .map(([zName, zVal]: [string, any]) => {
            const zs = Number(zVal?.seconds || 0);
            return {
              name: zName,
              avgKmh: zs > 0 ? r1(Number(zVal.speedWeighted || 0) / zs) : 0,
              avgLatG: zs > 0 ? r2(Number(zVal.lateralGWeighted || 0) / zs) : 0,
              samples: Number(zVal?.samples || 0),
            };
          })
          .filter((z) => z.samples > 0)
          .slice(0, 24);

        const ftSec = Number(vd.fullThrottleSeconds || 0);
        const slSec = Number(vd.straightLineSeconds || 0);
        const brSec = Number(vd.brakingSeconds || 0);
        const brDecSec = Number(vd.brakingDecelSeconds || brSec);
        const acSec = Number(vd.accelerationSeconds || 0);

        dynamics = {
          samples: Number(vd.samples || 0),
          fullThrottlePct: r1((ftSec / dur) * 100),
          avgThrottlePct: r1((Number(vd.throttleWeighted || 0) / dur) * 100),
          fullThrottleAvgKmh: ftSec > 0 ? r1(Number(vd.fullThrottleSpeedWeighted || 0) / ftSec) : 0,
          straightLineAvgKmh: slSec > 0 ? r1(Number(vd.straightLineSpeedWeighted || 0) / slSec) : 0,
          straightLineTopKmh: r1(Number(vd.straightLineTopSpeedKmh || 0)),
          brakingPct: r1((brSec / dur) * 100),
          brakingAvgKmh: brSec > 0 ? r1(Number(vd.brakingSpeedWeighted || 0) / brSec) : 0,
          maxAccelG: r2(Number(vd.maxAccelerationG || 0)),
          avgAccelG: acSec > 0 ? r2(Number(vd.accelerationGWeighted || 0) / acSec) : 0,
          maxBrakeG: r2(Number(vd.maxBrakingG || 0)),
          avgBrakeDecelG: brDecSec > 0 ? r2(Number(vd.brakingDecelGWeighted || 0) / brDecSec) : 0,
          corners: {
            low: parseBand(vd.cornerBands?.low),
            medium: parseBand(vd.cornerBands?.medium),
            high: parseBand(vd.cornerBands?.high),
          },
          sectors: {
            s1: parseSecTel(vd.timingSectors?.S01),
            s2: parseSecTel(vd.timingSectors?.S02),
            s3: parseSecTel(vd.timingSectors?.S03),
          },
          trackZones: trackZones.length > 0 ? trackZones : undefined,
        };
      }

      const ts = d.tyreStats;
      const tyreStats = ts && (ts.averageCoreTemperatureC != null || ts.averageWear != null)
        ? {
            coreTempC: Math.round(Number(ts.averageCoreTemperatureC || 0) * 10) / 10,
            wear: Math.round(Number(ts.averageWear || 0) * 10000) / 10000,
            driftMsPerLap: ts.estimatedPaceDriftMsPerLap != null ? Math.round(Number(ts.estimatedPaceDriftMsPerLap)) : null,
          }
        : undefined;

      const pbh = d.paceByHalf;
      const paceByHalf = pbh && (pbh.firstHalfAverageMs != null || pbh.secondHalfAverageMs != null)
        ? {
            firstHalfMs: pbh.firstHalfAverageMs != null ? Math.round(Number(pbh.firstHalfAverageMs)) : null,
            secondHalfMs: pbh.secondHalfAverageMs != null ? Math.round(Number(pbh.secondHalfAverageMs)) : null,
            improvementMs: pbh.secondHalfImprovementMs != null ? Math.round(Number(pbh.secondHalfImprovementMs)) : null,
          }
        : undefined;

      const idx = driversRaw.length;
      driverIndexByName.set(normalizeStr(name), idx);

      driversRaw.push({
        idx,
        sigla: meta.sigla,
        name,
        number: meta.number,
        team,
        teamColor: resolveTeamColor(team, carModel),
        carModel,
        skin,
        isAI: Boolean(d.isAI ?? true),
        pos: Number(d.finishPosition || idx + 1),
        grid: Number(d.startPosition || d.finishPosition || idx + 1),
        gained: Number(d.positionsGained || 0),
        laps: Math.max(lapsCompleted, lapsCaptured, dLaps.length),
        cleanLaps: cleanLapsCount,
        lapsLed: Number(d.lapsLed || 0),
        bestMs: Math.round(bestMs),
        bestLapNum,
        avgCleanMs: Math.round(avgCleanMs),
        sdMs: Math.round(sdMs),
        cv: Math.round(cv * 10000) / 10000,
        gapMs: Math.round(gapMs),
        gapFormatted: gapMs > 0 ? `+${(gapMs / 1000).toFixed(3)}s` : bestMs > 0 ? '—' : 'N/A',
        avgSpeed: Math.round((Number(d.averageSpeedKmh) || 0) * 10) / 10,
        maxSpeed: Math.round((Number(d.maximumSpeedKmh) || 0) * 10) / 10,
        bestSectors: [
          Math.round(Number(bestSectorsRaw[0]) || 0),
          Math.round(Number(bestSectorsRaw[1]) || 0),
          Math.round(Number(bestSectorsRaw[2]) || 0),
        ],
        avgSectors: [
          Math.round(Number(avgSectorsRaw[0]) || 0),
          Math.round(Number(avgSectorsRaw[1]) || 0),
          Math.round(Number(avgSectorsRaw[2]) || 0),
        ],
        overtakes: Number(d.overtakes || 0),
        overtaken: Number(d.overtaken || 0),
        score: d.performance?.score != null ? Math.round(Number(d.performance.score) * 10) / 10 : null,
        dnf: Boolean(d.retirement),
        tyre: mainTyre,
        stints,
        pits,
        posByLap: Array.isArray(d.positionsByLap) && d.positionsByLap.length <= 90
          ? d.positionsByLap.map((p: any) => Number(p?.position ?? p ?? 0))
          : undefined,
        points: 0,
        dynamics,
        tyreStats,
        paceByHalf,
        perfComponents: d.performance?.components && typeof d.performance.components === 'object'
          ? d.performance.components
          : undefined,
        engineLifeMin: d.engineLifeLeftMinimum != null ? Math.round(Number(d.engineLifeLeftMinimum)) : null,
        gearboxDmgMax: d.gearboxDamageMaximum != null ? Math.round(Number(d.gearboxDamageMaximum) * 10) / 10 : null,
        timeLeadingSec: d.timeLeadingSeconds != null ? Math.round(Number(d.timeLeadingSeconds) * 10) / 10 : undefined,
      });
    }
  } else {
    // Fallback para JSON padrão do Assetto Corsa sem _raceReport
    const raceResult: number[] = Array.isArray(session0.raceResult) ? session0.raceResult : [];
    const lapsByCar = new Map<number, any[]>();
    for (const l of acLaps) {
      if (!lapsByCar.has(l.car)) lapsByCar.set(l.car, []);
      lapsByCar.get(l.car)!.push(l);
    }

    const orderedCarIds =
      raceResult.length > 0
        ? raceResult
        : players.map((_, i) => i);

    orderedCarIds.forEach((carId, rankIdx) => {
      const p = players[carId];
      if (!p) return;
      const name = String(p.name || `Piloto ${carId}`).trim();
      const skin = String(p.skin || '').trim();
      const cLaps = lapsByCar.get(carId) || [];

      if (isHostSlot(name, skin)) {
        excludedHosts++;
        return;
      }

      const valid = cLaps.filter((l) => l.time > 0).map((l) => l.time);
      const bestMs = valid.length > 0 ? Math.min(...valid) : 0;
      const meta = resolveDriverMeta(name, 0, '');
      const idx = driversRaw.length;
      driverIndexByName.set(normalizeStr(name), idx);

      driversRaw.push({
        idx,
        sigla: meta.sigla,
        name,
        number: meta.number,
        team: meta.team,
        teamColor: resolveTeamColor(meta.team, p.car || ''),
        carModel: String(p.car || ''),
        skin,
        isAI: true,
        pos: rankIdx + 1,
        grid: carId + 1,
        gained: carId + 1 - (rankIdx + 1),
        laps: Array.isArray(session0.lapstotal) ? Math.max(session0.lapstotal[carId] || 0, cLaps.length) : cLaps.length,
        cleanLaps: cLaps.filter((l) => !l.cuts).length,
        lapsLed: 0,
        bestMs: Math.round(bestMs),
        bestLapNum: 0,
        avgCleanMs: valid.length > 0 ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length) : 0,
        sdMs: 0,
        cv: 0,
        gapMs: 0,
        gapFormatted: '—',
        avgSpeed: 0,
        maxSpeed: 0,
        bestSectors: [0, 0, 0],
        avgSectors: [0, 0, 0],
        overtakes: 0,
        overtaken: 0,
        score: null,
        dnf: false,
        tyre: String(cLaps[cLaps.length - 1]?.tyre || '—'),
        stints: [],
        pits: [],
        points: 0,
      });
    });
  }

  // Classificação detectada (PRACTICE / QUALY / RACE + Sprint km check)
  const completedLaps = Math.max(
    0,
    ...driversRaw.map((d) => d.laps || 0)
  );

  const classification = detectSessionClassification({
    sourceFormat,
    sessionTypeRaw,
    sessionTypeCode,
    sessionName,
    fileName,
    lapTarget,
    completedLaps,
    durationTargetMinutes,
    durationSeconds,
    trackLengthM: trackLengthM || (detectedTrack ? detectedTrack.circuitLengthKm * 1000 : 5200),
    scheduledRaceLaps,
    existingPracticeSlots,
  });

  // Ordena pilotos conforme o tipo da sessão
  if (classification.category === 'QUALY' || classification.category === 'PRACTICE') {
    driversRaw.sort((a, b) => {
      if (a.bestMs > 0 && b.bestMs > 0) return a.bestMs - b.bestMs;
      if (a.bestMs > 0) return -1;
      if (b.bestMs > 0) return 1;
      return a.pos - b.pos;
    });
    const bestOverall = driversRaw.find((d) => d.bestMs > 0)?.bestMs || 0;
    driversRaw.forEach((d, i) => {
      d.pos = i + 1;
      if (d.bestMs > 0 && bestOverall > 0) {
        const diff = d.bestMs - bestOverall;
        d.gapMs = diff;
        d.gapFormatted = diff === 0 ? (classification.category === 'QUALY' ? 'POLE' : 'Líder') : `+${(diff / 1000).toFixed(3)}s`;
      } else {
        d.gapFormatted = '—';
      }
    });
  } else {
    driversRaw.sort((a, b) => a.pos - b.pos);
    driversRaw.forEach((d, i) => {
      d.pos = i + 1;
      const ptsTable = classification.isAutoSprint ? F1_SPRINT_POINTS : F1_RACE_POINTS;
      d.points = d.dnf ? 0 : ptsTable[i] || 0;
      if (i === 0) {
        d.gapFormatted = 'Vencedor';
      } else if (d.dnf) {
        d.gapFormatted = 'DNF';
      } else if (d.gapMs > 0) {
        d.gapFormatted = `+${(d.gapMs / 1000).toFixed(3)}s`;
      } else if (d.laps < completedLaps) {
        const diffLaps = completedLaps - d.laps;
        d.gapFormatted = `+${diffLaps} ${diffLaps === 1 ? 'Volta' : 'Voltas'}`;
      } else {
        d.gapFormatted = '—';
      }
    });
  }

  // Atualiza índice rápido pós-ordenação
  driverIndexByName.clear();
  driversRaw.forEach((d, i) => {
    d.idx = i;
    driverIndexByName.set(normalizeStr(d.name), i);
  });

  // Compacta voltas em formato colunar (muito menor!)
  const compactLaps: CompactLapTuple[] = [];
  if (lapDetails.length > 0) {
    for (const l of lapDetails) {
      const dIdx = driverIndexByName.get(normalizeStr(l.driver || ''));
      if (dIdx === undefined) continue;
      let flags = 0;
      if (l.validForBest) flags |= 1;
      if (l.validForPace) flags |= 2;
      if (l.inLap) flags |= 4;
      if (l.outLap) flags |= 8;
      compactLaps.push([
        dIdx,
        Number(l.lap || (l.lapIndex ?? 0) + 1),
        Math.round(Number(l.timeMs || 0)),
        Math.round(Number(l.sectorsMs?.[0] || 0)),
        Math.round(Number(l.sectorsMs?.[1] || 0)),
        Math.round(Number(l.sectorsMs?.[2] || 0)),
        Number(l.cuts || 0),
        String(l.tyre || ''),
        flags,
        Math.round(Number(l.topSpeedKmh || 0)),
        Math.round((Number(l.fuelUsedLitres) || 0) * 100) / 100,
      ]);
    }
  } else if (acLaps.length > 0) {
    for (const l of acLaps) {
      const pName = players[l.car]?.name || '';
      const dIdx = driverIndexByName.get(normalizeStr(pName));
      if (dIdx === undefined) continue;
      compactLaps.push([
        dIdx,
        Number((l.lap ?? 0) + 1),
        Math.round(Number(l.time || 0)),
        Math.round(Number(l.sectors?.[0] || 0)),
        Math.round(Number(l.sectors?.[1] || 0)),
        Math.round(Number(l.sectors?.[2] || 0)),
        Number(l.cuts || 0),
        String(l.tyre || ''),
        l.cuts ? 0 : 3,
        0,
        0,
      ]);
    }
  }

  // Compacta clima/pista (ex: 21.622 -> 64 pontos!)
  const rawConditions: any[] = Array.isArray(rr?.conditionsSamples) ? rr.conditionsSamples : [];
  const compactConditions = downsampleConditions(rawConditions, 64);

  // Compacta teamPerformance (incluindo dinâmica aerodinâmica e curvas)
  const teams: CompactTeamPerf[] = Array.isArray(rr?.teamPerformance)
    ? rr.teamPerformance.map((tp: any) => {
        const dyn = tp.dynamics;
        const r1 = (n: number) => Math.round((Number(n) || 0) * 10) / 10;
        const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
        return {
          team: String(tp.team || ''),
          color: resolveTeamColor(tp.team || ''),
          drivers: Array.isArray(tp.drivers)
            ? tp.drivers.filter((dn: string) => !isHostSlot(dn))
            : [],
          bestLapMs: Math.round(Number(tp.bestLapMs || 0)),
          avgCleanMs: Math.round(Number(tp.averageRawCleanLapMs || 0)),
          avgSectors: [
            Math.round(Number(tp.averageSectorMs?.[0] || 0)),
            Math.round(Number(tp.averageSectorMs?.[1] || 0)),
            Math.round(Number(tp.averageSectorMs?.[2] || 0)),
          ],
          avgSpeed: r1(tp.averageSpeedKmh),
          avgTopSpeed: r1(tp.averageTopSpeedKmh),
          maxTopSpeed: r1(tp.highestTopSpeedKmh),
          topSpeedGap: r1(tp.topSpeedGapToFastestTeamKmh),
          paceRank: tp.paceRank != null ? Number(tp.paceRank) : null,
          paceGapMs: tp.paceGapToBestMs != null ? Math.round(Number(tp.paceGapToBestMs)) : null,
          dynamics: dyn
            ? {
                fullThrottleAvgKmh: r1(dyn.averageFullThrottleSpeedKmh),
                straightLineAvgKmh: r1(dyn.averageStraightLineSpeedKmh),
                brakingAvgKmh: r1(dyn.averageSpeedDuringBrakingKmh),
                accelG: r2(dyn.averagePositiveAccelerationG),
                brakeDecelG: dyn.averageBrakingDecelG != null ? r2(dyn.averageBrakingDecelG) : null,
                corners: {
                  low: {
                    avgKmh: r1(dyn.cornerSpeedBands?.low?.averageSpeedKmh),
                    avgLatG: r2(dyn.cornerSpeedBands?.low?.averageLateralG),
                  },
                  medium: {
                    avgKmh: r1(dyn.cornerSpeedBands?.medium?.averageSpeedKmh),
                    avgLatG: r2(dyn.cornerSpeedBands?.medium?.averageLateralG),
                  },
                  high: {
                    avgKmh: r1(dyn.cornerSpeedBands?.high?.averageSpeedKmh),
                    avgLatG: r2(dyn.cornerSpeedBands?.high?.averageLateralG),
                  },
                },
              }
            : undefined,
        };
      })
    : [];

  // Compacta compostos de pneus (tyreCompounds)
  const compounds: CompactCompoundSummary[] = Array.isArray(rr?.tyreCompounds)
    ? rr.tyreCompounds.map((tc: any) => ({
        compound: String(tc.compound || '—'),
        cleanLapCount: Number(tc.cleanLapCount || 0),
        driverCount: Number(tc.driverCount || 0),
        bestDriver: isHostSlot(String(tc.bestDriver || '')) ? '—' : String(tc.bestDriver || '—'),
        bestLapMs: Math.round(Number(tc.bestLapMs || 0)),
        averageLapMs: Math.round(Number(tc.averageLapMs || 0)),
        standardDeviationMs: tc.standardDeviationMs != null ? Math.round(Number(tc.standardDeviationMs)) : null,
        deltaToFastestAvgMs: Math.round(Number(tc.deltaToFastestAverageMs || 0)),
        averageSectorMs: [
          Math.round(Number(tc.averageSectorMs?.[0] || 0)),
          Math.round(Number(tc.averageSectorMs?.[1] || 0)),
          Math.round(Number(tc.averageSectorMs?.[2] || 0)),
        ],
      }))
    : [];

  // Limita eventos para manter arquivo compacto
  const rawEvents: any[] = Array.isArray(rr?.events) ? rr.events : [];
  const compactEvents: CompactEvent[] = rawEvents
    .filter((ev) => !isHostSlot(String(ev.driver || '')))
    .slice(0, 120)
    .map((ev) => ({
      t: Math.round((Number(ev.timeSeconds) || 0) * 10) / 10,
      lap: Number(ev.lap || 0),
      type: String(ev.type || ''),
      driver: String(ev.driver || ''),
      pos: Number(ev.position || 0),
    }));

  const overtakes: CompactOvertake[] = Array.isArray(rr?.overtakes)
    ? rr.overtakes
        .filter((ov: any) => !isHostSlot(String(ov.driver || '')) && !isHostSlot(String(ov.passedDriver || '')))
        .slice(0, 150)
        .map((ov: any) => ({
          lap: Number(ov.lap || 0),
          t: Math.round((Number(ov.timeSeconds) || 0) * 10) / 10,
          driver: String(ov.driver || ''),
          passed: String(ov.passedDriver || ''),
          from: Number(ov.fromPosition || 0),
          to: Number(ov.toPosition || 0),
          speedDelta: Math.round((Number(ov.speedAdvantageKmh) || 0) * 10) / 10,
        }))
    : [];

  const awards = Array.isArray(rr?.awards)
    ? rr.awards
        .filter((a: any) => a.status === 'awarded' && !isHostSlot(String(a.driver || '')))
        .map((a: any) => ({
          title: String(a.title || ''),
          driver: a.driver ? String(a.driver) : null,
          status: String(a.status || ''),
          explanation: String(a.explanation || ''),
        }))
    : [];

  const structuredInsights: CompactStructuredInsight[] = Array.isArray(rr?.insights)
    ? rr.insights
        .slice(0, 30)
        .map((s: any) => ({
          title: String(s?.title || 'Telemetria'),
          detail: String(typeof s === 'string' ? s : s?.detail || s?.text || s?.message || ''),
          confidence: String(s?.confidence || 'measured'),
        }))
        .filter((item: CompactStructuredInsight) => Boolean(item.detail) && !isHostSlot(item.detail))
    : [];

  const insights = structuredInsights.slice(0, 20).map((item) => item.detail);

  const warnings = Array.isArray(rr?.dataWarnings)
    ? rr.dataWarnings.slice(0, 15).map((s: any) => String(s))
    : [];

  // Volta mais rápida & setores (ignorando sempre qualquer host slot)
  const rawFl = rr?.fastestLap;
  const flObj = rawFl && !isHostSlot(String(rawFl.driver || '')) ? rawFl : null;
  const flDriverObj = flObj
    ? driversRaw.find((d) => normalizeStr(d.name) === normalizeStr(flObj.driver || ''))
    : [...driversRaw].filter((d) => d.bestMs > 0).sort((a, b) => a.bestMs - b.bestMs)[0];

  const fastestLap = {
    driver: flObj?.driver || flDriverObj?.name || '—',
    sigla: flDriverObj?.sigla || (flObj?.driver ? resolveDriverMeta(flObj.driver, 0).sigla : '—'),
    team: flDriverObj?.team || '—',
    lap: Number(flObj?.lap || flDriverObj?.bestLapNum || 0),
    timeMs: Math.round(Number(flObj?.timeMs || flDriverObj?.bestMs || 0)),
    timeFormatted: formatMs(flObj?.timeMs || flDriverObj?.bestMs || 0),
  };

  const fastestSectors = Array.isArray(rr?.fastestSectors)
    ? rr.fastestSectors
        .filter((fs: any) => !isHostSlot(String(fs.driver || '')))
        .map((fs: any) => {
          const meta = resolveDriverMeta(fs.driver || '', 0);
          return {
            sector: Number(fs.sector || 1),
            driver: String(fs.driver || '—'),
            sigla: meta.sigla,
            lap: Number(fs.lap || 0),
            timeMs: Math.round(Number(fs.timeMs || 0)),
            timeFormatted: formatMs(fs.timeMs || 0),
          };
        })
    : [];

  const gpId = detectedTrack?.gpId || seasonRaces[0]?.id || 1;
  const gpName = detectedTrack?.gpName || targetRace?.gp_nome || trackRaw;
  const circuitName = detectedTrack?.circuitName || targetRace?.circuito || trackRaw;
  const flagEmoji = detectedTrack?.flagEmoji || '🏁';

  const compact: CompactSessionRecord = {
    v: 1,
    key: `${year}_${gpId}_${classification.suggestedSlot}`,
    year,
    gpId,
    gpName,
    circuitName,
    flagEmoji,
    slot: classification.suggestedSlot,
    category: classification.category,
    isSprint: classification.isAutoSprint,
    sourceFormat,
    fileName,
    savedAt: new Date().toISOString(),
    capturedAt,
    trackKey: trackRaw,
    trackLengthM: Math.round(trackLengthM || (detectedTrack?.circuitLengthKm || 5.2) * 1000),
    sessionName,
    durationSeconds: Math.round(durationSeconds * 10) / 10,
    durationTargetMinutes,
    lapTarget,
    completedLaps,
    distanceKm:
      lapTarget > 0
        ? classification.configuredDistanceKm
        : classification.completedDistanceKm,
    isDistanceEstimated: lapTarget === 0,
    distanceBasis: lapTarget > 0 ? 'target' : 'completed',
    rainIntensity: Number(rrSession.rainIntensity || 0),
    roadGrip: Math.round((Number(rrSession.roadGrip ?? 1)) * 1000) / 1000,
    fastestLap,
    fastestSectors,
    drivers: driversRaw,
    teams,
    laps: compactLaps,
    conditions: compactConditions,
    events: compactEvents,
    overtakes,
    awards,
    insights,
    structuredInsights,
    compounds,
    warnings,
    stats: {
      rawBytes,
      optimizedBytes: 0,
      compressionPct: 0,
      conditionsOriginal: rawConditions.length,
      conditionsKept: compactConditions.length,
      excludedHosts,
      totalLapsRecorded: compactLaps.length,
    },
  };

  // Calcula tamanho exato otimizado em bytes (sem pretty-print)
  const optimizedBytes = new Blob([JSON.stringify(compact)]).size;
  const compressionPct =
    rawBytes > 0 ? Math.max(0, Math.round((1 - optimizedBytes / rawBytes) * 1000) / 10) : 0;
  compact.stats.optimizedBytes = optimizedBytes;
  compact.stats.compressionPct = compressionPct;

  const leader = driversRaw[0] || null;
  const leaderPreview = leader
    ? {
        name: leader.name,
        team: leader.team,
        timeFormatted: formatMs(leader.bestMs),
        lap: leader.bestLapNum || undefined,
      }
    : null;

  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${fileName}`,
    fileName,
    sourceFormat,
    rawBytes,
    estimatedOptimizedBytes: optimizedBytes,
    compressionPct,
    trackRaw,
    trackLengthM: compact.trackLengthM,
    detectedTrack,
    category: classification.category,
    suggestedSlot: classification.suggestedSlot,
    selectedGpId: gpId,
    selectedSlot: classification.suggestedSlot,
    lapTarget,
    completedLaps,
    durationSeconds: compact.durationSeconds,
    durationTargetMinutes,
    configuredDistanceKm: classification.configuredDistanceKm,
    completedDistanceKm: classification.completedDistanceKm,
    sprintConfidenceReason: classification.sprintConfidenceReason,
    isAutoSprint: classification.isAutoSprint,
    driversCount: driversRaw.length + excludedHosts,
    activeDriversCount: driversRaw.length,
    excludedHosts,
    conditionsOriginal: rawConditions.length,
    conditionsKept: compactConditions.length,
    capturedAt,
    sessionName,
    leaderPreview,
    warnings,
    compact,
  };
}

/**
 * Ponto de entrada universal: analisa qualquer arquivo (.txt RACEREPORT/QUALYREPORT/PRACTICE,
 * .json RaceReport/3.4 ou Assetto Corsa JSON padrão) com fatiamento rápido sem travar a thread principal.
 */
export async function parseAnyTelemetryFile(
  input: File | { name: string; text?: string; content?: any },
  seasonRaces: any[],
  year: number,
  onProgress?: (stage: string) => void
): Promise<ParsedImportCandidate> {
  let fileName = 'arquivo';
  let rawText = '';
  let rawBytes = 0;

  if (input instanceof File) {
    fileName = input.name;
    rawBytes = input.size;
    onProgress?.(`Lendo ${fileName} (${formatBytes(rawBytes)})...`);
    rawText = await input.text();
  } else {
    fileName = input.name || 'arquivo.json';
    if (input.text) {
      rawText = input.text;
      rawBytes = new Blob([rawText]).size;
    } else if (input.content) {
      rawText = JSON.stringify(input.content);
      rawBytes = new Blob([rawText]).size;
    }
  }

  // Libera o event loop brevemente em arquivos grandes (>1MB) para manter a UI fluida
  if (rawBytes > 1024 * 1024) {
    onProgress?.(`Otimizando arquivo grande (${formatBytes(rawBytes)})...`);
    await new Promise((r) => setTimeout(r, 10));
  }

  const lowerName = fileName.toLowerCase();
  const trimmedHead = rawText.slice(0, 200).trimStart();

  // Caso 1: Arquivo .txt com bloco JSON embutido (RACEREPORT, QUALYREPORT, PRACTICE)
  const startIdx = rawText.indexOf(RR_JSON_START);
  const endIdx = rawText.indexOf(RR_JSON_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const jsonSlice = rawText.slice(startIdx + RR_JSON_START.length, endIdx).trim();
    let format: DetectedSourceFormat = 'racereport_txt';
    if (trimmedHead.startsWith('PRACTICE') || lowerName.includes('practice')) {
      format = 'practice_txt';
    } else if (trimmedHead.startsWith('QUALYREPORT') || lowerName.includes('qualy')) {
      format = 'qualyreport_txt';
    }

    onProgress?.(`Extraindo telemetria estruturada de ${fileName}...`);
    const parsedJson = JSON.parse(jsonSlice);
    return extractFromDashboardJson(parsedJson, format, rawText, fileName, rawBytes, seasonRaces, year);
  }

  // Caso 2: Arquivo .json direto (season_xxx.json / RaceReport/3.4 / AC padrão)
  if (trimmedHead.startsWith('{')) {
    const parsedJson =
      !(input instanceof File) && input.content && typeof input.content === 'object'
        ? input.content
        : JSON.parse(rawText);

    const format: DetectedSourceFormat = parsedJson._raceReport ? 'racereport_json' : 'ac_json';
    return extractFromDashboardJson(parsedJson, format, rawText, fileName, rawBytes, seasonRaces, year);
  }

  // Caso 3: Fallback adaptativo linha-a-linha para .txt sem bloco JSON
  onProgress?.(`Lendo linhas de relatório texto de ${fileName}...`);
  const fb = parseTextReportFallback(rawText, fileName);
  const detectedTrack = matchTrackToCalendar(fb.track, fileName, seasonRaces, 0);
  const gpId = detectedTrack?.gpId || seasonRaces[0]?.id || 1;
  const targetRace = seasonRaces.find((r) => r.id === gpId);
  const classification = detectSessionClassification({
    sourceFormat: fb.sourceFormat,
    sessionTypeRaw: fb.sessionType,
    sessionTypeCode: fb.sessionTypeCode,
    sessionName: fb.sessionName,
    fileName,
    lapTarget: fb.lapTarget,
    completedLaps: 0,
    durationTargetMinutes: fb.durationTargetMinutes,
    durationSeconds: fb.durationSeconds,
    trackLengthM: (detectedTrack?.circuitLengthKm || 5.2) * 1000,
    scheduledRaceLaps: detectedTrack?.scheduledLaps || targetRace?.lapsCount || 56,
    existingPracticeSlots: targetRace?.results?.practice_sessions,
  });

  const compact: CompactSessionRecord = {
    v: 1,
    key: `${year}_${gpId}_${classification.suggestedSlot}`,
    year,
    gpId,
    gpName: detectedTrack?.gpName || targetRace?.gp_nome || fb.track || fileName,
    circuitName: detectedTrack?.circuitName || targetRace?.circuito || fb.track,
    flagEmoji: detectedTrack?.flagEmoji || '🏁',
    slot: classification.suggestedSlot,
    category: classification.category,
    isSprint: classification.isAutoSprint,
    sourceFormat: fb.sourceFormat,
    fileName,
    savedAt: new Date().toISOString(),
    capturedAt: fb.capturedAt,
    trackKey: fb.track,
    trackLengthM: Math.round((detectedTrack?.circuitLengthKm || 5.2) * 1000),
    sessionName: fb.sessionName,
    durationSeconds: fb.durationSeconds,
    durationTargetMinutes: fb.durationTargetMinutes,
    lapTarget: fb.lapTarget,
    completedLaps: 0,
    distanceKm: classification.configuredDistanceKm,
    isDistanceEstimated: true,
    distanceBasis: 'target',
    rainIntensity: 0,
    roadGrip: 1,
    fastestLap: {
      driver: fb.drivers[0]?.name || '—',
      sigla: fb.drivers[0]?.sigla || '—',
      team: fb.drivers[0]?.team || '—',
      lap: 0,
      timeMs: fb.drivers[0]?.bestMs || 0,
      timeFormatted: formatMs(fb.drivers[0]?.bestMs || 0),
    },
    fastestSectors: [],
    drivers: fb.drivers,
    teams: [],
    laps: [],
    conditions: [],
    events: [],
    overtakes: [],
    awards: [],
    insights: [],
    warnings: ['Relatório lido no modo adaptativo de texto (sem bloco JSON embutido).'],
    stats: {
      rawBytes,
      optimizedBytes: 0,
      compressionPct: 0,
      conditionsOriginal: 0,
      conditionsKept: 0,
      excludedHosts: 0,
      totalLapsRecorded: 0,
    },
  };

  const optimizedBytes = new Blob([JSON.stringify(compact)]).size;
  compact.stats.optimizedBytes = optimizedBytes;
  compact.stats.compressionPct = rawBytes > 0 ? Math.max(0, Math.round((1 - optimizedBytes / rawBytes) * 1000) / 10) : 0;

  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${fileName}`,
    fileName,
    sourceFormat: fb.sourceFormat,
    rawBytes,
    estimatedOptimizedBytes: optimizedBytes,
    compressionPct: compact.stats.compressionPct,
    trackRaw: fb.track,
    trackLengthM: compact.trackLengthM,
    detectedTrack,
    category: classification.category,
    suggestedSlot: classification.suggestedSlot,
    selectedGpId: gpId,
    selectedSlot: classification.suggestedSlot,
    lapTarget: fb.lapTarget,
    completedLaps: 0,
    durationSeconds: fb.durationSeconds,
    durationTargetMinutes: fb.durationTargetMinutes,
    configuredDistanceKm: classification.configuredDistanceKm,
    completedDistanceKm: 0,
    sprintConfidenceReason: classification.sprintConfidenceReason,
    isAutoSprint: classification.isAutoSprint,
    driversCount: fb.drivers.length,
    activeDriversCount: fb.drivers.length,
    excludedHosts: 0,
    conditionsOriginal: 0,
    conditionsKept: 0,
    capturedAt: fb.capturedAt,
    sessionName: fb.sessionName,
    leaderPreview: fb.drivers[0]
      ? { name: fb.drivers[0].name, team: fb.drivers[0].team, timeFormatted: formatMs(fb.drivers[0].bestMs) }
      : null,
    warnings: compact.warnings,
    compact,
  };
}

/**
 * Converte um CompactSessionRecord em TelemetryPaceSummary para compatibilidade total
 * com os gráficos e modais já existentes (PaceAnalyticsHub, TelemetryPaceModal, etc.).
 */
export function compactRecordToPaceSummary(rec: CompactSessionRecord): TelemetryPaceSummary {
  const sessionTypeMap: Record<SessionSlotKey, 'RACE' | 'SPRINT' | 'QUALY' | 'PRACTICE'> = {
    tl1: 'PRACTICE',
    tl2: 'PRACTICE',
    tl3: 'PRACTICE',
    sprint_qualy: 'QUALY',
    qualy: 'QUALY',
    sprint: 'SPRINT',
    race: 'RACE',
  };

  const lapsByDriver = new Map<number, ClassifiedLap[]>();
  for (const tup of rec.laps) {
    const [dIdx, lapNum, timeMs, s1, s2, s3, cuts, tyre, flags] = tup;
    if (!lapsByDriver.has(dIdx)) lapsByDriver.set(dIdx, []);
    const isIn = (flags & 4) !== 0;
    const isOut = (flags & 8) !== 0;
    const isClean = (flags & 2) !== 0 || (!isIn && !isOut && cuts === 0 && timeMs > 0);
    lapsByDriver.get(dIdx)!.push({
      lapIndex: lapNum - 1,
      lapNumber: lapNum,
      carId: dIdx,
      timeMs,
      timeFormatted: formatMs(timeMs),
      sectors: { s1, s2, s3 },
      sectorsFormatted: { s1: formatMs(s1), s2: formatMs(s2), s3: formatMs(s3) },
      cuts,
      tyre: tyre || '—',
      classification: isIn ? 'IN_LAP' : isOut ? 'OUT_LAP' : cuts > 0 ? 'INCIDENTE' : isClean ? 'VOLTA_LIMPA' : 'TRAFEGO_ANOMALO',
      classificationLabel: isIn ? 'Pit In' : isOut ? 'Pit Out' : cuts > 0 ? `Corte (${cuts})` : isClean ? 'Volta Limpa' : 'Fora do ritmo',
      isClean,
      deltaToMedianMs: 0,
    });
  }

  const driversPace: DriverPaceReport[] = rec.drivers.map((d) => {
    const allLaps = lapsByDriver.get(d.idx) || [];
    const stints: StintAnalysis[] = d.stints.map((s, si) => ({
      stintNumber: si + 1,
      tyre: s.tyre,
      startLap: s.start,
      endLap: s.end,
      lapCount: s.laps,
      cleanLapCount: s.clean,
      averagePaceMs: s.avgMs,
      averagePaceFormatted: formatMs(s.avgMs),
      bestLapMs: s.bestMs,
      bestLapFormatted: formatMs(s.bestMs),
      degradationPerLapSec: Math.round(s.degMs) / 1000,
    }));

    const idealMs =
      d.bestSectors[0] > 0 && d.bestSectors[1] > 0 && d.bestSectors[2] > 0
        ? d.bestSectors[0] + d.bestSectors[1] + d.bestSectors[2]
        : 0;

    return {
      carId: d.idx,
      driverName: d.name,
      driverSigla: d.sigla,
      driverNumber: d.number,
      teamName: d.team,
      carModel: d.carModel,
      skin: d.skin,
      isEligible: d.laps > 0 && !d.dnf,
      hasEnoughData: d.cleanLaps >= 2 || d.laps >= 1,
      totalLaps: d.laps,
      cleanLapsCount: d.cleanLaps,
      cleanLapsRatio: d.laps > 0 ? Math.round((d.cleanLaps / d.laps) * 1000) / 10 : 0,
      isDNF: d.dnf,
      dnfLap: d.dnf ? d.laps : undefined,
      status: d.pos === 1 && rec.category === 'RACE' ? 'Vencedor' : d.dnf ? `DNF (V${d.laps})` : d.gapFormatted,
      cleanAveragePaceMs: d.avgCleanMs || d.bestMs,
      cleanAveragePaceFormatted: formatMs(d.avgCleanMs || d.bestMs),
      cleanMedianPaceMs: d.avgCleanMs || d.bestMs,
      cleanMedianPaceFormatted: formatMs(d.avgCleanMs || d.bestMs),
      paceDeltaToLeaderMs: d.gapMs,
      paceDeltaFormatted: d.gapFormatted,
      consistencyStdDevSec: Math.round(d.sdMs) / 1000,
      consistencyScore: Math.max(0, Math.min(100, Math.round((1 - d.cv * 10) * 100))),
      stints,
      bestLapMs: d.bestMs,
      bestLapFormatted: formatMs(d.bestMs),
      bestLapNumber: d.bestLapNum,
      idealLapMs: idealMs,
      idealLapFormatted: formatMs(idealMs),
      idealLapDeltaMs: idealMs > 0 && d.bestMs > 0 ? d.bestMs - idealMs : 0,
      bestSectors: { s1: d.bestSectors[0], s2: d.bestSectors[1], s3: d.bestSectors[2] },
      bestSectorsFormatted: {
        s1: formatMs(d.bestSectors[0]),
        s2: formatMs(d.bestSectors[1]),
        s3: formatMs(d.bestSectors[2]),
      },
      best3LapsAverageMs: d.avgCleanMs || d.bestMs,
      best3LapsAverageFormatted: formatMs(d.avgCleanMs || d.bestMs),
      best5LapsAverageMs: d.avgCleanMs || d.bestMs,
      best5LapsAverageFormatted: formatMs(d.avgCleanMs || d.bestMs),
      ballastKg: 0,
      restrictorPct: 0,
      aiLevel: 100,
      aiAggression: 70,
      driverVsCarDeltaMs: 0,
      driverVsTeammateDeltaMs: 0,
      finalPosition: d.pos,
      gridPosition: d.grid,
      totalTimeMs: d.bestMs,
      totalTimeFormatted: formatMs(d.bestMs),
      intervalGapFormatted: d.gapFormatted,
      points: d.points,
      pitStops: d.pits.map((p) => ({ lap: p.lap, toTyre: p.to || '—' })),
      lapsLed: d.lapsLed,
      allLaps,
    };
  });

  const teamsPace: TeamPaceReport[] = rec.teams.map((t, idx) => ({
    teamName: t.team,
    carModel: t.team,
    drivers: driversPace.filter((d) => d.teamName === t.team),
    cleanAveragePaceMs: t.avgCleanMs || t.bestLapMs,
    cleanAveragePaceFormatted: formatMs(t.avgCleanMs || t.bestLapMs),
    paceRank: t.paceRank || idx + 1,
    deltaToFastestTeamMs: t.paceGapMs || 0,
    deltaToFastestTeamFormatted: t.paceGapMs ? `+${(t.paceGapMs / 1000).toFixed(3)}s` : '—',
    teammateDeltaMs: 0,
    teammateDeltaFormatted: '—',
    totalLapsCompleted: driversPace.filter((d) => d.teamName === t.team).reduce((a, b) => a + b.totalLaps, 0),
    bestTeamLapFormatted: formatMs(t.bestLapMs),
    reliabilityIndex: 100,
  }));

  const winner = driversPace[0];

  return {
    track: rec.trackKey,
    trackNameFormatted: rec.gpName,
    sessionName: rec.sessionName,
    sessionType: sessionTypeMap[rec.slot],
    totalLapsScheduled: rec.lapTarget || rec.completedLaps,
    totalLapsRecorded: rec.stats.totalLapsRecorded,
    participantCount: rec.drivers.length,
    eligibleDriversCount: rec.drivers.filter((d) => d.laps > 0).length,
    finishersCount: rec.drivers.filter((d) => !d.dnf).length,
    dnfCount: rec.drivers.filter((d) => d.dnf).length,
    dnfDrivers: rec.drivers.filter((d) => d.dnf).map((d) => ({
      driverName: d.name,
      teamName: d.team,
      lap: d.laps,
      reason: 'Abandono',
    })),
    hasSprintShootout: rec.slot === 'sprint_qualy',
    fastestLap: {
      driverName: rec.fastestLap.driver,
      driverSigla: rec.fastestLap.sigla,
      teamName: rec.fastestLap.team,
      lapNumber: rec.fastestLap.lap,
      timeMs: rec.fastestLap.timeMs,
      timeFormatted: rec.fastestLap.timeFormatted,
    },
    winner: {
      driverName: winner?.driverName || '—',
      driverSigla: winner?.driverSigla || '—',
      teamName: winner?.teamName || '—',
      totalTimeFormatted: winner?.totalTimeFormatted || '—',
      lapsCompleted: winner?.totalLaps || 0,
    },
    driversPace,
    teamsPace,
    validationErrors: rec.warnings,
    rawAcJson: null,
  };
}
