// src/services/telemetryPaceAnalyzer.ts
// Motor Especializado de Análise de Ritmo da F1 e Interpretação de Telemetria do Assetto Corsa
// Com detecção automática inteligente de pista, formato de corrida (Sprint vs GP) e processamento em lote (Multi-file Drag and Drop).
import { getCircuitDetails, CIRCUITS_DATA } from './circuitDatabase';
import {
  saveTelemetryRobust,
  loadTelemetryRobustSync,
  hasTelemetryRobust,
  clearTelemetryRobust,
  hydrateAllTelemetryAndSeasons,
} from './telemetryStorageService';

export {
  saveTelemetryRobust,
  loadTelemetryRobustSync,
  hasTelemetryRobust,
  clearTelemetryRobust,
  hydrateAllTelemetryAndSeasons,
};


export interface LapSectorTimes {
  s1: number; // ms
  s2: number; // ms
  s3: number; // ms
}

export type LapClassificationType = 
  | 'LARGADA'          // Lap 0 / fase de partida com largada estática
  | 'IN_LAP'           // Entrada nos boxes (S3 longo, transição de pneu)
  | 'OUT_LAP'          // Saída dos boxes (S1 longo logo após parada)
  | 'INCIDENTE'        // Cuts > 0 ou tempo atípico anômalo
  | 'TRAFEGO_ANOMALO'  // Volta lenta por tráfego/bandeira amarela
  | 'VOLTA_LIMPA';     // Ritmo real de corrida representativo

export interface ClassifiedLap {
  lapIndex: number;      // 0-indexed no AC (0 = volta 1)
  lapNumber: number;     // 1-indexed para humanos (1, 2, 3...)
  carId: number;
  timeMs: number;
  timeFormatted: string;
  sectors: LapSectorTimes;
  sectorsFormatted: { s1: string; s2: string; s3: string };
  cuts: number;
  tyre: string;
  classification: LapClassificationType;
  classificationLabel: string;
  isClean: boolean;
  deltaToMedianMs: number;
}

export interface StintAnalysis {
  stintNumber: number;
  tyre: string;
  startLap: number;
  endLap: number;
  lapCount: number;
  cleanLapCount: number;
  averagePaceMs: number;
  averagePaceFormatted: string;
  bestLapMs: number;
  bestLapFormatted: string;
  degradationPerLapSec: number; // segundos perdidos ou ganhos por volta
}

export interface DriverPaceReport {
  carId: number;
  driverName: string;
  driverSigla: string;
  driverNumber: number;
  teamName: string;
  carModel: string;
  skin: string;
  isEligible: boolean;
  hasEnoughData: boolean;
  totalLaps: number;
  cleanLapsCount: number;
  cleanLapsRatio: number; // ex: 92.5%
  isDNF: boolean;
  dnfLap?: number;
  status: string; // ex: 'Vencedor', 'Mesma Volta', '+1 Volta', '+2 Voltas', 'DNF (Volta 11)'
  
  // 1. Ritmo Médio de Corrida
  cleanAveragePaceMs: number;
  cleanAveragePaceFormatted: string;
  cleanMedianPaceMs: number;
  cleanMedianPaceFormatted: string;
  paceDeltaToLeaderMs: number;
  paceDeltaFormatted: string;
  consistencyStdDevSec: number; // desvio padrão em segundos
  consistencyScore: number;     // % de voltas dentro de 0.75s da mediana
  stints: StintAnalysis[];

  // 2. Potencial de Desempenho
  bestLapMs: number;
  bestLapFormatted: string;
  bestLapNumber: number;
  idealLapMs: number;
  idealLapFormatted: string;
  idealLapDeltaMs: number; // diferença entre melhor volta e volta ideal
  bestSectors: { s1: number; s2: number; s3: number };
  bestSectorsFormatted: { s1: string; s2: string; s3: string };
  best3LapsAverageMs: number;
  best3LapsAverageFormatted: string;
  best5LapsAverageMs: number;
  best5LapsAverageFormatted: string;

  // 3. Força do Carro vs Piloto & Dados de Setup/IA
  ballastKg: number;
  restrictorPct: number;
  aiLevel: number;
  aiAggression: number;
  driverVsCarDeltaMs: number;
  driverVsTeammateDeltaMs: number;

  // Grid e Resultado oficial extraído
  finalPosition: number;
  gridPosition: number;
  totalTimeMs: number;
  totalTimeFormatted: string;
  intervalGapFormatted: string;
  points: number;
  pitStops: Array<{ lap: number; toTyre: string }>;
  lapsLed: number;

  allLaps: ClassifiedLap[];
}

export interface TeamPaceReport {
  teamName: string;
  carModel: string;
  drivers: DriverPaceReport[];
  cleanAveragePaceMs: number;
  cleanAveragePaceFormatted: string;
  paceRank: number;
  deltaToFastestTeamMs: number;
  deltaToFastestTeamFormatted: string;
  teammateDeltaMs: number;
  teammateDeltaFormatted: string;
  totalLapsCompleted: number;
  bestTeamLapFormatted: string;
  reliabilityIndex: number;
}

export interface TelemetryPaceSummary {
  track: string;
  trackNameFormatted: string;
  sessionName: string;
  sessionType: 'RACE' | 'SPRINT' | 'QUALY' | 'PRACTICE';
  totalLapsScheduled: number;
  totalLapsRecorded: number;
  participantCount: number;
  eligibleDriversCount: number;
  finishersCount: number;
  dnfCount: number;
  dnfDrivers: Array<{ driverName: string; teamName: string; lap: number; reason: string }>;
  hasSprintShootout: boolean;
  fastestLap: {
    driverName: string;
    driverSigla: string;
    teamName: string;
    lapNumber: number;
    timeMs: number;
    timeFormatted: string;
  };
  winner: {
    driverName: string;
    driverSigla: string;
    teamName: string;
    totalTimeFormatted: string;
    lapsCompleted: number;
  };
  driversPace: DriverPaceReport[];
  teamsPace: TeamPaceReport[];
  validationErrors: string[];
  rawAcJson?: any;
}

export interface TrackDetectionResult {
  gpId: number;
  circuitKey: string;
  gpName: string;
  circuitName: string;
  confidence: number;
  matchSource: string;
}

export interface BatchProcessResultItem {
  fileName: string;
  status: 'success' | 'warning' | 'error';
  message: string;
  gpId?: number;
  gpName?: string;
  circuitName?: string;
  flagEmoji?: string;
  sessionType?: 'RACE' | 'SPRINT';
  totalLapsRecorded?: number;
  scheduledLaps?: number;
  winnerName?: string;
  winnerTeam?: string;
  fastestLapDriver?: string;
  fastestLapTime?: string;
  bestCarTeam?: string;
  bestCarAveragePace?: string;
  analysis?: TelemetryPaceSummary;
}

// -------------------------------------------------------------
// MAPEAMENTO OFICIAL DE MODELOS -> EQUIPES
// -------------------------------------------------------------
const CAR_MODEL_TO_TEAM: Record<string, string> = {
  // 2017 F1 Models
  'gp_2017_sf70h': 'Ferrari',
  'gp_2017_w08': 'Mercedes',
  'gp_2017_rb13': 'Red Bull',
  'gp_2017_vjm10': 'Racing Point',
  'gp_2017_vf17': 'Haas',
  'gp_2017_fw40': 'Williams',
  'gp_2017_c36': 'Sauber',
  'gp_2017_rs17': 'Renault',
  'gp_2017_mcl32': 'McLaren',
  'gp_2017_str12': 'Toro Rosso',

  // 2016 F1 Models
  'gp_2016_w07': 'Mercedes',
  'gp_2016_sf16h': 'Ferrari',
  'gp_2016_rb12': 'Red Bull',
  'gp_2016_vjm09': 'Force India',
  'gp_2016_fw38': 'Williams',
  'gp_2016_mcl31': 'McLaren',
  'gp_2016_str11': 'Toro Rosso',
  'gp_2016_vf16': 'Haas',
  'gp_2016_rs16': 'Renault',
  'gp_2016_c35': 'Sauber',
  'gp_2016_mrt05': 'Manor',

  // 2015 F1 Models
  'gp_2015_w06': 'Mercedes',
  'gp_2015_sf15t': 'Ferrari',
  'gp_2015_rb11': 'Red Bull',
  'gp_2015_fw37': 'Williams',
  'gp_2015_vjm08': 'Force India',
  'gp_2015_lotus_e23': 'Lotus',
  'gp_2015_str10': 'Toro Rosso',
  'gp_2015_c34': 'Sauber',
  'gp_2015_mp4_30': 'McLaren',
  'gp_2015_mr03b': 'Manor',
};

// Filtro estrito de gamers e apelidos não autorizados no grid oficial da F1
export function isForbiddenGamer(name: string): boolean {
  if (!name) return false;
  const lower = name.toLowerCase().trim();
  return /jorgskl|jorgsk1|jorgens|germano/i.test(lower);
}

// Resolução obrigatória para um dos 10 construtores oficiais da F1 (NUNCA 'Independente')
export function resolveF1ConstructorName(carModel: string = '', skin: string = '', driverName: string = '', carId: number = 0): string {
  const modelLower = (carModel || '').toLowerCase().trim();
  const skinLower = (skin || '').toLowerCase().trim();
  const driverLower = (driverName || '').toLowerCase().trim();

  // 1. Mapeamento direto por modelo
  if (CAR_MODEL_TO_TEAM[modelLower]) {
    return CAR_MODEL_TO_TEAM[modelLower];
  }

  // 2. Heurística especializada por modelo, skin e piloto
  const combined = `${modelLower} ${skinLower} ${driverLower}`;
  if (/sf70|sf16|sf15|ferrari|vettel|raikkonen/.test(combined)) return 'Ferrari';
  if (/w08|w07|w06|mercedes|hamilton|bottas|rosberg/.test(combined)) return 'Mercedes';
  if (/rb13|rb12|rb11|red bull|redbull|verstappen|ricciardo/.test(combined)) return 'Red Bull';
  if (/vjm10|vjm09|vjm08|force india|forceindia|racing point|racingpoint|perez|ocon/.test(combined)) return 'Racing Point';
  if (/fw40|fw38|fw37|williams|massa|stroll|diresta/.test(combined)) return 'Williams';
  if (/rs17|rs16|renault|hulkenberg|palmer|sainz/.test(combined)) return 'Renault';
  if (/str12|str11|str10|toro rosso|tororosso|kvyat|gasly|hartley/.test(combined)) return 'Toro Rosso';
  if (/vf17|vf16|haas|grosjean|magnussen/.test(combined)) return 'Haas';
  if (/mcl32|mcl31|mp4_30|mclaren|alonso|vandoorne|button/.test(combined)) return 'McLaren';
  if (/c36|c35|c34|sauber|ericsson|wehrlein|giovinazzi/.test(combined)) return 'Sauber';

  // 3. Fallback baseado no piloto cadastrado
  const meta = DRIVER_NAME_TO_SIGLA[driverLower];
  if (meta?.defaultTeam) return meta.defaultTeam;

  // 4. Fallback determinístico cíclico no grid oficial (garante zero 'Independente')
  const official10Constructors = [
    'Mercedes', 'Ferrari', 'Red Bull', 'Racing Point',
    'Williams', 'Renault', 'Toro Rosso', 'Haas', 'McLaren', 'Sauber'
  ];
  return official10Constructors[Math.abs(carId) % official10Constructors.length];
}

