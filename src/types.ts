// src/types.ts - Type Definitions for Formula 1 Data Engine & Analytics

export interface LegacyDriver {
  id: string;
  nome: string;
  pais: string;
  titulos: number;
  vitorias: number;
  podiums: number;
  poles: number;
  pontos: number;
  corridas: number;
}

export interface SeasonDriver {
  nome: string;
  equipe_sigla: string;
  numero: number;
  pais: string;
}

export interface SeasonTeam {
  nome: string;
  cor: string;
  performance_index: number;
  budget: number;
}

export interface RaceQualyResult {
  pos: number;
  piloto_sigla: string;
  tempo: string;
  gap?: string;
}

export interface RaceGridItem {
  pos: number | string;
  piloto_sigla: string;
  tempo: string;
  pontos: number;
  overtakes?: number;
}

export interface LapsLedStat {
  sigla: string;
  laps: number;
}

export interface RacePracticeResult {
  pos: number;
  piloto_sigla: string;
  tempo: string;
  gap?: string;
  voltas?: number;
  clean_laps?: number;
  avg_clean?: string;
  pneu?: string;
  speed_trap?: string;
  s1?: string;
  s2?: string;
  s3?: string;
  nome?: string;
  numero?: number;
  equipe?: string;
  corEquipe?: string;
  score?: number | null;
}

export interface PracticeDriverFull {
  pos: number;
  piloto_sigla: string;
  nome: string;
  numero: number;
  pais: string;
  equipe: string;
  corEquipe: string;
  tempo: string;
  gap: string;
  voltas: number;
  clean_laps?: number;
  avg_clean?: string;
  pneu?: string;
  speedTrap?: string;
  s1?: string;
  s2?: string;
  s3?: string;
  score?: number | null;
}

export interface RaceResultObject {
  fastest_lap_piloto_sigla?: string;
  fastest_lap_time?: string;
  laps_led_stats?: LapsLedStat[];
  practice?: RacePracticeResult[];
  practice_sessions?: {
    tl1?: RacePracticeResult[];
    tl2?: RacePracticeResult[];
    tl3?: RacePracticeResult[];
  };
  main_qualy?: RaceQualyResult[];
  race?: {
    fastest_lap_piloto_sigla?: string;
    fastest_lap_time?: string;
    laps_led_stats?: LapsLedStat[];
    grid: RaceGridItem[];
  };
  sprint_qualy?: RaceQualyResult[];
  sprint_race?: {
    fastest_lap_piloto_sigla?: string;
    fastest_lap_time?: string;
    laps_led_stats?: LapsLedStat[];
    grid: RaceGridItem[];
  };
}

export interface Race {
  id: number;
  gp_nome: string;
  circuito: string;
  pais: string;
  data?: string;
  is_sprint?: boolean;
  formato?: string;
  has_practice?: boolean;
  datas_utc?: {
    practice?: string;
    qualy?: string;
    race?: string;
  };
  results?: RaceResultObject | null;
}

export interface SeasonData {
  ano: number;
  temporada_nome: string;
  equipes: Record<string, SeasonTeam>;
  pilotos: Record<string, SeasonDriver>;
  races: Race[];
  __normalized?: boolean;
}

export interface DriverSeasonHistoryItem {
  raceId: number;
  gp: string;
  circuito: string;
  pos: number | string;
  pts: number;
  overtakes: number;
  isPole: boolean;
  isFastestLap: boolean;
}

export interface DriverSeasonStats {
  sigla: string;
  nome: string;
  numero: number;
  equipe: string;
  corEquipe: string;
  pais: string;
  pos: number;
  pontos: number;
  vitorias: number;
  podiums: number;
  poles: number;
  fastest_laps: number;
  overtakes: number;
  laps_led: number;
  dnfs: number;
  bestFinish: number;
  racesCompleted: number;
  wins_from_pole?: number;
  hat_tricks?: number;
  grand_slams?: number;
  front_row_starts?: number;
  top5_finishes?: number;
  top10_finishes?: number;
  avg_start_pos?: number;
  avg_finish_pos?: number;
  history: DriverSeasonHistoryItem[];
}

export interface ConstructorSeasonStats {
  nome: string;
  cor: string;
  pos: number;
  pontos: number;
  vitorias: number;
  podiums: number;
  poles: number;
  one_two_finishes: number;
  fastest_laps: number;
  laps_led: number;
  pilotos: string[];
  budget: number;
  performance_index: number;
}

export interface CircuitPerformanceStat {
  gp: string;
  circuit: string;
  wins: number;
  podiums: number;
  avgPts: number;
}

export interface DriverRadarStats {
  pace: number;
  racecraft: number;
  consistency: number;
  qualifying: number;
  wetPerformance: number;
}

export interface HallOfFameDriver {
  id: string;
  nome: string;
  pais: string;
  equipeAtual?: string;
  numero?: number;
  data_nascimento?: string;
  ageAtSeasonStart?: string;
  titulos: number;
  vitorias: number;
  podiums: number;
  poles: number;
  fastest_laps: number;
  pontos: number;
  corridas: number;
  overtakes: number;
  laps_led: number;
  win_rate: number;
  podium_rate: number;
  pole_rate: number;
  isActiveInCurrentEra: boolean;
  teamsParticipated: string[];
  seasonsParticipated: number[];
  championshipYears: number[];
  bestCareerFinish: number;
  goatScore?: number;
  goatRank?: number;
  goatBreakdown?: {
    titulosScore: number;
    volumeScore: number;
    efficiencyScore: number;
    singleLapScore: number;
    racecraftScore: number;
  };

