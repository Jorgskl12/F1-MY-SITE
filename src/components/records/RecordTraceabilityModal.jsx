// src/components/records/RecordTraceabilityModal.jsx
// Precision Record Traceability, Exact Streak Breakdown & Historical Vault Audit
import React, { useState, useMemo } from 'react';
import { ModalPortal } from '../common/ModalPortal';
import { 
  Trophy, X, Calendar, MapPin, Shield, CheckCircle2, 
  ExternalLink, Sparkles, Award, TrendingUp, Info, Flag,
  FileCode, Database, Layers, Activity, ChevronRight, ChevronDown, ChevronUp,
  Flame, Clock, Target, BarChart2, Hash
} from 'lucide-react';
import { 
  getSeasonData, 
  getDriverSeasonStats, 
  getConstructorSeasonStats, 
  getAvailableYears, 
  getSeasonChampionDriver, 
  getSeasonChampionConstructor,
  normalizeDriverName
} from '../../services/f1DataEngine';

export function RecordTraceabilityModal({
  isOpen,
  onClose,
  recordItem,
  recordMeta,
  section,
  onSelectDriverModal,
  onSelectConstructorModal,
}) {
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [viewMode, setViewMode] = useState('gp'); // 'gp' | 'season'
  const [expandedSeasons, setExpandedSeasons] = useState(() => {
    const years = getAvailableYears();
    const initial = {};
    years.forEach((y) => { initial[y] = true; });
    return initial;
  });

  const toggleSeasonExpand = (year) => {
    setExpandedSeasons((prev) => ({
      ...prev,
      [year]: !prev[year],
    }));
  };

  // Análise profunda e extração exata das corridas que fundamentam o recorde
  const recordAnalysis = useMemo(() => {
    if (!recordItem || !recordMeta) {
      return {
        type: 'none',
        items: [],
        stats: null,
        isHistoricalOnly: false,
        historicalDossier: null,
      };
    }

    const availableYears = getAvailableYears();
    const recordKey = (recordMeta?.recordKey || '').toLowerCase();
    const categoryKey = (recordMeta?.categoryKey || '').toLowerCase();
    const recordLabel = (recordMeta?.recordLabel || '').toLowerCase();
    const rk = recordKey || categoryKey;

    const isMatch = (...terms) => {
      return terms.some((t) => rk.includes(t) || recordLabel.includes(t));
    };

    const targetName = recordItem.name || '';
    const normTargetName = normalizeDriverName(targetName);
    const targetSigla = recordItem.sigla || '';
    const targetVal = typeof recordItem.val === 'number' 
      ? recordItem.val 
      : parseFloat(String(recordItem.val)) || 0;

    // Helper de identificação de construtor
    const isConstructorMatch = (season, sigla) => {
      if (!sigla || !season?.pilotos || !season.pilotos[sigla]) return false;
      const p = season.pilotos[sigla];
      const teamName = (p.equipe || '').toLowerCase();
      const teamSig = (p.equipe_sigla || '').toLowerCase();
      const target = targetName.toLowerCase();

      return (
        teamName.includes(target) ||
        target.includes(teamName) ||
        teamSig === target ||
        (target.includes('mercedes') && (teamSig === 'mer' || teamName.includes('mercedes'))) ||
        (target.includes('ferrari') && (teamSig === 'fer' || teamName.includes('ferrari'))) ||
        (target.includes('red bull') && (teamSig === 'rbr' || teamName.includes('red bull'))) ||
        (target.includes('williams') && (teamSig === 'wil' || teamName.includes('williams'))) ||
        (target.includes('mclaren') && (teamSig === 'mcl' || teamName.includes('mclaren'))) ||
        (target.includes('force india') && (teamSig === 'fi' || teamName.includes('force india') || target.includes('racing point')))
      );
    };

    // Coleta todas as corridas cronológicas de todas as temporadas ativas
    const chronologicalRaces = [];
    for (const year of availableYears) {
      const season = getSeasonData(year);
      if (!season || !season.races) continue;

      let sDriverSigla = null;
      if (section === 'DRIVERS') {
        const found = Object.entries(season.pilotos || {}).find(
          ([sig, p]) => normalizeDriverName(p.nome) === normTargetName || sig === targetSigla
        );
        if (found) sDriverSigla = found[0];
      }

      season.races.forEach((r, idx) => {
        if (!r.results || !r.results.race) return;
        chronologicalRaces.push({
          year,
          roundNumber: idx + 1,
          gp_nome: r.gp_nome || r.nome,
          circuito: r.circuito,
          race: r,
          season,
          driverSigla: sDriverSigla,
        });
      });
    }

    // =========================================================================
    // CASO 1: RECORDES DE SEQUÊNCIAS CONSECUTIVAS (STREAKS)
    // Mostra EXCLUSIVAMENTE a sequência contígua de GPs que formou o recorde
    // =========================================================================
    const isStreakRecord = 
      isMatch('consecutive', 'consecutiv', 'seguidas', 'seguidos') ||
      rk.includes('consecutive_wins') ||
      rk.includes('consecutive_podiums') ||
      rk.includes('consecutive_poles') ||
      rk.includes('consecutive_points') ||
      rk.includes('consecutive_titles') ||
      rk.includes('consecutive_one_two') ||
      rk.includes('one_two_consecutive');

    if (isStreakRecord) {
      const isWinStreak = isMatch('vitoria', 'vitórias', 'win', 'wins');
      const isPodiumStreak = isMatch('podio', 'pódios', 'podium', 'podiums');
      const isPoleStreak = isMatch('pole', 'poles');
      const isPointStreak = isMatch('ponto', 'pontos', 'point', 'points');
      const isOneTwoStreak = isMatch('one_two', 'dobradinha');

      let currentStreak = [];
      let bestStreak = [];
      const allMatchingStreaks = [];

      for (const cr of chronologicalRaces) {
        const { year, roundNumber, gp_nome, circuito, race, season, driverSigla } = cr;
        const mainQualy = race.results.main_qualy || [];
        const raceGrid = race.results.race?.grid || [];
        const flSigla = race.results.race?.fastest_lap_piloto_sigla;

        let conditionMet = false;
        let raceDetail = '';

        if (section === 'DRIVERS') {
          if (!driverSigla) {
            // Piloto não competiu nesta temporada ativa
            if (currentStreak.length > 0) {
              allMatchingStreaks.push(currentStreak);
              if (currentStreak.length > bestStreak.length) bestStreak = [...currentStreak];
              currentStreak = [];
            }
            continue;
          }

          const gridItem = raceGrid.find((g) => g.piloto_sigla === driverSigla);
          const qualyIndex = mainQualy.findIndex((q) => q.piloto_sigla === driverSigla);
          const startPos = qualyIndex !== -1 ? qualyIndex + 1 : 0;
          const finishPos = typeof gridItem?.pos === 'number' ? gridItem.pos : 99;

          if (isWinStreak && finishPos === 1) {
            conditionMet = true;
            raceDetail = `Largou em P${startPos || 1} • Vitória (1º Lugar) • Tempo: ${gridItem?.tempo || 'Vencedor'}`;
          } else if (isPodiumStreak && finishPos >= 1 && finishPos <= 3) {
            conditionMet = true;
            raceDetail = `Largou em P${startPos || 'N/D'} • Pódio (P${finishPos}) • Tempo: ${gridItem?.tempo || 'Finalizou'}`;
          } else if (isPoleStreak && startPos === 1) {
            conditionMet = true;
            raceDetail = `Pole Position na Qualificação • Tempo: ${mainQualy[0]?.tempo || 'P1'}`;
          } else if (isPointStreak && (finishPos <= 10 || (gridItem?.pontos || 0) > 0)) {
            conditionMet = true;
            raceDetail = `Pontuou +${gridItem?.pontos || 0} pts • Finalizou em P${finishPos}`;
          }
        } else if (section === 'CONSTRUCTORS') {
          const winnerSigla = raceGrid[0]?.piloto_sigla;
          const isWinner = winnerSigla && isConstructorMatch(season, winnerSigla);
          const poleSigla = mainQualy[0]?.piloto_sigla;
          const isPole = poleSigla && isConstructorMatch(season, poleSigla);
          const podiumDrivers = raceGrid.filter(
            (g) => typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 3 && isConstructorMatch(season, g.piloto_sigla)
          );
          const topTwo = raceGrid.filter((g) => typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 2);
          const isOneTwo = topTwo.length === 2 && isConstructorMatch(season, topTwo[0].piloto_sigla) && isConstructorMatch(season, topTwo[1].piloto_sigla);
          const teamPoints = raceGrid.filter((g) => isConstructorMatch(season, g.piloto_sigla)).reduce((acc, g) => acc + (g.pontos || 0), 0);

          if (isWinStreak && isWinner) {
            conditionMet = true;
            const dName = season.pilotos[winnerSigla]?.nome || winnerSigla;
            raceDetail = `Vitória da equipe com ${dName} • Tempo: ${raceGrid[0]?.tempo || 'P1'}`;
          } else if (isPodiumStreak && podiumDrivers.length > 0) {
            conditionMet = true;
            const names = podiumDrivers.map((p) => `${season.pilotos[p.piloto_sigla]?.nome || p.piloto_sigla} (P${p.pos})`).join(', ');
            raceDetail = `Pódios no GP: ${names}`;
          } else if (isPoleStreak && isPole) {
            conditionMet = true;
            const dName = season.pilotos[poleSigla]?.nome || poleSigla;
            raceDetail = `Pole Position da equipe por ${dName} (${mainQualy[0]?.tempo || 'P1'})`;
          } else if (isOneTwoStreak && isOneTwo) {
            conditionMet = true;
            const d1 = season.pilotos[topTwo[0].piloto_sigla]?.nome || topTwo[0].piloto_sigla;
            const d2 = season.pilotos[topTwo[1].piloto_sigla]?.nome || topTwo[1].piloto_sigla;
            raceDetail = `Dobradinha: 1º ${d1} e 2º ${d2}`;
          } else if (isPointStreak && teamPoints > 0) {
            conditionMet = true;
            raceDetail = `Pontuou +${teamPoints} pts no Mundial de Construtores`;
          }
        }

        if (conditionMet) {
          currentStreak.push({
            year,
            roundNumber,
            gp_nome,
            circuito,
            details: raceDetail,
          });
          if (currentStreak.length > bestStreak.length) {
            bestStreak = [...currentStreak];
          }
        } else {
          if (currentStreak.length > 0) {
            allMatchingStreaks.push(currentStreak);
            currentStreak = [];
          }
        }
      }

      if (currentStreak.length > 0) {
        allMatchingStreaks.push(currentStreak);
      }

      // Se temos uma sequência comprovada correspondente nas temporadas ativas
      const matchingStreak = allMatchingStreaks.find((s) => s.length === targetVal) || bestStreak;

      if (matchingStreak && matchingStreak.length >= 2) {
        const enrichedList = matchingStreak.map((item, idx) => ({
          ...item,
          streakIndex: idx + 1,
          streakTotal: matchingStreak.length,
          details: `${idx + 1}ª da sequência • ${item.details}`,
        }));

        const startItem = matchingStreak[0];
        const endItem = matchingStreak[matchingStreak.length - 1];
        const seasonSpan = startItem.year === endItem.year 
          ? `Temporada ${startItem.year}` 
          : `${startItem.year} – ${endItem.year}`;

        return {
          type: 'streak',
          items: enrichedList,
          stats: {
            streakCount: matchingStreak.length,
            seasonSpan,
            startLabel: `${startItem.gp_nome} (${startItem.year})`,
            endLabel: `${endItem.gp_nome} (${endItem.year})`,
            efficiency: '100% no período',
            breakdownLabel: 'Extensão da Sequência',
          },
          isHistoricalOnly: false,
          historicalDossier: null,
        };
      }

      // Se a sequência pertence à era histórica (pré-2015, e.g. Sebastian Vettel 9 vitórias em 2013)
      return {
        type: 'streak',
        items: [],
        stats: {
          streakCount: targetVal,
          seasonSpan: recordItem.note || 'Era Clássica',
          startLabel: 'Início da Sequência Histórica',
          endLabel: 'Fim da Sequência Histórica',
          efficiency: '100% no período histórico',
          breakdownLabel: 'Sequência Consolidada',
        },
        isHistoricalOnly: true,
        historicalDossier: {
          title: `Sequência Histórica Oficial: ${targetVal} GPs Consecutivos`,
          holder: recordItem.name,
          details: recordItem.note 
            ? `Marco estabelecido no período: ${recordItem.note}`
            : `Recorde lendário consolidado nos registros oficiais da F1 anteriores a 2015.`,
          provenance: 'Registro canônico preservado na base histórica da FIA (1950–2014).',
        },
      };
    }

    // =========================================================================
    // CASO 2: RECORDES DA MESMA TEMPORADA (SEASON RECORDS)
    // Mostra EXCLUSIVAMENTE as corridas daquela temporada específica
    // =========================================================================
    const isSingleSeasonRecord =
      isMatch('season_wins', 'season_podiums', 'season_poles', 'season_points', 'season_overtakes') ||
      isMatch('na mesma temporada', 'em uma temporada', 'numa temporada', 'por temporada') ||
      rk.includes('season_');

    if (isSingleSeasonRecord) {
      // Tenta extrair o ano do note (ex: "2015 (38 GPs)" -> 2015)
      const yearMatch = recordItem.note ? String(recordItem.note).match(/20\d\d/) : null;
      let targetSeasonYear = yearMatch ? parseInt(yearMatch[0], 10) : null;

      // Se não encontrou no note, busca em qual temporada ativa o valor coincide
      if (!targetSeasonYear) {
        for (const yr of availableYears) {
          if (section === 'DRIVERS') {
            const dStats = getDriverSeasonStats(yr);
            const found = dStats.find((d) => normalizeDriverName(d.nome) === normTargetName);
            if (found) {
              if (
                (isMatch('vitoria', 'win') && found.vitorias === targetVal) ||
                (isMatch('podio', 'podium') && found.podiums === targetVal) ||
                (isMatch('pole') && found.poles === targetVal) ||
                (isMatch('ponto', 'point') && found.pontos === targetVal)
              ) {
                targetSeasonYear = yr;
                break;
              }
            }
          }
        }
      }

      if (targetSeasonYear && availableYears.includes(targetSeasonYear)) {
        const season = getSeasonData(targetSeasonYear);
        const seasonRaces = season?.races || [];
        const seasonItems = [];

        let dSigla = null;
        if (section === 'DRIVERS') {
          const found = Object.entries(season.pilotos || {}).find(
            ([sig, p]) => normalizeDriverName(p.nome) === normTargetName || sig === targetSigla
          );
          if (found) dSigla = found[0];
        }

        seasonRaces.forEach((r, idx) => {
          if (!r.results || !r.results.race) return;
          const mainQualy = r.results.main_qualy || [];
          const raceGrid = r.results.race?.grid || [];
          const flSigla = r.results.race?.fastest_lap_piloto_sigla;

          let match = false;
          let details = '';

          if (section === 'DRIVERS' && dSigla) {
            const gridItem = raceGrid.find((g) => g.piloto_sigla === dSigla);
            const qualyIndex = mainQualy.findIndex((q) => q.piloto_sigla === dSigla);
            const startPos = qualyIndex !== -1 ? qualyIndex + 1 : 0;
            const finishPos = typeof gridItem?.pos === 'number' ? gridItem.pos : 99;

            if (isMatch('vitoria', 'win') && finishPos === 1) {
              match = true;
              details = `Vitória (1º Lugar) • Largou em P${startPos || 1} • Tempo: ${gridItem?.tempo || 'P1'}`;
            } else if (isMatch('podio', 'podium') && finishPos >= 1 && finishPos <= 3) {
              match = true;
              details = `Pódio (P${finishPos}) • Largou em P${startPos || 'N/D'}`;
            } else if (isMatch('pole') && startPos === 1) {
              match = true;
              details = `Pole Position • Tempo: ${mainQualy[0]?.tempo || 'P1'}`;
            } else if (isMatch('ponto', 'point') && (finishPos <= 10 || (gridItem?.pontos || 0) > 0)) {
              match = true;
              details = `+${gridItem?.pontos || 0} pts • Chegada em P${finishPos}`;
            } else if (isMatch('overtake') && (gridItem?.overtakes || 0) > 0) {
              match = true;
              details = `+${gridItem.overtakes} ultrapassagens realizadas em pista`;
            } else if (isMatch('fast_lap') && flSigla === dSigla) {
              match = true;
              details = `Volta mais rápida: ${r.results.race?.fastest_lap_time || 'N/D'}`;
            }
          } else if (section === 'CONSTRUCTORS') {
            const winnerSigla = raceGrid[0]?.piloto_sigla;
            const isWinner = winnerSigla && isConstructorMatch(season, winnerSigla);
            const poleSigla = mainQualy[0]?.piloto_sigla;
            const isPole = poleSigla && isConstructorMatch(season, poleSigla);
            const podiumDrivers = raceGrid.filter(
              (g) => typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 3 && isConstructorMatch(season, g.piloto_sigla)
            );
            const teamPoints = raceGrid.filter((g) => isConstructorMatch(season, g.piloto_sigla)).reduce((acc, g) => acc + (g.pontos || 0), 0);

            if (isMatch('vitoria', 'win') && isWinner) {
              match = true;
              const dName = season.pilotos[winnerSigla]?.nome || winnerSigla;
              details = `Vitória conquistada por ${dName}`;
            } else if (isMatch('podio', 'podium') && podiumDrivers.length > 0) {
              match = true;
              details = `Pódios no GP (${podiumDrivers.length} carros)`;
            } else if (isMatch('pole') && isPole) {
              match = true;
              details = `Pole Position da equipe`;
            } else if (isMatch('ponto', 'point') && teamPoints > 0) {
              match = true;
              details = `+${teamPoints} pts para o Mundial de Construtores`;
            }
          }

          if (match) {
            seasonItems.push({
              year: targetSeasonYear,
              roundNumber: idx + 1,
              gp_nome: r.gp_nome || r.nome,
              circuito: r.circuito,
              details,
            });
          }
        });

        const totalSeasonGps = seasonRaces.length;
        const ratePct = totalSeasonGps > 0 ? ((seasonItems.length / totalSeasonGps) * 100).toFixed(1) : '0.0';

        return {
          type: 'single_season',
          items: seasonItems,
          stats: {
            season: targetSeasonYear,
            achieved: seasonItems.length,
            totalGps: totalSeasonGps,
            rate: `${ratePct}% de aproveitamento`,
            breakdownLabel: `Temporada ${targetSeasonYear}`,
          },
          isHistoricalOnly: false,
          historicalDossier: null,
        };
      }

      // Recorde de temporada anterior a 2015 (ex: Schumacher 13 em 2004, Vettel 13 em 2013)
      return {
        type: 'single_season',
        items: [],
        stats: {
          season: targetSeasonYear || 'Histórico',
          achieved: targetVal,
          totalGps: '—',
          rate: 'Recorde Consolidado',
          breakdownLabel: 'Temporada Histórica',
        },
        isHistoricalOnly: true,
        historicalDossier: {
          title: `Recorde de Temporada Histórico: ${targetVal} ${recordMeta.unitLabel || 'conquistas'}`,
          holder: recordItem.name,
          details: recordItem.note 
            ? `Estabelecido na temporada: ${recordItem.note}`
            : `Marca histórica registrada nos anais da Fórmula 1 pré-2015.`,
          provenance: 'Registro canônico consolidado (1950–2014).',
        },
      };
    }

    // =========================================================================
    // CASO 3: TÍTULOS MUNDIAIS (CAMPEONATOS)
    // Mostra as temporadas em que conquistou o caneco
    // =========================================================================
    const isChampionship = isMatch('titulo', 'titulos', 'champ', 'campeonato', 'title');
    if (isChampionship) {
      const titleItems = [];
      for (const year of availableYears) {
        if (section === 'DRIVERS') {
          const champ = getSeasonChampionDriver(year);
          if (champ && (champ.sigla === targetSigla || normalizeDriverName(champ.nome) === normTargetName)) {
            titleItems.push({
              year,
              roundNumber: 'Final',
              gp_nome: `Mundial de Pilotos da Temporada ${year}`,
              circuito: `Consagração Oficial FIA S${year - 2000}`,
              details: `Campeão Mundial com ${champ.pontos} pts (${champ.vitorias} vitórias)`,
            });
          }
        } else if (section === 'CONSTRUCTORS') {
          const champC = getSeasonChampionConstructor(year);
          if (champC && (champC.nome.toLowerCase().includes(targetName.toLowerCase()) || targetName.toLowerCase().includes(champC.nome.toLowerCase()))) {
            titleItems.push({
              year,
              roundNumber: 'Final',
              gp_nome: `Mundial de Construtores da Temporada ${year}`,
              circuito: `Consagração de Construtores S${year - 2000}`,
              details: `Campeã Mundial de Construtores com ${champC.pontos} pts (${champC.vitorias} vitórias)`,
            });
          }
        }
      }

      return {
        type: 'championship',
        items: titleItems,
        stats: {
          activeTitles: titleItems.length,
          totalTitles: targetVal,
          historicalTitles: Math.max(0, targetVal - titleItems.length),
          breakdownLabel: 'Títulos Mundiais',
        },
        isHistoricalOnly: titleItems.length === 0,
        historicalDossier: titleItems.length === 0 ? {
          title: `Total de Campeonatos Mundiais: ${targetVal}`,
          holder: recordItem.name,
          details: recordItem.note ? `Anos dos títulos: ${recordItem.note}` : 'Campeão Mundial Histórico da F1.',
          provenance: 'Registro oficial do Hall of Fame da Fórmula 1.',
        } : null,
      };
    }

    // =========================================================================
    // CASO 4: RECORDES CUMULATIVOS DE CARREIRA (WINS, POLES, PODIUMS, POINTS, ETC.)
    // =========================================================================
    const cumulativeItems = [];
    for (const cr of chronologicalRaces) {
      const { year, roundNumber, gp_nome, circuito, race, season, driverSigla } = cr;
      const mainQualy = race.results.main_qualy || [];
      const raceGrid = race.results.race?.grid || [];
      const flSigla = race.results.race?.fastest_lap_piloto_sigla;
      const lapsLedStats = race.results.race?.laps_led_stats || [];

      let matched = false;
      let details = '';

      if (section === 'DRIVERS' && driverSigla) {
        const gridItem = raceGrid.find((g) => g.piloto_sigla === driverSigla);
        const qualyIndex = mainQualy.findIndex((q) => q.piloto_sigla === driverSigla);
        const startPos = qualyIndex !== -1 ? qualyIndex + 1 : 0;
        const finishPos = typeof gridItem?.pos === 'number' ? gridItem.pos : 99;
        const isWinner = finishPos === 1;
        const isPole = startPos === 1;
        const isPodium = finishPos >= 1 && finishPos <= 3;
        const isFastestLap = flSigla === driverSigla;
        const targetLapsLed = lapsLedStats.find((l) => l.sigla === driverSigla)?.laps || 0;
        const isHatTrick = isWinner && isPole && isFastestLap;

        if (isMatch('hat_trick', 'hat trick', 'hat-trick')) {
          if (isHatTrick) {
            matched = true;
            details = 'Hat-Trick: Pole Position + Vitória + Volta Mais Rápida';
          }
        } else if (isMatch('grand_slam', 'grand slam', 'grand-slam')) {
          const totalLaps = lapsLedStats.reduce((acc, l) => acc + (l.laps || 0), 0);
          if (isHatTrick && targetLapsLed === totalLaps && totalLaps > 0) {
            matched = true;
            details = `Grand Slam: Pole + Vitória + VR + Liderou todas as ${targetLapsLed} voltas`;
          }
        } else if (isMatch('wins_from_pole') || (recordLabel.includes('vitória') && recordLabel.includes('pole'))) {
          if (isWinner && isPole) {
            matched = true;
            details = `Partiu da Pole (P1) e venceu a corrida (${gridItem?.tempo || 'P1'})`;
          }
        } else if (isMatch('wins_not_from_pole') || (recordLabel.includes('vitória') && recordLabel.includes('sem pole'))) {
          if (isWinner && !isPole) {
            matched = true;
            details = `Venceu largando fora da pole (Largou em P${startPos || 'N/D'})`;
          }
        } else if (isMatch('vitoria', 'vitorias', 'win', 'wins', 'total_wins')) {
          if (isWinner) {
            matched = true;
            details = `Vencedor do GP • Largou em P${startPos || 1} • Tempo: ${gridItem?.tempo || 'P1'}`;
          }
        } else if (isMatch('pole', 'poles', 'total_poles')) {
          if (isPole) {
            matched = true;
            details = `Pole Position • Tempo na Qualificação: ${mainQualy[0]?.tempo || 'P1'}`;
          }
        } else if (isMatch('podio', 'podios', 'podium', 'podiums', 'total_podiums')) {
          if (isPodium) {
            matched = true;
            details = `Terminou no Pódio (P${finishPos}) • Largou em P${startPos || 'N/D'}`;
          }
        } else if (isMatch('fast_lap', 'fastest_lap', 'volta mais rápida')) {
          if (isFastestLap) {
            matched = true;
            details = `Volta Mais Rápida da Corrida (${race.results.race?.fastest_lap_time || 'N/D'})`;
          }
        } else if (isMatch('total_points', 'pontos', 'point', 'points')) {
          if (gridItem && gridItem.pontos > 0) {
            matched = true;
            details = `Pontuou +${gridItem.pontos} pts (Terminou em P${finishPos})`;
          }
        } else if (isMatch('laps_led', 'voltas na liderança')) {
          if (targetLapsLed > 0) {
            matched = true;
            details = `Liderou ${targetLapsLed} voltas do GP`;
          }
        } else if (isMatch('overtake', 'ultrapassagem', 'ultrapassagens', 'total_overtakes')) {
          if ((gridItem?.overtakes || 0) > 0) {
            matched = true;
            details = `Realizou ${gridItem.overtakes} ultrapassagens no GP`;
          }
        } else if (isMatch('starts', 'corridas', 'disputado', 'gps disputados')) {
          if (gridItem) {
            matched = true;
            details = `Participou da etapa (Posição final: P${finishPos || 'N/D'})`;
          }
        }
      } else if (section === 'CONSTRUCTORS') {
        const winnerSigla = raceGrid[0]?.piloto_sigla;
        const isWinner = winnerSigla && isConstructorMatch(season, winnerSigla);
        const poleSigla = mainQualy[0]?.piloto_sigla;
        const isPole = poleSigla && isConstructorMatch(season, poleSigla);
        const podiumDrivers = raceGrid.filter(
          (g) => typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 3 && isConstructorMatch(season, g.piloto_sigla)
        );
        const topTwo = raceGrid.filter((g) => typeof g.pos === 'number' && g.pos >= 1 && g.pos <= 2);
        const isOneTwo = topTwo.length === 2 && isConstructorMatch(season, topTwo[0].piloto_sigla) && isConstructorMatch(season, topTwo[1].piloto_sigla);
        const topTwoQ = mainQualy.filter((q) => typeof q.pos === 'number' && q.pos >= 1 && q.pos <= 2);
        const isFrontRow = topTwoQ.length === 2 && isConstructorMatch(season, topTwoQ[0].piloto_sigla) && isConstructorMatch(season, topTwoQ[1].piloto_sigla);
        const teamPts = raceGrid.filter((g) => isConstructorMatch(season, g.piloto_sigla)).reduce((sum, g) => sum + (g.pontos || 0), 0);

        if (isMatch('one_two', 'dobradinha')) {
          if (isOneTwo) {
            matched = true;
            const d1 = season.pilotos[topTwo[0].piloto_sigla]?.nome || topTwo[0].piloto_sigla;
            const d2 = season.pilotos[topTwo[1].piloto_sigla]?.nome || topTwo[1].piloto_sigla;
            details = `Dobradinha: 1º ${d1} e 2º ${d2}`;
          }
        } else if (isMatch('front_row', 'primeira fila')) {
          if (isFrontRow) {
            matched = true;
            details = 'Primeira Fila Completa da Equipe na Qualificação (P1 + P2)';
          }
        } else if (isMatch('vitoria', 'win', 'wins')) {
          if (isWinner) {
            matched = true;
            const dName = season.pilotos[winnerSigla]?.nome || winnerSigla;
            details = `Vitória da equipe por ${dName} (${raceGrid[0]?.tempo || 'P1'})`;
          }
        } else if (isMatch('pole', 'poles')) {
          if (isPole) {
            matched = true;
            const dName = season.pilotos[poleSigla]?.nome || poleSigla;
            details = `Pole Position da equipe por ${dName}`;
          }
        } else if (isMatch('podio', 'podium', 'podiums')) {
          if (podiumDrivers.length > 0) {
            matched = true;
            const names = podiumDrivers.map((p) => `${season.pilotos[p.piloto_sigla]?.nome || p.piloto_sigla} (P${p.pos})`).join(', ');
            details = `Pódios no GP: ${names}`;
          }
        } else if (isMatch('ponto', 'point', 'points')) {
          if (teamPts > 0) {
            matched = true;
            details = `Somou +${teamPts} pontos para os Construtores`;
          }
        }
      }

      if (matched) {
        cumulativeItems.push({
          year,
          roundNumber,
          gp_nome,
          circuito,
          details,
        });
      }
    }

    // Ordenação: mais recente primeiro para cumulativo
    cumulativeItems.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return (b.roundNumber || 0) - (a.roundNumber || 0);
    });

    const modernTotal = cumulativeItems.length;
    const historicalBase = Math.max(0, targetVal - modernTotal);

    return {
      type: 'cumulative',
      items: cumulativeItems,
      stats: {
        targetVal,
        modernTotal,
        historicalBase,
        breakdownLabel: 'Consolidado da Carreira',
      },
      isHistoricalOnly: modernTotal === 0 && targetVal > 0,
      historicalDossier: modernTotal === 0 ? {
        title: `Marca Histórica: ${targetVal} ${recordMeta.unitLabel || 'registros'}`,
        holder: recordItem.name,
        details: recordItem.note 
          ? `Nota Histórica: ${recordItem.note}`
          : `Registro lendário de carreira preservado nos anais da F1 pré-2015.`,
        provenance: 'Registro consolidado na base clássica da FIA.',
      } : null,
    };
  }, [section, recordItem, recordMeta]);

  // Agrupamento dos feitos por temporada para o modo "Por Temporada"
  const achievementsBySeason = useMemo(() => {
    const grouped = {};
    recordAnalysis.items.forEach((ach) => {
      if (!grouped[ach.year]) grouped[ach.year] = [];
      grouped[ach.year].push(ach);
    });
    return Object.entries(grouped)
      .map(([year, achs]) => ({
        year: parseInt(year, 10),
        achievements: achs,
      }))
      .sort((a, b) => b.year - a.year);
  }, [recordAnalysis.items]);

  if (!isOpen || !recordItem || !recordMeta) return null;

  const availableYears = getAvailableYears();
  const isCurrentActive = !!recordItem.active;

  const displayVal = typeof recordItem.val === 'number' 
    ? (Number.isInteger(recordItem.val) ? recordItem.val : recordItem.val.toFixed(1))
    : recordItem.val;

  const displayedItems = showAllAchievements 
    ? recordAnalysis.items 
    : recordAnalysis.items.slice(0, 8);

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-2xl bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.08] rounded-none overflow-hidden flex flex-col max-h-[88vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho */}
          <div className="px-6 pt-5 pb-4 border-b border-white/[0.07] flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>Recorde histórico</span>
                <span aria-hidden="true">·</span>
                <span>{section === 'DRIVERS' ? 'Pilotos' : 'Construtores'}</span>
                {recordMeta.categoryLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{recordMeta.categoryLabel}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-wide mt-1 leading-tight">
                {recordMeta.recordLabel}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar detalhes do recorde"
              className="p-2 -mr-1 -mt-1 rounded-none text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Corpo */}
          <div className="overflow-y-auto custom-scrollbar flex-1 divide-y divide-white/[0.06]">
            {/* Resumo do detentor */}
            <div className="px-6 py-5 flex items-center justify-between gap-6">
              <div className="min-w-0">
                <div className="text-xs text-zinc-500">
                  {recordMeta.rank ? `Posição #${recordMeta.rank}` : 'Detentor da marca'}
                  <span aria-hidden="true"> · </span>
                  <span>{isCurrentActive ? 'Ativo no grid' : 'Registro histórico'}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-white mt-0.5 truncate">
                  {recordItem.name}
                </h3>
                {(recordItem.sigla || recordItem.note) && (
                  <div className="text-xs text-zinc-400 mt-1 flex items-center gap-2 flex-wrap">
                    {recordItem.sigla && <span className="font-mono text-zinc-300">{recordItem.sigla}</span>}
                    {recordItem.sigla && recordItem.note && <span className="text-zinc-600" aria-hidden="true">·</span>}
                    {recordItem.note && <span>{recordItem.note}</span>}
                  </div>
                )}
              </div>

              <div className="text-right shrink-0">
                <div className="text-[11px] text-zinc-500">
                  {recordMeta.unitLabel || 'Marca'}
                </div>
                <div className="font-display text-4xl font-bold text-white leading-none mt-1 tabular-nums">
                  {displayVal}
                </div>
              </div>
            </div>

            {/* Métricas de contexto */}
            {recordAnalysis.type === 'streak' && recordAnalysis.stats && (
              <div className="px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs tabular-nums">
                <div>
                  <span className="text-zinc-500 block">Sequência</span>
                  <span className="text-white font-semibold mt-0.5 block">{recordAnalysis.stats.streakCount} GPs</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Período</span>
                  <span className="text-zinc-200 font-medium mt-0.5 block truncate">{recordAnalysis.stats.seasonSpan}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Início</span>
                  <span className="text-zinc-200 mt-0.5 block truncate" title={recordAnalysis.stats.startLabel}>{recordAnalysis.stats.startLabel}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Aproveitamento</span>
                  <span className="text-zinc-200 mt-0.5 block">100% no período</span>
                </div>
              </div>
            )}

            {recordAnalysis.type === 'single_season' && recordAnalysis.stats && (
              <div className="px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs tabular-nums">
                <div>
                  <span className="text-zinc-500 block">Temporada</span>
                  <span className="text-white font-semibold mt-0.5 block">{recordAnalysis.stats.season}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">No ano</span>
                  <span className="text-white font-semibold mt-0.5 block">{recordAnalysis.stats.achieved}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Etapas</span>
                  <span className="text-zinc-200 mt-0.5 block">{recordAnalysis.stats.totalGps}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Aproveitamento</span>
                  <span className="text-zinc-200 mt-0.5 block">{recordAnalysis.stats.rate}</span>
                </div>
              </div>
            )}

            {recordAnalysis.type === 'cumulative' && recordAnalysis.stats && (
              <div className="px-6 py-4 flex items-center gap-x-8 gap-y-3 flex-wrap text-xs tabular-nums">
                <div>
                  <span className="text-zinc-500 block">Base histórica</span>
                  <span className="text-zinc-200 font-semibold mt-0.5 block">{recordAnalysis.stats.historicalBase}</span>
                </div>
                {availableYears.map((yr) => {
                  const count = recordAnalysis.items.filter((a) => a.year === yr).length;
                  return (
                    <div key={yr}>
                      <span className="text-zinc-500 block">{yr}</span>
                      <span className="text-zinc-200 font-semibold mt-0.5 block">+{count}</span>
                    </div>
                  );
                })}
                <div>
                  <span className="text-zinc-500 block">Total</span>
                  <span className="text-white font-semibold mt-0.5 block">{displayVal}</span>
                </div>
              </div>
            )}

            {/* Dossiê histórico pré-2015 */}
            {recordAnalysis.isHistoricalOnly && recordAnalysis.historicalDossier && (
              <div className="px-6 py-5 space-y-1.5">
                <div className="text-xs text-zinc-500">Registro consolidado pré-2015</div>
                <h4 className="text-sm font-semibold text-white">
                  {recordAnalysis.historicalDossier.title}
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {recordAnalysis.historicalDossier.details}
                </p>
                <p className="text-xs text-zinc-500 pt-1">
                  {recordAnalysis.historicalDossier.provenance}
                </p>
              </div>
            )}

            {/* Comprovação corrida a corrida */}
            {!recordAnalysis.isHistoricalOnly && recordAnalysis.items.length > 0 && (
              <div className="px-6 py-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs font-medium text-zinc-300 tabular-nums">
                    {recordAnalysis.type === 'streak'
                      ? `Sequência comprovada (${recordAnalysis.items.length} GPs)`
                      : `Etapas registradas (${recordAnalysis.items.length})`}
                  </div>

                  <div className="flex items-center gap-1 p-0.5 bg-[#050506] border border-white/[0.07] rounded-none self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setViewMode('gp')}
                      className={`px-3 py-1 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                        viewMode === 'gp' ? 'bg-[#131316] text-white' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Por GP
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('season')}
                      className={`px-3 py-1 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                        viewMode === 'season' ? 'bg-[#131316] text-white' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Por temporada
                    </button>
                  </div>
                </div>

                {viewMode === 'gp' && (
                  <div>
                    <div className="divide-y divide-white/[0.05] max-h-72 overflow-y-auto custom-scrollbar">
                      {displayedItems.map((ach, idx) => (
                        <div
                          key={idx}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs"
                        >
                          <div className="flex items-baseline gap-2 min-w-0">
                            {ach.streakIndex ? (
                              <span className="font-mono text-[11px] text-zinc-500 tabular-nums shrink-0">
                                {ach.streakIndex}.
                              </span>
                            ) : null}
                            <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">
                              {ach.year} {typeof ach.roundNumber === 'number' ? `R${String(ach.roundNumber).padStart(2, '0')}` : ach.roundNumber}
                            </span>
                            <span className="text-white font-medium truncate">{ach.gp_nome}</span>
                            {ach.circuito && (
                              <span className="text-zinc-500 truncate hidden sm:inline">· {ach.circuito}</span>
                            )}
                          </div>
                          <span className="text-zinc-300 text-xs shrink-0 sm:text-right">
                            {ach.details}
                          </span>
                        </div>
                      ))}
                    </div>

                    {recordAnalysis.items.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setShowAllAchievements(!showAllAchievements)}
                        className="mt-3 w-full py-2 text-xs font-medium text-zinc-400 hover:text-white border-t border-white/[0.06] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {showAllAchievements ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Mostrar menos</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            <span>Ver todas as {recordAnalysis.items.length} etapas</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {viewMode === 'season' && (
                  <div className="divide-y divide-white/[0.06]">
                    {recordAnalysis.stats?.historicalBase > 0 && (
                      <div className="py-3 flex items-center justify-between text-xs tabular-nums">
                        <div>
                          <div className="font-medium text-zinc-200">Base histórica (até 2014)</div>
                          <div className="text-zinc-500 mt-0.5">Registros anteriores ao arquivo de telemetria</div>
                        </div>
                        <span className="font-mono text-zinc-300 font-semibold">
                          {recordAnalysis.stats.historicalBase}
                        </span>
                      </div>
                    )}

                    {achievementsBySeason.map(({ year, achievements }) => {
                      const isExpanded = !!expandedSeasons[year];
                      return (
                        <div key={year} className="py-1">
                          <button
                            type="button"
                            onClick={() => toggleSeasonExpand(year)}
                            className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:text-white transition-colors"
                          >
                            <div className="flex items-baseline gap-2.5 text-xs">
                              <span className="text-sm font-semibold text-white tabular-nums">
                                Temporada {year}
                              </span>
                              <span className="text-zinc-500 tabular-nums">
                                {achievements.length} {achievements.length === 1 ? 'registro' : 'registros'}
                              </span>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-zinc-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-zinc-500" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="pb-3 pl-3 border-l border-white/[0.08] space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar">
                              {achievements.map((ach, idx) => (
                                <div
                                  key={idx}
                                  className="py-1 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs"
                                >
                                  <div className="flex items-baseline gap-2 min-w-0">
                                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums shrink-0">
                                      {typeof ach.roundNumber === 'number' ? `R${String(ach.roundNumber).padStart(2, '0')}` : ach.roundNumber}
                                    </span>
                                    <span className="text-zinc-200 font-medium truncate">{ach.gp_nome}</span>
                                  </div>
                                  <span className="text-zinc-400 shrink-0 sm:text-right">{ach.details}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Rodapé */}
          <div className="px-6 py-4 border-t border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-zinc-500 hidden sm:inline">
              Registros consolidados da simulação
            </span>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-none text-xs font-medium text-zinc-300 hover:text-white transition-colors"
              >
                Fechar
              </button>

              {section === 'DRIVERS' && onSelectDriverModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectDriverModal(recordItem.sigla || recordItem.name);
                  }}
                  className="px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Abrir perfil</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}

              {section === 'CONSTRUCTORS' && onSelectConstructorModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectConstructorModal(recordItem.name);
                  }}
                  className="px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Abrir equipe</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