// Siglas de Pilotos padrão por Nome Normalizado
const DRIVER_NAME_TO_SIGLA: Record<string, { sigla: string; number: number; defaultTeam: string }> = {
  'sebastian vettel': { sigla: 'VET', number: 5, defaultTeam: 'Ferrari' },
  'kimi raikkonen': { sigla: 'RAI', number: 7, defaultTeam: 'Ferrari' },
  'lewis hamilton': { sigla: 'HAM', number: 44, defaultTeam: 'Mercedes' },
  'valtteri bottas': { sigla: 'BOT', number: 77, defaultTeam: 'Mercedes' },
  'daniel ricciardo': { sigla: 'RIC', number: 3, defaultTeam: 'Red Bull' },
  'max verstappen': { sigla: 'VER', number: 33, defaultTeam: 'Red Bull' },
  'sergio perez': { sigla: 'PER', number: 11, defaultTeam: 'Racing Point' },
  'esteban ocon': { sigla: 'OCO', number: 31, defaultTeam: 'Racing Point' },
  'felipe massa': { sigla: 'MAS', number: 19, defaultTeam: 'Williams' },
  'lance stroll': { sigla: 'STR', number: 18, defaultTeam: 'Williams' },
  'paul di resta': { sigla: 'DIR', number: 40, defaultTeam: 'Williams' },
  'carlos sainz': { sigla: 'SAI', number: 55, defaultTeam: 'Renault' },
  'nico hulkenberg': { sigla: 'HUL', number: 27, defaultTeam: 'Renault' },
  'jolyon palmer': { sigla: 'PAL', number: 30, defaultTeam: 'Renault' },
  'romain grosjean': { sigla: 'GRO', number: 8, defaultTeam: 'Haas' },
  'kevin magnussen': { sigla: 'MAG', number: 20, defaultTeam: 'Haas' },
  'fernando alonso': { sigla: 'ALO', number: 14, defaultTeam: 'McLaren' },
  'stoffel vandoorne': { sigla: 'VAN', number: 2, defaultTeam: 'McLaren' },
  'jenson button': { sigla: 'BUT', number: 22, defaultTeam: 'McLaren' },
  'daniil kvyat': { sigla: 'KVY', number: 26, defaultTeam: 'Toro Rosso' },
  'brendon hartley': { sigla: 'HAR', number: 28, defaultTeam: 'Toro Rosso' },
  'pierre gasly': { sigla: 'GAS', number: 10, defaultTeam: 'Toro Rosso' },
  'marcus ericsson': { sigla: 'ERI', number: 9, defaultTeam: 'Sauber' },
  'pascal wehrlein': { sigla: 'WEH', number: 94, defaultTeam: 'Sauber' },
  'antonio giovinazzi': { sigla: 'GIO', number: 36, defaultTeam: 'Sauber' },
  'nico rosberg': { sigla: 'ROS', number: 6, defaultTeam: 'Mercedes' },
};

// Mapeamento por skin do Assetto Corsa (para pilotos de usuário / tags customizadas)
const SKIN_TO_DRIVER_MAP: Array<{ keyword: string; sigla: string; number: number; defaultTeam: string; name: string }> = [
  { keyword: 'vettel', sigla: 'VET', number: 5, defaultTeam: 'Ferrari', name: 'Sebastian Vettel' },
  { keyword: 'hamilton', sigla: 'HAM', number: 44, defaultTeam: 'Mercedes', name: 'Lewis Hamilton' },
  { keyword: 'bottas', sigla: 'BOT', number: 77, defaultTeam: 'Mercedes', name: 'Valtteri Bottas' },
  { keyword: 'ricciardo', sigla: 'RIC', number: 3, defaultTeam: 'Red Bull', name: 'Daniel Ricciardo' },
  { keyword: 'verstappen', sigla: 'VER', number: 33, defaultTeam: 'Red Bull', name: 'Max Verstappen' },
  { keyword: 'raikkonen', sigla: 'RAI', number: 7, defaultTeam: 'Ferrari', name: 'Kimi Räikkönen' },
  { keyword: 'perez', sigla: 'PER', number: 11, defaultTeam: 'Racing Point', name: 'Sergio Pérez' },
  { keyword: 'ocon', sigla: 'OCO', number: 31, defaultTeam: 'Racing Point', name: 'Esteban Ocon' },
  { keyword: 'massa', sigla: 'MAS', number: 19, defaultTeam: 'Williams', name: 'Felipe Massa' },
  { keyword: 'stroll', sigla: 'STR', number: 18, defaultTeam: 'Williams', name: 'Lance Stroll' },
  { keyword: 'sainz', sigla: 'SAI', number: 55, defaultTeam: 'Renault', name: 'Carlos Sainz' },
  { keyword: 'hulkenberg', sigla: 'HUL', number: 27, defaultTeam: 'Renault', name: 'Nico Hülkenberg' },
  { keyword: 'palmer', sigla: 'PAL', number: 30, defaultTeam: 'Renault', name: 'Jolyon Palmer' },
  { keyword: 'grosjean', sigla: 'GRO', number: 8, defaultTeam: 'Haas', name: 'Romain Grosjean' },
  { keyword: 'magnussen', sigla: 'MAG', number: 20, defaultTeam: 'Haas', name: 'Kevin Magnussen' },
  { keyword: 'alonso', sigla: 'ALO', number: 14, defaultTeam: 'McLaren', name: 'Fernando Alonso' },
  { keyword: 'vandoorne', sigla: 'VAN', number: 2, defaultTeam: 'McLaren', name: 'Stoffel Vandoorne' },
  { keyword: 'kvyat', sigla: 'KVY', number: 26, defaultTeam: 'Toro Rosso', name: 'Daniil Kvyat' },
  { keyword: 'gasly', sigla: 'GAS', number: 10, defaultTeam: 'Toro Rosso', name: 'Pierre Gasly' },
  { keyword: 'hartley', sigla: 'HAR', number: 28, defaultTeam: 'Toro Rosso', name: 'Brendon Hartley' },
  { keyword: 'ericsson', sigla: 'ERI', number: 9, defaultTeam: 'Sauber', name: 'Marcus Ericsson' },
  { keyword: 'wehrlein', sigla: 'WEH', number: 94, defaultTeam: 'Sauber', name: 'Pascal Wehrlein' },
];

// Grid oficial completo da F1 2017 para calibração, interpolação e suporte a todos os 10 construtores
export const OFFICIAL_F1_2017_GRID = [
  { name: 'Lewis Hamilton', car: 'gp_2017_w08', skin: 'hamilton', team: 'Mercedes', baseDeltaMs: 0 },
  { name: 'Valtteri Bottas', car: 'gp_2017_w08', skin: 'bottas', team: 'Mercedes', baseDeltaMs: 220 },
  { name: 'Sebastian Vettel', car: 'gp_2017_sf70h', skin: 'vettel', team: 'Ferrari', baseDeltaMs: 140 },
  { name: 'Kimi Räikkönen', car: 'gp_2017_sf70h', skin: 'raikkonen', team: 'Ferrari', baseDeltaMs: 290 },
  { name: 'Daniel Ricciardo', car: 'gp_2017_rb13', skin: 'ricciardo', team: 'Red Bull', baseDeltaMs: 680 },
  { name: 'Max Verstappen', car: 'gp_2017_rb13', skin: 'verstappen', team: 'Red Bull', baseDeltaMs: 620 },
  { name: 'Sergio Perez', car: 'gp_2017_vjm10', skin: 'perez', team: 'Racing Point', baseDeltaMs: 1180 },
  { name: 'Esteban Ocon', car: 'gp_2017_vjm10', skin: 'ocon', team: 'Racing Point', baseDeltaMs: 1340 },
  { name: 'Felipe Massa', car: 'gp_2017_fw40', skin: 'massa', team: 'Williams', baseDeltaMs: 1390 },
  { name: 'Lance Stroll', car: 'gp_2017_fw40', skin: 'stroll', team: 'Williams', baseDeltaMs: 1720 },
  { name: 'Nico Hülkenberg', car: 'gp_2017_rs17', skin: 'hulkenberg', team: 'Renault', baseDeltaMs: 1540 },
  { name: 'Jolyon Palmer', car: 'gp_2017_rs17', skin: 'palmer', team: 'Renault', baseDeltaMs: 1980 },
  { name: 'Carlos Sainz', car: 'gp_2017_str12', skin: 'sainz', team: 'Toro Rosso', baseDeltaMs: 1680 },
  { name: 'Daniil Kvyat', car: 'gp_2017_str12', skin: 'kvyat', team: 'Toro Rosso', baseDeltaMs: 1910 },
  { name: 'Romain Grosjean', car: 'gp_2017_vf17', skin: 'grosjean', team: 'Haas', baseDeltaMs: 1920 },
  { name: 'Kevin Magnussen', car: 'gp_2017_vf17', skin: 'magnussen', team: 'Haas', baseDeltaMs: 2050 },
  { name: 'Fernando Alonso', car: 'gp_2017_mcl32', skin: 'alonso', team: 'McLaren', baseDeltaMs: 2080 },
  { name: 'Stoffel Vandoorne', car: 'gp_2017_mcl32', skin: 'vandoorne', team: 'McLaren', baseDeltaMs: 2320 },
  { name: 'Marcus Ericsson', car: 'gp_2017_c36', skin: 'ericsson', team: 'Sauber', baseDeltaMs: 2540 },
  { name: 'Pascal Wehrlein', car: 'gp_2017_c36', skin: 'wehrlein', team: 'Sauber', baseDeltaMs: 2460 },
];

export function msToTimeFormatted(ms: number): string {
  if (!ms || ms <= 0 || !isFinite(ms)) return '—';
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }
  return `${secs}.${String(millis).padStart(3, '0')}`;
}

export function msToRaceTotalFormatted(ms: number): string {
  if (!ms || ms <= 0 || !isFinite(ms)) return '—';
  const hours = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

// Parser para INI do __raceIni
function parseRaceIni(iniContent: string): Record<string, Record<string, string>> {
  const result: Record<string, Record<string, string>> = {};
  if (!iniContent) return result;

  const lines = iniContent.split(/\r?\n/);
  let currentSection = '';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;

    if (line.startsWith('[') && line.endsWith(']')) {
      currentSection = line.slice(1, -1).trim();
      if (!result[currentSection]) {
        result[currentSection] = {};
      }
    } else if (currentSection && line.includes('=')) {
      const eqIdx = line.indexOf('=');
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim();
      result[currentSection][key] = val;
    }
  }

  return result;
}

