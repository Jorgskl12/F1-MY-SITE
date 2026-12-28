// src/components/TelemetryPaceModal.jsx
// Sistema Inteligente de Análise de Ritmo e Importação de Telemetria do Assetto Corsa
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Upload,
  FileCode,
  CheckCircle,
  AlertTriangle,
  Zap,
  Timer,
  Trophy,
  Activity,
  Layers,
  Gauge,
  Sliders,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Wrench,
  Sparkles,
  Download,
  Info,
  RotateCcw,
  Check,
  Search,
  Crosshair,
  BarChart3,
  Trash2
} from 'lucide-react';
import {
  analyzeAssettoCorsaTelemetry,
  saveTelemetryAnalysisToStorage,
  loadTelemetryAnalysisFromStorage,
  clearTelemetryForRace,
  homologateParsedRaceToSeason,
  purgeCorruptedTelemetryStorage,
  getDriversByFewestLaps,
  getDriversByMostLaps,
  compareTwoDrivers,
  getSessionExtremes
} from '../services/telemetryPaceAnalyzer';
import { TeamLogo } from './TeamLogo';
import { ModalPortal } from './common/ModalPortal';

export function TelemetryPaceModal({ year, race, onClose, onDataHomologated }) {
  const [activeTab, setActiveTab] = useState('pace'); // 'pace', 'potential', 'car_force', 'laps_inspector', 'stats_compare', 'sync'
  const [sessionMode, setSessionMode] = useState('race'); // 'race' or 'sprint'
  const [analysis, setAnalysis] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pastedJsonText, setPastedJsonText] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Ordenação de colunas da tabela de ritmo
  const [paceSortConfig, setPaceSortConfig] = useState({ key: 'pace', direction: 'asc' });

  // Seleção para comparador direto (Head-to-Head)
  const [compareDriverAId, setCompareDriverAId] = useState(null);
  const [compareDriverBId, setCompareDriverBId] = useState(null);

  // Filtros do inspetor de voltas
  const [selectedDriverCarId, setSelectedDriverCarId] = useState(null);
  const [lapFilter, setLapFilter] = useState('all'); // 'all', 'clean', 'pit', 'incident'

  const fileInputRef = useRef(null);

  // Carrega análise salva previamente para este GP se existir, purgando qualquer lixo corrompido
  useEffect(() => {
    if (race?.id) {
      purgeCorruptedTelemetryStorage();
      const saved = loadTelemetryAnalysisFromStorage(year, race.id, sessionMode);
      if (saved) {
        // Se contiver dados corrompidos de sessões anteriores (ex: modelo '-' ou gamer), limpa
        const isCorrupt = 
          saved.driversPace?.some((d) => d.carModel === '-' || /jorgskl/i.test(d.driverName)) ||
          saved.totalLapsRecorded === 1056;

        if (isCorrupt) {
          clearTelemetryForRace(year, race.id);
          setAnalysis(null);
        } else {
          setAnalysis(saved);
          if (saved.driversPace?.[0]) {
            setSelectedDriverCarId(saved.driversPace[0].carId);
          }
        }
      } else {
        setAnalysis(null);
      }
    }
  }, [year, race?.id, sessionMode]);

  // Inicializa pilotos para duelo analítico
  useEffect(() => {
    if (analysis?.driversPace && analysis.driversPace.length >= 2) {
      if (compareDriverAId === null) {
        setCompareDriverAId(analysis.driversPace[0].carId);
      }
      if (compareDriverBId === null) {
        // Prioriza piloto com menor número de voltas (DNF) ou P2
        const dnfOrLast = analysis.driversPace.find((d) => d.isDNF) || analysis.driversPace[1];
        setCompareDriverBId(dnfOrLast.carId);
      }
    }
  }, [analysis, compareDriverAId, compareDriverBId]);

  const processJsonData = (jsonObj) => {
    try {
      setIsProcessing(true);
      setErrorMessage('');
      setSuccessNotice('');

      const result = analyzeAssettoCorsaTelemetry(jsonObj);
      setAnalysis(result);
      if (result.driversPace?.[0]) {
        setSelectedDriverCarId(result.driversPace[0].carId);
      }

      // Salva no storage automaticamente em todas as camadas (IndexedDB + Memória + Disco)
      saveTelemetryAnalysisToStorage(year, race.id, sessionMode, result);
      
      // Auto-homologa no campeonato imediatamente para nunca sumir ao trocar de aba ou ver resultados
      homologateParsedRaceToSeason(year, race.id, result);

      setSuccessNotice(`Telemetria salva com sucesso! ${result.totalLapsRecorded} voltas computadas e integradas no campeonato.`);
      if (onDataHomologated) {
        onDataHomologated();
      }
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || 'Falha ao processar o arquivo de telemetria.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        processJsonData(parsed);
      } catch (err) {
        setErrorMessage('O arquivo selecionado não contém um formato JSON válido.');
      }
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          processJsonData(parsed);
        } catch (err) {
          setErrorMessage('O arquivo solto não contém um JSON válido.');
        }
      };
      reader.readAsText(file);
    }
  };

  const handlePasteSubmit = () => {
    if (!pastedJsonText.trim()) return;
    try {
      const parsed = JSON.parse(pastedJsonText);
      processJsonData(parsed);
      setPasteModalOpen(false);
      setPastedJsonText('');
    } catch (err) {
      setErrorMessage('O texto colado não é um JSON válido. Verifique chaves e aspas.');
    }
  };

  const handleHomologate = () => {
    if (!analysis) return;
    const ok = homologateParsedRaceToSeason(year, race.id, analysis);
    if (ok) {
      setSuccessNotice('Resultados Oficiais HOMOLOGADOS no Campeonato com Sucesso! Classificação, Grid e Estatísticas sincronizados.');
      if (onDataHomologated) onDataHomologated();
    } else {
      setErrorMessage('Não foi possível homologar os resultados no banco da temporada.');
    }
  };

  // Piloto com o ritmo limpo mais rápido da sessão
  const fastestPaceDriver = useMemo(() => {
    if (!analysis?.driversPace) return null;
    return [...analysis.driversPace]
      .filter((d) => d.hasEnoughData && d.cleanAveragePaceMs > 0)
      .sort((a, b) => a.cleanAveragePaceMs - b.cleanAveragePaceMs)[0] || null;
  }, [analysis]);

  // Lista de pilotos ordenada conforme coluna selecionada pelo usuário
  const sortedPaceDrivers = useMemo(() => {
    if (!analysis?.driversPace) return [];
    const list = [...analysis.driversPace];
    const { key, direction } = paceSortConfig;
    const factor = direction === 'asc' ? 1 : -1;

    return list.sort((a, b) => {
      if (key === 'pace') {
        if (a.cleanAveragePaceMs === 0) return 1;
        if (b.cleanAveragePaceMs === 0) return -1;
        return (a.cleanAveragePaceMs - b.cleanAveragePaceMs) * factor;
      }
      if (key === 'pos') {
        return (a.finalPosition - b.finalPosition) * factor;
      }
      if (key === 'driver') {
        return a.driverName.localeCompare(b.driverName) * factor;
      }
      if (key === 'model') {
        return a.carModel.localeCompare(b.carModel) * factor;
      }
      if (key === 'delta') {
        return (a.paceDeltaToLeaderMs - b.paceDeltaToLeaderMs) * factor;
      }
      if (key === 'cleanLaps') {
        return (a.cleanLapsCount - b.cleanLapsCount) * factor;
      }
      if (key === 'totalLaps') {
        return (a.totalLaps - b.totalLaps) * factor;
      }
      if (key === 'consistency') {
        return (a.consistencyStdDevSec - b.consistencyStdDevSec) * factor;
      }
      return 0;
    });
  }, [analysis, paceSortConfig]);

  const handleSortClick = (key) => {
    setPaceSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === 'totalLaps' || key === 'cleanLaps' ? 'desc' : 'asc' };
    });
  };

  // Extremos de desempenho e de voltas completadas
  const sessionExtremes = useMemo(() => {
    if (!analysis) return null;
    return getSessionExtremes(analysis);
  }, [analysis]);

  // Resultado de Duelo Direto (Head-to-Head)
  const headToHeadResult = useMemo(() => {
    if (!analysis?.driversPace) return null;
    const driverA = analysis.driversPace.find((d) => d.carId === compareDriverAId);
    const driverB = analysis.driversPace.find((d) => d.carId === compareDriverBId);
    if (!driverA || !driverB) return null;
    return compareTwoDrivers(driverA, driverB);
  }, [analysis, compareDriverAId, compareDriverBId]);

  // Piloto selecionado para o inspetor volta a volta
  const currentInspectorDriver = useMemo(() => {
    if (!analysis?.driversPace) return null;
    return analysis.driversPace.find((d) => d.carId === selectedDriverCarId) || analysis.driversPace[0];
  }, [analysis, selectedDriverCarId]);

  // Voltas filtradas do inspetor
  const filteredInspectorLaps = useMemo(() => {
    if (!currentInspectorDriver?.allLaps) return [];
    const laps = currentInspectorDriver.allLaps;
    if (lapFilter === 'clean') return laps.filter((l) => l.isClean);
    if (lapFilter === 'pit') return laps.filter((l) => l.classification === 'IN_LAP' || l.classification === 'OUT_LAP');
    if (lapFilter === 'incident') return laps.filter((l) => l.classification === 'INCIDENTE' || l.cuts > 0);
    return laps;
  }, [currentInspectorDriver, lapFilter]);

  return (
    <ModalPortal onClose={onClose}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden">
        <div 
          className="absolute inset-0 bg-black/75 transition-opacity" 
          onClick={onClose} 
        />
        <div 
          className="bg-[#09090b] border border-white/10 rounded-none w-full max-w-6xl max-h-[94vh] flex flex-col shadow-[0_25px_90px_rgba(0,0,0,0.95)] relative overflow-hidden font-sans ring-1 ring-white/10 animate-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Accent Bar */}
        <div className="h-px w-full bg-white/[0.07] shrink-0" />

        {/* Minimal Hairline Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-white/[0.06] bg-[#050506] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono">
              <span className="text-[#e10600] font-semibold">Etapa {race?.id}</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span>{race?.circuito}</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span>{year}</span>
              {analysis && (
                <>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span className="text-zinc-300">Telemetria verificada</span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white uppercase tracking-tight leading-tight mt-0.5 truncate">
              Análise de Ritmo · {race?.gp_nome}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {race?.is_sprint && (
              <div className="flex items-center gap-1 border border-white/[0.08] rounded-none p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSessionMode('race')}
                  className={`px-2.5 py-1 rounded-none text-[11px] font-medium transition cursor-pointer ${
                    sessionMode === 'race' ? 'bg-white/[0.1] text-white' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  GP
                </button>
                <button
                  type="button"
                  onClick={() => setSessionMode('sprint')}
                  className={`px-2.5 py-1 rounded-none text-[11px] font-medium transition cursor-pointer ${
                    sessionMode === 'sprint' ? 'bg-white/[0.1] text-white' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  Sprint
                </button>
              </div>
            )}

            {analysis && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Remover os dados de telemetria da Etapa ${race?.id} (${race?.gp_nome})? A etapa voltará ao estado inicial não homologado.`)) {
                    clearTelemetryForRace(year, race.id);
                    setAnalysis(null);
                    setSuccessNotice('Telemetria removida com sucesso deste GP.');
                  }
                }}
                className="p-2 rounded-none text-zinc-500 hover:text-rose-400 hover:bg-white/[0.04] transition cursor-pointer"
                title="Excluir Telemetria deste GP"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-500 hover:text-white hover:bg-white/[0.05] rounded-none transition cursor-pointer"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notificações de Sucesso / Erro */}
        {successNotice && (
          <div className="bg-[#131316] border-b border-white/[0.07] px-6 py-2.5 flex items-center justify-between text-xs text-zinc-300">
            <span className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              {successNotice}
            </span>
            <button onClick={() => setSuccessNotice('')} className="text-emerald-400 hover:text-white ml-2">×</button>
          </div>
        )}
        {errorMessage && (
          <div className="bg-red-950/80 border-b border-red-500/30 px-6 py-2.5 flex items-center justify-between text-xs font-mono text-red-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              {errorMessage}
            </span>
            <button onClick={() => setErrorMessage('')} className="text-red-400 hover:text-white ml-2">×</button>
          </div>
        )}

        {/* Zona de Upload Rápido quando não há dados ou para nova importação */}
        {!analysis ? (
          <div className="p-8 sm:p-12 overflow-y-auto flex flex-col items-center justify-center flex-1 text-center">
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`max-w-2xl w-full p-8 sm:p-12 rounded-none border-2 border-dashed transition-all flex flex-col items-center justify-center gap-4 ${
                isDragging 
                  ? 'border-red-500 bg-red-500/10 scale-[1.01]' 
                  : 'border-white/15 bg-[#0c0c0e] hover:border-white/30'
              }`}
            >
              <div className="w-16 h-16 rounded-none bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-400">
                <Upload className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl sm:text-2xl font-black text-white font-mono">
                  Importar Telemetria do Assetto Corsa (.json)
                </h3>
                <p className="text-sm text-zinc-400 font-mono mt-1 max-w-md">
                  Arraste e solte o arquivo JSON exportado da corrida ou selecione no computador para extrair ritmo real, voltas limpas e potencial.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white font-mono font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Selecionar Arquivo JSON</span>
                </button>

                <button
                  onClick={() => setPasteModalOpen(true)}
                  className="px-5 py-3 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 font-mono font-bold text-xs sm:text-sm border border-white/10 transition flex items-center gap-2 cursor-pointer"
                >
                  <FileCode className="w-4 h-4" />
                  <span>Colar Texto JSON</span>
                </button>
              </div>

              <div className="text-[11px] font-mono text-zinc-500 mt-2 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-zinc-400" />
                <span>Identificação automática de carros 2017 (Ferrari, Mercedes, Red Bull, Haas, Williams...)</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Flat Hairline KPI Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/[0.06] bg-[#09090b] border-b border-white/[0.06] shrink-0">
              <div className="px-5 py-3.5 min-w-0">
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">
                  Ritmo mais rápido
                </div>
                <div className="text-base font-semibold text-white font-mono tabular-nums mt-0.5 truncate">
                  {fastestPaceDriver?.cleanAveragePaceFormatted || '—'}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {fastestPaceDriver ? `${fastestPaceDriver.driverName} · ${fastestPaceDriver.teamName}` : '—'}
                </div>
              </div>

              <div className="px-5 py-3.5 min-w-0">
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">
                  Volta mais rápida
                </div>
                <div className="text-base font-semibold text-purple-300 font-mono tabular-nums mt-0.5 truncate">
                  {analysis.fastestLap?.timeFormatted || '—'}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {analysis.fastestLap?.driverName} · V{analysis.fastestLap?.lapNumber}
                </div>
              </div>

              <div className="px-5 py-3.5 min-w-0">
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">
                  Vencedor
                </div>
                <div className="text-base font-semibold text-white mt-0.5 truncate">
                  {analysis.winner?.driverName || '—'}
                </div>
                <div className="text-[11px] text-zinc-400 font-mono tabular-nums truncate">
                  {analysis.winner?.totalTimeFormatted} · {analysis.winner?.lapsCompleted}v
                </div>
              </div>

              <div className="px-5 py-3.5 flex items-center justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">
                    Voltas válidas
                  </div>
                  <div className="text-base font-semibold text-emerald-400 font-mono tabular-nums mt-0.5">
                    {analysis.totalLapsRecorded}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {analysis.eligibleDriversCount} ativos{analysis.dnfCount > 0 ? ` · ${analysis.dnfCount} DNF` : ''}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-none border border-white/[0.09] hover:border-white/[0.2] text-zinc-300 hover:text-white text-[11px] font-medium transition shrink-0 cursor-pointer"
                  title="Substituir por outro arquivo JSON"
                >
                  Trocar
                </button>
                <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
              </div>
            </div>

            {/* Sub-Aba Navigation */}
            <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-white/[0.08] bg-[#050506]/70 overflow-x-auto shrink-0 font-mono text-xs">
              <button
                onClick={() => setActiveTab('pace')}
                className={`px-3.5 py-1.5 rounded-none font-bold transition flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'pace' ? 'bg-[#e10600] text-white ' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>1. Ritmo Médio de Corrida</span>
              </button>

              <button
                onClick={() => setActiveTab('potential')}
                className={`px-3.5 py-1.5 rounded-none font-bold transition flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'potential' ? 'bg-[#e10600] text-white ' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>2. Potencial & Volta Ideal</span>
              </button>

              <button
                onClick={() => setActiveTab('car_force')}
                className={`px-3.5 py-1.5 rounded-none font-bold transition flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'car_force' ? 'bg-[#e10600] text-white ' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>3. Força do Carro vs Piloto</span>
              </button>

              <button
                onClick={() => setActiveTab('laps_inspector')}
                className={`px-3.5 py-1.5 rounded-none font-bold transition flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'laps_inspector' ? 'bg-[#e10600] text-white ' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>4. Inspetor Volta a Volta</span>
              </button>

              <button
                onClick={() => setActiveTab('stats_compare')}
                className={`px-3.5 py-1.5 rounded-none font-bold transition flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'stats_compare' ? 'bg-[#e10600] text-white ' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>5. Extremos & Comparador</span>
              </button>

              <button
                onClick={() => setActiveTab('sync')}
                className={`px-3.5 py-1.5 rounded-none font-bold transition flex items-center gap-1.5 shrink-0 ml-auto ${
                  activeTab === 'sync' ? 'bg-[#e10600] text-white ' : 'bg-white/[0.04] text-zinc-300 border border-white/[0.08] hover:bg-white/[0.08]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Homologar no GP</span>
              </button>
            </div>

            {/* Conteúdo das Abas */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* ABA 1: RITMO MÉDIO DE CORRIDA */}
              {activeTab === 'pace' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h4 className="text-base sm:text-lg font-bold font-mono text-white flex items-center gap-2">
                        <span>Classificação por Ritmo Real de Corrida (Voltas Limpas)</span>
                      </h4>
                      <p className="text-xs text-zinc-400 font-mono mt-0.5">
                        Média aritmética calculada exclusivamente sobre voltas representativas (excluindo largada, pit stops e anomalias). Clique nas colunas para ordenar.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>
                        {analysis.finishersCount} completaram
                      </span>
                      {analysis.dnfCount > 0 && (
                        <span className="flex items-center gap-1 text-rose-400">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                          {analysis.dnfCount} DNF
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden font-mono text-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold text-zinc-400 select-none">
                            <th 
                              onClick={() => handleSortClick('pos')} 
                              className="p-3 text-center w-12 cursor-pointer hover:text-white transition"
                              title="Ordenar por Posição Final na Prova"
                            >
                              Pos {paceSortConfig.key === 'pos' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th 
                              onClick={() => handleSortClick('driver')} 
                              className="p-3 cursor-pointer hover:text-white transition"
                            >
                              Piloto & Equipe {paceSortConfig.key === 'driver' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th 
                              onClick={() => handleSortClick('model')} 
                              className="p-3 text-center cursor-pointer hover:text-white transition"
                            >
                              Modelo Carro {paceSortConfig.key === 'model' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th 
                              onClick={() => handleSortClick('pace')} 
                              className="p-3 text-right cursor-pointer hover:text-white transition"
                              title="Ordenar por Ritmo Médio Limpo"
                            >
                              Ritmo Médio Limpo {paceSortConfig.key === 'pace' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th 
                              onClick={() => handleSortClick('delta')} 
                              className="p-3 text-right cursor-pointer hover:text-white transition"
                            >
                              Diferença p/ Líder {paceSortConfig.key === 'delta' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th 
                              onClick={() => handleSortClick('totalLaps')} 
                              className="p-3 text-center cursor-pointer hover:text-white transition"
                              title="Ordenar por Voltas Completadas (Maior ou Menor)"
                            >
                              Voltas (Limpas / Totais) {paceSortConfig.key === 'totalLaps' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th 
                              onClick={() => handleSortClick('consistency')} 
                              className="p-3 text-center cursor-pointer hover:text-white transition"
                            >
                              Consistência (σ) {paceSortConfig.key === 'consistency' ? (paceSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                            </th>
                            <th className="p-3">Stints Utilizados</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {sortedPaceDrivers.map((d, idx) => {
                            const isReference = d.paceDeltaToLeaderMs === 0 && d.cleanAveragePaceMs > 0;
                            return (
                              <tr 
                                key={d.carId} 
                                className={`transition ${d.isDNF ? 'bg-rose-950/20 hover:bg-rose-950/30' : 'hover:bg-white/[0.03]'}`}
                              >
                                <td className="p-3 text-center">
                                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-none font-bold text-xs ${
                                    d.finalPosition === 1
                                      ? 'bg-white/[0.05] text-zinc-200 border border-white/[0.1]' 
                                      : d.finalPosition === 2
                                      ? 'bg-slate-300/20 text-zinc-200'
                                      : d.finalPosition === 3
                                      ? 'bg-amber-700/20 text-amber-500'
                                      : d.isDNF
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                      : 'text-zinc-400 bg-white/[0.04]'
                                  }`}>
                                    {d.isDNF ? 'DNF' : d.finalPosition}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="flex items-center gap-2">
                                    <TeamLogo siglaOrName={d.teamName} className="w-5 h-5 shrink-0" />
                                    <div>
                                      <div className="font-bold text-white flex items-center gap-1.5">
                                        <span>{d.driverName}</span>
                                        <span className="text-[10px] text-zinc-400 font-normal">#{d.driverNumber}</span>
                                        {d.isDNF && (
                                          <span className="px-1.5 py-0.2 rounded-none text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                            {d.status}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[10px] text-zinc-400 uppercase">{d.teamName}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3 text-center text-zinc-400 text-[11px]">
                                  {d.carModel}
                                </td>
                                <td className="p-3 text-right font-bold text-white">
                                  {d.cleanAveragePaceFormatted}
                                </td>
                                <td className="p-3 text-right">
                                  <span className={isReference ? 'text-emerald-400 font-bold' : d.isDNF ? 'text-rose-300' : 'text-zinc-300'}>
                                    {d.isDNF ? `Abandono (V${d.totalLaps})` : d.paceDeltaFormatted}
                                  </span>
                                </td>
                                <td className="p-3 text-center">
                                  <span className="text-zinc-200 font-bold">{d.cleanLapsCount}</span>
                                  <span className="text-zinc-400 text-[11px] font-bold"> / {d.totalLaps} v</span>
                                  <span className="text-zinc-500 text-[10px] ml-1">({d.cleanLapsRatio}%)</span>
                                </td>
                                <td className="p-3 text-center text-zinc-300">
                                  {d.consistencyStdDevSec > 0 ? `±${d.consistencyStdDevSec}s` : '—'}
                                </td>
                                <td className="p-3">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {d.stints.length > 0 ? (
                                      d.stints.map((s) => (
                                        <span
                                          key={s.stintNumber}
                                          className="px-2 py-0.5 rounded-none bg-white/[0.04] border border-white/10 text-[10px] text-zinc-300"
                                          title={`Stint ${s.stintNumber}: ${s.lapCount} voltas (${s.averagePaceFormatted} méd), Degradação: ${s.degradationPerLapSec}s/v`}
                                        >
                                          <span className="font-bold text-amber-400 mr-1">{s.tyre}</span>
                                          <span>{s.lapCount}v</span>
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-[10px] text-zinc-500">Sem stints completos</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 2: POTENCIAL DE DESEMPENHO & VOLTA IDEAL */}
              {activeTab === 'potential' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h4 className="text-base sm:text-lg font-bold font-mono text-white flex items-center gap-2">
                        <span>Potencial Máximo: Volta Ideal vs Melhor Volta</span>
                      </h4>
                      <p className="text-xs text-zinc-400 font-mono mt-0.5">
                        A Volta Ideal combina os melhores Setores 1, 2 e 3 válidos do piloto para revelar o tempo teórico máximo atingível.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 font-mono text-xs">
                    {analysis.driversPace
                      .filter((d) => d.hasEnoughData)
                      .slice(0, 6)
                      .map((d) => (
                        <div key={d.carId} className="bg-transparent border-t border-b border-white/[0.08] p-4 rounded-none space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <TeamLogo siglaOrName={d.teamName} className="w-5 h-5 shrink-0" />
                              <span className="font-bold text-white">{d.driverName}</span>
                            </div>
                            <span className="text-[10px] text-zinc-400 uppercase">{d.teamName}</span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 bg-black/40 p-2.5 rounded-none border border-white/[0.06]">
                            <div>
                              <div className="text-[10px] text-zinc-500 uppercase">Melhor Volta</div>
                              <div className="text-sm font-bold text-white mt-0.5">{d.bestLapFormatted}</div>
                              <div className="text-[10px] text-zinc-400">Volta {d.bestLapNumber}</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-purple-400 uppercase font-bold">Volta Ideal</div>
                              <div className="text-sm font-bold text-purple-300 mt-0.5">{d.idealLapFormatted}</div>
                              <div className="text-[10px] text-emerald-400">Margem: -{(d.idealLapDeltaMs / 1000).toFixed(3)}s</div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                            <div className="bg-white/[0.02] p-1.5 rounded-none border border-white/[0.04]">
                              <div className="text-zinc-500 font-bold">SETOR 1</div>
                              <div className="text-zinc-200 font-bold">{d.bestSectorsFormatted.s1}</div>
                            </div>
                            <div className="bg-white/[0.02] p-1.5 rounded-none border border-white/[0.04]">
                              <div className="text-zinc-500 font-bold">SETOR 2</div>
                              <div className="text-zinc-200 font-bold">{d.bestSectorsFormatted.s2}</div>
                            </div>
                            <div className="bg-white/[0.02] p-1.5 rounded-none border border-white/[0.04]">
                              <div className="text-zinc-500 font-bold">SETOR 3</div>
                              <div className="text-zinc-200 font-bold">{d.bestSectorsFormatted.s3}</div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/[0.06]">
                            <span className="text-zinc-400">Melhores 3 Voltas: <strong className="text-white">{d.best3LapsAverageFormatted}</strong></span>
                            <span className="text-zinc-400">Melhores 5: <strong className="text-white">{d.best5LapsAverageFormatted}</strong></span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ABA 3: FORÇA DO CARRO VS PILOTO */}
              {activeTab === 'car_force' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div>
                    <h4 className="text-base sm:text-lg font-bold font-mono text-white flex items-center gap-2">
                      <span>Ranking de Força do Carro (Ritmo Limpo por Construtor)</span>
                    </h4>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">
                      Combinação das voltas limpas dos dois pilotos de cada equipe, revelando a competitividade mecânica real do pacote.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                    {analysis.teamsPace.map((t) => (
                      <div key={t.teamName} className="bg-transparent border-t border-b border-white/[0.08] p-4 rounded-none space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-none bg-red-600/20 border border-red-500/30 flex items-center justify-center font-bold text-red-400 text-xs">
                              #{t.paceRank}
                            </span>
                            <TeamLogo siglaOrName={t.teamName} className="w-6 h-6 shrink-0" />
                            <div>
                              <div className="font-bold text-white text-sm">{t.teamName}</div>
                              <div className="text-[10px] text-zinc-400">{t.carModel}</div>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="font-bold text-white text-sm">{t.cleanAveragePaceFormatted}</div>
                            <div className="text-[10px] text-zinc-400">{t.deltaToFastestTeamFormatted}</div>
                          </div>
                        </div>

                        {/* Comparativo de Companheiros de Equipe (Sem Lastro/Restritor, com Delta Real) */}
                        <div className="space-y-2 pt-2.5 border-t border-white/[0.08]">
                          <div className="text-[10px] text-zinc-400 uppercase font-bold flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              Duelo Interno (Piloto vs Piloto)
                            </span>
                            <span className="text-amber-400 font-mono font-bold">Delta: {t.teammateDeltaFormatted}</span>
                          </div>

                          <div className="space-y-1.5">
                            {t.drivers
                              .filter((d) => (d.totalLaps > 0 && d.cleanAveragePaceMs > 0) || d.hasEnoughData)
                              .slice(0, 2)
                              .map((d, dIdx, arr) => {
                                const fasterDriver = arr[0];
                                const isLeader = dIdx === 0;
                                const teammateGapSec = fasterDriver && fasterDriver.cleanAveragePaceMs > 0 && d.cleanAveragePaceMs > 0
                                  ? (d.cleanAveragePaceMs - fasterDriver.cleanAveragePaceMs) / 1000
                                  : 0;
                                
                                const carDeltaSec = t.cleanAveragePaceMs > 0 && d.cleanAveragePaceMs > 0
                                  ? (d.cleanAveragePaceMs - t.cleanAveragePaceMs) / 1000
                                  : 0;
                                const isFasterThanCar = carDeltaSec < 0;

                                return (
                                  <div key={d.carId || dIdx} className="flex items-center justify-between bg-black/40 px-3 py-2 rounded-none border border-white/[0.05] hover:border-white/15 transition">
                                    <div className="flex items-center gap-2.5">
                                      <span className={`w-5 h-5 rounded-none text-[10px] font-black font-mono flex items-center justify-center shrink-0 ${
                                        isLeader ? 'bg-white/[0.12] text-white' : 'bg-white/[0.06] text-zinc-400'
                                      }`}>
                                        P{dIdx + 1}
                                      </span>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <span className="font-bold text-white text-xs">{d.driverName}</span>
                                          {isLeader && (
                                            <span className="text-[9px] font-mono font-bold bg-white/[0.05] text-zinc-200 px-1.5 py-0.5 rounded-none border border-white/[0.12]">
                                              LÍDER
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                                          Melhor: {d.bestLapFormatted} • {d.cleanLapsCount || d.totalLaps}v limpas
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3 text-right font-mono">
                                      <div>
                                        <div className="text-white font-bold text-xs">{d.cleanAveragePaceFormatted}</div>
                                        <div className="text-[10px]">
                                          {isLeader ? (
                                            <span className="text-emerald-400 font-bold">Referência</span>
                                          ) : (
                                            <span className="text-rose-400 font-bold">+{teammateGapSec.toFixed(3)}s</span>
                                          )}
                                        </div>
                                      </div>

                                      <div className="text-right pl-2 border-l border-white/10 hidden sm:block min-w-[55px]">
                                        <div className="text-[9px] uppercase text-zinc-500">vs Carro</div>
                                        <div className={`text-[10px] font-bold ${isFasterThanCar ? 'text-emerald-400' : 'text-amber-400'}`}>
                                          {isFasterThanCar ? '-' : '+'}{Math.abs(carDeltaSec).toFixed(3)}s
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ABA 4: INSPETOR VOLTA A VOLTA */}
              {activeTab === 'laps_inspector' && (
                <div className="space-y-4 animate-in fade-in duration-200 font-mono">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0c0c0e] p-3 rounded-none border border-white/10">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-zinc-400 font-bold uppercase">Piloto:</span>
                      <select
                        value={selectedDriverCarId || ''}
                        onChange={(e) => setSelectedDriverCarId(parseInt(e.target.value, 10))}
                        className="bg-[#050506] border border-white/20 text-white text-xs rounded-none px-3 py-1.5 focus:outline-none focus:border-white/25"
                      >
                        {analysis.driversPace
                          .filter((d) => d.hasEnoughData)
                          .map((d) => (
                            <option key={d.carId} value={d.carId}>
                              {d.driverName} ({d.teamName}) — {d.cleanAveragePaceFormatted}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs flex-wrap">
                      <span className="text-zinc-400 mr-1">Filtrar:</span>
                      {[
                        { id: 'all', label: 'Todas as Voltas' },
                        { id: 'clean', label: 'Apenas Limpas' },
                        { id: 'pit', label: 'Paradas Boxes' },
                        { id: 'incident', label: 'Incidentes / Cortes' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setLapFilter(f.id)}
                          className={`px-2.5 py-1 rounded-none text-[11px] font-bold transition ${
                            lapFilter === f.id ? 'bg-[#e10600] text-white' : 'bg-white/[0.06] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tabela de Voltas */}
                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden text-xs">
                    <div className="overflow-x-auto max-h-[50vh]">
                      <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 bg-[#050506] z-10 border-b border-white/10 text-[10px] uppercase font-bold text-zinc-400">
                          <tr>
                            <th className="p-3 w-12 text-center">Volta</th>
                            <th className="p-3 text-center">Pneu</th>
                            <th className="p-3 text-right">Setor 1</th>
                            <th className="p-3 text-right">Setor 2</th>
                            <th className="p-3 text-right">Setor 3</th>
                            <th className="p-3 text-right">Tempo Total</th>
                            <th className="p-3 text-center">Classificação & Diagnóstico</th>
                            <th className="p-3 text-center">Cortes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {filteredInspectorLaps.map((l) => {
                            let badgeStyle = 'bg-white/[0.05] text-zinc-200 border-white/[0.12]';
                            if (l.classification === 'LARGADA') {
                              badgeStyle = 'bg-white/[0.05] text-zinc-200 border-white/[0.12]';
                            } else if (l.classification === 'IN_LAP') {
                              badgeStyle = 'bg-white/[0.05] text-zinc-200 border-white/[0.12]';
                            } else if (l.classification === 'OUT_LAP') {
                              badgeStyle = 'bg-white/[0.05] text-zinc-200 border-white/[0.12]';
                            } else if (l.classification === 'INCIDENTE') {
                              badgeStyle = 'bg-red-500/10 text-red-400 border-red-500/30';
                            }

                            return (
                              <tr key={l.lapNumber} className="hover:bg-white/[0.03] transition">
                                <td className="p-3 text-center font-bold text-white">
                                  V{l.lapNumber}
                                </td>
                                <td className="p-3 text-center">
                                  <span className="px-1.5 py-0.5 rounded-none text-[10px] font-bold bg-white/[0.06] text-amber-400 border border-white/10">
                                    {l.tyre}
                                  </span>
                                </td>
                                <td className="p-3 text-right text-zinc-300">{l.sectorsFormatted.s1}</td>
                                <td className="p-3 text-right text-zinc-300">{l.sectorsFormatted.s2}</td>
                                <td className="p-3 text-right text-zinc-300">{l.sectorsFormatted.s3}</td>
                                <td className="p-3 text-right font-bold text-white">
                                  {l.timeFormatted}
                                </td>
                                <td className="p-3 text-center">
                                  <span className={`inline-block px-2.5 py-0.5 rounded-none text-[10px] font-bold border ${badgeStyle}`}>
                                    {l.classificationLabel}
                                  </span>
                                </td>
                                <td className="p-3 text-center text-zinc-400">
                                  {l.cuts > 0 ? <span className="text-red-400 font-bold">{l.cuts}</span> : 0}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 5: EXTREMOS DA PROVA & COMPARADOR DIRETO (HEAD-TO-HEAD) */}
              {activeTab === 'stats_compare' && (
                <div className="space-y-6 animate-in fade-in duration-200 font-mono">
                  {/* Seção 1: Respostas Precisas & Extremos de Voltas da Sessão */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Menor Número de Voltas Completadas (Ranking Ground-Truth) */}
                    <div className="bg-[#e10600]/[0.03] border-l-2 border-[#e10600] border-y border-y-white/[0.06] p-4 sm:p-5 rounded-none space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-none bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
                            <TrendingDown className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-2">
                              Menor Número de Voltas
                              <span className="text-[10px] px-2 py-0.5 rounded-none bg-red-950/60 text-red-400 border border-red-800/40">
                                Ground Truth
                              </span>
                            </h4>
                            <p className="text-[11px] text-zinc-400">
                              Pilotos com menor quilometragem na prova (DNFs & retardatários)
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {sessionExtremes?.fewestLapsDrivers?.map((driver, idx) => {
                          const isVerstappenOrDNF = driver.isDNF;
                          return (
                            <div
                              key={driver.carId}
                              className={`p-3 rounded-none border flex items-center justify-between transition ${
                                isVerstappenOrDNF
                                  ? 'bg-red-950/30 border-red-500/40 text-red-200'
                                  : 'bg-white/[0.02] border-white/[0.06] text-zinc-300'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <span className={`w-6 h-6 rounded-none flex items-center justify-center text-xs font-black ${
                                  idx === 0 ? 'bg-[#e10600] text-white' : idx === 1 ? 'bg-[#e10600] text-white' : 'bg-white/[0.06] text-zinc-300'
                                }`}>
                                  #{idx + 1}
                                </span>
                                <div>
                                  <div className="text-xs font-bold text-white flex items-center gap-2">
                                    {driver.driverName}
                                    <span className="text-[10px] text-zinc-400">({driver.driverSigla})</span>
                                  </div>
                                  <div className="text-[10px] text-zinc-400 truncate">
                                    {driver.teamName} · {driver.carModel}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right">
                                <div className="flex items-center gap-2 justify-end">
                                  <span className={`px-2 py-0.5 rounded-none text-xs font-black ${
                                    isVerstappenOrDNF ? 'bg-red-500/30 text-red-300 border border-red-500/40' : 'bg-white/[0.06] text-white'
                                  }`}>
                                    {driver.totalLaps} voltas
                                  </span>
                                  {isVerstappenOrDNF ? (
                                    <span className="px-2 py-0.5 rounded-none text-[10px] font-bold bg-[#e10600] text-white">
                                      DNF (Volta {driver.totalLaps})
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-zinc-400">
                                      P{driver.finalPosition}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-zinc-500 mt-0.5">
                                  {driver.cleanLapsCount} limpas · Ritmo: {driver.cleanAveragePaceFormatted}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Maior Número de Voltas Completadas */}
                    <div className="bg-transparent border-t border-b border-white/[0.08] p-4 sm:p-5 rounded-none space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-none bg-white/[0.05] text-zinc-200 flex items-center justify-center font-bold">
                            <TrendingUp className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white flex items-center gap-2">
                              Maior Número de Voltas
                              <span className="text-[10px] px-2 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1]">
                                Prova Integral
                              </span>
                            </h4>
                            <p className="text-[11px] text-zinc-400">
                              Líderes e pilotos na mesma volta do vencedor
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {sessionExtremes?.mostLapsDrivers?.map((driver, idx) => (
                          <div
                            key={driver.carId}
                            className="p-3 rounded-none border bg-white/[0.02] border-white/[0.06] text-zinc-300 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center text-xs font-black">
                                #{idx + 1}
                              </span>
                              <div>
                                <div className="text-xs font-bold text-white flex items-center gap-2">
                                  {driver.driverName}
                                  <span className="text-[10px] text-zinc-400">({driver.driverSigla})</span>
                                </div>
                                <div className="text-[10px] text-zinc-400 truncate">
                                  {driver.teamName} · {driver.carModel}
                                </div>
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="flex items-center gap-2 justify-end">
                                <span className="px-2 py-0.5 rounded-none text-xs font-black bg-white/[0.05] text-zinc-200 border border-white/[0.1]">
                                  {driver.totalLaps} voltas
                                </span>
                                <span className="text-[10px] font-bold text-amber-400">
                                  P{driver.finalPosition}
                                </span>
                              </div>
                              <div className="text-[10px] text-zinc-500 mt-0.5">
                                {driver.cleanLapsCount} limpas · Ritmo: {driver.cleanAveragePaceFormatted}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Seção 2: Extremos de Ritmo & Consistência */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white/[0.012] border-t border-b border-white/[0.07] p-4 rounded-none">
                      <div className="text-[10px] text-zinc-400 uppercase font-bold flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        Melhor Ritmo Limpo
                      </div>
                      <div className="text-base font-black text-white mt-1">
                        {sessionExtremes?.fastestPaceDriver?.cleanAveragePaceFormatted || '—'}
                      </div>
                      <div className="text-xs text-amber-300 mt-0.5 font-bold">
                        {sessionExtremes?.fastestPaceDriver?.driverName}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {sessionExtremes?.fastestPaceDriver?.teamName} · P{sessionExtremes?.fastestPaceDriver?.finalPosition}
                      </div>
                    </div>

                    <div className="bg-white/[0.012] border-t border-b border-white/[0.07] p-4 rounded-none">
                      <div className="text-[10px] text-zinc-400 uppercase font-bold flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-purple-400" />
                        Ritmo Mais Lento
                      </div>
                      <div className="text-base font-black text-white mt-1">
                        {sessionExtremes?.slowestPaceDriver?.cleanAveragePaceFormatted || '—'}
                      </div>
                      <div className="text-xs text-purple-300 mt-0.5 font-bold">
                        {sessionExtremes?.slowestPaceDriver?.driverName}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {sessionExtremes?.slowestPaceDriver && sessionExtremes?.fastestPaceDriver
                          ? `+${((sessionExtremes.slowestPaceDriver.cleanAveragePaceMs - sessionExtremes.fastestPaceDriver.cleanAveragePaceMs) / 1000).toFixed(3)}s/v vs Líder de Ritmo`
                          : '—'}
                      </div>
                    </div>

                    <div className="bg-white/[0.012] border-t border-b border-white/[0.07] p-4 rounded-none">
                      <div className="text-[10px] text-zinc-400 uppercase font-bold flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-cyan-400" />
                        Mais Consistente (Menor σ)
                      </div>
                      <div className="text-base font-black text-white mt-1">
                        ±{sessionExtremes?.mostConsistentDriver?.consistencyStdDevSec?.toFixed(3)}s
                      </div>
                      <div className="text-xs text-cyan-300 mt-0.5 font-bold">
                        {sessionExtremes?.mostConsistentDriver?.driverName}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {sessionExtremes?.mostConsistentDriver?.cleanLapsCount} voltas no mesmo segundo
                      </div>
                    </div>

                    <div className="bg-white/[0.012] border-t border-b border-white/[0.07] p-4 rounded-none">
                      <div className="text-[10px] text-zinc-400 uppercase font-bold flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        Maior Taxa de Voltas Limpas
                      </div>
                      <div className="text-base font-black text-white mt-1">
                        {sessionExtremes?.highestCleanRatioDriver?.cleanLapsRatio?.toFixed(1)}%
                      </div>
                      <div className="text-xs text-emerald-300 mt-0.5 font-bold">
                        {sessionExtremes?.highestCleanRatioDriver?.driverName}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {sessionExtremes?.highestCleanRatioDriver?.cleanLapsCount} de {sessionExtremes?.highestCleanRatioDriver?.totalLaps} voltas
                      </div>
                    </div>
                  </div>

                  {/* Seção 3: Comparador Direto Head-to-Head */}
                  <div className="bg-transparent border-t border-b border-white/[0.08] p-4 sm:p-6 rounded-none space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center text-cyan-400 font-bold">
                          <BarChart3 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-white">
                            Comparador Direto de Pilotos (Head-to-Head)
                          </h4>
                          <p className="text-xs text-zinc-400">
                            Compare qualquer dupla de pilotos: voltas completadas, ritmo puro, voltas limpas e parciais
                          </p>
                        </div>
                      </div>

                      {/* Seletor Rápido de Comparações Comuns */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase">Predefinições:</span>
                        <button
                          onClick={() => {
                            const fewest = sessionExtremes?.fewestLapsDrivers || [];
                            if (fewest.length >= 2) {
                              setCompareDriverAId(fewest[0].carId);
                              setCompareDriverBId(fewest[1].carId);
                            }
                          }}
                          className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs border border-white/10 transition cursor-pointer"
                        >
                          2 Menores Voltas
                        </button>
                        <button
                          onClick={() => {
                            if (analysis?.driversPace?.length >= 2) {
                              setCompareDriverAId(analysis.driversPace[0].carId);
                              const dnf = analysis.driversPace.find((d) => d.isDNF);
                              setCompareDriverBId(dnf ? dnf.carId : analysis.driversPace[analysis.driversPace.length - 1].carId);
                            }
                          }}
                          className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs border border-white/10 transition cursor-pointer"
                        >
                          Líder vs DNF/Último
                        </button>
                        <button
                          onClick={() => {
                            if (analysis?.driversPace?.length >= 2) {
                              setCompareDriverAId(analysis.driversPace[0].carId);
                              setCompareDriverBId(analysis.driversPace[1].carId);
                            }
                          }}
                          className="px-2.5 py-1 rounded-none bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs border border-white/10 transition cursor-pointer"
                        >
                          P1 vs P2
                        </button>
                      </div>
                    </div>

                    {/* Seleção de Pilotos A e B */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-black/40 p-3.5 rounded-none border border-white/[0.08]">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-2">
                          Piloto A
                        </label>
                        <select
                          value={compareDriverAId || ''}
                          onChange={(e) => setCompareDriverAId(Number(e.target.value))}
                          className="w-full bg-transparent border-b border-white/[0.16] focus:border-white/50 rounded-none px-3 py-2 text-white font-bold text-sm focus:outline-none focus:border-white/50"
                        >
                          {analysis?.driversPace?.map((d) => (
                            <option key={d.carId} value={d.carId}>
                              {d.driverName} ({d.driverSigla}) — {d.totalLaps}v {d.isDNF ? '[DNF]' : `(P${d.finalPosition})`}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="bg-black/40 p-3.5 rounded-none border border-white/[0.08]">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-2">
                          Piloto B
                        </label>
                        <select
                          value={compareDriverBId || ''}
                          onChange={(e) => setCompareDriverBId(Number(e.target.value))}
                          className="w-full bg-transparent border-b border-white/[0.16] focus:border-white/50 rounded-none px-3 py-2 text-white font-bold text-sm focus:outline-none focus:border-white/50"
                        >
                          {analysis?.driversPace?.map((d) => (
                            <option key={d.carId} value={d.carId}>
                              {d.driverName} ({d.driverSigla}) — {d.totalLaps}v {d.isDNF ? '[DNF]' : `(P${d.finalPosition})`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Tabela de Comparação Lado a Lado */}
                    {headToHeadResult && (
                      <div className="space-y-4">
                        {/* Veredito Analítico */}
                        <div className="p-4 rounded-none bg-[#131316] border border-white/[0.07] text-zinc-300 text-xs sm:text-sm">
                          <div className="font-bold text-white mb-1 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-300" />
                            Veredito Analítico da Comparação:
                          </div>
                          <p>{headToHeadResult.verdict}</p>
                          <p className="mt-1 text-zinc-300 text-xs">
                            {headToHeadResult.lapsDiffFormatted}
                          </p>
                        </div>

                        {/* Grade Detalhada de Métricas */}
                        <div className="overflow-x-auto rounded-none border border-white/[0.08]">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#050506] text-zinc-400 border-b border-white/[0.08]">
                                <th className="p-3 font-bold text-white text-base">
                                  {headToHeadResult.driverA.driverName}
                                  <div className="text-[10px] text-zinc-400 font-normal">
                                    {headToHeadResult.driverA.teamName} · {headToHeadResult.driverA.carModel}
                                  </div>
                                </th>
                                <th className="p-3 text-center uppercase tracking-wider font-bold text-zinc-400 w-48">
                                  Métrica
                                </th>
                                <th className="p-3 text-right font-bold text-white text-base">
                                  {headToHeadResult.driverB.driverName}
                                  <div className="text-[10px] text-zinc-400 font-normal">
                                    {headToHeadResult.driverB.teamName} · {headToHeadResult.driverB.carModel}
                                  </div>
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.04]">
                              {/* Voltas Completadas */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 font-bold text-white">
                                  <span className={`px-2.5 py-1 rounded-none text-sm ${
                                    headToHeadResult.driverA.isDNF ? 'bg-red-950/60 text-red-400 border border-red-800/40' : 'bg-white/[0.06] text-emerald-400'
                                  }`}>
                                    {headToHeadResult.driverA.totalLaps} voltas
                                  </span>
                                  {headToHeadResult.driverA.isDNF && (
                                    <span className="ml-2 text-[10px] text-red-400 font-bold">DNF (Volta 11)</span>
                                  )}
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Total de Voltas
                                </td>
                                <td className="p-3 text-right font-bold text-white">
                                  <span className={`px-2.5 py-1 rounded-none text-sm ${
                                    headToHeadResult.driverB.isDNF ? 'bg-red-950/60 text-red-400 border border-red-800/40' : 'bg-white/[0.06] text-emerald-400'
                                  }`}>
                                    {headToHeadResult.driverB.totalLaps} voltas
                                  </span>
                                  {headToHeadResult.driverB.isDNF && (
                                    <span className="ml-2 text-[10px] text-red-400 font-bold">DNF (Volta 11)</span>
                                  )}
                                </td>
                              </tr>

                              {/* Posição Final na Prova */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 font-bold text-white">
                                  {headToHeadResult.driverA.isDNF ? 'DNF' : `P${headToHeadResult.driverA.finalPosition}`}
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Posição Final
                                </td>
                                <td className="p-3 text-right font-bold text-white">
                                  {headToHeadResult.driverB.isDNF ? 'DNF' : `P${headToHeadResult.driverB.finalPosition}`}
                                </td>
                              </tr>

                              {/* Ritmo Médio Limpo */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 font-bold">
                                  <span className={headToHeadResult.paceFasterDriver === headToHeadResult.driverA.driverName ? 'text-emerald-400 font-black' : 'text-zinc-300'}>
                                    {headToHeadResult.driverA.cleanAveragePaceFormatted}
                                  </span>
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Ritmo Médio Limpo
                                  <div className="text-[10px] text-zinc-500 font-normal">
                                    {headToHeadResult.paceDiffFormatted}
                                  </div>
                                </td>
                                <td className="p-3 text-right font-bold">
                                  <span className={headToHeadResult.paceFasterDriver === headToHeadResult.driverB.driverName ? 'text-emerald-400 font-black' : 'text-zinc-300'}>
                                    {headToHeadResult.driverB.cleanAveragePaceFormatted}
                                  </span>
                                </td>
                              </tr>

                              {/* Melhor Volta */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 font-bold">
                                  <span className={headToHeadResult.bestLapFasterDriver === headToHeadResult.driverA.driverName ? 'text-purple-300 font-black' : 'text-zinc-300'}>
                                    {headToHeadResult.driverA.bestLapFormatted}
                                  </span>
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Melhor Volta
                                  <div className="text-[10px] text-zinc-500 font-normal">
                                    {headToHeadResult.bestLapDiffFormatted}
                                  </div>
                                </td>
                                <td className="p-3 text-right font-bold">
                                  <span className={headToHeadResult.bestLapFasterDriver === headToHeadResult.driverB.driverName ? 'text-purple-300 font-black' : 'text-zinc-300'}>
                                    {headToHeadResult.driverB.bestLapFormatted}
                                  </span>
                                </td>
                              </tr>

                              {/* Volta Ideal Teórica */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 font-bold text-white">
                                  {headToHeadResult.driverA.idealLapFormatted}
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Volta Ideal (S1+S2+S3)
                                </td>
                                <td className="p-3 text-right font-bold text-white">
                                  {headToHeadResult.driverB.idealLapFormatted}
                                </td>
                              </tr>

                              {/* Consistência (Desvio Padrão σ) */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 text-zinc-300">
                                  {headToHeadResult.driverA.hasEnoughData ? `±${headToHeadResult.driverA.consistencyStdDevSec.toFixed(3)}s` : 'Dados insuficientes'}
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Desvio Padrão (Consistência)
                                </td>
                                <td className="p-3 text-right text-zinc-300">
                                  {headToHeadResult.driverB.hasEnoughData ? `±${headToHeadResult.driverB.consistencyStdDevSec.toFixed(3)}s` : 'Dados insuficientes'}
                                </td>
                              </tr>

                              {/* Voltas Limpas & Cortes */}
                              <tr className="hover:bg-white/[0.02]">
                                <td className="p-3 text-zinc-300">
                                  {headToHeadResult.driverA.cleanLapsCount} de {headToHeadResult.driverA.totalLaps} ({headToHeadResult.driverA.cleanLapsRatio}%) · {headToHeadResult.driverA.cutsCount} cortes
                                </td>
                                <td className="p-3 text-center text-zinc-400 font-bold">
                                  Voltas Limpas & Cortes
                                </td>
                                <td className="p-3 text-right text-zinc-300">
                                  {headToHeadResult.driverB.cleanLapsCount} de {headToHeadResult.driverB.totalLaps} ({headToHeadResult.driverB.cleanLapsRatio}%) · {headToHeadResult.driverB.cutsCount} cortes
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ABA 6: HOMOLOGAÇÃO & SINCRONIZAÇÃO NO CAMPEONATO */}
              {activeTab === 'sync' && (
                <div className="space-y-6 animate-in fade-in duration-200 font-mono">
                  <div className="bg-white/[0.012] border-t border-b border-white/[0.07] p-6 rounded-none space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center text-emerald-400">
                          <CheckCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-white">
                            Homologar Resultados no Calendário Oficial de {year}
                          </h4>
                          <p className="text-xs text-zinc-300 mt-0.5">
                            Transfere os tempos de corrida, grid final, pit stops e pontos diretamente para o campeonato.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={handleHomologate}
                        className="px-6 py-3.5 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white font-bold text-sm transition flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Homologar Resultados Agora</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-black/40 p-3 rounded-none border border-white/[0.06]">
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">Vencedor</div>
                        <div className="text-white font-bold text-sm mt-0.5">{analysis.winner?.driverName}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">Volta Mais Rápida</div>
                        <div className="text-purple-300 font-bold text-sm mt-0.5">{analysis.fastestLap?.timeFormatted}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">Total de Pontuadores</div>
                        <div className="text-emerald-400 font-bold text-sm mt-0.5">Top 10 Oficial</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400 uppercase">Status</div>
                        <div className="text-amber-300 font-bold text-sm mt-0.5">Pronto para Envio</div>
                      </div>
                    </div>
                  </div>

                  {/* Resumo do Grid Extraído */}
                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none p-4 space-y-3">
                    <h5 className="text-xs font-bold text-white uppercase tracking-wider">
                      Grid Final Extraído da Sessão ({analysis.driversPace.filter(d => d.hasEnoughData).length} pilotos)
                    </h5>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      {analysis.driversPace
                        .filter((d) => d.hasEnoughData)
                        .map((d) => (
                          <div key={d.carId} className="flex items-center justify-between p-2.5 bg-black/30 rounded-none border border-white/[0.04]">
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 text-center font-black text-amber-400">P{d.finalPosition}</span>
                              <TeamLogo siglaOrName={d.teamName} className="w-4 h-4 shrink-0" />
                              <span className="text-white font-bold">{d.driverName}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-zinc-300">{d.intervalGapFormatted}</span>
                              <span className="px-2 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 font-bold text-[10px]">
                                +{d.points} pts
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Modal de Colar Código JSON */}
        {pasteModalOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-[#050506] border border-white/15 rounded-none w-full max-w-2xl p-6 space-y-4 font-mono">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-red-500" />
                  <span>Colar Código do Arquivo JSON</span>
                </h4>
                <button onClick={() => setPasteModalOpen(false)} className="text-zinc-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <textarea
                rows={12}
                value={pastedJsonText}
                onChange={(e) => setPastedJsonText(e.target.value)}
                placeholder='Cole aqui o conteúdo completo do JSON exportado pelo Assetto Corsa...'
                className="w-full bg-transparent border-b border-white/[0.16] focus:border-white/50 rounded-none p-4 text-xs text-zinc-200 font-mono focus:outline-none focus:border-white/50 resize-none"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setPasteModalOpen(false)}
                  className="px-4 py-2 rounded-none text-xs text-zinc-400 hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={handlePasteSubmit}
                  className="px-5 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white font-bold text-xs transition"
                >
                  Processar Telemetria
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </ModalPortal>
);
}
