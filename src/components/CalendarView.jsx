// src/components/CalendarView.jsx - Calendário Oficial & Resultados da F1
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getSeasonData, getEnrichedRaceDetail } from '../services/f1DataEngine';
import { getCircuitDetails } from '../services/circuitDatabase';
import { getF1WeekendSessions } from '../utils/f1WeekendFormat';
import { RaceDetailModal } from './RaceDetailModal';
import { TelemetryPaceModal } from './TelemetryPaceModal';
import { SmartCalendarDropzone } from './SmartCalendarDropzone';
import { BatchTelemetryResultsModal } from './BatchTelemetryResultsModal';
import { VaultManagerModal } from './VaultManagerModal';
import { TeamLogo } from './TeamLogo';
import { getCompactSessionSync } from '../services/telemetryVault';
import { formatBytes } from '../services/raceReportParser';
import {
  Calendar as CalendarIcon,
  MapPin,
  Trophy,
  Timer,
  ChevronLeft,
  ChevronRight,
  Zap,
  Clock,
  ArrowUpRight,
  LayoutGrid,
  Users,
  Search,
  TrendingUp,
  TrendingDown,
  Minus,
  Flag,
  Activity,
  Trash2,
} from 'lucide-react';
import {
  hasTelemetryForRace,
  clearTelemetryForRace,
  autoCleanCorruptedSilverstoneTelemetry,
} from '../services/telemetryPaceAnalyzer';

