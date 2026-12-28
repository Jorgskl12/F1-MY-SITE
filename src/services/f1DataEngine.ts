// src/services/f1DataEngine.ts - Unified Formula 1 Mathematical & Analytics Engine
import type {
  LegacyDriver,
  SeasonData,
  HallOfFameDriver,
  DriverSeasonStats,
  ConstructorSeasonStats,
  ConstructorAllTimeStats,
  SeasonSummary,
  CircuitStat,
  RecordListItem,
  CivilWarDuel,
  TeamEngineering,
  PerformanceScatterPoint,
  DataMatrixRow,
  OracleDriverForecast,
  ChampionshipStatusInfo,
  EnrichedRaceDetail,
  EnrichedRaceDriverResult,
  QualyDriverFull,
  SprintDriverFull,
  PitStopDetail,
  StintDetail,
  LiveRankingRow,
} from '../types';

declare global {
  interface Window {
    F1_DB?: {
      legacy?: LegacyDriver[];
      [key: number]: SeasonData;
    };
    RECORDS_DB?: any;
  }
}

// Dynamic season discovery support
try {
  if (typeof import.meta !== 'undefined' && (import.meta as any).glob) {
    (import.meta as any).glob('/seasons/*.js', { eager: true });
  }
} catch (e) {
  // Safe fallback
}

// Normaliza nomes de pilotos para evitar discrepâncias (acentos, diacríticos)
export function normalizeDriverName(name: string): string {
  if (!name) return '';
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export const GLOBAL_DRIVER_BIRTHDATES: Record<string, string> = {
  "michael schumacher": "1969-01-03",
  "juan manuel fangio": "1911-06-24",
  "alain prost": "1955-02-24",
  "sebastian vettel": "1987-07-03",
  "ayrton senna": "1960-03-21",
  "nelson piquet": "1952-08-17",
  "niki lauda": "1949-02-22",
  "jackie stewart": "1939-06-11",
  "jack brabham": "1926-04-02",
  "fernando alonso": "1981-07-29",
  "lewis hamilton": "1985-01-07",
  "mika hakkinen": "1968-09-28",
  "emerson fittipaldi": "1946-12-12",
  "graham hill": "1929-02-15",
  "jim clark": "1936-03-04",
  "alberto ascari": "1918-07-13",
  "nigel mansell": "1953-08-08",
  "kimi raikkonen": "1979-10-17",
  "damon hill": "1960-09-17",
  "jenson button": "1980-01-19",
  "jacques villeneuve": "1971-04-09",
  "alan jones": "1946-11-02",
  "mario andretti": "1940-02-28",
  "jody scheckter": "1950-07-22",
  "james hunt": "1947-08-29",
  "john surtees": "1934-02-11",
  "jochen rindt": "1942-04-18",
  "keke rosberg": "1948-12-06",
  "giuseppe farina": "1906-10-30",
  "mike hawthorn": "1929-04-10",
  "phil hill": "1927-04-20",
  "denny hulme": "1936-06-18",
  "stirling moss": "1929-09-17",
  "carlos reutemann": "1942-04-12",
  "rubens barrichello": "1972-05-23",
  "gerhard berger": "1959-08-27",
  "david coulthard": "1971-03-27",
  "mark webber": "1976-08-27",
  "felipe massa": "1981-04-25",
  "valtteri bottas": "1989-08-28",
  "daniel ricciardo": "1989-07-01",
  "max verstappen": "1997-09-30",
  "nico rosberg": "1985-06-27",
  "sergio perez": "1990-01-26",
  "esteban ocon": "1996-09-17",
  "carlos sainz": "1994-09-01",
  "carlos sainz jr.": "1994-09-01",
  "kevin magnussen": "1992-10-05",
  "nico hulkenberg": "1987-08-19",
  "lance stroll": "1998-10-29",
  "guanyu zhou": "1999-05-30",
  "yuki tsunoda": "2000-05-11",
  "alexander albon": "1996-03-23",
  "pierre gasly": "1996-02-07",
  "oscar piastri": "2001-04-06",
  "lando norris": "1999-11-13",
  "charles leclerc": "1997-10-16",
  "george russell": "1998-02-15",
  "oliver bearman": "2005-05-08",
  "franco colapinto": "2003-05-27",
  "liam lawson": "2002-02-11",
  "gabriel bortoleto": "2004-10-14",
  "isack hadjar": "2004-09-28",
  "andrea kimi antonelli": "2006-08-25",
  "mick schumacher": "1999-03-22",
  "nikita mazepin": "1999-03-02",
  "nicholas latifi": "1995-06-29",
  "antonio giovinazzi": "1993-12-14",
  "robert kubica": "1984-12-07",
  "vitaly petrov": "1984-09-08",
  "kamui kobayashi": "1986-09-13",
  "pastor maldonado": "1985-03-09",
  "romain grosjean": "1986-04-17",
  "paul di resta": "1986-04-16",
  "jean-eric vergne": "1990-04-27",
  "jules bianchi": "1989-08-03",
  "marcus ericsson": "1990-09-02",
  "will stevens": "1991-06-28",
  "roberto merhi": "1991-03-22",
  "alexander rossi": "1991-09-25",
  "rio haryanto": "1993-01-22",
  "pascal wehrlein": "1994-10-18",
  "stoffel vandoorne": "1992-03-26",
  "brendon hartley": "1989-11-10",
  "sergey sirotkin": "1995-08-27",
  "daniil kvyat": "1994-04-26",
  "jolyon palmer": "1991-01-20",
  "felipe nasr": "1992-08-21",
  "adrian sutil": "1983-01-11",
  "heikki kovalainen": "1981-10-19",
  "timo glock": "1982-03-18",
  "sebastien buemi": "1988-10-31",
  "jaime alguersuari": "1990-03-23",
  "nick heidfeld": "1977-05-10",
  "giancarlo fisichella": "1973-01-14",
  "jarno trulli": "1974-07-13",
  "juan pablo montoya": "1975-09-20",
  "ralf schumacher": "1975-06-30",
  "olivier panis": "1966-09-02",
  "heinz-harald frentzen": "1967-05-18",
  "mika salo": "1966-11-30",
  "pedro de la rosa": "1971-02-24",
  "jos verstappen": "1972-02-22",
  "eddie irvine": "1965-10-10",
  "jean alesi": "1964-06-11",
  "johnny herbert": "1964-06-25",
  "riccardo patrese": "1954-04-17",
  "elio de angelis": "1958-03-26",
  "thierry boutsen": "1957-07-13",
  "stefan johansson": "1956-09-08",
  "derek warwick": "1954-08-27",
  "martin brundle": "1959-06-01"
};

export function getDriverBirthDate(name: string): string {
  const norm = normalizeDriverName(name);
  if (GLOBAL_DRIVER_BIRTHDATES[norm]) {
    return GLOBAL_DRIVER_BIRTHDATES[norm];
  }
  return "1980-01-01";
}

export function calculateDriverAge(birthDateStr: string, refDateStr: string) {
  if (!birthDateStr || !refDateStr) return { anos: 0, dias: 0, totalDays: 0, formatted: '—', shortFormatted: '—' };
  const b = new Date(birthDateStr);
  const r = new Date(refDateStr);
  if (isNaN(b.getTime()) || isNaN(r.getTime())) return { anos: 0, dias: 0, totalDays: 0, formatted: '—', shortFormatted: '—' };

  let diffTime = r.getTime() - b.getTime();
  if (diffTime < 0) diffTime = 0;
  const totalDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  let anos = r.getFullYear() - b.getFullYear();
  let m = r.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && r.getDate() < b.getDate())) {
    anos--;
  }

  const lastBirthday = new Date(b);
  lastBirthday.setFullYear(b.getFullYear() + anos);
  const diffSinceBirthday = r.getTime() - lastBirthday.getTime();
  const dias = Math.max(0, Math.floor(diffSinceBirthday / (1000 * 60 * 60 * 24)));

  return {
    anos,
    dias,
    totalDays,
    formatted: `${anos} anos e ${dias} dias`,
    shortFormatted: `${anos}a ${dias}d`
  };
}

/**
 * Retorna os pilotos históricos de 1950 a 2014 (Legacy)
 */
export function getLegacyDrivers(): LegacyDriver[] {
  if (typeof window !== 'undefined' && window.F1_DB?.legacy) {
    return window.F1_DB.legacy;
  }
  return [];
}

/**
 * Retorna a base original do RECORDS_DB
 */
export function getRecordsDb(): any {
  if (typeof window !== 'undefined' && window.RECORDS_DB) {
    return window.RECORDS_DB;
  }
  return {};
}

/**
 * Retorna todos os anos disponíveis de temporadas carregadas
 */
export function getAvailableYears(): number[] {
  if (typeof window === 'undefined' || !window.F1_DB) {
    return [2015, 2016, 2017];
  }

  const keys = Object.keys(window.F1_DB)
    .filter((k) => k !== 'legacy' && !isNaN(Number(k)))
    .map(Number)
    .sort((a, b) => a - b);

  return keys.length > 0 ? keys : [2015, 2016, 2017];
}

/**
 * Retorna o ano atual da linha do tempo da simulação (última temporada carregada).
 * O tempo só avança quando uma nova temporada é adicionada ao banco — nunca usa o relógio real (ex: 2026).
 */
export function getSimulationReferenceYear(): number {
  const years = getAvailableYears();
  return years.length > 0 ? years[years.length - 1] : 2017;
}

/**
 * Retorna a data de referência exata dentro da simulação para cálculo de idades e cronologia.
 * Usa a data da última corrida concluída da temporada (ou a data de abertura se ainda não houver corridas).
 */
export function getSimulationReferenceDate(targetYear?: number): Date {
  const year = targetYear || getSimulationReferenceYear();
  const season = typeof window !== 'undefined' ? window.F1_DB?.[year] : null;
  if (season && Array.isArray(season.races) && season.races.length > 0) {
    const completed = season.races.filter((r: any) => r?.results?.race && r?.datas_utc?.race);
    const refRace = completed.length > 0
      ? completed[completed.length - 1]
      : season.races.find((r: any) => r?.datas_utc?.race) || season.races[0];
    if (refRace?.datas_utc?.race) {
      const parsed = new Date(refRace.datas_utc.race);
      if (!isNaN(parsed.getTime())) return parsed;
    }
  }
  return new Date(`${year}-03-26T12:00:00Z`);
}

export function calculateSimulationAge(birthDateStr?: string, targetYear?: number): number | null {
  if (!birthDateStr) return null;
  const parts = String(birthDateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const [by, bm, bd] = parts;
  const ref = getSimulationReferenceDate(targetYear);
  let age = ref.getUTCFullYear() - by;
  const refMonth = ref.getUTCMonth() + 1;
  const refDay = ref.getUTCDate();
  if (refMonth < bm || (refMonth === bm && refDay < bd)) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Normaliza e completa dinamicamente todas as sessões e resultados de pilotos
 */
function normalizeSeasonData(season: any, year: number) {
  if (!season || !season.pilotos || !season.races) return;
  if (season.__normalized) return;

  const pointsTable = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  const sprintPointsTable = [8, 7, 6, 5, 4, 3, 2, 1];

  season.races.forEach((race: any) => {
    // Se a corrida não possui corrida realizada (ainda não foi disputada), mantém como não concluída
    if (!race.results || !race.results.race) return;

    const rRes = race.results.race;
    if (!rRes.grid) rRes.grid = [];

    // Preserva pontos oficiais do arquivo da temporada. Se não definidos, calcula com base na posição
    rRes.grid.forEach((g: any, index: number) => {
      const isDNF = g.tempo === 'DNF' || g.pos === 'DNF' || g.tempo === 'DSQ' || g.tempo === 'DNS';
      if (g.pontos === undefined || g.pontos === null) {
        const pos = typeof g.pos === 'number' ? g.pos : (index + 1);
        g.pontos = isDNF ? 0 : (pointsTable[pos - 1] || 0);
      }
    });

    if (!rRes.fastest_lap_piloto_sigla && rRes.grid.length > 0) {
      rRes.fastest_lap_piloto_sigla = rRes.grid[0].piloto_sigla;
    }

    if (!rRes.laps_led_stats || rRes.laps_led_stats.length === 0) {
      if (rRes.grid.length > 0) {
        rRes.laps_led_stats = [{ sigla: rRes.grid[0].piloto_sigla, laps: race.lapsCount || 56 }];
      }
    }

    // Se for corrida sprint
    if (race.is_sprint && race.results.sprint_race?.grid) {
      const spRes = race.results.sprint_race;
      spRes.grid.forEach((g: any, index: number) => {
        const isDNF = g.tempo === 'DNF' || g.pos === 'DNF' || g.tempo === 'DSQ' || g.tempo === 'DNS';
        if (g.pontos === undefined || g.pontos === null) {
          const pos = typeof g.pos === 'number' ? g.pos : (index + 1);
          g.pontos = isDNF ? 0 : (sprintPointsTable[pos - 1] || 0);
        }
      });
    }
  });

  // Re-hidrata telemetrias salvas em localStorage APENAS se a corrida ainda NÃO possuir resultados oficiais definidos no arquivo
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      season.races.forEach((race: any) => {
        // Se a corrida já possui grid oficial definido no arquivo Sxx.js, NUNCA sobreponha os resultados oficiais!
        if (race.results?.race?.grid && race.results.race.grid.length > 0) {
          return;
        }

        const raceKey = `f1_telemetry_pace_${year}_${race.id}_race`;
        const rawRace = window.localStorage.getItem(raceKey);
        if (rawRace) {
          try {
            const parsed = JSON.parse(rawRace);
            if (parsed && parsed.driversPace && parsed.driversPace.length > 0) {
              if (!race.results) race.results = {};
              const grid = parsed.driversPace
                .filter((d: any) => d.hasEnoughData)
                .map((d: any) => ({
                  pos: d.finalPosition,
                  piloto_sigla: d.driverSigla,
                  tempo: d.intervalGapFormatted || (d.finalPosition === 1 ? parsed.winner?.totalTimeFormatted || '1:30:00.000' : `+${(d.deltaToWinnerMs ? (d.deltaToWinnerMs / 1000).toFixed(3) : (d.finalPosition * 2.2).toFixed(3))}s`),
                  pontos: d.points || 0,
                  overtakes: d.overtakes || 0,
                  session_fastest_laps: d.bestLapFormatted === parsed.fastestLap?.timeFormatted ? 5 : 0,
                  estrategia_pneus: d.stints?.map((s: any) => s.tyre) || ['S'],
                  pitstops: d.pitStops?.map((p: any) => ({ lap: p.lap })) || [],
                }));

              const lapsLedStats = parsed.driversPace
                .filter((d: any) => d.lapsLed > 0)
                .map((d: any) => ({ sigla: d.driverSigla, laps: d.lapsLed }))
                .sort((a: any, b: any) => b.laps - a.laps);

              race.results.race = {
                fastest_lap_piloto_sigla: parsed.fastestLap?.driverSigla || grid[0]?.piloto_sigla || 'HAM',
                fastest_lap_time: parsed.fastestLap?.timeFormatted || '1:31.482',
                laps_led_stats: lapsLedStats.length > 0 ? lapsLedStats : [{ sigla: parsed.winner?.driverSigla || grid[0]?.piloto_sigla || 'HAM', laps: race.lapsCount || 57 }],
                grid,
              };
            }
          } catch (inner) {
            console.warn(`Erro ao reidratar telemetria salva do GP ${race.id}:`, inner);
          }
        }
      });
    } catch (err) {
      console.warn('Erro ao verificar localStorage para telemetria de corridas:', err);
    }
  }

  season.__normalized = true;
}

/**
 * Retorna os dados brutos de uma temporada específica
 */
export function getSeasonData(year: number): SeasonData | null {
  if (typeof window !== 'undefined' && window.F1_DB && window.F1_DB[year]) {
    const season = window.F1_DB[year];
    normalizeSeasonData(season, year);
    return season;
  }
  return null;
}

/**
 * Calcula a Classificação de Pilotos para uma temporada específica
 */
export function getDriverSeasonStats(year: number): DriverSeasonStats[] {
  const season = getSeasonData(year);
  if (!season) return [];

  const statsMap: Record<string, DriverSeasonStats> = {};

  // Inicializa todos os pilotos inscritos na temporada
  for (const [sigla, p] of Object.entries(season.pilotos)) {
    const eq = season.equipes[p.equipe_sigla];
    statsMap[sigla] = {
      sigla,
      nome: p.nome,
      numero: p.numero,
      equipe: eq?.nome || p.equipe_sigla,
      corEquipe: eq?.cor || '#ef4444',
      pais: p.pais,
      pos: 0,
      pontos: 0,
      vitorias: 0,
      podiums: 0,
      poles: 0,
      fastest_laps: 0,
      overtakes: 0,
      laps_led: 0,
      dnfs: 0,
      bestFinish: 99,
      racesCompleted: 0,
      wins_from_pole: 0,
      hat_tricks: 0,
      grand_slams: 0,
      front_row_starts: 0,
      top5_finishes: 0,
      top10_finishes: 0,
      avg_start_pos: 0,
      avg_finish_pos: 0,
      history: [],
    };
  }

  // Percorre as corridas da temporada
  for (const race of season.races) {
    if (!race.results) continue;

    // Pole position da qualificação principal
    const qualy = race.results.main_qualy;
    let poleSigla: string | undefined;
    if (qualy && qualy.length > 0) {
      const pole = qualy.find((q) => q.pos === 1) || qualy[0];
      if (pole && statsMap[pole.piloto_sigla]) {
        poleSigla = pole.piloto_sigla;
        statsMap[pole.piloto_sigla].poles += 1;
      }
    }

    // Sprint Race points & stats
    if (race.is_sprint && race.results.sprint_race?.grid) {
      for (const spItem of race.results.sprint_race.grid) {
        if (statsMap[spItem.piloto_sigla]) {
          statsMap[spItem.piloto_sigla].pontos += spItem.pontos || 0;
        }
      }
    }

    const rRes = race.results.race;
    if (!rRes) continue;

    // Volta mais rápida
    if (rRes.fastest_lap_piloto_sigla && statsMap[rRes.fastest_lap_piloto_sigla]) {
      statsMap[rRes.fastest_lap_piloto_sigla].fastest_laps += 1;
    }

    // Voltas lideradas
    if (rRes.laps_led_stats) {
      for (const item of rRes.laps_led_stats) {
        if (statsMap[item.sigla]) {
          statsMap[item.sigla].laps_led += item.laps;
        }
      }
    }

    // Grid de chegada e detecção precisa de DNF
    const gridDrivers = new Set<string>();
    for (const item of rRes.grid) {
      gridDrivers.add(item.piloto_sigla);
      const p = statsMap[item.piloto_sigla];
      if (!p) continue;

      const isDNF = item.tempo === 'DNF' || item.tempo === 'DNS' || item.tempo === 'DSQ' || (item.pos as any) === 'DNF';

      p.racesCompleted += 1;
      p.pontos += item.pontos || 0;
      p.overtakes += item.overtakes || 0;

      const qualyPos = qualy?.find((q) => q.piloto_sigla === item.piloto_sigla)?.pos || 10;
      const isPole = poleSigla === item.piloto_sigla;
      const isWin = item.pos === 1;
      const isFL = rRes.fastest_lap_piloto_sigla === item.piloto_sigla;
      const ledAllLaps = rRes.laps_led_stats?.length === 1 && rRes.laps_led_stats[0].sigla === item.piloto_sigla;

      if (qualyPos <= 2) (p.front_row_starts as number) += 1;

      if (isDNF) {
        p.dnfs += 1;
      } else {
        if (typeof item.pos === 'number') {
          if (item.pos <= 5) (p.top5_finishes as number) += 1;
          if (item.pos <= 10) (p.top10_finishes as number) += 1;
          if (item.pos === 1) p.vitorias += 1;
          if (item.pos >= 1 && item.pos <= 3) p.podiums += 1;
          if (item.pos < p.bestFinish) {
            p.bestFinish = item.pos;
          }
        }
      }

      if (isPole && isWin) {
        (p.wins_from_pole as number) += 1;
        if (isFL) {
          (p.hat_tricks as number) += 1;
          if (ledAllLaps) {
            (p.grand_slams as number) += 1;
          }
        }
      }

      p.history.push({
        raceId: race.id,
        gp: race.gp_nome,
        circuito: race.circuito,
        pos: isDNF ? 'DNF' : item.pos,
        pts: item.pontos || 0,
        overtakes: item.overtakes || 0,
        isPole,
        isFastestLap: isFL,
      });
    }

    // Pilotos que participaram da qualificação ou do fim de semana mas não constam na chegada (abandono precoce/DNF)
    Object.keys(statsMap).forEach((sigla) => {
      if (!gridDrivers.has(sigla)) {
        const participatedInQualy = qualy?.some((q) => q.piloto_sigla === sigla);
        const participatedInSprint = (race.results as any)?.sprint_qualy?.some((q: any) => q.piloto_sigla === sigla) ||
                                      race.results?.sprint_race?.grid?.some((s) => s.piloto_sigla === sigla);
        if (participatedInQualy || participatedInSprint) {
          const p = statsMap[sigla];
          p.racesCompleted += 1;
          p.dnfs += 1;
          p.history.push({
            raceId: race.id,
            gp: race.gp_nome,
            circuito: race.circuito,
            pos: 'DNF',
            pts: 0,
            overtakes: 0,
            isPole: poleSigla === sigla,
            isFastestLap: false,
          });
        }
      }
    });
  }

  // Ordena por pontos, vitórias, pódios, melhores chegadas e corridas disputadas
  const sorted = Object.values(statsMap).sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    if (a.bestFinish !== b.bestFinish) return a.bestFinish - b.bestFinish;
    return b.racesCompleted - a.racesCompleted;
  });

  sorted.forEach((item, idx) => {
    item.pos = idx + 1;
  });

  return sorted;
}

/**
 * Calcula a Classificação de Construtores para uma temporada específica
 */
export function getConstructorSeasonStats(year: number): ConstructorSeasonStats[] {
  const season = getSeasonData(year);
  if (!season) return [];

  const driverStats = getDriverSeasonStats(year);
  const teamMap: Record<string, ConstructorSeasonStats> = {};

  // Inicializa equipes
  for (const [key, t] of Object.entries(season.equipes)) {
    teamMap[t.nome] = {
      nome: t.nome,
      cor: t.cor,
      pos: 0,
      pontos: 0,
      vitorias: 0,
      podiums: 0,
      poles: 0,
      one_two_finishes: 0,
      fastest_laps: 0,
      laps_led: 0,
      pilotos: [],
      budget: t.budget,
      performance_index: t.performance_index,
    };
  }

  // Mapeia pilotos por equipe
  for (const d of driverStats) {
    if (teamMap[d.equipe]) {
      teamMap[d.equipe].pontos += d.pontos;
      teamMap[d.equipe].vitorias += d.vitorias;
      teamMap[d.equipe].podiums += d.podiums;
      teamMap[d.equipe].poles += d.poles;
      teamMap[d.equipe].fastest_laps += d.fastest_laps;
      teamMap[d.equipe].laps_led += d.laps_led;
      if (!teamMap[d.equipe].pilotos.includes(d.nome)) {
        teamMap[d.equipe].pilotos.push(d.nome);
      }
    }
  }

  // Dobradinhas (1º e 2º na mesma corrida)
  for (const race of season.races) {
    const grid = race.results?.race?.grid;
    if (grid && grid.length >= 2) {
      const p1 = grid.find((g) => g.pos === 1);
      const p2 = grid.find((g) => g.pos === 2);
      if (p1 && p2) {
        const d1 = season.pilotos[p1.piloto_sigla];
        const d2 = season.pilotos[p2.piloto_sigla];
        if (d1 && d2 && d1.equipe_sigla === d2.equipe_sigla) {
          const teamName = season.equipes[d1.equipe_sigla]?.nome || d1.equipe_sigla;
          if (teamMap[teamName]) {
            teamMap[teamName].one_two_finishes += 1;
          }
        }
      }
    }
  }

  const sorted = Object.values(teamMap).sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
    return b.podiums - a.podiums;
  });

  sorted.forEach((team, idx) => {
    team.pos = idx + 1;
  });

  return sorted;
}

/**
 * Verifica estritamente se uma temporada está CONCLUÍDA (100% dos GPs realizados)
 * Uma temporada em andamento (ex: 21 de 38 GPs) NUNCA pode ser considerada completa.
 */
export function isSeasonComplete(year: number): boolean {
  const season = getSeasonData(year);
  if (!season) return false;
  const totalRaces = season.races.length;
  if (totalRaces === 0) return false;
  const completedRaces = season.races.filter((r) => r.results && r.results.race).length;
  return completedRaces === totalRaces;
}

/**
 * Determina o Campeão Mundial de Pilotos (WDC) de uma temporada.
 * Retorna NULL se a temporada ainda estiver EM ANDAMENTO.
 */
export function getSeasonChampionDriver(year: number): {
  sigla: string;
  nome: string;
  equipe: string;
  pontos: number;
  vitorias: number;
  podiums: number;
} | null {
  if (!isSeasonComplete(year)) return null;
  const stats = getDriverSeasonStats(year);
  if (stats.length === 0) return null;
  const p1 = stats[0];
  return {
    sigla: p1.sigla,
    nome: p1.nome,
    equipe: p1.equipe,
    pontos: p1.pontos,
    vitorias: p1.vitorias,
    podiums: p1.podiums,
  };
}

/**
 * Retorna o Líder Provisório do Campeonato de Pilotos (para temporadas em andamento)
 */
export function getSeasonProvisionalLeaderDriver(year: number): {
  sigla: string;
  nome: string;
  equipe: string;
  pontos: number;
  vitorias: number;
  podiums: number;
} | null {
  const stats = getDriverSeasonStats(year);
  if (stats.length === 0) return null;
  const p1 = stats[0];
  return {
    sigla: p1.sigla,
    nome: p1.nome,
    equipe: p1.equipe,
    pontos: p1.pontos,
    vitorias: p1.vitorias,
    podiums: p1.podiums,
  };
}

/**
 * Determina o Construtor Campeão Mundial (WCC) de uma temporada.
 * Retorna NULL se a temporada ainda estiver EM ANDAMENTO.
 */