  // Advanced Analytics
  wins_from_pole: number;
  hat_tricks: number;
  grand_slams: number;
  pole_conversion_rate: number;
  front_row_starts: number;
  top5_finishes: number;
  top10_finishes: number;
  dnfs: number;
  reliability_rate: number;
  avg_start_pos: number;
  avg_finish_pos: number;
  points_per_race: number;
  best_circuits: CircuitPerformanceStat[];
  radar_stats: DriverRadarStats;

  sourcesBreakdown?: {
    legacy?: Record<string, any>;
    seasons: Record<number, Record<string, any>>;
  };
}

export interface TeamHallOfFameDriver {
  name: string;
  winsWithTeam: number;
  titlesWithTeam: number;
  era: string;
}

export interface TeamRadarStats {
  aerodynamics: number;
  powerUnit: number;
  strategy: number;
  pitCrew: number;
  reliability: number;
}

export interface ConstructorAllTimeStats {
  nome: string;
  cor: string;
  pais: string;
  titulos: number; // Construtores
  driver_titles: number; // Pilotos na equipe
  vitorias: number;
  podiums: number;
  poles: number;
  one_two_finishes: number;
  front_row_lockouts: number;
  one_two_rate: number;
  avg_pitstop_time: number;
  reliability_index: number;
  pontos: number;
  corridas: number;
  fastest_laps: number;
  laps_led: number;
  era: string;
  isActive: boolean;
  driversEverRaced: string[];
  championshipYears: number[];
  engine_partners?: string[];
  hall_of_fame_drivers?: TeamHallOfFameDriver[];
  best_circuits?: { gp: string; circuit: string; wins: number; podiums: number }[];
  radar_stats?: TeamRadarStats;
  seasonsHistory: Record<number, { pos: number; pontos: number; vitorias: number; podiums: number; isChampion: boolean }>;
}

export interface SeasonSummary {
  ano: number;
  nome: string;
  totalGps: number;
  completedGps: number;
  isComplete: boolean;
  status: string;
  championDriver?: { sigla: string; nome: string; equipe: string; pontos: number; vitorias: number; podiums: number };
  provisionalLeaderDriver?: { sigla: string; nome: string; equipe: string; pontos: number; vitorias: number; podiums: number };
  championConstructor?: { nome: string; cor: string; pontos: number; vitorias: number };
  provisionalLeaderConstructor?: { nome: string; cor: string; pontos: number; vitorias: number };
  leadingOvertaker?: { nome: string; overtakes: number };
  poleKing?: { nome: string; poles: number };
}

export interface CircuitStat {
  circuito: string;
  gpsCount: number;
  recentRaces: {
    ano: number;
    gpNome: string;
    vencedor: string;
    equipe: string;
    pole: string;
    voltaRapida: string;
    tempo: string;
  }[];
}

export interface RecordListItem {
  val: string | number;
  name?: string;
  team?: string;
  detail?: string;
}

export interface CivilWarDuel {
  driver1: string;
  driver2: string;
  team: string;
  year: number;
}

export interface TeamEngineering {
  team: string;
  score: number;
}

export interface PerformanceScatterPoint {
  x: number;
  y: number;
  label: string;
}

export interface DataMatrixRow {
  label: string;
  values: number[];
}

export interface OracleDriverForecast {
  driver: string;
  probability: number;
}

export interface ChampionshipStatusInfo {
  status: string;
}

export interface EnrichedRaceDriverResult {
  sigla: string;
  nome: string;
  equipe: string;
  startingPosition: number;
  finalPosition: number;
  positionsGained: number;
  timeOrGap: string;
  lapsCompleted: number;
  pitStops: number;
  points: number;
  status: string;
  fastestLap: boolean;
}

export interface QualyDriverFull {
  sigla: string;
  nome: string;
  equipe: string;
  position: number;
  bestTime: string;
  gapToPole: string;
}

export interface SprintDriverFull {
  sigla: string;
  nome: string;
  equipe: string;
  finalPosition: number;
  timeOrGap: string;
  points: number;
}

export interface PitStopDetail {
  driver: string;
  lap: number;
  duration: string;
}

export interface StintDetail {
  driver: string;
  compound: string;
  laps: number;
}

export interface LiveRankingRow {
  pos: number;
  driver: string;
  team: string;
  points: number;
}

export interface EnrichedRaceDetail {
  id: number;
  gp_nome: string;
  circuito: string;
  pais: string;
  data?: string;
  isCompleted: boolean;
  isSprint: boolean;
  totalLaps: number;
  winner?: { sigla: string; nome: string; equipe: string };
  pole?: { driver: string; time: string; team: string; sigla?: string };
  polePosition?: { piloto_sigla?: string; sigla?: string; nome: string; equipe?: string; tempo: string };
  fastestLap?: any;
  biggestClimber?: { name: string; sigla: string; gained: number };
  dnfsCount?: number;
  totalOvertakes?: number;
  lapsLed: { sigla: string; laps: number }[];
  lapsLedSummary?: any[];
  classification: EnrichedRaceDriverResult[];
  raceResults: EnrichedRaceDriverResult[];
  qualy?: any[];
  qualyResults: QualyDriverFull[];
  sprint?: { grid: any[] };
  pitStopsSummary?: any[];
  totalSeasonRaces?: number;
  hasPractice?: boolean;
  formato?: string;
  practice?: RacePracticeResult[];
  practiceResults?: PracticeDriverFull[];
  practiceSessions?: {
    tl1: PracticeDriverFull[];
    tl2: PracticeDriverFull[];
    tl3: PracticeDriverFull[];
  };
}
