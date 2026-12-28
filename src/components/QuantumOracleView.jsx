// src/components/QuantumOracleView.jsx - Explorador de Fatos & Previsões (Visual Minimalista)
import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, Share2, RotateCcw } from 'lucide-react';
import {
  buildQuantumUniverse,
  getAvailableGPsList,
} from '../services/quantumOracleEngine';
import { OracleForecastView } from './OracleForecastView';
import { CustomSelect } from './CustomControls';

export function QuantumOracleView({ selectedYear, onSelectDriver, onNavigateTab }) {
  const [activeMode, setActiveMode] = useState('quantum');

  const universe = useMemo(() => buildQuantumUniverse(), []);
  const availableGPs = useMemo(() => getAvailableGPsList(selectedYear || 2016), [selectedYear]);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedGpId, setSelectedGpId] = useState('all');
  const [selectedDriverSigla, setSelectedDriverSigla] = useState('all');

  const [seenFactIds, setSeenFactIds] = useState(new Set());
  const [currentFact, setCurrentFact] = useState(null);
  const [logHistory, setLogHistory] = useState([]);
  const [isMining, setIsMining] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [cycleCompletedMsg, setCycleCompletedMsg] = useState(false);

  const universeDrivers = useMemo(() => {
    const map = new Map();
    universe.forEach((f) => {
      if (f.driverId && f.driverName && !map.has(f.driverId)) {
        map.set(f.driverId, f.driverName);
      }
    });
    return Array.from(map.entries()).map(([sigla, nome]) => ({
      value: sigla,
      label: nome,
    }));
  }, [universe]);

  const filteredPool = useMemo(() => {
    return universe.filter((f) => {
      if (categoryFilter !== 'all' && f.catKey !== categoryFilter) return false;
      if (selectedGpId !== 'all' && Number(f.raceId) !== Number(selectedGpId)) return false;
      if (selectedDriverSigla !== 'all' && f.driverId !== selectedDriverSigla) return false;
      return true;
    });
  }, [universe, categoryFilter, selectedGpId, selectedDriverSigla]);

  useEffect(() => {
    if (filteredPool.length > 0 && !currentFact) {
      const first = filteredPool[0];
      setCurrentFact(first);
      setLogHistory([first]);
      setSeenFactIds(new Set([first.id]));
    }
  }, [filteredPool]);

  const handleExtractFact = () => {
    if (isMining || filteredPool.length === 0) return;
    setIsMining(true);
    setCycleCompletedMsg(false);

    setTimeout(() => {
      let unseen = filteredPool.filter((f) => !seenFactIds.has(f.id));
      if (unseen.length === 0) {
        setCycleCompletedMsg(true);
        unseen = filteredPool;
        setSeenFactIds(new Set());
      }
      const nextFact = unseen[Math.floor(Math.random() * unseen.length)];
      setSeenFactIds((prev) => new Set([...prev, nextFact.id]));
      setCurrentFact(nextFact);
      setLogHistory((prev) => {
        const withoutCurrent = prev.filter((p) => p.id !== nextFact.id);
        return [nextFact, ...withoutCurrent.slice(0, 19)];
      });
      setIsMining(false);
    }, 120);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeMode !== 'quantum') return;
      if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        handleExtractFact();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMode, isMining, filteredPool, seenFactIds]);

  const handleCopyFact = () => {
    if (!currentFact) return;
    navigator.clipboard.writeText(currentFact.rawText);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2000);
  };

  const handleResetFilters = () => {
    setCategoryFilter('all');
    setSelectedGpId('all');
    setSelectedDriverSigla('all');
    setSeenFactIds(new Set());
    setCycleCompletedMsg(false);
  };

  const totalInFilter = filteredPool.length;
  const seenCount = Array.from(seenFactIds).filter((id) =>
    filteredPool.some((f) => f.id === id)
  ).length;
  const hasActiveFilter = categoryFilter !== 'all' || selectedGpId !== 'all' || selectedDriverSigla !== 'all';

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Underline Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-zinc-400">
            Arquivo Analítico <span className="mx-1.5 text-zinc-600">·</span> Dados verificados
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Curiosidades &amp; Previsões
          </h1>
          <p className="text-sm text-zinc-400">
            Fatos históricos extraídos etapa por etapa sem repetição e projeções estatísticas do campeonato.
          </p>
        </div>

        <div className="flex items-center gap-5 border-b border-white/[0.07] md:border-b-0">
          {[
            { id: 'quantum', label: 'Explorador de fatos' },
            { id: 'forecast', label: 'Previsão estatística' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveMode(tab.id)}
              className={`relative pb-2 md:pb-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeMode === tab.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {tab.label}
              {activeMode === tab.id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
              )}
            </button>
          ))}
        </div>
      </div>

      {activeMode === 'forecast' ? (
        <OracleForecastView selectedYear={selectedYear} onSelectDriver={onSelectDriver} />
      ) : (
        <div className="space-y-5">
          {/* Minimal Filter Strip */}
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-zinc-400 font-medium">Filtros</span>
              <div className="flex items-center gap-3 text-zinc-500">
                <span className="font-mono tabular-nums">
                  {seenCount}/{totalInFilter} vistos
                </span>
                {hasActiveFilter && (
                  <button
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    title="Limpar filtros"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Limpar
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-zinc-500 block mb-1">Etapa / GP</label>
                <CustomSelect
                  value={selectedGpId}
                  onChange={(val) => {
                    setSelectedGpId(val);
                    setCycleCompletedMsg(false);
                  }}
                  options={[
                    { value: 'all', label: 'Todos os Grandes Prêmios' },
                    ...availableGPs.map((gp) => ({
                      value: gp.raceId,
                      label: gp.label,
                    })),
                  ]}
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-500 block mb-1">Piloto</label>
                <CustomSelect
                  value={selectedDriverSigla}
                  onChange={(val) => {
                    setSelectedDriverSigla(val);
                    setCycleCompletedMsg(false);
                  }}
                  options={[
                    { value: 'all', label: 'Todos os pilotos' },
                    ...universeDrivers,
                  ]}
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-500 block mb-1">Categoria</label>
                <CustomSelect
                  value={categoryFilter}
                  onChange={(val) => {
                    setCategoryFilter(val);
                    setCycleCompletedMsg(false);
                  }}
                  options={[
                    { value: 'all', label: 'Todas as categorias' },
                    { value: 'win', label: 'Vitórias e conquistas' },
                    { value: 'agg', label: 'Escaladas e ultrapassagens' },
                    { value: 'cor', label: 'Títulos e coroações' },
                    { value: 'str', label: 'Classificação e poles' },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* 3-Column Editorial Stage */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* History */}
            <div className="md:col-span-4 lg:col-span-3 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none flex flex-col overflow-hidden h-[500px]">
              <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between text-[11px] font-medium text-zinc-500">
                <span>Recentes</span>
                <span className="font-mono tabular-nums">{logHistory.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] custom-scrollbar">
                {logHistory.map((fact, idx) => {
                  const active = currentFact?.id === fact.id;
                  return (
                    <button
                      key={`${fact.id}-${idx}`}
                      type="button"
                      onClick={() => setCurrentFact(fact)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        active ? 'bg-white/[0.05]' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                        <span className="truncate">{fact.category}</span>
                        <span className="font-mono tabular-nums shrink-0">{fact.year || 'F1'}</span>
                      </div>
                      <p className="text-xs text-zinc-300 line-clamp-2 leading-relaxed">
                        {fact.rawText}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Center Fact Card */}
            <div className="md:col-span-8 lg:col-span-6 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-6 flex flex-col justify-between min-h-[500px]">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                  <span>{currentFact?.category || 'Fato oficial'}</span>
                  <span className="font-mono tabular-nums">
                    {currentFact?.roundNum ? `Etapa ${String(currentFact.roundNum).padStart(2, '0')}` : ''}
                    {currentFact?.roundNum && currentFact?.year ? ' · ' : ''}
                    {currentFact?.year || ''}
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-tight leading-tight">
                  {currentFact?.headline || 'Selecione um filtro para começar'}
                </h2>
              </div>

              <div className="py-8 my-4 border-y border-white/[0.06]">
                {cycleCompletedMsg && (
                  <p className="text-xs text-zinc-400 mb-3">
                    Todos os {totalInFilter} fatos desta seleção foram exibidos. Ciclo reiniciado.
                  </p>
                )}
                {isMining ? (
                  <p className="text-sm text-zinc-500">Carregando próximo fato...</p>
                ) : (
                  <div
                    className="text-base sm:text-lg leading-relaxed text-zinc-200 font-normal"
                    dangerouslySetInnerHTML={{ __html: currentFact?.text || '' }}
                  />
                )}
              </div>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <button
                    onClick={handleExtractFact}
                    disabled={isMining || filteredPool.length === 0}
                    className="flex-1 py-2.5 px-4 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isMining ? 'Buscando...' : 'Próximo fato (Espaço)'}
                  </button>

                  <button
                    onClick={handleCopyFact}
                    className="py-2.5 px-4 rounded-none bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedSuccess ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>

                  {onNavigateTab && (
                    <button
                      onClick={() => onNavigateTab('tiktok')}
                      className="py-2.5 px-4 rounded-none bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Pôster
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Registros verificados</span>
                  <span className="font-mono tabular-nums">{filteredPool.length} disponíveis</span>
                </div>
              </div>
            </div>

            {/* Benchmark Ranking */}
            <div className="md:col-span-12 lg:col-span-3 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none flex flex-col overflow-hidden h-[500px]">
              <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between text-[11px] font-medium text-zinc-500">
                <span>Comparativo</span>
                <span>Oficial</span>
              </div>

              <div className="p-4 flex-1 overflow-y-auto space-y-4 custom-scrollbar">
                <div>
                  <h4 className="text-xs font-semibold text-white">
                    {currentFact?.telemetry?.title || 'Ranking comparativo'}
                  </h4>
                  {currentFact?.telemetry?.subtitle && (
                    <p className="text-[11px] text-zinc-500 mt-0.5">{currentFact.telemetry.subtitle}</p>
                  )}
                </div>

                <div className="space-y-3">
                  {currentFact?.telemetry?.items?.map((item, idx) => {
                    const maxVal = Math.max(
                      ...currentFact.telemetry.items.map((i) => i.numericVal || 1)
                    );
                    const pct = Math.max(8, Math.round(((item.numericVal || 1) / maxVal) * 100));
                    return (
                      <div key={`${item.label}-${idx}`} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="font-mono text-[10px] text-zinc-600 tabular-nums">{idx + 1}</span>
                            <span className={`truncate ${item.isTarget ? 'text-white font-semibold' : 'text-zinc-400'}`}>
                              {item.label}
                            </span>
                          </div>
                          <span className={`font-mono tabular-nums text-xs shrink-0 ${item.isTarget ? 'text-white font-semibold' : 'text-zinc-400'}`}>
                            {item.value}
                          </span>
                        </div>
                        {item.sublabel && (
                          <div className="text-[10px] text-zinc-600">{item.sublabel}</div>
                        )}
                        <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              item.isTarget ? 'bg-[#e10600]' : 'bg-slate-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuantumOracleView;