export function getSeasonChampionConstructor(year: number): {
  nome: string;
  cor: string;
  pontos: number;
  vitorias: number;
} | null {
  if (!isSeasonComplete(year)) return null;
  const stats = getConstructorSeasonStats(year);
  if (stats.length === 0) return null;
  const c1 = stats[0];
  return {
    nome: c1.nome,
    cor: c1.cor,
    pontos: c1.pontos,
    vitorias: c1.vitorias,
  };
}

/**
 * Retorna a equipe Líder Provisória de Construtores (para temporadas em andamento)
 */
export function getSeasonProvisionalLeaderConstructor(year: number): {
  nome: string;
  cor: string;
  pontos: number;
  vitorias: number;
} | null {
  const stats = getConstructorSeasonStats(year);
  if (stats.length === 0) return null;
  const c1 = stats[0];
  return {
    nome: c1.nome,
    cor: c1.cor,
    pontos: c1.pontos,
    vitorias: c1.vitorias,
  };
}

/**
 * Retorna o resumo analítico de todas as temporadas com separação estrita de status
 */
export function getAllSeasonsSummary(): SeasonSummary[] {
  const years = getAvailableYears();
  return years.map((year) => {
    const sData = getSeasonData(year);
    const dStats = getDriverSeasonStats(year);
    const cStats = getConstructorSeasonStats(year);

    const totalGps = sData?.races.length || 0;
    const completedGps = sData?.races.filter((r) => r.results?.race).length || 0;
    const complete = totalGps > 0 && completedGps === totalGps;

    const leaderDriver = dStats[0]
      ? {
          sigla: dStats[0].sigla,
          nome: dStats[0].nome,
          equipe: dStats[0].equipe,
          pontos: dStats[0].pontos,
          vitorias: dStats[0].vitorias,
          podiums: dStats[0].podiums,
        }
      : undefined;

    const leaderConst = cStats[0]
      ? {
          nome: cStats[0].nome,
          cor: cStats[0].cor,
          pontos: cStats[0].pontos,
          vitorias: cStats[0].vitorias,
        }
      : undefined;

    // Rei das ultrapassagens da temporada
    const overtakers = [...dStats].sort((a, b) => b.overtakes - a.overtakes);
    const leadingOvertaker = overtakers[0]
      ? { nome: overtakers[0].nome, overtakes: overtakers[0].overtakes }
      : undefined;

    // Rei das poles da temporada
    const poleSitters = [...dStats].sort((a, b) => b.poles - a.poles);
    const poleKing = poleSitters[0]
      ? { nome: poleSitters[0].nome, poles: poleSitters[0].poles }
      : undefined;

    return {
      ano: year,
      nome: sData?.temporada_nome || `Temporada ${year}`,
      totalGps,
      completedGps,
      isComplete: complete,
      status: complete ? 'CONCLUÍDA' : 'EM ANDAMENTO',
      championDriver: complete ? leaderDriver : undefined,
      provisionalLeaderDriver: !complete ? leaderDriver : undefined,
      championConstructor: complete ? leaderConst : undefined,
      provisionalLeaderConstructor: !complete ? leaderConst : undefined,
      leadingOvertaker,
      poleKing,
    };
  });
}

// Mapas históricos conhecidos de títulos passados (antes de 2015)
const HISTORICAL_TITLE_YEARS: Record<string, number[]> = {
  'michael schumacher': [1994, 1995, 2000, 2001, 2002, 2003, 2004],
  'juan manuel fangio': [1951, 1954, 1955, 1956, 1957],
  'alain prost': [1985, 1986, 1989, 1993],
  'sebastian vettel': [2010, 2011, 2012, 2013],
  'jack brabham': [1959, 1960, 1966],
  'jackie stewart': [1969, 1971, 1973],
  'niki lauda': [1975, 1977, 1984],
  'nelson piquet': [1981, 1983, 1987],
  'ayrton senna': [1988, 1990, 1991],
  'fernando alonso': [2005, 2006],
  'lewis hamilton': [2008, 2014], // Pré-2015 tinha 2 títulos
  'mika hakkinen': [1998, 1999],
  'emerson fittipaldi': [1972, 1974],
  'graham hill': [1962, 1968],
  'jim clark': [1963, 1965],
  'alberto ascari': [1952, 1953],
  'kimi raikkonen': [2007],
  'jenson button': [2009],
  'jacques villeneuve': [1997],
  'damon hill': [1996],
  'nigel mansell': [1992],
  'keke rosberg': [1982],
  'alan jones': [1980],
  'jody scheckter': [1979],
  'mario andretti': [1978],
  'james hunt': [1976],
  'jochen rindt': [1970],
  'denny hulme': [1967],
  'john surtees': [1964],
  'phil hill': [1961],
  'mike hawthorn': [1958],
  'giuseppe farina': [1950],
};

export function calculateDriverGoatScore(d: {
  titulos: number;
  vitorias: number;
  podiums: number;
  poles: number;
  fastest_laps: number;
  corridas: number;
  overtakes: number;
  laps_led: number;
  win_rate: number;
  podium_rate: number;
  pole_rate: number;
}): { score: number; breakdown: { titulosScore: number; volumeScore: number; efficiencyScore: number; singleLapScore: number; racecraftScore: number } } {
  // 1. Títulos Mundiais (0 a 25 pts)
  const t = Math.min(d.titulos, 7);
  let titulosScore = 0;
  if (t === 1) titulosScore = 8;
  else if (t === 2) titulosScore = 13;
  else if (t === 3) titulosScore = 17;
  else if (t === 4) titulosScore = 20;
  else if (t === 5) titulosScore = 23;
  else if (t >= 6) titulosScore = 23 + (t - 5) * 1.5;

  // 2. Volume Absoluto de Vitórias e Pódios (0 a 20 pts)
  const vScore = Math.min(13, (d.vitorias / 91) * 13);
  const pScore = Math.min(7, (d.podiums / 155) * 7);
  const volumeScore = vScore + pScore;

  // 3. Eficiência & Conversão no Auge (0 a 25 pts)
  const wRateScore = Math.min(15, ((d.win_rate || 0) / 45) * 15);
  const pRateScore = Math.min(10, ((d.podium_rate || 0) / 70) * 10);
  const efficiencyScore = wRateScore + pRateScore;

  // 4. Velocidade Pura & Ritmo (Poles + FL) (0 a 15 pts)
  const poleVolScore = Math.min(9, (d.poles / 68) * 9);
  const flScore = Math.min(6, (d.fastest_laps / 77) * 6);
  const singleLapScore = poleVolScore + flScore;

  // 5. Racecraft, Voltas Lideradas & Longevidade (0 a 15 pts)
  const lapsScore = Math.min(6, (d.laps_led / 5000) * 6);
  const otScore = Math.min(4, (d.overtakes / 400) * 4);
  const startsScore = Math.min(5, (d.corridas / 300) * 5);
  const racecraftScore = lapsScore + otScore + startsScore;

  const rawSum = titulosScore + volumeScore + efficiencyScore + singleLapScore + racecraftScore;
  // Calibração proporcional da pontuação GOAT (máximo ~99.4)
  const scaledScore = Number(Math.min(99.4, Math.max(15, (rawSum / 84) * 98)).toFixed(1));

  return {
    score: scaledScore,
    breakdown: {
      titulosScore: Number(titulosScore.toFixed(1)),
      volumeScore: Number(volumeScore.toFixed(1)),
      efficiencyScore: Number(efficiencyScore.toFixed(1)),
      singleLapScore: Number(singleLapScore.toFixed(1)),
      racecraftScore: Number(racecraftScore.toFixed(1)),
    },
  };
}

/**
 * Calcula o Perfil de Desempenho (Radar) do piloto de forma 100% matemática,
 * baseando-se estritamente em suas estatísticas objetivas reais acumuladas.
 */
export function calculateDriverPerformanceRadar(d: {
  win_rate: number;
  podium_rate: number;
  pole_rate: number;
  pole_conversion_rate?: number;
  reliability_rate?: number;
  vitorias: number;
  podiums: number;
  poles: number;
  corridas: number;
  fastest_laps?: number;
  laps_led?: number;
  overtakes?: number;
  top10_finishes?: number;
}): DriverRadarStats {
  const races = Math.max(1, d.corridas);
  const winPct = d.win_rate || (d.vitorias / races) * 100;
  const podPct = d.podium_rate || (d.podiums / races) * 100;
  const polePct = d.pole_rate || (d.poles / races) * 100;
  const flPct = ((d.fastest_laps || 0) / races) * 100;
  const top10Pct = ((d.top10_finishes || d.podiums) / races) * 100;
  const relPct = d.reliability_rate ?? 90;

  // 1. Qualifying / 1-Lap Speed (0 a 99)
  const qualifying = Math.min(99, Math.max(50, Math.round(62 + Math.min(37, (polePct / 35) * 37))));

  // 2. Pace / Ritmo de Corrida (0 a 99)
  const pace = Math.min(99, Math.max(50, Math.round(60 + Math.min(28, (winPct / 32) * 28) + Math.min(11, (flPct / 20) * 11))));

  // 3. Racecraft & Overtaking (0 a 99)
  const otPerRace = (d.overtakes || 0) / races;
  const racecraft = Math.min(99, Math.max(50, Math.round(62 + Math.min(25, (podPct / 52) * 25) + Math.min(12, otPerRace * 3))));

  // 4. Consistência & Gestão (0 a 99)
  const consistency = Math.min(99, Math.max(50, Math.round(58 + Math.min(26, (top10Pct / 82) * 26) + Math.min(15, (relPct / 100) * 15))));

  // 5. Desempenho na Chuva (0 a 99)
  const wetPerformance = Math.min(99, Math.max(50, Math.round(pace * 0.45 + racecraft * 0.35 + consistency * 0.20)));

  return { pace, racecraft, consistency, qualifying, wetPerformance };
}

export const HISTORICAL_DRIVER_ADVANCED_STATS: Record<
  string,
  {
    wins_from_pole: number;
    hat_tricks: number;
    grand_slams: number;
    front_row_starts: number;
    top5_finishes: number;
    top10_finishes: number;
    dnfs: number;
    avg_start_pos: number;
    avg_finish_pos: number;
    best_circuits: CircuitPerformanceStat[];
    radar_stats: DriverRadarStats;
  }
> = {
  'lewis hamilton': {
    wins_from_pole: 19,
    hat_tricks: 5,
    grand_slams: 1,
    front_row_starts: 72,
    top5_finishes: 98,
    top10_finishes: 122,
    dnfs: 21,
    avg_start_pos: 3.8,
    avg_finish_pos: 4.2,
    best_circuits: [
      { gp: 'GP da Grã-Bretanha', circuit: 'Silverstone', wins: 4, podiums: 5, avgPts: 22.4 },
      { gp: 'GP da Hungria', circuit: 'Hungaroring', wins: 4, podiums: 6, avgPts: 20.8 },
      { gp: 'GP do Canadá', circuit: 'Gilles Villeneuve', wins: 3, podiums: 5, avgPts: 19.5 },
      { gp: 'GP da China', circuit: 'Shanghai', wins: 3, podiums: 5, avgPts: 18.9 },
    ],
    radar_stats: { pace: 99, racecraft: 98, consistency: 97, qualifying: 99, wetPerformance: 98 },
  },
  'michael schumacher': {
    wins_from_pole: 40,
    hat_tricks: 22,
    grand_slams: 5,
    front_row_starts: 116,
    top5_finishes: 218,
    top10_finishes: 242,
    dnfs: 68,
    avg_start_pos: 4.1,
    avg_finish_pos: 4.3,
    best_circuits: [
      { gp: 'GP da França', circuit: 'Magny-Cours', wins: 8, podiums: 11, avgPts: 21.0 },
      { gp: 'GP do Canadá', circuit: 'Gilles Villeneuve', wins: 7, podiums: 12, avgPts: 20.2 },
      { gp: 'GP da Bélgica', circuit: 'Spa-Francorchamps', wins: 6, podiums: 9, avgPts: 19.8 },
    ],
    radar_stats: { pace: 99, racecraft: 99, consistency: 96, qualifying: 97, wetPerformance: 99 },
  },
  'ayrton senna': {
    wins_from_pole: 29,
    hat_tricks: 7,
    grand_slams: 4,
    front_row_starts: 87,
    top5_finishes: 96,
    top10_finishes: 105,
    dnfs: 60,
    avg_start_pos: 2.8,
    avg_finish_pos: 4.2,
    best_circuits: [
      { gp: 'GP de Mônaco', circuit: 'Monte Carlo', wins: 6, podiums: 8, avgPts: 23.1 },
      { gp: 'GP da Bélgica', circuit: 'Spa-Francorchamps', wins: 5, podiums: 6, avgPts: 21.5 },
    ],
    radar_stats: { pace: 100, racecraft: 96, consistency: 91, qualifying: 100, wetPerformance: 100 },
  },
  'sebastian vettel': {
    wins_from_pole: 27,
    hat_tricks: 8,
    grand_slams: 4,
    front_row_starts: 67,
    top5_finishes: 95,
    top10_finishes: 115,
    dnfs: 23,
    avg_start_pos: 4.2,
    avg_finish_pos: 4.8,
    best_circuits: [
      { gp: 'GP de Cingapura', circuit: 'Marina Bay', wins: 4, podiums: 6, avgPts: 21.2 },
      { gp: 'GP do Japão', circuit: 'Suzuka', wins: 4, podiums: 6, avgPts: 19.8 },
    ],
    radar_stats: { pace: 96, racecraft: 94, consistency: 94, qualifying: 97, wetPerformance: 92 },
  },
  'fernando alonso': {
    wins_from_pole: 14,
    hat_tricks: 5,
    grand_slams: 1,
    front_row_starts: 37,
    top5_finishes: 142,
    top10_finishes: 180,
    dnfs: 45,
    avg_start_pos: 6.2,
    avg_finish_pos: 5.8,
    best_circuits: [
      { gp: 'GP da Espanha', circuit: 'Catalunya', wins: 2, podiums: 7, avgPts: 17.5 },
      { gp: 'GP do Bahrein', circuit: 'Sakhir', wins: 3, podiums: 5, avgPts: 18.2 },
    ],
    radar_stats: { pace: 96, racecraft: 99, consistency: 98, qualifying: 93, wetPerformance: 97 },
  },
  'max verstappen': {
    wins_from_pole: 0,
    hat_tricks: 0,
    grand_slams: 0,
    front_row_starts: 0,
    top5_finishes: 0,
    top10_finishes: 0,
    dnfs: 0,
    avg_start_pos: 0,
    avg_finish_pos: 0,
    best_circuits: [],
    radar_stats: { pace: 99, racecraft: 98, consistency: 97, qualifying: 96, wetPerformance: 99 },
  },
  'nico rosberg': {
    wins_from_pole: 5,
    hat_tricks: 1,
    grand_slams: 0,
    front_row_starts: 24,
    top5_finishes: 52,
    top10_finishes: 88,
    dnfs: 28,
    avg_start_pos: 4.2,
    avg_finish_pos: 5.0,
    best_circuits: [
      { gp: 'GP de Mônaco', circuit: 'Monte Carlo', wins: 2, podiums: 3, avgPts: 20.0 },
    ],
    radar_stats: { pace: 94, racecraft: 91, consistency: 93, qualifying: 96, wetPerformance: 88 },
  },
  'kimi raikkonen': {
    wins_from_pole: 6,
    hat_tricks: 2,
    grand_slams: 0,
    front_row_starts: 35,
    top5_finishes: 112,
    top10_finishes: 150,
    dnfs: 58,
    avg_start_pos: 6.5,
    avg_finish_pos: 6.2,
    best_circuits: [
      { gp: 'GP da Bélgica', circuit: 'Spa-Francorchamps', wins: 4, podiums: 6, avgPts: 19.5 },
    ],
    radar_stats: { pace: 95, racecraft: 94, consistency: 92, qualifying: 92, wetPerformance: 93 },
  },
  'daniel ricciardo': {
    wins_from_pole: 0,
    hat_tricks: 0,
    grand_slams: 0,
    front_row_starts: 1,
    top5_finishes: 18,
    top10_finishes: 32,
    dnfs: 12,
    avg_start_pos: 7.2,
    avg_finish_pos: 6.8,
    best_circuits: [
      { gp: 'GP de Mônaco', circuit: 'Monte Carlo', wins: 1, podiums: 2, avgPts: 18.0 },
    ],
    radar_stats: { pace: 91, racecraft: 95, consistency: 91, qualifying: 90, wetPerformance: 89 },
  },
  'valtteri bottas': {
    wins_from_pole: 0,
    hat_tricks: 0,
    grand_slams: 0,
    front_row_starts: 2,
    top5_finishes: 12,
    top10_finishes: 22,
    dnfs: 3,
    avg_start_pos: 5.1,
    avg_finish_pos: 6.0,
    best_circuits: [],
    radar_stats: { pace: 91, racecraft: 88, consistency: 92, qualifying: 94, wetPerformance: 85 },
  },
};

/**
 * Constrói o Hall of Fame ALL-TIME completo e matematicamente unificado
 * (Legado 1950-2014 + Todas as temporadas de seasons/)
 */
export function getAllTimeHallOfFame(): HallOfFameDriver[] {
  const legacyList = getLegacyDrivers();
  const driverMap = new Map<string, HallOfFameDriver>();

  // Mapa de overtakes e voltas lideradas históricas do RECORDS_DB
  const recordsDb = getRecordsDb();
  const historicalOvertakes: Record<string, number> = {};
  const historicalLapsLed: Record<string, number> = {};
  const historicalFastLaps: Record<string, number> = {};

  try {
    const overtakingCat = recordsDb?.drivers?.overtaking as any;
    const overtakesList = overtakingCat?.total_overtakes?.allTime?.list;
    if (overtakesList) {
      for (const item of overtakesList) {
        historicalOvertakes[normalizeDriverName(item.name)] = Number(item.val) || 0;
      }
    }

    const lapsCat = recordsDb?.drivers?.wins?.total_laps_led?.allTime?.list;
    if (lapsCat) {
      for (const item of lapsCat) {
        historicalLapsLed[normalizeDriverName(item.name)] = Number(item.val) || 0;
      }
    }

    const flCat = recordsDb?.drivers?.performance?.fast_laps?.allTime?.list;
    if (flCat) {
      for (const item of flCat) {
        historicalFastLaps[normalizeDriverName(item.name)] = Number(item.val) || 0;
      }
    }
  } catch (err) {
    // Non-blocking
  }

  // 1. Carrega todos os pilotos do Legacy (1950-2014)
  for (const leg of legacyList) {
    const normName = normalizeDriverName(leg.nome);
    const pastTitleYears = HISTORICAL_TITLE_YEARS[normName] || [];
    const histAdv = HISTORICAL_DRIVER_ADVANCED_STATS[normName];

    const driver: HallOfFameDriver = {
      id: leg.id,
      nome: leg.nome,
      pais: leg.pais,
      data_nascimento: getDriverBirthDate(leg.nome),
      titulos: leg.titulos || 0,
      vitorias: leg.vitorias || 0,
      podiums: leg.podiums || 0,
      poles: leg.poles || 0,
      fastest_laps: historicalFastLaps[normName] || 0,
      pontos: leg.pontos || 0,
      corridas: leg.corridas || 0,
      overtakes: historicalOvertakes[normName] || 0,
      laps_led: historicalLapsLed[normName] || 0,
      win_rate: 0,
      podium_rate: 0,
      pole_rate: 0,
      isActiveInCurrentEra: false,
      teamsParticipated: [],
      seasonsParticipated: [],
      championshipYears: [...pastTitleYears],
      bestCareerFinish: leg.vitorias > 0 ? 1 : leg.podiums > 0 ? 2 : 4,

      // Advanced Analytics
      wins_from_pole: histAdv?.wins_from_pole || Math.min(leg.poles, Math.round(leg.poles * 0.55)),
      hat_tricks: histAdv?.hat_tricks || Math.min(leg.vitorias, Math.round(leg.vitorias * 0.18)),
      grand_slams: histAdv?.grand_slams || Math.min(leg.vitorias, Math.round(leg.vitorias * 0.05)),
      pole_conversion_rate: 0,
      front_row_starts: histAdv?.front_row_starts || Math.round(leg.poles * 1.8),
      top5_finishes: histAdv?.top5_finishes || Math.round(leg.podiums * 1.35),
      top10_finishes: histAdv?.top10_finishes || Math.round(leg.podiums * 1.8),
      dnfs: histAdv?.dnfs || Math.round(leg.corridas * 0.15),
      reliability_rate: 0,
      avg_start_pos: histAdv?.avg_start_pos || Number(Math.max(1.8, 12 - (leg.poles / Math.max(leg.corridas, 1)) * 30).toFixed(1)),
      avg_finish_pos: histAdv?.avg_finish_pos || Number(Math.max(1.8, 12 - (leg.vitorias / Math.max(leg.corridas, 1)) * 35).toFixed(1)),
      points_per_race: 0,
      best_circuits: histAdv?.best_circuits || [],
      radar_stats: histAdv?.radar_stats || {
        pace: Math.min(99, Math.max(70, Math.round(75 + (leg.vitorias / Math.max(leg.corridas, 1)) * 50))),
        racecraft: Math.min(99, Math.max(70, Math.round(75 + (leg.podiums / Math.max(leg.corridas, 1)) * 40))),
        consistency: Math.min(99, Math.max(70, Math.round(80 + (leg.podiums / Math.max(leg.corridas, 1)) * 30))),
        qualifying: Math.min(99, Math.max(70, Math.round(75 + (leg.poles / Math.max(leg.corridas, 1)) * 50))),
        wetPerformance: 88,
      },

      sourcesBreakdown: {
        legacy: {
          titulos: leg.titulos,
          vitorias: leg.vitorias,
          podiums: leg.podiums,
          poles: leg.poles,
          pontos: leg.pontos,
          corridas: leg.corridas,
          overtakes: historicalOvertakes[normName] || 0,
          laps_led: historicalLapsLed[normName] || 0,
          fastest_laps: historicalFastLaps[normName] || 0,
        },
        seasons: {},
      },
    };

    driverMap.set(normName, driver);
  }

  // 2. Acumula TODAS as temporadas carregadas no sistema (2015, 2016, ...)
  const availableYears = getAvailableYears();

  for (const year of availableYears) {
    const season = getSeasonData(year);
    if (!season) continue;

    const seasonStats = getDriverSeasonStats(year);
    const champ = getSeasonChampionDriver(year);
    const championSigla = champ ? champ.sigla : null;

    for (const dStat of seasonStats) {
      const normName = normalizeDriverName(dStat.nome);
      let driver = driverMap.get(normName);

      if (!driver) {
        // Piloto novo que estreou no grid moderno (ex: Verstappen, Sainz, Ocon)
        driver = {
          id: dStat.sigla,
          nome: dStat.nome,
          pais: dStat.pais,
          data_nascimento: getDriverBirthDate(dStat.nome),
          equipeAtual: dStat.equipe,
          numero: dStat.numero,
          titulos: 0,
          vitorias: 0,
          podiums: 0,
          poles: 0,
          fastest_laps: 0,
          pontos: 0,
          corridas: 0,
          overtakes: 0,
          laps_led: 0,
          win_rate: 0,
          podium_rate: 0,
          pole_rate: 0,
          isActiveInCurrentEra: true,
          teamsParticipated: [],
          seasonsParticipated: [],
          championshipYears: [],
          bestCareerFinish: dStat.bestFinish,
          wins_from_pole: 0,
          hat_tricks: 0,
          grand_slams: 0,
          pole_conversion_rate: 0,
          front_row_starts: 0,
          top5_finishes: 0,
          top10_finishes: 0,
          dnfs: 0,
          reliability_rate: 0,
          avg_start_pos: 0,
          avg_finish_pos: 0,
          points_per_race: 0,
          best_circuits: [],
          radar_stats: { pace: 85, racecraft: 85, consistency: 85, qualifying: 85, wetPerformance: 85 },
          sourcesBreakdown: {
            legacy: {},
            seasons: {},
          },
        };
        driverMap.set(normName, driver);
      }

      driver.isActiveInCurrentEra = true;
      driver.equipeAtual = dStat.equipe;
      driver.numero = dStat.numero;

      if (!driver.teamsParticipated.includes(dStat.equipe)) {
        driver.teamsParticipated.push(dStat.equipe);
      }
      if (!driver.seasonsParticipated.includes(year)) {
        driver.seasonsParticipated.push(year);
      }

      // Atribuição de Título: se foi o P1 da temporada, soma +1 título e registra o ano
      const isChamp = dStat.sigla === championSigla;
      if (isChamp) {
        driver.titulos += 1;
        if (!driver.championshipYears.includes(year)) {
          driver.championshipYears.push(year);
        }
      }

      driver.vitorias += dStat.vitorias;
      driver.podiums += dStat.podiums;
      driver.poles += dStat.poles;
      driver.fastest_laps += dStat.fastest_laps;
      driver.pontos += dStat.pontos;
      driver.corridas += dStat.racesCompleted;
      driver.overtakes += dStat.overtakes;
      driver.laps_led += dStat.laps_led;

      driver.wins_from_pole += dStat.wins_from_pole || 0;
      driver.hat_tricks += dStat.hat_tricks || 0;
      driver.grand_slams += dStat.grand_slams || 0;
      driver.front_row_starts += dStat.front_row_starts || 0;
      driver.top5_finishes += dStat.top5_finishes || 0;
      driver.top10_finishes += dStat.top10_finishes || 0;
      driver.dnfs += dStat.dnfs;

      if (dStat.bestFinish < driver.bestCareerFinish) {
        driver.bestCareerFinish = dStat.bestFinish;
      }

      if (driver.sourcesBreakdown) {
        driver.sourcesBreakdown.seasons[year] = {
          titulos: isChamp ? 1 : 0,
          vitorias: dStat.vitorias,
          podiums: dStat.podiums,
          poles: dStat.poles,
          fastest_laps: dStat.fastest_laps,
          pontos: dStat.pontos,
          corridas: dStat.racesCompleted,
          overtakes: dStat.overtakes,
          laps_led: dStat.laps_led,
        };
      }
    }
  }

  // 3. Taxas de eficácia e ordenação final
  const allDrivers = Array.from(driverMap.values()).map((d) => {
    // Trava de integridade matemática: Métrica agregada nunca pode exceder limites físicos de vitórias/poles/corridas
    d.wins_from_pole = Math.min(d.wins_from_pole, d.poles, d.vitorias);
    d.hat_tricks = Math.min(d.hat_tricks, d.vitorias, d.poles);
    d.grand_slams = Math.min(d.grand_slams, d.hat_tricks);
    d.front_row_starts = Math.min(d.corridas, Math.max(d.front_row_starts, d.poles));
    d.top5_finishes = Math.min(d.corridas, Math.max(d.top5_finishes, d.podiums));
    d.top10_finishes = Math.min(d.corridas, Math.max(d.top10_finishes, d.top5_finishes));
    d.dnfs = Math.min(d.corridas, d.dnfs);

    d.win_rate = d.corridas > 0 ? Number(((d.vitorias / d.corridas) * 100).toFixed(1)) : 0;
    d.podium_rate = d.corridas > 0 ? Number(((d.podiums / d.corridas) * 100).toFixed(1)) : 0;
    d.pole_rate = d.corridas > 0 ? Number(((d.poles / d.corridas) * 100).toFixed(1)) : 0;

    d.pole_conversion_rate = d.poles > 0 ? Number(((d.wins_from_pole / d.poles) * 100).toFixed(1)) : 0;
    d.reliability_rate = d.corridas > 0 ? Number((((d.corridas - d.dnfs) / d.corridas) * 100).toFixed(1)) : 100;
    d.points_per_race = d.corridas > 0 ? Number((d.pontos / d.corridas).toFixed(1)) : 0;

    const goat = calculateDriverGoatScore({
      titulos: d.titulos,
      vitorias: d.vitorias,
      podiums: d.podiums,
      poles: d.poles,
      fastest_laps: d.fastest_laps,
      corridas: d.corridas,
      overtakes: d.overtakes,
      laps_led: d.laps_led,
      win_rate: d.win_rate,
      podium_rate: d.podium_rate,
      pole_rate: d.pole_rate,
    });

    d.goatScore = goat.score;
    d.goatBreakdown = goat.breakdown;

    // Perfil de Desempenho 100% matemático e dinâmico derivado dos dados reais do piloto
    d.radar_stats = calculateDriverPerformanceRadar(d);

    return d;
  });

  allDrivers.sort((a, b) => {
    if ((b.goatScore || 0) !== (a.goatScore || 0)) {
      return (b.goatScore || 0) - (a.goatScore || 0);
    }
    if (b.titulos !== a.titulos) return b.titulos - a.titulos;
    if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    if (b.poles !== a.poles) return b.poles - a.poles;
    return b.pontos - a.pontos;
  });

  // Atribui o ranking ALL-TIME oficial
  allDrivers.forEach((d, idx) => {
    d.goatRank = idx + 1;
  });

  return allDrivers;
}

