// src/components/PaceAnalyticsHub.jsx
// Central Profissional de Desempenho e Ritmo Médio das Equipes (F1 Team Pace & Gap Analysis)
// Apresentação limpa, focada em deltas por volta (s/lap) em relação ao Best Car da etapa e temporada,
// acompanhada de Resumo Oficial da Temporada (Wins, Poles, Fastest Laps, Sprints & Podiums).
import React, { useState, useMemo, useEffect } from 'react';
import { 
  getSeasonData, 
  getEnrichedRaceDetail 
} from '../services/f1DataEngine';
import { 
  loadTelemetryAnalysisFromStorage,
  clearTelemetryForRace,
  hasTelemetryForRace
} from '../services/telemetryPaceAnalyzer';
import { TeamLogo } from './TeamLogo';
import { getCircuitDetails } from '../services/circuitDatabase';
import { getAllCompactSessionsSync } from '../services/telemetryVault';
import { DeepTelemetryLab } from './DeepTelemetryLab';
import { 
  TrendingUp, 
  Zap, 
  ArrowUpRight, 
  ArrowDownRight, 
  Minus, 
  Award, 
  Gauge,
  ChevronRight,
  Database,
  Layers,
  Activity,
  CheckCircle2,
  Calendar,
  Trophy,
  Timer,
  Flag,
  Flame,
  Search,
  Filter,
  Trash2
} from 'lucide-react';

const DRIVER_COUNTRY_FLAGS = {
  HAM: '🇬🇧',
  BOT: '🇫🇮',
  VET: '🇩🇪',
  RAI: '🇫🇮',
  RIC: '🇦🇺',
  VER: '🇳🇱',
  PER: '🇲🇽',
  OCO: '🇫🇷',
  MAS: '🇧🇷',
  STR: '🇨🇦',
  HUL: '🇩🇪',
  PAL: '🇬🇧',
  SAI: '🇪🇸',
  KVY: '🇷🇺',
  GRO: '🇫🇷',
  MAG: '🇩🇰',
  ALO: '🇪🇸',
  VAN: '🇧🇪',
  WEH: '🇩🇪',
  ERI: '🇸🇪',
  ROS: '🇩🇪',
  HAR: '🇳🇿',
  GAS: '🇫🇷',
  GIO: '🇮🇹',
  DIR: '🇬🇧'
};

const cleanGpName = (raw) => {
  if (!raw) return '';
  let name = raw.replace(/^GP (da|do|de|dos|das) /i, '').trim();
  const map = {
    'Austrália': 'Australia',
    'China': 'China',
    'Japão': 'Japan',
    'Grã-Bretanha': 'Great Britain',
    'Estados Unidos': 'United States',
    'Espanha': 'Spain',
    'Canadá': 'Canada',
    'Bélgica': 'Belgium',
    'Itália': 'Italy',
    'Singapura': 'Singapore',
    'México': 'Mexico',
    'Malásia': 'Malaysia',
    'Azerbaijão': 'Azerbaijan',
    'Áustria': 'Austria',
    'Hungria': 'Hungary',
    'Rússia': 'Russia',
    'Mônaco': 'Monaco',
    'São Paulo': 'Brazil',
    'França': 'France',
    'Alemanha': 'Germany',
    'Holanda': 'Netherlands',
    'Arábia Saudita': 'Saudi Arabia',
    'Emilia-Romagna': 'Emilia-Romagna',
    'Abu Dhabi': 'Abu Dhabi',
    'Bahrain': 'Bahrain'
  };
  return map[name] || name;
};

