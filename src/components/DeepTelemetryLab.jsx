// src/components/DeepTelemetryLab.jsx
// Laboratório de Telemetria Avançada RaceReport 3.4 — leitura clara para o público + precisão de engenharia.
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  UploadCloud,
  Gauge,
  Zap,
  Wind,
  Disc,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Info,
  CheckCircle2,
  Flame,
  Thermometer,
  Timer,
  Sliders,
  Trash2,
} from 'lucide-react';
import { getAllCompactSessionsSync, deleteCompactSession } from '../services/telemetryVault';
import {
  formatMs,
  parseAnyTelemetryFile,
  formatBytes,
} from '../services/raceReportParser';
import { getSeasonData } from '../services/f1DataEngine';
import { SmartImportReviewModal } from './SmartImportReviewModal';
import { TeamLogo } from './TeamLogo';

const SLOT_LABELS = {
  tl1: 'Treino Livre 1',
  tl2: 'Treino Livre 2',
  tl3: 'Treino Livre 3',
  sprint_qualy: 'Classificação Sprint',
  qualy: 'Classificação',
  sprint: 'Corrida Sprint',
  race: 'Corrida Principal',
};

const TYRE_BADGE_COLOR = (tyre) => {
  const t = String(tyre || '').toUpperCase();
  if (t.includes('C5') || t.includes('SOFT') || t === 'S') return '#e10600';
  if (t.includes('C4') || t.includes('C3') || t.includes('MED') || t === 'M') return '#f59e0b';
  if (t.includes('C2') || t.includes('C1') || t.includes('HARD') || t === 'H') return '#e4e4e7';
  if (t.includes('INT')) return '#10b981';
  if (t.includes('WET')) return '#38bdf8';
  return '#71717a';
};

function decodeLapTuple(t) {
  // [driverIdx, lapNum, timeMs, s1, s2, s3, cuts, tyre, flags, topSpeed, fuelUsed]
  const flags = t[8] || 0;
  return {
    driverIdx: t[0],
    lapNum: t[1],
    timeMs: t[2],
    s1: t[3],
    s2: t[4],
    s3: t[5],
    cuts: t[6],
    tyre: t[7] || '—',
    isBest: (flags & 1) !== 0,
    isClean: (flags & 2) !== 0,
    isIn: (flags & 4) !== 0,
    isOut: (flags & 8) !== 0,
    topSpeed: t[9] || 0,
    fuelUsed: t[10] || 0,
  };
}

function buildDriverNarrative(driver, leader, fastestLapMs) {
  if (!driver) return '';
  const parts = [];
  const dyn = driver.dynamics;

  if (driver.bestMs > 0 && leader) {
    if (driver.idx === leader.idx) {
      parts.push(
        `Referência absoluta da sessão com ${formatMs(driver.bestMs)}, atingindo ${driver.maxSpeed.toFixed(1)} km/h de velocidade máxima.`
      );
    } else if (driver.gapMs > 0) {
      const gapS = (driver.gapMs / 1000).toFixed(3);
      parts.push(
        `Ficou a +${gapS}s da marca de ponta${fastestLapMs > 0 && driver.bestMs === fastestLapMs ? ' (dono da melhor volta)' : ''}.`
      );
    }
  } else if (dyn?.samples > 0) {
    parts.push(
      `Sessão monitorada ao vivo (${dyn.samples} amostras de telemetria), atingindo ${driver.maxSpeed.toFixed(1)} km/h sem volta cronometrada completa.`
    );
  }

  if (dyn) {
    const accelNote =
      dyn.fullThrottlePct > 0
        ? `${dyn.fullThrottlePct.toFixed(1)}% da volta com pé embaixo e ${dyn.brakingPct.toFixed(1)}% em frenagem`
        : `velocidade média de ${driver.avgSpeed.toFixed(1)} km/h`;
    const cornerNote =
      dyn.corners.high.avgKmh > 0
        ? `suportando ${dyn.corners.high.avgLatG.toFixed(2)}G em curvas rápidas (${dyn.corners.high.avgKmh.toFixed(0)} km/h)`
        : dyn.corners.medium.avgKmh > 0
        ? `registrando ${dyn.corners.medium.avgLatG.toFixed(2)}G nas curvas médias (${dyn.corners.medium.avgKmh.toFixed(0)} km/h)`
        : '';
    parts.push(`Manteve ${accelNote}${cornerNote ? `, ${cornerNote}` : ''}.`);
  }

  if (driver.bestSectors[0] > 0 && driver.bestSectors[1] > 0 && driver.bestSectors[2] > 0 && driver.bestMs > 0) {
    const ideal = driver.bestSectors[0] + driver.bestSectors[1] + driver.bestSectors[2];
    const diff = driver.bestMs - ideal;
    if (diff > 30) {
      parts.push(
        `Se encaixasse seus 3 melhores setores na mesma volta, baixaria para ${formatMs(ideal)} (-${(diff / 1000).toFixed(3)}s de potencial guardado).`
      );
    }
  }

  return parts.join(' ');
}

function buildDuelVerdict(dA, dB) {
  if (!dA || !dB || dA.idx === dB.idx) return null;
  const s1Diff = dA.bestSectors[0] > 0 && dB.bestSectors[0] > 0 ? dA.bestSectors[0] - dB.bestSectors[0] : 0;
  const s2Diff = dA.bestSectors[1] > 0 && dB.bestSectors[1] > 0 ? dA.bestSectors[1] - dB.bestSectors[1] : 0;
  const s3Diff = dA.bestSectors[2] > 0 && dB.bestSectors[2] > 0 ? dA.bestSectors[2] - dB.bestSectors[2] : 0;

  const sectorDeltas = [
    { name: 'Setor 1', diff: s1Diff },
    { name: 'Setor 2', diff: s2Diff },
    { name: 'Setor 3', diff: s3Diff },
  ].filter((x) => x.diff !== 0);

  const bestForA = [...sectorDeltas].sort((x, y) => x.diff - y.diff)[0];
  const bestForB = [...sectorDeltas].sort((x, y) => y.diff - x.diff)[0];

  const lines = [];
  if (dA.bestMs > 0 && dB.bestMs > 0) {
    const totalDiff = dA.bestMs - dB.bestMs;
    const faster = totalDiff <= 0 ? dA : dB;
    const slower = totalDiff <= 0 ? dB : dA;
    lines.push(
      `${faster.name} fecha a volta mais rápida ${(Math.abs(totalDiff) / 1000).toFixed(3)}s à frente de ${slower.name}.`
    );
  }

  if (bestForA && bestForA.diff < 0) {
    lines.push(
      `${dA.sigla} é mais forte no ${bestForA.name} (${(bestForA.diff / 1000).toFixed(3)}s)` +
        (bestForB && bestForB.diff > 0
          ? `, enquanto ${dB.sigla} reage no ${bestForB.name} (${(-bestForB.diff / 1000).toFixed(3)}s).`
          : '.')
    );
  } else if (bestForB && bestForB.diff > 0) {
    lines.push(`${dB.sigla} leva vantagem clara no ${bestForB.name} (${(-bestForB.diff / 1000).toFixed(3)}s).`);
  }

  if (dA.dynamics && dB.dynamics) {
    const topDiff = dA.maxSpeed - dB.maxSpeed;
    const highCornerDiff = dA.dynamics.corners.high.avgKmh - dB.dynamics.corners.high.avgKmh;
    if (Math.abs(topDiff) >= 1.5 || Math.abs(highCornerDiff) >= 2.0) {
      const straightWinner = topDiff >= 0 ? dA.sigla : dB.sigla;
      const cornerWinner = highCornerDiff >= 0 ? dA.sigla : dB.sigla;
      if (straightWinner === cornerWinner) {
        lines.push(
          `Na telemetria pura, ${straightWinner} combina maior final (${Math.abs(topDiff).toFixed(1)} km/h) e maior velocidade em curva rápida (${Math.abs(highCornerDiff).toFixed(1)} km/h).`
        );
      } else {
        lines.push(
          `Acerto contrastante: ${straightWinner} leva ${Math.abs(topDiff).toFixed(1)} km/h no fim de reta, mas ${cornerWinner} contorna as curvas de alta ${Math.abs(highCornerDiff).toFixed(1)} km/h mais rápido.`
        );
      }
    }
  }

  return lines.join(' ');
}