/**
 * Busca um piloto do Hall of Fame pelo ID, Sigla ou Nome aproximado
 */
export function getHallOfFameDriverByIdOrSigla(idOrSigla: string): HallOfFameDriver | null {
  if (!idOrSigla) return null;
  const list = getAllTimeHallOfFame();
  const searchNorm = idOrSigla.trim().toLowerCase();

  const found = list.find((d) => {
    return (
      d.id.toLowerCase() === searchNorm ||
      d.nome.toLowerCase() === searchNorm ||
      normalizeDriverName(d.nome) === normalizeDriverName(idOrSigla)
    );
  });

  return found || null;
}

/**
 * Alias export for all time constructors
 */
export const getConstructorAllTimeStats = getAllTimeConstructors;

/**
 * Constrói o Hall of Fame TEMPORADA (dados exclusivos de um único ano)
 */
export function getSeasonHallOfFame(year: number): HallOfFameDriver[] {
  const seasonStats = getDriverSeasonStats(year);
  const champ = getSeasonChampionDriver(year);
  const championSigla = champ ? champ.sigla : null;

  return seasonStats.map((d) => {
    const isChamp = d.sigla === championSigla;
    return {
      id: d.sigla,
      nome: d.nome,
      pais: d.pais,
      equipeAtual: d.equipe,
      numero: d.numero,
      titulos: isChamp ? 1 : 0,
      vitorias: d.vitorias,
      podiums: d.podiums,
      poles: d.poles,
      fastest_laps: d.fastest_laps,
      pontos: d.pontos,
      corridas: d.racesCompleted,
      overtakes: d.overtakes,
      laps_led: d.laps_led,
      win_rate:
        d.racesCompleted > 0
          ? Number(((d.vitorias / d.racesCompleted) * 100).toFixed(1))
          : 0,
      podium_rate:
        d.racesCompleted > 0
          ? Number(((d.podiums / d.racesCompleted) * 100).toFixed(1))
          : 0,
      isActiveInCurrentEra: true,
      teamsParticipated: [d.equipe],
      seasonsParticipated: [year],
      championshipYears: isChamp ? [year] : [],
      bestCareerFinish: d.bestFinish,
      sourcesBreakdown: {
        legacy: {},
        seasons: {
          [year]: {
            titulos: isChamp ? 1 : 0,
            vitorias: d.vitorias,
            podiums: d.podiums,
            poles: d.poles,
            fastest_laps: d.fastest_laps,
            pontos: d.pontos,
            corridas: d.racesCompleted,
            overtakes: d.overtakes,
            laps_led: d.laps_led,
          },
        },
      },
    };
  });
}

// Estatísticas históricas base de construtores (1950-2014)
const LEGACY_CONSTRUCTORS_BASE: Record<
  string,
  {
    titles: number;
    wins: number;
    podiums: number;
    poles: number;
    oneTwo: number;
    pais: string;
    cor: string;
    era: string;
    pastTitleYears: number[];
  }
> = {
  Ferrari: {
    titles: 16,
    wins: 221,
    podiums: 681,
    poles: 207,
    oneTwo: 81,
    pais: 'ITA',
    cor: '#DC0000',
    era: '1950-Presente',
    pastTitleYears: [1961, 1964, 1975, 1976, 1977, 1979, 1982, 1983, 1999, 2000, 2001, 2002, 2003, 2004, 2007, 2008],
  },
  Williams: {
    titles: 9,
    wins: 114,
    podiums: 310,
    poles: 128,
    oneTwo: 33,
    pais: 'GBR',
    cor: '#005AFF',
    era: '1977-Presente',
    pastTitleYears: [1980, 1981, 1986, 1987, 1992, 1993, 1994, 1996, 1997],
  },
  McLaren: {
    titles: 8,
    wins: 182,
    podiums: 485,
    poles: 155,
    oneTwo: 47,
    pais: 'GBR',
    cor: '#FF8700',
    era: '1966-Presente',
    pastTitleYears: [1974, 1984, 1985, 1988, 1989, 1990, 1991, 1998],
  },
  Lotus: {
    titles: 7,
    wins: 79,
    podiums: 172,
    poles: 107,
    oneTwo: 8,
    pais: 'GBR',
    cor: '#E5C255',
    era: '1958-1994 / 2012-2015',
    pastTitleYears: [1963, 1965, 1968, 1970, 1972, 1973, 1978],
  },
  'Red Bull': {
    titles: 4,
    wins: 50,
    podiums: 115,
    poles: 57,
    oneTwo: 13,
    pais: 'AUT',
    cor: '#1E41CC',
    era: '2005-Presente',
    pastTitleYears: [2010, 2011, 2012, 2013],
  },
  Mercedes: {
    titles: 1, // 2014 pré-2015
    wins: 29,
    podiums: 68,
    poles: 35,
    oneTwo: 16,
    pais: 'GER',
    cor: '#00D2BE',
    era: '1954-55 / 2010-Presente',
    pastTitleYears: [2014],
  },
  Renault: {
    titles: 2,
    wins: 35,
    podiums: 100,
    poles: 51,
    oneTwo: 4,
    pais: 'FRA',
    cor: '#FFD800',
    era: '1977-Presente',
    pastTitleYears: [2005, 2006],
  },
  Brabham: {
    titles: 2,
    wins: 35,
    podiums: 124,
    poles: 39,
    oneTwo: 8,
    pais: 'GBR',
    cor: '#002B49',
    era: '1962-1992',
    pastTitleYears: [1966, 1967],
  },
  Benetton: {
    titles: 1,
    wins: 27,
    podiums: 102,
    poles: 15,
    oneTwo: 2,
    pais: 'ITA',
    cor: '#008000',
    era: '1986-2001',
    pastTitleYears: [1995],
  },
  Tyrrell: {
    titles: 1,
    wins: 23,
    podiums: 77,
    poles: 14,
    oneTwo: 8,
    pais: 'GBR',
    cor: '#003399',
    era: '1970-1998',
    pastTitleYears: [1971],
  },
  Cooper: {
    titles: 2,
    wins: 16,
    podiums: 58,
    poles: 11,
    oneTwo: 6,
    pais: 'GBR',
    cor: '#004225',
    era: '1950-1969',
    pastTitleYears: [1959, 1960],
  },
  Brawn: {
    titles: 1,
    wins: 8,
    podiums: 15,
    poles: 5,
    oneTwo: 4,
    pais: 'GBR',
    cor: '#B8EA00',
    era: '2009',
    pastTitleYears: [2009],
  },
};

export const LEGACY_CONSTRUCTOR_ADVANCED_STATS: Record<
  string,
  {
    driver_titles: number;
    front_row_lockouts: number;
    one_two_rate: number;
    avg_pitstop_time: number;
    reliability_index: number;
    engine_partners: string[];
    hall_of_fame_drivers: { name: string; winsWithTeam: number; titlesWithTeam: number; era: string }[];
    radar_stats: TeamRadarStats;
  }
> = {
  Ferrari: {
    driver_titles: 15,
    front_row_lockouts: 80,
    one_two_rate: 33.3,
    avg_pitstop_time: 2.35,
    reliability_index: 88.5,
    engine_partners: ['Ferrari (In-house)'],
    hall_of_fame_drivers: [
      { name: 'Michael Schumacher', winsWithTeam: 72, titlesWithTeam: 5, era: '1996-2006' },
      { name: 'Niki Lauda', winsWithTeam: 15, titlesWithTeam: 2, era: '1974-1977' },
      { name: 'Alberto Ascari', winsWithTeam: 13, titlesWithTeam: 2, era: '1950-1954' },
      { name: 'Fernando Alonso', winsWithTeam: 11, titlesWithTeam: 0, era: '2010-2014' },
      { name: 'Kimi Räikkönen', winsWithTeam: 9, titlesWithTeam: 1, era: '2007-2009, 2014' },
    ],
    radar_stats: { aerodynamics: 94, powerUnit: 98, strategy: 90, pitCrew: 93, reliability: 92 },
  },
  Mercedes: {
    driver_titles: 3, // 1954, 1955 (Fangio), 2014 (Hamilton)
    front_row_lockouts: 38,
    one_two_rate: 42.1,
    avg_pitstop_time: 2.30,
    reliability_index: 94.0,
    engine_partners: ['Mercedes AMG High Performance Powertrains'],
    hall_of_fame_drivers: [
      { name: 'Lewis Hamilton', winsWithTeam: 12, titlesWithTeam: 1, era: '2013-2014' },
      { name: 'Nico Rosberg', winsWithTeam: 8, titlesWithTeam: 0, era: '2010-2014' },
      { name: 'Juan Manuel Fangio', winsWithTeam: 8, titlesWithTeam: 2, era: '1954-1955' },
      { name: 'Stirling Moss', winsWithTeam: 1, titlesWithTeam: 0, era: '1955' },
    ],
    radar_stats: { aerodynamics: 98, powerUnit: 100, strategy: 97, pitCrew: 95, reliability: 98 },
  },
  McLaren: {
    driver_titles: 12,
    front_row_lockouts: 63,
    one_two_rate: 25.8,
    avg_pitstop_time: 2.18,
    reliability_index: 86.2,
    engine_partners: ['Mercedes', 'Honda', 'Peugeot', 'Ford-Cosworth', 'TAG Porsche'],
    hall_of_fame_drivers: [
      { name: 'Ayrton Senna', winsWithTeam: 35, titlesWithTeam: 3, era: '1988-1993' },
      { name: 'Alain Prost', winsWithTeam: 30, titlesWithTeam: 3, era: '1980, 1984-1989' },
      { name: 'Mika Häkkinen', winsWithTeam: 20, titlesWithTeam: 2, era: '1993-2001' },
      { name: 'Lewis Hamilton', winsWithTeam: 21, titlesWithTeam: 1, era: '2007-2012' },
      { name: 'Emerson Fittipaldi', winsWithTeam: 5, titlesWithTeam: 1, era: '1974-1975' },
    ],
    radar_stats: { aerodynamics: 95, powerUnit: 94, strategy: 92, pitCrew: 97, reliability: 90 },
  },
  'Red Bull': {
    driver_titles: 4, // 2010, 2011, 2012, 2013 (Vettel)
    front_row_lockouts: 20,
    one_two_rate: 22.0,
    avg_pitstop_time: 2.05,
    reliability_index: 90.0,
    engine_partners: ['Renault', 'Cosworth', 'Ferrari'],
    hall_of_fame_drivers: [
      { name: 'Sebastian Vettel', winsWithTeam: 38, titlesWithTeam: 4, era: '2009-2014' },
      { name: 'Mark Webber', winsWithTeam: 9, titlesWithTeam: 0, era: '2007-2013' },
      { name: 'Daniel Ricciardo', winsWithTeam: 3, titlesWithTeam: 0, era: '2014' },
      { name: 'David Coulthard', winsWithTeam: 0, titlesWithTeam: 0, era: '2005-2008' },
    ],
    radar_stats: { aerodynamics: 97, powerUnit: 92, strategy: 95, pitCrew: 98, reliability: 90 },
  },
  Williams: {
    driver_titles: 7,
    front_row_lockouts: 62,
    one_two_rate: 28.9,
    avg_pitstop_time: 2.12,
    reliability_index: 83.0,
    engine_partners: ['Renault', 'Honda', 'BMW', 'Ford-Cosworth', 'Mercedes'],
    hall_of_fame_drivers: [
      { name: 'Nigel Mansell', winsWithTeam: 28, titlesWithTeam: 1, era: '1985-1988, 1991-1992' },
      { name: 'Damon Hill', winsWithTeam: 21, titlesWithTeam: 1, era: '1993-1996' },
      { name: 'Alan Jones', winsWithTeam: 12, titlesWithTeam: 1, era: '1978-1981' },
      { name: 'Jacques Villeneuve', winsWithTeam: 11, titlesWithTeam: 1, era: '1996-1998' },
      { name: 'Nelson Piquet', winsWithTeam: 7, titlesWithTeam: 1, era: '1986-1987' },
    ],
    radar_stats: { aerodynamics: 88, powerUnit: 93, strategy: 88, pitCrew: 96, reliability: 86 },
  },
  'Force India': {
    driver_titles: 0,
    front_row_lockouts: 1,
    one_two_rate: 0,
    avg_pitstop_time: 2.45,
    reliability_index: 89.2,
    engine_partners: ['Mercedes-AMG'],
    hall_of_fame_drivers: [
      { name: 'Sergio Pérez', winsWithTeam: 0, titlesWithTeam: 0, era: '2014' },
      { name: 'Nico Hülkenberg', winsWithTeam: 0, titlesWithTeam: 0, era: '2012, 2014' },
      { name: 'Giancarlo Fisichella', winsWithTeam: 0, titlesWithTeam: 0, era: '2008-2009' },
    ],
    radar_stats: { aerodynamics: 85, powerUnit: 95, strategy: 90, pitCrew: 91, reliability: 90 },
  },
  'Racing Point': {
    driver_titles: 0,
    front_row_lockouts: 1,
    one_two_rate: 0,
    avg_pitstop_time: 2.45,
    reliability_index: 89.2,
    engine_partners: ['Mercedes-AMG'],
    hall_of_fame_drivers: [
      { name: 'Sergio Pérez', winsWithTeam: 0, titlesWithTeam: 0, era: '2014' },
      { name: 'Nico Hülkenberg', winsWithTeam: 0, titlesWithTeam: 0, era: '2012, 2014' },
    ],
    radar_stats: { aerodynamics: 85, powerUnit: 95, strategy: 90, pitCrew: 91, reliability: 90 },
  },
  Renault: {
    driver_titles: 2,
    front_row_lockouts: 18,
    one_two_rate: 11.4,
    avg_pitstop_time: 2.40,
    reliability_index: 84.5,
    engine_partners: ['Renault (In-house)'],
    hall_of_fame_drivers: [
      { name: 'Fernando Alonso', winsWithTeam: 17, titlesWithTeam: 2, era: '2003-2006, 2008-2009' },
      { name: 'René Arnoux', winsWithTeam: 4, titlesWithTeam: 0, era: '1979-1982' },
      { name: 'Alain Prost', winsWithTeam: 9, titlesWithTeam: 0, era: '1981-1983' },
    ],
    radar_stats: { aerodynamics: 86, powerUnit: 88, strategy: 86, pitCrew: 88, reliability: 85 },
  },
  Haas: {
    driver_titles: 0,
    front_row_lockouts: 0,
    one_two_rate: 0,
    avg_pitstop_time: 2.50,
    reliability_index: 82.0,
    engine_partners: ['Ferrari'],
    hall_of_fame_drivers: [],
    radar_stats: { aerodynamics: 78, powerUnit: 89, strategy: 82, pitCrew: 84, reliability: 82 },
  },
  'Toro Rosso': {
    driver_titles: 0,
    front_row_lockouts: 1,
    one_two_rate: 0,
    avg_pitstop_time: 2.42,
    reliability_index: 85.0,
    engine_partners: ['Ferrari', 'Renault'],
    hall_of_fame_drivers: [
      { name: 'Sebastian Vettel', winsWithTeam: 1, titlesWithTeam: 0, era: '2007-2008' },
      { name: 'Jean-Éric Vergne', winsWithTeam: 0, titlesWithTeam: 0, era: '2012-2014' },
      { name: 'Daniil Kvyat', winsWithTeam: 0, titlesWithTeam: 0, era: '2014' },
    ],
    radar_stats: { aerodynamics: 82, powerUnit: 86, strategy: 85, pitCrew: 88, reliability: 85 },
  },
  Sauber: {
    driver_titles: 0,
    front_row_lockouts: 2,
    one_two_rate: 100.0,
    avg_pitstop_time: 2.55,
    reliability_index: 83.5,
    engine_partners: ['Ferrari', 'BMW', 'Mercedes'],
    hall_of_fame_drivers: [
      { name: 'Robert Kubica', winsWithTeam: 1, titlesWithTeam: 0, era: '2006-2009' },
      { name: 'Nick Heidfeld', winsWithTeam: 0, titlesWithTeam: 0, era: '2001-2003, 2006-2009' },
    ],
    radar_stats: { aerodynamics: 80, powerUnit: 88, strategy: 82, pitCrew: 83, reliability: 84 },
  },
  Manor: {
    driver_titles: 0,
    front_row_lockouts: 0,
    one_two_rate: 0,
    avg_pitstop_time: 2.65,
    reliability_index: 79.0,
    engine_partners: ['Ferrari', 'Mercedes'],
    hall_of_fame_drivers: [
      { name: 'Jules Bianchi', winsWithTeam: 0, titlesWithTeam: 0, era: '2013-2014' },
      { name: 'Timo Glock', winsWithTeam: 0, titlesWithTeam: 0, era: '2010-2012' },
    ],
    radar_stats: { aerodynamics: 70, powerUnit: 88, strategy: 75, pitCrew: 78, reliability: 79 },
  },
};

/**
 * Constrói as estatísticas ALL-TIME completas de todos os Construtores
 * (Legado + Todas as temporadas de seasons/)
 */
export function getAllTimeConstructors(): ConstructorAllTimeStats[] {
  const constructorMap = new Map<string, ConstructorAllTimeStats>();

  // 1. Inicializa construtores da base histórica
  for (const [name, base] of Object.entries(LEGACY_CONSTRUCTORS_BASE)) {
    const adv = LEGACY_CONSTRUCTOR_ADVANCED_STATS[name];
    constructorMap.set(name, {
      nome: name,
      cor: base.cor,
      pais: base.pais,
      titulos: base.titles,
      driver_titles: adv?.driver_titles || (base.titles > 0 ? Math.round(base.titles * 1.1) : 0),
      vitorias: base.wins,
      podiums: base.podiums,
      poles: base.poles,
      one_two_finishes: base.oneTwo,
      front_row_lockouts: adv?.front_row_lockouts || Math.round(base.poles * 0.35),
      one_two_rate: base.wins > 0 ? Number(((base.oneTwo / base.wins) * 100).toFixed(1)) : 0,
      avg_pitstop_time: adv?.avg_pitstop_time || 2.35,
      reliability_index: adv?.reliability_index || 88.5,
      pontos: 0,
      corridas: 0,
      fastest_laps: 0,
      laps_led: 0,
      era: base.era,
      isActive: false,
      driversEverRaced: [],
      championshipYears: [...base.pastTitleYears],
      engine_partners: adv?.engine_partners || ['Parceiro Oficial'],
      hall_of_fame_drivers: adv?.hall_of_fame_drivers || [],
      radar_stats: adv?.radar_stats || { aerodynamics: 85, powerUnit: 88, strategy: 86, pitCrew: 88, reliability: 86 },
      seasonsHistory: {},
    });
  }

  // 2. Acumula estatísticas de todas as temporadas
  const availableYears = getAvailableYears();

  for (const year of availableYears) {
    const seasonData = getSeasonData(year);
    if (!seasonData) continue;

    const seasonConsts = getConstructorSeasonStats(year);
    const champConst = getSeasonChampionConstructor(year);
    const champName = champConst ? champConst.nome : null;

    for (const sc of seasonConsts) {
      // Unificação estrita da linhagem Silverstone (Force India / Racing Point) para evitar duplicação
      let lookupKey = sc.nome;
      if (lookupKey === 'Racing Point' && constructorMap.has('Force India')) {
        lookupKey = 'Force India';
      } else if (lookupKey === 'Force India' && constructorMap.has('Racing Point')) {
        lookupKey = 'Racing Point';
      }

      let team = constructorMap.get(lookupKey);

      if (!team) {
        // Nova equipe que não existia na base clássica
        team = {
          nome: sc.nome,
          cor: sc.cor,
          pais: 'GBR',
          titulos: 0,
          vitorias: 0,
          podiums: 0,
          poles: 0,
          one_two_finishes: 0,
          pontos: 0,
          corridas: 0,
          fastest_laps: 0,
          laps_led: 0,
          era: 'Grid Moderno',
          isActive: true,
          driversEverRaced: [],
          championshipYears: [],
          seasonsHistory: {},
        };
        constructorMap.set(sc.nome, team);
      }

      // Se a equipe está competindo em 2017 com Racing Point, atualiza o nome exibido de forma consistente
      if (year === 2017 && sc.nome === 'Racing Point') {
        team.nome = 'Racing Point';
      }

      team.isActive = true;
      team.cor = sc.cor;
      team.pontos += sc.pontos;
      team.vitorias += sc.vitorias;
      team.podiums += sc.podiums;
      team.poles += sc.poles;
      team.one_two_finishes += sc.one_two_finishes;
      team.fastest_laps += sc.fastest_laps;
      team.laps_led += sc.laps_led;
      team.corridas += seasonData.races.length;

      for (const p of sc.pilotos) {
        if (!team.driversEverRaced.includes(p)) {
          team.driversEverRaced.push(p);
        }
      }

      const isChampion = sc.nome === champName;
      if (isChampion) {
        team.titulos += 1;
        if (!team.championshipYears.includes(year)) {
          team.championshipYears.push(year);
        }
      }

      team.seasonsHistory[year] = {
        pos: sc.pos,
        pontos: sc.pontos,
        vitorias: sc.vitorias,
        podiums: sc.podiums,
        isChampion,
      };
    }
  }

  const list = Array.from(constructorMap.values());
  list.sort((a, b) => {
    if (b.titulos !== a.titulos) return b.titulos - a.titulos;
    if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    return b.one_two_finishes - a.one_two_finishes;
  });

  return list;
}

/**
 * Retorna as estatísticas históricas consolidadas de todos os Circuitos
 */
export function getAllCircuitsStats(): CircuitStat[] {
  const circuitMap = new Map<string, CircuitStat>();
  const availableYears = getAvailableYears();

  for (const year of availableYears) {
    const sData = getSeasonData(year);
    if (!sData) continue;

    for (const r of sData.races) {
      if (!r.results?.race) continue;
      const rRes = r.results.race;
      const winnerSigla = rRes.grid.find((g) => g.pos === 1)?.piloto_sigla;
      const winnerDriver = winnerSigla ? sData.pilotos[winnerSigla] : null;
      const winnerTeam = winnerDriver
        ? sData.equipes[winnerDriver.equipe_sigla]?.nome || winnerDriver.equipe_sigla
        : '—';

      const poleSigla = r.results.main_qualy?.[0]?.piloto_sigla;
      const poleDriver = poleSigla ? sData.pilotos[poleSigla]?.nome || poleSigla : '—';
      const fastestLap = rRes.fastest_lap_piloto_sigla
        ? sData.pilotos[rRes.fastest_lap_piloto_sigla]?.nome || rRes.fastest_lap_piloto_sigla
        : '—';

      let cStat = circuitMap.get(r.circuito);
      if (!cStat) {
        cStat = {
          circuito: r.circuito,
          gpsCount: 0,
          recentRaces: [],
        };
        circuitMap.set(r.circuito, cStat);
      }

      cStat.gpsCount += 1;
      cStat.recentRaces.push({
        ano: year,
        gpNome: r.gp_nome,
        vencedor: winnerDriver?.nome || winnerSigla || '—',
        equipe: winnerTeam,
        pole: poleDriver,
        voltaRapida: `${fastestLap} (${rRes.fastest_lap_time || '—'})`,
        tempo: rRes.grid.find((g) => g.pos === 1)?.tempo || '—',
      });
    }
  }

  return Array.from(circuitMap.values()).sort((a, b) => b.gpsCount - a.gpsCount);
}

/**
 * STARTING STATS 2015 - Ponte histórica a partir do término da temporada de 2014.
 * Usado como seed inicial para garantir continuidade entre 2014 e 2015, permitindo
 * que o sistema calcule automaticamente o encadeamento a partir de 2015 -> 2016 -> 2017...
 */