export function CalendarView({ selectedYear, onSelectDriver, onSelectConstructor }) {
  const [updateTick, setUpdateTick] = useState(0);
  const season = useMemo(() => getSeasonData(selectedYear), [selectedYear, updateTick]);
  const [selectedRaceIndex, setSelectedRaceIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [viewMode, setViewMode] = useState('interactive'); // 'interactive' | 'grid'
  const [activeSessionTab, setActiveSessionTab] = useState('race'); // 'race' | 'qualy' | 'sprint' | 'sprint_qualy' | 'practice'
  const [activePracticeSlot, setActivePracticeSlot] = useState('tl1'); // 'tl1' | 'tl2' | 'tl3'
  const [filterType, setFilterType] = useState('all'); // 'all' | 'completed' | 'upcoming' | 'sprint'
  const [searchDriverQuery, setSearchDriverQuery] = useState('');
  const [selectedRaceIdForModal, setSelectedRaceIdForModal] = useState(null);
  const [telemetryModalOpen, setTelemetryModalOpen] = useState(false);
  const [confirmClearTelemetry, setConfirmClearTelemetry] = useState(false);
  const [batchResults, setBatchResults] = useState(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const ribbonRef = useRef(null);

  useEffect(() => {
    autoCleanCorruptedSilverstoneTelemetry(selectedYear);
  }, [selectedYear]);

  useEffect(() => {
    const handleSeasonUpdated = () => {
      setUpdateTick((prev) => prev + 1);
    };
    window.addEventListener('f1_season_updated', handleSeasonUpdated);
    return () => window.removeEventListener('f1_season_updated', handleSeasonUpdated);
  }, []);

  const races = season?.races || [];
  const pilotos = season?.pilotos || {};
  const equipes = season?.equipes || {};

  const currentRace = races[selectedRaceIndex] || races[0];
  const isCurrentCompleted = !!currentRace?.results?.race;
  const isCurrentSprint = !!currentRace?.is_sprint;
  const circuitMeta = getCircuitDetails(currentRace?.circuito, currentRace?.gp_nome);
  const weekendSessions = useMemo(() => getF1WeekendSessions(isCurrentSprint), [isCurrentSprint]);

  useEffect(() => {
    setConfirmClearTelemetry(false);
    setActivePracticeSlot('tl1');
  }, [selectedYear, currentRace?.id]);

  const goToPrevious = () => {
    if (selectedRaceIndex > 0) {
      setDirection(-1);
      setSelectedRaceIndex(selectedRaceIndex - 1);
    }
  };

  const goToNext = () => {
    if (selectedRaceIndex < races.length - 1) {
      setDirection(1);
      setSelectedRaceIndex(selectedRaceIndex + 1);
    }
  };

  const selectRace = (index) => {
    setDirection(index > selectedRaceIndex ? 1 : -1);
    setSelectedRaceIndex(index);
    if (viewMode === 'grid') {
      setViewMode('interactive');
    }
  };

  const raceDetail = useMemo(() => {
    if (!currentRace) return null;
    return getEnrichedRaceDetail(selectedYear, currentRace.id);
  }, [selectedYear, currentRace?.id, updateTick]);

  const practiceSessions = raceDetail?.practiceSessions || { tl1: [], tl2: [], tl3: [] };
  const activePracticeRows = practiceSessions[activePracticeSlot] || [];
  const practiceResults =
    activePracticeRows.length > 0
      ? activePracticeRows
      : raceDetail?.practiceResults || [];
  const sprintQualyResults = raceDetail?.sprintQualyResults || [];
  const sprintResults = raceDetail?.sprintResults || currentRace?.results?.sprint_race?.grid || [];
  const qualyResults = raceDetail?.qualyResults || raceDetail?.qualy || [];

  const filteredPracticeDrivers = useMemo(() => {
    const base = activePracticeRows;
    if (!searchDriverQuery.trim()) return base;
    const q = searchDriverQuery.toLowerCase().trim();
    return base.filter(
      (p) =>
        p.nome?.toLowerCase().includes(q) ||
        p.piloto_sigla?.toLowerCase().includes(q) ||
        p.equipe?.toLowerCase().includes(q)
    );
  }, [activePracticeRows, searchDriverQuery]);

  const fullClassification = raceDetail?.classification || [];
  const filteredDrivers = useMemo(() => {
    if (!searchDriverQuery.trim()) return fullClassification;
    const q = searchDriverQuery.toLowerCase().trim();
    return fullClassification.filter(
      (item) =>
        item.nome.toLowerCase().includes(q) ||
        item.sigla.toLowerCase().includes(q) ||
        item.equipe.toLowerCase().includes(q) ||
        String(item.numero).includes(q)
    );
  }, [fullClassification, searchDriverQuery]);

  const podiumTop3 = fullClassification.slice(0, 3);
  const winner = podiumTop3[0];
  const runnerUp = podiumTop3[1];
  const thirdPlace = podiumTop3[2];

  useEffect(() => {
    if (ribbonRef.current) {
      const activeEl = ribbonRef.current.children[selectedRaceIndex];
      if (activeEl) {
        activeEl.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  }, [selectedRaceIndex]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (selectedRaceIdForModal) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') goToPrevious();
      else if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedRaceIndex, races.length, selectedRaceIdForModal]);

  useEffect(() => {
    if (currentRace?.results?.race) {
      setActiveSessionTab('race');
    } else if (currentRace?.results?.main_qualy?.length) {
      setActiveSessionTab('qualy');
    } else if (currentRace?.results?.sprint_race?.grid?.length) {
      setActiveSessionTab('sprint');
    } else if (currentRace?.results?.sprint_qualy?.length) {
      setActiveSessionTab('sprint_qualy');
    } else {
      setActiveSessionTab('race');
    }
  }, [selectedYear, currentRace?.id]);

  const filteredRaces = useMemo(() => {
    return races.filter((race) => {
      const isCompleted = !!race.results?.race;
      if (filterType === 'completed') return isCompleted;
      if (filterType === 'upcoming') return !isCompleted;
      if (filterType === 'sprint') return !!race.is_sprint;
      return true;
    });
  }, [races, filterType]);

  const completedCount = useMemo(
    () => races.filter((r) => !!r.results?.race).length,
    [races]
  );

  const sprintCount = useMemo(
    () => races.filter((r) => !!r.is_sprint).length,
    [races]
  );

  if (!season || races.length === 0) {
    return (
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none py-16 text-center text-sm text-zinc-400">
        Nenhum dado de calendário disponível para a temporada {selectedYear}.
      </div>
    );
  }

  const slideVariants = {
    enter: (dir) => ({ x: dir > 0 ? 18 : -18, opacity: 0 }),
    center: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
    },
    exit: (dir) => ({
      x: dir < 0 ? 18 : -18,
      opacity: 0,
      transition: { duration: 0.12, ease: [0.16, 1, 0.3, 1] },
    }),
  };

  const handleSelectSessionSlot = (slot) => {
    if (slot.id === 'tl1' || slot.id === 'tl2' || slot.id === 'tl3') {
      setActivePracticeSlot(slot.id);
      setActiveSessionTab('practice');
      return;
    }
    setActiveSessionTab(slot.tabKey);
  };

  const isSlotActive = (slot) => {
    if (slot.id === 'tl1' || slot.id === 'tl2' || slot.id === 'tl3') {
      return activeSessionTab === 'practice' && activePracticeSlot === slot.id;
    }
    return activeSessionTab === slot.tabKey;
  };

  const getSlotHasData = (slot) => {
    if (slot.id === 'race') return isCurrentCompleted;
    if (slot.id === 'qualy') return qualyResults.length > 0;
    if (slot.id === 'sprint') return sprintResults.length > 0;
    if (slot.id === 'sprint_qualy') return sprintQualyResults.length > 0;
    if (slot.id === 'tl1') return (practiceSessions.tl1 || []).length > 0;
    if (slot.id === 'tl2') return (practiceSessions.tl2 || []).length > 0;
    if (slot.id === 'tl3') return (practiceSessions.tl3 || []).length > 0;
    return false;
  };

  const renderSessionMetaStrip = (slotKey) => {
    if (!currentRace) return null;
    const rec = getCompactSessionSync(selectedYear, currentRace.id, slotKey);
    if (!rec) return null;
    const lastCond = rec.conditions?.[rec.conditions.length - 1];
    return (
      <div className="px-5 py-2 border-b border-white/[0.06] bg-[#050506]/40 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-400 tabular-nums">
        <span className="font-mono">{rec.trackKey}</span>
        {rec.trackLengthM > 0 && (
          <>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            <span>{(rec.trackLengthM / 1000).toFixed(2)} km/volta</span>
          </>
        )}
        {rec.distanceKm > 0 && (
          <>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            <span>
              {rec.lapTarget > 0 ? `${rec.lapTarget} voltas` : `${rec.completedLaps} voltas`} ({rec.distanceKm.toFixed(1)} km)
            </span>
          </>
        )}
        {lastCond && lastCond.road > 0 && (
          <>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            <span>Pista {lastCond.road.toFixed(1)}°C / Ar {lastCond.amb.toFixed(1)}°C</span>
          </>
        )}
        {rec.stats?.optimizedBytes > 0 && (
          <>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            <span className="font-mono text-emerald-400/90">
              {formatBytes(rec.stats.rawBytes)} → {formatBytes(rec.stats.optimizedBytes)}
            </span>
          </>
        )}
      </div>
    );
  };

  const renderPracticeTable = () => {
    const slotLabel = activePracticeSlot.toUpperCase();
    const hasSlotData = (practiceSessions[activePracticeSlot] || []).length > 0;

    if (!hasSlotData) {
      return (
        <div className="py-14 text-center space-y-2 border-t border-white/[0.06]">
          <Clock className="w-7 h-7 text-zinc-600 mx-auto" />
          <h4 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
            {slotLabel} ainda não realizado
          </h4>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {isCurrentSprint
              ? 'Nos fins de semana Sprint, há apenas uma sessão de Treino Livre (TL1) antes da Sprint Qualy (SQ1, SQ2 e SQ3).'
              : 'Os tempos e voltas desta sessão de 60 minutos aparecerão aqui assim que os dados forem registrados.'}
          </p>
        </div>
      );
    }

    return (
      <div className="border-t border-white/[0.06] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-lg font-bold text-white uppercase tracking-tight">
              {slotLabel} — Treino Livre
            </h4>
            <p className="text-xs text-zinc-400">
              {isCurrentSprint
                ? 'Sessão única de 60 minutos · Fim de semana Sprint'
                : 'Sessão de 60 minutos · Tempos oficiais'}
            </p>
          </div>
          <span className="text-xs text-zinc-400 font-mono tabular-nums">
            {filteredPracticeDrivers.length} pilotos
          </span>
        </div>

        {renderSessionMetaStrip(activePracticeSlot)}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] bg-[#050506]/60 text-zinc-400 uppercase text-[11px] font-medium">
                <th className="py-3 px-4 w-14 text-center">Pos</th>
                <th className="py-3 px-4">Piloto</th>
                <th className="py-3 px-4">Equipe</th>
                <th className="py-3 px-4 text-right">Melhor Volta</th>
                <th className="py-3 px-4 text-right">Gap</th>
                <th className="py-3 px-4 text-right hidden lg:table-cell">Média Limpa</th>
                <th className="py-3 px-4 text-right hidden xl:table-cell">S1 / S2 / S3</th>
                <th className="py-3 px-4 text-center">Voltas</th>
                <th className="py-3 px-4 text-center">Pneu</th>
                <th className="py-3 px-4 text-right hidden sm:table-cell">Speed Trap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredPracticeDrivers.map((pItem) => (
                <tr
                  key={`${pItem.piloto_sigla}-${pItem.pos}`}
                  onClick={() => onSelectDriver?.(pItem.piloto_sigla)}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 text-center font-mono tabular-nums text-zinc-300 font-semibold">
                    {pItem.pos}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{pItem.nome}</div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      {pItem.piloto_sigla}{pItem.numero ? ` · #${pItem.numero}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 text-zinc-300">
                      <TeamLogo siglaOrName={pItem.equipe} className="w-4 h-4 shrink-0" />
                      <span>{pItem.equipe}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white">
                    {pItem.tempo}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">
                    {pItem.gap}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300 hidden lg:table-cell">
                    {pItem.avg_clean || '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[11px] text-zinc-400 hidden xl:table-cell whitespace-nowrap">
                    {pItem.s1 || '—'} / {pItem.s2 || '—'} / {pItem.s3 || '—'}
                  </td>
                  <td className="py-3 px-4 text-center font-mono tabular-nums text-zinc-300">
                    {pItem.voltas}
                  </td>
                  <td className="py-3 px-4 text-center text-[11px] text-zinc-300 uppercase">
                    {pItem.pneu || '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300 hidden sm:table-cell">
                    {pItem.speedTrap || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderQualyTable = (rows, isSprintQualy = false) => {
    const label = isSprintQualy ? 'Classificação Sprint (SQ1 · SQ2 · SQ3)' : 'Classificação Oficial (Q1 · Q2 · Q3)';
    if (!rows || rows.length === 0) {
      return (
        <div className="py-14 text-center space-y-2 border-t border-white/[0.06]">
          <Timer className="w-7 h-7 text-zinc-600 mx-auto" />
          <h4 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
            {isSprintQualy ? 'Sprint Qualy ainda não realizada' : 'Classificação ainda não realizada'}
          </h4>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {isSprintQualy
              ? 'O grid da Corrida Sprint será definido nas três sessões eliminatórias: SQ1, SQ2 e SQ3.'
              : 'O grid de largada oficial será definido nas três sessões eliminatórias: Q1, Q2 e Q3.'}
          </p>
        </div>
      );
    }

    return (
      <div className="border-t border-white/[0.06] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-lg font-bold text-white uppercase tracking-tight">
              {label}
            </h4>
            <p className="text-xs text-zinc-400">
              {isSprintQualy ? 'Define a ordem de largada da Sprint' : 'Define o grid oficial do Grande Prêmio'}
            </p>
          </div>
          <span className="text-xs text-zinc-400 font-mono tabular-nums">
            {rows.length} carros
          </span>
        </div>

        {renderSessionMetaStrip(isSprintQualy ? 'sprint_qualy' : 'qualy')}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] bg-[#050506]/60 text-zinc-400 uppercase text-[11px] font-medium">
                <th className="py-3 px-4 w-14 text-center">Grid</th>
                <th className="py-3 px-4">Piloto</th>
                <th className="py-3 px-4">Equipe</th>
                <th className="py-3 px-4 text-right">Melhor Volta</th>
                <th className="py-3 px-4 text-right">Gap Pole</th>
                <th className="py-3 px-4 text-right hidden lg:table-cell">S1 / S2 / S3</th>
                <th className="py-3 px-4 text-center hidden md:table-cell">Voltas</th>
                <th className="py-3 px-4 text-center hidden md:table-cell">Pneu</th>
                <th className="py-3 px-4 text-right hidden sm:table-cell">Speed Trap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((qItem) => {
                const sigla = qItem.piloto_sigla || qItem.sigla;
                const pos = qItem.pos ?? qItem.position;
                const pData = pilotos[sigla];
                const eData = pData ? equipes[pData.equipe_sigla] : null;
                const isPole = pos === 1;
                const isCutQ3 = !isSprintQualy && pos === 10;
                const isCutQ2 = !isSprintQualy && pos === 15;
                const isCutSQ = isSprintQualy && (pos === 10 || pos === 15);

                return (
                  <tr
                    key={`${sigla}-${pos}`}
                    className={`hover:bg-white/[0.03] transition-colors ${
                      isCutQ3 || isCutQ2 || isCutSQ ? 'border-b border-white/[0.14]' : ''
                    }`}
                  >
                    <td className="py-3 px-4 text-center font-mono tabular-nums font-bold">
                      <span className={isPole ? 'text-[#e10600]' : 'text-zinc-300'}>
                        {pos}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectDriver?.(sigla)}
                        className="font-semibold text-white hover:text-[#e10600] transition-colors cursor-pointer"
                      >
                        {qItem.nome || pData?.nome || sigla}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">
                      <div className="flex items-center gap-2">
                        <TeamLogo siglaOrName={qItem.equipe || pData?.equipe_sigla} className="w-4 h-4 shrink-0" />
                        <span>{qItem.equipe || eData?.nome || pData?.equipe_sigla}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white">
                      {qItem.tempo || qItem.bestTime || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">
                      {isPole ? 'POLE' : qItem.gapToPole || qItem.gap || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[11px] text-zinc-400 hidden lg:table-cell whitespace-nowrap">
                      {qItem.s1 || '—'} / {qItem.s2 || '—'} / {qItem.s3 || '—'}
                    </td>
                    <td className="py-3 px-4 text-center font-mono tabular-nums text-zinc-300 hidden md:table-cell">
                      {qItem.voltas ?? qItem.lapsCount ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-center text-[11px] text-zinc-300 uppercase hidden md:table-cell">
                      {qItem.pneu || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300 hidden sm:table-cell">
                      {qItem.speed_trap || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderSprintTable = () => {
    if (!sprintResults || sprintResults.length === 0) {
      return (
        <div className="py-14 text-center space-y-2 border-t border-white/[0.06]">
          <Zap className="w-7 h-7 text-zinc-600 mx-auto" />
          <h4 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
            Corrida Sprint ainda não realizada
          </h4>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Prova curta de 100 km com pontuação para os 8 primeiros colocados.
          </p>
        </div>
      );
    }

    return (
      <div className="border-t border-white/[0.06] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-lg font-bold text-white uppercase tracking-tight">
              Corrida Sprint
            </h4>
            <p className="text-xs text-zinc-400">100 km · Top 8 pontuam</p>
          </div>
          <span className="text-xs text-zinc-400 font-mono tabular-nums">
            {sprintResults.length} pilotos
          </span>
        </div>

        {renderSessionMetaStrip('sprint')}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] bg-[#050506]/60 text-zinc-400 uppercase text-[11px] font-medium">
                <th className="py-3 px-4 w-14 text-center">Pos</th>
                <th className="py-3 px-4">Piloto</th>
                <th className="py-3 px-4">Equipe</th>
                <th className="py-3 px-4 text-right">Tempo / Gap</th>
                <th className="py-3 px-4 text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {sprintResults.map((sItem) => {
                const sigla = sItem.piloto_sigla || sItem.sigla;
                const pos = sItem.pos ?? sItem.finalPosition;
                const pData = pilotos[sigla];
                const pts = sItem.pontos ?? sItem.points ?? 0;

                return (
                  <tr key={sigla} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 px-4 text-center font-mono tabular-nums font-semibold text-zinc-200">
                      {pos}
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {sItem.nome || pData?.nome || sigla}
                    </td>
                    <td className="py-3 px-4 text-zinc-300">
                      <div className="flex items-center gap-2">
                        <TeamLogo siglaOrName={sItem.equipe || pData?.equipe_sigla} className="w-4 h-4 shrink-0" />
                        <span>{equipes[pData?.equipe_sigla]?.nome || sItem.equipe || pData?.equipe_sigla}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                      {sItem.tempo || sItem.timeOrGap}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-white">
                      {pts > 0 ? `+${pts}` : '0'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.07]">
        <div>
          <div className="text-xs font-medium text-zinc-400">
            Temporada {selectedYear}
            <span aria-hidden="true" className="mx-1.5 text-zinc-600">·</span>
            <span className="tabular-nums">{races.length} etapas</span>
            <span aria-hidden="true" className="mx-1.5 text-zinc-600">·</span>
            <span className="tabular-nums">{completedCount} concluídas</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight mt-1">
            Calendário & Resultados
          </h1>
          <p className="text-sm text-zinc-400 mt-1 max-w-2xl">
            Programação oficial no formato real da Fórmula 1 — fins de semana Padrão (TL1–TL3, Q1–Q3, Corrida) e Sprint (TL1, SQ1–SQ3, Sprint, Q1–Q3, Corrida).
          </p>
        </div>

        <div className="flex items-center gap-6 self-start md:self-auto shrink-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'interactive'}
            onClick={() => setViewMode('interactive')}
            className={`relative pb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap border-b-2 ${
              viewMode === 'interactive'
                ? 'text-white border-[#e10600]'
                : 'text-zinc-500 hover:text-zinc-200 border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Etapa</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={`relative pb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap border-b-2 ${
              viewMode === 'grid'
                ? 'text-white border-[#e10600]'
                : 'text-zinc-500 hover:text-zinc-200 border-transparent'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Todos os GPs</span>
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <SmartCalendarDropzone
        selectedYear={selectedYear}
        onOpenVault={() => setVaultModalOpen(true)}
        onSessionsSaved={(savedRecords) => {
          setUpdateTick((prev) => prev + 1);
          if (savedRecords && savedRecords.length > 0) {
            const first = savedRecords[0];
            const idx = races.findIndex((r) => r.id === first.gpId);
            if (idx !== -1) {
              setSelectedRaceIndex(idx);
              setViewMode('interactive');
              if (first.slot === 'tl1' || first.slot === 'tl2' || first.slot === 'tl3') {
                setActivePracticeSlot(first.slot);
                setActiveSessionTab('practice');
              } else {
                setActiveSessionTab(first.slot);
              }
            }
          }
        }}
      />

      {/* Horizontal Race Ribbon — borderless open hairline strip */}
      <div className="border-b border-white/[0.07] pb-3">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <CalendarIcon className="w-3.5 h-3.5 text-[#e10600]" />
            <span className="font-medium text-zinc-200">Etapas</span>
            <span className="hidden sm:inline text-zinc-700">·</span>
            <span className="hidden sm:inline">Use ← → para navegar</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goToPrevious}
              disabled={selectedRaceIndex === 0}
              className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
              title="Etapa anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-zinc-300 px-1.5 tabular-nums">
              {selectedRaceIndex + 1} / {races.length}
            </span>
            <button
              type="button"
              onClick={goToNext}
              disabled={selectedRaceIndex === races.length - 1}
              className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
              title="Próxima etapa"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={ribbonRef}
          className="flex items-stretch gap-1 overflow-x-auto pb-1 snap-x no-scrollbar"
        >
          {races.map((race, idx) => {
            const isSelected = idx === selectedRaceIndex;
            const isCompleted = !!race.results?.race;
            const cInfo = getCircuitDetails(race.circuito, race.gp_nome);
            const winnerSig = race.results?.race?.grid?.[0]?.piloto_sigla;

            return (
              <button
                key={race.id}
                type="button"
                onClick={() => selectRace(idx)}
                className={`relative flex-shrink-0 px-3.5 py-2.5 text-left transition-colors snap-center min-w-[138px] sm:min-w-[152px] cursor-pointer border-b-2 ${
                  isSelected
                    ? 'border-[#e10600] text-white'
                    : 'border-transparent hover:border-white/[0.15] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                  <span className={`font-semibold tabular-nums ${isSelected ? 'text-[#e10600]' : 'text-zinc-500'}`}>
                    R{String(race.id).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {race.is_sprint && (
                      <span className="text-[9px] font-sans font-semibold text-amber-400">
                        Sprint
                      </span>
                    )}
                    <span className="text-[11px] leading-none">{cInfo.flagEmoji}</span>
                  </div>
                </div>

                <div className={`font-medium text-xs truncate ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                  {race.gp_nome.replace(/^GP (d[aeo]s?\s+)/i, '')}
                </div>

                <div className="flex items-center justify-between mt-1 text-[10px]">
                  <span className="text-zinc-600 truncate max-w-[90px]">{race.circuito}</span>
                  {isCompleted ? (
                    <span className="font-mono font-semibold text-emerald-400">{winnerSig}</span>
                  ) : (
                    <span className="text-zinc-700">—</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Interactive Race Hub */}
      {viewMode === 'interactive' && (
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentRace.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="space-y-6"
          >
            {/* Race Hero — open floating editorial section */}
            <div className="pt-2 space-y-7">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                <div className="space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-zinc-400">
                    <span className="text-white tabular-nums">
                      Etapa {currentRace.id} de {races.length}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className={isCurrentSprint ? 'text-amber-400 font-semibold' : 'text-zinc-300'}>
                      {isCurrentSprint ? 'Fim de semana Sprint' : 'Fim de semana padrão'}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className={isCurrentCompleted ? 'text-emerald-400' : 'text-zinc-400'}>
                      {isCurrentCompleted ? 'Concluída' : 'Agendada'}
                    </span>
                  </div>

                  <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-white uppercase tracking-tight flex items-center gap-3 leading-none">
                    <span className="text-2xl sm:text-3xl leading-none">{circuitMeta.flagEmoji}</span>
                    <span>{currentRace.gp_nome}</span>
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-400">
                    <MapPin className="w-4 h-4 text-[#e10600] shrink-0" />
                    <span className="text-zinc-200 font-medium">{circuitMeta.name}</span>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span>
                      {circuitMeta.city}, {circuitMeta.country}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className="text-zinc-400 tabular-nums">
                      {currentRace.datas_utc?.race
                        ? new Date(currentRace.datas_utc.race).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric',
                          })
                        : 'Data a confirmar'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedRaceIdForModal(currentRace.id)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Dossiê do GP</span>
                    <ArrowUpRight className="w-4 h-4 opacity-80" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setTelemetryModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-zinc-300 hover:text-white border-b border-white/[0.15] hover:border-white/[0.45] font-medium text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Activity className="w-4 h-4 text-zinc-400" />
                    <span>Importar telemetria</span>
                  </button>

                  {hasTelemetryForRace(selectedYear, currentRace.id) && (
                    confirmClearTelemetry ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            clearTelemetryForRace(selectedYear, currentRace.id);
                            setConfirmClearTelemetry(false);
                          }}
                          className="flex-1 px-3 py-2 rounded-none bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearTelemetry(false)}
                          className="px-3 py-2 rounded-none bg-white/[0.06] hover:bg-white/[0.1] text-zinc-300 text-xs font-medium transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearTelemetry(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-none text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Limpar telemetria</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Official F1 Weekend Session Flow */}
              <div className="pt-5 border-t border-white/[0.07]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Sessões do fim de semana ({isCurrentSprint ? 'Formato Sprint' : 'Formato Padrão'})
                  </span>
                  <span className="text-[11px] text-zinc-500 hidden sm:inline">
                    {isCurrentSprint
                      ? '1 treino livre · Sprint Qualy (SQ1–SQ3) · Sprint · Qualy (Q1–Q3) · Corrida'
                      : '3 treinos livres · Qualy (Q1–Q3) · Corrida'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 border-y border-white/[0.07] sm:divide-x divide-white/[0.06]">
                  {weekendSessions.map((slot, index) => {
                    const active = isSlotActive(slot);
                    const hasData = getSlotHasData(slot);

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => handleSelectSessionSlot(slot)}
                        className={`relative text-left px-4 py-3.5 transition-colors cursor-pointer border-t-2 ${
                          active
                            ? 'border-[#e10600] bg-white/[0.025]'
                            : 'border-transparent hover:bg-white/[0.018]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`text-[11px] font-mono font-bold tabular-nums ${
                              active
                                ? 'text-[#e10600]'
                                : slot.accent === 'amber'
                                ? 'text-amber-400'
                                : 'text-zinc-400'
                            }`}
                          >
                            {index + 1}. {slot.code}
                          </span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              hasData ? 'bg-emerald-400' : 'bg-slate-700'
                            }`}
                            title={hasData ? 'Resultados registrados' : 'Sessão pendente'}
                          />
                        </div>
                        <div className="text-xs font-semibold text-white truncate">
                          {slot.label}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                          {slot.detail}
                        </div>
                        <div className="text-[10px] text-zinc-500 mt-1.5 font-mono tabular-nums">
                          {slot.day} · {slot.brtTime}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Session Search Bar (when data exists) */}
            {(isCurrentCompleted || qualyResults.length > 0 || practiceResults.length > 0 || sprintResults.length > 0) && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 text-xs text-zinc-400">
                  <span className="font-semibold text-white">
                    {activeSessionTab === 'race' && 'Classificação da Corrida'}
                    {activeSessionTab === 'qualy' && 'Classificação (Q1 · Q2 · Q3)'}
                    {activeSessionTab === 'sprint' && 'Corrida Sprint'}
                    {activeSessionTab === 'sprint_qualy' && 'Sprint Qualy (SQ1 · SQ2 · SQ3)'}
                    {activeSessionTab === 'practice' && `${activePracticeSlot.toUpperCase()} — Treino Livre`}
                  </span>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchDriverQuery}
                    onChange={(e) => setSearchDriverQuery(e.target.value)}
                    placeholder="Filtrar piloto ou equipe..."
                    className="w-full bg-transparent border-b border-white/[0.14] rounded-none pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-white/25 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Completed Race Podium & Highlights (only on Race tab) */}
            {isCurrentCompleted && activeSessionTab === 'race' && (
              <div className="space-y-4">
                {podiumTop3.length >= 3 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { data: runnerUp, pos: 'P2', pts: '+18 pts', highlight: false },
                      { data: winner, pos: 'P1', pts: '+25 pts', highlight: true },
                      { data: thirdPlace, pos: 'P3', pts: '+15 pts', highlight: false },
                    ].map(
                      ({ data, pos, pts, highlight }) =>
                        data && (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => onSelectDriver?.(data.sigla)}
                            className={`text-left rounded-none p-5 border transition-colors cursor-pointer ${
                              highlight
                                ? 'bg-[#131316] border-white/[0.14]'
                                : 'bg-transparent border-b border-white/[0.07] hover:border-white/[0.14]'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <span
                                className={`font-display text-2xl font-extrabold leading-none ${
                                  highlight ? 'text-amber-400' : 'text-zinc-300'
                                }`}
                              >
                                {pos}
                              </span>
                              <span className="text-xs font-mono tabular-nums text-zinc-400">
                                {pts}
                              </span>
                            </div>
                            <div className="font-display text-xl font-bold text-white uppercase tracking-tight">
                              {data.nome}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1">
                              <TeamLogo siglaOrName={data.equipe} className="w-4 h-4 shrink-0" />
                              <span className="truncate">{equipes[data.equipe]?.nome || data.equipe}</span>
                            </div>
                            <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono tabular-nums text-zinc-400">
                              <span>{highlight ? 'Tempo' : 'Gap'}</span>
                              <span className="text-white font-semibold">
                                {highlight ? data.tempo : data.tempo || data.gapLeader}
                              </span>
                            </div>
                          </button>
                        )
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.06] divide-x divide-white/[0.06]">
                  <div className="px-4 py-3.5">
                    <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Pole Position</div>
                    <div className="text-sm font-semibold text-white truncate mt-1">
                      {raceDetail?.pole?.driver || raceDetail?.polePosition?.nome || '—'}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-zinc-400 mt-0.5 truncate">
                      {raceDetail?.pole?.time || raceDetail?.polePosition?.tempo || '—'}
                    </div>
                  </div>
                  <div className="px-4 py-3.5">
                    <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Volta Mais Rápida</div>
                    <div className="text-sm font-semibold text-white truncate mt-1">
                      {raceDetail?.fastestLap?.driver || raceDetail?.fastestLap?.nome || '—'}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-zinc-400 mt-0.5 truncate">
                      {raceDetail?.fastestLap?.time || raceDetail?.fastestLap?.tempo || '—'}
                    </div>
                  </div>
                  <div className="px-4 py-3.5">
                    <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Maior Escalador</div>
                    <div className="text-sm font-semibold text-white truncate mt-1">
                      {raceDetail?.biggestClimber?.name || '—'}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-emerald-400 mt-0.5">
                      +{raceDetail?.biggestClimber?.gained || 0} posições
                    </div>
                  </div>
                  <div className="px-4 py-3.5">
                    <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Abandonos</div>
                    <div className="text-sm font-semibold text-white tabular-nums mt-1">
                      {raceDetail?.dnfsCount || 0} pilotos
                    </div>
                    <div className="text-xs text-zinc-400 tabular-nums mt-0.5">
                      {Math.max(0, fullClassification.length - (raceDetail?.dnfsCount || 0))} completaram
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Active Session Table */}
            {activeSessionTab === 'race' &&
              (isCurrentCompleted ? (
                <div className="border-t border-white/[0.06] overflow-hidden">
                  {renderSessionMetaStrip('race')}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.07] bg-[#050506]/60 text-zinc-400 uppercase text-[11px] font-medium">
                          <th className="py-3 px-4 w-14 text-center">Pos</th>
                          <th className="py-3 px-3 w-20 text-center">Grid</th>
                          <th className="py-3 px-4">Piloto</th>
                          <th className="py-3 px-4">Equipe</th>
                          <th className="py-3 px-4 text-right">Tempo / Gap</th>
                          <th className="py-3 px-3 text-center">Ultrapass.</th>
                          <th className="py-3 px-4 text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {filteredDrivers.map((driver) => {
                          const gained = driver.positionsGained;
                          const isDNF = driver.isDNF;

                          return (
                            <tr key={driver.sigla} className="hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-4 text-center font-mono tabular-nums font-bold">
                                <span
                                  className={
                                    isDNF
                                      ? 'text-rose-400'
                                      : driver.pos === 1
                                      ? 'text-amber-400'
                                      : 'text-zinc-200'
                                  }
                                >
                                  {isDNF ? 'DNF' : driver.pos}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center font-mono tabular-nums">
                                <div className="flex items-center justify-center gap-0.5 text-[11px]">
                                  {gained > 0 ? (
                                    <span className="text-emerald-400 font-semibold flex items-center">
                                      <TrendingUp className="w-3 h-3 mr-0.5" />+{gained}
                                    </span>
                                  ) : gained < 0 ? (
                                    <span className="text-rose-400 font-semibold flex items-center">
                                      <TrendingDown className="w-3 h-3 mr-0.5" />{gained}
                                    </span>
                                  ) : (
                                    <Minus className="w-3 h-3 text-zinc-600" />
                                  )}
                                </div>
                                <div className="text-[10px] text-zinc-500">P{driver.startingPosition}</div>
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() => onSelectDriver?.(driver.sigla)}
                                  className="flex items-center gap-2.5 text-left group cursor-pointer"
                                >
                                  <span
                                    className="w-1 h-6 rounded-none shrink-0"
                                    style={{ backgroundColor: driver.corEquipe || '#e10600' }}
                                  />
                                  <div>
                                    <div className="font-semibold text-white group-hover:text-[#e10600] transition-colors flex items-center gap-1.5">
                                      <span>{driver.nome}</span>
                                      {driver.isFastestLap && (
                                        <span className="text-[10px] font-mono font-semibold text-purple-400" title="Volta Mais Rápida">
                                          VR
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-zinc-500 font-mono">
                                      {driver.sigla} · #{driver.numero}
                                    </div>
                                  </div>
                                </button>
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() => onSelectConstructor?.(driver.equipe)}
                                  className="flex items-center gap-2 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                                >
                                  <TeamLogo siglaOrName={driver.equipe} className="w-4 h-4 shrink-0" />
                                  <span className="truncate max-w-[150px]">
                                    {equipes[driver.equipe]?.nome || driver.equipe}
                                  </span>
                                </button>
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                                <span className={isDNF ? 'text-rose-400' : driver.pos === 1 ? 'text-white font-semibold' : ''}>
                                  {driver.pos === 1 ? driver.tempo : driver.gapLeader || driver.tempo}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-center font-mono tabular-nums text-zinc-400">
                                {driver.overtakes || 0}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                                <span className={driver.points > 0 ? 'text-white' : 'text-zinc-600'}>
                                  {driver.points > 0 ? `+${driver.points}` : '0'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="py-14 text-center space-y-2 border-t border-white/[0.06]">
                  <Flag className="w-6 h-6 text-zinc-600 mx-auto" />
                  <h3 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
                    Corrida ainda não realizada
                  </h3>
                  <p className="text-xs text-zinc-500 max-w-md mx-auto">
                    Importe a telemetria da etapa ou abra o Dossiê do GP para consultar horários e informações do circuito.
                  </p>
                </div>
              ))}

            {activeSessionTab === 'qualy' && renderQualyTable(qualyResults, false)}
            {activeSessionTab === 'sprint_qualy' && isCurrentSprint && renderQualyTable(sprintQualyResults, true)}
            {activeSessionTab === 'sprint' && isCurrentSprint && renderSprintTable()}
            {activeSessionTab === 'practice' && renderPracticeTable()}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Mode 2: Panoramic Grid View */}
      {viewMode === 'grid' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-4 text-xs">
              {[
                { key: 'all', label: `Todas (${races.length})` },
                { key: 'completed', label: `Concluídas (${completedCount})` },
                { key: 'upcoming', label: `Próximas (${races.length - completedCount})` },
                { key: 'sprint', label: `Sprint (${sprintCount})` },
              ].map((f, idx) => (
                <React.Fragment key={f.key}>
                  {idx > 0 && <span className="text-zinc-800" aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => setFilterType(f.key)}
                    className={`font-medium transition-colors cursor-pointer whitespace-nowrap pb-1 border-b-2 ${
                      filterType === f.key
                        ? 'text-white border-[#e10600]'
                        : 'text-zinc-500 hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    {f.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
            <span className="text-xs text-zinc-500">
              Clique em uma etapa para abrir as sessões e resultados
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 border-t border-l border-white/[0.07]">
            {filteredRaces.map((race) => {
              const originalIndex = races.findIndex((r) => r.id === race.id);
              const isCompleted = !!race.results?.race;
              const cInfo = getCircuitDetails(race.circuito, race.gp_nome);
              const winnerSig = race.results?.race?.grid?.[0]?.piloto_sigla;
              const winnerP = winnerSig ? pilotos[winnerSig] : null;

              return (
                <button
                  key={race.id}
                  type="button"
                  onClick={() => selectRace(originalIndex)}
                  className="text-left bg-transparent hover:bg-white/[0.025] border-r border-b border-white/[0.07] p-5 transition-colors cursor-pointer flex flex-col justify-between h-full group"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-2">
                      <span className="font-mono font-semibold text-zinc-400 tabular-nums">
                        Etapa {race.id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {race.is_sprint && (
                          <span className="text-[10px] font-semibold text-amber-400">
                            Sprint
                          </span>
                        )}
                        <span className="text-sm leading-none">{cInfo.flagEmoji}</span>
                      </div>
                    </div>

                    <h3 className="font-display text-lg font-bold text-white uppercase tracking-tight group-hover:text-[#e10600] transition-colors">
                      {race.gp_nome}
                    </h3>

                    <div className="mt-2 space-y-1 text-xs text-zinc-400">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                        <span className="truncate">{cInfo.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {race.datas_utc?.race
                            ? new Date(race.datas_utc.race).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: 'short',
                              })
                            : 'A definir'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 text-[11px] text-zinc-500 font-mono">
                      {race.is_sprint ? 'TL1 · SQ · SPR · Q · GP' : 'TL1 · TL2 · TL3 · Q · GP'}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                    {isCompleted ? (
                      <>
                        <span className="font-semibold text-white truncate">
                          {winnerP?.nome || winnerSig}
                        </span>
                        <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white shrink-0" />
                      </>
                    ) : (
                      <span className="text-zinc-500">Agendada</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Race Dossier Modal */}
      {selectedRaceIdForModal && (
        <RaceDetailModal
          year={selectedYear}
          raceId={selectedRaceIdForModal}
          onClose={() => setSelectedRaceIdForModal(null)}
        />
      )}

      {/* Telemetry Pace Modal */}
      {telemetryModalOpen && (
        <TelemetryPaceModal
          year={selectedYear}
          race={currentRace}
          onClose={() => setTelemetryModalOpen(false)}
          onDataHomologated={() => {
            setUpdateTick((prev) => prev + 1);
            setTelemetryModalOpen(false);
          }}
        />
      )}

      {/* Batch Telemetry Results Modal */}
      <BatchTelemetryResultsModal
        isOpen={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        results={batchResults}
        onSelectRace={(gpId) => {
          const idx = races.findIndex((r) => r.id === gpId);
          if (idx !== -1) {
            selectRace(idx);
          }
        }}
      />

      {/* Cofre Otimizado Modal */}
      <VaultManagerModal
        isOpen={vaultModalOpen}
        onClose={() => setVaultModalOpen(false)}
        selectedYear={selectedYear}
        onJumpToSession={(gpId, slot) => {
          const idx = races.findIndex((r) => r.id === gpId);
          if (idx !== -1) {
            setSelectedRaceIndex(idx);
            setViewMode('interactive');
            if (slot === 'tl1' || slot === 'tl2' || slot === 'tl3') {
              setActivePracticeSlot(slot);
              setActiveSessionTab('practice');
            } else {
              setActiveSessionTab(slot);
            }
          }
        }}
      />
    </div>
  );
}

export default CalendarView;
