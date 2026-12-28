// src/services/intelligenceArchiveEngine.js - High-Intelligence Archive Engine
import { getSeasonData, getAllTimeHallOfFame, getAllTimeConstructors } from './f1DataEngine';

export function getIntelligenceArchiveForRound(year, roundNumber) {
  const season = getSeasonData(year);
  if (!season) {
    return { round: 1, totalRounds: 1, gpName: 'GP Desconhecido', year, items: [] };
  }

  const completedRaces = season.races.filter((r) => r.results && r.results.race);
  const totalRounds = completedRaces.length;
  
  if (roundNumber > totalRounds || roundNumber < 1) {
    return { round: roundNumber, totalRounds, gpName: 'N/A', year, items: [] };
  }

  const targetRace = completedRaces[roundNumber - 1];
  if (!targetRace) {
    return { round: roundNumber, totalRounds, gpName: 'N/A', year, items: [] };
  }

  const gpName = targetRace.gp_nome;
  const items = [];
  const emittedKeys = new Set();

  const allTimeDrivers = getAllTimeHallOfFame();
  const allTimeTeams = getAllTimeConstructors();

  const prevDriverStats = new Map();
  const currDriverStats = new Map();

  allTimeDrivers.forEach((d) => {
    const seasonData = d.sourcesBreakdown.seasons[year];
    const baseWins = d.vitorias - (seasonData?.vitorias || 0);
    const basePoles = d.poles - (seasonData?.poles || 0);
    const basePodiums = d.podiums - (seasonData?.podiums || 0);
    const baseFl = d.fastest_laps - (seasonData?.fastest_laps || 0);
    const basePts = d.pontos - (seasonData?.pontos || 0);
    const baseStarts = d.corridas - (seasonData?.corridas || 0);

    const initStat = {
      id: d.id,
      name: d.nome,
      country: d.pais,
      team: d.equipeAtual || '',
      wins: baseWins,
      poles: basePoles,
      podiums: basePodiums,
      fastestLaps: baseFl,
      pts: basePts,
      starts: baseStarts,
      lapsLed: d.laps_led - (seasonData?.laps_led || 0),
      overtakes: d.overtakes - (seasonData?.overtakes || 0),
    };

    prevDriverStats.set(d.id, { ...initStat });
    currDriverStats.set(d.id, { ...initStat });
  });

  for (let r = 0; r < roundNumber; r++) {
    const race = completedRaces[r];
    const isTarget = r === roundNumber - 1;

    const rGrid = race.results?.race?.grid || [];
    const qGrid = race.results?.main_qualy || [];
    const flSigla = race.results?.race?.fastest_lap_piloto_sigla;
    const sGrid = race.results?.sprint_race?.grid || [];
    const lapsLedStats = race.results?.race?.laps_led_stats || [];

    rGrid.forEach((res) => {
      const sigla = res.piloto_sigla;
      const targetMap = isTarget ? currDriverStats : prevDriverStats;
      const stat = targetMap.get(sigla);
      if (!stat) return;

      let racePts = res.pontos || 0;
      const sprintRes = sGrid.find((s) => s.piloto_sigla === sigla);
      if (sprintRes) racePts += sprintRes.pontos || 0;

      const driverLapsLed = lapsLedStats.find((l) => l.sigla === sigla)?.laps || 0;

      stat.starts += 1;
      stat.pts += racePts;
      stat.lapsLed += driverLapsLed;

      const qIdx = qGrid.findIndex((q) => q.piloto_sigla === sigla);
      const startPos = qIdx !== -1 ? qIdx + 1 : 0;
      const finishPos = typeof res.pos === 'number' ? res.pos : 0;
      if (startPos > 0 && finishPos > 0 && startPos > finishPos) {
        stat.overtakes += (startPos - finishPos);
      }

      if (res.pos === 1) stat.wins += 1;
      if (typeof res.pos === 'number' && res.pos <= 3) stat.podiums += 1;
      if (flSigla === sigla) stat.fastestLaps += 1;
    });

    if (qGrid[0]) {
      const poleSigla = qGrid[0].piloto_sigla;
      const targetMap = isTarget ? currDriverStats : prevDriverStats;
      const stat = targetMap.get(poleSigla);
      if (stat) stat.poles += 1;
    }

    if (!isTarget) {
      prevDriverStats.forEach((v, k) => {
        const curr = currDriverStats.get(k);
        if (curr) {
          curr.wins = v.wins;
          curr.poles = v.poles;
          curr.podiums = v.podiums;
          curr.fastestLaps = v.fastestLaps;
          curr.pts = v.pts;
          curr.starts = v.starts;
          curr.lapsLed = v.lapsLed;
          curr.overtakes = v.overtakes;
        }
      });
    }
  }

  const buildRankingTable = (metric, highlightSigla) => {
    const sorted = Array.from(currDriverStats.values())
      .filter((d) => Number(d[metric]) > 0)
      .sort((a, b) => Number(b[metric]) - Number(a[metric]));

    return sorted.map((d, idx) => ({
      rank: idx + 1,
      name: d.name,
      value: d[metric],
      isHighlighted: d.id === highlightSigla,
      teamOrCountry: d.country,
      sigla: d.id,
    }));
  };

  const getRank = (list, sigla, metric) => {
    const sorted = [...list].sort((a, b) => Number(b[metric]) - Number(a[metric]));
    const idx = sorted.findIndex((x) => x.id === sigla);
    return idx >= 0 ? idx + 1 : 999;
  };

  const rGrid = targetRace.results?.race?.grid || [];
  const qGrid = targetRace.results?.main_qualy || [];
  const flSigla = targetRace.results?.race?.fastest_lap_piloto_sigla;
  const poleSigla = qGrid[0]?.piloto_sigla;
  const winner = rGrid[0];

  if (winner && winner.piloto_sigla) {
    const wSigla = winner.piloto_sigla;
    const curr = currDriverStats.get(wSigla);
    const prev = prevDriverStats.get(wSigla);

    if (curr && prev) {
      const prevRank = getRank(Array.from(prevDriverStats.values()), wSigla, 'wins');
      const currRank = getRank(Array.from(currDriverStats.values()), wSigla, 'wins');
      const table = buildRankingTable('wins', wSigla);

      const isHatTrick = wSigla === poleSigla && wSigla === flSigla;
      const isFirstWin = prev.wins === 0 && curr.wins === 1;

      let headline = `Vitória Histórica: ${curr.name} conquista o ${gpName}!`;
      let category = 'RECORD';
      let subtext = `Alcança ${curr.wins} vitórias na carreira (Posição #${currRank} All-Time).`;

      if (isFirstWin) {
        headline = `Primeira Vitória na Carreira: ${curr.name} vence seu primeiro GP na F1!`;
        category = 'FIRST_TIME';
        subtext = `Uma estreia triunfal no topo do pódio durante o ${gpName}.`;
      } else if (isHatTrick) {
        headline = `Grand Slam / Hat-Trick: ${curr.name} domina o fim de semana com Pole, Vitória e Volta Mais Rápida!`;
        subtext = `Desempenho perfeito e vitória contundente de ponta a ponta.`;
      }

      const key = `win-${wSigla}-${roundNumber}`;
      if (!emittedKeys.has(key)) {
        emittedKeys.add(key);
        items.push({
          id: key,
          category,
          type: 'DRIVER',
          icon: 'RECORD',
          accentColor: 'border-amber-500/60 bg-amber-500/5',
          headline,
          subtext,
          roundNumber,
          gpName,
          year,
          driverSigla: wSigla,
          recordContext: {
            recordTitle: 'Ranking Histórico de Vitórias na Fórmula 1',
            metricLabel: 'Vitórias em GPs',
            previousValue: prev.wins,
            newValue: curr.wins,
            delta: '+1',
            previousRank: prevRank,
            newRank: currRank,
            historicalRankingTable: table,
          },
        });
      }
    }
  }

  currDriverStats.forEach((curr, sigla) => {
    const prev = prevDriverStats.get(sigla);
    if (!prev) return;

    if (prev.podiums === 0 && curr.podiums > 0) {
      const key = `first-pod-${sigla}-${roundNumber}`;
      if (!emittedKeys.has(key)) {
        emittedKeys.add(key);
        items.push({
          id: key,
          category: 'FIRST_TIME',
          type: 'DRIVER',
          icon: 'PODIUM',
          accentColor: 'border-yellow-500/60 bg-yellow-500/5',
          headline: `Primeiro Pódio: ${curr.name} sobe ao pódio pela primeira vez na carreira!`,
          subtext: `Resultado consagrador alcançado no ${gpName}.`,
          roundNumber,
          gpName,
          year,
          driverSigla: sigla,
          recordContext: {
            recordTitle: 'Histórico de Pódios na F1',
            metricLabel: 'Pódios na Carreira',
            previousValue: 0,
            newValue: curr.podiums,
            delta: `+${curr.podiums}`,
            historicalRankingTable: buildRankingTable('podiums', sigla),
          },
        });
      }
    }

    if (prev.pts === 0 && curr.pts > 0) {
      const key = `first-pts-${sigla}-${roundNumber}`;
      if (!emittedKeys.has(key)) {
        emittedKeys.add(key);
        items.push({
          id: key,
          category: 'FIRST_TIME',
          type: 'DRIVER',
          icon: 'POINTS',
          accentColor: 'border-emerald-500/60 bg-emerald-500/5',
          headline: `Primeiros Pontos: ${curr.name} inaugura sua pontuação histórica na F1!`,
          subtext: `Soma seus primeiros ${curr.pts} pontos após o ${gpName}.`,
          roundNumber,
          gpName,
          year,
          driverSigla: sigla,
          recordContext: {
            recordTitle: 'Pontos Históricos na Fórmula 1',
            metricLabel: 'Pontos Acumulados',
            previousValue: 0,
            newValue: curr.pts,
            delta: `+${curr.pts}`,
            historicalRankingTable: buildRankingTable('pts', sigla),
          },
        });
      }
    }
  });

  const checkRankClimbs = (metric, metricLabel, recordTitle) => {
    const prevList = Array.from(prevDriverStats.values()).sort(
      (a, b) => Number(b[metric]) - Number(a[metric])
    );
    const currList = Array.from(currDriverStats.values()).sort(
      (a, b) => Number(b[metric]) - Number(a[metric])
    );

    currList.forEach((curr) => {
      const prev = prevDriverStats.get(curr.id);
      if (!prev || Number(curr[metric]) === Number(prev[metric])) return;

      const prevRank = prevList.findIndex((x) => x.id === curr.id) + 1;
      const currRank = currList.findIndex((x) => x.id === curr.id) + 1;

      if (currRank < prevRank && Number(curr[metric]) > 0) {
        const overtaken = prevList[currRank - 1];
        const key = `climb-${metric}-${curr.id}-${roundNumber}`;
        if (!emittedKeys.has(key)) {
          emittedKeys.add(key);
          const overtakenName = overtaken ? overtaken.name : 'pilotos históricos';

          items.push({
            id: key,
            category: 'OVERTAKE',
            type: 'DRIVER',
            icon: 'RANKING',
            accentColor: 'border-sky-500/60 bg-sky-500/5',
            headline: `Avanço no Ranking: ${curr.name} sobe para #${currRank} All-Time em ${metricLabel}!`,
            subtext: `Ultrapassou ${overtakenName} ao atingir ${curr[metric]} ${metricLabel.toLowerCase()} na história.`,
            roundNumber,
            gpName,
            year,
            driverSigla: curr.id,
            recordContext: {
              recordTitle,
              metricLabel,
              previousValue: prev[metric],
              newValue: curr[metric],
              delta: `+${Number(curr[metric]) - Number(prev[metric])}`,
              previousRank: prevRank,
              newRank: currRank,
              overtakenName,
              historicalRankingTable: buildRankingTable(metric, curr.id),
            },
          });
        }
      }
    });
  };

  checkRankClimbs('wins', 'Vitórias', 'Ranking Histórico de Vitórias na F1');
  checkRankClimbs('podiums', 'Pódios', 'Ranking Histórico de Pódios na F1');
  checkRankClimbs('poles', 'Pole Positions', 'Ranking Histórico de Pole Positions');
  checkRankClimbs('fastestLaps', 'Voltas Mais Rápidas', 'Ranking Histórico de Voltas Mais Rápidas');
  checkRankClimbs('starts', 'GPs Disputados', 'Ranking Histórico de GPs Disputados');
  checkRankClimbs('pts', 'Pontos Totais', 'Ranking Histórico de Pontuação Acumulada');
  checkRankClimbs('lapsLed', 'Voltas Lideradas', 'Ranking Histórico de Voltas na Liderança');

  const checkMilestones = (metric, metricLabel, recordTitle, thresholds) => {
    currDriverStats.forEach((curr) => {
      const prev = prevDriverStats.get(curr.id);
      if (!prev) return;

      thresholds.forEach((m) => {
        if (Number(prev[metric]) < m && Number(curr[metric]) >= m) {
          const key = `ms-${metric}-${curr.id}-${m}-${roundNumber}`;
          if (!emittedKeys.has(key)) {
            emittedKeys.add(key);
            items.push({
              id: key,
              category: 'MILESTONE',
              type: 'DRIVER',
              icon: 'MILESTONE',
              accentColor: 'border-purple-500/60 bg-purple-500/5',
              headline: `Marco Histórico: ${curr.name} alcança a marca de ${m} ${metricLabel}!`,
              subtext: `Números consolidados no ${gpName}.`,
              roundNumber,
              gpName,
              year,
              driverSigla: curr.id,
              recordContext: {
                recordTitle,
                metricLabel,
                previousValue: prev[metric],
                newValue: curr[metric],
                delta: `+${Number(curr[metric]) - Number(prev[metric])}`,
                historicalRankingTable: buildRankingTable(metric, curr.id),
              },
            });
          }
        }
      });
    });
  };

  checkMilestones('starts', 'GPs Disputados', 'Total de GPs Disputados na F1', [25, 50, 75, 100, 150, 200, 250, 300, 350]);
  checkMilestones('wins', 'Vitórias', 'Vitórias na Fórmula 1', [1, 5, 10, 15, 20, 25, 30, 40, 50, 75, 90]);
  checkMilestones('podiums', 'Pódios', 'Pódios na Fórmula 1', [1, 5, 10, 25, 50, 75, 100, 150]);
  checkMilestones('poles', 'Pole Positions', 'Pole Positions na F1', [1, 5, 10, 20, 25, 50, 68]);
  checkMilestones('fastestLaps', 'Voltas Mais Rápidas', 'Voltas Mais Rápidas na F1', [1, 5, 10, 25, 50, 75]);
  checkMilestones('pts', 'Pontos Totais', 'Pontuação Histórica na F1', [100, 250, 500, 1000, 1500, 2000, 2500, 3000]);
  checkMilestones('lapsLed', 'Voltas Lideradas', 'Voltas Lideradas na Carreira', [100, 500, 1000, 2000, 3000, 5000]);
  checkMilestones('podiums', 'Pódios', 'Pódios na Fórmula 1', [25, 50, 75, 100, 150]);
  checkMilestones('poles', 'Pole Positions', 'Pole Positions na F1', [10, 25, 50, 68]);

  const p1Team = season.pilotos[rGrid[0]?.piloto_sigla]?.equipe_sigla;
  const p2Team = season.pilotos[rGrid[1]?.piloto_sigla]?.equipe_sigla;
  if (rGrid.length >= 2 && p1Team && p1Team === p2Team) {
    const teamSigla = p1Team;
    const teamName = season.equipes[teamSigla]?.nome || teamSigla;
    const key = `onetwo-${teamSigla}-${roundNumber}`;
    if (!emittedKeys.has(key)) {
      emittedKeys.add(key);
      items.push({
        id: key,
        category: 'DOMINANCE',
        type: 'CONSTRUCTOR',
        icon: 'DOMINANCE',
        accentColor: 'border-emerald-500/60 bg-emerald-500/5',
        headline: `Dobradinha: ${teamName} conquista 1º e 2º lugares no ${gpName}!`,
        subtext: `Dobradinha dominante com ${rGrid[0].piloto_sigla} e ${rGrid[1].piloto_sigla}.`,
        roundNumber,
        gpName,
        year,
        teamName,
        recordContext: {
          recordTitle: 'Dobradinhas de Construtores na História',
          metricLabel: 'Dobradinhas (1-2 Finishes)',
          previousValue: '-',
          newValue: '1-2 Finish',
          historicalRankingTable: allTimeTeams
            .slice(0, 8)
            .map((t, i) => ({
              rank: i + 1,
              name: t.nome,
              value: t.one_two_finishes,
              isHighlighted: t.nome.toLowerCase().includes(teamName.toLowerCase()),
              teamOrCountry: t.pais,
            })),
        },
      });
    }
  }

  return {
    round: roundNumber,
    totalRounds,
    gpName,
    year,
    items,
  };
}
