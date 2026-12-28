// src/services/quantumOracleEngine.ts - Hyper-Intelligent Procedural F1 Fun Facts & Telemetry Engine
import { getSeasonData, getAvailableYears, getLegacyDrivers } from './f1DataEngine';
import { getCoronationData } from './posterAssets';

export interface TelemetryBarItem {
  label: string;
  sublabel?: string;
  value: number | string;
  numericVal: number;
  color?: string;
  isTarget?: boolean;
}

export interface TelemetryBenchmark {
  title: string;
  subtitle: string;
  unit: string;
  items: TelemetryBarItem[];
}

export interface QuantumFact {
  id: string;
  category: string;
  catKey: 'dom' | 'agg' | 'win' | 'str' | 'err' | 'trk' | 'neu' | 'gp' | 'cor';
  icon: string;
  color: string;
  headline: string;
  text: string;
  rawText: string;
  driverId?: string;
  driverName?: string;
  teamName?: string;
  track?: string;
  raceId?: number;
  roundNum?: number;
  gpName?: string;
  year?: number | string;
  significance: 'legendary' | 'high' | 'notable';
  telemetry: TelemetryBenchmark;
}

export const ORACLE_COLORS = {
  dom: '#00D2BE', // Dominance / Cyan
  agg: '#EF4444', // Aggression / Overtakes / Red
  win: '#FFD700', // Victories / Points / Gold
  str: '#A855F7', // Strategy / Qualifying / Purple
  err: '#F97316', // Drama / DNF / Orange
  trk: '#3B82F6', // Circuit Mastery / Blue
  neu: '#10B981', // Analytics / Midfield / Emerald
  gp: '#38BDF8',  // GP-by-GP specifics / Sky Blue
  cor: '#FBBF24', // Coronation / Gold
};

function fmtName(name: string): string {
  return `<strong class="text-white font-black tracking-tight underline decoration-purple-500/60 underline-offset-2">${name}</strong>`;
}

function fmtVal(val: number | string, unit = ''): string {
  return `<span class="font-mono font-black text-amber-400 font-bold">${val}${unit ? ` ${unit}` : ''}</span>`;
}

function fmtHighlight(text: string): string {
  return `<span class="text-purple-300 font-bold">${text}</span>`;
}

/**
 * Builds a massive universe of 1000+ mathematically certified, non-repetitive F1 fun facts,
 * including GP-by-GP facts for every single race on the calendar.
 */
