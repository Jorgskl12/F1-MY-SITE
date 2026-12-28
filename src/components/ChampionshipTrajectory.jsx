// src/components/ChampionshipTrajectory.jsx - Trajetória Minimalista de Alta Precisão
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
} from 'recharts';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Pin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { TeamLogo } from './TeamLogo';

/**
 * Clean, understated dot renderer — zero cluttered giant coins
 */
const MinimalTrajectoryDot = (props) => {
  const {
    cx,
    cy,
    payload,
    dataKey,
    color,
    isFocused,
    hasAnyFocus,
    showWinnerMarkers,
    isDense,
  } = props;

  if (!payload || cx === undefined || cy === undefined || Number.isNaN(cx) || Number.isNaN(cy)) {
    return null;
  }

  const meta = payload.roundInfo?.[dataKey];
  if (!meta) return null;

  const isWinner = meta.isWinner;
  const isDnf = meta.isDnf;
  const opacity = hasAnyFocus ? (isFocused ? 1 : 0.08) : 0.92;

  // Winner marker: sleek crisp gold ring (tiny badge only when spaced enough or focused)
  if (showWinnerMarkers && isWinner) {
    if (isDense && !isFocused) {
      return (
        <circle
          cx={cx}
          cy={cy}
          r={3.2}
          fill="#fbbf24"
          stroke="#050506"
          strokeWidth={1.2}
          opacity={opacity}
          className="cursor-pointer"
        />
      );
    }

    const r = isFocused ? 7.5 : 6.2;
    return (
      <g opacity={opacity} className="cursor-pointer">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="#050506"
          stroke="#fbbf24"
          strokeWidth={1.5}
        />
        <text
          x={cx}
          y={cy + 2.6}
          textAnchor="middle"
          fill="#fbbf24"
          fontSize={isFocused ? 7.5 : 6.5}
          fontWeight="700"
          fontFamily="'JetBrains Mono', monospace"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          W
        </text>
      </g>
    );
  }

  // DNF subtle crimson hollow ring
  if (isDnf && (!isDense || isFocused)) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={isFocused ? 3.8 : 2.6}
        fill="#050506"
        stroke="#ef4444"
        strokeWidth={1.4}
        opacity={opacity}
        className="cursor-pointer"
      />
    );
  }

  // Hide routine intermediate dots when crowded & unfocused to keep lines razor-clean
  if (isDense && !isFocused) return null;

  return (
    <circle
      cx={cx}
      cy={cy}
      r={isFocused ? 3.5 : 2.2}
      fill={isFocused ? color : '#050506'}
      stroke={color}
      strokeWidth={1.4}
      opacity={opacity}
      className="cursor-pointer"
    />
  );
};