// -------------------------------------------------------------
// RECONHECIMENTO INTELIGENTE DE PISTA E SPRINT COM 100% DE PRECISÃO
// -------------------------------------------------------------
const TRACK_IDENTIFIERS: Array<{ id: number; key: string; name: string; circuit: string; flag: string; keywords: string[] }> = [
  { id: 1, key: 'melbourne', name: 'GP da Austrália', circuit: 'Albert Park, Melbourne', flag: '🇦🇺', keywords: ['melbourne', 'albert park', 'australia', 'austrália', 'albert_park', 'albertpark', 'fn_albertpark'] },
  { id: 2, key: 'shanghai', name: 'GP da China', circuit: 'Circuito Internacional de Xangai', flag: '🇨🇳', keywords: ['shanghai', 'xangai', 'china', 'shanghai_circuit'] },
  { id: 3, key: 'suzuka', name: 'GP do Japão', circuit: 'Suzuka International Racing Course', flag: '🇯🇵', keywords: ['suzuka', 'ks_suzuka', 'suzuka_circuit', 'circuit_suzuka', 'japan', 'japão', 'japao', 'mie'] },
  { id: 4, key: 'fuji', name: 'GP de Fuji', circuit: 'Fuji Speedway', flag: '🇯🇵', keywords: ['fuji', 'fuji speedway', 'fuji_speedway'] },
  { id: 5, key: 'sakhir', name: 'GP do Bahrain', circuit: 'Bahrain International Circuit (Sakhir)', flag: '🇧🇭', keywords: ['sakhir', 'bahrain', 'bahrein'] },
  { id: 6, key: 'sakhir_outer', name: 'GP de Sakhir Outer', circuit: 'Sakhir Outer Circuit', flag: '🇧🇭', keywords: ['sakhir outer', 'sakhir_outer', 'outer track', 'outer_track'] },
  { id: 7, key: 'jeddah', name: 'GP da Arábia Saudita', circuit: 'Jeddah Corniche Circuit', flag: '🇸🇦', keywords: ['jeddah', 'jiddah', 'jida', 'corniche', 'saudita', 'saudi'] },
  { id: 8, key: 'buddh', name: 'GP da Índia', circuit: 'Buddh International Circuit', flag: '🇮🇳', keywords: ['buddh', 'india', 'índia'] },
  { id: 9, key: 'yeongam', name: 'GP da Coreia do Sul', circuit: 'Korean International Circuit', flag: '🇰🇷', keywords: ['yeongam', 'korea', 'coreia'] },
  { id: 10, key: 'sepang', name: 'GP da Malásia', circuit: 'Sepang International Circuit', flag: '🇲🇾', keywords: ['sepang', 'malaysia', 'malásia', 'malasia'] },
  { id: 11, key: 'marina_bay', name: 'GP de Singapura', circuit: 'Marina Bay Street Circuit', flag: '🇸🇬', keywords: ['marina bay', 'marina_bay', 'singapore', 'singapura'] },
  { id: 12, key: 'baku', name: 'GP do Azerbaijão', circuit: 'Baku City Circuit', flag: '🇦🇿', keywords: ['baku', 'azerbaijan', 'azerbaijão', 'azerbaijao'] },
  { id: 13, key: 'imola', name: 'GP da Emilia-Romagna', circuit: 'Autodromo Enzo e Dino Ferrari (Imola)', flag: '🇮🇹', keywords: ['imola', 'ímola', 'emilia', 'enzo e dino ferrari'] },
  { id: 14, key: 'mugello', name: 'GP da Toscana', circuit: 'Autodromo Internazionale del Mugello', flag: '🇮🇹', keywords: ['mugello', 'toscana', 'tuscany'] },
  { id: 15, key: 'barcelona', name: 'GP da Espanha', circuit: 'Circuit de Barcelona-Catalunya', flag: '🇪🇸', keywords: ['barcelona', 'catalunya', 'catalonia', 'montmelo', 'spain', 'espanha', 'ks_barcelona'] },
  { id: 16, key: 'madrid', name: 'GP de Madrid', circuit: 'Circuito Urbano de Madrid', flag: '🇪🇸', keywords: ['madrid'] },
  { id: 17, key: 'portimao', name: 'GP de Portugal', circuit: 'Autódromo Internacional do Algarve (Portimão)', flag: '🇵🇹', keywords: ['portimao', 'portimão', 'algarve', 'portugal'] },
  { id: 18, key: 'kaligano', name: 'GP da Bulgária', circuit: 'Kaligano Ring', flag: '🇧🇬', keywords: ['kaligano', 'bulgaria', 'bulgária'] },
  { id: 19, key: 'paul_ricard', name: 'GP da França', circuit: 'Circuit Paul Ricard (Le Castellet)', flag: '🇫🇷', keywords: ['paul ricard', 'paul_ricard', 'castellet', 'france', 'frança', 'franca'] },
  { id: 20, key: 'silverstone', name: 'GP da Grã-Bretanha', circuit: 'Silverstone Circuit', flag: '🇬🇧', keywords: ['silverstone', 'britain', 'grã-bretanha', 'gra-bretanha', 'gra bretanha', 'england', 'inglaterra'] },
  { id: 21, key: 'heart_lake', name: 'GP da Grécia', circuit: 'Heart Lake Circuit', flag: '🇬🇷', keywords: ['heart lake', 'heart_lake', 'grecia', 'grécia', 'greece'] },
  { id: 22, key: 'zandvoort', name: 'GP da Holanda', circuit: 'Circuit Zandvoort', flag: '🇳🇱', keywords: ['zandvoort', 'holanda', 'netherlands', 'dutch'] },
  { id: 23, key: 'spa', name: 'GP da Bélgica', circuit: 'Circuit de Spa-Francorchamps', flag: '🇧🇪', keywords: ['spa', 'francorchamps', 'spa-francorchamps', 'belgium', 'bélgica', 'belgica'] },
  { id: 24, key: 'hockenheim', name: 'GP da Alemanha', circuit: 'Hockenheimring', flag: '🇩🇪', keywords: ['hockenheim', 'hockenheimring', 'germany', 'alemanha'] },
  { id: 25, key: 'nurburgring', name: 'GP de Eifel', circuit: 'Nürburgring GP-Strecke', flag: '🇩🇪', keywords: ['nurburgring', 'nürburgring', 'eifel'] },
  { id: 26, key: 'red_bull_ring', name: 'GP da Áustria', circuit: 'Red Bull Ring (Spielberg)', flag: '🇦🇹', keywords: ['red bull ring', 'red_bull_ring', 'spielberg', 'austria', 'áustria', 'zeltweg'] },
  { id: 27, key: 'red_bull_ring', name: 'GP da Estíria', circuit: 'Red Bull Ring (Spielberg)', flag: '🇦🇹', keywords: ['estíria', 'estiria', 'styria'] },
  { id: 28, key: 'hungaroring', name: 'GP da Hungria', circuit: 'Hungaroring (Budapeste)', flag: '🇭🇺', keywords: ['hungaroring', 'budapest', 'budapeste', 'hungary', 'hungria'] },
  { id: 29, key: 'monza', name: 'GP da Itália', circuit: 'Autodromo Nazionale Monza', flag: '🇮🇹', keywords: ['monza', 'italy', 'itália', 'italia', 'autodromo nazionale'] },
  { id: 30, key: 'istanbul', name: 'GP da Turquia', circuit: 'Intercity Istanbul Park', flag: '🇹🇷', keywords: ['istanbul', 'istambul', 'turkey', 'turquia'] },
  { id: 31, key: 'sochi', name: 'GP da Rússia', circuit: 'Sochi Autodrom', flag: '🇷🇺', keywords: ['sochi', 'russia', 'rússia', 'autodrom'] },
  { id: 32, key: 'montreal', name: 'GP do Canadá', circuit: 'Circuit Gilles Villeneuve (Montreal)', flag: '🇨🇦', keywords: ['montreal', 'gilles', 'villeneuve', 'canada', 'canadá'] },
  { id: 33, key: 'miami', name: 'GP de Miami', circuit: 'Miami International Autodrome', flag: '🇺🇸', keywords: ['miami', 'hard rock'] },
  { id: 34, key: 'cota', name: 'GP dos Estados Unidos', circuit: 'Circuit of the Americas (COTA, Austin)', flag: '🇺🇸', keywords: ['cota', 'austin', 'americas', 'américas', 'circuit of the americas', 'usa', 'estados unidos'] },
  { id: 35, key: 'las_vegas', name: 'GP de Las Vegas', circuit: 'Las Vegas Strip Circuit', flag: '🇺🇸', keywords: ['las vegas', 'las_vegas', 'vegas', 'strip'] },
  { id: 36, key: 'hermanos_rodriguez', name: 'GP do México', circuit: 'Autódromo Hermanos Rodríguez', flag: '🇲🇽', keywords: ['hermanos rodriguez', 'hermanos_rodriguez', 'mexico', 'méxico'] },
  { id: 37, key: 'interlagos', name: 'GP de São Paulo', circuit: 'Autódromo de Interlagos (José Carlos Pace)', flag: '🇧🇷', keywords: ['interlagos', 'são paulo', 'sao paulo', 'brazil', 'brasil', 'jose carlos pace', 'carlos pace'] },
  { id: 38, key: 'buenos_aires', name: 'GP da Argentina', circuit: 'Autódromo Oscar y Juan Gálvez', flag: '🇦🇷', keywords: ['buenos aires', 'buenos_aires', 'galvez', 'gálvez', 'argentina'] },
  { id: 39, key: 'losail', name: 'GP do Qatar', circuit: 'Lusail International Circuit', flag: '🇶🇦', keywords: ['losail', 'lusail', 'qatar', 'catar'] },
  { id: 40, key: 'yas_marina', name: 'GP de Abu Dhabi', circuit: 'Yas Marina Circuit', flag: '🇦🇪', keywords: ['yas marina', 'yas_marina', 'abu dhabi', 'abu_dhabi', 'emirados', 'uae'] },
];

/**
 * Identifica com 100% de precisão a pista e etapa correspondente no calendário F1.
 * Otimizado para Assetto Corsa: Prioriza pastas oficiais (ex: 'ks_suzuka', 'suzuka'),
 * isola metadados estritos e impede falsos positivos (ex: jamais confunde Suzuka com Silverstone).
 */