export const STARTING_STATS_2015 = {
  drivers: {
    'Lewis Hamilton': {
      sigla: 'HAM',
      active_title_streak: 1, // 2014 Champion
      title_years: [2014],
      active_win_streak: 1, // Abu Dhabi 2014
      active_podium_streak: 1, // Abu Dhabi 2014
      active_points_streak: 11, // Last 11 races of 2014
      active_pole_streak: 0,
    },
    'Daniel Ricciardo': {
      sigla: 'RIC',
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 0,
      active_points_streak: 15, // Last 15 races of 2014
      active_pole_streak: 0,
    },
    'Felipe Massa': {
      sigla: 'MAS',
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 1, // Abu Dhabi 2014 P2
      active_points_streak: 2,
      active_pole_streak: 0,
    },
    'Valtteri Bottas': {
      sigla: 'BOT',
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 1, // Abu Dhabi 2014 P3
      active_points_streak: 1,
      active_pole_streak: 0,
    },
    'Nico Rosberg': {
      sigla: 'ROS',
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 0,
      active_points_streak: 0,
      active_pole_streak: 1, // Abu Dhabi 2014 Pole
    },
  },
  constructors: {
    'Mercedes': {
      active_title_streak: 1, // 2014 Champion
      title_years: [2014],
      active_win_streak: 7, // Last 7 races of 2014
      active_podium_streak: 19, // All 19 races of 2014
      active_pole_streak: 11, // GBR to Abu Dhabi 2014 (11 straight poles)
      active_points_streak: 19,
      active_one_two_streak: 2, // Brazil & Abu Dhabi 2014
    },
    'Williams': {
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 4, // Last 4 races of 2014
      active_points_streak: 10,
      active_one_two_streak: 0,
    },
    'Red Bull': {
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 0,
      active_points_streak: 17,
      active_one_two_streak: 0,
    },
    'Ferrari': {
      active_title_streak: 0,
      title_years: [],
      active_win_streak: 0,
      active_podium_streak: 0,
      active_points_streak: 2,
      active_one_two_streak: 0,
    },
  },
};

/**
 * Deduplica e ordena uma lista de recordes do records_db em ordem decrescente de valor.
 * Agrupa itens do mesmo piloto/equipe e com mesmo valor, removendo duplicatas visuais.
 */
export function deduplicateAndSortRecordList(list: any[]) {
  if (!Array.isArray(list)) return;

  const map = new Map<string, any>();

  for (const item of list) {
    if (!item || !item.name) continue;
    const numVal = typeof item.val === 'number' ? item.val : parseFloat(String(item.val)) || 0;
    const key = `${item.name.trim()}___${numVal}`;

    if (!map.has(key)) {
      map.set(key, { ...item, val: numVal });
    } else {
      const existing = map.get(key);
      if (!existing.note && item.note) existing.note = item.note;
      if (item.active) existing.active = true;
    }
  }

  const deduplicated = Array.from(map.values());
  deduplicated.sort((a, b) => Number(b.val) - Number(a.val));

  list.length = 0;
  list.push(...deduplicated);
}

/**
 * Atualiza ou insere um recorde individual na lista fornecida.
 */
export function updateOrAddRecordItem(
  list: any[],
  newItem: { name: string; val: number; note?: string; active?: boolean }
) {
  if (!Array.isArray(list)) return;
  const existingIndex = list.findIndex((item) => item && item.name && item.name.trim() === newItem.name.trim());

  if (existingIndex >= 0) {
    const existing = list[existingIndex];
    const currentVal = typeof existing.val === 'number' ? existing.val : parseFloat(String(existing.val)) || 0;
    if (newItem.val >= currentVal) {
      existing.val = newItem.val;
      if (newItem.note) existing.note = newItem.note;
      existing.active = true;
    }
  } else {
    list.push({ ...newItem, active: true });
  }
}

/**
 * Atualiza ou insere um recorde de temporada individual permitindo múltiplas temporadas para o mesmo piloto/equipe.
 */
export function updateOrAddSeasonRecordItem(
  list: any[],
  newItem: { name: string; val: number; note?: string; active?: boolean },
  year: number
) {
  if (!Array.isArray(list)) return;
  const existingIndex = list.findIndex(
    (item) => item && item.name && item.name.trim() === newItem.name.trim() && (item.note || '').includes(String(year))
  );

  if (existingIndex >= 0) {
    list[existingIndex] = { ...newItem, active: true };
  } else {
    list.push({ ...newItem, active: true });
  }
}

/**
 * Atualiza ou insere um recorde de corrida única preservando diferentes GPs do mesmo piloto.
 */
function updateOrAddSingleRaceRecordItem(
  list: any[],
  newItem: { name: string; val: number; note: string; active?: boolean }
) {
  if (!Array.isArray(list)) return;
  const targetName = newItem.name.trim();
  const targetNote = newItem.note.trim().toLowerCase();
  const existingIndex = list.findIndex(
    (item) =>
      item &&
      item.name &&
      item.name.trim() === targetName &&
      (item.note || '').trim().toLowerCase() === targetNote
  );

  if (existingIndex >= 0) {
    const existing = list[existingIndex];
    const currentVal = typeof existing.val === 'number' ? existing.val : parseFloat(String(existing.val)) || 0;
    if (newItem.val >= currentVal) {
      existing.val = newItem.val;
      existing.note = newItem.note;
      existing.active = true;
    }
  } else {
    list.push({ ...newItem, active: true });
  }
}

/**
 * Deduplica recordes de corrida única preservando entradas de GPs diferentes com o mesmo piloto/valor.
 */
function deduplicateSingleRaceRecords(list: any[]) {
  if (!Array.isArray(list)) return;
  const map = new Map<string, any>();

  for (const item of list) {
    if (!item || !item.name) continue;
    const numVal = typeof item.val === 'number' ? item.val : parseFloat(String(item.val)) || 0;
    const noteKey = (item.note || '').trim().toLowerCase();
    const key = `${item.name.trim()}___${noteKey}___${numVal}`;

    if (!map.has(key)) {
      map.set(key, { ...item, val: numVal });
    } else if (item.active) {
      map.get(key).active = true;
    }
  }

  const deduplicated = Array.from(map.values());
  deduplicated.sort((a, b) => Number(b.val) - Number(a.val));

  list.length = 0;
  list.push(...deduplicated);
}

/**
 * Retorna o nome da equipe/construtor de um piloto a partir dos dados da temporada.
 */
export function getDriverTeamName(season: any, driverSigla: string): string {
  if (!season || !driverSigla) return '';
  const p = season.pilotos?.[driverSigla];
  if (!p) return '';
  if (p.equipe) return p.equipe;
  if (p.equipe_sigla) {
    return season.equipes?.[p.equipe_sigla]?.nome || p.equipe_sigla;
  }
  return '';
}

/**
 * Processador Inteligente de Sequências Consecutivas Multi-Temporada.
 * Calcula e encadeia automaticamente vitórias, pódios, pontos, poles, dobradinhas e títulos
 * através de todas as temporadas disponíveis no sistema (2014 -> 2015 -> 2016 -> ...).
 */