export function PaceAnalyticsHub({ selectedYear, onSelectDriver, onSelectConstructor }) {
  const [updateTick, setUpdateTick] = useState(0);

  // Escuta atualizações de telemetria, cofre e temporada em tempo real para redesenho reativo instantâneo
  useEffect(() => {
    const handleSeasonUpdate = () => {
      setUpdateTick((prev) => prev + 1);
    };
    window.addEventListener('f1_season_updated', handleSeasonUpdate);
    window.addEventListener('f1_vault_updated', handleSeasonUpdate);
    return () => {
      window.removeEventListener('f1_season_updated', handleSeasonUpdate);
      window.removeEventListener('f1_vault_updated', handleSeasonUpdate);
    };
  }, []);

  const vaultSessionsCount = useMemo(
    () => getAllCompactSessionsSync().length,
    [selectedYear, updateTick]
  );

  const season = useMemo(() => getSeasonData(selectedYear), [selectedYear, updateTick]);
  const races = season?.races || [];
  const rawEquipes = season?.equipes || {};

  // Modo de Escopo: 'season' (Temporada Completa), 'last3' (Últimas 3 Corridas), 'single' (GP Individual)
  const [scopeMode, setScopeMode] = useState('season');
  const [selectedSingleRaceId, setSelectedSingleRaceId] = useState(1);
  
  // Métrica ativa: 'secPerLap' (+s/lap) ou 'percent' (+%)
  const [paceMetric, setPaceMetric] = useState('secPerLap');
  
  // Abas de Análise: 'gaps' (Diferença de Desempenho), 'evolution' (Evolução por GP), 'deepTelemetry' (Telemetria RaceReport)
  const [activeTab, setActiveTab] = useState('gaps');

  // Filtro de categorias no Resumo da Temporada
  const [summaryFilter, setSummaryFilter] = useState('all');
  const [summarySearch, setSummarySearch] = useState('');

  // Interatividade do gráfico de evolução
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [focusedTeam, setFocusedTeam] = useState(null);

  // -------------------------------------------------------------------------
  // 1. DEDUPLICAÇÃO E NORMALIZAÇÃO ESTREITA DE EQUIPES DO ANO ATIVO
  // -------------------------------------------------------------------------
  const canonicalTeams = useMemo(() => {
    const rawKeys = Object.keys(rawEquipes).filter(k => !k.toLowerCase().includes('independente'));
    if (rawKeys.length > 0) {
      const seen = new Set();
      const unique = [];
      for (const k of rawKeys) {
        const normKey = k.trim();
        const low = normKey.toLowerCase();
        if (!seen.has(low) && !low.includes('independente')) {
          seen.add(low);
          unique.push(normKey);
        }
      }
      return unique;
    }
    return [
      'Mercedes', 'Ferrari', 'Red Bull', 'Racing Point', 
      'Williams', 'Renault', 'Toro Rosso', 'Haas', 'McLaren', 'Sauber'
    ];
  }, [rawEquipes]);

  // Identifica a chave oficial da equipe de Silverstone no ano ativo (evita duplicar Racing Point com Force India)
  const canonicalSilverstoneTeam = useMemo(() => {
    const hasRacingPoint = canonicalTeams.some(t => t.toLowerCase().includes('racing point'));
    if (hasRacingPoint) return 'Racing Point';
    const hasForceIndia = canonicalTeams.some(t => t.toLowerCase().includes('force india'));
    if (hasForceIndia) return 'Force India';
    return canonicalTeams.find(t => t.toLowerCase().includes('aston')) || 'Racing Point';
  }, [canonicalTeams]);

  const normalizeTeamKey = (key) => {
    if (!key || key.toLowerCase().includes('independente')) return canonicalTeams[0] || 'Mercedes';
    const lower = key.toLowerCase().trim();
    if (lower.includes('racing point') || lower.includes('force india') || lower === 'for') {
      return canonicalSilverstoneTeam;
    }
    if (lower.includes('mercedes') || lower === 'mer') return 'Mercedes';
    if (lower.includes('ferrari') || lower === 'fer') return 'Ferrari';
    if (lower.includes('red bull') || lower === 'rb') return 'Red Bull';
    if (lower.includes('williams') || lower === 'wil') return 'Williams';
    if (lower.includes('renault') || lower === 'ren') return 'Renault';
    if (lower.includes('toro rosso') || lower === 'tor') return 'Toro Rosso';
    if (lower.includes('haas')) return 'Haas';
    if (lower.includes('mclaren') || lower === 'mcl') return 'McLaren';
    if (lower.includes('sauber') || lower === 'sau' || lower === 'sbr') return 'Sauber';
    if (lower.includes('manor') || lower === 'mar') return 'Manor';
    if (lower.includes('lotus')) return 'Lotus';

    const matched = canonicalTeams.find(t => t.toLowerCase() === lower || lower.includes(t.toLowerCase()));
    return matched || canonicalTeams[0] || 'Mercedes';
  };

  const getDriverFlag = (sigla, driverData) => {
    if (DRIVER_COUNTRY_FLAGS[sigla]) return DRIVER_COUNTRY_FLAGS[sigla];
    const p = driverData?.pais?.toUpperCase();
    const map = {
      GBR: '🇬🇧', GER: '🇩🇪', FIN: '🇫🇮', NED: '🇳🇱', AUS: '🇦🇺',
      MEX: '🇲🇽', ESP: '🇪🇸', BRA: '🇧🇷', FRA: '🇫🇷', CAN: '🇨🇦',
      SWE: '🇸🇪', DEN: '🇩🇰', RUS: '🇷🇺', BEL: '🇧🇪', ITA: '🇮🇹',
      MON: '🇲🇨', AUT: '🇦🇹', USA: '🇺🇸', JPN: '🇯🇵', NZL: '🇳🇿'
    };
    return map[p] || '🏁';
  };

  const getDriverMeta = (sigla) => {
    const p = season?.pilotos?.[sigla];
    const driverName = p?.nome || sigla;
    const team = normalizeTeamKey(p?.equipe_sigla);
    const flag = getDriverFlag(sigla, p);
    return { driverName, team, flag };
  };

  const TEAM_COLORS = useMemo(() => ({
    'Mercedes': '#00D2BE',
    'Ferrari': '#DC0000',
    'Red Bull': '#1E41CC',
    'Racing Point': '#F596C8',
    'Force India': '#F596C8',
    'Williams': '#005AFF',
    'Renault': '#FFF500',
    'Toro Rosso': '#469BFF',
    'Haas': '#E60000',
    'McLaren': '#FF8700',
    'Sauber': '#006EFF',
    'Manor': '#ED1B24',
    'Lotus': '#E5C158'
  }), []);

  // Conversão de tempo em string para segundos puros
  const parseTimeToSec = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') return null;
    const clean = timeStr.trim().replace('+', '').replace('s', '').replace('Volta', '').trim();
    try {
      const parts = clean.split(':');
      if (parts.length === 3) {
        return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
      } else if (parts.length === 2) {
        return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
      } else if (parts.length === 1 && parts[0] !== '') {
        return parseFloat(parts[0]);
      }
    } catch (e) {}
    return null;
  };

  // Corridas concluídas com dados reais salvos ou telemetria pura gravada
  const completedRaces = useMemo(() => {
    return races.filter(r => !!r.results?.race || hasTelemetryForRace(selectedYear, r.id));
  }, [races, selectedYear, updateTick]);

  const activeSingleRaceId = useMemo(() => {
    if (completedRaces.length === 0) return 1;
    const exists = completedRaces.some(r => r.id === selectedSingleRaceId);
    return exists ? selectedSingleRaceId : completedRaces[0].id;
  }, [completedRaces, selectedSingleRaceId]);

  const activeRaces = useMemo(() => {
    if (scopeMode === 'single') {
      const target = completedRaces.find(r => r.id === activeSingleRaceId);
      return target ? [target] : completedRaces.slice(0, 1);
    }
    if (scopeMode === 'last3') {
      return completedRaces.slice(-3);
    }
    return completedRaces;
  }, [completedRaces, scopeMode, activeSingleRaceId]);

  // -------------------------------------------------------------------------
  // 2. MODELO DE RITMO TÉCNICO DA F1 (DELTAS REAIS POR VOLTA EM SEGUNDOS)
  // Combina o potencial de volta rápida pura (Qualificação / Sprint Shootout)
  // com ritmo de corrida corrigido para paradas de box e estratégias.
  // -------------------------------------------------------------------------
  const racePacePerGp = useMemo(() => {
    return completedRaces.map(race => {
      const circuitMeta = getCircuitDetails(race.circuito, race.gp_nome);
      const totalRaceLaps = race.lapsCount || (race.results?.race?.laps_led_stats?.reduce((acc, l) => acc + (l.laps || 0), 0)) || 56;

      // 1. Verifica se há arquivo JSON puro de telemetria carregado
      const savedTelemetry = loadTelemetryAnalysisFromStorage(selectedYear, race.id, 'race');

      const qualyPeakSec = {};
      const racePaceSec = {};
      const driverRef = {};

      canonicalTeams.forEach(t => {
        qualyPeakSec[t] = Infinity;
        racePaceSec[t] = Infinity;
        driverRef[t] = '';
      });

      let isPureTelemetry = false;

      if (savedTelemetry && savedTelemetry.teamsPace && savedTelemetry.teamsPace.length > 0) {
        // CASO A: Telemetria pura Assetto Corsa (filtrando qualquer menção a Independente)
        isPureTelemetry = true;
        const validTeamsPace = savedTelemetry.teamsPace.filter(tp => !tp.teamName.toLowerCase().includes('independente'));
        const sorted = [...validTeamsPace].sort((a, b) => a.cleanAveragePaceMs - b.cleanAveragePaceMs);
        const bestMs = sorted[0]?.cleanAveragePaceMs || 90000;

        canonicalTeams.forEach(t => {
          const found = validTeamsPace.find(tp => normalizeTeamKey(tp.teamName) === t);
          if (found) {
            const gapSec = Math.max(0, (found.cleanAveragePaceMs - bestMs) / 1000);
            qualyPeakSec[t] = gapSec;
            racePaceSec[t] = gapSec;
            driverRef[t] = found.drivers?.[0]?.driverSigla || '';
          } else {
            qualyPeakSec[t] = 1.80;
            racePaceSec[t] = 1.80;
          }
        });
      } else {
        // CASO B: Dados oficiais da F1 (Qualy, Sprint Qualy, Practice e Corridas)
        const checkQualy = (list) => {
          if (!list || !Array.isArray(list)) return;
          list.forEach(item => {
            const driverData = season?.pilotos?.[item.piloto_sigla];
            const tKey = normalizeTeamKey(driverData?.equipe_sigla);
            if (!canonicalTeams.includes(tKey)) return;

            const sec = parseTimeToSec(item.tempo);
            if (sec && sec > 60 && sec < 210 && sec < qualyPeakSec[tKey]) {
              qualyPeakSec[tKey] = sec;
              if (!driverRef[tKey]) driverRef[tKey] = item.piloto_sigla;
            }
          });
        };

        checkQualy(race.results?.practice);
        checkQualy(race.results?.sprint_qualy);
        checkQualy(race.results?.main_qualy);
        checkQualy(race.results?.qualy);

        // Benchmark de Qualy (Pole position)
        const validQualyTimes = canonicalTeams.map(t => qualyPeakSec[t]).filter(s => s !== Infinity);
        const minQualySec = validQualyTimes.length > 0 ? Math.min(...validQualyTimes) : 90.0;

        // Ritmo de Corrida Sprint (19 voltas limpas sem pit stop)
        if (race.results?.sprint_race?.grid && Array.isArray(race.results.sprint_race.grid)) {
          race.results.sprint_race.grid.forEach(sg => {
            const driverData = season?.pilotos?.[sg.piloto_sigla];
            const tKey = normalizeTeamKey(driverData?.equipe_sigla);
            if (!canonicalTeams.includes(tKey)) return;

            let gapPerLap = 0;
            if (sg.pos === 1) {
              gapPerLap = 0.000;
            } else if (sg.tempo && typeof sg.tempo === 'string' && sg.tempo.startsWith('+')) {
              const sec = parseFloat(sg.tempo.replace('+', '').replace('s', ''));
              gapPerLap = !isNaN(sec) ? (sec / 19.0) : (sg.pos - 1) * 0.075;
            } else {
              gapPerLap = (sg.pos - 1) * 0.075;
            }

            if (gapPerLap < racePaceSec[tKey]) {
              racePaceSec[tKey] = gapPerLap;
              if (!driverRef[tKey]) driverRef[tKey] = sg.piloto_sigla;
            }
          });
        }

        // Ritmo de Corrida Principal (corrigido para paradas de box e voltas)
        if (race.results?.race?.grid && Array.isArray(race.results.race.grid)) {
          race.results.race.grid.forEach(rg => {
            const driverData = season?.pilotos?.[rg.piloto_sigla];
            const tKey = normalizeTeamKey(driverData?.equipe_sigla);
            if (!canonicalTeams.includes(tKey)) return;

            let gapPerLap = 0;
            if (rg.pos === 1) {
              gapPerLap = 0.000;
            } else if (rg.tempo && typeof rg.tempo === 'string') {
              const clean = rg.tempo.trim();
              if (clean.includes('Volta')) {
                const match = clean.match(/\+(\d+)/);
                const lapsDown = match ? parseInt(match[1], 10) : 1;
                gapPerLap = (lapsDown * 85.0) / Math.max(1, totalRaceLaps);
              } else if (clean.startsWith('+') || clean.endsWith('s')) {
                const totalSec = parseFloat(clean.replace('+', '').replace('s', ''));
                // Correção técnica: deduz ~22.0s para cada pit stop extra que não seja de ritmo intrínseco do carro
                const pitCount = rg.pitstops?.length || 1;
                const extraPits = Math.max(0, pitCount - 1);
                const cleanDelta = Math.max(0, totalSec - (extraPits * 22.0));
                gapPerLap = !isNaN(cleanDelta) ? (cleanDelta / Math.max(1, totalRaceLaps)) : (rg.pos - 1) * 0.080;
              } else {
                gapPerLap = (rg.pos - 1) * 0.080;
              }
            } else {
              gapPerLap = (rg.pos - 1) * 0.080;
            }

            if (gapPerLap < racePaceSec[tKey]) {
              racePaceSec[tKey] = gapPerLap;
              if (!driverRef[tKey]) driverRef[tKey] = rg.piloto_sigla;
            }
          });
        }

        // Composição Equilibrada: 50% Qualy + 50% Corrida Limpa
        canonicalTeams.forEach(t => {
          const qGap = qualyPeakSec[t] !== Infinity ? Math.max(0, qualyPeakSec[t] - minQualySec) : 1.80;
          const rGap = racePaceSec[t] !== Infinity ? racePaceSec[t] : 1.80;
          qualyPeakSec[t] = qGap;
          racePaceSec[t] = rGap;
        });
      }

      // Delta composto final por volta para cada equipe
      const rawCompositeGaps = {};
      canonicalTeams.forEach(t => {
        if (isPureTelemetry) {
          rawCompositeGaps[t] = qualyPeakSec[t];
        } else {
          rawCompositeGaps[t] = (qualyPeakSec[t] * 0.50) + (racePaceSec[t] * 0.50);
        }
      });

      // Normaliza para que o Best Car tenha exatamente delta 0 em relação a si mesmo
      const minComposite = Math.min(...canonicalTeams.map(t => rawCompositeGaps[t]));
      
      let bestTeam = canonicalTeams[0];
      let lowestGap = Infinity;

      const teamGaps = {};
      canonicalTeams.forEach(t => {
        const secGap = Math.max(0, rawCompositeGaps[t] - minComposite);
        const pctGap = (secGap / 90.0) * 100;
        
        if (secGap < lowestGap) {
          lowestGap = secGap;
          bestTeam = t;
        }

        teamGaps[t] = {
          secGap,
          pctGap,
          driverSigla: driverRef[t] || '—',
          isBestCar: false
        };
      });

      // Marca o Best Car do GP
      if (teamGaps[bestTeam]) {
        teamGaps[bestTeam].isBestCar = true;
      }

      return {
        raceId: race.id,
        gpName: race.gp_nome,
        circuit: race.circuito,
        flag: circuitMeta.flagEmoji,
        bestTeam,
        isPureTelemetry,
        teamGaps
      };
    });
  }, [completedRaces, selectedYear, canonicalTeams, canonicalSilverstoneTeam, season, updateTick]);

  // -------------------------------------------------------------------------
  // 3. CONSOLIDAÇÃO CONFORME O ESCOPO SELECIONADO
  // -------------------------------------------------------------------------
  const consolidatedPaceData = useMemo(() => {
    if (activeRaces.length === 0) return [];

    const targetGps = racePacePerGp.filter(g => activeRaces.some(r => r.id === g.raceId));
    if (targetGps.length === 0) return [];

    const teamAggregates = {};
    canonicalTeams.forEach(t => {
      teamAggregates[t] = {
        name: t,
        color: rawEquipes[t]?.cor || TEAM_COLORS[t] || '#dc2626',
        totalSecGap: 0,
        totalPctGap: 0,
        bestCarRounds: 0,
        gpCount: 0,
        bestDriverSigla: '',
        points: 0,
        wins: 0,
        podiums: 0
      };
    });

    activeRaces.forEach(r => {
      const detail = getEnrichedRaceDetail(selectedYear, r.id);
      if (detail && detail.classification) {
        detail.classification.forEach(driver => {
          const t = normalizeTeamKey(driver.equipe);
          if (teamAggregates[t]) {
            teamAggregates[t].points += (driver.points || 0);
            if (driver.finalPosition === 1) teamAggregates[t].wins++;
            if (driver.finalPosition <= 3) teamAggregates[t].podiums++;
          }
        });
      }
    });

    targetGps.forEach(g => {
      canonicalTeams.forEach(t => {
        const gapInfo = g.teamGaps[t];
        if (gapInfo) {
          teamAggregates[t].totalSecGap += gapInfo.secGap;
          teamAggregates[t].totalPctGap += gapInfo.pctGap;
          teamAggregates[t].gpCount++;
          if (gapInfo.isBestCar) teamAggregates[t].bestCarRounds++;
          if (gapInfo.driverSigla && !teamAggregates[t].bestDriverSigla) {
            teamAggregates[t].bestDriverSigla = gapInfo.driverSigla;
          }
        }
      });
    });

    const parsed = canonicalTeams.map(t => {
      const agg = teamAggregates[t];
      const count = Math.max(1, agg.gpCount);
      const avgSecGap = agg.totalSecGap / count;
      const avgPctGap = agg.totalPctGap / count;
      return {
        ...agg,
        avgSecGap,
        avgPctGap
      };
    });

    // Ordena do menor gap para o maior (P1 é o Best Car absoluto)
    parsed.sort((a, b) => a.avgSecGap - b.avgSecGap);

    const benchmarkSec = parsed[0]?.avgSecGap || 0;
    const benchmarkPct = parsed[0]?.avgPctGap || 0;

    return parsed.map((item, idx) => {
      const relativeSec = Math.max(0, item.avgSecGap - benchmarkSec);
      const relativePct = Math.max(0, item.avgPctGap - benchmarkPct);
      const isBest = idx === 0;

      // Cálculo de tendência
      let trend = 'neutral';
      let trendDelta = 0;
      if (racePacePerGp.length >= 2) {
        const lastGpSec = racePacePerGp[racePacePerGp.length - 1]?.teamGaps[item.name]?.secGap || 0;
        const prevGpSec = racePacePerGp[racePacePerGp.length - 2]?.teamGaps[item.name]?.secGap || 0;
        trendDelta = lastGpSec - prevGpSec;
        if (trendDelta < -0.03) trend = 'up';
        else if (trendDelta > 0.03) trend = 'down';
      }

      const prevSec = idx > 0 ? (parsed[idx - 1].avgSecGap - benchmarkSec) : 0;
      const intervalSec = isBest ? 0 : Math.max(0, relativeSec - prevSec);

      let tier = 'Top Teams (Disputa de Vitórias)';
      let tierColor = 'text-zinc-200 border-white/[0.1] bg-white/[0.05]';
      if (relativeSec > 1.200) {
        tier = 'Grid de Apoio (Backmarkers)';
        tierColor = 'text-zinc-400 border-white/[0.08] bg-white/[0.03]';
      } else if (relativeSec > 0.350) {
        tier = 'Pelotão Intermediário (Midfield)';
        tierColor = 'text-zinc-300 border-white/[0.09] bg-white/[0.04]';
      }

      return {
        ...item,
        rank: idx + 1,
        isBestCar: isBest,
        // NÃO exibe +0.000 s/lap para o Best Car - atende solicitação estrita do usuário
        secGapFormatted: isBest ? 'BEST CAR' : `+${relativeSec.toFixed(3)} s/lap`,
        pctGapFormatted: isBest ? 'REFERÊNCIA' : `+${relativePct.toFixed(2)}%`,
        intervalFormatted: isBest ? 'Líder' : `+${intervalSec.toFixed(3)}s`,
        relativeSec,
        relativePct,
        tier,
        tierColor,
        trend,
        trendDelta
      };
    });
  }, [activeRaces, racePacePerGp, canonicalTeams, rawEquipes, selectedYear, TEAM_COLORS]);

  const bestCarTeam = consolidatedPaceData[0];

  // -------------------------------------------------------------------------
  // 4. CONFIGURAÇÃO DO GRÁFICO DE EVOLUÇÃO
  // -------------------------------------------------------------------------
  const [selectedTeamsForEvolution, setSelectedTeamsForEvolution] = useState(() => {
    return canonicalTeams.slice(0, 5);
  });

  const toggleTeamEvolution = (teamName) => {
    setSelectedTeamsForEvolution(prev => {
      if (prev.includes(teamName)) {
        if (prev.length <= 1) return prev;
        return prev.filter(t => t !== teamName);
      }
      return [...prev, teamName];
    });
  };

  const selectTop3 = () => {
    setSelectedTeamsForEvolution(consolidatedPaceData.slice(0, 3).map(c => c.name));
  };

  const selectTop5 = () => {
    setSelectedTeamsForEvolution(consolidatedPaceData.slice(0, 5).map(c => c.name));
  };

  const selectMidfield = () => {
    setSelectedTeamsForEvolution(consolidatedPaceData.slice(3, 8).map(c => c.name));
  };

  const selectAll = () => {
    setSelectedTeamsForEvolution(canonicalTeams);
  };

  // Escala dinâmica inteligente do gráfico com respiro adequado
  const chartMaxGapSec = useMemo(() => {
    let maxGap = 1.00;
    racePacePerGp.forEach(gp => {
      selectedTeamsForEvolution.forEach(tName => {
        const gap = gp.teamGaps[tName]?.secGap || 0;
        if (gap > maxGap) maxGap = gap;
      });
    });
    return Math.max(1.80, Math.ceil(maxGap * 1.25 * 2) / 2);
  }, [racePacePerGp, selectedTeamsForEvolution]);

  const chartGridLines = useMemo(() => {
    const step = chartMaxGapSec <= 2.0 ? 0.50 : 0.75;
    const lines = [];
    for (let val = 0; val <= chartMaxGapSec; val += step) {
      lines.push(Number(val.toFixed(2)));
    }
    if (!lines.includes(chartMaxGapSec)) lines.push(chartMaxGapSec);
    return lines;
  }, [chartMaxGapSec]);

  const pureTelemetryCount = useMemo(() => {
    return racePacePerGp.filter(g => g.isPureTelemetry).length;
  }, [racePacePerGp]);

  // Insights de tendência técnica
  const trendInsights = useMemo(() => {
    if (racePacePerGp.length < 2) return null;
    const lastGp = racePacePerGp[racePacePerGp.length - 1];
    const prevGp = racePacePerGp[racePacePerGp.length - 2];

    let biggestGainTeam = null;
    let biggestGainDelta = 0;

    let biggestLossTeam = null;
    let biggestLossDelta = 0;

    canonicalTeams.forEach(t => {
      const gLast = lastGp.teamGaps[t]?.secGap ?? 0;
      const gPrev = prevGp.teamGaps[t]?.secGap ?? 0;
      const diff = gLast - gPrev;

      if (diff < biggestGainDelta) {
        biggestGainDelta = diff;
        biggestGainTeam = t;
      }
      if (diff > biggestLossDelta) {
        biggestLossDelta = diff;
        biggestLossTeam = t;
      }
    });

    const p1 = consolidatedPaceData[0];
    const p2 = consolidatedPaceData[1];
    const topBattleGap = p2 ? `+${p2.relativeSec.toFixed(3)} s/lap` : null;

    return {
      biggestGainTeam,
      biggestGainDelta: Math.abs(biggestGainDelta),
      biggestLossTeam,
      biggestLossDelta,
      topBattle: p1 && p2 ? `${p1.name} vs ${p2.name} (${topBattleGap})` : null
    };
  }, [racePacePerGp, canonicalTeams, consolidatedPaceData]);

  // -------------------------------------------------------------------------
  // 5. RESUMO COMPLETO DA TEMPORADA (ESTILO WINS, POLES, FASTEST LAPS & SPRINTS)
  // Agrega todas as conquistas por piloto e equipe com lista exata de GPs
  // -------------------------------------------------------------------------
  const assignRanks = (list) => {
    let currentRank = 1;
    return list.map((item, index) => {
      if (index > 0 && item.count < list[index - 1].count) {
        currentRank = index + 1;
      }
      return { ...item, rank: currentRank };
    });
  };

  const seasonMilestoneStats = useMemo(() => {
    const winsMap = {};
    const polesMap = {};
    const fastestLapsMap = {};
    const sprintWinsMap = {};
    const sprintPolesMap = {};
    const podiumsMap = {};
    const lapsLedMap = {};

    completedRaces.forEach(r => {
      const gpName = cleanGpName(r.gp_nome);

      // 1. Vitórias
      const winner = r.results.race?.grid?.find(g => g.pos === 1);
      if (winner) {
        winsMap[winner.piloto_sigla] = winsMap[winner.piloto_sigla] || [];
        winsMap[winner.piloto_sigla].push(gpName);
      }

      // 2. Pole Positions
      const pole = r.results.main_qualy?.[0] || r.results.qualy?.[0];
      if (pole) {
        polesMap[pole.piloto_sigla] = polesMap[pole.piloto_sigla] || [];
        polesMap[pole.piloto_sigla].push(gpName);
      }

      // 3. Voltas Mais Rápidas
      const flSigla = r.results.race?.fastest_lap_piloto_sigla || r.results.race?.grid?.find(g => g.fastest_lap)?.piloto_sigla;
      if (flSigla) {
        fastestLapsMap[flSigla] = fastestLapsMap[flSigla] || [];
        fastestLapsMap[flSigla].push(gpName);
      }

      // 4. Vitórias na Sprint
      if (r.results.sprint_race?.grid) {
        const spWinner = r.results.sprint_race.grid.find(g => g.pos === 1);
        if (spWinner) {
          sprintWinsMap[spWinner.piloto_sigla] = sprintWinsMap[spWinner.piloto_sigla] || [];
          sprintWinsMap[spWinner.piloto_sigla].push(gpName);
        }
      }

      // 5. Sprint Shootout Poles
      if (r.results.sprint_qualy && r.results.sprint_qualy.length > 0) {
        const spPole = r.results.sprint_qualy[0];
        if (spPole) {
          sprintPolesMap[spPole.piloto_sigla] = sprintPolesMap[spPole.piloto_sigla] || [];
          sprintPolesMap[spPole.piloto_sigla].push(gpName);
        }
      }

      // 6. Pódios (Top 3)
      if (r.results.race?.grid) {
        r.results.race.grid.filter(g => g.pos <= 3).forEach(g => {
          podiumsMap[g.piloto_sigla] = podiumsMap[g.piloto_sigla] || [];
          podiumsMap[g.piloto_sigla].push(gpName);
        });
      }

      // 7. Voltas Lideradas
      if (r.results.race?.laps_led_stats) {
        r.results.race.laps_led_stats.forEach(l => {
          if (l.laps > 0) {
            lapsLedMap[l.sigla] = (lapsLedMap[l.sigla] || 0) + l.laps;
          }
        });
      }
    });

    const buildList = (mapObj) => {
      const entries = Object.entries(mapObj).map(([sigla, gps]) => {
        const meta = getDriverMeta(sigla);
        return {
          sigla,
          driverName: meta.driverName,
          team: meta.team,
          flag: meta.flag,
          count: Array.isArray(gps) ? gps.length : gps,
          gps: Array.isArray(gps) ? gps : []
        };
      });
      entries.sort((a, b) => b.count - a.count || a.driverName.localeCompare(b.driverName));
      return assignRanks(entries);
    };

    return {
      wins: buildList(winsMap),
      poles: buildList(polesMap),
      fastestLaps: buildList(fastestLapsMap),
      sprintWins: buildList(sprintWinsMap),
      sprintPoles: buildList(sprintPolesMap),
      podiums: buildList(podiumsMap),
      lapsLed: Object.entries(lapsLedMap).map(([sigla, laps]) => {
        const meta = getDriverMeta(sigla);
        return {
          sigla,
          driverName: meta.driverName,
          team: meta.team,
          flag: meta.flag,
          count: laps,
          gps: [`${laps} voltas lideradas`]
        };
      }).sort((a, b) => b.count - a.count)
    };
  }, [completedRaces, season]);

  // Componente de Tabela de Marco (Wins, Poles, Fastest Laps, etc.)
  const renderMilestoneTable = ({ title, countHeader, items, highlightColor = 'text-amber-400' }) => {
    if (!items || items.length === 0) return null;

    const filteredItems = items.filter(item => {
      if (!summarySearch) return true;
      const q = summarySearch.toLowerCase();
      return (
        item.driverName.toLowerCase().includes(q) ||
        item.team.toLowerCase().includes(q) ||
        item.gps.some(g => g.toLowerCase().includes(q))
      );
    });

    if (filteredItems.length === 0 && summarySearch) return null;

    return (
      <div className="bg-transparent border-y border-white/[0.08] rounded-none overflow-hidden mb-8 font-mono animate-in fade-in duration-300">
        {/* Cabeçalho com Título Centralizado */}
        <div className="py-3.5 bg-transparent text-center border-b border-white/[0.08] relative">
          <h3 className="text-white font-extrabold text-sm sm:text-base tracking-wide font-sans">
            {title}
          </h3>
        </div>

        {/* Tabela de Dados */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#050506]/70 text-zinc-400 font-semibold text-[11px]">
                <th className="py-2.5 px-3 w-12 text-center">Nr</th>
                <th className="py-2.5 px-4 w-52 sm:w-64">Driver</th>
                <th className="py-2.5 px-4 w-40 sm:w-48">Team</th>
                <th className="py-2.5 px-4 w-28 text-center">{countHeader}</th>
                <th className="py-2.5 px-4">Grand prix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] font-sans">
              {filteredItems.map((item, idx) => (
                <tr 
                  key={`${item.sigla}-${idx}`}
                  onClick={() => onSelectDriver?.(item.sigla)}
                  className="hover:bg-white/[0.04] transition cursor-pointer group"
                >
                  <td className="py-3 px-3 text-center font-mono font-bold text-zinc-400">
                    {item.rank}
                  </td>
                  <td className="py-3 px-4 font-bold text-white">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base filter drop-shadow">{item.flag}</span>
                      <span className="group-hover:text-red-400 transition truncate">
                        {item.driverName}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-zinc-300">
                    <div 
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectConstructor?.(item.team);
                      }}
                      className="flex items-center gap-2 hover:text-white transition"
                    >
                      <TeamLogo siglaOrName={item.team} className="w-4 h-4 object-contain shrink-0" />
                      <span className="truncate">{item.team}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-black text-sm text-white">
                    <span className={highlightColor}>{item.count}</span>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 text-xs font-mono">
                    <div className="truncate max-w-md sm:max-w-xl">
                      {item.gps.join(', ')}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-300">
      
      {/* ======================================================== */}
      {/* 1. OPEN EDITORIAL HEADER & MINIMAL NAVIGATION */}
      {/* ======================================================== */}
      <div className="pb-5 border-b border-white/[0.06]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 mb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span>Engenharia de Desempenho</span>
            <span aria-hidden="true" className="text-zinc-700">·</span>
            <span className="font-mono tabular-nums">{completedRaces.length} etapas</span>
            {pureTelemetryCount > 0 && (
              <>
                <span aria-hidden="true" className="text-zinc-700">·</span>
                <span className="text-emerald-400 font-mono tabular-nums">
                  {pureTelemetryCount} telemetria{pureTelemetryCount === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
          <span className="font-mono tabular-nums">Temporada {selectedYear}</span>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-tight leading-none">
              Ritmo & Diferença entre Equipes
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-2">
              Comparação direta contra o carro de referência da pista (+s/lap), sem distorção de tráfego ou pit stop.
            </p>
          </div>

          <div className="w-full xl:w-auto overflow-x-auto no-scrollbar">
            <div className="inline-flex items-center gap-6" role="tablist">
              {[
                { id: 'gaps', label: 'Ritmo & Gaps', active: activeTab === 'gaps', onClick: () => setActiveTab('gaps') },
                { id: 'evolution', label: 'Evolução por GP', active: activeTab === 'evolution', onClick: () => setActiveTab('evolution') },
                {
                  id: 'deepTelemetry',
                  label: vaultSessionsCount > 0 ? `Telemetria RaceReport (${vaultSessionsCount})` : 'Telemetria RaceReport',
                  active: activeTab === 'deepTelemetry',
                  onClick: () => setActiveTab('deepTelemetry'),
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={tab.active}
                  onClick={tab.onClick}
                  className={`relative pb-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                    tab.active ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                  {tab.active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Minimal Scope & Metric Filter Row */}
        {activeTab !== 'deepTelemetry' && activeTab !== 'summary' && (
          <div className="mt-5 pt-4 border-t border-white/[0.05] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium">Escopo</span>
              <div className="flex items-center gap-3">
                {[
                  { id: 'season', label: 'Temporada' },
                  { id: 'last3', label: 'Últimas 3' },
                  { id: 'single', label: 'GP Individual' },
                ].map((opt, idx) => (
                  <React.Fragment key={opt.id}>
                    {idx > 0 && <span className="text-zinc-700" aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => setScopeMode(opt.id)}
                      className={`transition-colors whitespace-nowrap cursor-pointer ${
                        scopeMode === opt.id
                          ? 'text-white font-semibold'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              {scopeMode === 'single' && (
                <div className="flex items-center gap-2 ml-1">
                  <select
                    value={activeSingleRaceId}
                    onChange={(e) => setSelectedSingleRaceId(Number(e.target.value))}
                    className="bg-transparent border-b border-white/[0.16] focus:border-white/50 rounded-none px-2.5 py-1 text-xs text-white focus:outline-none focus:border-white/50 cursor-pointer"
                  >
                    {completedRaces.map(r => (
                      <option key={r.id} value={r.id}>
                        R{r.id} · {r.gp_nome}
                      </option>
                    ))}
                  </select>

                  {hasTelemetryForRace(selectedYear, activeSingleRaceId) && (
                    <button
                      type="button"
                      onClick={() => {
                        const rName = completedRaces.find(r => r.id === activeSingleRaceId)?.gp_nome || `Etapa #${activeSingleRaceId}`;
                        if (confirm(`Remover dados de telemetria de ${rName}? A etapa voltará ao estado inicial.`)) {
                          clearTelemetryForRace(selectedYear, activeSingleRaceId);
                        }
                      }}
                      className="p-1.5 text-zinc-500 hover:text-rose-400 transition cursor-pointer"
                      title="Excluir Telemetria deste GP"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium">Unidade</span>
              <button
                type="button"
                onClick={() => setPaceMetric('secPerLap')}
                className={`font-mono transition-colors whitespace-nowrap cursor-pointer ${
                  paceMetric === 'secPerLap'
                    ? 'text-[#e10600] font-semibold'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                +s/lap
              </button>
              <span className="text-zinc-700" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setPaceMetric('percent')}
                className={`font-mono transition-colors whitespace-nowrap cursor-pointer ${
                  paceMetric === 'percent'
                    ? 'text-[#e10600] font-semibold'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                +%
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ABA 1: BEST CAR SPOTLIGHT & RANKING DE GAPS RELATIVOS */}
      {/* ======================================================== */}
      {activeTab === 'gaps' && (
        <div className="space-y-6">
          
          {/* TRADUÇÃO DIRETA PARA O PÚBLICO */}
          {consolidatedPaceData.length >= 2 && (
            <div className="border-l-2 border-[#e10600] pl-4 py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                <strong className="text-white">Leitura para o Público:</strong>{' '}
                {consolidatedPaceData[0].name} dita o ritmo do campeonato; o 2º carro mais rápido ({consolidatedPaceData[1].name}) anda{' '}
                <span className="font-mono text-white font-semibold">
                  {consolidatedPaceData[1].secGapFormatted}
                </span>{' '}
                atrás por volta, enquanto o 5º colocado já perde{' '}
                <span className="font-mono text-zinc-200 font-semibold">
                  {(consolidatedPaceData[4] || consolidatedPaceData[consolidatedPaceData.length - 1]).secGapFormatted}
                </span>{' '}
                a cada giro na pista.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('deepTelemetry')}
                className="text-xs font-mono text-[#e10600] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {vaultSessionsCount > 0 ? 'Abrir Raio-X RaceReport →' : 'Importar RaceReport →'}
              </button>
            </div>
          )}

          {/* CARTÃO SPOTLIGHT: THE BEST CAR */}
          {bestCarTeam && (
            <div 
              onClick={() => onSelectConstructor?.(bestCarTeam.name)}
              className="relative rounded-none overflow-hidden border border-white/[0.07] bg-[#0c0c0e] p-6 sm:p-8 cursor-pointer group transition-all duration-300 hover:border-white/[0.16]"
            >

              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div 
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-none p-3 flex items-center justify-center shrink-0 border border-white/[0.14] group-hover:scale-105 transition-transform"
                    style={{ backgroundColor: `${bestCarTeam.color}22` }}
                  >
                    <TeamLogo siglaOrName={bestCarTeam.name} className="w-10 h-10 sm:w-14 sm:h-14 object-contain" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none text-xs font-black font-mono bg-white/[0.12] text-white uppercase tracking-wider">
                        <Award className="w-3.5 h-3.5" />
                        BEST CAR • REFERÊNCIA DO GRID
                      </span>
                      <span className="text-xs font-mono text-zinc-400">
                        {bestCarTeam.bestCarRounds}x Líder de Ritmo
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black text-white mt-1 group-hover:text-amber-300 transition">
                      {bestCarTeam.name}
                    </h2>

                    <p className="text-xs text-zinc-400 mt-1 max-w-xl">
                      Carro mais rápido e eficiente do grid no escopo selecionado. Todos os gaps dos demais concorrentes são medidos diretamente contra este referencial.
                    </p>
                  </div>
                </div>

                {/* BLOCO DE PERFORMANCE DA REFERÊNCIA */}
                <div className="flex items-center gap-6 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-8 font-mono shrink-0">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-zinc-400">Estatuto Técnico</div>
                    <div className="text-lg sm:text-xl font-black text-amber-300 mt-0.5">
                      REFERÊNCIA BASE
                    </div>
                    <div className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> 100% Eficiência de Ritmo
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] uppercase font-bold text-zinc-400">Piloto Referência</div>
                    <div className="text-lg sm:text-xl font-bold text-white mt-0.5">
                      {bestCarTeam.bestDriverSigla || 'Líder'}
                    </div>
                    <div className="text-[10px] text-amber-400 font-bold mt-0.5">
                      {bestCarTeam.wins} Vitórias • {bestCarTeam.podiums} Pódios
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* LISTAGEM INTELIGENTE E LIMPA DOS GAPS ENTRE AS EQUIPES */}
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-4 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-4 font-mono text-xs text-zinc-400">
              <span className="font-bold uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-red-500" />
                <span>Classificação de Ritmo & Déficit p/ Volta</span>
              </span>
              <span className="text-[11px] text-zinc-500 hidden sm:inline">
                {canonicalTeams.length} Equipes Únicas
              </span>
            </div>

            <div className="space-y-3">
              {consolidatedPaceData.map((team, idx) => {
                const isBest = team.isBestCar;
                
                const gapRatio = Math.min(1, team.relativeSec / (chartMaxGapSec || 2.0));
                const barWidth = isBest ? 100 : Math.max(15, 96 - (gapRatio * 65));

                const displayMetricValue = paceMetric === 'percent' 
                  ? team.pctGapFormatted 
                  : team.secGapFormatted;

                return (
                  <div
                    key={team.name}
                    onClick={() => onSelectConstructor?.(team.name)}
                    className={`p-3.5 sm:p-4 rounded-none border transition-all duration-200 cursor-pointer group flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isBest 
                        ? 'bg-white/[0.04] border-white/[0.12] hover:border-white/[0.2]' 
                        : 'bg-[#050506]/70 border-white/[0.05] hover:bg-white/[0.04] hover:border-white/20'
                    }`}
                  >
                    {/* 1. Identificação da Equipe */}
                    <div className="flex items-center gap-3 sm:gap-4 min-w-[200px] sm:min-w-[240px] shrink-0">
                      <span className={`w-8 h-8 rounded-none font-mono font-black text-xs flex items-center justify-center shrink-0 border ${
                        isBest
                          ? 'bg-white/[0.12] text-white border-white/25'
                          : idx === 1
                          ? 'bg-white/[0.12] text-white border-white/[0.16]'
                          : idx === 2
                          ? 'bg-white/[0.08] text-zinc-200 border-white/[0.12]'
                          : 'bg-white/[0.06] text-zinc-400 border-white/[0.12]'
                      }`}>
                        P{idx + 1}
                      </span>

                      <div 
                        className="w-10 h-10 rounded-none flex items-center justify-center p-1.5 shrink-0 border border-white/10"
                        style={{ backgroundColor: `${team.color}22` }}
                      >
                        <TeamLogo siglaOrName={team.name} className="w-6 h-6 object-contain" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm sm:text-base group-hover:text-red-400 transition truncate">
                            {team.name}
                          </span>
                          {isBest && (
                            <span className="text-[9px] font-mono font-bold bg-white/[0.05] text-zinc-200 px-1.5 py-0.5 rounded-none border border-white/[0.14]">
                              BEST CAR
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-zinc-500 flex items-center gap-1.5">
                          <span>Ref: {team.bestDriverSigla || 'Grid'}</span>
                          <span>•</span>
                          <span className={team.tierColor.split(' ')[0]}>{team.tier.split(' ')[0]}</span>
                        </div>
                      </div>
                    </div>

                    {/* 2. Barra de Proximidade Dinâmica */}
                    <div className="flex-1 px-2">
                      <div className="relative h-2.5 w-full bg-[#0c0c0e] rounded-none overflow-hidden border border-white/[0.06]">
                        <div 
                          className="h-full rounded-none transition-all duration-500 relative"
                          style={{ 
                            width: `${barWidth}%`,
                            backgroundColor: team.color,
                            boxShadow: isBest ? `0 0 10px ${team.color}` : `0 0 6px ${team.color}55`
                          }}
                        />
                      </div>

                      {!isBest && (
                        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 mt-1">
                          <span>Intervalo para a equipe anterior: {team.intervalFormatted}</span>
                          <span>{team.tier}</span>
                        </div>
                      )}
                    </div>

                    {/* 3. Gap de Desempenho sem Repetição Inútil */}
                    <div className="flex items-center justify-between md:justify-end gap-5 shrink-0 font-mono text-right pl-2 border-t md:border-t-0 border-white/[0.06] pt-2 md:pt-0">
                      <div>
                        <div className={`text-sm sm:text-base font-black ${
                          isBest 
                            ? 'text-amber-400' 
                            : team.relativeSec < 0.350 
                            ? 'text-emerald-400' 
                            : team.relativeSec < 0.800 
                            ? 'text-cyan-400' 
                            : 'text-zinc-300'
                        }`}>
                          {displayMetricValue}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {isBest ? 'Benchmark' : `+${team.relativePct.toFixed(2)}%`}
                        </div>
                      </div>

                      <div className="w-16 text-center">
                        {team.trend === 'up' ? (
                          <span className="inline-flex items-center gap-0.5 text-zinc-200 text-xs font-medium bg-white/[0.05] px-2 py-1 rounded-none border border-white/[0.08]">
                            <ArrowUpRight className="w-3.5 h-3.5" /> Ganho
                          </span>
                        ) : team.trend === 'down' ? (
                          <span className="inline-flex items-center gap-0.5 text-rose-400 text-xs font-bold bg-rose-500/10 px-2 py-1 rounded-none border border-rose-500/20">
                            <ArrowDownRight className="w-3.5 h-3.5" /> Queda
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-zinc-400 text-xs font-medium bg-white/[0.04] px-2 py-1 rounded-none">
                            <Minus className="w-3.5 h-3.5" /> Estável
                          </span>
                        )}
                      </div>

                      <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition hidden md:block" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ABA 2: GRÁFICO DE EVOLUÇÃO GP POR GP COM ESCALA E RESPIRO */}
      {/* ======================================================== */}
      {activeTab === 'evolution' && (
        <div className="space-y-6">
          <div className="rounded-none bg-white/[0.012] border-t border-b border-white/[0.07] p-6 sm:p-8 relative overflow-hidden font-mono">
            
            {/* Header do Gráfico */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-6 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-red-500" />
                  <span>Evolução do Ritmo Relativo ao Longo dos GPs</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-1 max-w-2xl font-sans">
                  Acompanhe a curva de competitividade de cada construtor em cada circuito. O topo do gráfico (0.000s) representa o <strong>Best Car</strong> de cada etapa.
                </p>
              </div>

              {/* Botões Rápidos de Seleção de Equipes */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  onClick={selectTop3}
                  className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition cursor-pointer"
                >
                  Top 3
                </button>
                <button
                  onClick={selectTop5}
                  className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition cursor-pointer"
                >
                  Top 5
                </button>
                <button
                  onClick={selectMidfield}
                  className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition cursor-pointer"
                >
                  Midfield
                </button>
                <button
                  onClick={selectAll}
                  className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition cursor-pointer"
                >
                  Todas ({canonicalTeams.length})
                </button>
              </div>
            </div>

            {/* GRÁFICO SVG COM COORDENADAS NUMÉRICAS E RESPIRO VERTICAL */}
            {racePacePerGp.length > 0 ? (
              <div className="relative pt-2 pb-2">
                
                {/* Cabeçalho do Eixo X com Bandeiras e Nome das Etapas */}
                <div className="grid grid-cols-[80px_1fr] items-center mb-4">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider text-right pr-4">
                    Etapas
                  </div>
                  <div className="flex justify-around items-center px-6 sm:px-12">
                    {racePacePerGp.map((gp) => (
                      <div key={gp.raceId} className="flex flex-col items-center gap-1">
                        <span className="text-xl sm:text-2xl filter drop-shadow">{gp.flag}</span>
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] font-bold text-white">R{gp.raceId}</span>
                          {gp.isPureTelemetry && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Telemetria JSON pura carregada" />
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-400 truncate max-w-[85px]">
                          {gp.gpName.replace('GP da ', '').replace('GP do ', '').replace('GP de ', '')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Área do Gráfico */}
                <div className="relative h-80 sm:h-96 w-full grid grid-cols-[80px_1fr]">
                  
                  {/* Eixo Y Dinâmico */}
                  <div className="flex flex-col justify-between text-[11px] font-bold text-right pr-4 text-zinc-400 select-none pb-4">
                    <div className="text-emerald-400 flex items-center justify-end gap-1">
                      <span>0.000s</span>
                      <span className="text-[9px] bg-white/[0.08] px-1 rounded-none text-zinc-200">LÍDER</span>
                    </div>
                    {chartGridLines.slice(1, -1).map(val => (
                      <div key={val}>+{val.toFixed(2)}s</div>
                    ))}
                    <div className="text-zinc-500 flex items-center justify-end gap-1">
                      <span>+{chartMaxGapSec.toFixed(2)}s</span>
                    </div>
                  </div>

                  {/* Canvas SVG Interativo com viewBox 1000x360 */}
                  <div className="relative border-l border-b border-white/10 bg-[#050506]/70 rounded-none overflow-hidden p-2">
                    
                    <svg 
                      viewBox="0 0 1000 360" 
                      className="w-full h-full overflow-visible"
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <filter id="neonGlowPaceFinal" x="-20%" y="-20%" width="140%" height="140%">
                          <feGaussianBlur stdDeviation="3" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>

                      {/* Linhas de Grade Horizontais Dinâmicas (Top=35, Bottom=300) */}
                      {chartGridLines.map((val, gIdx) => {
                        const y = 35 + (val / chartMaxGapSec) * (300 - 35);
                        const isZero = val === 0;
                        return (
                          <line
                            key={gIdx}
                            x1="0"
                            y1={y}
                            x2="1000"
                            y2={y}
                            stroke={isZero ? '#10b981' : '#334155'}
                            strokeWidth={isZero ? 1.5 : 1}
                            strokeDasharray={isZero ? '6 4' : '3 3'}
                            opacity={isZero ? 0.6 : 0.25}
                          />
                        );
                      })}

                      {/* Renderização das Linhas de Cada Equipe Selecionada */}
                      {selectedTeamsForEvolution.map((teamName) => {
                        const color = rawEquipes[teamName]?.cor || TEAM_COLORS[teamName] || '#dc2626';
                        const numGps = racePacePerGp.length;
                        const isFocused = focusedTeam === teamName;
                        const hasFocus = focusedTeam !== null;

                        const points = racePacePerGp.map((gp, idx) => {
                          const x = numGps === 1 ? 500 : 150 + (idx / (numGps - 1)) * 680;
                          const secGap = gp.teamGaps[teamName]?.secGap || 0;
                          
                          const clampedSec = Math.min(chartMaxGapSec, Math.max(0, secGap));
                          const y = 35 + (clampedSec / chartMaxGapSec) * (300 - 35);
                          return { x, y, secGap, gp };
                        });

                        const pathData = points.reduce((acc, p, i) => {
                          return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
                        }, '');

                        const lastPoint = points[points.length - 1];

                        return (
                          <g 
                            key={teamName}
                            onMouseEnter={() => setFocusedTeam(teamName)}
                            onMouseLeave={() => setFocusedTeam(null)}
                            opacity={hasFocus && !isFocused ? 0.25 : 1}
                            className="transition-opacity duration-200 cursor-pointer"
                          >
                            {/* Linha da Trajetória */}
                            <path
                              d={pathData}
                              fill="none"
                              stroke={color}
                              strokeWidth={isFocused ? 5 : 3.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              filter={isFocused ? "url(#neonGlowPaceFinal)" : undefined}
                              className="transition-all duration-300"
                            />

                            {/* Rótulo da Equipe na Ponta Direita */}
                            {lastPoint && (
                              <text
                                x={lastPoint.x + 14}
                                y={lastPoint.y + 4}
                                fill={color}
                                fontSize="12"
                                fontWeight="bold"
                                fontFamily="monospace"
                                className="select-none filter drop-shadow"
                              >
                                {teamName} ({lastPoint.secGap === 0 ? 'Líder' : `+${lastPoint.secGap.toFixed(2)}s`})
                              </text>
                            )}

                            {/* Pontos das Corridas com Tooltip Interativo */}
                            {points.map((pt, pIdx) => (
                              <circle
                                key={pIdx}
                                cx={pt.x}
                                cy={pt.y}
                                r={isFocused ? 8 : 6}
                                fill="#050506"
                                stroke={color}
                                strokeWidth="3"
                                className="transition-all"
                                onMouseEnter={(e) => {
                                  e.stopPropagation();
                                  setHoveredPoint({
                                    teamName,
                                    gpName: pt.gp.gpName,
                                    secGap: pt.secGap,
                                    driverSigla: pt.gp.teamGaps[teamName]?.driverSigla,
                                    isBestCar: pt.gp.bestTeam === teamName,
                                    isPureTelemetry: pt.gp.isPureTelemetry
                                  });
                                }}
                                onMouseLeave={() => setHoveredPoint(null)}
                              />
                            ))}
                          </g>
                        );
                      })}
                    </svg>

                    {/* Tooltip Dinâmico ao passar o mouse */}
                    {hoveredPoint && (
                      <div className="absolute top-4 right-4 bg-[#0c0c0e]/95 border border-white/20 rounded-none p-4 text-xs z-30 pointer-events-none animate-in fade-in zoom-in-95 backdrop-blur-md">
                        <div className="font-bold text-white flex items-center gap-2">
                          <span 
                            className="w-3.5 h-3.5 rounded-full shrink-0" 
                            style={{ backgroundColor: rawEquipes[hoveredPoint.teamName]?.cor || TEAM_COLORS[hoveredPoint.teamName] || '#fff' }} 
                          />
                          <span className="text-sm font-black">{hoveredPoint.teamName}</span>
                          {hoveredPoint.isPureTelemetry && (
                            <span className="text-[9px] bg-white/[0.05] text-zinc-200 px-1.5 py-0.5 rounded-none border border-white/[0.12]">
                              JSON PURO
                            </span>
                          )}
                        </div>
                        <div className="text-zinc-400 text-[11px] mt-1">{hoveredPoint.gpName}</div>
                        
                        <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-4">
                          <span className="text-zinc-400">Déficit p/ Best Car:</span>
                          <span className={`font-black text-sm ${hoveredPoint.isBestCar ? 'text-amber-400' : 'text-emerald-400'}`}>
                            {hoveredPoint.isBestCar ? 'BEST CAR' : `+${hoveredPoint.secGap.toFixed(3)} s/lap`}
                          </span>
                        </div>

                        {hoveredPoint.driverSigla && (
                          <div className="text-[10px] text-zinc-500 mt-1">
                            Piloto ref: {hoveredPoint.driverSigla}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-zinc-500 text-xs">
                Aguardando conclusão de corridas para gerar a curva de evolução.
              </div>
            )}

            {/* SELETOR INTERATIVO DE EQUIPES */}
            <div className="mt-8 pt-6 border-t border-white/10">
              <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3">
                Clique para ativar ou isolar equipes no gráfico:
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {canonicalTeams.map((teamName) => {
                  const isActive = selectedTeamsForEvolution.includes(teamName);
                  const color = rawEquipes[teamName]?.cor || TEAM_COLORS[teamName] || '#dc2626';

                  return (
                    <button
                      key={teamName}
                      onClick={() => toggleTeamEvolution(teamName)}
                      onMouseEnter={() => setFocusedTeam(teamName)}
                      onMouseLeave={() => setFocusedTeam(null)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-none text-xs font-bold transition cursor-pointer border ${
                        isActive
                          ? 'bg-white/[0.06] text-white'
                          : 'bg-[#050506]/70 text-zinc-500 border-white/[0.07] opacity-40 hover:opacity-80'
                      }`}
                      style={{
                        borderColor: isActive ? color : undefined
                      }}
                    >
                      <span 
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <TeamLogo siglaOrName={teamName} className="w-4 h-4 shrink-0" />
                      <span>{teamName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CARD DE INSIGHTS TÉCNICOS DA TEMPORADA */}
            {trendInsights && (
              <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4">
                {trendInsights.biggestGainTeam && (
                  <div className="p-4 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1]">
                    <div className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5" /> Maior Evolução Técnica
                    </div>
                    <div className="text-base font-bold text-white mt-1">
                      {trendInsights.biggestGainTeam}
                    </div>
                    <div className="text-xs text-emerald-300 font-mono mt-0.5">
                      Recuperou {trendInsights.biggestGainDelta.toFixed(3)} s/lap na última etapa
                    </div>
                  </div>
                )}

                {trendInsights.topBattle && (
                  <div className="p-4 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1]">
                    <div className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" /> Duelo no Topo
                    </div>
                    <div className="text-base font-bold text-white mt-1">
                      {trendInsights.topBattle}
                    </div>
                    <div className="text-xs text-amber-300 font-mono mt-0.5">
                      Diferença média entre os dois melhores carros
                    </div>
                  </div>
                )}

                {trendInsights.biggestLossTeam && (
                  <div className="p-4 rounded-none bg-transparent border-t border-b border-white/[0.08]">
                    <div className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1">
                      <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" /> Déficit em Pista
                    </div>
                    <div className="text-base font-bold text-white mt-1">
                      {trendInsights.biggestLossTeam}
                    </div>
                    <div className="text-xs text-zinc-400 font-mono mt-0.5">
                      Oscilação de {trendInsights.biggestLossDelta.toFixed(3)} s/lap entre etapas
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ABA NOVA: TELEMETRIA AVANÇADA RACEREPORT                 */}
      {/* ======================================================== */}
      {activeTab === 'deepTelemetry' && (
        <DeepTelemetryLab selectedYear={selectedYear} compactHeader />
      )}

      {/* ======================================================== */}
      {/* RESUMO DA TEMPORADA (WINS, POLES, FASTEST LAPS & SPRINTS) */}
      {/* ======================================================== */}
      {activeTab === 'summary' && (
        <div className="space-y-6">
          
          {/* Filtros */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-3 font-mono">

            {/* Filtros de Categoria */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
              <span className="text-[10px] uppercase font-bold text-zinc-500 mr-1 tracking-wider">
                Marcos:
              </span>
              {[
                { id: 'all', label: 'Todos' },
                { id: 'wins', label: 'Wins' },
                { id: 'fastestLaps', label: 'Fastest Laps' },
                { id: 'poles', label: 'Poles' },
                { id: 'sprints', label: 'Sprints' },
                { id: 'podiums', label: 'Podiums' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setSummaryFilter(f.id)}
                  className={`px-3 py-1.5 rounded-none font-bold transition whitespace-nowrap cursor-pointer ${
                    summaryFilter === f.id
                      ? 'bg-white/[0.06] text-white border border-white/[0.12]'
                      : 'text-zinc-400 hover:text-white hover:bg-[#0c0c0e]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Campo de Busca Rápida */}
            <div className="relative min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Filtrar piloto, equipe ou GP..."
                value={summarySearch}
                onChange={(e) => setSummarySearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#050506] border border-white/[0.07] rounded-none text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/25"
              />
            </div>
          </div>

          {/* TABELAS NO ESTILO EXATO DA IMAGEM DE REFERÊNCIA */}
          <div className="space-y-2">
            
            {/* 1. Wins in season */}
            {(summaryFilter === 'all' || summaryFilter === 'wins') && (
              renderMilestoneTable({
                title: `Wins in season ${selectedYear}`,
                countHeader: 'Wins',
                items: seasonMilestoneStats.wins,
                highlightColor: 'text-amber-400'
              })
            )}

            {/* 2. Fastest laps in season */}
            {(summaryFilter === 'all' || summaryFilter === 'fastestLaps') && (
              renderMilestoneTable({
                title: `Fastest laps in season ${selectedYear}`,
                countHeader: 'Fastest laps',
                items: seasonMilestoneStats.fastestLaps,
                highlightColor: 'text-emerald-400'
              })
            )}

            {/* 3. Poles in season */}
            {(summaryFilter === 'all' || summaryFilter === 'poles') && (
              renderMilestoneTable({
                title: `Poles in season ${selectedYear}`,
                countHeader: 'Poles',
                items: seasonMilestoneStats.poles,
                highlightColor: 'text-cyan-400'
              })
            )}

            {/* 4. Sprint wins in season (quando houver etapa sprint) */}
            {(summaryFilter === 'all' || summaryFilter === 'sprints') && seasonMilestoneStats.sprintWins.length > 0 && (
              renderMilestoneTable({
                title: `Sprint wins in season ${selectedYear}`,
                countHeader: 'Sprint wins',
                items: seasonMilestoneStats.sprintWins,
                highlightColor: 'text-rose-400'
              })
            )}

            {/* 5. Sprint shootout poles in season (quando houver qualy sprint) */}
            {(summaryFilter === 'all' || summaryFilter === 'sprints') && seasonMilestoneStats.sprintPoles.length > 0 && (
              renderMilestoneTable({
                title: `Sprint poles in season ${selectedYear}`,
                countHeader: 'Sprint poles',
                items: seasonMilestoneStats.sprintPoles,
                highlightColor: 'text-purple-400'
              })
            )}

            {/* 6. Podiums in season */}
            {(summaryFilter === 'all' || summaryFilter === 'podiums') && (
              renderMilestoneTable({
                title: `Podiums in season ${selectedYear}`,
                countHeader: 'Podiums',
                items: seasonMilestoneStats.podiums,
                highlightColor: 'text-amber-300'
              })
            )}

            {/* 7. Laps led in season */}
            {(summaryFilter === 'all') && seasonMilestoneStats.lapsLed.length > 0 && (
              renderMilestoneTable({
                title: `Laps led in season ${selectedYear}`,
                countHeader: 'Laps led',
                items: seasonMilestoneStats.lapsLed,
                highlightColor: 'text-yellow-400'
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default PaceAnalyticsHub;