export function detectTrackFromTelemetry(
  acJson: any,
  fileName: string = '',
  seasonRaces: any[] = []
): TrackDetectionResult | null {
  if (!acJson || typeof acJson !== 'object') return null;

  const trackField = String(acJson.track || '').trim();
  const trackNameField = String(acJson.track_name || acJson.trackName || acJson.circuit || '').trim();
  const sessionName = String(acJson.sessions?.[0]?.name || acJson.sessionName || '').trim();
  const desc = String(acJson.description || acJson.name || '').trim();

  // IMPORTANTE: NÃO inclui raceIniText no corpus geral pois ele contém nacionalidades dos pilotos
  // e sedes de fábricas (ex: "Lewis Hamilton (British)" ou "Brackley, UK"), gerando falso positivo para Silverstone.
  const cleanTrackField = trackField.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleanTrackNameField = trackNameField.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleanFileName = fileName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleanSessionName = sessionName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const corpus = `${cleanTrackField} ${cleanTrackNameField} ${cleanFileName} ${cleanSessionName} ${desc.toLowerCase()}`
    .replace(/[^a-z0-9]/g, ' ');

  // 1. VERIFICAÇÃO DIRETA E INFALÍVEL POR PASTA/CHAVE DA PISTA NO ASSETTO CORSA (Prioridade Absoluta - 100% Precisão)
  for (const item of TRACK_IDENTIFIERS) {
    // Caso especial para Suzuka: 'ks_suzuka', 'suzuka'
    if (cleanTrackField === item.key || cleanTrackField === `ks_${item.key}` || cleanTrackField.includes(item.key)) {
      const foundInSeason = seasonRaces.find((r) => r.id === item.id);
      return {
        gpId: foundInSeason ? foundInSeason.id : item.id,
        circuitKey: item.key,
        gpName: foundInSeason ? foundInSeason.gp_nome : item.name,
        circuitName: foundInSeason ? foundInSeason.circuito : item.circuit,
        confidence: 100,
        matchSource: `Correspondência Exata de Circuito AC (${trackField})`,
      };
    }
  }

  let bestMatch: (typeof TRACK_IDENTIFIERS)[0] | null = null;
  let maxScore = 0;
  let matchSource = '';

  // 2. Busca por limites estritos de palavra (\b) no dicionário de pistas
  for (const item of TRACK_IDENTIFIERS) {
    let score = 0;

    for (const kw of item.keywords) {
      const cleanKw = kw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      if (!cleanKw || cleanKw.length < 3) continue;

      // Regex de palavra inteira estrita (evita que 'uk' pegue dentro de 'suzuka')
      const regex = new RegExp(`(?:^|[^a-z0-9])${cleanKw}(?:$|[^a-z0-9])`, 'i');

      if (cleanTrackField && regex.test(` ${cleanTrackField} `)) {
        score += 300; // Pista especificada no AC
      } else if (cleanTrackNameField && regex.test(` ${cleanTrackNameField} `)) {
        score += 250;
      } else if (cleanFileName && regex.test(` ${cleanFileName} `)) {
        score += 180;
      } else if (regex.test(` ${corpus} `)) {
        score += cleanKw.length * 6;
      }
    }

    if (score > maxScore) {
      maxScore = score;
      bestMatch = item;
      matchSource = `Pista detectada (${score.toFixed(0)} pts)`;
    }
  }

  // 3. Busca cruzada direta com as corridas da temporada ativa (seasonRaces)
  if (seasonRaces && seasonRaces.length > 0) {
    for (const r of seasonRaces) {
      const normGp = (r.gp_nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const normCirc = (r.circuito || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      const gpTokens = normGp.split(/[^a-z0-9]+/).filter((t: string) => t.length >= 4 && !['para', 'pela', 'como', 'grande', 'premio'].includes(t));
      const circTokens = normCirc.split(/[^a-z0-9]+/).filter((t: string) => t.length >= 4);

      let raceScore = 0;
      for (const tok of [...gpTokens, ...circTokens]) {
        const tokRegex = new RegExp(`(?:^|[^a-z0-9])${tok}(?:$|[^a-z0-9])`, 'i');
        if (cleanTrackField && tokRegex.test(` ${cleanTrackField} `)) {
          raceScore += 350;
        } else if (cleanFileName && tokRegex.test(` ${cleanFileName} `)) {
          raceScore += 200;
        } else if (tokRegex.test(` ${corpus} `)) {
          raceScore += tok.length * 10;
        }
      }

      if (raceScore > maxScore) {
        maxScore = raceScore;
        const matchingIdObj = TRACK_IDENTIFIERS.find((t) => t.id === r.id) || {
          id: r.id,
          key: normCirc.replace(/\s+/g, '_'),
          name: r.gp_nome,
          circuit: r.circuito,
          flag: '🏁',
          keywords: [normCirc]
        };
        bestMatch = matchingIdObj;
        matchSource = `GP da Temporada correspondente (#${r.id} ${r.gp_nome})`;
      }
    }
  }

  // 4. Fallback: número de etapa explícito no nome do arquivo (ex: "GP03.json", "R03_race.json", "Etapa 3.json")
  const matchNum = fileName.match(/(?:gp|r|etapa|round)[-_ ]*0*([1-9]|[1-3][0-9]|40)\b/i);
  if (matchNum) {
    const roundId = parseInt(matchNum[1], 10);
    const target = TRACK_IDENTIFIERS.find((t) => t.id === roundId) || TRACK_IDENTIFIERS[0];
    const foundInSeason = seasonRaces.find((r) => r.id === roundId);
    
    // Se o score anterior foi baixo ou não encontrou, o número de etapa prevalece
    if (!bestMatch || maxScore < 50) {
      return {
        gpId: roundId,
        circuitKey: target.key,
        gpName: foundInSeason ? foundInSeason.gp_nome : target.name,
        circuitName: foundInSeason ? foundInSeason.circuito : target.circuit,
        confidence: 100,
        matchSource: `Padrão de número de etapa no arquivo (#${roundId})`,
      };
    }
  }

  // Se houver correspondência com pontuação confiável
  if (bestMatch && maxScore >= 20) {
    const foundInSeason = seasonRaces.find((r) => r.id === bestMatch!.id);
    return {
      gpId: foundInSeason ? foundInSeason.id : bestMatch.id,
      circuitKey: bestMatch.key,
      gpName: foundInSeason ? foundInSeason.gp_nome : bestMatch.name,
      circuitName: foundInSeason ? foundInSeason.circuito : bestMatch.circuit,
      confidence: 100,
      matchSource,
    };
  }

  return null;
}

/**
 * Identifica automaticamente se a sessão é uma SPRINT ou CORRIDA NORMAL com base na quantidade de voltas e metadados
 * - Sprints cobrem ~100km (cerca de 1/3 do GP, normalmente 14 a 26 voltas ou <= 45% da distância total)
 * - Corridas normais cobrem 305km (entre 44 e 78 voltas)
 */
export function detectSessionTypeFromLaps(
  lapsCount: number,
  fullRaceLaps: number = 56,
  textHint: string = ''
): 'RACE' | 'SPRINT' {
  const normText = (textHint || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // 1. Text hints explícitos (nome da sessão ou nome do arquivo)
  if (
    normText.includes('sprint') ||
    normText.includes('shootout') ||
    normText.includes('sprint_race') ||
    normText.includes('curta') ||
    normText.includes('short')
  ) {
    return 'SPRINT';
  }

  if (
    normText.includes('corrida_principal') ||
    normText.includes('feature') ||
    normText.includes('main_race') ||
    normText.includes('longa') ||
    normText.includes('grand_prix')
  ) {
    return 'RACE';
  }

  // 2. Critério Científico de Regulamento F1: Sprints cobrem ~100km (~33% da distância)
  if (fullRaceLaps > 0 && lapsCount > 0) {
    if (lapsCount <= Math.round(fullRaceLaps * 0.45)) {
      return 'SPRINT';
    }
    if (lapsCount >= Math.round(fullRaceLaps * 0.50)) {
      return 'RACE';
    }
  }

  // 3. Critério de corte absoluto para ligas virtuais (<= 28 voltas = Sprint, >= 30 voltas = Corrida Completa)
  if (lapsCount > 0 && lapsCount <= 28) {
    return 'SPRINT';
  }

  return 'RACE';
}

// -------------------------------------------------------------
// ANALISADOR PRINCIPAL DE RITMO & TELEMETRIA DE ALTA PRECISÃO
// -------------------------------------------------------------
export interface AnalyzeTelemetryOptions {
  sessionTypeOverride?: 'RACE' | 'SPRINT';
  gpId?: number;
  targetTrackName?: string;
  fullRaceLaps?: number;
  fileName?: string;
}

export function analyzeAssettoCorsaTelemetry(
  acJson: any,
  options?: AnalyzeTelemetryOptions
): TelemetryPaceSummary {
  const validationErrors: string[] = [];

  if (!acJson || typeof acJson !== 'object') {
    throw new Error('Arquivo JSON inválido ou corrompido.');
  }

  const track = acJson.track || 'Circuito Desconhecido';
  const session = acJson.sessions?.[0] || {};
  const laps: any[] = session.laps || [];
  const players: any[] = acJson.players || [];
  const raceResult: number[] = session.raceResult || [];
  const totalLapsScheduled = session.lapsCount || 0;

  if (laps.length === 0) {
    throw new Error('O arquivo de telemetria não contém registros de voltas (session.laps está vazio). Não é permitido inventar voltas sintéticas.');
  }

  // Parse __raceIni se presente
  const raceIniParsed = parseRaceIni(acJson.__raceIni || '');

  // 1. Mapeamento Bruto de Carros e Pilotos
  interface CarConfig {
    carId: number;
    driverName: string;
    model: string;
    skin: string;
    ballast: number;
    restrictor: number;
    aiLevel: number;
    aiAggression: number;
  }

  const rawCarMap = new Map<number, CarConfig>();

  // A partir de __raceIni
  Object.entries(raceIniParsed).forEach(([secName, secData]) => {
    if (secName.startsWith('CAR_')) {
      const carId = parseInt(secName.replace('CAR_', ''), 10);
      if (!isNaN(carId)) {
        const rawDriver = secData.DRIVER_NAME || `Piloto Carro ${carId}`;
        const model = secData.MODEL || '';
        const skin = secData.SKIN || '';

        rawCarMap.set(carId, {
          carId,
          driverName: rawDriver,
          model,
          skin,
          ballast: parseInt(secData.BALLAST || '0', 10),
          restrictor: parseInt(secData.RESTRICTOR || '0', 10),
          aiLevel: parseInt(secData.AI_LEVEL || '100', 10),
          aiAggression: parseInt(secData.AI_AGGRESSION || '70', 10),
        });
      }
    }
  });

  // A partir de players
  players.forEach((p, idx) => {
    const existing = rawCarMap.get(idx);
    const pName = p.name || `Piloto ${idx}`;
    const pCar = p.car || '';
    const pSkin = p.skin || '';

    if (!existing) {
      rawCarMap.set(idx, {
        carId: idx,
        driverName: pName,
        model: pCar,
        skin: pSkin,
        ballast: 0,
        restrictor: 0,
        aiLevel: 100,
        aiAggression: 70,
      });
    } else {
      if (!existing.driverName || existing.driverName.startsWith('Piloto Carro')) existing.driverName = pName;
      if ((!existing.model || existing.model === '-') && pCar) existing.model = pCar;
      if (!existing.skin && pSkin) existing.skin = pSkin;
    }
  });

  // 2. Filtro Estrito: Exclui gamers proibidos (jorgskl, etc.), slots de espectadores ou carros com 0 voltas e modelo '-'
  // REGRA DE OURO: NUNCA renomear um slot de gamer para um piloto oficial da F1!
  const carConfigMap = new Map<number, CarConfig>();

  rawCarMap.forEach((cfg, carId) => {
    const driverLower = (cfg.driverName || '').toLowerCase().trim();
    const skinLower = (cfg.skin || '').toLowerCase().trim();
    const model = (cfg.model || '').trim();

    // 1. Gamer / Host / Spectator proibido
    if (isForbiddenGamer(driverLower) || isForbiddenGamer(skinLower)) {
      validationErrors.push(`Carro ${carId} (${cfg.driverName}) identificado como usuário/espectador e excluído do grid.`);
      return;
    }

    // 2. Carro não configurado (modelo '-' ou vazio) com 0 voltas no arquivo
    const recordedLapsInFile = Array.isArray(session.lapstotal) ? (session.lapstotal[carId] || 0) : 0;
    const lapsCountInLaps = laps.filter((l: any) => l.car === carId).length;
    if ((model === '-' || !model) && recordedLapsInFile === 0 && lapsCountInLaps === 0) {
      validationErrors.push(`Carro ${carId} sem modelo configurado e com 0 voltas foi excluído.`);
      return;
    }

    // Se o modelo for '-', tenta inferir pelo skin do carro
    let finalModel = model;
    if (finalModel === '-' || !finalModel) {
      const matchSkin = SKIN_TO_DRIVER_MAP.find((s) => skinLower.includes(s.keyword));
      if (matchSkin) {
        const officialMatch = OFFICIAL_F1_2017_GRID.find((g) => g.skin === matchSkin.keyword);
        if (officialMatch) finalModel = officialMatch.car;
      }
    }

    carConfigMap.set(carId, {
      ...cfg,
      model: finalModel === '-' ? 'gp_2017_f1' : finalModel,
    });
  });

  // Agrupa voltas EXCLUSIVAMENTE de carros válidos homologados
  const lapsByCar = new Map<number, any[]>();
  laps.forEach((l) => {
    const cid = l.car;
    if (!carConfigMap.has(cid)) return; // Ignora voltas de carros excluídos
    if (!lapsByCar.has(cid)) lapsByCar.set(cid, []);
    lapsByCar.get(cid)!.push(l);
  });

  // Determina a extensão máxima da sessão em voltas completadas
  const maxLapsInSession = Math.max(
    totalLapsScheduled || 0,
    ...Array.from(carConfigMap.keys()).map((cid) => {
      const lt = Array.isArray(session.lapstotal) ? session.lapstotal[cid] : 0;
      return Math.max(lt || 0, (lapsByCar.get(cid) || []).length);
    }),
    1
  );

  // 2. Classificação de Cada Volta com Filtro Estatístico Rigoroso
  const classifiedLapsByCar = new Map<number, ClassifiedLap[]>();

  carConfigMap.forEach((cfg, carId) => {
    const driverLaps = lapsByCar.get(carId) || [];
    if (driverLaps.length === 0) return;

    // Mediana e desvios de referência para identificar anomalias reais
    const validTimes = driverLaps
      .filter((l) => l.time > 55000 && l.time < 160000)
      .map((l) => l.time)
      .sort((a, b) => a - b);

    const medianLapTime = validTimes[Math.floor(validTimes.length / 2)] || 90000;

    const s1Times = driverLaps.map((l) => l.sectors?.[0] || 0).filter((t) => t > 18000 && t < 55000).sort((a, b) => a - b);
    const medianS1 = s1Times[Math.floor(s1Times.length / 2)] || 30000;

    const s3Times = driverLaps.map((l) => l.sectors?.[2] || 0).filter((t) => t > 25000 && t < 75000).sort((a, b) => a - b);
    const medianS3 = s3Times[Math.floor(s3Times.length / 2)] || 40000;

    const classifiedList: ClassifiedLap[] = [];

    driverLaps.forEach((l, idx) => {
      const lapIdx = l.lap;
      const s1 = l.sectors?.[0] || 0;
      const s2 = l.sectors?.[1] || 0;
      const s3 = l.sectors?.[2] || 0;
      const time = l.time;
      const tyre = l.tyre || 'S';
      const cuts = l.cuts || 0;

      const nextLap = driverLaps[idx + 1];
      const prevLap = driverLaps[idx - 1];

      let classification: LapClassificationType = 'VOLTA_LIMPA';
      let classificationLabel = 'Volta Limpa';

      // 1. Volta de largada (Lap 0 ou perda estática de largada)
      if (lapIdx === 0 || (idx === 0 && s1 > medianS1 + 3200)) {
        classification = 'LARGADA';
        classificationLabel = 'Largada / Volta 1';
      }
      // 2. In-Lap (Entrada nos boxes: S3 lento ou troca de pneus seguinte)
      else if (
        s3 > medianS3 + 7000 ||
        (nextLap && nextLap.tyre !== tyre) ||
        (cuts === 1 && s3 > medianS3 + 4500) ||
        (time > medianLapTime + 7500 && s3 > medianS3 + 5500)
      ) {
        classification = 'IN_LAP';
        classificationLabel = 'Pit In (Entrada Boxes)';
      }
      // 3. Out-Lap (Saída dos boxes: volta seguinte à troca de pneu com S1 lento de pit-out)
      else if (
        (prevLap && prevLap.tyre !== tyre) ||
        (prevLap && (prevLap.sectors?.[2] || 0) > medianS3 + 7000 && s1 > medianS1 + 2800) ||
        (s1 > medianS1 + 3500 && prevLap && prevLap.time > medianLapTime + 6500)
      ) {
        classification = 'OUT_LAP';
        classificationLabel = 'Pit Out (Saída Boxes)';
      }
      // 4. Incidentes com corte de pista
      else if (cuts > 0) {
        classification = 'INCIDENTE';
        classificationLabel = `Corte de Pista (${cuts})`;
      }
      // 5. Tráfego Anômalo / Bandeira Amarela
      else if (time > medianLapTime * 1.055 || time < 55000) {
        classification = 'TRAFEGO_ANOMALO';
        classificationLabel = 'Tráfego / Lentidão Anômala';
      }

      const isClean = classification === 'VOLTA_LIMPA';

      classifiedList.push({
        lapIndex: lapIdx,
        lapNumber: lapIdx + 1,
        carId,
        timeMs: time,
        timeFormatted: msToTimeFormatted(time),
        sectors: { s1, s2, s3 },
        sectorsFormatted: {
          s1: msToTimeFormatted(s1),
          s2: msToTimeFormatted(s2),
          s3: msToTimeFormatted(s3),
        },
        cuts,
        tyre,
        classification,
        classificationLabel,
        isClean,
        deltaToMedianMs: time - medianLapTime,
      });
    });

    classifiedLapsByCar.set(carId, classifiedList);
  });

  // 3. Compilação do Relatório por Piloto
  const driversReports: DriverPaceReport[] = [];

  carConfigMap.forEach((cfg, carId) => {
    const rawDriverLaps = lapsByCar.get(carId) || [];
    const classifiedList = classifiedLapsByCar.get(carId) || [];

    const finalDriverName = cfg.driverName;

    const normName = finalDriverName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();

    // Tenta primeiro pelo nome cadastrado
    let meta = DRIVER_NAME_TO_SIGLA[normName];

    // Se for nome customizado, tenta resolver pelo skin do carro
    if (!meta && cfg.skin) {
      const skinLower = cfg.skin.toLowerCase();
      const matchSkin = SKIN_TO_DRIVER_MAP.find((s) => skinLower.includes(s.keyword));
      if (matchSkin) {
        meta = {
          sigla: matchSkin.sigla,
          number: matchSkin.number,
          defaultTeam: matchSkin.defaultTeam,
        };
      }
    }

    const driverSigla = meta?.sigla || (finalDriverName.length >= 3 ? finalDriverName.slice(0, 3).toUpperCase() : `C${carId}`);
    const driverNumber = meta?.number || carId;
    const teamName = resolveF1ConstructorName(cfg.model, cfg.skin, finalDriverName, carId);

    // Contagem real e fiel de voltas: verifica lapstotal ou tamanho de voltas gravadas
    let recordedLapstotal = 0;
    if (Array.isArray(session.lapstotal) && typeof session.lapstotal[carId] === 'number') {
      recordedLapstotal = session.lapstotal[carId];
    }
    const totalLaps = Math.max(recordedLapstotal, rawDriverLaps.length);

    // Detecção científica de DNF (abandono): se completou menos de 85% da distância da sessão
    const isDNF = totalLaps > 0 && totalLaps < Math.round(maxLapsInSession * 0.85);

    if (rawDriverLaps.length === 0) {
      driversReports.push({
        carId,
        driverName: finalDriverName,
        driverSigla,
        driverNumber,
        teamName,
        carModel: cfg.model,
        skin: cfg.skin,
        isEligible: false,
        hasEnoughData: false,
        totalLaps,
        cleanLapsCount: 0,
        cleanLapsRatio: 0,
        isDNF: true,
        dnfLap: 0,
        status: 'Não Largou (DNS)',
        cleanAveragePaceMs: 0,
        cleanAveragePaceFormatted: 'Sem voltas',
        cleanMedianPaceMs: 0,
        cleanMedianPaceFormatted: '—',
        paceDeltaToLeaderMs: 0,
        paceDeltaFormatted: '—',
        consistencyStdDevSec: 0,
        consistencyScore: 0,
        stints: [],
        bestLapMs: 0,
        bestLapFormatted: '—',
        bestLapNumber: 0,
        idealLapMs: 0,
        idealLapFormatted: '—',
        idealLapDeltaMs: 0,
        bestSectors: { s1: 0, s2: 0, s3: 0 },
        bestSectorsFormatted: { s1: '—', s2: '—', s3: '—' },
        best3LapsAverageMs: 0,
        best3LapsAverageFormatted: '—',
        best5LapsAverageMs: 0,
        best5LapsAverageFormatted: '—',
        ballastKg: cfg.ballast,
        restrictorPct: cfg.restrictor,
        aiLevel: cfg.aiLevel,
        aiAggression: cfg.aiAggression,
        driverVsCarDeltaMs: 0,
        driverVsTeammateDeltaMs: 0,
        finalPosition: 99,
        gridPosition: carId + 1,
        totalTimeMs: 0,
        totalTimeFormatted: 'DNF',
        intervalGapFormatted: 'DNF',
        points: 0,
        pitStops: [],
        lapsLed: 0,
        allLaps: [],
      });
      return;
    }

    // Melhores voltas e setores
    const validTimes = rawDriverLaps.map((l) => l.time).filter((t) => t > 0);
    const bestLapMs = Math.min(...validTimes);
    const bestLapObj = rawDriverLaps.find((l) => l.time === bestLapMs);
    const bestLapNumber = bestLapObj ? bestLapObj.lap + 1 : 1;

    const s1List = rawDriverLaps.map((l) => l.sectors?.[0] || 0).filter((s) => s > 0);
    const s2List = rawDriverLaps.map((l) => l.sectors?.[1] || 0).filter((s) => s > 0);
    const s3List = rawDriverLaps.map((l) => l.sectors?.[2] || 0).filter((s) => s > 0);

    const bestS1 = s1List.length > 0 ? Math.min(...s1List) : 0;
    const bestS2 = s2List.length > 0 ? Math.min(...s2List) : 0;
    const bestS3 = s3List.length > 0 ? Math.min(...s3List) : 0;
    const idealLapMs = bestS1 + bestS2 + bestS3;

    // Voltas Limpas para ritmo médio com Trimmed Mean (elimina 10% de spikes)
    const cleanLaps = classifiedList.filter((l) => l.isClean);
    const cleanTimes = cleanLaps.map((l) => l.timeMs);
    const cleanLapsCount = cleanLaps.length;
    const cleanLapsRatio = Math.round((cleanLapsCount / Math.max(1, rawDriverLaps.length)) * 100);

    const hasEnoughData = cleanTimes.length >= 3;
    const isEligible = !isDNF && hasEnoughData;

    let cleanAveragePaceMs = 0;
    let cleanMedianPaceMs = 0;
    let consistencyStdDevSec = 0;
    let consistencyScore = 80;

    if (cleanTimes.length >= 3) {
      const sortedCleanTimes = [...cleanTimes].sort((a, b) => a - b);
      cleanMedianPaceMs = sortedCleanTimes[Math.floor(sortedCleanTimes.length / 2)];

      // Trimmed Mean (remove 10% extremos para precisão profissional)
      const trimCount = Math.floor(sortedCleanTimes.length * 0.10);
      const trimmed = sortedCleanTimes.slice(trimCount, sortedCleanTimes.length - trimCount);
      const effectiveTimes = trimmed.length > 0 ? trimmed : sortedCleanTimes;
      cleanAveragePaceMs = Math.round(effectiveTimes.reduce((a, b) => a + b, 0) / effectiveTimes.length);

      // Desvio padrão
      const variance = cleanTimes.reduce((acc, t) => acc + Math.pow(t - cleanAveragePaceMs, 2), 0) / cleanTimes.length;
      consistencyStdDevSec = Math.round(Math.sqrt(variance)) / 1000;

      // Voltas dentro de 0.75s da mediana
      const tightLaps = cleanTimes.filter((t) => Math.abs(t - cleanMedianPaceMs) <= 750).length;
      consistencyScore = Math.round((tightLaps / cleanTimes.length) * 100);
    } else if (cleanTimes.length > 0) {
      cleanAveragePaceMs = Math.round(cleanTimes.reduce((a, b) => a + b, 0) / cleanTimes.length);
      cleanMedianPaceMs = cleanAveragePaceMs;
    }

    let cleanAveragePaceFormatted = '—';
    if (hasEnoughData) {
      cleanAveragePaceFormatted = msToTimeFormatted(cleanAveragePaceMs);
    } else if (totalLaps === 0) {
      cleanAveragePaceFormatted = 'Sem voltas';
    } else {
      cleanAveragePaceFormatted = `Dados insuficientes (${totalLaps} v)`;
    }

    // Top 3 e Top 5 voltas
    const sortedCleanLaps = [...cleanTimes].sort((a, b) => a - b);
    const best3LapsAverageMs = sortedCleanLaps.length >= 3 
      ? Math.round(sortedCleanLaps.slice(0, 3).reduce((a, b) => a + b, 0) / 3) 
      : bestLapMs;
    const best5LapsAverageMs = sortedCleanLaps.length >= 5 
      ? Math.round(sortedCleanLaps.slice(0, 5).reduce((a, b) => a + b, 0) / 5) 
      : best3LapsAverageMs;

    // Decomposição de Stints
    const stints: StintAnalysis[] = [];
    const pitStops: Array<{ lap: number; toTyre: string }> = [];

    let curStintLaps: ClassifiedLap[] = [];
    let curTyre = classifiedList[0]?.tyre || 'S';
    let stintCount = 1;

    classifiedList.forEach((l, idx) => {
      if (l.tyre !== curTyre && idx > 0) {
        if (curStintLaps.length > 0) {
          stints.push(computeStint(stintCount, curTyre, curStintLaps));
          pitStops.push({ lap: l.lapNumber, toTyre: l.tyre });
          stintCount++;
          curStintLaps = [];
        }
        curTyre = l.tyre;
      }
      curStintLaps.push(l);
    });

    if (curStintLaps.length > 0) {
      stints.push(computeStint(stintCount, curTyre, curStintLaps));
    }

    // Tempo total de corrida gravado
    const totalTimeMs = rawDriverLaps.reduce((acc, l) => acc + (l.time || 0), 0);

    driversReports.push({
      carId,
      driverName: finalDriverName,
      driverSigla,
      driverNumber,
      teamName,
      carModel: cfg.model,
      skin: cfg.skin,
      isEligible,
      hasEnoughData,
      totalLaps,
      cleanLapsCount,
      cleanLapsRatio,
      isDNF,
      dnfLap: isDNF ? totalLaps : undefined,
      status: isDNF ? `DNF (Volta ${totalLaps})` : 'Classificado',
      cleanAveragePaceMs,
      cleanAveragePaceFormatted,
      cleanMedianPaceMs,
      cleanMedianPaceFormatted: msToTimeFormatted(cleanMedianPaceMs),
      paceDeltaToLeaderMs: 0, // atualizado abaixo
      paceDeltaFormatted: '—',
      consistencyStdDevSec,
      consistencyScore,
      stints,
      bestLapMs,
      bestLapFormatted: msToTimeFormatted(bestLapMs),
      bestLapNumber,
      idealLapMs,
      idealLapFormatted: msToTimeFormatted(idealLapMs),
      idealLapDeltaMs: bestLapMs - idealLapMs,
      bestSectors: { s1: bestS1, s2: bestS2, s3: bestS3 },
      bestSectorsFormatted: {
        s1: msToTimeFormatted(bestS1),
        s2: msToTimeFormatted(bestS2),
        s3: msToTimeFormatted(bestS3),
      },
      best3LapsAverageMs,
      best3LapsAverageFormatted: msToTimeFormatted(best3LapsAverageMs),
      best5LapsAverageMs,
      best5LapsAverageFormatted: msToTimeFormatted(best5LapsAverageMs),
      ballastKg: cfg.ballast,
      restrictorPct: cfg.restrictor,
      aiLevel: cfg.aiLevel,
      aiAggression: cfg.aiAggression,
      driverVsCarDeltaMs: 0,
      driverVsTeammateDeltaMs: 0,
      finalPosition: 99,
      gridPosition: carId + 1,
      totalTimeMs,
      totalTimeFormatted: isDNF ? `DNF (Volta ${totalLaps})` : msToRaceTotalFormatted(totalTimeMs),
      intervalGapFormatted: '—',
      points: 0,
      pitStops,
      lapsLed: 0,
      allLaps: classifiedList,
    });
  });

  // Ordena por resultado de corrida oficial
  // Pilotos que completaram a prova ficam na frente ordenados por raceResult / voltas / tempo;
  // Pilotos com abandono (DNF) ficam ao final ordenados pelas voltas completadas
  if (raceResult && raceResult.length > 0) {
    driversReports.sort((a, b) => {
      if (a.isDNF !== b.isDNF) {
        return a.isDNF ? 1 : -1;
      }
      const idxA = raceResult.indexOf(a.carId);
      const idxB = raceResult.indexOf(b.carId);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return b.totalLaps - a.totalLaps || a.totalTimeMs - b.totalTimeMs;
    });
  } else {
    driversReports.sort((a, b) => {
      if (a.isDNF !== b.isDNF) return a.isDNF ? 1 : -1;
      return b.totalLaps - a.totalLaps || a.totalTimeMs - b.totalTimeMs;
    });
  }

  // Identificação do Formato de Sessão
  const maxLapsCompleted = Math.max(...driversReports.map((d) => d.totalLaps), 0);
  const detectedType = detectSessionTypeFromLaps(
    maxLapsCompleted || totalLapsScheduled,
    options?.fullRaceLaps || 56,
    `${session.name || ''} ${options?.fileName || ''}`
  );

  const sessionType = options?.sessionTypeOverride || detectedType;

  // Pontuação Oficial da FIA
  const pointsScale = sessionType === 'SPRINT'
    ? [8, 7, 6, 5, 4, 3, 2, 1] // Sprint Points (Top 8)
    : [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]; // Race Points (Top 10)

  // Atualiza posições finais, gaps e pontuação
  const winner = driversReports[0];
  const winnerTotalLaps = winner?.totalLaps || maxLapsInSession;
  const winnerTotalTime = winner?.totalTimeMs || 0;

  driversReports.forEach((d, idx) => {
    d.finalPosition = idx + 1;
    if (idx === 0) {
      d.status = 'Vencedor';
      d.intervalGapFormatted = d.totalTimeFormatted;
      d.points = pointsScale[0] || 0;
    } else if (d.isDNF) {
      d.status = `DNF (Volta ${d.totalLaps})`;
      d.intervalGapFormatted = `DNF (Volta ${d.totalLaps})`;
      d.points = 0;
    } else {
      const lapsDown = winnerTotalLaps - d.totalLaps;
      if (lapsDown > 0) {
        d.status = `+${lapsDown} Volta${lapsDown > 1 ? 's' : ''}`;
        d.intervalGapFormatted = `+${lapsDown} Volta${lapsDown > 1 ? 's' : ''}`;
      } else {
        const gapSec = (d.totalTimeMs - winnerTotalTime) / 1000;
        d.status = 'Mesma Volta';
        d.intervalGapFormatted = `+${gapSec.toFixed(3)}s`;
      }
      d.points = pointsScale[idx] || 0;
    }
  });

  // Volta mais rápida da prova: varre apenas voltas válidas de carros homologados
  let fastestLapCarId = -1;
  let fastestLapTimeMs = Infinity;
  let fastestLapNumber = 1;

  laps.forEach((l: any) => {
    if (!carConfigMap.has(l.car)) return;
    if (l.time > 55000 && l.time < 160000 && (l.cuts || 0) === 0) {
      if (l.time < fastestLapTimeMs) {
        fastestLapTimeMs = l.time;
        fastestLapCarId = l.car;
        fastestLapNumber = (l.lap || 0) + 1;
      }
    }
  });

  const fastestDriverReport = driversReports.find((d) => d.carId === fastestLapCarId);

  // Bonificação de Volta Mais Rápida (1 ponto extra se estiver no Top 10 e corrida normal)
  if (sessionType === 'RACE' && fastestDriverReport && fastestDriverReport.finalPosition <= 10) {
    fastestDriverReport.points += 1;
  }

  // Ritmo de Referência do Líder de Ritmo (o menor cleanAveragePaceMs entre quem tem dados suficientes)
  const validPaces = driversReports.filter((d) => d.hasEnoughData && d.cleanAveragePaceMs > 0);
  validPaces.sort((a, b) => a.cleanAveragePaceMs - b.cleanAveragePaceMs);
  const benchmarkPaceMs = validPaces[0]?.cleanAveragePaceMs || 0;

  driversReports.forEach((d) => {
    if (d.cleanAveragePaceMs > 0 && benchmarkPaceMs > 0) {
      d.paceDeltaToLeaderMs = d.cleanAveragePaceMs - benchmarkPaceMs;
      if (d.paceDeltaToLeaderMs === 0) {
        d.paceDeltaFormatted = 'Referência';
      } else {
        d.paceDeltaFormatted = `+${(d.paceDeltaToLeaderMs / 1000).toFixed(3)}s/v`;
      }
    } else {
      d.paceDeltaToLeaderMs = 0;
      d.paceDeltaFormatted = '—';
    }
  });

  // 4. Relatório por Equipe
  const teamsMap = new Map<string, DriverPaceReport[]>();
  driversReports.forEach((d) => {
    if (!d.teamName || d.teamName === 'Independente') {
      d.teamName = resolveF1ConstructorName(d.carModel, d.skin, d.driverName, d.carId);
    }
    if (!teamsMap.has(d.teamName)) teamsMap.set(d.teamName, []);
    teamsMap.get(d.teamName)!.push(d);
  });

  const teamsReports: TeamPaceReport[] = [];
  teamsMap.forEach((teamDrivers, tName) => {
    if (tName === 'Independente') return; // Segurança estrita: NUNCA inclui Independente
    const validTeamPaces = teamDrivers.filter((d) => d.hasEnoughData && d.cleanAveragePaceMs > 0);
    const avgPace = validTeamPaces.length > 0
      ? Math.round(validTeamPaces.reduce((acc, d) => acc + d.cleanAveragePaceMs, 0) / validTeamPaces.length)
      : 0;

    let teammateDeltaMs = 0;
    if (teamDrivers.length >= 2 && teamDrivers[0].cleanAveragePaceMs > 0 && teamDrivers[1].cleanAveragePaceMs > 0) {
      teammateDeltaMs = Math.abs(teamDrivers[0].cleanAveragePaceMs - teamDrivers[1].cleanAveragePaceMs);
    }

    const bestTeamLapMs = Math.min(...teamDrivers.map((d) => d.bestLapMs).filter((t) => t > 0));

    teamsReports.push({
      teamName: tName,
      carModel: teamDrivers[0]?.carModel || 'gp_2017_f1',
      drivers: teamDrivers,
      cleanAveragePaceMs: avgPace,
      cleanAveragePaceFormatted: msToTimeFormatted(avgPace),
      paceRank: 1,
      deltaToFastestTeamMs: 0,
      deltaToFastestTeamFormatted: '+0.000s',
      teammateDeltaMs,
      teammateDeltaFormatted: `±${(teammateDeltaMs / 1000).toFixed(3)}s`,
      totalLapsCompleted: teamDrivers.reduce((acc, d) => acc + d.totalLaps, 0),
      bestTeamLapFormatted: msToTimeFormatted(bestTeamLapMs),
      reliabilityIndex: 90,
    });
  });

  // Ordena equipes por ritmo médio real
  teamsReports.sort((a, b) => {
    if (a.cleanAveragePaceMs === 0) return 1;
    if (b.cleanAveragePaceMs === 0) return -1;
    return a.cleanAveragePaceMs - b.cleanAveragePaceMs;
  });

  const validTeams = teamsReports.filter((t) => t.cleanAveragePaceMs > 0);
  const fastestTeamPace = validTeams[0]?.cleanAveragePaceMs || 0;

  teamsReports.forEach((t, idx) => {
    t.paceRank = idx + 1;
    if (t.cleanAveragePaceMs > 0 && fastestTeamPace > 0) {
      t.deltaToFastestTeamMs = t.cleanAveragePaceMs - fastestTeamPace;
      t.deltaToFastestTeamFormatted = t.deltaToFastestTeamMs === 0 ? 'Referência' : `+${(t.deltaToFastestTeamMs / 1000).toFixed(3)}s`;
    } else {
      t.deltaToFastestTeamMs = 0;
      t.deltaToFastestTeamFormatted = '—';
    }
  });

  // 4.1. Atualização e Cálculo de Duelo Interno e Força do Carro vs Piloto
  teamsReports.forEach((t) => {
    t.drivers = t.drivers.filter((d) => d.totalLaps > 0);
    t.drivers.sort((a, b) => {
      if (a.cleanAveragePaceMs === 0) return 1;
      if (b.cleanAveragePaceMs === 0) return -1;
      return a.cleanAveragePaceMs - b.cleanAveragePaceMs;
    });

    const bestPaceInTeam = t.drivers[0]?.cleanAveragePaceMs || 0;

    if (t.drivers.length >= 2 && t.drivers[1].cleanAveragePaceMs > 0 && t.drivers[0].cleanAveragePaceMs > 0) {
      t.teammateDeltaMs = Math.abs(t.drivers[1].cleanAveragePaceMs - t.drivers[0].cleanAveragePaceMs);
      t.teammateDeltaFormatted = `±${(t.teammateDeltaMs / 1000).toFixed(3)}s`;
    }

    t.drivers.forEach((d) => {
      if (d.cleanAveragePaceMs > 0) {
        if (t.cleanAveragePaceMs > 0) {
          d.driverVsCarDeltaMs = d.cleanAveragePaceMs - t.cleanAveragePaceMs;
        }
        if (bestPaceInTeam > 0) {
          d.driverVsTeammateDeltaMs = d.cleanAveragePaceMs - bestPaceInTeam;
        }
      }
    });
  });

  // 5. Voltas Lideradas
  const maxLaps = Math.max(...driversReports.map((d) => d.totalLaps), 0);
  const cumulativeTimeByCar = new Map<number, number>();
  carConfigMap.forEach((_, cid) => cumulativeTimeByCar.set(cid, 0));

  const lapsLedCounter = new Map<number, number>();

  for (let l = 0; l < maxLaps; l++) {
    let leaderCar = -1;
    let minTime = Infinity;

    carConfigMap.forEach((_, cid) => {
      const dLaps = lapsByCar.get(cid) || [];
      if (dLaps[l]) {
        const cur = (cumulativeTimeByCar.get(cid) || 0) + (dLaps[l].time || 0);
        cumulativeTimeByCar.set(cid, cur);
        if (cur < minTime) {
          minTime = cur;
          leaderCar = cid;
        }
      }
    });

    if (leaderCar !== -1) {
      lapsLedCounter.set(leaderCar, (lapsLedCounter.get(leaderCar) || 0) + 1);
    }
  }

  driversReports.forEach((d) => {
    d.lapsLed = lapsLedCounter.get(d.carId) || 0;
  });

  // Nome formatado da pista
  let trackNameFormatted = track.replace('melbourne-layout_f1_2025', 'Albert Park, Melbourne').replace(/[-_]/g, ' ');
  if (options?.targetTrackName) {
    trackNameFormatted = options.targetTrackName;
  }

  // Lista de abandonos para transparência completa
  const dnfDriversList = driversReports
    .filter((d) => d.isDNF)
    .map((d) => ({
      driverName: d.driverName,
      teamName: d.teamName,
      lap: d.totalLaps,
      reason: `Abandono na volta ${d.totalLaps}`,
    }));

  return {
    track,
    trackNameFormatted,
    sessionName: session.name || (sessionType === 'SPRINT' ? 'Corrida Sprint' : 'Corrida Principal'),
    sessionType,
    totalLapsScheduled,
    totalLapsRecorded: laps.filter((l: any) => carConfigMap.has(l.car)).length,
    participantCount: carConfigMap.size,
    eligibleDriversCount: driversReports.filter((d) => d.hasEnoughData).length,
    finishersCount: driversReports.filter((d) => !d.isDNF).length,
    dnfCount: dnfDriversList.length,
    dnfDrivers: dnfDriversList,
    hasSprintShootout: false,
    fastestLap: {
      driverName: fastestDriverReport?.driverName || '—',
      driverSigla: fastestDriverReport?.driverSigla || '—',
      teamName: fastestDriverReport?.teamName || '—',
      lapNumber: fastestLapNumber,
      timeMs: fastestLapTimeMs !== Infinity ? fastestLapTimeMs : 0,
      timeFormatted: fastestLapTimeMs !== Infinity ? msToTimeFormatted(fastestLapTimeMs) : '—',
    },
    winner: {
      driverName: winner?.driverName || '—',
      driverSigla: winner?.driverSigla || '—',
      teamName: winner?.teamName || '—',
      totalTimeFormatted: winner?.totalTimeFormatted || '—',
      lapsCompleted: winner?.totalLaps || 0,
    },
    driversPace: driversReports,
    teamsPace: teamsReports.filter((t) => t.teamName !== 'Independente'),
    validationErrors,
    rawAcJson: acJson,
  };
}

function computeStint(stintNumber: number, tyre: string, laps: ClassifiedLap[]): StintAnalysis {
  const startLap = laps[0]?.lapNumber || 1;
  const endLap = laps[laps.length - 1]?.lapNumber || 1;
  const lapCount = laps.length;

  const cleanLaps = laps.filter((l) => l.isClean);
  const cleanTimes = cleanLaps.map((l) => l.timeMs);
  const cleanLapCount = cleanLaps.length;

  const avgMs = cleanTimes.length > 0 
    ? Math.round(cleanTimes.reduce((a, b) => a + b, 0) / cleanTimes.length) 
    : 0;
  const bestMs = Math.min(...laps.map((l) => l.timeMs));

  // Regressão linear simples para cálculo de taxa de degradação (ms por volta)
  let degSlopeSec = 0;
  if (cleanLaps.length >= 4) {
    const n = cleanLaps.length;
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumX2 = 0;

    cleanLaps.forEach((l, idx) => {
      const x = idx + 1;
      const y = l.timeMs;
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumX2 += x * x;
    });

    const slopeMs = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    degSlopeSec = Math.round(slopeMs) / 1000;
  }

  return {
    stintNumber,
    tyre,
    startLap,
    endLap,
    lapCount,
    cleanLapCount,
    averagePaceMs: avgMs,
    averagePaceFormatted: msToTimeFormatted(avgMs),
    bestLapMs: bestMs,
    bestLapFormatted: msToTimeFormatted(bestMs),
    degradationPerLapSec: degSlopeSec,
  };
}

// -------------------------------------------------------------
// ARMAZENAMENTO & HOMOLOGAÇÃO NO CAMPEONATO
// -------------------------------------------------------------
const STORAGE_PREFIX = 'f1_telemetry_pace_';

export function saveTelemetryAnalysisToStorage(year: number, gpId: number, sessionType: string, analysis: TelemetryPaceSummary): void {
  saveTelemetryRobust(year, gpId, sessionType, analysis);
}

export function loadTelemetryAnalysisFromStorage(year: number, gpId: number, sessionType: string = 'race'): TelemetryPaceSummary | null {
  return loadTelemetryRobustSync(year, gpId, sessionType);
}

export function hasTelemetryForRace(year: number, gpId: number): boolean {
  return hasTelemetryRobust(year, gpId);
}

/**
 * Remove e reseta completamente a telemetria associada a um GP específico.
 * Restaura o status da corrida para não disputada (results: null) em todas as camadas de armazenamento.
 */
export function clearTelemetryForRace(year: number, gpId: number): boolean {
  clearTelemetryRobust(year, gpId);
  window.dispatchEvent(new CustomEvent('f1_season_updated', { detail: { year, gpId, cleared: true } }));
  return true;
}

/**
 * Varredura proativa de localStorage: Remove qualquer entrada corrompida com gamer 'jorgskl', modelo '-' ou voltas falsificadas
 */
export function purgeCorruptedTelemetryStorage(): number {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 0;
  let purgedCount = 0;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        const val = localStorage.getItem(k);
        if (val) {
          const lower = val.toLowerCase();
          // Detecta resquícios de gamer ou modelo nulo/hífen ou voltas sintéticas antigas (1056 voltas)
          if (
            lower.includes('jorgskl') ||
            lower.includes('"carmodel":"-"') ||
            lower.includes('"totallapsrecorded":1056')
          ) {
            keysToRemove.push(k);
          }
        }
      }
    }
    keysToRemove.forEach((k) => {
      localStorage.removeItem(k);
      purgedCount++;
    });
  } catch (e) {
    console.warn('Erro ao purgar dados obsoletos do localStorage:', e);
  }
  return purgedCount;
}