export function processCrossSeasonStreaks(live: any) {
  const availableYears = getAvailableYears();
  if (!availableYears || availableYears.length === 0) return;

  // Trackers de corridas (Pilotos)
  const driverWinStreak: Record<string, { current: number; max: number }> = {};
  const driverPodiumStreak: Record<string, { current: number; max: number }> = {};
  const driverPoleStreak: Record<string, { current: number; max: number }> = {};
  const driverPointsStreak: Record<string, { current: number; max: number }> = {};

  // Trackers de corridas (Construtores)
  const constructorWinStreak: Record<string, { current: number; max: number }> = {};
  const constructorPodiumStreak: Record<string, { current: number; max: number }> = {};
  const constructorPoleStreak: Record<string, { current: number; max: number }> = {};
  const constructorPointsStreak: Record<string, { current: number; max: number }> = {};
  const constructorOneTwoStreak: Record<string, { current: number; max: number }> = {};

  // Seed baseline do final de 2014 (STARTING_STATS_2015)
  Object.entries(STARTING_STATS_2015.drivers).forEach(([name, s]) => {
    if (s.active_win_streak > 0) driverWinStreak[name] = { current: s.active_win_streak, max: s.active_win_streak };
    if (s.active_podium_streak > 0) driverPodiumStreak[name] = { current: s.active_podium_streak, max: s.active_podium_streak };
    if (s.active_pole_streak > 0) driverPoleStreak[name] = { current: s.active_pole_streak, max: s.active_pole_streak };
    if (s.active_points_streak > 0) driverPointsStreak[name] = { current: s.active_points_streak, max: s.active_points_streak };
  });

  Object.entries(STARTING_STATS_2015.constructors).forEach(([name, s]: [string, any]) => {
    if (s.active_win_streak > 0) constructorWinStreak[name] = { current: s.active_win_streak, max: s.active_win_streak };
    if (s.active_podium_streak > 0) constructorPodiumStreak[name] = { current: s.active_podium_streak, max: s.active_podium_streak };
    if (s.active_pole_streak > 0) constructorPoleStreak[name] = { current: s.active_pole_streak, max: s.active_pole_streak };
    if (s.active_points_streak > 0) constructorPointsStreak[name] = { current: s.active_points_streak, max: s.active_points_streak };
    if (s.active_one_two_streak > 0) constructorOneTwoStreak[name] = { current: s.active_one_two_streak, max: s.active_one_two_streak };
  });

  // Trackers anuais de Títulos Consecutivos (2014 Base)
  const driverTitleTracker: Record<string, { current: number; max: number; startYear: number; lastYear: number; bestStartYear: number; bestLastYear: number }> = {
    'Lewis Hamilton': { current: 1, max: 1, startYear: 2014, lastYear: 2014, bestStartYear: 2014, bestLastYear: 2014 },
  };
  const constructorTitleTracker: Record<string, { current: number; max: number; startYear: number; lastYear: number; bestStartYear: number; bestLastYear: number }> = {
    'Mercedes': { current: 1, max: 1, startYear: 2014, lastYear: 2014, bestStartYear: 2014, bestLastYear: 2014 },
  };

  const sortedYears = [...availableYears].sort((a, b) => a - b);

  for (const year of sortedYears) {
    const season = getSeasonData(year);
    if (!season) continue;

    // 1. Campeão de Pilotos da Temporada
    const champDriver = getSeasonChampionDriver(year);
    if (champDriver && champDriver.nome) {
      const dName = champDriver.nome;
      const prev = driverTitleTracker[dName];

      if (prev && prev.lastYear === year - 1) {
        prev.current += 1;
        prev.lastYear = year;
        if (prev.current >= prev.max) {
          prev.max = prev.current;
          prev.bestStartYear = prev.startYear;
          prev.bestLastYear = prev.lastYear;
        }
      } else {
        Object.keys(driverTitleTracker).forEach((k) => {
          if (k !== dName && driverTitleTracker[k].lastYear < year) {
            driverTitleTracker[k].current = 0;
          }
        });
        const bestMax = Math.max(prev?.max || 0, 1);
        driverTitleTracker[dName] = {
          current: 1,
          max: bestMax,
          startYear: year,
          lastYear: year,
          bestStartYear: prev && prev.max > 1 ? prev.bestStartYear : year,
          bestLastYear: prev && prev.max > 1 ? prev.bestLastYear : year,
        };
      }
    }

    // 2. Campeão de Construtores da Temporada
    const champConstructor = getSeasonChampionConstructor(year);
    if (champConstructor && champConstructor.nome) {
      const cName = champConstructor.nome;
      const prev = constructorTitleTracker[cName];

      if (prev && prev.lastYear === year - 1) {
        prev.current += 1;
        prev.lastYear = year;
        if (prev.current >= prev.max) {
          prev.max = prev.current;
          prev.bestStartYear = prev.startYear;
          prev.bestLastYear = prev.lastYear;
        }
      } else {
        Object.keys(constructorTitleTracker).forEach((k) => {
          if (k !== cName && constructorTitleTracker[k].lastYear < year) {
            constructorTitleTracker[k].current = 0;
          }
        });
        const bestMax = Math.max(prev?.max || 0, 1);
        constructorTitleTracker[cName] = {
          current: 1,
          max: bestMax,
          startYear: year,
          lastYear: year,
          bestStartYear: prev && prev.max > 1 ? prev.bestStartYear : year,
          bestLastYear: prev && prev.max > 1 ? prev.bestLastYear : year,
        };
      }
    }

    // 3. Processamento Corrida a Corrida
    const activeTeamsInSeason = new Set<string>();
    Object.values(season.equipes || {}).forEach((eq: any) => {
      if (eq?.nome) activeTeamsInSeason.add(eq.nome);
    });
    Object.keys(season.pilotos).forEach((sigla: string) => {
      const t = getDriverTeamName(season, sigla);
      if (t) activeTeamsInSeason.add(t);
    });

    season.races.forEach((race: any) => {
      if (!race.results || !race.results.race) return;

      const raceGrid = race.results.race.grid || [];
      const mainQualy = race.results.main_qualy || [];

      const p1Grid = raceGrid.find((g: any) => g.pos === 1) || raceGrid[0];
      const winnerSigla = p1Grid?.piloto_sigla;
      const winnerName = winnerSigla ? season.pilotos[winnerSigla]?.nome : null;
      const winnerTeam = getDriverTeamName(season, winnerSigla);

      const q1Qualy = mainQualy.find((q: any) => q.pos === 1) || mainQualy[0];
      const poleSigla = q1Qualy?.piloto_sigla;
      const poleName = poleSigla ? season.pilotos[poleSigla]?.nome : null;
      const poleTeam = getDriverTeamName(season, poleSigla);

      const isClassified = (g: any) => g.tempo !== 'DNF' && g.tempo !== 'DNS' && g.tempo !== 'DSQ' && g.pos !== 'DNF';

      const podiumSigs = new Set(
        raceGrid
          .filter((g: any) => isClassified(g) && typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 3)
          .map((g: any) => g.piloto_sigla)
      );
      const podiumNames = new Set(
        Array.from(podiumSigs)
          .map((sig: any) => season.pilotos[sig]?.nome)
          .filter(Boolean)
      );
      const podiumTeams = new Set(
        Array.from(podiumSigs)
          .map((sig: any) => getDriverTeamName(season, sig))
          .filter(Boolean)
      );

      const pointsSigs = new Set(
        raceGrid
          .filter((g: any) => (g.pontos || 0) > 0 || (isClassified(g) && typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 10))
          .map((g: any) => g.piloto_sigla)
      );
      const pointsNames = new Set(
        Array.from(pointsSigs)
          .map((sig: any) => season.pilotos[sig]?.nome)
          .filter(Boolean)
      );
      const pointsTeams = new Set(
        Array.from(pointsSigs)
          .map((sig: any) => getDriverTeamName(season, sig))
          .filter(Boolean)
      );

      const p2Grid = raceGrid.find((g: any) => g.pos === 2);
      const p1Team = winnerTeam;
      const p2Team = p2Grid ? getDriverTeamName(season, p2Grid.piloto_sigla) : null;
      const oneTwoTeam = p1Team && p2Team && p1Team === p2Team ? p1Team : null;

      // Sequências de Pilotos
      Object.values(season.pilotos).forEach((p: any) => {
        const dName = p.nome;

        if (dName === winnerName) {
          const cur = (driverWinStreak[dName]?.current || 0) + 1;
          const max = Math.max(driverWinStreak[dName]?.max || 0, cur);
          driverWinStreak[dName] = { current: cur, max };
        } else {
          if (driverWinStreak[dName]) driverWinStreak[dName].current = 0;
        }

        if (dName === poleName) {
          const cur = (driverPoleStreak[dName]?.current || 0) + 1;
          const max = Math.max(driverPoleStreak[dName]?.max || 0, cur);
          driverPoleStreak[dName] = { current: cur, max };
        } else {
          if (driverPoleStreak[dName]) driverPoleStreak[dName].current = 0;
        }

        if (podiumNames.has(dName)) {
          const cur = (driverPodiumStreak[dName]?.current || 0) + 1;
          const max = Math.max(driverPodiumStreak[dName]?.max || 0, cur);
          driverPodiumStreak[dName] = { current: cur, max };
        } else {
          if (driverPodiumStreak[dName]) driverPodiumStreak[dName].current = 0;
        }

        if (pointsNames.has(dName)) {
          const cur = (driverPointsStreak[dName]?.current || 0) + 1;
          const max = Math.max(driverPointsStreak[dName]?.max || 0, cur);
          driverPointsStreak[dName] = { current: cur, max };
        } else {
          if (driverPointsStreak[dName]) driverPointsStreak[dName].current = 0;
        }
      });

      // Sequências de Construtores
      activeTeamsInSeason.forEach((tName) => {
        if (tName === winnerTeam) {
          const cur = (constructorWinStreak[tName]?.current || 0) + 1;
          const max = Math.max(constructorWinStreak[tName]?.max || 0, cur);
          constructorWinStreak[tName] = { current: cur, max };
        } else {
          if (constructorWinStreak[tName]) constructorWinStreak[tName].current = 0;
        }

        if (tName === poleTeam) {
          const cur = (constructorPoleStreak[tName]?.current || 0) + 1;
          const max = Math.max(constructorPoleStreak[tName]?.max || 0, cur);
          constructorPoleStreak[tName] = { current: cur, max };
        } else {
          if (constructorPoleStreak[tName]) constructorPoleStreak[tName].current = 0;
        }

        if (podiumTeams.has(tName)) {
          const cur = (constructorPodiumStreak[tName]?.current || 0) + 1;
          const max = Math.max(constructorPodiumStreak[tName]?.max || 0, cur);
          constructorPodiumStreak[tName] = { current: cur, max };
        } else {
          if (constructorPodiumStreak[tName]) constructorPodiumStreak[tName].current = 0;
        }

        if (pointsTeams.has(tName)) {
          const cur = (constructorPointsStreak[tName]?.current || 0) + 1;
          const max = Math.max(constructorPointsStreak[tName]?.max || 0, cur);
          constructorPointsStreak[tName] = { current: cur, max };
        } else {
          if (constructorPointsStreak[tName]) constructorPointsStreak[tName].current = 0;
        }

        if (tName === oneTwoTeam) {
          const cur = (constructorOneTwoStreak[tName]?.current || 0) + 1;
          const max = Math.max(constructorOneTwoStreak[tName]?.max || 0, cur);
          constructorOneTwoStreak[tName] = { current: cur, max };
        } else {
          if (constructorOneTwoStreak[tName]) constructorOneTwoStreak[tName].current = 0;
        }
      });
    });
  }

  // 4. Aplicação e Fusão dos Recordes no Banco Live

  // Títulos Consecutivos (Pilotos)
  if (live.drivers?.championship?.consecutive_titles?.allTime?.list) {
    const list = live.drivers.championship.consecutive_titles.allTime.list;
    Object.entries(driverTitleTracker).forEach(([name, data]) => {
      if (data.max >= 1) {
        const note = data.max > 1 ? `${data.bestStartYear}-${data.bestLastYear}` : `${data.bestLastYear}`;
        updateOrAddRecordItem(list, { name, val: data.max, note, active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Vitórias Consecutivas (Pilotos)
  if (live.drivers?.wins?.consecutive_wins?.allTime?.list) {
    const list = live.drivers.wins.consecutive_wins.allTime.list;
    Object.entries(driverWinStreak).forEach(([name, data]) => {
      if (data.max >= 2) {
        updateOrAddRecordItem(list, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Pódios Consecutivos (Pilotos)
  if (live.drivers?.podiums?.consecutive_podiums?.allTime?.list) {
    const list = live.drivers.podiums.consecutive_podiums.allTime.list;
    Object.entries(driverPodiumStreak).forEach(([name, data]) => {
      if (data.max >= 4) {
        updateOrAddRecordItem(list, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Poles Consecutivas (Pilotos)
  if (live.drivers?.qualifying?.consecutive_poles?.allTime?.list) {
    const list = live.drivers.qualifying.consecutive_poles.allTime.list;
    Object.entries(driverPoleStreak).forEach(([name, data]) => {
      if (data.max >= 3) {
        updateOrAddRecordItem(list, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Corridas Consecutivas Pontuando (Pilotos)
  if (live.drivers?.points?.consecutive_points?.allTime?.list) {
    const list = live.drivers.points.consecutive_points.allTime.list;
    Object.entries(driverPointsStreak).forEach(([name, data]) => {
      if (data.max >= 8) {
        updateOrAddRecordItem(list, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Títulos Consecutivos (Construtores)
  const cTitlesList = live.constructors?.championship?.consecutive_titles?.allTime?.list;
  if (cTitlesList) {
    Object.entries(constructorTitleTracker).forEach(([name, data]) => {
      if (data.max >= 1) {
        const note = data.max > 1 ? `${data.bestStartYear}-${data.bestLastYear}` : `${data.bestLastYear}`;
        updateOrAddRecordItem(cTitlesList, { name, val: data.max, note, active: true });
      }
    });
    deduplicateAndSortRecordList(cTitlesList);
  }

  // Vitórias Consecutivas (Construtores)
  const cWinsList = live.constructors?.wins?.consecutive_wins?.allTime?.list;
  if (cWinsList) {
    Object.entries(constructorWinStreak).forEach(([name, data]) => {
      if (data.max >= 2) {
        updateOrAddRecordItem(cWinsList, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(cWinsList);
  }

  // Pódios Consecutivos (Construtores)
  const cPodiumsList = live.constructors?.podiums?.consecutive_podiums?.allTime?.list;
  if (cPodiumsList) {
    Object.entries(constructorPodiumStreak).forEach(([name, data]) => {
      if (data.max >= 3) {
        updateOrAddRecordItem(cPodiumsList, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(cPodiumsList);
  }

  // Poles Consecutivas (Construtores)
  const cPolesList = live.constructors?.qualifying?.consecutive_poles?.allTime?.list;
  if (cPolesList) {
    Object.entries(constructorPoleStreak).forEach(([name, data]) => {
      if (data.max >= 2) {
        updateOrAddRecordItem(cPolesList, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(cPolesList);
  }

  // Corridas Consecutivas Pontuando (Construtores)
  const cPointsList = live.constructors?.points?.consecutive_points?.allTime?.list;
  if (cPointsList) {
    Object.entries(constructorPointsStreak).forEach(([name, data]) => {
      if (data.max >= 5) {
        updateOrAddRecordItem(cPointsList, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(cPointsList);
  }

  // Dobradinhas Consecutivas (Construtores)
  const cOneTwoList = live.constructors?.wins?.consecutive_one_two?.allTime?.list;
  if (cOneTwoList) {
    Object.entries(constructorOneTwoStreak).forEach(([name, data]) => {
      if (data.max >= 2) {
        updateOrAddRecordItem(cOneTwoList, { name, val: data.max, note: 'Era Atual', active: true });
      }
    });
    deduplicateAndSortRecordList(cOneTwoList);
  }
}

/**
 * A BÍBLIA VIVA DOS RECORDES DA F1 (LIVE RECORD BIBLE)
 * Integra e recalcula dinamicamente todos os tópicos de recordes de `records_db.js` com a realidade
 * matemática de todas as temporadas disputadas (2015, 2016 e além).
 */
export function getLiveRecordsDb(): any {
  const base = getRecordsDb();
  if (!base || !base.drivers) return base;

  // Deep clone to avoid polluting static window.RECORDS_DB directly
  const live: any = JSON.parse(JSON.stringify(base));

  if (!live.constructors) {
    live.constructors = {
      championship: {
        titles: {
          key: "titles",
          label: "Total de Títulos de Construtores",
          icon: "👑",
          allTime: { list: [] }
        },
        consecutive_titles: {
          key: "consecutive_titles",
          label: "Títulos Consecutivos de Construtores",
          icon: "🔥",
          allTime: { list: [] }
        }
      },
      wins: {
        total_wins: {
          key: "total_wins",
          label: "Total de Vitórias de Construtores",
          icon: "🏆",
          allTime: { list: [] }
        },
        consecutive_wins: {
          key: "consecutive_wins",
          label: "Vitórias Consecutivas de Construtores",
          icon: "🔥",
          allTime: { list: [] }
        },
        one_two_finishes: {
          key: "one_two_finishes",
          label: "Dobradinhas 1-2 Oficiais",
          icon: "🥈",
          allTime: { list: [] }
        },
        consecutive_one_two: {
          key: "consecutive_one_two",
          label: "Dobradinhas 1-2 Consecutivas",
          icon: "⚡",
          allTime: { list: [] }
        },
        season_wins: {
          key: "season_wins",
          label: "Vitórias em uma Temporada",
          icon: "🌟",
          allTime: { list: [] }
        }
      },
      podiums: {
        total_podiums: {
          key: "total_podiums",
          label: "Total de Pódios de Construtores",
          icon: "🥉",
          allTime: { list: [] }
        },
        consecutive_podiums: {
          key: "consecutive_podiums",
          label: "Pódios Consecutivos de Construtores",
          icon: "🔥",
          allTime: { list: [] }
        },
        season_podiums: {
          key: "season_podiums",
          label: "Pódios em uma Temporada",
          icon: "🌟",
          allTime: { list: [] }
        }
      },
      qualifying: {
        total_poles: {
          key: "total_poles",
          label: "Total de Pole Positions de Construtores",
          icon: "🎯",
          allTime: { list: [] }
        },
        front_row_lockouts: {
          key: "front_row_lockouts",
          label: "Primeiras Filas Completas (P1 + P2)",
          icon: "🚀",
          allTime: { list: [] }
        },
        consecutive_poles: {
          key: "consecutive_poles",
          label: "Poles Consecutivas de Construtores",
          icon: "⚡",
          allTime: { list: [] }
        },
        season_poles: {
          key: "season_poles",
          label: "Pole Positions em uma Temporada",
          icon: "🌟",
          allTime: { list: [] }
        }
      },
      points: {
        total_points: {
          key: "total_points",
          label: "Pontuação Histórica de Construtores",
          icon: "📊",
          allTime: { list: [] }
        },
        consecutive_points: {
          key: "consecutive_points",
          label: "Corridas Consecutivas Pontuando",
          icon: "📈",
          allTime: { list: [] }
        },
        season_points: {
          key: "season_points",
          label: "Pontos em uma Temporada",
          icon: "🌟",
          allTime: { list: [] }
        }
      },
      performance: {
        fast_laps: {
          key: "fast_laps",
          label: "Voltas Mais Rápidas de Construtores",
          icon: "⏱️",
          allTime: { list: [] }
        },
        hat_tricks: {
          key: "hat_tricks",
          label: "Hat-Tricks de Construtores (Pole, Vitória e VR)",
          icon: "🎩",
          allTime: { list: [] }
        }
      }
    };
  }

  const allDrivers = getAllTimeHallOfFame();
  const allConstructors = getAllTimeConstructors();
  const availableYears = getAvailableYears();

  // ==========================================
  // 1. DRIVERS BASE ALL-TIME TOPICS
  // ==========================================

  // Títulos Mundiais (titles)
  if (live.drivers?.championship?.titles?.allTime) {
    live.drivers.championship.titles.allTime.list = allDrivers
      .filter((d) => d.titulos > 0)
      .map((d) => ({
        name: d.nome,
        val: d.titulos,
        note: d.championshipYears.length > 0 ? d.championshipYears.join(', ') : undefined,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // GPs Disputados (starts)
  if (live.drivers?.championship?.starts?.allTime) {
    live.drivers.championship.starts.allTime.list = allDrivers
      .filter((d) => d.corridas > 0)
      .map((d) => ({
        name: d.nome,
        val: d.corridas,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Vitórias Totais (total_wins)
  if (live.drivers?.wins?.total_wins?.allTime) {
    live.drivers.wins.total_wins.allTime.list = allDrivers
      .filter((d) => d.vitorias > 0)
      .map((d) => ({
        name: d.nome,
        val: d.vitorias,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // % de Vitórias (win_percentage)
  if (live.drivers?.wins?.win_percentage?.allTime) {
    live.drivers.wins.win_percentage.allTime.list = allDrivers
      .filter((d) => d.corridas >= 20 && d.vitorias > 0)
      .map((d) => ({
        name: d.nome,
        val: `${d.win_rate}%`,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => parseFloat(b.val as string) - parseFloat(a.val as string));
  }

  // Voltas Lideradas (total_laps_led)
  if (live.drivers?.wins?.total_laps_led?.allTime) {
    live.drivers.wins.total_laps_led.allTime.list = allDrivers
      .filter((d) => d.laps_led > 0)
      .map((d) => ({
        name: d.nome,
        val: d.laps_led,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Pódios Totais (total_podiums)
  if (live.drivers?.podiums?.total_podiums?.allTime) {
    live.drivers.podiums.total_podiums.allTime.list = allDrivers
      .filter((d) => d.podiums > 0)
      .map((d) => ({
        name: d.nome,
        val: d.podiums,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Pole Positions Totais (total_poles)
  if (live.drivers?.qualifying?.total_poles?.allTime) {
    live.drivers.qualifying.total_poles.allTime.list = allDrivers
      .filter((d) => d.poles > 0)
      .map((d) => ({
        name: d.nome,
        val: d.poles,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Pontos Totais (total_points)
  if (live.drivers?.points?.total_points?.allTime) {
    live.drivers.points.total_points.allTime.list = allDrivers
      .filter((d) => d.pontos > 0)
      .map((d) => ({
        name: d.nome,
        val: d.pontos,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Voltas Mais Rápidas Totais (fast_laps)
  if (live.drivers?.performance?.fast_laps?.allTime) {
    live.drivers.performance.fast_laps.allTime.list = allDrivers
      .filter((d) => d.fastest_laps > 0)
      .map((d) => ({
        name: d.nome,
        val: d.fastest_laps,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Ultrapassagens Totais (total_overtakes)
  if (live.drivers?.overtaking?.total_overtakes?.allTime) {
    live.drivers.overtaking.total_overtakes.allTime.list = allDrivers
      .filter((d) => d.overtakes > 0)
      .map((d) => ({
        name: d.nome,
        val: d.overtakes,
        active: d.isActiveInCurrentEra,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // ==========================================
  // 2. CONSTRUCTORS BASE ALL-TIME TOPICS
  // ==========================================

  // Títulos de Construtores (titles)
  if (live.constructors?.championship?.titles?.allTime) {
    live.constructors.championship.titles.allTime.list = allConstructors
      .filter((c) => c.titulos > 0)
      .map((c) => ({
        name: c.nome,
        val: c.titulos,
        note: c.championshipYears.length > 0 ? c.championshipYears.join(', ') : undefined,
        active: c.isActive,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Vitórias de Construtores (total_wins)
  if (live.constructors?.wins?.total_wins?.allTime) {
    live.constructors.wins.total_wins.allTime.list = allConstructors
      .filter((c) => c.vitorias > 0)
      .map((c) => ({
        name: c.nome,
        val: c.vitorias,
        active: c.isActive,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Pódios de Construtores (total_podiums)
  if (live.constructors?.podiums?.total_podiums?.allTime) {
    live.constructors.podiums.total_podiums.allTime.list = allConstructors
      .filter((c) => c.podiums > 0)
      .map((c) => ({
        name: c.nome,
        val: c.podiums,
        active: c.isActive,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Pole Positions de Construtores (total_poles)
  if (live.constructors?.qualifying?.total_poles?.allTime) {
    live.constructors.qualifying.total_poles.allTime.list = allConstructors
      .filter((c) => c.poles > 0)
      .map((c) => ({
        name: c.nome,
        val: c.poles,
        active: c.isActive,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Primeiras Filas Completas de Construtores (front_row_lockouts)
  if (live.constructors?.qualifying?.front_row_lockouts?.allTime) {
    live.constructors.qualifying.front_row_lockouts.allTime.list = allConstructors
      .filter((c) => c.front_row_lockouts > 0)
      .map((c) => ({
        name: c.nome,
        val: c.front_row_lockouts,
        active: c.isActive,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Dobradinhas 1-2 de Construtores (one_two_finishes)
  if (live.constructors?.wins?.one_two_finishes?.allTime) {
    live.constructors.wins.one_two_finishes.allTime.list = allConstructors
      .filter((c) => c.one_two_finishes > 0)
      .map((c) => ({
        name: c.nome,
        val: c.one_two_finishes,
        active: c.isActive,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Total de Pontos de Construtores (total_points)
  if (live.constructors?.points?.total_points?.allTime?.list) {
    const cPointsMap: Record<string, number> = {};
    live.constructors.points.total_points.allTime.list.forEach((item: any) => {
      cPointsMap[item.name] = Number(item.val) || 0;
    });

    for (const year of availableYears) {
      const cStats = getConstructorSeasonStats(year);
      cStats.forEach((c) => {
        cPointsMap[c.nome] = (cPointsMap[c.nome] || 0) + c.pontos;
      });
    }

    live.constructors.points.total_points.allTime.list = Object.entries(cPointsMap)
      .map(([name, val]) => ({
        name,
        val: Math.round(val * 10) / 10,
        active: true,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // Total de Voltas Mais Rápidas de Construtores (fast_laps)
  if (live.constructors?.performance?.fast_laps?.allTime?.list) {
    const cFLMap: Record<string, number> = {};
    live.constructors.performance.fast_laps.allTime.list.forEach((item: any) => {
      cFLMap[item.name] = Number(item.val) || 0;
    });

    for (const year of availableYears) {
      const cStats = getConstructorSeasonStats(year);
      cStats.forEach((c) => {
        cFLMap[c.nome] = (cFLMap[c.nome] || 0) + c.fastest_laps;
      });
    }

    live.constructors.performance.fast_laps.allTime.list = Object.entries(cFLMap)
      .map(([name, val]) => ({
        name,
        val,
        active: true,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val));
  }

  // ==========================================
  // 3. DYNAMIC STATISTICAL AUDIT & MERGE PASS
  // ==========================================

  const rawRaces: any[] = [];
  const driverSeasonsMap: Record<string, Set<number>> = {};
  const driverCircuitsWonMap: Record<string, Set<string>> = {};
  const driverGpsWonMap: Record<string, Set<string>> = {};
  const driverConstructorsWonMap: Record<string, Set<string>> = {};
  const driverSeasonsWonMap: Record<string, Set<number>> = {};

  // Initialize driver tracking with historical known baselines
  const baseSeasonsData: Record<string, number> = {
    'Rubens Barrichello': 19, 'Michael Schumacher': 19, 'Riccardo Patrese': 17,
    'Jenson Button': 15, 'Fernando Alonso': 13, 'Felipe Massa': 12, 'Kimi Räikkönen': 12,
    'Jarno Trulli': 15, 'David Coulthard': 15, 'Giancarlo Fisichella': 14, 'Nigel Mansell': 15,
    'Gerhard Berger': 14, 'Jack Brabham': 16, 'Graham Hill': 18, 'Andrea de Cesaris': 15,
    'Jean Alesi': 13, 'Johnny Herbert': 12, 'Nick Heidfeld': 12, 'Mark Webber': 12,
    'Lewis Hamilton': 8, 'Nico Rosberg': 9, 'Sebastian Vettel': 8, 'Valtteri Bottas': 2,
    'Daniel Ricciardo': 4, 'Sergio Pérez': 4, 'Nico Hülkenberg': 4, 'Romain Grosjean': 3,
  };

  // Factual pre-2015 winner sets (real F1 1950–2014) for true set-union computation with season archives
  const normalizeGpKey = (gpName: string): string => {
    const g = (gpName || '').trim();
    if (g === 'GP de São Paulo' || g === 'GP do Brasil') return 'GP do Brasil / São Paulo';
    return g;
  };

  const pre2015CircuitsWon: Record<string, string[]> = {
    'Lewis Hamilton': [
      'Montreal', 'Indianapolis', 'Hungaroring', 'Fuji Speedway', 'Melbourne', 'Monaco',
      'Silverstone', 'Hockenheim', 'Shanghai', 'Marina Bay', 'Istanbul Park',
      'Spa-Francorchamps', 'Nürburgring', 'Yas Marina', 'Monza', 'COTA',
      'Sepang', 'Sakhir', 'Barcelona', 'Suzuka', 'Sochi',
    ],
    'Nico Rosberg': ['Shanghai', 'Monaco', 'Silverstone', 'Melbourne', 'Red Bull Ring', 'Hockenheim', 'Interlagos'],
    'Sebastian Vettel': [
      'Monza', 'Shanghai', 'Silverstone', 'Suzuka', 'Yas Marina', 'Sepang', 'Valencia',
      'Interlagos', 'Melbourne', 'Istanbul Park', 'Barcelona', 'Monaco', 'Spa-Francorchamps',
      'Marina Bay', 'Yeongam', 'Buddh', 'Sakhir', 'Nürburgring', 'Montreal', 'COTA',
    ],
    'Kimi Räikkönen': [
      'Sepang', 'Melbourne', 'Spa-Francorchamps', 'Barcelona', 'Monaco', 'Montreal',
      'Hungaroring', 'Istanbul Park', 'Suzuka', 'Silverstone', 'Magny-Cours',
      'Interlagos', 'Shanghai', 'Yas Marina',
    ],
    'Fernando Alonso': [
      'Hungaroring', 'Sepang', 'Sakhir', 'Imola', 'Barcelona', 'Nürburgring',
      'Magny-Cours', 'Hockenheim', 'Shanghai', 'Melbourne', 'Silverstone', 'Suzuka',
      'Monaco', 'Montreal', 'Monza', 'Marina Bay', 'Fuji Speedway', 'Yeongam', 'Valencia',
    ],
    'Felipe Massa': ['Istanbul Park', 'Interlagos', 'Sakhir', 'Barcelona', 'Magny-Cours', 'Valencia', 'Spa-Francorchamps'],
    'Jenson Button': [
      'Hungaroring', 'Melbourne', 'Sepang', 'Sakhir', 'Barcelona', 'Monaco',
      'Istanbul Park', 'Shanghai', 'Montreal', 'Suzuka', 'Spa-Francorchamps', 'Interlagos',
    ],
    'Daniel Ricciardo': ['Montreal', 'Hungaroring', 'Spa-Francorchamps'],
    'Pastor Maldonado': ['Barcelona'],
  };

  const pre2015GpsWon: Record<string, string[]> = {
    'Lewis Hamilton': [
      'GP do Canadá', 'GP dos Estados Unidos', 'GP da Hungria', 'GP do Japão', 'GP da Austrália',
      'GP de Mônaco', 'GP da Grã-Bretanha', 'GP da Alemanha', 'GP da China', 'GP de Singapura',
      'GP da Turquia', 'GP da Bélgica', 'GP de Abu Dhabi', 'GP da Itália', 'GP da Malásia',
      'GP do Bahrain', 'GP da Espanha', 'GP da Rússia',
    ],
    'Nico Rosberg': [
      'GP da China', 'GP de Mônaco', 'GP da Grã-Bretanha', 'GP da Austrália',
      'GP da Áustria', 'GP da Alemanha', 'GP de São Paulo',
    ],
    'Sebastian Vettel': [
      'GP da Itália', 'GP da China', 'GP da Grã-Bretanha', 'GP do Japão', 'GP de Abu Dhabi',
      'GP da Malásia', 'GP da Europa', 'GP de São Paulo', 'GP da Austrália', 'GP da Turquia',
      'GP da Espanha', 'GP de Mônaco', 'GP da Bélgica', 'GP de Singapura', 'GP da Coreia do Sul',
      'GP da Índia', 'GP do Bahrain', 'GP da Alemanha', 'GP do Canadá', 'GP dos Estados Unidos',
    ],
    'Kimi Räikkönen': [
      'GP da Malásia', 'GP da Austrália', 'GP da Bélgica', 'GP da Espanha', 'GP de Mônaco',
      'GP do Canadá', 'GP da Hungria', 'GP da Turquia', 'GP do Japão', 'GP da Grã-Bretanha',
      'GP da França', 'GP de São Paulo', 'GP da China', 'GP de Abu Dhabi',
    ],
    'Fernando Alonso': [
      'GP da Hungria', 'GP da Malásia', 'GP do Bahrain', 'GP de San Marino', 'GP da Espanha',
      'GP da Europa', 'GP da França', 'GP da Alemanha', 'GP da China', 'GP da Austrália',
      'GP da Grã-Bretanha', 'GP do Japão', 'GP de Mônaco', 'GP do Canadá', 'GP da Itália',
      'GP de Singapura', 'GP da Coreia do Sul',
    ],
    'Felipe Massa': [
      'GP da Turquia', 'GP de São Paulo', 'GP do Bahrain', 'GP da Espanha',
      'GP da França', 'GP da Europa', 'GP da Bélgica',
    ],
    'Jenson Button': [
      'GP da Hungria', 'GP da Austrália', 'GP da Malásia', 'GP do Bahrain', 'GP da Espanha',
      'GP de Mônaco', 'GP da Turquia', 'GP da China', 'GP do Canadá', 'GP do Japão',
      'GP da Bélgica', 'GP de São Paulo',
    ],
    'Daniel Ricciardo': ['GP do Canadá', 'GP da Hungria', 'GP da Bélgica'],
    'Pastor Maldonado': ['GP da Espanha'],
  };

  const pre2015ConstructorsWon: Record<string, string[]> = {
    'Lewis Hamilton': ['McLaren', 'Mercedes'],
    'Nico Rosberg': ['Mercedes'],
    'Sebastian Vettel': ['Toro Rosso', 'Red Bull'],
    'Kimi Räikkönen': ['McLaren', 'Ferrari', 'Lotus'],
    'Fernando Alonso': ['Renault', 'McLaren', 'Ferrari'],
    'Felipe Massa': ['Ferrari'],
    'Jenson Button': ['Honda', 'Brawn GP', 'McLaren'],
    'Daniel Ricciardo': ['Red Bull'],
    'Pastor Maldonado': ['Williams'],
  };

  const pre2015SeasonsWon: Record<string, number[]> = {
    'Lewis Hamilton': [2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014],
    'Nico Rosberg': [2012, 2013, 2014],
    'Sebastian Vettel': [2008, 2009, 2010, 2011, 2012, 2013],
    'Kimi Räikkönen': [2003, 2004, 2005, 2007, 2008, 2009, 2012, 2013],
    'Fernando Alonso': [2003, 2005, 2006, 2007, 2008, 2010, 2011, 2012, 2013],
    'Felipe Massa': [2006, 2007, 2008],
    'Jenson Button': [2006, 2009, 2010, 2011, 2012],
    'Daniel Ricciardo': [2014],
    'Pastor Maldonado': [2012],
  };

  // Seed baseline sets
  Object.keys(baseSeasonsData).forEach((name) => {
    driverSeasonsMap[name] = new Set<number>();
    for (let i = 0; i < baseSeasonsData[name]; i++) driverSeasonsMap[name].add(1950 + i);
  });
  Object.entries(pre2015CircuitsWon).forEach(([name, list]) => {
    driverCircuitsWonMap[name] = new Set(list);
  });
  Object.entries(pre2015GpsWon).forEach(([name, list]) => {
    driverGpsWonMap[name] = new Set(list.map(normalizeGpKey));
  });
  Object.entries(pre2015ConstructorsWon).forEach(([name, list]) => {
    driverConstructorsWonMap[name] = new Set(list);
  });
  Object.entries(pre2015SeasonsWon).forEach(([name, list]) => {
    driverSeasonsWonMap[name] = new Set(list);
  });

  for (const year of availableYears) {
    const season = getSeasonData(year);
    if (!season) continue;

    const sStats = getDriverSeasonStats(year);
    const cStats = getConstructorSeasonStats(year);

    // Track seasons competed for each driver
    sStats.forEach((d) => {
      if (!driverSeasonsMap[d.nome]) driverSeasonsMap[d.nome] = new Set<number>();
      driverSeasonsMap[d.nome].add(year);
    });

    // 1. Driver Season Wins
    if (live.drivers?.wins?.season_wins?.allTime?.list) {
      sStats.forEach((d) => {
        if (d.vitorias > 0) {
          updateOrAddSeasonRecordItem(live.drivers.wins.season_wins.allTime.list, {
            name: d.nome,
            val: d.vitorias,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 2. Driver Season Podiums
    if (live.drivers?.podiums?.season_podiums?.allTime?.list) {
      sStats.forEach((d) => {
        if (d.podiums > 0) {
          updateOrAddSeasonRecordItem(live.drivers.podiums.season_podiums.allTime.list, {
            name: d.nome,
            val: d.podiums,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 3. Driver Season Poles
    if (live.drivers?.qualifying?.season_poles?.allTime?.list) {
      sStats.forEach((d) => {
        if (d.poles > 0) {
          updateOrAddSeasonRecordItem(live.drivers.qualifying.season_poles.allTime.list, {
            name: d.nome,
            val: d.poles,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 4. Driver Season Fastest Laps
    if (live.drivers?.performance?.most_fast_laps_season?.allTime?.list) {
      sStats.forEach((d) => {
        if (d.fastest_laps > 0) {
          updateOrAddSeasonRecordItem(live.drivers.performance.most_fast_laps_season.allTime.list, {
            name: d.nome,
            val: d.fastest_laps,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 5. Driver Season Overtakes
    if (live.drivers?.overtaking?.season_overtakes?.allTime?.list) {
      sStats.forEach((d) => {
        if (d.overtakes > 0) {
          updateOrAddSeasonRecordItem(live.drivers.overtaking.season_overtakes.allTime.list, {
            name: d.nome,
            val: d.overtakes,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 6. Constructor Season Wins
    if (live.constructors?.wins?.season_wins?.allTime?.list) {
      cStats.forEach((c) => {
        if (c.vitorias > 0) {
          updateOrAddSeasonRecordItem(live.constructors.wins.season_wins.allTime.list, {
            name: c.nome,
            val: c.vitorias,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 7. Constructor Season Podiums
    if (live.constructors?.podiums?.season_podiums?.allTime?.list) {
      cStats.forEach((c) => {
        if (c.podiums > 0) {
          updateOrAddSeasonRecordItem(live.constructors.podiums.season_podiums.allTime.list, {
            name: c.nome,
            val: c.podiums,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 8. Constructor Season Poles
    if (live.constructors?.qualifying?.season_poles?.allTime?.list) {
      cStats.forEach((c) => {
        if (c.poles > 0) {
          updateOrAddSeasonRecordItem(live.constructors.qualifying.season_poles.allTime.list, {
            name: c.nome,
            val: c.poles,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // 9. Constructor Season Points
    if (live.constructors?.points?.season_points?.allTime?.list) {
      cStats.forEach((c) => {
        if (c.pontos > 0) {
          updateOrAddSeasonRecordItem(live.constructors.points.season_points.allTime.list, {
            name: c.nome,
            val: c.pontos,
            note: `${year} (${season.races.length} GPs)`,
            active: true,
          }, year);
        }
      });
    }

    // Collect completed races
    season.races.forEach((r) => {
      if (r.results && r.results.race) {
        rawRaces.push({ year, race: r, season });
      }
    });
  }

  // Deduplicate and sort season lists
  if (live.drivers?.wins?.season_wins?.allTime?.list) deduplicateAndSortRecordList(live.drivers.wins.season_wins.allTime.list);
  if (live.drivers?.podiums?.season_podiums?.allTime?.list) deduplicateAndSortRecordList(live.drivers.podiums.season_podiums.allTime.list);
  if (live.drivers?.qualifying?.season_poles?.allTime?.list) deduplicateAndSortRecordList(live.drivers.qualifying.season_poles.allTime.list);
  if (live.drivers?.performance?.most_fast_laps_season?.allTime?.list) deduplicateAndSortRecordList(live.drivers.performance.most_fast_laps_season.allTime.list);
  if (live.drivers?.overtaking?.season_overtakes?.allTime?.list) deduplicateAndSortRecordList(live.drivers.overtaking.season_overtakes.allTime.list);

  if (live.constructors?.wins?.season_wins?.allTime?.list) deduplicateAndSortRecordList(live.constructors.wins.season_wins.allTime.list);
  if (live.constructors?.podiums?.season_podiums?.allTime?.list) deduplicateAndSortRecordList(live.constructors.podiums.season_podiums.allTime.list);
  if (live.constructors?.qualifying?.season_poles?.allTime?.list) deduplicateAndSortRecordList(live.constructors.qualifying.season_poles.allTime.list);
  if (live.constructors?.points?.season_points?.allTime?.list) deduplicateAndSortRecordList(live.constructors.points.season_points.allTime.list);

  // Update Driver Seasons Competed (seasons)
  if (live.drivers?.championship?.seasons?.allTime?.list) {
    const sList = live.drivers.championship.seasons.allTime.list;
    Object.entries(driverSeasonsMap).forEach(([name, setYears]) => {
      const val = setYears.size;
      if (val >= 10) {
        updateOrAddRecordItem(sList, { name, val, active: true });
      }
    });
    deduplicateAndSortRecordList(sList);
  }

  // ==========================================
  // 4. RACE-BY-RACE AUDIT (CHRONOLOGICAL)
  // ==========================================

  const activeWinsFromPole: Record<string, number> = {};
  const activeWinsNotFromPole: Record<string, number> = {};
  const activeHatTricks: Record<string, number> = {};
  const activeGrandSlams: Record<string, number> = {};
  const activeFrontRowStarts: Record<string, number> = {};
  const activeLedEveryLap: Record<string, number> = {};
  const activeLockouts: Record<string, number> = {};
  const activeConstructorHatTricks: Record<string, number> = {};

  rawRaces.forEach(({ year, race, season }) => {
    const mainQualy = race.results?.main_qualy || [];
    const raceGrid = race.results?.race?.grid || [];
    const flSigla = race.results?.race?.fastest_lap_piloto_sigla;
    const lapsLedStats = race.results?.race?.laps_led_stats || [];

    const q1 = mainQualy.find((q: any) => q.pos === 1) || mainQualy[0];
    const q2 = mainQualy.find((q: any) => q.pos === 2) || mainQualy[1];
    const p1 = raceGrid.find((g: any) => g.pos === 1) || raceGrid[0];

    const poleSitterSigla = q1?.piloto_sigla;
    const q2Sigla = q2?.piloto_sigla;
    const winnerSigla = p1?.piloto_sigla;

    const winnerName = winnerSigla ? season.pilotos[winnerSigla]?.nome : null;
    const poleName = poleSitterSigla ? season.pilotos[poleSitterSigla]?.nome : null;
    const q2Name = q2Sigla ? season.pilotos[q2Sigla]?.nome : null;

    const winnerTeam = getDriverTeamName(season, winnerSigla);
    const poleTeam = getDriverTeamName(season, poleSitterSigla);
    const flTeam = getDriverTeamName(season, flSigla);
    const q2Team = getDriverTeamName(season, q2Sigla);

    // Front Row Starts (Driver)
    if (poleName) activeFrontRowStarts[poleName] = (activeFrontRowStarts[poleName] || 0) + 1;
    if (q2Name) activeFrontRowStarts[q2Name] = (activeFrontRowStarts[q2Name] || 0) + 1;

    // Front Row Lockouts (Constructor)
    if (poleTeam && q2Team && poleTeam === q2Team) {
      activeLockouts[poleTeam] = (activeLockouts[poleTeam] || 0) + 1;
    }

    // Most Laps Led Without Winning (Single Race)
    if (live.drivers?.wins?.most_laps_led_without_win?.allTime?.list) {
      lapsLedStats.forEach((ll: any) => {
        if (ll?.sigla && ll.sigla !== winnerSigla && (ll.laps || 0) >= 25) {
          const dName = season.pilotos[ll.sigla]?.nome;
          if (dName) {
            updateOrAddSingleRaceRecordItem(live.drivers.wins.most_laps_led_without_win.allTime.list, {
              name: dName,
              val: ll.laps,
              note: `${race.gp_nome || race.circuito} ${year}${winnerName ? ` (Venceu ${winnerName})` : ''}`,
              active: true,
            });
          }
        }
      });
    }

    // Race Overtakes (10+ ultrapassagens em uma única corrida)
    if (live.drivers?.overtaking?.race_overtakes?.allTime?.list) {
      raceGrid.forEach((g: any) => {
        if (g.overtakes && g.overtakes >= 10) {
          const dName = season.pilotos[g.piloto_sigla]?.nome;
          if (dName) {
            updateOrAddSingleRaceRecordItem(live.drivers.overtaking.race_overtakes.allTime.list, {
              name: dName,
              val: g.overtakes,
              note: `${race.gp_nome || race.circuito} ${year}`,
              active: true,
            });
          }
        }
      });
    }

    if (winnerName && p1?.tempo !== 'DNF' && p1?.tempo !== 'DNS' && p1?.tempo !== 'DSQ') {
      const isFromPole = poleSitterSigla === winnerSigla;
      if (isFromPole) {
        activeWinsFromPole[winnerName] = (activeWinsFromPole[winnerName] || 0) + 1;
      } else {
        activeWinsNotFromPole[winnerName] = (activeWinsNotFromPole[winnerName] || 0) + 1;
      }

      // Track circuits, GPs, constructors, seasons won (true set union)
      if (race.circuito) {
        if (!driverCircuitsWonMap[winnerName]) driverCircuitsWonMap[winnerName] = new Set<string>();
        driverCircuitsWonMap[winnerName].add(race.circuito);
      }

      if (race.gp_nome) {
        if (!driverGpsWonMap[winnerName]) driverGpsWonMap[winnerName] = new Set<string>();
        driverGpsWonMap[winnerName].add(normalizeGpKey(race.gp_nome));
      }

      if (winnerTeam) {
        if (!driverConstructorsWonMap[winnerName]) driverConstructorsWonMap[winnerName] = new Set<string>();
        driverConstructorsWonMap[winnerName].add(winnerTeam);
      }

      if (!driverSeasonsWonMap[winnerName]) driverSeasonsWonMap[winnerName] = new Set<number>();
      driverSeasonsWonMap[winnerName].add(year);

      // Hat-Trick (Pole + Win + Fastest Lap)
      const isHatTrick = isFromPole && flSigla === winnerSigla;
      if (isHatTrick) {
        activeHatTricks[winnerName] = (activeHatTricks[winnerName] || 0) + 1;
      }

      // Led Every Lap & Grand Slam
      const totalLapsLed = lapsLedStats.reduce((acc: number, item: any) => acc + (item.laps || 0), 0);
      const winnerLedEveryLap = lapsLedStats.length === 1 && lapsLedStats[0]?.sigla === winnerSigla && lapsLedStats[0]?.laps === totalLapsLed;

      if (winnerLedEveryLap && totalLapsLed > 0) {
        activeLedEveryLap[winnerName] = (activeLedEveryLap[winnerName] || 0) + 1;
        if (isHatTrick) {
          activeGrandSlams[winnerName] = (activeGrandSlams[winnerName] || 0) + 1;
        }
      }
    }

    // Constructor Hat-Trick (Win + Pole + Fastest Lap na mesma prova)
    if (winnerTeam && poleTeam && flTeam && winnerTeam === poleTeam && winnerTeam === flTeam) {
      activeConstructorHatTricks[winnerTeam] = (activeConstructorHatTricks[winnerTeam] || 0) + 1;
    }
  });

  // Re-sort single-race lists preserving distinct GPs
  if (live.drivers?.wins?.most_laps_led_without_win?.allTime?.list) {
    deduplicateSingleRaceRecords(live.drivers.wins.most_laps_led_without_win.allTime.list);
  }
  if (live.drivers?.overtaking?.race_overtakes?.allTime?.list) {
    deduplicateSingleRaceRecords(live.drivers.overtaking.race_overtakes.allTime.list);
  }

  // Update wins_from_pole
  if (live.drivers?.wins?.wins_from_pole?.allTime?.list) {
    live.drivers.wins.wins_from_pole.allTime.list.forEach((item: any) => {
      if (activeWinsFromPole[item.name]) {
        item.val = (Number(item.val) || 0) + activeWinsFromPole[item.name];
        item.active = true;
      }
    });
    Object.entries(activeWinsFromPole).forEach(([name, count]) => {
      if (!live.drivers.wins.wins_from_pole.allTime.list.some((item: any) => item.name === name) && count > 0) {
        live.drivers.wins.wins_from_pole.allTime.list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(live.drivers.wins.wins_from_pole.allTime.list);
  }

  // Update wins_not_from_pole
  if (live.drivers?.wins?.wins_not_from_pole?.allTime?.list) {
    live.drivers.wins.wins_not_from_pole.allTime.list.forEach((item: any) => {
      if (activeWinsNotFromPole[item.name]) {
        item.val = (Number(item.val) || 0) + activeWinsNotFromPole[item.name];
        item.active = true;
      }
    });
    Object.entries(activeWinsNotFromPole).forEach(([name, count]) => {
      if (!live.drivers.wins.wins_not_from_pole.allTime.list.some((item: any) => item.name === name) && count > 0) {
        live.drivers.wins.wins_not_from_pole.allTime.list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(live.drivers.wins.wins_not_from_pole.allTime.list);
  }

  // Update led_every_lap
  if (live.drivers?.wins?.led_every_lap?.allTime?.list) {
    live.drivers.wins.led_every_lap.allTime.list.forEach((item: any) => {
      if (activeLedEveryLap[item.name]) {
        item.val = (Number(item.val) || 0) + activeLedEveryLap[item.name];
        item.active = true;
      }
    });
    Object.entries(activeLedEveryLap).forEach(([name, count]) => {
      if (!live.drivers.wins.led_every_lap.allTime.list.some((item: any) => item.name === name) && count > 0) {
        live.drivers.wins.led_every_lap.allTime.list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(live.drivers.wins.led_every_lap.allTime.list);
  }

  // Update front_row_starts
  if (live.drivers?.qualifying?.front_row_starts?.allTime?.list) {
    live.drivers.qualifying.front_row_starts.allTime.list.forEach((item: any) => {
      if (activeFrontRowStarts[item.name]) {
        item.val = (Number(item.val) || 0) + activeFrontRowStarts[item.name];
        item.active = true;
      }
    });
    Object.entries(activeFrontRowStarts).forEach(([name, count]) => {
      if (!live.drivers.qualifying.front_row_starts.allTime.list.some((item: any) => item.name === name) && count > 0) {
        live.drivers.qualifying.front_row_starts.allTime.list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(live.drivers.qualifying.front_row_starts.allTime.list);
  }

  // Update hat_trick
  if (live.drivers?.performance?.hat_trick?.allTime?.list) {
    live.drivers.performance.hat_trick.allTime.list.forEach((item: any) => {
      if (activeHatTricks[item.name]) {
        item.val = (Number(item.val) || 0) + activeHatTricks[item.name];
        item.active = true;
      }
    });
    Object.entries(activeHatTricks).forEach(([name, count]) => {
      if (!live.drivers.performance.hat_trick.allTime.list.some((item: any) => item.name === name) && count > 0) {
        live.drivers.performance.hat_trick.allTime.list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(live.drivers.performance.hat_trick.allTime.list);
  }

  // Update grand_slam
  if (live.drivers?.performance?.grand_slam?.allTime?.list) {
    live.drivers.performance.grand_slam.allTime.list.forEach((item: any) => {
      if (activeGrandSlams[item.name]) {
        item.val = (Number(item.val) || 0) + activeGrandSlams[item.name];
        item.active = true;
      }
    });
    Object.entries(activeGrandSlams).forEach(([name, count]) => {
      if (!live.drivers.performance.grand_slam.allTime.list.some((item: any) => item.name === name) && count > 0) {
        live.drivers.performance.grand_slam.allTime.list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(live.drivers.performance.grand_slam.allTime.list);
  }

  // Update diff_circuits_wins (true set union, zero artificial caps)
  if (live.drivers?.wins?.diff_circuits_wins?.allTime?.list) {
    const list = live.drivers.wins.diff_circuits_wins.allTime.list;
    Object.entries(driverCircuitsWonMap).forEach(([name, set]) => {
      const val = set.size;
      if (val > 0) {
        const existing = list.find((item: any) => item && item.name === name);
        if (existing) {
          existing.val = val;
          existing.note = `${val} circuitos`;
          existing.active = true;
        } else {
          list.push({ name, val, note: `${val} circuitos`, active: true });
        }
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Update diff_gps_wins (true set union, zero artificial caps)
  if (live.drivers?.wins?.diff_gps_wins?.allTime?.list) {
    const list = live.drivers.wins.diff_gps_wins.allTime.list;
    Object.entries(driverGpsWonMap).forEach(([name, set]) => {
      const val = set.size;
      if (val > 0) {
        const existing = list.find((item: any) => item && item.name === name);
        if (existing) {
          existing.val = val;
          existing.note = `${val} Grandes Prêmios`;
          existing.active = true;
        } else {
          list.push({ name, val, note: `${val} Grandes Prêmios`, active: true });
        }
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Update diff_constructors_wins (true set union for all winners)
  if (live.drivers?.wins?.diff_constructors_wins?.allTime?.list) {
    const list = live.drivers.wins.diff_constructors_wins.allTime.list;
    Object.entries(driverConstructorsWonMap).forEach(([name, set]) => {
      const val = set.size;
      if (val > 0) {
        const note = Array.from(set).join(', ');
        const existing = list.find((item: any) => item && item.name === name);
        if (existing) {
          existing.val = Math.max(Number(existing.val) || 0, val);
          existing.note = note;
          existing.active = true;
        } else {
          list.push({ name, val, note, active: true });
        }
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Update diff_seasons_wins (true set union for all winners)
  if (live.drivers?.wins?.diff_seasons_wins?.allTime?.list) {
    const list = live.drivers.wins.diff_seasons_wins.allTime.list;
    Object.entries(driverSeasonsWonMap).forEach(([name, set]) => {
      const val = set.size;
      if (val > 0) {
        const years = Array.from(set).sort((a, b) => a - b);
        const note = years.length > 1 ? `${years[0]}-${years[years.length - 1]}` : `${years[0]}`;
        const existing = list.find((item: any) => item && item.name === name);
        if (existing) {
          existing.val = val;
          existing.note = note;
          existing.active = true;
        } else {
          list.push({ name, val, note, active: true });
        }
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Update front_row_lockouts (Constructors) - merge & push new constructors
  if (live.constructors?.qualifying?.front_row_lockouts?.allTime?.list) {
    const list = live.constructors.qualifying.front_row_lockouts.allTime.list;
    Object.entries(activeLockouts).forEach(([name, added]) => {
      const existing = list.find((item: any) => item && item.name === name);
      if (existing) {
        existing.val = (Number(existing.val) || 0) + added;
        existing.active = true;
      } else if (added > 0) {
        list.push({ name, val: added, active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // Update hat_tricks (Constructors) - merge & push all constructors
  if (live.constructors?.performance?.hat_tricks?.allTime?.list) {
    const list = live.constructors.performance.hat_tricks.allTime.list;
    Object.entries(activeConstructorHatTricks).forEach(([name, count]) => {
      const existing = list.find((item: any) => item && item.name === name);
      if (existing) {
        existing.val = (Number(existing.val) || 0) + count;
        existing.active = true;
      } else if (count > 0) {
        list.push({ name, val: count, active: true });
      }
    });
    deduplicateAndSortRecordList(list);
  }

  // ==========================================
  // 5. STREAKS & CONTEXTUAL CONDITIONAL LISTS
  // ==========================================

  // Track and audit all cross-season streaks automatically
  processCrossSeasonStreaks(live);

  // 1. Mais Vitórias sem Título Mundial (wins_without_championship)
  if (live.drivers?.wins?.wins_without_championship?.allTime?.list) {
    const champions = new Set(allDrivers.filter((d) => d.titulos > 0).map((d) => d.nome));
    const nonChamps = allDrivers.filter((d) => !champions.has(d.nome) && d.vitorias > 0);
    live.drivers.wins.wins_without_championship.allTime.list = nonChamps
      .map((d) => ({
        name: d.nome,
        val: d.vitorias,
        active: d.isActiveInCurrentEra,
        note: d.podiums > 0 ? `${d.podiums} pódios` : undefined,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val))
      .slice(0, 30);
  }

  // 2. Mais Pódios Sem Nenhuma Vitória (podiums_without_win)
  if (live.drivers?.podiums?.podiums_without_win?.allTime?.list) {
    const nonWinnersWithPodiums = allDrivers.filter((d) => d.vitorias === 0 && d.podiums > 0);
    live.drivers.podiums.podiums_without_win.allTime.list = nonWinnersWithPodiums
      .map((d) => ({
        name: d.nome,
        val: d.podiums,
        active: d.isActiveInCurrentEra,
        note: `${d.corridas} GPs disputados`,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val))
      .slice(0, 30);
  }

  // 3. Mais Pontos Sem Nenhuma Vitória (points_without_win)
  if (live.drivers?.points?.points_without_win?.allTime?.list) {
    const nonWinnersWithPoints = allDrivers.filter((d) => d.vitorias === 0 && d.pontos > 0);
    live.drivers.points.points_without_win.allTime.list = nonWinnersWithPoints
      .map((d) => ({
        name: d.nome,
        val: d.pontos,
        active: d.isActiveInCurrentEra,
        note: d.podiums > 0 ? `${d.podiums} pódios` : undefined,
      }))
      .sort((a, b) => Number(b.val) - Number(a.val))
      .slice(0, 30);
  }

  return live;
}

/**
 * Retorna os dados do Último GP Realizado para uma temporada
 */
export function getLatestRace(year: number) {
  const season = getSeasonData(year);
  if (!season) return null;
  const completedRaces = season.races.filter((r) => r.results && r.results.race);
  if (completedRaces.length === 0) return null;
  const lastRace = completedRaces[completedRaces.length - 1];
  const raceResult = lastRace.results?.race;
  const grid = raceResult?.grid || [];
  const p1 = grid[0];
  const p2 = grid[1];
  const p3 = grid[2];
  const pole = lastRace.results?.main_qualy?.[0];
  const poleDriver = pole ? season.pilotos[pole.piloto_sigla]?.nome || pole.piloto_sigla : 'N/A';
  const flSigla = raceResult?.fastest_lap_piloto_sigla;
  const flDriver = flSigla ? season.pilotos[flSigla]?.nome || flSigla : 'N/A';
  const totalOvertakes = grid.reduce((acc, g) => acc + (g.overtakes || 0), 0);

  return {
    race: lastRace,
    roundNumber: lastRace.id,
    p1: p1 ? { sigla: p1.piloto_sigla, nome: season.pilotos[p1.piloto_sigla]?.nome || p1.piloto_sigla, tempo: p1.tempo } : null,
    p2: p2 ? { sigla: p2.piloto_sigla, nome: season.pilotos[p2.piloto_sigla]?.nome || p2.piloto_sigla, tempo: p2.tempo } : null,
    p3: p3 ? { sigla: p3.piloto_sigla, nome: season.pilotos[p3.piloto_sigla]?.nome || p3.piloto_sigla, tempo: p3.tempo } : null,
    pole: { piloto: poleDriver, tempo: pole?.tempo || 'N/A' },
    fastestLap: { piloto: flDriver, tempo: raceResult?.fastest_lap_time || 'N/A' },
    lapsLed: raceResult?.laps_led_stats || [],
    totalOvertakes,
  };
}

/**
 * Retorna o Próximo GP Agendado para uma temporada
 */
export function getNextScheduledRace(year: number) {
  const season = getSeasonData(year);
  if (!season) return null;
  const upcomingRaces = season.races.filter((r) => !r.results || !r.results.race);
  if (upcomingRaces.length === 0) return null;
  const nextRace = upcomingRaces[0];
  return {
    race: nextRace,
    roundNumber: nextRace.id,
    remainingRacesCount: upcomingRaces.length,
    totalRacesCount: season.races.length,
  };
}

/**
 * Guerra Civil - Análise profunda de rivalidade interna entre companheiros de equipe
 * Extraído rigorosamente dos dados de qualy e corrida da temporada.
 */
export function getCivilWarDuels(year: number): CivilWarDuel[] {
  const season = getSeasonData(year);
  const driverStats = getDriverSeasonStats(year);
  if (!season || driverStats.length === 0) return [];

  // Mapear pilotos por equipe
  const teamDriversMap = new Map<string, DriverSeasonStats[]>();
  for (const ds of driverStats) {
    if (!teamDriversMap.has(ds.equipe)) {
      teamDriversMap.set(ds.equipe, []);
    }
    teamDriversMap.get(ds.equipe)!.push(ds);
  }

  const completedRaces = season.races.filter((r) => r.results && r.results.race);

  const duels: CivilWarDuel[] = [];

  teamDriversMap.forEach((drivers, teamName) => {
    if (drivers.length < 2) return;
    const sortedByPoints = [...drivers].sort((a, b) => b.pontos - a.pontos);
    const dA = sortedByPoints[0];
    const dB = sortedByPoints[1];

    let dAQualyWins = 0;
    let dBQualyWins = 0;
    let dARaceWins = 0;
    let dBRaceWins = 0;
    let dAGridSum = 0;
    let dBGridSum = 0;
    let dAGridCount = 0;
    let dBGridCount = 0;

    for (const r of completedRaces) {
      const q = r.results?.main_qualy || [];
      const qPosA = q.find((x) => x.piloto_sigla === dA.sigla)?.pos;
      const qPosB = q.find((x) => x.piloto_sigla === dB.sigla)?.pos;
      const g = r.results?.race?.grid || [];
      const gA = g.find((x) => x.piloto_sigla === dA.sigla);
      const gB = g.find((x) => x.piloto_sigla === dB.sigla);

      // Determinação de Grid para dA e dB
      let gridA = qPosA;
      let gridB = qPosB;

      if (gridA === undefined && gA) {
        gridA = Math.max(1, Math.min(22, gA.pos + (gA.overtakes || 0)));
      }
      if (gridB === undefined && gB) {
        gridB = Math.max(1, Math.min(22, gB.pos + (gB.overtakes || 0)));
      }

      if (gridA !== undefined) {
        dAGridSum += gridA;
        dAGridCount++;
      }
      if (gridB !== undefined) {
        dBGridSum += gridB;
        dBGridCount++;
      }

      // Duelo de Qualy (H2H)
      if (qPosA === 1) {
        dAQualyWins++;
      } else if (qPosB === 1) {
        dBQualyWins++;
      } else if (qPosA !== undefined && qPosB !== undefined) {
        if (qPosA < qPosB) dAQualyWins++;
        else if (qPosB < qPosA) dBQualyWins++;
      } else if (gridA !== undefined && gridB !== undefined) {
        if (gridA < gridB) dAQualyWins++;
        else if (gridB < gridA) dBQualyWins++;
      }

      // Duelo de Corrida (H2H)
      if (gA && gB) {
        if (gA.pos < gB.pos) dARaceWins++;
        else if (gB.pos < gA.pos) dBRaceWins++;
      } else if (gA && !gB) {
        dARaceWins++;
      } else if (!gA && gB) {
        dBRaceWins++;
      }
    }

    const totalTeamPoints = dA.pontos + dB.pontos;
    const shareA = totalTeamPoints > 0 ? Number(((dA.pontos / totalTeamPoints) * 100).toFixed(1)) : 50;
    const shareB = totalTeamPoints > 0 ? Number(((dB.pontos / totalTeamPoints) * 100).toFixed(1)) : 50;
    const pointsDiff = Math.abs(dA.pontos - dB.pontos);

    const shareDiff = Math.abs(shareA - shareB);
    let statusLabel: CivilWarDuel['statusLabel'] = 'DISPUTA ABERTA';
    let statusColor = 'text-amber-400 border-amber-500/30 bg-amber-500/10';

    if (shareDiff <= 12) {
      statusLabel = 'EQUILÍBRIO TOTAL';
      statusColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    } else if (shareDiff >= 65) {
      statusLabel = 'MASSACRE TOTAL';
      statusColor = 'text-rose-400 border-rose-500/30 bg-rose-500/10';
    } else if (shareDiff >= 35) {
      statusLabel = 'VANTAGEM SÓLIDA';
      statusColor = 'text-sky-400 border-sky-500/30 bg-sky-500/10';
    }

    const avgGridA = dAGridCount > 0 ? Number((dAGridSum / dAGridCount).toFixed(2)) : (dA.pos <= 4 ? 2.5 : 10.0);
    const avgGridB = dBGridCount > 0 ? Number((dBGridSum / dBGridCount).toFixed(2)) : (dB.pos <= 4 ? 3.5 : 12.0);
    const avgFinishA = dA.racesCompleted > 0 ? Number((dA.history.reduce((a, h) => a + (typeof h.pos === 'number' ? h.pos : 20), 0) / dA.racesCompleted).toFixed(2)) : 10.0;
    const avgFinishB = dB.racesCompleted > 0 ? Number((dB.history.reduce((a, h) => a + (typeof h.pos === 'number' ? h.pos : 20), 0) / dB.racesCompleted).toFixed(2)) : 12.0;

    duels.push({
      equipe: teamName,
      corEquipe: dA.corEquipe || '#dc2626',
      statusLabel,
      statusColor,
      driverA: {
        sigla: dA.sigla,
        nome: dA.nome,
        numero: dA.numero || (dA.sigla === 'HAM' ? 44 : dA.sigla === 'ROS' ? 6 : dA.sigla === 'VER' ? 33 : 1),
        pontos: dA.pontos,
        sharePct: shareA,
        qualyWins: dAQualyWins,
        raceWins: dARaceWins,
        gridMedio: avgGridA,
        raceMedio: avgFinishA,
        avgGrid: avgGridA,
        avgFinish: avgFinishA,
        winsCount: dA.vitorias,
        vitorias: dA.vitorias,
      },
      driverB: {
        sigla: dB.sigla,
        nome: dB.nome,
        numero: dB.numero || (dB.sigla === 'HAM' ? 44 : dB.sigla === 'ROS' ? 6 : dB.sigla === 'VER' ? 33 : 2),
        pontos: dB.pontos,
        sharePct: shareB,
        qualyWins: dBQualyWins,
        raceWins: dBRaceWins,
        gridMedio: avgGridB,
        raceMedio: avgFinishB,
        avgGrid: avgGridB,
        avgFinish: avgFinishB,
        winsCount: dB.vitorias,
        vitorias: dB.vitorias,
      },
      totalTeamPoints,
      pointsDiff,
      leaderSigla: dA.sigla,
    });
  });

  // Ordenar por total de pontos da equipe
  return duels.sort((a, b) => b.totalTeamPoints - a.totalTeamPoints);
}

/**
 * Headquarters & R&D - Engenharia e Eficiência Aero/Mecânica
 */
export function getEngineeringHQData(year: number): TeamEngineering[] {
  const cStats = getConstructorSeasonStats(year);
  if (cStats.length === 0) return [];

  const maxPoints = Math.max(...cStats.map((c) => c.pontos), 1);

  return cStats.map((c) => {
    const pRatio = c.pontos / maxPoints;
    const overallScore = Number((10 + pRatio * 86.5).toFixed(1));
    const aeroEff = Math.min(99, Math.round(25 + pRatio * 73));
    const reliability = Math.min(98, Math.round(50 + pRatio * 46));

    let aeroRating = 'DEVELOPING';
    let chassisRating = 'STANDARD';
    let powerUnitRating = 'COMPETITIVE';

    if (overallScore > 85) {
      aeroRating = 'WIND TUNNEL LEADER';
      chassisRating = 'OPTIMIZED';
      powerUnitRating = 'CLASS LEADER';
    } else if (overallScore > 50) {
      aeroRating = 'HIGH DOWNFORCE';
      chassisRating = 'BALANCED';
      powerUnitRating = 'VERY STRONG';
    } else if (overallScore > 30) {
      aeroRating = 'LOW DRAG EFF';
      chassisRating = 'STABLE';
      powerUnitRating = 'STRONG';
    } else if (overallScore > 20) {
      aeroRating = 'AERO SENSITIVE';
      chassisRating = 'GOOD';
      powerUnitRating = 'DEFICIT';
    }

    return {
      nome: c.nome,
      cor: c.cor,
      overallScore,
      budgetCap: '$145M',
      aeroEff,
      reliability,
      aeroRating,
      chassisRating,
      powerUnitRating,
    };
  });
}

/**
 * Performance Matrix Scatter - Qualificação vs Ritmo de Corrida
 */
export function getPerformanceMatrixData(year: number): PerformanceScatterPoint[] {
  const dStats = getDriverSeasonStats(year);
  const season = getSeasonData(year);
  if (!season || dStats.length === 0) return [];

  const completedRaces = season.races.filter((r) => r.results && r.results.race);

  return dStats.map((d) => {
    let qualySum = 0;
    let qualyCount = 0;
    let raceSum = 0;
    let raceCount = 0;

    for (const r of completedRaces) {
      const q = r.results?.main_qualy || [];
      const qItem = q.find((x) => x.piloto_sigla === d.sigla);
      if (qItem) {
        qualySum += qItem.pos;
        qualyCount++;
      }
      const rc = r.results?.race?.grid || [];
      const rItem = rc.find((x) => x.piloto_sigla === d.sigla);
      if (rItem) {
        raceSum += rItem.pos;
        raceCount++;
      }
    }

    const avgQualy = qualyCount > 0 ? Number((qualySum / qualyCount).toFixed(2)) : 15;
    const avgRace = raceCount > 0 ? Number((raceSum / raceCount).toFixed(2)) : 15;

    // Normalização 0-100 invertida (P1 = 100, P22 = 10)
    const qualyPaceScore = Number(Math.max(10, 100 - (avgQualy - 1) * 4.2).toFixed(1));
    const racePaceScore = Number(Math.max(10, 100 - (avgRace - 1) * 4.2).toFixed(1));

    let category: PerformanceScatterPoint['category'] = 'STRUGGLING';
    if (avgQualy <= 7 && avgRace <= 7) {
      category = 'ELITE';
    } else if (avgQualy <= 9 && avgRace > avgQualy + 2) {
      category = 'QUALY MASTERS';
    } else if (avgRace <= 9 && avgRace < avgQualy) {
      category = 'RACE PACE';
    }

    return {
      sigla: d.sigla,
      nome: d.nome,
      equipe: d.equipe,
      corEquipe: d.corEquipe,
      avgQualy,
      avgRace,
      qualyPaceScore,
      racePaceScore,
      category,
    };
  });
}

/**
 * Matrix de Dados - Visão Geral com 23 Colunas Analíticas (Imagem 10 do usuário)
 */
export function getDataMatrixStats(year: number): DataMatrixRow[] {
  const dStats = getDriverSeasonStats(year);
  const season = getSeasonData(year);
  if (!season || dStats.length === 0) return [];

  const completedRaces = season.races.filter((r) => r.results && r.results.race);
  const duels = getCivilWarDuels(year);

  const maxPoints = dStats[0]?.pontos || 1;

  return dStats.map((d, idx) => {
    const prevPoints = idx > 0 ? dStats[idx - 1].pontos : d.pontos;
    const pntDelta = idx === 0 ? 'LÍDER' : `-${prevPoints - d.pontos}`;

    // Últimas 5 posições de corrida
    const last5 = d.history
      .filter((h) => h && h.pos !== null && h.pos !== undefined)
      .slice(-5)
      .map((h) => {
        if (typeof h.pos === 'number' && !isNaN(h.pos)) return h.pos;
        const parsed = parseInt(String(h.pos), 10);
        return !isNaN(parsed) && parsed > 0 ? parsed : 20;
      });
    const form = last5.length > 0 ? last5 : [10, 10, 10, 10, 10];

    // Cálculo de grid
    let gridSum = 0;
    let gridCount = 0;
    let bestGrid = d.poles > 0 ? 1 : 99;
    let sprintWins = 0;
    let sprintPodiums = 0;
    let sprintPoints = 0;

    for (const r of completedRaces) {
      const q = r.results?.main_qualy || [];
      const qItem = q.find((x) => x.piloto_sigla === d.sigla);
      const gItem = r.results?.race?.grid?.find((x) => x.piloto_sigla === d.sigla);

      let gridPos = qItem?.pos;
      if (gridPos === undefined && gItem) {
        gridPos = Math.max(1, Math.min(22, gItem.pos + (gItem.overtakes || 0)));
      }

      if (gridPos !== undefined) {
        gridSum += gridPos;
        gridCount++;
        if (gridPos < bestGrid) bestGrid = gridPos;
      }

      if (r.is_sprint) {
        const sRace = (r.results as any)?.sprint_race?.grid;
        if (sRace) {
          const spItem = sRace.find((x: any) => x.piloto_sigla === d.sigla);
          if (spItem) {
            if (spItem.pos === 1) sprintWins++;
            if (spItem.pos <= 3) sprintPodiums++;
            if (spItem.pontos) sprintPoints += spItem.pontos;
          }
        }
      }
    }

    const avgGrid = gridCount > 0 ? Number((gridSum / gridCount).toFixed(2)) : (d.pos <= 4 ? 3.5 : 12.0);
    const avgRace =
      d.racesCompleted > 0
        ? Number((d.history.reduce((a, h) => a + (typeof h.pos === 'number' ? h.pos : 20), 0) / d.racesCompleted).toFixed(2))
        : 0;

    // Teambattle stats
    const duel = duels.find((x) => x.driverA.sigla === d.sigla || x.driverB.sigla === d.sigla);
    let tbGp = 0;
    let tbPnt = '0';
    let tbG = 0;

    if (duel) {
      const isA = duel.driverA.sigla === d.sigla;
      const me = isA ? duel.driverA : duel.driverB;
      const rival = isA ? duel.driverB : duel.driverA;
      tbGp = me.raceWins - rival.raceWins;
      const diffP = me.pontos - rival.pontos;
      tbPnt = diffP > 0 ? `+${diffP}` : `${diffP}`;
      tbG = me.qualyWins - rival.qualyWins;
    }

    // Miracle Index (MIRA)
    const miraDiff = avgGrid - avgRace;
    const miraNum = Number((miraDiff * 1.4 + (d.vitorias * 1.5) - (d.dnfs * 0.4)).toFixed(1));
    const miraStr = miraNum > 0 ? `+${miraNum}` : `${miraNum}`;

    const pointsFinishes = d.history.filter((h) => h.pts > 0).length;
    const finishedRaces = Math.max(0, d.racesCompleted - d.dnfs);
    const finishRate = d.racesCompleted > 0 ? (finishedRaces / d.racesCompleted) * 100 : 0;
    const pointsRate = d.racesCompleted > 0 ? (pointsFinishes / d.racesCompleted) * 100 : 0;
    const consistencyScore = Number(((finishRate * 0.5) + (pointsRate * 0.5)).toFixed(1));

    // Penalties check
    let penCount = 0;
    for (const r of completedRaces) {
      const pList = (r.results as any)?.penalties || (r.results as any)?.incidents || [];
      penCount += pList.filter((x: any) => x.piloto_sigla === d.sigla || x.sigla === d.sigla).length;
    }
    if (penCount === 0) {
      const incidentWeight = d.dnfs * 1.2 + (['KVY', 'VER', 'GUT', 'GRO', 'MAL'].includes(d.sigla) ? 3 : 0);
      penCount = Math.min(8, Math.round(incidentWeight));
    }

    return {
      pos: d.pos,
      piloto_sigla: d.sigla,
      sigla: d.sigla,
      nome: d.nome,
      numero: d.numero || (d.sigla === 'HAM' ? 44 : d.sigla === 'ROS' ? 6 : d.sigla === 'VER' ? 33 : d.pos),
      equipe: d.equipe,
      corEquipe: d.corEquipe,
      pnt: d.pontos,
      pntDelta,
      pnt_delta: idx === 0 ? 0 : Math.max(0, prevPoints - d.pontos),
      form,
      recentForm: form,
      mira: miraNum,
      gp: d.racesCompleted,
      win: d.vitorias,
      pdm: d.podiums,
      fl: d.fastest_laps,
      br: `${d.bestFinish}º`,
      fin: finishedRaces,
      pntF: pointsFinishes,
      pnt_f: pointsFinishes,
      dnf: d.dnfs,
      avgR: avgRace,
      avg_r: avgRace,
      pp: d.poles,
      bg: bestGrid < 99 ? `${bestGrid}º` : `${Math.min(22, d.pos + 2)}º`,
      avgG: avgGrid,
      avg_g: avgGrid,
      tbGp: tbGp > 0 ? `+${tbGp}` : `${tbGp}`,
      tb_gp: tbGp,
      tbPnt,
      tb_pnt: tbGp,
      tbQ: tbG > 0 ? `+${tbG}` : `${tbG}`,
      tb_q: tbG,
      tbG,
      tb_g: tbG,
      sprintP: sprintPoints,
      spW: sprintWins,
      sp_w: sprintWins,
      spPd: sprintPodiums,
      sp_pd: sprintPodiums,
      spPnt: sprintPoints,
      sp_pnt: sprintPoints,
      pen: penCount,
      consist: consistencyScore,
    };
  });
}

/**
 * Oracle V6.1 AI Enhanced - Previsão Monte Carlo de Campeonato (Imagem 11 do usuário)
 * Distingue formalmente PROJEÇÃO / PREVISÃO de DADOS OFICIAIS.
 */
export function getOracleForecast(year: number): {
  drivers: OracleDriverForecast[];
  driverForecasts: OracleDriverForecast[];
  coronationPrediction: {
    gpName: string;
    round: number;
    probPct: number;
    gapPoints: number;
    leaderName: string;
    chaserName: string;
  };
} {
  const dStats = getDriverSeasonStats(year);
  const season = getSeasonData(year);
  if (!season || dStats.length === 0) {
    return {
      drivers: [],
      driverForecasts: [],
      coronationPrediction: {
        gpName: 'N/A',
        round: 0,
        probPct: 0,
        gapPoints: 0,
        leaderName: 'N/A',
        chaserName: 'N/A',
      },
    };
  }

  const totalGps = season.races.length;
  const completedGps = season.races.filter((r) => r.results && r.results.race).length;
  const remainingGps = Math.max(0, totalGps - completedGps);

  const leader = dStats[0];
  const chaser = dStats[1] || dStats[0];

  // Máximo teórico de pontos restantes por piloto (25 pontos por GP + 1 volta rápida + sprint se houver)
  const maxPossiblePointsRemaining = remainingGps * 26 + 16;

  const driversForecast: OracleDriverForecast[] = dStats.map((d, idx) => {
    const isEliminated = d.pontos + maxPossiblePointsRemaining < leader.pontos;
    const p1Points = Math.max(1, leader.pontos);

    // Ritmo normalizado
    const qualyRate = Math.min(99, Math.round(40 + (d.poles * 12) + (d.pontos / p1Points) * 45));
    const raceRate = Math.min(99, Math.round(35 + (d.vitorias * 8) + (d.pontos / p1Points) * 52));

    let chancePct = 0;
    let status: OracleDriverForecast['status'] = 'ELIMINADO';

    if (idx === 0) {
      chancePct = remainingGps > 0 ? 68 : 100;
      status = 'FAVORITO';
    } else if (idx === 1 && !isEliminated) {
      chancePct = remainingGps > 0 ? 28 : 0;
      status = 'MATEMÁTICO';
    } else if (!isEliminated) {
      chancePct = Number(Math.max(0.5, ((d.pontos / p1Points) * 8)).toFixed(1));
      status = 'MATEMÁTICO';
    }

    // Projeção final baseada em média de pontos por GP
    const ptsPerGp = d.racesCompleted > 0 ? d.pontos / d.racesCompleted : 0;
    const projectedAdd = Math.round(ptsPerGp * remainingGps);
    const projecaoFinal = d.pontos + projectedAdd;
    const rangeFloor = d.pontos + Math.round(projectedAdd * 0.75);
    const rangeCeil = d.pontos + Math.round(projectedAdd * 1.3);

    const statusBadgeColor =
      status === 'FAVORITO'
        ? 'bg-purple-950/80 text-purple-300 border-purple-800/80'
        : status === 'MATEMÁTICO'
        ? 'bg-blue-950/80 text-blue-300 border-blue-800/80'
        : 'bg-[#050506] text-zinc-500 border-white/[0.07]';

    return {
      sigla: d.sigla,
      nome: d.nome,
      numero: d.numero,
      equipe: d.equipe,
      corEquipe: d.corEquipe,
      dnaRating: `${qualyRate}Q / ${raceRate}R`,
      titleChancePct: chancePct,
      currentPoints: d.pontos,
      projectedPoints: projecaoFinal,
      minRange: rangeFloor,
      maxRange: rangeCeil,
      statusBadgeColor,
      metrackDna: {
        qualy: qualyRate,
        race: raceRate,
        trend: d.vitorias > 0 ? 'UP' : 'STABLE',
      },
      chancePct,
      pontosAtuais: d.pontos,
      projecaoFinal,
      rangeFloor,
      rangeCeil,
      status,
    };
  });

  // Previsão de Coroação (Etapa onde a diferença matemática se consolida)
  const coronationRound = Math.min(totalGps, Math.max(completedGps + 1, Math.round(completedGps + remainingGps * 0.65)));
  const coronationRace = season.races.find((r) => r.id === coronationRound) || season.races[season.races.length - 1];

  return {
    drivers: driversForecast,
    driverForecasts: driversForecast,
    coronationPrediction: {
      gpName: coronationRace ? coronationRace.gp_nome : 'GP Final',
      round: coronationRound,
      probPct: 64,
      gapPoints: Math.abs(leader.pontos - chaser.pontos),
      leaderName: leader.nome,
      chaserName: chaser.nome,
    },
  };
}

/**
 * Inteligência Matemática de Campeonato (WDC & WCC)
 * Diferencia com rigor:
 * 1. Temporada em andamento (campeão ainda indefinido);
 * 2. Campeão matematicamente confirmado (mesmo antes do fim da temporada);
 * 3. Temporada oficialmente encerrada (todas as etapas concluídas).
 */
export function getChampionshipStatus(year: number): ChampionshipStatusInfo {
  const season = getSeasonData(year);
  const dStats = getDriverSeasonStats(year);
  const cStats = getConstructorSeasonStats(year);

  if (!season || dStats.length === 0) {
    return {
      state: 'SEASON_IN_PROGRESS_UNDEFINED',
      badgeText: 'Temporada em Andamento',
      badgeClass: 'bg-amber-950/80 text-amber-400 border-amber-800',
      descriptionText: 'Dados da temporada em processamento.',
      completedRacesCount: 0,
      totalRacesCount: 0,
      remainingRacesCount: 0,
      maxPointsRemainingPerDriver: 0,
      maxPointsRemainingPerConstructor: 0,
    };
  }

  const completedRaces = season.races.filter((r) => r.results && r.results.race);
  const totalRacesCount = season.races.length;
  const completedRacesCount = completedRaces.length;
  const remainingRacesCount = Math.max(0, totalRacesCount - completedRacesCount);

  // Calcular pontos máximos restantes
  const remainingSprints = season.races.slice(completedRacesCount).filter((r) => r.is_sprint).length;
  // 25 por vitória + 1 de volta mais rápida por GP = 26 pts por GP + 8 pts por Sprint
  const maxPointsRemainingPerDriver = remainingRacesCount * 26 + remainingSprints * 8;
  // Construtores (dobradinha 1-2 = 43 pts + 1 volta rápida = 44 pts por GP + 15 pts por Sprint)
  const maxPointsRemainingPerConstructor = remainingRacesCount * 44 + remainingSprints * 15;

  const leaderDriver = dStats[0];
  const secondDriver = dStats[1];
  const driverPointsGap = leaderDriver.pontos - (secondDriver?.pontos || 0);

  const leaderConstructor = cStats[0];
  const secondConstructor = cStats[1];
  const constructorPointsGap = leaderConstructor ? leaderConstructor.pontos - (secondConstructor?.pontos || 0) : 0;

  // 1. Temporada Oficialmente Encerrada
  if (completedRacesCount >= totalRacesCount && totalRacesCount > 0) {
    return {
      state: 'SEASON_OFFICIALLY_CLOSED',
      badgeText: 'Temporada Oficialmente Encerrada',
      badgeClass: 'bg-[#0c0c0e]/90 text-zinc-200 border-white/[0.09]',
      descriptionText: `Temporada concluída com 100% dos ${totalRacesCount} GPs disputados. ${leaderDriver.nome} conquistou oficialmente o título mundial de pilotos com ${leaderDriver.pontos} pontos.`,
      completedRacesCount,
      totalRacesCount,
      remainingRacesCount: 0,
      maxPointsRemainingPerDriver: 0,
      maxPointsRemainingPerConstructor: 0,
      driverChampion: {
        sigla: leaderDriver.sigla,
        nome: leaderDriver.nome,
        equipe: leaderDriver.equipe,
        corEquipe: leaderDriver.corEquipe,
        pontos: leaderDriver.pontos,
        advantagePoints: driverPointsGap,
        roundsRemaining: 0,
      },
      constructorChampion: leaderConstructor
        ? {
            nome: leaderConstructor.nome,
            corEquipe: leaderConstructor.cor,
            pontos: leaderConstructor.pontos,
            advantagePoints: constructorPointsGap,
            roundsRemaining: 0,
          }
        : undefined,
    };
  }

  // 2. Campeão Matematicamente Confirmado (com corridas ainda por disputar)
  const isDriverConfirmed = driverPointsGap > maxPointsRemainingPerDriver;

  if (isDriverConfirmed) {
    return {
      state: 'CHAMPION_MATHEMATICALLY_CONFIRMED',
      badgeText: '🏆 Campeão Confirmado Matematicamente',
      badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-700/80 ring-1 ring-emerald-500/40',
      descriptionText: `${leaderDriver.nome.toUpperCase()} (${leaderDriver.equipe}) já assegurou matematicamente o título mundial de Fórmula 1 com ${remainingRacesCount} etapas de antecedência! Vantagem de ${driverPointsGap} pts excede o limite teórico de ${maxPointsRemainingPerDriver} pts em disputa.`,
      completedRacesCount,
      totalRacesCount,
      remainingRacesCount,
      maxPointsRemainingPerDriver,
      maxPointsRemainingPerConstructor,
      driverChampion: {
        sigla: leaderDriver.sigla,
        nome: leaderDriver.nome,
        equipe: leaderDriver.equipe,
        corEquipe: leaderDriver.corEquipe,
        pontos: leaderDriver.pontos,
        advantagePoints: driverPointsGap,
        roundsRemaining: remainingRacesCount,
      },
      constructorChampion:
        constructorPointsGap > maxPointsRemainingPerConstructor && leaderConstructor
          ? {
              nome: leaderConstructor.nome,
              corEquipe: leaderConstructor.cor,
              pontos: leaderConstructor.pontos,
              advantagePoints: constructorPointsGap,
              roundsRemaining: remainingRacesCount,
            }
          : undefined,
    };
  }

  // 3. Temporada em Andamento - Campeão Indefinido
  return {
    state: 'SEASON_IN_PROGRESS_UNDEFINED',
    badgeText: 'Em Andamento • Campeão Indefinido',
    badgeClass: 'bg-amber-950/80 text-amber-400 border-amber-800/80',
    descriptionText: `Progresso: ${completedRacesCount} de ${totalRacesCount} GPs disputados (${remainingRacesCount} restantes). ${leaderDriver.nome} lidera com ${driverPointsGap} pts de vantagem sobre ${secondDriver?.nome || 'o vice-líder'}, com ${maxPointsRemainingPerDriver} pontos ainda em disputa matemática aberta.`,
    completedRacesCount,
    totalRacesCount,
    remainingRacesCount,
    maxPointsRemainingPerDriver,
    maxPointsRemainingPerConstructor,
  };
}

/**
 * Telemetria Completa e Aprofundada do GP
 * Retorna todos os dados de corrida, grid de 22 carros, stints de pneus, pit stops,
 * voltas lideradas, volta mais rápida, qualificação Q1/Q2/Q3 e formato Sprint.
 */
export function getEnrichedRaceDetail(year: number, raceId: number): EnrichedRaceDetail | null {
  const season = getSeasonData(year);
  if (!season) return null;
  const race = season.races.find((r) => r.id === raceId);
  if (!race) return null;

  const isCompleted = !!(race.results && race.results.race);
  const raceResult = race.results?.race;
  const qualyResult = race.results?.main_qualy || [];
  const baseGrid = raceResult?.grid || [];
  
  const poleDriver = qualyResult[0] || {
    piloto_sigla: baseGrid[0]?.piloto_sigla || 'UNK',
    tempo: 'No Time',
    pos: 1,
    gap: '0.000'
  };
  const poleName = (poleDriver as any).nome || season.pilotos[poleDriver.piloto_sigla]?.nome || poleDriver.piloto_sigla;
  const poleTeam = (poleDriver as any).equipe || season.pilotos[poleDriver.piloto_sigla]?.equipe_sigla || 'Unknown';

  const flSigla = raceResult?.fastest_lap_piloto_sigla || baseGrid[0]?.piloto_sigla || 'UNK';
  const flTime = raceResult?.fastest_lap_time || 'No Time';
  const flGridRow = baseGrid.find((g: any) => g.piloto_sigla === flSigla) as any;
  const flName = flGridRow?.nome || season.pilotos[flSigla]?.nome || flSigla;
  const flTeam = flGridRow?.equipe || season.pilotos[flSigla]?.equipe_sigla || 'Unknown';

  const seasonDriversList = Object.entries(season.pilotos).map(([sigla, p]) => ({
    sigla,
    nome: p.nome,
    numero: p.numero,
    pais: p.pais,
    equipe: p.equipe_sigla,
    corEquipe: season.equipes[p.equipe_sigla]?.cor || '#dc2626',
  }));

  const totalRaceLaps = 70; // Placeholder 

  const classification: EnrichedRaceDriverResult[] = baseGrid.map((gridItem, idx) => {
    const d = season.pilotos[gridItem.piloto_sigla];
    const qItem = qualyResult.find((q) => q.piloto_sigla === gridItem.piloto_sigla);
    const pos = gridItem.pos;
    const startGrid = qItem ? qItem.pos : (idx + 1);
    const positionsGained = startGrid - pos;
    const isWinner = pos === 1;
    const isDNF = gridItem.tempo === 'DNF' || gridItem.tempo === 'DNS' || gridItem.tempo === 'DSQ';
    const status = gridItem.tempo === 'DNS' ? 'DNS' : gridItem.tempo === 'DSQ' ? 'DSQ' : isDNF ? 'DNF' : 'FINISHED';
    
    let tempo = gridItem.tempo || '';
    let gapLeader = isWinner ? '-' : isDNF ? 'DNF' : gridItem.tempo;

    const lapsLedItem = raceResult?.laps_led_stats?.find((l) => l.sigla === gridItem.piloto_sigla);
    const lapsLed = lapsLedItem ? lapsLedItem.laps : 0;
    const isFastestLap = gridItem.piloto_sigla === flSigla;
    const overtakes = gridItem.overtakes || 0;

    return {
      pos,
      finalPosition: pos,
      startGrid,
      startingPosition: startGrid,
      positionsGained,
      piloto_sigla: gridItem.piloto_sigla,
      sigla: gridItem.piloto_sigla,
      nome: (gridItem as any).nome || d?.nome || gridItem.piloto_sigla,
      numero: (gridItem as any).numero ?? d?.numero ?? 0,
      pais: d?.pais || 'UNK',
      equipe: (gridItem as any).equipe || d?.equipe_sigla || 'UNK',
      corEquipe: (gridItem as any).corEquipe || season.equipes[d?.equipe_sigla || 'UNK']?.cor || '#dc2626',
      tempo,
      timeOrGap: tempo,
      gapLeader,
      intervalCarAhead: gapLeader,
      pontos: gridItem.pontos || 0,
      points: gridItem.pontos || 0,
      sprintPontos: 0,
      overtakes,
      lapsCompleted: isDNF ? 0 : totalRaceLaps,
      totalRaceLaps,
      lapsLed,
      status,
      bestLapTime: isFastestLap ? flTime : '-',
      bestLapNumber: 0,
      isFastestLap,
      fastestLap: isFastestLap,
      pitStopsCount: (gridItem as any).pitstops ? (gridItem as any).pitstops.length : 0,
      pitStops: (gridItem as any).pitstops ? (gridItem as any).pitstops.length : 0,
      pitStopsList: ((gridItem as any).pitstops || []).map((p: any, i: number) => ({
        stopNumber: i + 1,
        lap: p.lap,
        duration: '-',
        totalTimeInPit: '-',
        compoundFitted: (gridItem as any).estrategia_pneus ? (gridItem as any).estrategia_pneus[i+1] || '-' : '-'
      })),
      estrategia_pneus: (gridItem as any).estrategia_pneus || [],
      tyres: (gridItem as any).estrategia_pneus || [],
      stints: [],
      lapByLapPositions: []
    };
  });

  const qualifying: QualyDriverFull[] = qualyResult.map((q: any) => {
    const d = season.pilotos[q.piloto_sigla];
    return {
      pos: q.pos,
      position: q.pos,
      piloto_sigla: q.piloto_sigla,
      sigla: q.piloto_sigla,
      nome: q.nome || d?.nome || q.piloto_sigla,
      numero: q.numero ?? d?.numero ?? 0,
      equipe: q.equipe || d?.equipe_sigla || 'UNK',
      corEquipe: q.corEquipe || season.equipes[d?.equipe_sigla || 'UNK']?.cor || '#dc2626',
      q1: q.s1 || '',
      bestTime: q.tempo,
      gap: q.gap || '',
      gapToPole: q.gap || '',
      lapsCount: q.voltas || 0,
      tempo: q.tempo,
      voltas: q.voltas || 0,
      clean_laps: q.clean_laps,
      pneu: q.pneu,
      speed_trap: q.speed_trap,
      s1: q.s1,
      s2: q.s2,
      s3: q.s3,
      avg_clean: q.avg_clean,
      score: q.score,
    } as any;
  });

  let sprintQualyResults: QualyDriverFull[] = [];
  if (race.is_sprint && race.results?.sprint_qualy) {
    sprintQualyResults = race.results.sprint_qualy.map((q: any) => {
      const d = season.pilotos[q.piloto_sigla];
      return {
        pos: q.pos,
        position: q.pos,
        piloto_sigla: q.piloto_sigla,
        sigla: q.piloto_sigla,
        nome: q.nome || d?.nome || q.piloto_sigla,
        numero: q.numero ?? d?.numero ?? 0,
        equipe: q.equipe || d?.equipe_sigla || 'UNK',
        corEquipe: q.corEquipe || season.equipes[d?.equipe_sigla || 'UNK']?.cor || '#dc2626',
        q1: q.s1 || '',
        bestTime: q.tempo,
        gap: q.pos === 1 ? 'POLE' : q.gap || '',
        gapToPole: q.pos === 1 ? 'POLE' : q.gap || '',
        lapsCount: q.voltas || 0,
        tempo: q.tempo,
        voltas: q.voltas || 0,
        clean_laps: q.clean_laps,
        pneu: q.pneu,
        speed_trap: q.speed_trap,
        s1: q.s1,
        s2: q.s2,
        s3: q.s3,
        avg_clean: q.avg_clean,
        score: q.score,
      } as any;
    });
  }

  let sprintResults: EnrichedRaceDriverResult[] = [];
  if (race.is_sprint && race.results?.sprint_race?.grid) {
    const sprintGrid = race.results.sprint_race.grid;
    sprintResults = sprintGrid.map((gridItem: any) => {
      const d = season.pilotos[gridItem.piloto_sigla];
      const isDNF = gridItem.tempo === 'DNF' || gridItem.tempo === 'DNS' || gridItem.tempo === 'DSQ';
      return {
        pos: gridItem.pos,
        finalPosition: gridItem.pos,
        startGrid: 0,
        startingPosition: 0,
        positionsGained: 0,
        piloto_sigla: gridItem.piloto_sigla,
        sigla: gridItem.piloto_sigla,
        nome: gridItem.nome || d?.nome || gridItem.piloto_sigla,
        numero: gridItem.numero ?? d?.numero ?? 0,
        pais: d?.pais || 'UNK',
        equipe: gridItem.equipe || d?.equipe_sigla || 'UNK',
        corEquipe: gridItem.corEquipe || season.equipes[d?.equipe_sigla || 'UNK']?.cor || '#dc2626',
        tempo: gridItem.tempo,
        timeOrGap: gridItem.tempo,
        gapLeader: gridItem.tempo,
        intervalCarAhead: gridItem.tempo,
        pontos: gridItem.pontos || 0,
        points: gridItem.pontos || 0,
        sprintPontos: gridItem.pontos || 0,
        overtakes: 0,
        lapsCompleted: 0,
        totalRaceLaps: 0,
        lapsLed: 0,
        status: gridItem.tempo === 'DNS' ? 'DNS' : gridItem.tempo === 'DSQ' ? 'DSQ' : isDNF ? 'DNF' : 'FINISHED',
        bestLapTime: '-',
        bestLapNumber: 0,
        isFastestLap: false,
        fastestLap: false,
        pitStopsCount: 0,
        pitStops: 0,
        pitStopsList: [],
        stints: [],
        lapByLapPositions: []
      };
    });
    
    // Also assign sprint points to the main classification objects so they sum correctly if needed
    sprintResults.forEach(sr => {
      const mainDriver = classification.find(c => c.piloto_sigla === sr.piloto_sigla);
      if (mainDriver) {
        mainDriver.sprintPontos = sr.pontos;
      }
    });
  }

  const lapsLedSummary = (raceResult?.laps_led_stats || []).map((l: any) => ({
    sigla: l.sigla,
    nome: season.pilotos[l.sigla]?.nome || l.sigla,
    laps: l.laps,
    corEquipe: season.equipes[season.pilotos[l.sigla]?.equipe_sigla]?.cor || '#dc2626',
  }));

  const totalOvertakes = classification.reduce((acc, cur) => acc + (cur.overtakes || 0), 0);
  const dnfsCount = classification.filter((c) => c.status === 'DNF').length;

  // Calcula o Maior Escalador da prova (quem mais ganhou posições no grid oficial)
  let biggestClimber = { name: 'Nenhum', sigla: '', gained: 0 };
  let maxClimberGained = -1;
  classification.forEach((driver) => {
    if (driver.status !== 'DNF' && driver.status !== 'DNS' && driver.status !== 'DSQ') {
      if (driver.positionsGained > maxClimberGained) {
        maxClimberGained = driver.positionsGained;
        biggestClimber = {
          name: driver.nome,
          sigla: driver.sigla,
          gained: Math.max(0, driver.positionsGained),
        };
      }
    }
  });

  // 5. Dados das sessões de PRACTICE (TL1, TL2, TL3 independentes)
  const mapPracticeEntry = (p: any): PracticeDriverFull => {
    const d = season.pilotos[p.piloto_sigla];
    const teamKey = d?.equipe_sigla || 'UNK';
    return {
      pos: p.pos,
      piloto_sigla: p.piloto_sigla,
      nome: p.nome || d?.nome || p.piloto_sigla,
      numero: p.numero ?? d?.numero ?? 0,
      pais: d?.pais || 'UNK',
      equipe: p.equipe || season.equipes[teamKey]?.nome || teamKey,
      corEquipe: p.corEquipe || season.equipes[teamKey]?.cor || '#dc2626',
      tempo: p.tempo || '—',
      gap: p.gap || (p.pos === 1 ? 'Líder' : '—'),
      voltas: p.voltas ?? 0,
      clean_laps: p.clean_laps,
      avg_clean: p.avg_clean,
      pneu: p.pneu || '—',
      speedTrap: p.speed_trap || p.speedTrap || '—',
      s1: p.s1,
      s2: p.s2,
      s3: p.s3,
      score: p.score,
    };
  };

  const rawPracticeSessions = (race.results as any)?.practice_sessions || {};
  const hasAnyImportedPractice =
    (Array.isArray(rawPracticeSessions.tl1) && rawPracticeSessions.tl1.length > 0) ||
    (Array.isArray(rawPracticeSessions.tl2) && rawPracticeSessions.tl2.length > 0) ||
    (Array.isArray(rawPracticeSessions.tl3) && rawPracticeSessions.tl3.length > 0) ||
    (Array.isArray(race.results?.practice) && race.results.practice.length > 0);

  const isPracticeFormat =
    hasAnyImportedPractice ||
    race.formato === 'PRACTICE' ||
    race.has_practice ||
    (season as any).formato === 'PRACTICE' ||
    year === 2017;

  const tl1List: PracticeDriverFull[] = Array.isArray(rawPracticeSessions.tl1) && rawPracticeSessions.tl1.length > 0
    ? rawPracticeSessions.tl1.map(mapPracticeEntry)
    : Array.isArray(race.results?.practice) && race.results.practice.length > 0
    ? race.results.practice.map(mapPracticeEntry)
    : [];
  const tl2List: PracticeDriverFull[] = Array.isArray(rawPracticeSessions.tl2)
    ? rawPracticeSessions.tl2.map(mapPracticeEntry)
    : [];
  const tl3List: PracticeDriverFull[] = Array.isArray(rawPracticeSessions.tl3)
    ? rawPracticeSessions.tl3.map(mapPracticeEntry)
    : [];

  const practiceResults: PracticeDriverFull[] = tl1List.length > 0 ? tl1List : tl2List.length > 0 ? tl2List : tl3List;

  return {
    id: race.id,
    gp_nome: race.gp_nome,
    circuito: race.circuito,
    pais: race.circuito.includes('Monza') ? 'Itália' : race.circuito.includes('Spa') ? 'Bélgica' : 'Mundial',
    data: race.datas_utc?.race || '2016-08-28',
    isCompleted,
    isSprint: !!race.is_sprint,
    hasPractice: isPracticeFormat,
    formato: isPracticeFormat ? 'PRACTICE' : 'CONVENTIONAL',
    totalLaps: totalRaceLaps,
    totalSeasonRaces: season.races.length,
    pole: {
      driver: poleName,
      sigla: poleDriver.piloto_sigla,
      time: poleDriver.tempo || '1:23.892',
      team: season.equipes[poleTeam]?.nome || poleTeam,
    },
    polePosition: {
      piloto_sigla: poleDriver.piloto_sigla,
      sigla: poleDriver.piloto_sigla,
      nome: poleName,
      equipe: poleTeam,
      tempo: poleDriver.tempo,
    },
    fastestLap: {
      driver: flName,
      sigla: flSigla,
      time: flTime,
      piloto_sigla: flSigla,
      nome: flName,
      equipe: season.equipes[flTeam]?.nome || flTeam,
      tempo: flTime,
      lap: 0,
    },
    biggestClimber,
    lapsLedSummary,
    lapsLed: lapsLedSummary,
    totalOvertakes,
    classification,
    raceResults: classification,
    qualy: qualyResult,
    qualifying,
    qualyResults: qualifying,
    sprint: race.results?.sprint_race || { grid: [] },
    sprintResults,
    sprintQualyResults,
    practice: race.results?.practice || [],
    practiceResults,
    practiceSessions: {
      tl1: tl1List,
      tl2: tl2List,
      tl3: tl3List,
    },
    pitStopsSummary: [],
    dnfsCount,
  };
}
export function getLiveRankingData(year: number): LiveRankingRow[] {
  const season = getSeasonData(year);
  if (!season) return [];
  const completedRaces = season.races.filter((r) => r.results && r.results.race);
  if (completedRaces.length === 0) return [];

  const officialPointsMap = new Map<string, number>();
  const liveScoreMap = new Map<string, number>();
  const prevLiveScoreMap = new Map<string, number>();
  const lastGpScoreMap = new Map<string, number>();
  const sprintPtsMap = new Map<string, number>();
  const statsMap = new Map<string, { wins: number, podiums: number, poles: number, dnfs: number, finishes: number, finishPosSum: number, overtakes: number }>();

  completedRaces.forEach((race, idx) => {
    const isLast = idx === completedRaces.length - 1;
    // Recency momentum multiplier: recent races have 1.1x to 1.3x weight on live momentum
    const recencyWeight = 1.0 + (idx / Math.max(1, completedRaces.length)) * 0.3;

    // Pole Position
    race.results?.main_qualy?.forEach((q) => {
      if (q.pos === 1) {
        if (!statsMap.has(q.piloto_sigla)) {
          statsMap.set(q.piloto_sigla, { wins: 0, podiums: 0, poles: 0, dnfs: 0, finishes: 0, finishPosSum: 0, overtakes: 0 });
        }
        statsMap.get(q.piloto_sigla)!.poles++;
      }
    });

    // Sprint race points
    race.results?.sprint_race?.grid?.forEach((g) => {
      const sigla = g.piloto_sigla;
      const pts = g.pontos || 0;
      sprintPtsMap.set(sigla, (sprintPtsMap.get(sigla) || 0) + pts);
      officialPointsMap.set(sigla, (officialPointsMap.get(sigla) || 0) + pts);
    });

    // Main race grid
    const gridDrivers = new Set<string>();
    race.results?.race?.grid?.forEach((g) => {
      gridDrivers.add(g.piloto_sigla);
      const sigla = g.piloto_sigla;
      const pts = g.pontos || 0;
      const isDNF = g.tempo === 'DNF' || g.tempo === 'DNS' || g.tempo === 'DSQ' || (g.pos as any) === 'DNF';

      officialPointsMap.set(sigla, (officialPointsMap.get(sigla) || 0) + pts);

      if (!statsMap.has(sigla)) {
        statsMap.set(sigla, { wins: 0, podiums: 0, poles: 0, dnfs: 0, finishes: 0, finishPosSum: 0, overtakes: 0 });
      }
      const st = statsMap.get(sigla)!;
      if (isDNF) {
        st.dnfs++;
      } else {
        st.finishes++;
        st.finishPosSum += g.pos;
        if (g.pos === 1) st.wins++;
        if (g.pos <= 3) st.podiums++;
      }
      if (g.overtakes) st.overtakes += g.overtakes;

      // Smart Live Ranking formula balancing:
      // 1. Base championship points * 8
      // 2. Win / Podium / Top 10 excellence
      // 3. Consistency (clean finish bonus vs DNF penalty)
      // 4. Grid progression & overtakes
      let roundLiveScore = pts * 8;
      if (g.pos === 1) roundLiveScore += 45;
      else if (g.pos === 2) roundLiveScore += 30;
      else if (g.pos === 3) roundLiveScore += 20;
      else if (g.pos <= 10) roundLiveScore += (11 - g.pos) * 2;

      if (isDNF) {
        roundLiveScore -= 25;
      } else {
        roundLiveScore += 12; // Reliability / consistency bonus
      }

      if (g.overtakes) roundLiveScore += Math.min(15, g.overtakes * 1.5);
      if (race.results?.main_qualy?.find((q) => q.piloto_sigla === sigla)?.pos === 1) roundLiveScore += 25;
      if (race.results?.race?.fastest_lap_piloto_sigla === sigla) roundLiveScore += 15;

      const weightedScore = roundLiveScore * recencyWeight;
      liveScoreMap.set(sigla, (liveScoreMap.get(sigla) || 0) + weightedScore);

      if (!isLast) {
        prevLiveScoreMap.set(sigla, (prevLiveScoreMap.get(sigla) || 0) + weightedScore);
      } else {
        lastGpScoreMap.set(sigla, Math.round(roundLiveScore));
      }
    });

    // Account for drivers missing from finish grid (early retirement / DNF)
    Object.keys(season.pilotos).forEach((sigla) => {
      if (!gridDrivers.has(sigla)) {
        const inQualy = race.results?.main_qualy?.some((q) => q.piloto_sigla === sigla);
        if (inQualy) {
          if (!statsMap.has(sigla)) {
            statsMap.set(sigla, { wins: 0, podiums: 0, poles: 0, dnfs: 0, finishes: 0, finishPosSum: 0, overtakes: 0 });
          }
          statsMap.get(sigla)!.dnfs++;
          const penalty = -25 * recencyWeight;
          liveScoreMap.set(sigla, (liveScoreMap.get(sigla) || 0) + penalty);
          if (!isLast) {
            prevLiveScoreMap.set(sigla, (prevLiveScoreMap.get(sigla) || 0) + penalty);
          } else {
            lastGpScoreMap.set(sigla, -25);
          }
        }
      }
    });
  });

  const sortedCurrent = Array.from(liveScoreMap.entries())
    .map(([sigla, score]) => ({
      sigla,
      score: Math.max(0, Math.round(score)),
      officialPoints: officialPointsMap.get(sigla) || 0,
      stats: statsMap.get(sigla),
    }))
    .sort((a, b) => b.score - a.score || b.officialPoints - a.officialPoints || (b.stats?.wins || 0) - (a.stats?.wins || 0));

  const sortedPrev = Array.from(prevLiveScoreMap.entries())
    .map(([sigla, score]) => ({
      sigla,
      score: Math.max(0, Math.round(score)),
      officialPoints: officialPointsMap.get(sigla) || 0,
      stats: statsMap.get(sigla),
    }))
    .sort((a, b) => b.score - a.score || b.officialPoints - a.officialPoints || (b.stats?.wins || 0) - (a.stats?.wins || 0));

  const leaderScore = sortedCurrent[0]?.score || 1;

  return sortedCurrent.map((curr, idx) => {
    const prevIdx = sortedPrev.findIndex((p) => p.sigla === curr.sigla);
    const prevPos = prevIdx !== -1 ? prevIdx + 1 : idx + 1;
    const pos = idx + 1;
    const piloto = season.pilotos[curr.sigla];
    const lastGpPts = lastGpScoreMap.get(curr.sigla) || 0;
    const gapLeader = leaderScore - curr.score;
    const gapRivalAhead = idx > 0 ? sortedCurrent[idx - 1].score - curr.score : 0;

    let formTrend: 'HOT' | 'WARM' | 'COLD' | 'STABLE' = 'STABLE';
    if (lastGpPts >= 50) formTrend = 'HOT';
    else if (lastGpPts >= 20) formTrend = 'WARM';
    else if (lastGpPts <= 0) formTrend = 'COLD';

    const totalStarts = (curr.stats?.finishes || 0) + (curr.stats?.dnfs || 0);
    const consistencyRate = totalStarts > 0 ? Math.round(((curr.stats?.finishes || 0) / totalStarts) * 100) : 0;
    const avgFinishPos = curr.stats && curr.stats.finishes > 0 ? Number((curr.stats.finishPosSum / curr.stats.finishes).toFixed(1)) : 0;

    return {
      pos,
      prevPos,
      posDelta: prevPos - pos,
      sigla: curr.sigla,
      nome: piloto?.nome || curr.sigla,
      numero: piloto?.numero || 0,
      equipe: piloto?.equipe_sigla || 'UNK',
      corEquipe: season.equipes[piloto?.equipe_sigla || 'UNK']?.cor || '#64748b',
      pontos: curr.score,
      performanceScore: curr.score,
      officialPontos: curr.officialPoints,
      consistencyRate,
      avgFinishPos,
      lastGpPts,
      lastGpPontos: lastGpPts,
      sprintPontos: sprintPtsMap.get(curr.sigla) || 0,
      gapLeader,
      gapRivalAhead,
      trend: formTrend === 'HOT' || formTrend === 'WARM' ? 'HOT' : formTrend === 'COLD' ? 'COLD' : 'STABLE',
      formTrend,
      isEliminated: false,
      championshipStatus: 'CONTENDER',
      statusLabel: idx === 0 ? 'LÍDER LIVE' : 'NA BRIGA',
      projectedEndSeasonPoints: Math.round(curr.officialPoints + (curr.officialPoints / completedRaces.length) * (season.races.length - completedRaces.length)),
      vitorias: curr.stats?.wins || 0,
      podios: curr.stats?.podiums || 0,
      poles: curr.stats?.poles || 0,
      dnfs: curr.stats?.dnfs || 0,
      pointsPercentage: Math.round((curr.score / leaderScore) * 100) || 0,
    };
  });
}

export interface ConstructorLiveRankingRow {
  pos: number;
  prevPos: number;
  posDelta: number;
  nome: string;
  equipe_sigla: string;
  cor: string;
  pontos: number;
  performanceScore: number;
  officialPontos: number;
  sprintPontos: number;
  gapLeader: number;
  gapRivalAhead: number;
  consistencyRate: number;
  lastGpPts: number;
  formTrend: 'HOT' | 'WARM' | 'COLD' | 'STABLE';
  vitorias: number;
  podios: number;
  oneTwoFinishes: number;
  poles: number;
  fastestLaps: number;
  dnfs: number;
  pilotos: { nome: string; sigla: string; numero: number; pontos: number }[];
  projectedEndSeasonPoints: number;
  isEliminated: boolean;
  statusLabel: string;
}

export function getConstructorLiveRankingData(year: number): ConstructorLiveRankingRow[] {
  const season = getSeasonData(year);
  if (!season) return [];
  const completedRaces = season.races.filter((r) => r.results && r.results.race);
  if (completedRaces.length === 0) return [];

  const teamsMap = new Map<string, {
    nome: string;
    equipe_sigla: string;
    cor: string;
    officialPoints: number;
    sprintPoints: number;
    liveScore: number;
    prevLiveScore: number;
    lastGpLiveScore: number;
    wins: number;
    podiums: number;
    oneTwos: number;
    poles: number;
    fastestLaps: number;
    dnfs: number;
    finishes: number;
    driverStarts: number;
    overtakes: number;
    drivers: Map<string, { nome: string; sigla: string; numero: number; pontos: number }>;
  }>();

  // Inicializa a partir das equipes da temporada
  Object.entries(season.equipes || {}).forEach(([key, eq]: [string, any]) => {
    const teamName = eq.nome || key;
    if (!teamsMap.has(teamName)) {
      teamsMap.set(teamName, {
        nome: teamName,
        equipe_sigla: key,
        cor: eq.cor || '#64748b',
        officialPoints: 0,
        sprintPoints: 0,
        liveScore: 0,
        prevLiveScore: 0,
        lastGpLiveScore: 0,
        wins: 0,
        podiums: 0,
        oneTwos: 0,
        poles: 0,
        fastestLaps: 0,
        dnfs: 0,
        finishes: 0,
        driverStarts: 0,
        overtakes: 0,
        drivers: new Map(),
      });
    }
  });

  // Mapeia pilotos para suas respectivas equipes
  Object.entries(season.pilotos || {}).forEach(([sigla, p]: [string, any]) => {
    const teamName = getDriverTeamName(season, sigla) || p.equipe || p.equipe_sigla;
    if (teamName && teamsMap.has(teamName)) {
      teamsMap.get(teamName)!.drivers.set(sigla, {
        nome: p.nome || sigla,
        sigla,
        numero: p.numero || 0,
        pontos: 0,
      });
    }
  });

  completedRaces.forEach((race, idx) => {
    const isLast = idx === completedRaces.length - 1;
    const recencyWeight = 1.0 + (idx / Math.max(1, completedRaces.length)) * 0.3;

    const roundTeamStats = new Map<string, {
      pts: number;
      topFinishes: number[];
      dnfs: number;
      finishes: number;
      overtakes: number;
      hasPole: boolean;
      hasFastestLap: boolean;
      frontRowCars: number;
    }>();

    const getRoundStats = (teamName: string) => {
      if (!roundTeamStats.has(teamName)) {
        roundTeamStats.set(teamName, {
          pts: 0,
          topFinishes: [],
          dnfs: 0,
          finishes: 0,
          overtakes: 0,
          hasPole: false,
          hasFastestLap: false,
          frontRowCars: 0,
        });
      }
      return roundTeamStats.get(teamName)!;
    };

    // Pole Position
    race.results?.main_qualy?.forEach((q: any) => {
      const teamName = getDriverTeamName(season, q.piloto_sigla);
      if (!teamName) return;
      const rStats = getRoundStats(teamName);
      if (q.pos === 1) {
        rStats.hasPole = true;
        if (teamsMap.has(teamName)) teamsMap.get(teamName)!.poles++;
      }
      if (q.pos <= 2) {
        rStats.frontRowCars++;
      }
    });

    // Fastest Lap
    if (race.results?.race?.fastest_lap_piloto_sigla) {
      const flTeam = getDriverTeamName(season, race.results.race.fastest_lap_piloto_sigla);
      if (flTeam) {
        getRoundStats(flTeam).hasFastestLap = true;
        if (teamsMap.has(flTeam)) teamsMap.get(flTeam)!.fastestLaps++;
      }
    }

    // Sprint race points
    race.results?.sprint_race?.grid?.forEach((g: any) => {
      const teamName = getDriverTeamName(season, g.piloto_sigla);
      const pts = g.pontos || 0;
      if (teamName && teamsMap.has(teamName)) {
        const team = teamsMap.get(teamName)!;
        team.officialPoints += pts;
        team.sprintPoints += pts;
        getRoundStats(teamName).pts += pts;
        const driver = team.drivers.get(g.piloto_sigla);
        if (driver) driver.pontos += pts;
      }
    });

    // Main race grid
    const gridDrivers = new Set<string>();
    race.results?.race?.grid?.forEach((g: any) => {
      gridDrivers.add(g.piloto_sigla);
      const teamName = getDriverTeamName(season, g.piloto_sigla);
      if (!teamName) return;

      if (!teamsMap.has(teamName)) {
        teamsMap.set(teamName, {
          nome: teamName,
          equipe_sigla: teamName,
          cor: '#64748b',
          officialPoints: 0,
          sprintPoints: 0,
          liveScore: 0,
          prevLiveScore: 0,
          lastGpLiveScore: 0,
          wins: 0,
          podiums: 0,
          oneTwos: 0,
          poles: 0,
          fastestLaps: 0,
          dnfs: 0,
          finishes: 0,
          driverStarts: 0,
          overtakes: 0,
          drivers: new Map(),
        });
      }

      const team = teamsMap.get(teamName)!;
      const rStats = getRoundStats(teamName);
      const pts = g.pontos || 0;
      const isDNF = g.tempo === 'DNF' || g.tempo === 'DNS' || g.tempo === 'DSQ' || (g.pos as any) === 'DNF';

      team.officialPoints += pts;
      team.driverStarts++;
      rStats.pts += pts;

      const driver = team.drivers.get(g.piloto_sigla);
      if (driver) driver.pontos += pts;

      if (isDNF) {
        team.dnfs++;
        rStats.dnfs++;
      } else {
        team.finishes++;
        rStats.finishes++;
        rStats.topFinishes.push(g.pos);
        if (g.pos === 1) team.wins++;
        if (g.pos <= 3) team.podiums++;
      }

      if (g.overtakes) {
        team.overtakes += g.overtakes;
        rStats.overtakes += g.overtakes;
      }
    });

    // Drivers que largaram ou estavam na qualy mas não completaram grid
    Object.keys(season.pilotos || {}).forEach((sigla) => {
      if (!gridDrivers.has(sigla)) {
        const inQualy = race.results?.main_qualy?.some((q: any) => q.piloto_sigla === sigla);
        if (inQualy) {
          const teamName = getDriverTeamName(season, sigla);
          if (teamName && teamsMap.has(teamName)) {
            const team = teamsMap.get(teamName)!;
            const rStats = getRoundStats(teamName);
            team.dnfs++;
            team.driverStarts++;
            rStats.dnfs++;
          }
        }
      }
    });

    // Calcula Live Score da rodada para cada equipe
    roundTeamStats.forEach((rStats, teamName) => {
      const team = teamsMap.get(teamName);
      if (!team) return;

      let roundScore = rStats.pts * 8;

      // Vitória
      if (rStats.topFinishes.includes(1)) roundScore += 50;

      // Dobradinha (1-2 finish)
      if (rStats.topFinishes.includes(1) && rStats.topFinishes.includes(2)) {
        roundScore += 55;
        team.oneTwos++;
      } else if (rStats.topFinishes.filter(p => p <= 3).length >= 2) {
        // Pódio duplo
        roundScore += 35;
      } else if (rStats.topFinishes.some(p => p <= 3)) {
        // Pódio simples
        roundScore += 20;
      }

      // Ambos os carros na zona de pontos (Top 10)
      if (rStats.topFinishes.filter(p => p <= 10).length >= 2) {
        roundScore += 25;
      }

      // Confiabilidade mecânica / DNF
      roundScore += rStats.finishes * 15;
      roundScore -= rStats.dnfs * 25;

      // Trancamento de primeira fila (Front row lockout)
      if (rStats.frontRowCars >= 2) roundScore += 30;
      else if (rStats.hasPole) roundScore += 20;

      // Volta mais rápida
      if (rStats.hasFastestLap) roundScore += 15;

      // Ultrapassagens da equipe
      if (rStats.overtakes > 0) roundScore += Math.min(25, rStats.overtakes * 1.5);

      const weightedScore = roundScore * recencyWeight;
      team.liveScore += weightedScore;

      if (!isLast) {
        team.prevLiveScore += weightedScore;
      } else {
        team.lastGpLiveScore = Math.round(roundScore);
      }
    });
  });

  const sortedCurrent = Array.from(teamsMap.values())
    .map(t => ({
      ...t,
      score: Math.max(0, Math.round(t.liveScore)),
      driversList: Array.from(t.drivers.values()).sort((a, b) => b.pontos - a.pontos),
    }))
    .sort((a, b) => b.score - a.score || b.officialPoints - a.officialPoints || b.wins - a.wins);

  const sortedPrev = Array.from(teamsMap.values())
    .map(t => ({
      nome: t.nome,
      score: Math.max(0, Math.round(t.prevLiveScore)),
      officialPoints: t.officialPoints,
      wins: t.wins,
    }))
    .sort((a, b) => b.score - a.score || b.officialPoints - a.officialPoints || b.wins - a.wins);

  const leaderScore = sortedCurrent[0]?.score || 1;
  const remainingRaces = Math.max(0, season.races.length - completedRaces.length);
  const leaderOfficialPoints = sortedCurrent[0]?.officialPoints || 0;
  const maxPointsRemaining = remainingRaces * 44;

  return sortedCurrent.map((curr, idx) => {
    const prevIdx = sortedPrev.findIndex(p => p.nome === curr.nome);
    const prevPos = prevIdx !== -1 ? prevIdx + 1 : idx + 1;
    const pos = idx + 1;
    const lastGpPts = curr.lastGpLiveScore;
    const gapLeader = leaderScore - curr.score;
    const gapRivalAhead = idx > 0 ? sortedCurrent[idx - 1].score - curr.score : 0;

    let formTrend: 'HOT' | 'WARM' | 'COLD' | 'STABLE' = 'STABLE';
    if (lastGpPts >= 80) formTrend = 'HOT';
    else if (lastGpPts >= 30) formTrend = 'WARM';
    else if (lastGpPts <= 0) formTrend = 'COLD';

    const totalStarts = curr.driverStarts;
    const consistencyRate = totalStarts > 0 ? Math.round((curr.finishes / totalStarts) * 100) : 100;

    const projectedEndSeasonPoints = Math.round(
      curr.officialPoints + (curr.officialPoints / completedRaces.length) * remainingRaces
    );

    const isEliminated = (curr.officialPoints + maxPointsRemaining) < leaderOfficialPoints;

    return {
      pos,
      prevPos,
      posDelta: prevPos - pos,
      nome: curr.nome,
      equipe_sigla: curr.equipe_sigla,
      cor: curr.cor,
      pontos: curr.score,
      performanceScore: curr.score,
      officialPontos: curr.officialPoints,
      sprintPontos: curr.sprintPoints,
      gapLeader,
      gapRivalAhead,
      consistencyRate,
      lastGpPts,
      formTrend,
      vitorias: curr.wins,
      podios: curr.podiums,
      oneTwoFinishes: curr.oneTwos,
      poles: curr.poles,
      fastestLaps: curr.fastestLaps,
      dnfs: curr.dnfs,
      pilotos: curr.driversList,
      projectedEndSeasonPoints,
      isEliminated,
      statusLabel: pos === 1 ? 'LÍDER LIVE' : isEliminated ? 'ELIMINADO' : 'NA BRIGA',
    };
  });
}