export function buildQuantumUniverse(): QuantumFact[] {
  const years = getAvailableYears();
  const pool: QuantumFact[] = [];
  const registeredIds = new Set<string>();

  const addFact = (fact: QuantumFact) => {
    if (registeredIds.has(fact.id)) return;
    registeredIds.add(fact.id);
    pool.push(fact);
  };

  // Drivers aggregate model
  interface DriverSeasonStats {
    starts: number;
    wins: number;
    podiums: number;
    poles: number;
    points: number;
    lapsLed: number;
    overtakes: number;
    fls: number;
    dnfs: number;
    top5: number;
    top10: number;
    bestFinish: number;
    races: Array<{
      raceId: number;
      roundNum: number;
      gp: string;
      circuito: string;
      pos: number | string;
      startPos: number;
      pts: number;
      overtakes: number;
    }>;
    tracks: Record<string, { starts: number; wins: number; podiums: number; points: number; overtakes: number; bestPos: number }>;
  }

  interface DriverRecord {
    sigla: string;
    nome: string;
    numero: number | string;
    equipe: string;
    corEquipe: string;
    totalStarts: number;
    totalWins: number;
    totalPodiums: number;
    totalPoles: number;
    totalPoints: number;
    totalLapsLed: number;
    totalOvertakes: number;
    seasons: Record<number, DriverSeasonStats>;
    allTimeTracks: Record<string, { starts: number; wins: number; podiums: number; points: number; overtakes: number; bestPos: number }>;
  }

  const driversMap: Record<string, DriverRecord> = {};
  const tracksMap: Record<string, { totalGps: number; highScorers: Record<string, number>; overtakeLeaders: Record<string, number> }> = {};

  // =========================================================================
  // BLOCO 1: MINERAÇÃO GP A GP (FATOS E CURIOSIDADES ESPECÍFICAS DE CADA CORRIDA)
  // Gera centenas de vetores rigorosamente associados a cada etapa do campeonato!
  // =========================================================================
  for (const year of years) {
    const season = getSeasonData(year);
    if (!season?.races) continue;

    const sortedRaces = [...season.races].sort((a, b) => a.id - b.id);
    const coronation = getCoronationData(year);

    sortedRaces.forEach((race, rIdx) => {
      const roundNum = rIdx + 1;
      const roundStr = String(roundNum).padStart(2, '0');
      const trackName = race.circuito || race.gp_nome;
      const gpTitle = `${race.gp_nome} (#${roundStr})`;

      if (!race.results?.race) return;

      const rGrid = race.results.race.grid || [];
      const qualyGrid = race.results.main_qualy || [];
      const qualyMap: Record<string, number> = {};
      qualyGrid.forEach((q: any, qIdx: number) => {
        qualyMap[q.piloto_sigla] = typeof q.pos === 'number' ? q.pos : qIdx + 1;
      });

      // 1.1 Vencedor do GP
      const winner = rGrid.find((g: any) => g.pos === 1);
      if (winner) {
        const dName = season.pilotos?.[winner.piloto_sigla]?.nome || winner.piloto_sigla;
        const eqName = season.pilotos?.[winner.piloto_sigla]?.equipe_sigla || 'F1';
        const startPos = qualyMap[winner.piloto_sigla] || 1;
        const ovtCount = winner.overtakes || 0;

        const topFinishers: TelemetryBarItem[] = rGrid
          .slice(0, 5)
          .map((g: any, idx: number) => {
            const name = season.pilotos?.[g.piloto_sigla]?.nome?.split(' ').pop() || g.piloto_sigla;
            return {
              label: name,
              sublabel: g.tempo === 'DNF' ? 'Abandono' : `Largou P${qualyMap[g.piloto_sigla] || idx + 1}`,
              value: typeof g.pos === 'number' ? `${g.pos}º Lugar` : 'DNF',
              numericVal: typeof g.pos === 'number' ? Math.max(1, 25 - g.pos * 3) : 0,
              isTarget: g.piloto_sigla === winner.piloto_sigla,
              color: g.piloto_sigla === winner.piloto_sigla ? ORACLE_COLORS.win : '#64748b',
            };
          });

        addFact({
          id: `gp-winner-${year}-${race.id}`,
          category: 'VENCEDOR DA ETAPA',
          catKey: 'win',
          icon: '🏆',
          color: ORACLE_COLORS.win,
          headline: `Vitória no ${gpTitle}: ${dName}`,
          text: `No eletrizante ${fmtHighlight(race.gp_nome)} de ${year} (Etapa #${roundStr}), ${fmtName(dName)} (${eqName}) cruzou a linha de chegada em primeiro lugar após largar da ${fmtVal(startPos + 'ª')} posição do grid e realizar ${fmtVal(ovtCount, 'ultrapassagens')} no traçado de ${trackName}.`,
          rawText: `${dName} venceu o ${race.gp_nome} de ${year} largando da ${startPos}ª posição e conquistou 25 pontos pela ${eqName}.`,
          driverId: winner.piloto_sigla,
          driverName: dName,
          teamName: eqName,
          track: trackName,
          raceId: race.id,
          roundNum,
          gpName: race.gp_nome,
          year,
          significance: 'high',
          telemetry: {
            title: `RESULTADO DO ${race.gp_nome.toUpperCase()} (${year})`,
            subtitle: `Top 5 final no circuito de ${trackName}`,
            unit: 'posição',
            items: topFinishers,
          },
        });
      }

      // 1.2 A Maior Escalada do Dia (Mestre da Recuperação)
      let biggestClimb = -999;
      let climberRes: any = null;
      rGrid.forEach((g: any) => {
        if (typeof g.pos === 'number') {
          const sPos = qualyMap[g.piloto_sigla] ?? 20;
          const gain = sPos - g.pos;
          if (gain > biggestClimb) {
            biggestClimb = gain;
            climberRes = g;
          }
        }
      });

      if (climberRes && biggestClimb >= 4) {
        const cName = season.pilotos?.[climberRes.piloto_sigla]?.nome || climberRes.piloto_sigla;
        const cEq = season.pilotos?.[climberRes.piloto_sigla]?.equipe_sigla || 'F1';
        const sPos = qualyMap[climberRes.piloto_sigla] ?? 20;

        const climbItems: TelemetryBarItem[] = rGrid
          .filter((g: any) => typeof g.pos === 'number' && (qualyMap[g.piloto_sigla] ?? 20) - g.pos > 0)
          .sort((a: any, b: any) => {
            const gainA = (qualyMap[a.piloto_sigla] ?? 20) - a.pos;
            const gainB = (qualyMap[b.piloto_sigla] ?? 20) - b.pos;
            return gainB - gainA;
          })
          .slice(0, 5)
          .map((g: any) => {
            const n = season.pilotos?.[g.piloto_sigla]?.nome?.split(' ').pop() || g.piloto_sigla;
            const gain = (qualyMap[g.piloto_sigla] ?? 20) - g.pos;
            return {
              label: n,
              sublabel: `P${qualyMap[g.piloto_sigla] || 20} ➔ P${g.pos}`,
              value: `+${gain} pos`,
              numericVal: gain,
              isTarget: g.piloto_sigla === climberRes.piloto_sigla,
              color: ORACLE_COLORS.agg,
            };
          });

        addFact({
          id: `gp-climb-${year}-${race.id}`,
          category: 'ESCALADA DO DIA',
          catKey: 'agg',
          icon: '🚀',
          color: ORACLE_COLORS.agg,
          headline: `A Grande Recuperação no ${gpTitle}`,
          text: `A maior escalada do dia no ${fmtHighlight(race.gp_nome)} de ${year} foi protagonizada por ${fmtName(cName)}. Largando da modesta ${fmtVal('P' + sPos)}, ele fez uma prova de recuperação espetacular e terminou em ${fmtVal('P' + climberRes.pos)}, ganhando nada menos que ${fmtVal('+' + biggestClimb, 'posições')} na pista!`,
          rawText: `${cName} fez a maior escalada no ${race.gp_nome} de ${year}: largou em P${sPos} e terminou em P${climberRes.pos} (+${biggestClimb} posições).`,
          driverId: climberRes.piloto_sigla,
          driverName: cName,
          teamName: cEq,
          track: trackName,
          raceId: race.id,
          roundNum,
          gpName: race.gp_nome,
          year,
          significance: biggestClimb >= 8 ? 'legendary' : 'high',
          telemetry: {
            title: `MAIORES GANHOS DE POSIÇÃO NO ${race.gp_nome.toUpperCase()}`,
            subtitle: 'Pilotos que mais escalaram o pelotão da largada à chegada',
            unit: 'posições',
            items: climbItems,
          },
        });
      }

      // 1.3 Volta Mais Rápida do GP
      const flSigla = race.results.race.fastest_lap_piloto_sigla;
      const flTime = race.results.race.fastest_lap_time;
      if (flSigla && flTime) {
        const flName = season.pilotos?.[flSigla]?.nome || flSigla;
        const flEq = season.pilotos?.[flSigla]?.equipe_sigla || 'F1';

        addFact({
          id: `gp-fl-${year}-${race.id}`,
          category: 'VELOCIDADE PURA',
          catKey: 'dom',
          icon: '⚡',
          color: ORACLE_COLORS.dom,
          headline: `Volta Mais Rápida: ${gpTitle}`,
          text: `O giro mais veloz do fim de semana no ${fmtHighlight(race.gp_nome)} de ${year} pertenceu a ${fmtName(flName)} (${flEq}), que cravou o tempo canônico de ${fmtVal(flTime)} ao longo dos ${fmtHighlight(trackName)}.`,
          rawText: `${flName} registrou a volta mais rápida no ${race.gp_nome} de ${year} com o tempo de ${flTime}.`,
          driverId: flSigla,
          driverName: flName,
          teamName: flEq,
          track: trackName,
          raceId: race.id,
          roundNum,
          gpName: race.gp_nome,
          year,
          significance: 'notable',
          telemetry: {
            title: `VOLTA MAIS RÁPIDA - ${race.gp_nome.toUpperCase()}`,
            subtitle: `Tempo de referência oficial da FIA no traçado`,
            unit: 'tempo',
            items: [
              {
                label: flName,
                sublabel: `${flEq} · Ponto de volta mais rápida`,
                value: flTime,
                numericVal: 100,
                isTarget: true,
                color: ORACLE_COLORS.dom,
              },
            ],
          },
        });
      }

      // 1.4 Pole Position no GP
      if (qualyGrid.length > 0) {
        const pole = qualyGrid[0];
        const pName = season.pilotos?.[pole.piloto_sigla]?.nome || pole.piloto_sigla;
        const pEq = season.pilotos?.[pole.piloto_sigla]?.equipe_sigla || 'F1';

        const topGridItems: TelemetryBarItem[] = qualyGrid.slice(0, 5).map((q: any, idx: number) => {
          const n = season.pilotos?.[q.piloto_sigla]?.nome?.split(' ').pop() || q.piloto_sigla;
          return {
            label: n,
            sublabel: season.pilotos?.[q.piloto_sigla]?.equipe_sigla || 'Grid',
            value: `P${idx + 1}`,
            numericVal: Math.max(1, 10 - idx * 2),
            isTarget: idx === 0,
            color: idx === 0 ? ORACLE_COLORS.str : '#64748b',
          };
        });

        addFact({
          id: `gp-pole-${year}-${race.id}`,
          category: 'QUALIFICAÇÃO & POLE',
          catKey: 'str',
          icon: '🎯',
          color: ORACLE_COLORS.str,
          headline: `Pole Position no ${gpTitle}: ${pName}`,
          text: `Na batalha contra o cronômetro no sábado do ${fmtHighlight(race.gp_nome)}, ${fmtName(pName)} foi o mais rápido e garantiu a ${fmtVal('Pole Position')} com a ${fmtHighlight(pEq)}, largando na posição de honra em ${trackName}.`,
          rawText: `${pName} foi o pole position no ${race.gp_nome} de ${year} pilotando pela ${pEq}.`,
          driverId: pole.piloto_sigla,
          driverName: pName,
          teamName: pEq,
          track: trackName,
          raceId: race.id,
          roundNum,
          gpName: race.gp_nome,
          year,
          significance: 'notable',
          telemetry: {
            title: `TOP 5 DO GRID DE LARGADA - ${race.gp_nome.toUpperCase()}`,
            subtitle: 'Resultados da sessão classificatória da etapa',
            unit: 'posição',
            items: topGridItems,
          },
        });
      }

      // 1.5 Coroação do Campeão Mundial (apenas se a temporada foi matematicamente concluída)
      if (coronation && coronation.isComplete && race.id === coronation.driverCoronationRaceId) {
        const champ = coronation.championDriverName;
        addFact({
          id: `gp-coronation-${year}-${race.id}`,
          category: 'COROAÇÃO DO CAMPEÃO MUNDIAL',
          catKey: 'cor',
          icon: '👑',
          color: ORACLE_COLORS.cor,
          headline: `A Consagração do Campeão: ${champ} em ${race.gp_nome}!`,
          text: `Momento histórico e inesquecível da Fórmula 1: foi exatamente no ${fmtHighlight(race.gp_nome)} de ${year} (Etapa #${roundStr} em ${trackName}) que ${fmtName(champ || '')} conquistou matematicamente o ${fmtVal('TÍTULO MUNDIAL DE PILOTOS (WDC)')}, selando uma campanha lendária nos anais da FIA!`,
          rawText: `${champ} foi coroado campeão mundial da F1 de ${year} oficialmente no ${race.gp_nome} (Etapa #${roundStr}).`,
          driverId: coronation.championDriverSigla,
          driverName: champ,
          teamName: coronation.championTeamName,
          track: trackName,
          raceId: race.id,
          roundNum,
          gpName: race.gp_nome,
          year,
          significance: 'legendary',
          telemetry: {
            title: `COROAÇÃO DO TÍTULO MUNDIAL ${year}`,
            subtitle: `Etapa decisiva do campeonato no circuito de ${trackName}`,
            unit: 'glória',
            items: [
              {
                label: champ || 'Campeão',
                sublabel: `Campeão Mundial de F1 ${year}`,
                value: '👑 CAMPEÃO',
                numericVal: 100,
                isTarget: true,
                color: ORACLE_COLORS.cor,
              },
            ],
          },
        });
      }
    });

    // Populate data for seasonal blocks
    for (const [sigla, p] of Object.entries(season.pilotos)) {
      if (!driversMap[sigla]) {
        driversMap[sigla] = {
          sigla,
          nome: p.nome,
          numero: p.numero,
          equipe: p.equipe_sigla,
          corEquipe: season.equipes?.[p.equipe_sigla]?.cor || '#00D2BE',
          totalStarts: 0,
          totalWins: 0,
          totalPodiums: 0,
          totalPoles: 0,
          totalPoints: 0,
          totalLapsLed: 0,
          totalOvertakes: 0,
          seasons: {},
          allTimeTracks: {},
        };
      }
      if (!driversMap[sigla].seasons[year]) {
        driversMap[sigla].seasons[year] = {
          starts: 0,
          wins: 0,
          podiums: 0,
          poles: 0,
          points: 0,
          lapsLed: 0,
          overtakes: 0,
          fls: 0,
          dnfs: 0,
          top5: 0,
          top10: 0,
          bestFinish: 99,
          races: [],
          tracks: {},
        };
      }
    }

    for (const race of season.races) {
      if (!race.results?.race) continue;
      const track = race.circuito || race.gp_nome;
      if (!tracksMap[track]) {
        tracksMap[track] = { totalGps: 0, highScorers: {}, overtakeLeaders: {} };
      }
      tracksMap[track].totalGps += 1;

      const qualyMap: Record<string, number> = {};
      (race.results.main_qualy || []).forEach((q: any, idx: number) => {
        qualyMap[q.piloto_sigla] = typeof q.pos === 'number' ? q.pos : idx + 1;
      });

      (race.results.race.laps_led_stats || []).forEach((ls: any) => {
        if (driversMap[ls.sigla]?.seasons[year]) {
          driversMap[ls.sigla].seasons[year].lapsLed += (ls.laps || 0);
          driversMap[ls.sigla].totalLapsLed += (ls.laps || 0);
        }
      });

      const rGrid = race.results.race.grid || [];
      const flSigla = race.results.race.fastest_lap_piloto_sigla;

      for (const res of rGrid) {
        const sigla = res.piloto_sigla;
        const d = driversMap[sigla];
        if (!d) continue;

        const s = d.seasons[year];
        d.totalStarts += 1;
        s.starts += 1;

        const pts = res.pontos || 0;
        const ovt = res.overtakes || 0;
        d.totalPoints += pts;
        s.points += pts;
        d.totalOvertakes += ovt;
        s.overtakes += ovt;

        if (flSigla === sigla) s.fls += 1;

        if (!s.tracks[track]) {
          s.tracks[track] = { starts: 0, wins: 0, podiums: 0, points: 0, overtakes: 0, bestPos: 99 };
        }
        const t = s.tracks[track];
        t.starts += 1;
        t.points += pts;
        t.overtakes += ovt;

        if (!d.allTimeTracks[track]) {
          d.allTimeTracks[track] = { starts: 0, wins: 0, podiums: 0, points: 0, overtakes: 0, bestPos: 99 };
        }
        const at = d.allTimeTracks[track];
        at.starts += 1;
        at.points += pts;
        at.overtakes += ovt;

        tracksMap[track].highScorers[sigla] = (tracksMap[track].highScorers[sigla] || 0) + pts;
        tracksMap[track].overtakeLeaders[sigla] = (tracksMap[track].overtakeLeaders[sigla] || 0) + ovt;

        const startPos = qualyMap[sigla] ?? 20;
        if (startPos === 1) {
          s.poles += 1;
          d.totalPoles += 1;
        }

        const isDNF = res.tempo === 'DNF' || res.pos === 'DNF';
        if (isDNF) {
          s.dnfs += 1;
        } else if (typeof res.pos === 'number') {
          if (res.pos === 1) {
            s.wins += 1;
            d.totalWins += 1;
            t.wins += 1;
            at.wins += 1;
          }
          if (res.pos <= 3) {
            s.podiums += 1;
            d.totalPodiums += 1;
            t.podiums += 1;
            at.podiums += 1;
          }
          if (res.pos <= 5) s.top5 += 1;
          if (res.pos <= 10) s.top10 += 1;
          if (res.pos < s.bestFinish) s.bestFinish = res.pos;
          if (res.pos < t.bestPos) t.bestPos = res.pos;
          if (res.pos < at.bestPos) at.bestPos = res.pos;
        }
      }
    }
  }

  // =========================================================================
  // BLOCO 2: FATOS POR PILOTO & RECORDES DE TEMPORADA
  // =========================================================================
  const allDriversList = Object.values(driversMap);
  for (const year of years) {
    for (const d of allDriversList) {
      const s = d.seasons[year];
      if (!s || s.starts === 0) continue;

      // 2.1 Pontuação do Piloto na Temporada
      if (s.points > 0) {
        const top10Pts: TelemetryBarItem[] = allDriversList
          .filter((x) => (x.seasons[year]?.points || 0) > 0)
          .sort((a, b) => (b.seasons[year]?.points || 0) - (a.seasons[year]?.points || 0))
          .slice(0, 10)
          .map((x) => ({
            label: x.nome.split(' ').pop() || x.sigla,
            value: `${x.seasons[year].points} Pts`,
            numericVal: x.seasons[year].points,
            isTarget: x.sigla === d.sigla,
            color: ORACLE_COLORS.win,
          }));

        addFact({
          id: `driver-season-pts-${year}-${d.sigla}`,
          category: 'PRODUÇÃO DE PONTOS',
          catKey: 'win',
          icon: '💎',
          color: ORACLE_COLORS.win,
          headline: `Campanha de Pontos: ${d.nome} [${year}]`,
          text: `Ao longo de ${fmtVal(s.starts, 'GPs')} disputados na temporada ${year}, ${fmtName(d.nome)} acumulou exatamente ${fmtVal(s.points, 'pontos')} para a ${fmtHighlight(d.equipe)}, com média de ${fmtVal((s.points / s.starts).toFixed(1), 'pts/corrida')}.`,
          rawText: `${d.nome} acumulou ${s.points} pontos em ${s.starts} corridas na temporada de ${year}.`,
          driverId: d.sigla,
          driverName: d.nome,
          year,
          significance: s.points > 200 ? 'legendary' : 'high',
          telemetry: {
            title: `RANKING GERAL DE PONTOS [${year}]`,
            subtitle: 'Pontuação total conquistada pelos pilotos no campeonato',
            unit: 'pontos',
            items: top10Pts,
          },
        });
      }

      // 2.2 Vitórias e Pódios
      if (s.wins > 0) {
        addFact({
          id: `driver-season-wins-${year}-${d.sigla}`,
          category: 'RECORDES DE VITÓRIAS',
          catKey: 'win',
          icon: '🏆',
          color: ORACLE_COLORS.win,
          headline: `${s.wins} Vitórias de ${d.nome} em ${year}`,
          text: `Presença constante no degrau mais alto do pódio: ${fmtName(d.nome)} venceu ${fmtVal(s.wins, 'corridas')} e acumulou ${fmtVal(s.podiums, 'pódios')} pela ${fmtHighlight(d.equipe)} na temporada ${year}.`,
          rawText: `${d.nome} venceu ${s.wins} corridas e subiu ao pódio ${s.podiums} vezes em ${year}.`,
          driverId: d.sigla,
          driverName: d.nome,
          year,
          significance: s.wins >= 5 ? 'legendary' : 'high',
          telemetry: {
            title: `VITÓRIAS NA TEMPORADA ${year}`,
            subtitle: 'Pilotos com mais triunfos no campeonato',
            unit: 'vitórias',
            items: allDriversList
              .filter((x) => (x.seasons[year]?.wins || 0) > 0)
              .sort((a, b) => (b.seasons[year]?.wins || 0) - (a.seasons[year]?.wins || 0))
              .map((x) => ({
                label: x.nome.split(' ').pop() || x.sigla,
                value: `${x.seasons[year].wins} Vit`,
                numericVal: x.seasons[year].wins,
                isTarget: x.sigla === d.sigla,
                color: ORACLE_COLORS.win,
              })),
          },
        });
      }

      // 2.3 Ultrapassagens
      if (s.overtakes >= 10) {
        addFact({
          id: `driver-season-ovt-${year}-${d.sigla}`,
          category: 'COMBATIVIDADE & ULTRAPASSAGENS',
          catKey: 'agg',
          icon: '⚔️',
          color: ORACLE_COLORS.agg,
          headline: `Agressividade em Pista: ${d.nome}`,
          text: `Sensores da telemetria oficial registraram ${fmtVal(s.overtakes, 'ultrapassagens')} completadas por ${fmtName(d.nome)} durante a temporada ${year}, média de ${fmtVal((s.overtakes / s.starts).toFixed(1), 'manobras')} por etapa.`,
          rawText: `${d.nome} realizou ${s.overtakes} ultrapassagens na temporada de ${year}.`,
          driverId: d.sigla,
          driverName: d.nome,
          year,
          significance: 'high',
          telemetry: {
            title: `RANKING DE ULTRAPASSAGENS ${year}`,
            subtitle: 'Pilotos mais agressivos em manobras de ultrapassagem',
            unit: 'ultrapassagens',
            items: allDriversList
              .filter((x) => (x.seasons[year]?.overtakes || 0) > 0)
              .sort((a, b) => (b.seasons[year]?.overtakes || 0) - (a.seasons[year]?.overtakes || 0))
              .slice(0, 10)
              .map((x) => ({
                label: x.nome.split(' ').pop() || x.sigla,
                value: `${x.seasons[year].overtakes} ovt`,
                numericVal: x.seasons[year].overtakes,
                isTarget: x.sigla === d.sigla,
                color: ORACLE_COLORS.agg,
              })),
          },
        });
      }
    }
  }

  // =========================================================================
  // BLOCO 3: DUELOS INTERNOS DE EQUIPE
  // =========================================================================
  for (const year of years) {
    const season = getSeasonData(year);
    if (!season?.equipes) continue;

    for (const [tCode, team] of Object.entries(season.equipes)) {
      const tDrivers = allDriversList.filter(
        (x) => x.seasons[year] && (x.equipe === tCode || x.equipe === team.nome)
      );

      if (tDrivers.length >= 2) {
        const p1 = tDrivers[0];
        const p2 = tDrivers[1];
        const pts1 = p1.seasons[year].points;
        const pts2 = p2.seasons[year].points;
        const total = pts1 + pts2;

        if (total > 0) {
          const leader = pts1 >= pts2 ? p1 : p2;
          const chaser = pts1 >= pts2 ? p2 : p1;
          const leadPts = Math.max(pts1, pts2);
          const chasePts = Math.min(pts1, pts2);
          const share = Math.round((leadPts / total) * 100);

          addFact({
            id: `h2h-duel-${year}-${tCode}`,
            category: 'DUELO ENTRE COMPANHEIROS',
            catKey: 'agg',
            icon: '⚔️',
            color: ORACLE_COLORS.agg,
            headline: `Batalha Interna na ${team.nome} [${year}]`,
            text: `No confronto direto da garagem da ${fmtHighlight(team.nome)}, ${fmtName(leader.nome)} conquistou ${fmtVal(leadPts, 'pontos')} (${fmtVal(share + '%')} da pontuação total da escuderia), superando ${fmtName(chaser.nome)} que somou ${fmtVal(chasePts, 'pontos')}.`,
            rawText: `Na ${team.nome} em ${year}, ${leader.nome} marcou ${leadPts} pontos (${share}%) contra ${chasePts} de ${chaser.nome}.`,
            driverId: leader.sigla,
            driverName: leader.nome,
            teamName: team.nome,
            year,
            significance: 'high',
            telemetry: {
              title: `DIVISÃO DE PONTOS - ${team.nome.toUpperCase()} (${year})`,
              subtitle: 'Comparativo direto entre companheiros de equipe',
              unit: 'pontos',
              items: [
                {
                  label: leader.nome.split(' ').pop() || leader.sigla,
                  sublabel: `${leadPts} pts (${share}%)`,
                  value: `${leadPts} Pts`,
                  numericVal: leadPts,
                  isTarget: true,
                  color: ORACLE_COLORS.dom,
                },
                {
                  label: chaser.nome.split(' ').pop() || chaser.sigla,
                  sublabel: `${chasePts} pts (${100 - share}%)`,
                  value: `${chasePts} Pts`,
                  numericVal: chasePts,
                  isTarget: false,
                  color: ORACLE_COLORS.neu,
                },
              ],
            },
          });
        }
      }
    }
  }

  // =========================================================================
  // BLOCO 4: LENDAS HISTÓRICAS DA F1
  // =========================================================================
  const legacyDrivers = getLegacyDrivers();
  if (legacyDrivers && legacyDrivers.length > 0) {
    const topLegends = legacyDrivers.filter((l) => l.vitorias >= 10);
    for (const leg of topLegends) {
      addFact({
        id: `legacy-${leg.id}`,
        category: 'MONUMENTOS HISTÓRICOS ALL-TIME',
        catKey: 'win',
        icon: '🏆',
        color: ORACLE_COLORS.win,
        headline: `A Lenda: ${leg.nome}`,
        text: `Patrimônio imortal da Fórmula 1: ${fmtName(leg.nome)} construiu uma carreira histórica com ${fmtVal(leg.vitorias, 'vitórias')} em GPs, ${fmtVal(leg.titulos, 'títulos mundiais')} e ${fmtVal(leg.podiums, 'pódios')} nas eras de ouro do automobilismo.`,
        rawText: `${leg.nome} conquistou ${leg.vitorias} vitórias, ${leg.titulos} títulos mundiais e ${leg.podiums} pódios na história da F1.`,
        driverId: leg.id,
        driverName: leg.nome,
        year: 'Histórico',
        significance: 'legendary',
        telemetry: {
          title: 'RECORDISTAS DE VITÓRIAS NA HISTÓRIA DA F1',
          subtitle: 'Maiores vencedores de GPs de todos os tempos',
          unit: 'vitórias',
          items: topLegends
            .sort((a, b) => b.vitorias - a.vitorias)
            .slice(0, 10)
            .map((l) => ({
              label: l.nome.split(' ').pop() || l.nome,
              value: `${l.vitorias} Vit`,
              numericVal: l.vitorias,
              isTarget: l.id === leg.id,
              color: ORACLE_COLORS.win,
            })),
        },
      });
    }
  }

  // Randomize initial pool so facts never show in monotonous sequential order
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool;
}

/**
 * Returns list of unique GPs across available seasons for filtering
 */
export function getAvailableGPsList(year = 2016): Array<{ raceId: number; roundNum: number; gpName: string; trackName: string; label: string }> {
  const season = getSeasonData(year);
  if (!season?.races) return [];

  const sorted = [...season.races].sort((a, b) => a.id - b.id);
  return sorted.map((r, i) => {
    const roundNum = i + 1;
    const roundStr = String(roundNum).padStart(2, '0');
    const track = r.circuito || r.gp_nome;
    return {
      raceId: r.id,
      roundNum,
      gpName: r.gp_nome,
      trackName: track,
      label: `GP #${roundStr} · ${r.gp_nome} (${track})`,
    };
  });
}