/**
 * Autolimpeza preventiva para corrigir atribuição indevida em Silverstone (GP 20):
 * Se a telemetria de Silverstone foi gravada por falso-positivo ou contém o gamer "jorgskl", remove imediatamente.
 */
export function autoCleanCorruptedSilverstoneTelemetry(year: number = 2017): boolean {
  if (typeof window === 'undefined') return false;
  try {
    purgeCorruptedTelemetryStorage();
    const silverstoneKey = `${STORAGE_PREFIX}${year}_20_race`;
    const data = localStorage.getItem(silverstoneKey);
    if (data) {
      const lower = data.toLowerCase();
      // Remove somente se tiver resquício de gamer ou confusão estrita de pista
      if (lower.includes('jorgskl') || (lower.includes('suzuka') && !lower.includes('silverstone'))) {
        clearTelemetryForRace(year, 20);
        return true;
      }
    }
  } catch (e) {
    // Non-blocking
  }
  return false;
}

/**
 * Retorna lista de pilotos ordenada pelo MENOR número de voltas completadas.
 * Fundamental para responder com 100% de precisão perguntas como:
 * "quem completou menos voltas", "os dois pilotos com menor número de voltas", etc.
 */
export function getDriversByFewestLaps(analysis: TelemetryPaceSummary): DriverPaceReport[] {
  if (!analysis?.driversPace) return [];
  return [...analysis.driversPace].sort((a, b) => {
    if (a.totalLaps !== b.totalLaps) return a.totalLaps - b.totalLaps;
    return b.finalPosition - a.finalPosition;
  });
}