export function DeepTelemetryLab({ selectedYear, initialSessionKey = null, compactHeader = false }) {
  const [vaultTick, setVaultTick] = useState(0);
  const [activeKey, setActiveKey] = useState(initialSessionKey);
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'drivers' | 'compare' | 'teams'
  const [expandedDriverIdx, setExpandedDriverIdx] = useState(null);
  const [driverSort, setDriverSort] = useState('pos');
  const [lapFilter, setLapFilter] = useState('all'); // 'all' | 'clean' | 'issues'
  const [compareAIdx, setCompareAIdx] = useState(0);
  const [compareBIdx, setCompareBIdx] = useState(1);

  // Upload direto no Lab
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [reviewCandidates, setReviewCandidates] = useState([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState(null);

  useEffect(() => {
    const sync = () => setVaultTick((v) => v + 1);
    window.addEventListener('f1_vault_updated', sync);
    window.addEventListener('f1_season_updated', sync);
    return () => {
      window.removeEventListener('f1_vault_updated', sync);
      window.removeEventListener('f1_season_updated', sync);
    };
  }, []);

  const allSessions = useMemo(() => {
    const yearList = getAllCompactSessionsSync(selectedYear);
    const fullList = getAllCompactSessionsSync();
    // Prioriza sessões do ano ativo primeiro, depois outras temporadas
    const seen = new Set(yearList.map((s) => s.key));
    return [...yearList, ...fullList.filter((s) => !seen.has(s.key))];
  }, [selectedYear, vaultTick]);

  const activeSession = useMemo(() => {
    if (allSessions.length === 0) return null;
    if (activeKey) {
      const found = allSessions.find((s) => s.key === activeKey);
      if (found) return found;
    }
    return allSessions[0];
  }, [allSessions, activeKey]);

  useEffect(() => {
    if (!activeSession) return;
    setExpandedDriverIdx(activeSession.drivers[0]?.idx ?? null);
    setCompareAIdx(activeSession.drivers[0]?.idx ?? 0);
    setCompareBIdx(activeSession.drivers[1]?.idx ?? activeSession.drivers[0]?.idx ?? 0);
  }, [activeSession?.key]);

  const season = useMemo(() => getSeasonData(selectedYear), [selectedYear]);
  const seasonRaces = season?.races || [];

  const handleDirectFiles = async (files) => {
    setUploadError('');
    const list = Array.from(files || []).filter((f) => {
      const n = f.name.toLowerCase();
      return n.endsWith('.txt') || n.endsWith('.json') || n.endsWith('.f1vault') || n.endsWith('.gz');
    });
    if (list.length === 0) {
      setUploadError('Selecione arquivos .txt (RaceReport, QualyReport, Practice) ou .json.');
      return;
    }
    setIsUploading(true);
    const parsedList = [];
    try {
      for (const file of list) {
        setUploadStatus(`Processando ${file.name} (${formatBytes(file.size)})...`);
        const cand = await parseAnyTelemetryFile(file, seasonRaces, selectedYear, (st) => setUploadStatus(st));
        parsedList.push(cand);
      }
      if (parsedList.length > 0) {
        setReviewCandidates(parsedList);
        setReviewOpen(true);
      }
    } catch (err) {
      setUploadError(err?.message || 'Erro ao interpretar arquivo de telemetria.');
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  // Decodifica voltas da sessão ativa agrupadas por piloto
  const lapsByDriver = useMemo(() => {
    const map = new Map();
    if (!activeSession?.laps) return map;
    for (const tup of activeSession.laps) {
      const lap = decodeLapTuple(tup);
      if (!map.has(lap.driverIdx)) map.set(lap.driverIdx, []);
      map.get(lap.driverIdx).push(lap);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.lapNum - b.lapNum);
    }
    return map;
  }, [activeSession]);

  // Estatísticas globais derivadas da sessão ativa
  const sessionMetrics = useMemo(() => {
    if (!activeSession) return null;
    const drivers = activeSession.drivers || [];
    const withBest = drivers.filter((d) => d.bestMs > 0);
    const leader = [...withBest].sort((a, b) => a.bestMs - b.bestMs)[0] || drivers[0] || null;

    // Volta ideal da sessão = melhor S1 + melhor S2 + melhor S3 entre todos
    const bestS1 = activeSession.fastestSectors?.find((s) => s.sector === 1) || null;
    const bestS2 = activeSession.fastestSectors?.find((s) => s.sector === 2) || null;
    const bestS3 = activeSession.fastestSectors?.find((s) => s.sector === 3) || null;
    const theoreticalIdealMs =
      bestS1 && bestS2 && bestS3 ? bestS1.timeMs + bestS2.timeMs + bestS3.timeMs : 0;

    // Destaques dinâmicos (se houver vehicleDynamics)
    const withDyn = drivers.filter((d) => d.dynamics && d.dynamics.samples > 0);
    const speedKing = [...drivers].filter((d) => d.maxSpeed > 0).sort((a, b) => b.maxSpeed - a.maxSpeed)[0] || null;
    const highCornerKing =
      [...withDyn].filter((d) => d.dynamics.corners.high.avgKmh > 0).sort((a, b) => b.dynamics.corners.high.avgKmh - a.dynamics.corners.high.avgKmh)[0] || null;
    const medCornerKing =
      [...withDyn].filter((d) => d.dynamics.corners.medium.avgKmh > 0).sort((a, b) => b.dynamics.corners.medium.avgKmh - a.dynamics.corners.medium.avgKmh)[0] || null;
    const throttleKing =
      [...withDyn].filter((d) => d.dynamics.fullThrottlePct > 0).sort((a, b) => b.dynamics.fullThrottlePct - a.dynamics.fullThrottlePct)[0] || null;
    const consistentKing =
      [...drivers].filter((d) => d.cleanLaps >= 3 && d.sdMs > 0).sort((a, b) => a.sdMs - b.sdMs)[0] || null;
    const gainerKing =
      [...drivers].filter((d) => d.gained > 0).sort((a, b) => b.gained - a.gained)[0] || null;

    // Médias dos setores S1, S2, S3 com carga de pedal (do líder ou média dos que possuem timingSectors)
    const sectorLoadAvg = [1, 2, 3].map((secNum) => {
      const key = `s${secNum}`;
      const entries = withDyn.map((d) => d.dynamics.sectors[key]).filter(Boolean);
      if (entries.length === 0) return null;
      const n = entries.length;
      return {
        avgKmh: entries.reduce((s, x) => s + x.avgKmh, 0) / n,
        maxKmh: Math.max(...entries.map((x) => x.maxKmh)),
        throttlePct: entries.reduce((s, x) => s + x.throttlePct, 0) / n,
        brakePct: entries.reduce((s, x) => s + x.brakePct, 0) / n,
        avgLatG: entries.reduce((s, x) => s + x.avgLatG, 0) / n,
      };
    });

    const latestCond =
      activeSession.conditions && activeSession.conditions.length > 0
        ? activeSession.conditions[activeSession.conditions.length - 1]
        : null;

    return {
      leader,
      bestS1,
      bestS2,
      bestS3,
      theoreticalIdealMs,
      speedKing,
      highCornerKing,
      medCornerKing,
      throttleKing,
      consistentKing,
      gainerKing,
      sectorLoadAvg,
      latestCond,
      hasDynamics: withDyn.length > 0,
    };
  }, [activeSession]);

  // Pilotos ordenados na tabela de Dinâmica
  const sortedDrivers = useMemo(() => {
    if (!activeSession?.drivers) return [];
    const list = [...activeSession.drivers];
    list.sort((a, b) => {
      if (driverSort === 'best') {
        if (a.bestMs > 0 && b.bestMs > 0) return a.bestMs - b.bestMs;
        return a.bestMs > 0 ? -1 : 1;
      }
      if (driverSort === 'ideal') {
        const iA = a.bestSectors[0] > 0 && a.bestSectors[1] > 0 && a.bestSectors[2] > 0 ? a.bestSectors[0] + a.bestSectors[1] + a.bestSectors[2] : 9e9;
        const iB = b.bestSectors[0] > 0 && b.bestSectors[1] > 0 && b.bestSectors[2] > 0 ? b.bestSectors[0] + b.bestSectors[1] + b.bestSectors[2] : 9e9;
        return iA - iB;
      }
      if (driverSort === 'speed') return (b.maxSpeed || 0) - (a.maxSpeed || 0);
      if (driverSort === 'highCorner') return (b.dynamics?.corners.high.avgKmh || 0) - (a.dynamics?.corners.high.avgKmh || 0);
      if (driverSort === 'throttle') return (b.dynamics?.fullThrottlePct || 0) - (a.dynamics?.fullThrottlePct || 0);
      if (driverSort === 'score') return (b.score ?? -1) - (a.score ?? -1);
      return a.pos - b.pos;
    });
    return list;
  }, [activeSession, driverSort]);

  // Estado vazio se não houver nenhuma sessão no Cofre ainda
  if (allSessions.length === 0) {
    return (
      <div className="space-y-6">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer?.files?.length) handleDirectFiles(e.dataTransfer.files);
          }}
          className="border-y border-white/[0.08] py-12 px-6 text-center space-y-5"
        >
          <div className="w-11 h-11 mx-auto border border-white/[0.12] flex items-center justify-center text-[#e10600]">
            <Activity className="w-5 h-5" />
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500">
              Laboratório RaceReport 3.4
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
              Carregue um relatório para abrir a telemetria completa
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Arraste aqui um <strong className="text-zinc-200">racereport.txt</strong>,{' '}
              <strong className="text-zinc-200">qualyreport.txt</strong>,{' '}
              <strong className="text-zinc-200">practice.txt</strong> ou arquivo{' '}
              <strong className="text-zinc-200">.json</strong>. O sistema lê aceleração, frenagem, força G em curva,
              setores S1–S3, pneus e traduz tudo em leitura clara para público e engenheiros.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.json,.f1vault,.gz"
            onChange={(e) => {
              if (e.target.files?.length) handleDirectFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-semibold rounded-none transition-colors cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{isUploading ? uploadStatus || 'Lendo...' : 'Selecionar RaceReport / Qualy / Practice'}</span>
            </button>
          </div>

          {uploadError && <p className="text-xs text-rose-400">{uploadError}</p>}
        </div>

        <SmartImportReviewModal
          isOpen={reviewOpen}
          onClose={() => {
            setReviewOpen(false);
            setReviewCandidates([]);
          }}
          candidates={reviewCandidates}
          races={seasonRaces}
          selectedYear={selectedYear}
          onSaved={(saved) => {
            if (saved?.[0]?.key) setActiveKey(saved[0].key);
          }}
        />
      </div>
    );
  }

  const expandedDriver = activeSession.drivers.find((d) => d.idx === expandedDriverIdx) || null;
  const driverA = activeSession.drivers.find((d) => d.idx === compareAIdx) || activeSession.drivers[0];
  const driverB = activeSession.drivers.find((d) => d.idx === compareBIdx) || activeSession.drivers[1] || activeSession.drivers[0];
  const duelVerdict = buildDuelVerdict(driverA, driverB);

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.json,.f1vault,.gz"
        onChange={(e) => {
          if (e.target.files?.length) handleDirectFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* BARRA DE SELEÇÃO DE SESSÃO & METADADOS LINEARES */}
      <div className="border-y border-white/[0.07] py-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            {!compactHeader && (
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-500">
                RaceReport Deep Telemetry <span className="text-zinc-700 mx-1.5">·</span> Leitura Pública &amp; Engenharia
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-lg">{activeSession.flagEmoji}</span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white uppercase tracking-tight">
                {activeSession.gpName}
              </h2>
              <span className="text-xs font-mono text-[#e10600] uppercase font-semibold">
                {SLOT_LABELS[activeSession.slot] || activeSession.sessionName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums">
              <span>{activeSession.circuitName}</span>
              <span className="text-zinc-700">·</span>
              <span>{(activeSession.trackLengthM / 1000).toFixed(3)} km</span>
              <span className="text-zinc-700">·</span>
              <span>{activeSession.drivers.length} pilotos</span>
              <span className="text-zinc-700">·</span>
              <span>{activeSession.laps.length} voltas registradas</span>
              {sessionMetrics?.latestCond && (
                <>
                  <span className="text-zinc-700">·</span>
                  <span>Pista {sessionMetrics.latestCond.road.toFixed(1)}°C</span>
                  <span className="text-zinc-700">·</span>
                  <span>Ar {sessionMetrics.latestCond.amb.toFixed(1)}°C</span>
                  <span className="text-zinc-700">·</span>
                  <span>Aderência {(sessionMetrics.latestCond.grip * 100).toFixed(0)}%</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <select
              value={activeSession.key}
              onChange={(e) => setActiveKey(e.target.value)}
              className="bg-[#050506] border border-white/[0.14] hover:border-white/30 rounded-none px-3 py-2 text-xs text-white font-mono focus:outline-none cursor-pointer max-w-[290px]"
            >
              {allSessions.map((s) => (
                <option key={s.key} value={s.key} className="bg-[#050506] text-white">
                  {s.year} · R{s.gpId} {s.gpName.replace('GP da ', '').replace('GP do ', '').replace('GP de ', '')} · {SLOT_LABELS[s.slot] || s.sessionName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/[0.14] hover:border-[#e10600]/60 text-xs font-medium text-zinc-200 hover:text-white rounded-none transition-colors cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5 text-[#e10600]" />
              <span>{isUploading ? 'Lendo...' : 'Importar Relatório'}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (confirmDeleteKey !== activeSession.key) {
                  setConfirmDeleteKey(activeSession.key);
                  return;
                }
                await deleteCompactSession(activeSession.year, activeSession.gpId, activeSession.slot);
                setConfirmDeleteKey(null);
                setActiveKey(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 border text-xs font-medium rounded-none transition-colors cursor-pointer ${
                confirmDeleteKey === activeSession.key
                  ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                  : 'border-white/[0.12] text-zinc-400 hover:text-rose-400 hover:border-rose-500/40'
              }`}
              title="Excluir esta sessão salva"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{confirmDeleteKey === activeSession.key ? 'Confirmar' : 'Excluir'}</span>
            </button>
          </div>
        </div>

        {/* SUB-NAVEGAÇÃO DO LABORATÓRIO */}
        <div className="pt-2 border-t border-white/[0.05] flex items-center gap-6 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'Raio-X do Público' },
            { id: 'drivers', label: `Pilotos & Dinâmica (${activeSession.drivers.length})` },
            { id: 'compare', label: 'Comparador 1v1' },
            { id: 'teams', label: `Equipes & Pneus (${activeSession.teams.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`relative pb-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                subTab === t.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {t.label}
              {subTab === t.id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600]" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SUB-ABA 1: RAIO-X DO PÚBLICO (VISÃO GERAL INTELIGENTE)       */}
      {/* ============================================================ */}
      {subTab === 'overview' && (
        <div className="space-y-8">
          {/* LINHA DE BENCHMARKS PRINCIPAIS (OPEN HAIRLINE GRID) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-white/[0.07] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
            {/* 1. Volta Mais Rápida */}
            <div className="py-4 sm:pr-5 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500">
                Volta Mais Rápida Real
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white">
                {activeSession.fastestLap.timeMs > 0 ? activeSession.fastestLap.timeFormatted : 'Sem volta'}
              </div>
              <div className="text-xs text-zinc-400">
                <strong className="text-white">{activeSession.fastestLap.driver}</strong>
                <span className="mx-1.5 text-zinc-700">·</span>
                <span className="font-mono">{activeSession.fastestLap.team}</span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
                {activeSession.fastestLap.timeMs > 0
                  ? `Cravada na volta ${activeSession.fastestLap.lap || 1} — a referência oficial desta sessão.`
                  : 'Sessão encerrada antes da conclusão de uma volta cronometrada.'}
              </p>
            </div>

            {/* 2. Volta Ideal Teórica */}
            <div className="py-4 sm:px-5 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500">
                Volta Perfeita (S1+S2+S3)
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-fuchsia-400">
                {sessionMetrics.theoreticalIdealMs > 0 ? formatMs(sessionMetrics.theoreticalIdealMs) : 'N/D'}
              </div>
              <div className="text-xs text-zinc-400 font-mono tabular-nums">
                {sessionMetrics.theoreticalIdealMs > 0 && activeSession.fastestLap.timeMs > 0
                  ? `-${((activeSession.fastestLap.timeMs - sessionMetrics.theoreticalIdealMs) / 1000).toFixed(3)}s abaixo da melhor volta`
                  : 'Soma dos 3 setores recordes'}
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
                Quanto tempo sobraria na pista se o carro perfeito juntasse os 3 melhores setores da sessão em uma única volta.
              </p>
            </div>

            {/* 3. Rei da Reta / Top Speed */}
            <div className="py-4 sm:px-5 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500">
                Velocidade Máxima (Speed Trap)
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white">
                {sessionMetrics.speedKing ? `${sessionMetrics.speedKing.maxSpeed.toFixed(1)} km/h` : 'N/D'}
              </div>
              <div className="text-xs text-zinc-400">
                {sessionMetrics.speedKing ? (
                  <>
                    <strong className="text-white">{sessionMetrics.speedKing.name}</strong>
                    <span className="mx-1.5 text-zinc-700">·</span>
                    <span>{sessionMetrics.speedKing.team}</span>
                  </>
                ) : (
                  'Sem leitura de radar'
                )}
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
                {sessionMetrics.speedKing?.dynamics?.straightLineAvgKmh > 0
                  ? `Média de ${sessionMetrics.speedKing.dynamics.straightLineAvgKmh.toFixed(1)} km/h nas retas (menor arrasto ou vácuo).`
                  : 'Indica eficiência de motor, DRS e menos arrasto aerodinâmico.'}
              </p>
            </div>

            {/* 4. Curvas de Alta / Pressão Aerodinâmica */}
            <div className="py-4 sm:pl-5 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-500">
                Rei das Curvas de Alta (180+ km/h)
              </div>
              <div className="font-mono tabular-nums text-2xl font-bold text-emerald-400">
                {sessionMetrics.highCornerKing
                  ? `${sessionMetrics.highCornerKing.dynamics.corners.high.avgKmh.toFixed(1)} km/h`
                  : 'N/D'}
              </div>
              <div className="text-xs text-zinc-400 font-mono tabular-nums">
                {sessionMetrics.highCornerKing ? (
                  <>
                    <strong className="text-white font-sans">{sessionMetrics.highCornerKing.name}</strong>
                    <span className="mx-1.5 text-zinc-700">·</span>
                    <span>{sessionMetrics.highCornerKing.dynamics.corners.high.avgLatG.toFixed(2)}G lateral</span>
                  </>
                ) : (
                  'Telemetria de curva indisponível'
                )}
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
                Mede quanta pressão aerodinâmica o carro gera em alta velocidade para contornar curvas rápidas sem tirar o pé.
              </p>
            </div>
          </div>

          {/* ONDE A VOLTA É GANHA: SETORES S1 · S2 · S3 + TELEMETRIA DE PEDAL */}
          {(sessionMetrics.bestS1 || sessionMetrics.sectorLoadAvg.some(Boolean)) && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                    Anatomia da Pista · Setor 1, Setor 2 e Setor 3
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Onde o carro exige motor (pé embaixo), freada forte ou aderência lateral em cada trecho da pista.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 border-y border-white/[0.07] divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
                {[1, 2, 3].map((secNum, idx) => {
                  const rec = [sessionMetrics.bestS1, sessionMetrics.bestS2, sessionMetrics.bestS3][idx];
                  const load = sessionMetrics.sectorLoadAvg[idx];
                  const profileLabel = !load
                    ? 'Leitura cronometrada'
                    : load.throttlePct >= 82
                    ? 'Trecho de potência · pé cravado'
                    : load.brakePct >= 10
                    ? 'Trecho de frenagem e tração'
                    : 'Trecho misto · curvas e aceleração';

                  return (
                    <div key={secNum} className="py-5 md:px-6 first:md:pl-0 last:md:pr-0 space-y-4">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-mono font-bold text-[#e10600] uppercase">
                          Setor 0{secNum}
                        </span>
                        <span className="text-[11px] text-zinc-500">{profileLabel}</span>
                      </div>

                      <div className="flex items-baseline justify-between">
                        <div>
                          <div className="font-mono tabular-nums text-2xl font-bold text-white">
                            {rec ? rec.timeFormatted : load ? `${load.avgKmh.toFixed(1)} km/h` : '—'}
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5">
                            {rec ? (
                              <>
                                Recorde: <strong className="text-fuchsia-400">{rec.driver}</strong>{' '}
                                <span className="font-mono text-zinc-500">(V{rec.lap})</span>
                              </>
                            ) : (
                              'Média dos carros com telemetria'
                            )}
                          </div>
                        </div>
                        {load && (
                          <div className="text-right font-mono tabular-nums">
                            <div className="text-xs text-zinc-200">{load.maxKmh.toFixed(0)} km/h</div>
                            <div className="text-[10px] text-zinc-500">Máxima no setor</div>
                          </div>
                        )}
                      </div>

                      {load && (
                        <div className="space-y-2.5 pt-2 border-t border-white/[0.05] text-[11px] font-mono tabular-nums">
                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-zinc-400">Acelerador médio</span>
                              <span className="text-emerald-400 font-semibold">{load.throttlePct.toFixed(1)}%</span>
                            </div>
                            <div className="h-[3px] w-full bg-white/[0.05]">
                              <div
                                className="h-full bg-emerald-400"
                                style={{ width: `${Math.min(100, load.throttlePct)}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-zinc-400">Uso de freio</span>
                              <span className="text-[#e10600] font-semibold">{load.brakePct.toFixed(1)}%</span>
                            </div>
                            <div className="h-[3px] w-full bg-white/[0.05]">
                              <div
                                className="h-full bg-[#e10600]"
                                style={{ width: `${Math.min(100, load.brakePct * 3)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex justify-between text-zinc-500 pt-0.5">
                            <span>Vel. média: {load.avgKmh.toFixed(1)} km/h</span>
                            <span>Força G lateral: {load.avgLatG.toFixed(2)}G</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* HISTÓRICO DE CLIMA / ADERÊNCIA + DESTAQUES PARA O PÚBLICO */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Insights & Destaques */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                O que a Telemetria Revela
              </h3>

              <div className="divide-y divide-white/[0.06] border-y border-white/[0.07]">
                {sessionMetrics.throttleKing && (
                  <div className="py-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-white">
                        Maior Tempo de Pé Cravado — {sessionMetrics.throttleKing.name}
                      </div>
                      <p className="text-xs text-zinc-400">
                        Passou <strong className="text-zinc-200">{sessionMetrics.throttleKing.dynamics.fullThrottlePct.toFixed(1)}%</strong> da sessão com acelerador a 100%, com média de{' '}
                        {sessionMetrics.throttleKing.dynamics.fullThrottleAvgKmh.toFixed(1)} km/h nessa condição.
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-emerald-400 shrink-0">
                      {sessionMetrics.throttleKing.dynamics.fullThrottlePct.toFixed(1)}%
                    </span>
                  </div>
                )}

                {sessionMetrics.consistentKing && (
                  <div className="py-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-white">
                        Piloto Mais Consistente — {sessionMetrics.consistentKing.name}
                      </div>
                      <p className="text-xs text-zinc-400">
                        Menor variação entre voltas limpas ({sessionMetrics.consistentKing.cleanLaps} voltas válidas com desvio de apenas{' '}
                        <strong className="text-zinc-200">±{(sessionMetrics.consistentKing.sdMs / 1000).toFixed(3)}s</strong>).
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-zinc-200 shrink-0">
                      ±{(sessionMetrics.consistentKing.sdMs / 1000).toFixed(3)}s
                    </span>
                  </div>
                )}

                {sessionMetrics.gainerKing && (
                  <div className="py-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-white">
                        Maior Escalada do Grid — {sessionMetrics.gainerKing.name}
                      </div>
                      <p className="text-xs text-zinc-400">
                        Largou em P{sessionMetrics.gainerKing.grid} e recebeu a bandeirada em P{sessionMetrics.gainerKing.pos}, ganhando{' '}
                        <strong className="text-emerald-400">+{sessionMetrics.gainerKing.gained} posições</strong>.
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-emerald-400 shrink-0">
                      +{sessionMetrics.gainerKing.gained} pos
                    </span>
                  </div>
                )}

                {(activeSession.structuredInsights || []).slice(0, 5).map((ins, i) => (
                  <div key={i} className="py-3 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                        {ins.title}
                      </span>
                      <p className="text-zinc-300">{ins.detail}</p>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-600 uppercase shrink-0">
                      {ins.confidence}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Evolução da Pista / Clima + Prêmios */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                  Condições da Pista ({activeSession.stats?.conditionsOriginal || activeSession.conditions.length} amostras)
                </h3>

                {activeSession.conditions.length > 0 ? (
                  <div className="border-y border-white/[0.07] py-4 space-y-3">
                    <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase">Asfalto</div>
                        <div className="text-base font-bold text-white">
                          {sessionMetrics.latestCond.road.toFixed(1)}°C
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase">Ambiente</div>
                        <div className="text-base font-bold text-zinc-200">
                          {sessionMetrics.latestCond.amb.toFixed(1)}°C
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase">Aderência</div>
                        <div className="text-base font-bold text-emerald-400">
                          {(sessionMetrics.latestCond.grip * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    {activeSession.conditions.length > 2 && (
                      <div className="h-24 w-full pt-2">
                        <svg viewBox="0 0 400 70" className="w-full h-full overflow-visible">
                          {(() => {
                            const conds = activeSession.conditions;
                            const minR = Math.min(...conds.map((c) => c.road));
                            const maxR = Math.max(...conds.map((c) => c.road), minR + 1);
                            const pts = conds
                              .map((c, idx) => {
                                const x = (idx / (conds.length - 1)) * 400;
                                const y = 60 - ((c.road - minR) / (maxR - minR)) * 50;
                                return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                              })
                              .join(' ');
                            return (
                              <>
                                <path d={pts} fill="none" stroke="#e10600" strokeWidth="1.5" />
                                <text x="0" y="10" fill="#71717a" fontSize="9" fontFamily="monospace">
                                  Temp. Pista ({minR.toFixed(1)}°C → {maxR.toFixed(1)}°C)
                                </text>
                              </>
                            );
                          })()}
                        </svg>
                      </div>
                    )}

                    <p className="text-[11px] text-zinc-500 leading-relaxed">
                      {sessionMetrics.latestCond.rain > 0
                        ? `Chuva detectada (${(sessionMetrics.latestCond.rain * 100).toFixed(0)}%) — pneus intermediários/chuva favorecidos.`
                        : sessionMetrics.latestCond.road < 22
                        ? `Asfalto frio (${sessionMetrics.latestCond.road.toFixed(1)}°C): os pneus demoram mais para atingir a janela ideal de temperatura.`
                        : `Pista seca com ${(sessionMetrics.latestCond.grip * 100).toFixed(0)}% de aderência e temperatura estável.`}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 border-y border-white/[0.07] py-4">
                    Sem histórico climático registrado nesta sessão.
                  </p>
                )}
              </div>

              {activeSession.awards?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                    Conquistas da Sessão
                  </h3>
                  <div className="divide-y divide-white/[0.06] border-y border-white/[0.07]">
                    {activeSession.awards.map((aw, idx) => (
                      <div key={idx} className="py-3 space-y-0.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">{aw.title}</span>
                          <span className="font-mono text-[#e10600]">{aw.driver || '—'}</span>
                        </div>
                        <p className="text-[11px] text-zinc-500">{aw.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SUB-ABA 2: PILOTOS & DINÂMICA + RAIO-X EXPANSÍVEL            */}
      {/* ============================================================ */}
      {subTab === 'drivers' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              Clique em qualquer piloto na tabela para abrir o <strong className="text-white">Raio-X Individual</strong> com telemetria de setores, curvas, freio/acelerador e volta a volta.
            </p>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Ordenar:</span>
              <select
                value={driverSort}
                onChange={(e) => setDriverSort(e.target.value)}
                className="bg-[#050506] border border-white/[0.12] rounded-none px-2.5 py-1 text-xs text-white font-mono focus:outline-none cursor-pointer"
              >
                <option value="pos">Classificação</option>
                <option value="best">Melhor Volta</option>
                <option value="ideal">Volta Ideal (S1+S2+S3)</option>
                <option value="speed">Top Speed (km/h)</option>
                <option value="highCorner">Curvas de Alta (180+)</option>
                <option value="throttle">% Pé Embaixo</option>
                <option value="score">Score RaceReport</option>
              </select>
            </div>
          </div>

          <div className="border-y border-white/[0.07] overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-3 text-center">Pos</th>
                  <th className="py-3 px-3">Piloto / Equipe</th>
                  <th className="py-3 px-3 text-right">Melhor</th>
                  <th className="py-3 px-3 text-right">Ideal S1-3</th>
                  <th className="py-3 px-3 text-right">S1</th>
                  <th className="py-3 px-3 text-right">S2</th>
                  <th className="py-3 px-3 text-right">S3</th>
                  <th className="py-3 px-3 text-right">Top km/h</th>
                  <th className="py-3 px-3 text-right">Pé 100%</th>
                  <th className="py-3 px-3 text-right">Alta km/h·G</th>
                  <th className="py-3 px-3 text-right">Pneu °C</th>
                  <th className="py-3 px-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {sortedDrivers.map((d) => {
                  const isExp = expandedDriverIdx === d.idx;
                  const idealMs =
                    d.bestSectors[0] > 0 && d.bestSectors[1] > 0 && d.bestSectors[2] > 0
                      ? d.bestSectors[0] + d.bestSectors[1] + d.bestSectors[2]
                      : 0;
                  const isBestLap = activeSession.fastestLap.timeMs > 0 && d.bestMs === activeSession.fastestLap.timeMs;
                  const isBestS1 = sessionMetrics.bestS1 && d.bestSectors[0] === sessionMetrics.bestS1.timeMs;
                  const isBestS2 = sessionMetrics.bestS2 && d.bestSectors[1] === sessionMetrics.bestS2.timeMs;
                  const isBestS3 = sessionMetrics.bestS3 && d.bestSectors[2] === sessionMetrics.bestS3.timeMs;

                  return (
                    <tr
                      key={d.idx}
                      onClick={() => setExpandedDriverIdx(isExp ? null : d.idx)}
                      className={`transition-colors cursor-pointer ${
                        isExp ? 'bg-white/[0.05]' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-zinc-300">
                        {d.bestMs > 0 || activeSession.category === 'RACE' ? `P${d.pos}` : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-[175px]">
                          <span className="w-0.5 h-5 shrink-0" style={{ backgroundColor: d.teamColor }} />
                          <TeamLogo siglaOrName={d.team} className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate flex items-center gap-1.5">
                              <span>{d.name}</span>
                              {d.tyre && d.tyre !== '—' && (
                                <span
                                  className="text-[10px] font-mono"
                                  style={{ color: TYRE_BADGE_COLOR(d.tyre) }}
                                >
                                  {d.tyre}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-500 truncate">{d.team}</div>
                          </div>
                        </div>
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${isBestLap ? 'text-fuchsia-400' : 'text-white'}`}>
                        {d.bestMs > 0 ? formatMs(d.bestMs) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-300">
                        {idealMs > 0 ? formatMs(idealMs) : '—'}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${isBestS1 ? 'text-fuchsia-400 font-bold' : 'text-zinc-400'}`}>
                        {d.bestSectors[0] > 0 ? formatMs(d.bestSectors[0]) : '—'}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${isBestS2 ? 'text-fuchsia-400 font-bold' : 'text-zinc-400'}`}>
                        {d.bestSectors[1] > 0 ? formatMs(d.bestSectors[1]) : '—'}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${isBestS3 ? 'text-fuchsia-400 font-bold' : 'text-zinc-400'}`}>
                        {d.bestSectors[2] > 0 ? formatMs(d.bestSectors[2]) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-200">
                        {d.maxSpeed > 0 ? d.maxSpeed.toFixed(1) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-400">
                        {d.dynamics?.fullThrottlePct ? `${d.dynamics.fullThrottlePct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                        {d.dynamics?.corners.high.avgKmh > 0
                          ? `${d.dynamics.corners.high.avgKmh.toFixed(0)} · ${d.dynamics.corners.high.avgLatG.toFixed(2)}G`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-400">
                        {d.tyreStats?.coreTempC ? `${d.tyreStats.coreTempC.toFixed(1)}°` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-white">
                        {d.score != null ? d.score.toFixed(1) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAINEL DE RAIO-X INDIVIDUAL DO PILOTO */}
          {expandedDriver && (
            <div className="border border-white/[0.1] bg-white/[0.015] p-5 sm:p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
                <div className="flex items-center gap-3.5">
                  <span className="w-1 h-10 shrink-0" style={{ backgroundColor: expandedDriver.teamColor }} />
                  <TeamLogo siglaOrName={expandedDriver.team} className="w-8 h-8 shrink-0" />
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-500">
                      Raio-X Individual · #{expandedDriver.number} {expandedDriver.sigla}
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
                      {expandedDriver.name}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 font-mono tabular-nums text-xs">
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase">Melhor / Limpa</div>
                    <div className="text-white font-bold">
                      {expandedDriver.bestMs > 0 ? formatMs(expandedDriver.bestMs) : '—'}
                      {expandedDriver.avgCleanMs > 0 ? ` / ${formatMs(expandedDriver.avgCleanMs)}` : ''}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase">Consistência (SD)</div>
                    <div className="text-zinc-200 font-bold">
                      {expandedDriver.sdMs > 0 ? `±${(expandedDriver.sdMs / 1000).toFixed(3)}s` : 'N/A (<2 voltas)'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase">Motor / Câmbio</div>
                    <div className="text-emerald-400 font-bold">
                      {expandedDriver.engineLifeMin != null
                        ? `${(expandedDriver.engineLifeMin / 10).toFixed(0)}% vida`
                        : '100%'}
                      {expandedDriver.gearboxDmgMax ? ` · ${expandedDriver.gearboxDmgMax}% dano` : ''}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tradução em Português Claro */}
              <div className="border-l-2 border-[#e10600] pl-4 py-1 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {buildDriverNarrative(expandedDriver, sessionMetrics.leader, activeSession.fastestLap.timeMs)}
              </div>

              {/* Dinâmica de Forças G, Pedais, Curvas e Setores */}
              {expandedDriver.dynamics ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Coluna 1: Pedais & Forças G */}
                  <div className="space-y-3 border-t border-white/[0.06] pt-4">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                      Condução &amp; Forças G ({expandedDriver.dynamics.samples} amostras)
                    </div>
                    <dl className="divide-y divide-white/[0.05] text-xs font-mono tabular-nums">
                      <div className="flex justify-between py-1.5">
                        <dt className="text-zinc-500 font-sans">Pé Cravado (100%)</dt>
                        <dd className="text-emerald-400 font-bold">
                          {expandedDriver.dynamics.fullThrottlePct.toFixed(1)}% ({expandedDriver.dynamics.fullThrottleAvgKmh.toFixed(1)} km/h)
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-zinc-500 font-sans">Acelerador Médio</dt>
                        <dd className="text-zinc-200">{expandedDriver.dynamics.avgThrottlePct.toFixed(1)}%</dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-zinc-500 font-sans">Vel. Média em Retas</dt>
                        <dd className="text-white font-semibold">{expandedDriver.dynamics.straightLineAvgKmh.toFixed(1)} km/h</dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-zinc-500 font-sans">Tempo em Frenagem</dt>
                        <dd className="text-[#e10600] font-semibold">
                          {expandedDriver.dynamics.brakingPct.toFixed(1)}% (ent. {expandedDriver.dynamics.brakingAvgKmh.toFixed(0)} km/h)
                        </dd>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <dt className="text-zinc-500 font-sans">Pico Aceleração / Freada</dt>
                        <dd className="text-zinc-200">
                          {expandedDriver.dynamics.maxAccelG.toFixed(2)}G / -{expandedDriver.dynamics.maxBrakeG.toFixed(2)}G
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Coluna 2: Velocidade e G Lateral por Faixa de Curva */}
                  <div className="space-y-3 border-t border-white/[0.06] pt-4">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                      Desempenho por Tipo de Curva
                    </div>
                    <div className="space-y-3 text-xs font-mono tabular-nums">
                      {[
                        { key: 'low', label: 'Baixa (35–99 km/h)', sub: 'Cotovelos e chicanes lentas' },
                        { key: 'medium', label: 'Média (100–179 km/h)', sub: 'Curvas de média velocidade' },
                        { key: 'high', label: 'Alta (180+ km/h)', sub: 'Carga aerodinâmica máxima' },
                      ].map((band) => {
                        const b = expandedDriver.dynamics.corners[band.key];
                        return (
                          <div key={band.key} className="pb-2.5 border-b border-white/[0.05] last:border-b-0">
                            <div className="flex justify-between items-baseline">
                              <span className="font-sans font-medium text-zinc-200">{band.label}</span>
                              <span className="text-white font-bold">
                                {b.avgKmh > 0 ? `${b.avgKmh.toFixed(1)} km/h` : '—'}
                              </span>
                            </div>
                            <div className="flex justify-between text-[11px] text-zinc-500 mt-0.5">
                              <span className="font-sans">{band.sub}</span>
                              <span className="text-emerald-400">
                                {b.avgLatG > 0 ? `${b.avgLatG.toFixed(2)}G lat · ${b.pctTime?.toFixed(0)}% pista` : ''}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Coluna 3: Carga Setor a Setor S1 / S2 / S3 (+ Zonas se houver) */}
                  <div className="space-y-3 border-t border-white/[0.06] pt-4">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                      Telemetria por Setor (S1 · S2 · S3)
                    </div>
                    <div className="space-y-3 text-xs font-mono tabular-nums">
                      {['s1', 's2', 's3'].map((sk, si) => {
                        const st = expandedDriver.dynamics.sectors[sk];
                        if (!st) return null;
                        return (
                          <div key={sk} className="space-y-1 pb-2 border-b border-white/[0.05] last:border-b-0">
                            <div className="flex justify-between">
                              <span className="text-white font-bold">S0{si + 1}</span>
                              <span className="text-zinc-300">
                                Méd {st.avgKmh.toFixed(1)} · Máx {st.maxKmh.toFixed(0)} km/h
                              </span>
                            </div>
                            <div className="flex justify-between text-[11px] text-zinc-500">
                              <span className="text-emerald-400">Acel {st.throttlePct.toFixed(1)}%</span>
                              <span className="text-[#e10600]">Freio {st.brakePct.toFixed(1)}%</span>
                              <span>{st.avgLatG.toFixed(2)}G</span>
                            </div>
                          </div>
                        );
                      })}

                      {expandedDriver.dynamics.trackZones?.length > 0 && (
                        <div className="pt-1">
                          <div className="text-[10px] text-zinc-500 uppercase mb-1.5">Curvas / Zonas Nomeadas</div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                            {expandedDriver.dynamics.trackZones.slice(0, 6).map((z) => (
                              <span key={z.name} className="text-zinc-300">
                                <strong className="text-white">{z.name}</strong>: {z.avgKmh} km/h ({z.avgLatG}G)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  Este arquivo não incluiu telemetria de pedais/força G em alta frequência para este piloto.
                </p>
              )}

              {/* Tabela Volta-a-Volta do Piloto */}
              {(() => {
                const rawLaps = lapsByDriver.get(expandedDriver.idx) || [];
                if (rawLaps.length === 0) return null;
                const filteredLaps = rawLaps.filter((l) => {
                  if (lapFilter === 'clean') return l.isClean;
                  if (lapFilter === 'issues') return !l.isClean || l.cuts > 0 || l.isIn || l.isOut;
                  return true;
                });
                return (
                  <div className="space-y-3 pt-3 border-t border-white/[0.07]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-semibold">
                        Histórico Volta a Volta ({rawLaps.length})
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        {[
                          { id: 'all', label: `Todas (${rawLaps.length})` },
                          { id: 'clean', label: 'Apenas Limpas' },
                          { id: 'issues', label: 'Pit / Cortes / Tráfego' },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setLapFilter(f.id)}
                            className={`cursor-pointer ${
                              lapFilter === f.id ? 'text-[#e10600] font-semibold' : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto custom-scrollbar border-y border-white/[0.06]">
                      <table className="w-full text-left text-xs font-mono tabular-nums">
                        <thead>
                          <tr className="border-b border-white/[0.06] text-[10px] text-zinc-500 uppercase">
                            <th className="py-2 px-3">V</th>
                            <th className="py-2 px-3">Tempo</th>
                            <th className="py-2 px-3">S1</th>
                            <th className="py-2 px-3">S2</th>
                            <th className="py-2 px-3">S3</th>
                            <th className="py-2 px-3">Pneu</th>
                            <th className="py-2 px-3 text-right">Top km/h</th>
                            <th className="py-2 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04]">
                          {filteredLaps.map((l) => (
                            <tr key={`${l.lapNum}-${l.timeMs}`} className="hover:bg-white/[0.025]">
                              <td className="py-1.5 px-3 text-zinc-400">L{l.lapNum}</td>
                              <td className={`py-1.5 px-3 font-semibold ${l.isBest ? 'text-fuchsia-400' : 'text-white'}`}>
                                {formatMs(l.timeMs)}
                              </td>
                              <td className="py-1.5 px-3 text-zinc-400">{formatMs(l.s1)}</td>
                              <td className="py-1.5 px-3 text-zinc-400">{formatMs(l.s2)}</td>
                              <td className="py-1.5 px-3 text-zinc-400">{formatMs(l.s3)}</td>
                              <td className="py-1.5 px-3" style={{ color: TYRE_BADGE_COLOR(l.tyre) }}>
                                {l.tyre}
                              </td>
                              <td className="py-1.5 px-3 text-right text-zinc-300">
                                {l.topSpeed > 0 ? l.topSpeed : '—'}
                              </td>
                              <td className="py-1.5 px-3 text-right">
                                {l.isIn ? (
                                  <span className="text-amber-400">PIT IN</span>
                                ) : l.isOut ? (
                                  <span className="text-amber-400">OUT</span>
                                ) : l.cuts > 0 ? (
                                  <span className="text-rose-400">CORTE ({l.cuts})</span>
                                ) : l.isClean ? (
                                  <span className="text-emerald-400">LIMPA</span>
                                ) : (
                                  <span className="text-zinc-500">FORA RITMO</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SUB-ABA 3: COMPARADOR DIRETO 1v1                             */}
      {/* ============================================================ */}
      {subTab === 'compare' && driverA && driverB && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4 border-y border-white/[0.07] py-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                Piloto A (Referência)
              </label>
              <select
                value={driverA.idx}
                onChange={(e) => setCompareAIdx(Number(e.target.value))}
                className="w-full bg-[#050506] border border-white/[0.14] rounded-none px-3 py-2 text-xs text-white font-semibold focus:outline-none cursor-pointer"
              >
                {activeSession.drivers.map((d) => (
                  <option key={d.idx} value={d.idx} className="bg-[#050506] text-white">
                    P{d.pos} · {d.name} ({d.team}) {d.bestMs > 0 ? `— ${formatMs(d.bestMs)}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setCompareAIdx(driverB.idx);
                setCompareBIdx(driverA.idx);
              }}
              className="p-2.5 border border-white/[0.1] hover:border-white/30 text-zinc-400 hover:text-white self-end cursor-pointer mx-auto"
              title="Inverter pilotos"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                Piloto B (Desafiante)
              </label>
              <select
                value={driverB.idx}
                onChange={(e) => setCompareBIdx(Number(e.target.value))}
                className="w-full bg-[#050506] border border-white/[0.14] rounded-none px-3 py-2 text-xs text-white font-semibold focus:outline-none cursor-pointer"
              >
                {activeSession.drivers.map((d) => (
                  <option key={d.idx} value={d.idx} className="bg-[#050506] text-white">
                    P{d.pos} · {d.name} ({d.team}) {d.bestMs > 0 ? `— ${formatMs(d.bestMs)}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {duelVerdict && (
            <div className="border-l-2 border-[#e10600] pl-4 py-1 text-xs sm:text-sm text-zinc-200 leading-relaxed">
              {duelVerdict}
            </div>
          )}

          {/* TABELA DE DELTA HEAD-TO-HEAD */}
          <div className="divide-y divide-white/[0.06] border-y border-white/[0.07]">
            {[
              {
                label: 'Melhor Volta',
                valA: driverA.bestMs > 0 ? formatMs(driverA.bestMs) : '—',
                valB: driverB.bestMs > 0 ? formatMs(driverB.bestMs) : '—',
                delta: driverA.bestMs > 0 && driverB.bestMs > 0 ? (driverA.bestMs - driverB.bestMs) / 1000 : null,
                lowerBetter: true,
                unit: 's',
              },
              {
                label: 'Setor 1 (S1)',
                valA: driverA.bestSectors[0] > 0 ? formatMs(driverA.bestSectors[0]) : '—',
                valB: driverB.bestSectors[0] > 0 ? formatMs(driverB.bestSectors[0]) : '—',
                delta: driverA.bestSectors[0] > 0 && driverB.bestSectors[0] > 0 ? (driverA.bestSectors[0] - driverB.bestSectors[0]) / 1000 : null,
                lowerBetter: true,
                unit: 's',
              },
              {
                label: 'Setor 2 (S2)',
                valA: driverA.bestSectors[1] > 0 ? formatMs(driverA.bestSectors[1]) : '—',
                valB: driverB.bestSectors[1] > 0 ? formatMs(driverB.bestSectors[1]) : '—',
                delta: driverA.bestSectors[1] > 0 && driverB.bestSectors[1] > 0 ? (driverA.bestSectors[1] - driverB.bestSectors[1]) / 1000 : null,
                lowerBetter: true,
                unit: 's',
              },
              {
                label: 'Setor 3 (S3)',
                valA: driverA.bestSectors[2] > 0 ? formatMs(driverA.bestSectors[2]) : '—',
                valB: driverB.bestSectors[2] > 0 ? formatMs(driverB.bestSectors[2]) : '—',
                delta: driverA.bestSectors[2] > 0 && driverB.bestSectors[2] > 0 ? (driverA.bestSectors[2] - driverB.bestSectors[2]) / 1000 : null,
                lowerBetter: true,
                unit: 's',
              },
              {
                label: 'Velocidade Máxima',
                valA: driverA.maxSpeed > 0 ? `${driverA.maxSpeed.toFixed(1)} km/h` : '—',
                valB: driverB.maxSpeed > 0 ? `${driverB.maxSpeed.toFixed(1)} km/h` : '—',
                delta: driverA.maxSpeed > 0 && driverB.maxSpeed > 0 ? driverA.maxSpeed - driverB.maxSpeed : null,
                lowerBetter: false,
                unit: ' km/h',
              },
              {
                label: 'Média em Reta',
                valA: driverA.dynamics?.straightLineAvgKmh ? `${driverA.dynamics.straightLineAvgKmh.toFixed(1)} km/h` : '—',
                valB: driverB.dynamics?.straightLineAvgKmh ? `${driverB.dynamics.straightLineAvgKmh.toFixed(1)} km/h` : '—',
                delta:
                  driverA.dynamics?.straightLineAvgKmh && driverB.dynamics?.straightLineAvgKmh
                    ? driverA.dynamics.straightLineAvgKmh - driverB.dynamics.straightLineAvgKmh
                    : null,
                lowerBetter: false,
                unit: ' km/h',
              },
              {
                label: 'Curvas de Alta (180+ km/h)',
                valA: driverA.dynamics?.corners.high.avgKmh
                  ? `${driverA.dynamics.corners.high.avgKmh.toFixed(1)} km/h · ${driverA.dynamics.corners.high.avgLatG.toFixed(2)}G`
                  : '—',
                valB: driverB.dynamics?.corners.high.avgKmh
                  ? `${driverB.dynamics.corners.high.avgKmh.toFixed(1)} km/h · ${driverB.dynamics.corners.high.avgLatG.toFixed(2)}G`
                  : '—',
                delta:
                  driverA.dynamics?.corners.high.avgKmh && driverB.dynamics?.corners.high.avgKmh
                    ? driverA.dynamics.corners.high.avgKmh - driverB.dynamics.corners.high.avgKmh
                    : null,
                lowerBetter: false,
                unit: ' km/h',
              },
              {
                label: 'Curvas Médias (100–179)',
                valA: driverA.dynamics?.corners.medium.avgKmh
                  ? `${driverA.dynamics.corners.medium.avgKmh.toFixed(1)} km/h · ${driverA.dynamics.corners.medium.avgLatG.toFixed(2)}G`
                  : '—',
                valB: driverB.dynamics?.corners.medium.avgKmh
                  ? `${driverB.dynamics.corners.medium.avgKmh.toFixed(1)} km/h · ${driverB.dynamics.corners.medium.avgLatG.toFixed(2)}G`
                  : '—',
                delta:
                  driverA.dynamics?.corners.medium.avgKmh && driverB.dynamics?.corners.medium.avgKmh
                    ? driverA.dynamics.corners.medium.avgKmh - driverB.dynamics.corners.medium.avgKmh
                    : null,
                lowerBetter: false,
                unit: ' km/h',
              },
              {
                label: 'Tempo com Pé 100%',
                valA: driverA.dynamics?.fullThrottlePct ? `${driverA.dynamics.fullThrottlePct.toFixed(1)}%` : '—',
                valB: driverB.dynamics?.fullThrottlePct ? `${driverB.dynamics.fullThrottlePct.toFixed(1)}%` : '—',
                delta:
                  driverA.dynamics?.fullThrottlePct && driverB.dynamics?.fullThrottlePct
                    ? driverA.dynamics.fullThrottlePct - driverB.dynamics.fullThrottlePct
                    : null,
                lowerBetter: false,
                unit: '%',
              },
              {
                label: 'Temp. Núcleo do Pneu',
                valA: driverA.tyreStats?.coreTempC ? `${driverA.tyreStats.coreTempC.toFixed(1)} °C` : '—',
                valB: driverB.tyreStats?.coreTempC ? `${driverB.tyreStats.coreTempC.toFixed(1)} °C` : '—',
                delta: null,
                lowerBetter: false,
                unit: '',
              },
            ].map((row) => {
              const aBetter =
                row.delta != null &&
                row.delta !== 0 &&
                (row.lowerBetter ? row.delta < 0 : row.delta > 0);
              const bBetter =
                row.delta != null &&
                row.delta !== 0 &&
                (row.lowerBetter ? row.delta > 0 : row.delta < 0);

              return (
                <div
                  key={row.label}
                  className="py-3 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-xs font-mono tabular-nums"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-zinc-400">{row.label}</span>
                    <span className={`font-bold ${aBetter ? 'text-emerald-400' : 'text-white'}`}>
                      {row.valA}
                    </span>
                  </div>

                  <div className="min-w-[110px] text-center">
                    {row.delta != null ? (
                      <span
                        className={`text-[11px] font-bold ${
                          aBetter ? 'text-emerald-400' : bBetter ? 'text-[#e10600]' : 'text-zinc-500'
                        }`}
                      >
                        {aBetter ? `${driverA.sigla} ` : bBetter ? `${driverB.sigla} ` : ''}
                        {row.delta > 0 ? '+' : ''}
                        {row.unit === 's' ? row.delta.toFixed(3) : row.delta.toFixed(1)}
                        {row.unit}
                      </span>
                    ) : (
                      <span className="text-zinc-700">·</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-bold ${bBetter ? 'text-emerald-400' : 'text-white'}`}>
                      {row.valB}
                    </span>
                    <span className="text-[11px] text-zinc-500 hidden sm:inline">{driverB.sigla}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SUB-ABA 4: EQUIPES, AERODINÂMICA & COMPOSTOS DE PNEUS        */}
      {/* ============================================================ */}
      {subTab === 'teams' && (
        <div className="space-y-8">
          {/* EQUIPES: RETA VS CURVA (DOWNFORCE VS EFICIÊNCIA) */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                Assinatura Aerodinâmica dos Carros ({activeSession.teams.length} equipes)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Compara se o carro aposta em mais asa para grudar nas curvas rápidas (180+ km/h) ou menos arrasto para voar nas retas.
              </p>
            </div>

            {activeSession.teams.length > 0 ? (
              <div className="border-y border-white/[0.07] overflow-x-auto custom-scrollbar">
                <table className="w-full text-left text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-wider text-zinc-500">
                      <th className="py-3 px-3">Equipe</th>
                      <th className="py-3 px-3 text-right">Melhor Volta</th>
                      <th className="py-3 px-3 text-right">Top Speed</th>
                      <th className="py-3 px-3 text-right">Média Reta</th>
                      <th className="py-3 px-3 text-right">Curvas Alta</th>
                      <th className="py-3 px-3 text-right">Curvas Média</th>
                      <th className="py-3 px-3 text-right">Freada / Acel</th>
                      <th className="py-3 px-3">Perfil do Carro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {[...activeSession.teams]
                      .sort((a, b) => (a.bestLapMs || 9e9) - (b.bestLapMs || 9e9))
                      .map((tm) => {
                        const highKmh = tm.dynamics?.corners.high.avgKmh || 0;
                        const strKmh = tm.dynamics?.straightLineAvgKmh || 0;
                        const charLabel =
                          highKmh >= 248 && tm.topSpeedGap > -3
                            ? 'Pacote Completo (Downforce + Reta)'
                            : highKmh >= 246
                            ? 'Alta Pressão Aerodinâmica'
                            : tm.topSpeedGap >= -1.5
                            ? 'Baixo Arrasto / Motor em Reta'
                            : 'Equilíbrio Intermediário';

                        return (
                          <tr key={tm.team} className="hover:bg-white/[0.025]">
                            <td className="py-3 px-3 font-sans">
                              <div className="flex items-center gap-2.5 min-w-[180px]">
                                <span className="w-0.5 h-5 shrink-0" style={{ backgroundColor: tm.color }} />
                                <TeamLogo siglaOrName={tm.team} className="w-4 h-4 shrink-0" />
                                <span className="font-semibold text-white">{tm.team}</span>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-bold text-white">
                              {tm.bestLapMs > 0 ? formatMs(tm.bestLapMs) : '—'}
                            </td>
                            <td className="py-3 px-3 text-right text-zinc-200">
                              {tm.maxTopSpeed > 0 ? `${tm.maxTopSpeed.toFixed(1)}` : '—'}
                            </td>
                            <td className="py-3 px-3 text-right text-zinc-300">
                              {strKmh > 0 ? `${strKmh.toFixed(1)} km/h` : '—'}
                            </td>
                            <td className="py-3 px-3 text-right text-emerald-400">
                              {highKmh > 0
                                ? `${highKmh.toFixed(0)} · ${tm.dynamics.corners.high.avgLatG.toFixed(2)}G`
                                : '—'}
                            </td>
                            <td className="py-3 px-3 text-right text-zinc-300">
                              {tm.dynamics?.corners.medium.avgKmh
                                ? `${tm.dynamics.corners.medium.avgKmh.toFixed(0)} · ${tm.dynamics.corners.medium.avgLatG.toFixed(2)}G`
                                : '—'}
                            </td>
                            <td className="py-3 px-3 text-right text-zinc-400">
                              {tm.dynamics?.accelG ? `${tm.dynamics.accelG.toFixed(2)}G` : '—'}
                            </td>
                            <td className="py-3 px-3 font-sans text-[11px] text-zinc-300">
                              {charLabel}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 border-y border-white/[0.07] py-4">
                Sessão sem etiquetas de construtor identificadas (ex.: treino privado).
              </p>
            )}
          </div>

          {/* ANÁLISE DE COMPOSTOS DE PNEUS */}
          {activeSession.compounds?.length > 0 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
                  Compostos de Pneus Utilizados ({activeSession.compounds.length})
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Diferença real de ritmo na pista entre cada composto Pirelli observado nas voltas limpas.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-y border-white/[0.07] divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
                {activeSession.compounds.map((c) => (
                  <div key={c.compound} className="py-4 md:px-5 first:md:pl-0 last:md:pr-0 space-y-2.5 text-xs font-mono tabular-nums">
                    <div className="flex items-center justify-between">
                      <span
                        className="text-base font-bold"
                        style={{ color: TYRE_BADGE_COLOR(c.compound) }}
                      >
                        Composto {c.compound}
                      </span>
                      <span className="text-zinc-400">
                        {c.cleanLapCount} voltas · {c.driverCount} pilotos
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase font-sans">Média Limpa</div>
                        <div className="text-lg font-bold text-white">{formatMs(c.averageLapMs)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-zinc-500 uppercase font-sans">Delta p/ Mais Rápido</div>
                        <div className={c.deltaToFastestAvgMs === 0 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                          {c.deltaToFastestAvgMs === 0 ? 'Mais Rápido' : `+${(c.deltaToFastestAvgMs / 1000).toFixed(3)}s`}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.05] text-[11px] text-zinc-400 flex justify-between">
                      <span className="font-sans">Melhor volta: <strong className="text-white">{c.bestDriver}</strong></span>
                      <span>{formatMs(c.bestLapMs)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {uploadError && (
        <div className="text-xs text-rose-400 border-t border-white/[0.07] pt-3">{uploadError}</div>
      )}

      <SmartImportReviewModal
        isOpen={reviewOpen}
        onClose={() => {
          setReviewOpen(false);
          setReviewCandidates([]);
        }}
        candidates={reviewCandidates}
        races={seasonRaces}
        selectedYear={selectedYear}
        onSaved={(saved) => {
          if (saved?.[0]?.key) setActiveKey(saved[0].key);
        }}
      />
    </div>
  );
}

export default DeepTelemetryLab;