export function ChampionshipTrajectory({
  season,
  drivers = [],
  constructors = [],
  onSelectDriver,
}) {
  const [entityMode, setEntityMode] = useState('DRIVERS'); // 'DRIVERS' | 'CONSTRUCTORS'
  const [viewMetric, setViewMetric] = useState('POINTS'); // 'POINTS' | 'GAP' | 'POSITIONS'
  const [filterMode, setFilterMode] = useState('TOP5'); // 'TOP3' | 'TOP5' | 'TOP10' | 'WINNERS' | 'ALL'
  const [curveType, setCurveType] = useState('monotone'); // 'monotone' | 'linear'
  const [showWinnerMarkers, setShowWinnerMarkers] = useState(true);

  // Interactive focus: click 1 entity to isolate, click a 2nd to compare Head-to-Head!
  const [pinnedEntities, setPinnedEntities] = useState([]);
  const [hoveredEntity, setHoveredEntity] = useState(null);

  // Round inspection
  const [pinnedRoundIdx, setPinnedRoundIdx] = useState(null);
  const [hoverRoundIdx, setHoverRoundIdx] = useState(null);
  const [inspectorSearch, setInspectorSearch] = useState('');

  // Range & Zoom (1.0x ALWAYS fits viewport cleanly — zero unwanted horizontal cutoff!)
  const [rangePreset, setRangePreset] = useState('ALL'); // 'ALL' | 'H1' | 'H2' | 'LAST10'
  const [zoomLevel, setZoomLevel] = useState(1.0); // 1.0 | 1.5 | 2.0 | 3.0

  // Normalize entity list based on Drivers / Constructors mode
  const activeEntities = useMemo(() => {
    if (entityMode === 'CONSTRUCTORS' && constructors.length > 0) {
      return constructors.map((c) => ({
        key: c.sigla,
        sigla: c.sigla,
        nome: c.nome,
        shortName: c.nome.split(' ')[0],
        equipe: c.nome,
        cor: c.cor || '#94a3b8',
        pontos: c.pontos || 0,
        vitorias: c.vitorias || 0,
        isConstructor: true,
      }));
    }
    return drivers.map((d) => ({
      key: d.sigla,
      sigla: d.sigla,
      nome: d.nome,
      shortName: d.nome.split(' ').slice(-1)[0] || d.sigla,
      equipe: d.equipe,
      cor: d.corEquipe || '#94a3b8',
      pontos: d.pontos || 0,
      vitorias: d.vitorias || 0,
      isConstructor: false,
    }));
  }, [entityMode, drivers, constructors]);

  // Reset pinned entities when switching drivers <-> constructors
  useEffect(() => {
    setPinnedEntities([]);
    setHoveredEntity(null);
    setFilterMode('TOP5');
  }, [entityMode]);

  const completedRaces = useMemo(() => {
    return (season?.races || []).filter((r) => Boolean(r.results && r.results.race));
  }, [season]);

  // Build trajectory series for Points, Gap-to-Leader, and Positions
  const { trajectoryData, roundSummaries, insights } = useMemo(() => {
    if (!season || activeEntities.length === 0 || completedRaces.length === 0) {
      return {
        trajectoryData: [],
        roundSummaries: {},
        insights: {
          currentLeader: null,
          gapToSecond: 0,
          topWinner: null,
          leaderChangesCount: 0,
          completedRoundsCount: completedRaces.length,
          totalRounds: season?.races?.length || 0,
        },
      };
    }

    const driverToTeam = new Map();
    Object.entries(season.pilotos || {}).forEach(([sigla, p]) => {
      driverToTeam.set(sigla, p.equipe_sigla);
    });

    const data = [];
    const summaries = {};
    const cumulative = {};
    const prevRank = {};
    const winsCount = {};

    activeEntities.forEach((e) => {
      cumulative[e.key] = 0;
      prevRank[e.key] = 1;
      winsCount[e.key] = 0;
    });

    let leaderChangesCount = 0;
    let lastLeaderKey = null;

    completedRaces.forEach((r, idx) => {
      const roundNum = idx + 1;
      const raceGrid = r.results?.race?.grid || [];
      const sprintGrid = r.is_sprint ? r.results?.sprint_race?.grid || [] : [];
      const fastestLapSigla = r.results?.race?.fastest_lap_piloto_sigla;
      const fastestLapTime = r.results?.race?.fastest_lap_time || r.results?.race?.fastest_lap_tempo;
      const poleSigla = r.results?.main_qualy?.[0]?.piloto_sigla;
      const poleTime = r.results?.main_qualy?.[0]?.tempo;

      const raceWinner = raceGrid.find((g) => g.pos === 1);
      const winnerDriverObj = raceWinner
        ? drivers.find((d) => d.sigla === raceWinner.piloto_sigla)
        : null;

      const roundInfo = {};
      let biggestMover = null;

      // Accumulate points
      activeEntities.forEach((entity) => {
        let earned = 0;
        let finishPos = 'NC';
        let isWinner = false;
        let isPodium = false;
        let isDnf = false;
        let sprintPts = 0;

        if (entity.isConstructor) {
          raceGrid.forEach((g) => {
            if ((g.equipe_sigla || driverToTeam.get(g.piloto_sigla)) === entity.key) {
              earned += g.pontos || 0;
              if (g.pos === 1) isWinner = true;
              if (typeof g.pos === 'number' && g.pos <= 3) isPodium = true;
              if (finishPos === 'NC' || (typeof g.pos === 'number' && g.pos < Number(finishPos))) {
                finishPos = g.pos;
              }
            }
          });
          sprintGrid.forEach((sg) => {
            if ((sg.equipe_sigla || driverToTeam.get(sg.piloto_sigla)) === entity.key) {
              sprintPts += sg.pontos || 0;
              earned += sg.pontos || 0;
            }
          });
        } else {
          const ri = raceGrid.find((g) => g.piloto_sigla === entity.key);
          const si = sprintGrid.find((g) => g.piloto_sigla === entity.key);
          sprintPts = si?.pontos || 0;
          earned = (ri?.pontos || 0) + sprintPts;
          if (ri) {
            finishPos = ri.pos ?? 'NC';
            isWinner = ri.pos === 1;
            isPodium = typeof ri.pos === 'number' && ri.pos >= 1 && ri.pos <= 3;
            isDnf = /DNF|DSQ|DNS/i.test(String(ri.tempo || ri.status || ''));
          }
        }

        if (isWinner) winsCount[entity.key] = (winsCount[entity.key] || 0) + 1;
        cumulative[entity.key] = (cumulative[entity.key] || 0) + earned;

        roundInfo[entity.key] = {
          finishPos,
          isWinner,
          isPodium,
          isDnf,
          earnedInRound: earned,
          sprintPoints: sprintPts,
          totalAfterRound: cumulative[entity.key],
          hasFastestLap: !entity.isConstructor && fastestLapSigla === entity.key,
          rankDelta: 0,
          championshipRank: 1,
          gapToLeader: 0,
        };
      });

      // Rank entities after round
      const sorted = [...activeEntities].sort(
        (a, b) => (cumulative[b.key] || 0) - (cumulative[a.key] || 0) || (winsCount[b.key] || 0) - (winsCount[a.key] || 0)
      );
      const leaderPts = sorted[0] ? cumulative[sorted[0].key] || 0 : 0;
      const leaderKey = sorted[0]?.key;
      if (lastLeaderKey && leaderKey && leaderKey !== lastLeaderKey) {
        leaderChangesCount++;
      }
      lastLeaderKey = leaderKey;

      sorted.forEach((entity, rankIdx) => {
        const currentRank = rankIdx + 1;
        const delta = (prevRank[entity.key] || currentRank) - currentRank;
        prevRank[entity.key] = currentRank;
        roundInfo[entity.key].championshipRank = currentRank;
        roundInfo[entity.key].rankDelta = delta;
        roundInfo[entity.key].gapToLeader = (cumulative[entity.key] || 0) - leaderPts; // <= 0

        if (idx > 0 && (!biggestMover || delta > biggestMover.delta)) {
          biggestMover = { nome: entity.nome, sigla: entity.sigla, delta };
        }
      });

      const cleanCountry = (r.gp_nome || '')
        .replace(/^GP d[eao]s?\s+/i, '')
        .replace(/^Grande Prêmio d[eao]s?\s+/i, '')
        .trim();

      summaries[roundNum] = {
        roundIdx: roundNum,
        gpName: r.gp_nome,
        cleanCountry,
        circuito: r.circuito || '',
        isSprint: Boolean(r.is_sprint),
        winner: winnerDriverObj
          ? { nome: winnerDriverObj.nome, sigla: winnerDriverObj.sigla, equipe: winnerDriverObj.equipe, tempo: raceWinner?.tempo }
          : null,
        pole: poleSigla ? { sigla: poleSigla, tempo: poleTime } : null,
        fastestLap: fastestLapSigla ? { sigla: fastestLapSigla, time: fastestLapTime } : null,
        biggestMover: biggestMover && biggestMover.delta > 0 ? biggestMover : null,
        leaderName: sorted[0]?.nome || '—',
        leaderPts,
      };

      const row = {
        roundIdx: roundNum,
        axisLabel: `R${roundNum}`,
        name: `R${roundNum} · ${cleanCountry}`,
        gpName: r.gp_nome,
        circuito: r.circuito || '',
        isCompleted: true,
        roundInfo,
      };

      activeEntities.forEach((entity) => {
        if (viewMetric === 'POINTS') {
          row[entity.key] = cumulative[entity.key];
        } else if (viewMetric === 'GAP') {
          row[entity.key] = roundInfo[entity.key].gapToLeader;
        } else {
          row[entity.key] = roundInfo[entity.key].championshipRank;
        }
      });

      data.push(row);
    });

    const sortedFinal = [...activeEntities].sort((a, b) => b.pontos - a.pontos);
    const topWinner = [...activeEntities].sort((a, b) => b.vitorias - a.vitorias)[0];

    return {
      trajectoryData: data,
      roundSummaries: summaries,
      insights: {
        currentLeader: sortedFinal[0] || null,
        gapToSecond: sortedFinal.length > 1 ? sortedFinal[0].pontos - sortedFinal[1].pontos : 0,
        topWinner: topWinner && topWinner.vitorias > 0 ? topWinner : null,
        leaderChangesCount,
        completedRoundsCount: completedRaces.length,
        totalRounds: season.races?.length || 0,
      },
    };
  }, [season, activeEntities, drivers, completedRaces, viewMetric]);

  // Visible lines based on filter + pinned Head-to-Head selection
  const visibleEntities = useMemo(() => {
    let base;
    if (filterMode === 'TOP3') base = activeEntities.slice(0, 3);
    else if (filterMode === 'TOP5') base = activeEntities.slice(0, 5);
    else if (filterMode === 'TOP10') base = activeEntities.slice(0, 10);
    else if (filterMode === 'WINNERS') {
      const winners = activeEntities.filter((e) => e.vitorias > 0);
      base = winners.length > 0 ? winners : activeEntities.slice(0, 5);
    } else {
      base = activeEntities;
    }

    // Ensure any manually pinned entity stays visible
    if (pinnedEntities.length > 0) {
      const extra = activeEntities.filter(
        (e) => pinnedEntities.includes(e.key) && !base.some((b) => b.key === e.key)
      );
      return [...base, ...extra];
    }
    return base;
  }, [activeEntities, filterMode, pinnedEntities]);

  // Sliced rounds for range preset
  const displayData = useMemo(() => {
    if (trajectoryData.length === 0) return [];
    if (rangePreset === 'H1') return trajectoryData.slice(0, Math.ceil(trajectoryData.length / 2));
    if (rangePreset === 'H2') return trajectoryData.slice(Math.ceil(trajectoryData.length / 2));
    if (rangePreset === 'LAST10') return trajectoryData.slice(Math.max(0, trajectoryData.length - 10));
    return trajectoryData;
  }, [trajectoryData, rangePreset]);

  const isDense = displayData.length > 16 && zoomLevel <= 1.2;

  // Toggle entity selection (click 1 to isolate, click a 2nd to compare H2H, click again to remove)
  const toggleEntityPin = useCallback((key) => {
    setPinnedEntities((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 2) return [prev[1], key];
      return [...prev, key];
    });
  }, []);

  const hasAnyFocus = pinnedEntities.length > 0 || Boolean(hoveredEntity);
  const isEntityFocused = (key) => {
    if (hoveredEntity) {
      return key === hoveredEntity || pinnedEntities.includes(key);
    }
    return pinnedEntities.includes(key);
  };

  // Effective inspected round
  const effectiveRoundIdx = pinnedRoundIdx !== null ? pinnedRoundIdx : hoverRoundIdx;
  const inspectedRow = useMemo(() => {
    if (!effectiveRoundIdx) return null;
    return trajectoryData.find((d) => d.roundIdx === effectiveRoundIdx) || null;
  }, [trajectoryData, effectiveRoundIdx]);
  const inspectedSummary = effectiveRoundIdx ? roundSummaries[effectiveRoundIdx] || null : null;

  // Keyboard navigation when a round is pinned
  const handleStepRound = useCallback(
    (delta) => {
      if (trajectoryData.length === 0) return;
      const current = effectiveRoundIdx || trajectoryData[trajectoryData.length - 1].roundIdx;
      const idx = trajectoryData.findIndex((r) => r.roundIdx === current);
      const next = Math.max(0, Math.min(trajectoryData.length - 1, idx + delta));
      setPinnedRoundIdx(trajectoryData[next].roundIdx);
    },
    [trajectoryData, effectiveRoundIdx]
  );

  useEffect(() => {
    if (pinnedRoundIdx === null) return;
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepRound(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepRound(1);
      } else if (e.key === 'Escape') {
        setPinnedRoundIdx(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinnedRoundIdx, handleStepRound]);

  // Sorted inspector entries
  const inspectorRows = useMemo(() => {
    if (!inspectedRow) return [];
    const term = inspectorSearch.toLowerCase().trim();
    return activeEntities
      .map((entity) => ({
        ...entity,
        meta: inspectedRow.roundInfo?.[entity.key],
      }))
      .filter((e) => e.meta)
      .filter((e) => {
        if (!term) return true;
        return (
          e.nome.toLowerCase().includes(term) ||
          e.sigla.toLowerCase().includes(term) ||
          e.equipe.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => (a.meta?.championshipRank || 99) - (b.meta?.championshipRank || 99));
  }, [inspectedRow, activeEntities, inspectorSearch]);

  // Head-to-Head summary when 2 entities are pinned
  const h2hSummary = useMemo(() => {
    if (pinnedEntities.length !== 2) return null;
    const a = activeEntities.find((e) => e.key === pinnedEntities[0]);
    const b = activeEntities.find((e) => e.key === pinnedEntities[1]);
    if (!a || !b) return null;
    const refRow = inspectedRow || trajectoryData[trajectoryData.length - 1];
    const ptsA = refRow?.roundInfo?.[a.key]?.totalAfterRound ?? a.pontos;
    const ptsB = refRow?.roundInfo?.[b.key]?.totalAfterRound ?? b.pontos;
    return { a, b, ptsA, ptsB, diff: ptsA - ptsB, label: refRow?.axisLabel || 'Final' };
  }, [pinnedEntities, activeEntities, inspectedRow, trajectoryData]);

  // Clean hairline Recharts tooltip
  const MinimalTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const row = payload[0]?.payload;
    if (!row) return null;
    const summary = roundSummaries[row.roundIdx];

    const list = (pinnedEntities.length > 0 ? visibleEntities.filter((e) => pinnedEntities.includes(e.key)) : visibleEntities)
      .map((e) => ({ ...e, meta: row.roundInfo?.[e.key] }))
      .filter((e) => e.meta)
      .sort((a, b) => (a.meta.championshipRank || 99) - (b.meta.championshipRank || 99))
      .slice(0, 6);

    return (
      <div className="bg-[#050506]/96 border border-white/[0.1] rounded-none px-3.5 py-3 text-[11px] min-w-[230px] max-w-[290px] pointer-events-none backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/[0.07]">
          <span className="font-semibold text-white truncate">{row.name}</span>
          {summary?.isSprint && (
            <span className="text-[10px] font-mono text-amber-400 shrink-0">Sprint</span>
          )}
        </div>

        {summary?.winner && (
          <div className="flex items-center justify-between gap-2 py-1.5 border-b border-white/[0.05] text-[10px] text-zinc-400">
            <span>Vencedor</span>
            <span className="text-amber-300 font-medium truncate">{summary.winner.nome}</span>
          </div>
        )}

        <div className="pt-2 space-y-1.5">
          {list.map((e) => (
            <div key={e.key} className="flex items-center justify-between gap-3 font-mono tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-[2px] shrink-0" style={{ backgroundColor: e.cor }} />
                <span className="text-zinc-200 truncate font-sans font-medium">{e.shortName}</span>
                {e.meta.isWinner && <span className="text-[9px] text-amber-400 font-bold">W</span>}
                {e.meta.earnedInRound > 0 && (
                  <span className="text-[9px] text-zinc-500">+{e.meta.earnedInRound}</span>
                )}
              </div>
              <span className="text-white font-medium shrink-0">
                {viewMetric === 'POINTS'
                  ? `${e.meta.totalAfterRound}`
                  : viewMetric === 'GAP'
                  ? e.meta.gapToLeader === 0
                    ? '0'
                    : `${e.meta.gapToLeader}`
                  : `P${e.meta.championshipRank}`}
              </span>
            </div>
          ))}
        </div>

        {h2hSummary && (
          <div className="mt-2 pt-2 border-t border-white/[0.07] flex items-center justify-between text-[10px] font-mono tabular-nums">
            <span className="text-zinc-400">
              {h2hSummary.a.shortName} vs {h2hSummary.b.shortName}
            </span>
            <span className="text-white font-semibold">
              {(() => {
                const aPts = row.roundInfo?.[h2hSummary.a.key]?.totalAfterRound ?? 0;
                const bPts = row.roundInfo?.[h2hSummary.b.key]?.totalAfterRound ?? 0;
                const d = aPts - bPts;
                return d === 0 ? 'Empate' : `${d > 0 ? '+' : ''}${d} pts`;
              })()}
            </span>
          </div>
        )}

        <div className="mt-2 pt-1.5 border-t border-white/[0.05] text-[10px] text-zinc-500">
          Clique para fixar esta etapa
        </div>
      </div>
    );
  };

  if (completedRaces.length === 0) {
    return (
      <div className="py-16 text-center border-t border-white/[0.06] space-y-2">
        <p className="text-sm font-medium text-white">Sem corridas concluídas ainda</p>
        <p className="text-xs text-zinc-500">
          Importe ou registre resultados no Calendário para gerar a trajetória do campeonato.
        </p>
      </div>
    );
  }

  // Adaptive tick step so R1..R38 fit cleanly with ZERO clipping at 1.0x
  const tickInterval = zoomLevel >= 1.5 || displayData.length <= 14 ? 0 : Math.max(0, Math.ceil(displayData.length / 13) - 1);

  return (
    <div className="space-y-8">
      {/* 1. Open Borderless KPI Strip — sits directly on canvas, thin hairline dividers only */}
      <div className="grid grid-cols-2 md:grid-cols-4 border-b border-white/[0.06] pb-6 gap-y-5 md:divide-x divide-white/[0.06]">
        <div className="md:pr-6 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
            Líder atual
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5 min-w-0">
            <span className="text-xl sm:text-2xl font-display font-bold text-white uppercase tracking-tight truncate">
              {insights.currentLeader?.nome || '—'}
            </span>
            <span className="text-xs font-mono tabular-nums text-zinc-400 shrink-0">
              {insights.currentLeader?.pontos ?? 0} pts
            </span>
          </div>
        </div>

        <div className="md:px-6 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
            Vantagem P2
          </div>
          <div className="mt-1.5 text-xl sm:text-2xl font-mono font-semibold tabular-nums text-emerald-400">
            +{insights.gapToSecond} <span className="text-xs font-normal text-zinc-500">pts</span>
          </div>
        </div>

        <div className="md:px-6 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
            Mais vitorioso
          </div>
          <div className="mt-1.5 flex items-baseline gap-2 min-w-0">
            <span className="text-xl sm:text-2xl font-display font-bold text-white uppercase tracking-tight truncate">
              {insights.topWinner?.nome || '—'}
            </span>
            <span className="text-xs font-mono tabular-nums text-amber-400 shrink-0">
              {insights.topWinner?.vitorias ?? 0}W
            </span>
          </div>
        </div>

        <div className="md:pl-6 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
            Trocas de liderança
          </div>
          <div className="mt-1.5 text-xl sm:text-2xl font-mono font-semibold tabular-nums text-white">
            {insights.leaderChangesCount}{' '}
            <span className="text-xs font-normal text-zinc-500">
              {insights.leaderChangesCount === 1 ? 'vez' : 'vezes'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Open Canvas Chart Section — zero outer boxes */}
      <section className="space-y-5">
        {/* Primary Header Row: Title + Metric Underline Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span>Trajetória do campeonato</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span className="font-mono tabular-nums">
                {insights.completedRoundsCount}/{insights.totalRounds} GPs
              </span>
              {constructors.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <button
                    type="button"
                    onClick={() => setEntityMode(entityMode === 'DRIVERS' ? 'CONSTRUCTORS' : 'DRIVERS')}
                    className="text-zinc-300 hover:text-white underline underline-offset-4 decoration-white/20 hover:decoration-white/60 transition cursor-pointer"
                  >
                    {entityMode === 'DRIVERS' ? 'Ver construtores' : 'Ver pilotos'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs" role="tablist">
            {[
              { id: 'POINTS', label: 'Pontos' },
              { id: 'GAP', label: 'Gap ao Líder' },
              { id: 'POSITIONS', label: 'Posição' },
            ].map((m) => {
              const active = viewMetric === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewMetric(m.id)}
                  className={`relative pb-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {m.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline Sub-Control Strip: Group · Range · Micro-Tools */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3 border-y border-white/[0.06] text-xs">
          {/* Group Filter */}
          <div className="flex flex-wrap items-center gap-3">
            {[
              { id: 'TOP3', label: 'Top 3' },
              { id: 'TOP5', label: 'Top 5' },
              { id: 'TOP10', label: 'Top 10' },
              { id: 'WINNERS', label: 'Vencedores' },
              { id: 'ALL', label: 'Todos' },
            ].map((f, idx) => (
              <React.Fragment key={f.id}>
                {idx > 0 && <span className="text-slate-800" aria-hidden="true">·</span>}
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode(f.id);
                    setPinnedEntities([]);
                  }}
                  className={`transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === f.id
                      ? 'text-white font-semibold'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {f.label}
                </button>
              </React.Fragment>
            ))}
          </div>

          {/* Range Presets */}
          <div className="flex flex-wrap items-center gap-3">
            {[
              { id: 'ALL', label: 'Tudo' },
              { id: 'H1', label: '1ª metade' },
              { id: 'H2', label: '2ª metade' },
              { id: 'LAST10', label: 'Últimas 10' },
            ].map((z, idx) => (
              <React.Fragment key={z.id}>
                {idx > 0 && <span className="text-slate-800" aria-hidden="true">·</span>}
                <button
                  type="button"
                  onClick={() => setRangePreset(z.id)}
                  className={`transition-colors whitespace-nowrap cursor-pointer ${
                    rangePreset === z.id
                      ? 'text-white font-semibold'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {z.label}
                </button>
              </React.Fragment>
            ))}
          </div>

          {/* Micro Toggles & Scale */}
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setShowWinnerMarkers((v) => !v)}
              className={`transition-colors cursor-pointer flex items-center gap-1.5 ${
                showWinnerMarkers ? 'text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Exibir ou ocultar marcadores de vitória (W)"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${showWinnerMarkers ? 'bg-amber-400' : 'bg-slate-600'}`} />
              <span>Vitórias</span>
            </button>

            <button
              type="button"
              onClick={() => setCurveType((c) => (c === 'monotone' ? 'linear' : 'monotone'))}
              className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
              title="Alternar estilo de curva"
            >
              {curveType === 'monotone' ? 'Suave' : 'Linear'}
            </button>

            <div className="flex items-center gap-1.5 text-zinc-400 pl-3 border-l border-white/[0.08]">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(1.0, Number((z - 0.5).toFixed(1))))}
                disabled={zoomLevel <= 1.0}
                className="hover:text-white disabled:opacity-30 transition cursor-pointer"
                title="Reduzir zoom horizontal"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="min-w-[28px] text-center tabular-nums text-zinc-200">
                {zoomLevel.toFixed(1)}×
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(3.0, Number((z + 0.5).toFixed(1))))}
                disabled={zoomLevel >= 3.0}
                className="hover:text-white disabled:opacity-30 transition cursor-pointer"
                title="Aumentar zoom horizontal"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {(zoomLevel > 1.0 || rangePreset !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1.0);
                    setRangePreset('ALL');
                  }}
                  className="ml-1 text-zinc-500 hover:text-white transition cursor-pointer"
                  title="Ajustar tudo à tela"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Open Legend Strip (Click to isolate · Click 2 for Head-to-Head!) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {visibleEntities.map((entity) => {
              const active = !hasAnyFocus || isEntityFocused(entity.key);
              const isPinned = pinnedEntities.includes(entity.key);
              return (
                <button
                  key={entity.key}
                  type="button"
                  onMouseEnter={() => setHoveredEntity(entity.key)}
                  onMouseLeave={() => setHoveredEntity(null)}
                  onClick={() => toggleEntityPin(entity.key)}
                  className={`flex items-center gap-2 text-xs transition-opacity cursor-pointer group ${
                    active ? 'opacity-100' : 'opacity-30 hover:opacity-75'
                  }`}
                  title="Clique para isolar ou comparar dois pilotos"
                >
                  <span
                    className={`h-[2px] transition-all shrink-0 ${isPinned ? 'w-4' : 'w-2.5 group-hover:w-3.5'}`}
                    style={{ backgroundColor: entity.cor }}
                  />
                  <span className={`${isPinned ? 'text-white font-semibold' : 'text-zinc-300'}`}>
                    {entity.shortName}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                    {entity.pontos}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono">
            {h2hSummary && (
              <span className="text-zinc-300 tabular-nums">
                {h2hSummary.a.shortName} vs {h2hSummary.b.shortName}:{' '}
                <strong className="text-white">
                  {h2hSummary.diff === 0
                    ? 'empate'
                    : `${h2hSummary.diff > 0 ? '+' : ''}${h2hSummary.diff} pts`}
                </strong>{' '}
                <span className="text-zinc-500">({h2hSummary.label})</span>
              </span>
            )}
            {pinnedEntities.length > 0 && (
              <button
                type="button"
                onClick={() => setPinnedEntities([])}
                className="text-zinc-500 hover:text-white transition cursor-pointer"
              >
                Limpar foco
              </button>
            )}
          </div>
        </div>

        {/* 3. Open Full-Width Chart Canvas */}
        <div className={zoomLevel > 1.0 ? 'overflow-x-auto custom-scrollbar pb-2' : 'overflow-x-hidden'}>
          <div
            style={{
              width: zoomLevel > 1.0 ? `${Math.round(zoomLevel * 100)}%` : '100%',
              minWidth: zoomLevel > 1.0 ? `${displayData.length * 46}px` : undefined,
              height: '440px',
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={displayData}
                margin={{ top: 18, right: 16, left: -6, bottom: 20 }}
                onClick={(e) => {
                  const roundIdx = e?.activePayload?.[0]?.payload?.roundIdx;
                  if (roundIdx) {
                    setPinnedRoundIdx((prev) => (prev === roundIdx ? null : roundIdx));
                  }
                }}
                onMouseMove={(e) => {
                  const roundIdx = e?.activePayload?.[0]?.payload?.roundIdx;
                  if (roundIdx) setHoverRoundIdx(roundIdx);
                }}
                onMouseLeave={() => setHoverRoundIdx(null)}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.045)"
                  vertical={false}
                />

                <XAxis
                  dataKey="axisLabel"
                  interval={tickInterval}
                  tick={{ fill: '#64748b', fontSize: 10.5, fontFamily: "'JetBrains Mono', monospace" }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                  tickLine={false}
                  tickMargin={10}
                />

                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10.5, fontFamily: "'JetBrains Mono', monospace" }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                  width={54}
                  reversed={viewMetric === 'POSITIONS'}
                  domain={
                    viewMetric === 'POSITIONS'
                      ? [1, Math.min(22, activeEntities.length)]
                      : viewMetric === 'GAP'
                      ? ['auto', 0]
                      : [0, 'auto']
                  }
                  tickFormatter={(v) =>
                    viewMetric === 'POSITIONS'
                      ? `P${v}`
                      : viewMetric === 'GAP'
                      ? v === 0
                        ? 'Líder'
                        : `${v}`
                      : `${v}`
                  }
                />

                {viewMetric === 'GAP' && (
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
                )}

                {effectiveRoundIdx && inspectedRow && (
                  <ReferenceLine
                    x={inspectedRow.axisLabel}
                    stroke={pinnedRoundIdx !== null ? '#e10600' : 'rgba(255,255,255,0.22)'}
                    strokeWidth={pinnedRoundIdx !== null ? 1.5 : 1}
                    strokeDasharray={pinnedRoundIdx !== null ? undefined : '2 3'}
                  />
                )}

                <RechartsTooltip
                  isAnimationActive={false}
                  cursor={false}
                  content={<MinimalTooltip />}
                />

                {visibleEntities.map((entity) => {
                  const focused = isEntityFocused(entity.key);
                  const strokeOpacity = hasAnyFocus ? (focused ? 1 : 0.08) : 0.85;
                  const strokeWidth = focused ? 2.6 : hasAnyFocus ? 1.1 : 1.7;

                  return (
                    <Line
                      key={entity.key}
                      type={curveType}
                      dataKey={entity.key}
                      name={entity.nome}
                      stroke={entity.cor}
                      strokeWidth={strokeWidth}
                      strokeOpacity={strokeOpacity}
                      dot={(dotProps) => (
                        <MinimalTrajectoryDot
                          {...dotProps}
                          dataKey={entity.key}
                          color={entity.cor}
                          isFocused={focused}
                          hasAnyFocus={hasAnyFocus}
                          showWinnerMarkers={showWinnerMarkers}
                          isDense={isDense}
                        />
                      )}
                      activeDot={(dotProps) => (
                        <MinimalTrajectoryDot
                          {...dotProps}
                          dataKey={entity.key}
                          color={entity.cor}
                          isFocused={true}
                          hasAnyFocus={true}
                          showWinnerMarkers={showWinnerMarkers}
                          isDense={false}
                        />
                      )}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Minimal Footer Caption */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-600 pt-1">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full border border-amber-400" />
              <span>Vitória</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full border border-red-500" />
              <span>Abandono</span>
            </span>
          </div>
          <span>
            Clique em um piloto na legenda para isolar ou comparar dois · Clique em uma etapa para inspecionar
          </span>
        </div>
      </section>

      {/* 4. Borderless Pinned Round Telemetry Inspector */}
      {pinnedRoundIdx !== null && inspectedRow && (
        <section className="pt-7 border-t border-white/[0.08] space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono">
                <Pin className="w-3 h-3 text-[#e10600]" />
                <span className="text-zinc-300">Etapa fixada</span>
                {inspectedSummary?.circuito && (
                  <>
                    <span aria-hidden="true" className="text-zinc-700">·</span>
                    <span>{inspectedSummary.circuito}</span>
                  </>
                )}
                {inspectedSummary?.isSprint && (
                  <>
                    <span aria-hidden="true" className="text-zinc-700">·</span>
                    <span className="text-amber-400">Sprint</span>
                  </>
                )}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight mt-1 leading-none">
                {inspectedRow.name}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 text-xs font-mono text-zinc-400">
                <button
                  type="button"
                  onClick={() => handleStepRound(-1)}
                  className="p-1.5 hover:text-white transition cursor-pointer"
                  title="Etapa anterior (←)"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-1.5 tabular-nums text-zinc-300">
                  R{inspectedRow.roundIdx}/{trajectoryData.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleStepRound(1)}
                  className="p-1.5 hover:text-white transition cursor-pointer"
                  title="Próxima etapa (→)"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filtrar..."
                  value={inspectorSearch}
                  onChange={(e) => setInspectorSearch(e.target.value)}
                  className="pl-8 pr-2.5 py-1 bg-transparent border-b border-white/[0.12] focus:border-white/40 text-xs text-white placeholder-slate-600 focus:outline-none w-36 transition-colors"
                />
              </div>

              <button
                type="button"
                onClick={() => setPinnedRoundIdx(null)}
                className="p-1.5 text-zinc-500 hover:text-white transition cursor-pointer"
                title="Fechar inspeção (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unboxed Round Summary Hairline Strip */}
          {inspectedSummary && (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 pb-4 border-b border-white/[0.06] text-xs">
              {inspectedSummary.winner && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">Vencedor</span>
                  <span className="text-amber-300 font-medium">{inspectedSummary.winner.nome}</span>
                </div>
              )}
              {inspectedSummary.pole && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">Pole</span>
                  <span className="text-white font-mono">{inspectedSummary.pole.sigla}</span>
                </div>
              )}
              {inspectedSummary.fastestLap && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">Volta rápida</span>
                  <span className="text-purple-300 font-mono">{inspectedSummary.fastestLap.sigla}</span>
                </div>
              )}
              {inspectedSummary.biggestMover && (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">Maior avanço</span>
                  <span className="text-emerald-400 font-mono">
                    {inspectedSummary.biggestMover.sigla} +{inspectedSummary.biggestMover.delta}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Hairline Borderless Standings Snapshot Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
              <thead>
                <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
                  <th className="py-2.5 pr-3 w-10">Pos</th>
                  <th className="py-2.5 px-3">{entityMode === 'DRIVERS' ? 'Piloto' : 'Construtor'}</th>
                  <th className="py-2.5 px-3 text-center">Chegada</th>
                  <th className="py-2.5 px-3 text-right">Na etapa</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Gap</th>
                  <th className="py-2.5 pl-3 text-right">Var.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {inspectorRows.map((entry) => {
                  const m = entry.meta;
                  const delta = m?.rankDelta || 0;
                  return (
                    <tr
                      key={entry.key}
                      onClick={() => {
                        if (!entry.isConstructor && onSelectDriver) {
                          onSelectDriver(entry.sigla);
                        } else {
                          toggleEntityPin(entry.key);
                        }
                      }}
                      className="hover:bg-white/[0.025] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-zinc-400">
                        {m.championshipRank}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-[2px] h-4 shrink-0" style={{ backgroundColor: entry.cor }} />
                          <TeamLogo siglaOrName={entry.equipe} className="w-4 h-4 shrink-0" />
                          <span className="text-zinc-100 font-medium">{entry.nome}</span>
                          {m.isWinner && <span className="text-[10px] font-mono text-amber-400">W</span>}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {m.isDnf ? (
                          <span className="text-rose-400">DNF</span>
                        ) : (
                          <span className="text-zinc-300">P{m.finishPos}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-400">
                        {m.earnedInRound > 0 ? `+${m.earnedInRound}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white font-semibold">
                        {m.totalAfterRound}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-400">
                        {m.gapToLeader === 0 ? '—' : m.gapToLeader}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                        {delta > 0 ? (
                          <span className="inline-flex items-center justify-end gap-0.5 text-emerald-400">
                            <ArrowUpRight className="w-3 h-3" />
                            {delta}
                          </span>
                        ) : delta < 0 ? (
                          <span className="inline-flex items-center justify-end gap-0.5 text-rose-400">
                            <ArrowDownRight className="w-3 h-3" />
                            {Math.abs(delta)}
                          </span>
                        ) : (
                          <span className="text-zinc-700">·</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