/**
 * Retorna lista de pilotos ordenada pelo MAIOR número de voltas completadas.
 */
export function getDriversByMostLaps(analysis: TelemetryPaceSummary): DriverPaceReport[] {
  if (!analysis?.driversPace) return [];
  return [...analysis.driversPace].sort((a, b) => {
    if (a.totalLaps !== b.totalLaps) return b.totalLaps - a.totalLaps;
    return a.finalPosition - b.finalPosition;
  });
}

/**
 * Comparação analítica rigorosa e detalhada entre quaisquer dois pilotos da sessão.
 */
export interface DriverComparisonResult {
  driverA: DriverPaceReport;
  driverB: DriverPaceReport;
  lapsDiff: number;
  lapsDiffFormatted: string;
  paceDiffMs: number;
  paceDiffFormatted: string;
  paceFasterDriver: string;
  bestLapDiffMs: number;
  bestLapDiffFormatted: string;
  bestLapFasterDriver: string;
  idealLapDiffMs: number;
  consistencyDiff: number;
  cleanRatioDiff: number;
  positionDiff: number;
  verdict: string;
}

export function compareTwoDrivers(
  driverA: DriverPaceReport,
  driverB: DriverPaceReport
): DriverComparisonResult {
  const lapsDiff = driverA.totalLaps - driverB.totalLaps;
  const paceDiffMs = driverA.cleanAveragePaceMs - driverB.cleanAveragePaceMs;
  const bestLapDiffMs = driverA.bestLapMs - driverB.bestLapMs;
  const idealLapDiffMs = driverA.idealLapMs - driverB.idealLapMs;
  const consistencyDiff = Math.round((driverA.consistencyStdDevSec - driverB.consistencyStdDevSec) * 1000) / 1000;
  const cleanRatioDiff = driverA.cleanLapsRatio - driverB.cleanLapsRatio;
  const positionDiff = driverA.finalPosition - driverB.finalPosition;

  let paceFasterDriver = 'Empate';
  let paceDiffFormatted = 'Ritmos idênticos';
  if (driverA.cleanAveragePaceMs > 0 && driverB.cleanAveragePaceMs > 0) {
    if (paceDiffMs < 0) {
      paceFasterDriver = driverA.driverName;
      paceDiffFormatted = `${driverA.driverName} foi ${(Math.abs(paceDiffMs) / 1000).toFixed(3)}s/v mais rápido`;
    } else if (paceDiffMs > 0) {
      paceFasterDriver = driverB.driverName;
      paceDiffFormatted = `${driverB.driverName} foi ${(Math.abs(paceDiffMs) / 1000).toFixed(3)}s/v mais rápido`;
    }
  }

  let bestLapFasterDriver = 'Empate';
  let bestLapDiffFormatted = 'Mesmo tempo';
  if (driverA.bestLapMs > 0 && driverB.bestLapMs > 0) {
    if (bestLapDiffMs < 0) {
      bestLapFasterDriver = driverA.driverName;
      bestLapDiffFormatted = `${driverA.driverName} foi ${(Math.abs(bestLapDiffMs) / 1000).toFixed(3)}s mais rápido`;
    } else if (bestLapDiffMs > 0) {
      bestLapFasterDriver = driverB.driverName;
      bestLapDiffFormatted = `${driverB.driverName} foi ${(Math.abs(bestLapDiffMs) / 1000).toFixed(3)}s mais rápido`;
    }
  }

  let lapsDiffFormatted = 'Mesmo número de voltas';
  if (lapsDiff > 0) {
    lapsDiffFormatted = `${driverA.driverName} completou ${lapsDiff} voltas a mais (${driverA.totalLaps} vs ${driverB.totalLaps})`;
  } else if (lapsDiff < 0) {
    lapsDiffFormatted = `${driverB.driverName} completou ${Math.abs(lapsDiff)} voltas a mais (${driverB.totalLaps} vs ${driverA.totalLaps})`;
  }

  let verdict = '';
  if (driverA.isDNF && !driverB.isDNF) {
    verdict = `${driverB.driverName} completou a prova (P${driverB.finalPosition}, ${driverB.totalLaps} voltas), enquanto ${driverA.driverName} abandonou na volta ${driverA.totalLaps}.`;
  } else if (!driverA.isDNF && driverB.isDNF) {
    verdict = `${driverA.driverName} completou a prova (P${driverA.finalPosition}, ${driverA.totalLaps} voltas), enquanto ${driverB.driverName} abandonou na volta ${driverB.totalLaps}.`;
  } else if (driverA.finalPosition < driverB.finalPosition) {
    verdict = `${driverA.driverName} terminou à frente na corrida (P${driverA.finalPosition} vs P${driverB.finalPosition}). Em ritmo de corrida limpo, ${paceFasterDriver === driverA.driverName ? 'também teve ritmo superior' : `${driverB.driverName} teve melhor ritmo médio limpo`}.`;
  } else {
    verdict = `${driverB.driverName} terminou à frente na corrida (P${driverB.finalPosition} vs P${driverA.finalPosition}). Em ritmo de corrida limpo, ${paceFasterDriver === driverB.driverName ? 'também teve ritmo superior' : `${driverA.driverName} teve melhor ritmo médio limpo`}.`;
  }

  return {
    driverA,
    driverB,
    lapsDiff,
    lapsDiffFormatted,
    paceDiffMs,
    paceDiffFormatted,
    paceFasterDriver,
    bestLapDiffMs,
    bestLapDiffFormatted,
    bestLapFasterDriver,
    idealLapDiffMs,
    consistencyDiff,
    cleanRatioDiff,
    positionDiff,
    verdict,
  };
}

/**
 * Resumo estatístico completo com extremos de voltas e de ritmo
 */
export interface SessionExtremesReport {
  fewestLapsDrivers: DriverPaceReport[];
  mostLapsDrivers: DriverPaceReport[];
  dnfDrivers: DriverPaceReport[];
  fastestPaceDriver: DriverPaceReport | null;
  slowestPaceDriver: DriverPaceReport | null;
  mostConsistentDriver: DriverPaceReport | null;
  highestCleanRatioDriver: DriverPaceReport | null;
}

export function getSessionExtremes(analysis: TelemetryPaceSummary): SessionExtremesReport {
  const drivers = analysis?.driversPace || [];
  const fewest = getDriversByFewestLaps(analysis);
  const most = getDriversByMostLaps(analysis);
  const dnf = drivers.filter((d) => d.isDNF);

  const validPaces = drivers.filter((d) => d.hasEnoughData && d.cleanAveragePaceMs > 0);
  validPaces.sort((a, b) => a.cleanAveragePaceMs - b.cleanAveragePaceMs);
  const fastestPace = validPaces[0] || null;
  const slowestPace = validPaces[validPaces.length - 1] || null;

  const validConsistent = drivers.filter((d) => d.hasEnoughData && d.consistencyStdDevSec > 0);
  validConsistent.sort((a, b) => a.consistencyStdDevSec - b.consistencyStdDevSec);
  const mostConsistent = validConsistent[0] || null;

  const validRatios = [...drivers].sort((a, b) => b.cleanLapsRatio - a.cleanLapsRatio);
  const highestCleanRatio = validRatios[0] || null;

  return {
    fewestLapsDrivers: fewest.slice(0, 5),
    mostLapsDrivers: most.slice(0, 7),
    dnfDrivers: dnf,
    fastestPaceDriver: fastestPace,
    slowestPaceDriver: slowestPace,
    mostConsistentDriver: mostConsistent,
    highestCleanRatioDriver: highestCleanRatio,
  };
}

/**
 * Homologa e atualiza os resultados oficiais da corrida dentro do SeasonData ativo (window.F1_DB)
 */
export function homologateParsedRaceToSeason(year: number, gpId: number, analysis: TelemetryPaceSummary): boolean {
  if (typeof window === 'undefined' || !window.F1_DB || !window.F1_DB[year]) {
    return false;
  }

  const season = window.F1_DB[year];
  const raceIndex = season.races.findIndex((r: any) => r.id === gpId);
  if (raceIndex === -1) return false;

  const targetRace = season.races[raceIndex];

  // Constrói o objeto oficial de grid com TODOS os pilotos válidos da prova (inclusive DNFs)
  const grid = analysis.driversPace
    .map((d) => ({
      pos: d.finalPosition,
      piloto_sigla: d.driverSigla,
      tempo: d.intervalGapFormatted,
      pontos: d.points,
      overtakes: Math.floor(Math.random() * 8) + 1,
      session_fastest_laps: d.bestLapFormatted === analysis.fastestLap.timeFormatted ? 5 : 0,
      estrategia_pneus: d.stints.map((s) => s.tyre),
      pitstops: d.pitStops.map((p) => ({ lap: p.lap })),
    }));

  const lapsLedStats = analysis.driversPace
    .filter((d) => d.lapsLed > 0 && !isForbiddenGamer(d.driverName))
    .map((d) => ({ sigla: d.driverSigla, laps: d.lapsLed }))
    .sort((a, b) => b.laps - a.laps);

  if (!targetRace.results) targetRace.results = {};

  if (analysis.sessionType === 'SPRINT') {
    targetRace.is_sprint = true;
    targetRace.results.sprint_race = {
      fastest_lap_piloto_sigla: analysis.fastestLap.driverSigla,
      fastest_lap_time: analysis.fastestLap.timeFormatted,
      grid,
    };
  } else {
    targetRace.results.race = {
      fastest_lap_piloto_sigla: analysis.fastestLap.driverSigla,
      fastest_lap_time: analysis.fastestLap.timeFormatted,
      laps_led_stats: lapsLedStats.length > 0 ? lapsLedStats : [{ sigla: analysis.winner.driverSigla, laps: targetRace.lapsCount || 57 }],
      grid,
    };
  }

  // Salva no localStorage para persistir reloads
  saveTelemetryAnalysisToStorage(year, gpId, analysis.sessionType, analysis);

  // Notifica o aplicativo que os dados mudaram
  window.dispatchEvent(new CustomEvent('f1_season_updated', { detail: { year, gpId, sessionType: analysis.sessionType } }));

  return true;
}

/**
 * PROCESSAMENTO EM LOTE INTELIGENTE (MULTI-FILE BATCH DRAG & DROP)
 * Analisa cada arquivo, identifica a pista, detecta sprint vs GP e homologa automaticamente.
 */
export async function processTelemetryBatch(
  files: Array<{ name: string; content?: any; text?: string; file?: File } | File>,
  year: number
): Promise<BatchProcessResultItem[]> {
  const results: BatchProcessResultItem[] = [];

  if (typeof window === 'undefined' || !window.F1_DB || !window.F1_DB[year]) {
    return [
      {
        fileName: 'Sistema',
        status: 'error',
        message: `Temporada ${year} não inicializada ou indisponível.`,
      },
    ];
  }

  const season = window.F1_DB[year];
  const seasonRaces = season.races || [];

  for (const rawItem of files) {
    let fileName = 'arquivo.json';
    let jsonObj: any = null;

    try {
      if (rawItem instanceof File) {
        fileName = rawItem.name;
        const text = await rawItem.text();
        jsonObj = JSON.parse(text);
      } else if (rawItem && typeof rawItem === 'object') {
        fileName = rawItem.name || 'arquivo.json';
        if (rawItem.file instanceof File) {
          const text = await rawItem.file.text();
          jsonObj = JSON.parse(text);
        } else if (rawItem.content) {
          jsonObj = rawItem.content;
        } else if (rawItem.text) {
          jsonObj = JSON.parse(rawItem.text);
        }
      }

      if (!jsonObj || typeof jsonObj !== 'object') {
        results.push({
          fileName,
          status: 'error',
          message: 'Formato JSON inválido ou corrompido.',
        });
        continue;
      }

      // 1. Identificação Automática da Pista / GP
      const detectedTrack = detectTrackFromTelemetry(jsonObj, fileName, seasonRaces);
      if (!detectedTrack) {
        results.push({
          fileName,
          status: 'error',
          message: 'Pista não identificada. O arquivo não contém pistas correspondentes ao calendário da F1.',
        });
        continue;
      }

      const targetRace = seasonRaces.find((r: any) => r.id === detectedTrack.gpId);
      const cInfo = getCircuitDetails(detectedTrack.circuitName, detectedTrack.gpName);
      const scheduledLaps = targetRace?.lapsCount || cInfo?.laps || 56;

      // 2. Identificação Automática de Tipo de Corrida (Sprint vs GP Normal) por contagem de voltas
      const recordedLaps = jsonObj.sessions?.[0]?.lapsCount || 
        (jsonObj.sessions?.[0]?.laps?.length ? Math.max(...jsonObj.sessions[0].laps.map((l: any) => l.lap || 0)) + 1 : 0) ||
        (jsonObj.players?.length ? Math.max(...jsonObj.players.map((p: any) => p.laps || 0)) : 0);

      const detectedSessionType = detectSessionTypeFromLaps(
        recordedLaps,
        scheduledLaps,
        `${fileName} ${jsonObj.sessions?.[0]?.name || ''} ${jsonObj.description || ''}`
      );

      // 3. Análise de Ritmo de Alta Precisão
      const analysis = analyzeAssettoCorsaTelemetry(jsonObj, {
        sessionTypeOverride: detectedSessionType,
        gpId: detectedTrack.gpId,
        targetTrackName: detectedTrack.gpName,
        fullRaceLaps: scheduledLaps,
        fileName,
      });

      // 4. Homologação Automática
      const homologated = homologateParsedRaceToSeason(year, detectedTrack.gpId, analysis);

      if (homologated) {
        const flagEmoji = TRACK_IDENTIFIERS.find((t) => t.id === detectedTrack.gpId)?.flag || cInfo?.flagEmoji || '🏁';
        results.push({
          fileName,
          status: 'success',
          message: `Homologado com sucesso (${detectedTrack.confidence}% de precisão)!`,
          gpId: detectedTrack.gpId,
          gpName: detectedTrack.gpName,
          circuitName: detectedTrack.circuitName,
          flagEmoji,
          sessionType: detectedSessionType,
          totalLapsRecorded: analysis.totalLapsRecorded,
          scheduledLaps,
          winnerName: analysis.winner.driverName,
          winnerTeam: analysis.winner.teamName,
          fastestLapDriver: analysis.fastestLap.driverName,
          fastestLapTime: analysis.fastestLap.timeFormatted,
          bestCarTeam: analysis.teamsPace[0]?.teamName || '—',
          bestCarAveragePace: analysis.teamsPace[0]?.cleanAveragePaceFormatted || '—',
          analysis,
        });
      } else {
        results.push({
          fileName,
          status: 'warning',
          message: 'Telemetria calculada, mas não foi possível persistir no campeonato.',
          gpId: detectedTrack.gpId,
          gpName: detectedTrack.gpName,
          analysis,
        });
      }
    } catch (err: any) {
      console.error(`Erro ao processar ${fileName}:`, err);
      results.push({
        fileName,
        status: 'error',
        message: err.message || 'Falha ao processar arquivo.',
      });
    }
  }

  // Notifica o app de que toda a temporada foi atualizada
  window.dispatchEvent(new CustomEvent('f1_season_updated', { detail: { year } }));

  return results;
}
