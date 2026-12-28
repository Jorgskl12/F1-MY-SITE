// src/components/IntelligenceArchiveView.jsx - Insights & Marcos Pós-GP (Visual Minimalista)
import React, { useState, useEffect, useRef } from 'react';
import { getIntelligenceArchiveForRound } from '../services/intelligenceArchiveEngine';
import { getSeasonData } from '../services/f1DataEngine';
import { X, ArrowUpRight, ChevronRight, BarChart2 } from 'lucide-react';

const CATEGORY_LABELS = {
  RECORD: 'Recorde',
  FIRST_TIME: 'Inédito na carreira',
  OVERTAKE: 'Avanço histórico',
  MILESTONE: 'Marco histórico',
  DOMINANCE: 'Domínio de construtor',
};

export function IntelligenceArchiveView({
  selectedYear,
  onSelectDriver,
  onSelectConstructor,
}) {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [selectedInsight, setSelectedInsight] = useState(null);
  const highlightedRowRef = useRef(null);

  const season = getSeasonData(selectedYear);

  useEffect(() => {
    if (selectedInsight && highlightedRowRef.current) {
      const timer = setTimeout(() => {
        highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [selectedInsight]);

  useEffect(() => {
    if (!season) return;
    const evts = [];
    const completedRaces = season.races.filter((r) => r.results && r.results.race);
    for (let round = 1; round <= completedRaces.length; round++) {
      const archive = getIntelligenceArchiveForRound(selectedYear, round);
      if (archive.items.length > 0) evts.push(...archive.items);
    }
    setEvents(evts.reverse());
  }, [selectedYear, season]);

  const completedRaces = season?.races.filter((r) => r.results && r.results.race) || [];
  const gpGroups = completedRaces.map((e) => e.gp_nome).reverse();

  const filteredEvents = events.filter((e) => {
    if (filter === 'DRIVERS') return e.type === 'DRIVER';
    if (filter === 'TEAMS') return e.type === 'CONSTRUCTOR';
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Pós-GP <span className="mx-1.5 text-zinc-600">·</span> Temporada {selectedYear}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Insights &amp; Marcos
          </h1>
          <p className="text-sm text-zinc-400 max-w-2xl">
            Quebras de marca, avanços em rankings históricos e marcos detectados após cada Grande Prêmio.
          </p>
        </div>

        <div className="flex items-center gap-5 border-b border-white/[0.07] md:border-b-0">
          {[
            { id: 'ALL', label: `Todos (${events.length})` },
            { id: 'DRIVERS', label: 'Pilotos' },
            { id: 'TEAMS', label: 'Construtores' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`relative pb-2 md:pb-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === tab.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {tab.label}
              {filter === tab.id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Events Stream */}
      <div className="space-y-8">
        {gpGroups.map((gpName) => {
          const gpEvents = filteredEvents.filter((e) => e.gpName === gpName);
          if (gpEvents.length === 0) return null;

          return (
            <div key={gpName} className="space-y-3">
              <div className="flex items-baseline justify-between pb-2.5 border-b border-white/[0.07]">
                <h2 className="font-display text-xl font-bold text-white uppercase tracking-tight">
                  {gpName}
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {gpEvents.length} {gpEvents.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {gpEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => setSelectedInsight(evt)}
                    className="text-left group bg-transparent border-t border-b border-white/[0.07] hover:bg-white/[0.025] hover:border-white/[0.2] rounded-none p-4 flex flex-col justify-between transition-colors cursor-pointer"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-zinc-500">
                          {CATEGORY_LABELS[evt.category] || 'Pós-GP'}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-white transition-colors" />
                      </div>
                      <h3 className="text-sm font-semibold text-white leading-snug">
                        {evt.headline}
                      </h3>
                      {evt.subtext && (
                        <p className="text-xs text-zinc-400 leading-relaxed">{evt.subtext}</p>
                      )}
                    </div>

                    {evt.recordContext && (
                      <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs gap-2">
                        <span className="text-zinc-500 truncate">{evt.recordContext.metricLabel}</span>
                        <span className="font-mono tabular-nums font-semibold text-white shrink-0">
                          <span className="text-zinc-500 font-normal">{evt.recordContext.previousValue}</span>
                          <span className="mx-1.5 text-zinc-600">→</span>
                          {evt.recordContext.newValue}
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        {filteredEvents.length === 0 && (
          <div className="py-16 px-6 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none text-center space-y-2">
            <BarChart2 className="w-7 h-7 text-zinc-600 mx-auto" />
            <p className="text-sm text-zinc-400">
              Nenhum insight registrado com os filtros selecionados.
            </p>
          </div>
        )}
      </div>

      {/* Minimal Modal */}
      {selectedInsight && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedInsight(null)}
        >
          <div
            className="bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.09] rounded-none max-w-2xl w-full max-h-[88vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-white/[0.07] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] text-zinc-500">
                  {CATEGORY_LABELS[selectedInsight.category] || 'Pós-GP'}
                  <span className="mx-1.5 text-zinc-700">·</span>
                  {selectedInsight.gpName}
                  <span className="mx-1.5 text-zinc-700">·</span>
                  {selectedInsight.year}
                </p>
                <h3 className="font-display text-2xl font-extrabold text-white uppercase tracking-tight leading-tight">
                  {selectedInsight.headline}
                </h3>
                {selectedInsight.subtext && (
                  <p className="text-xs text-zinc-400">{selectedInsight.subtext}</p>
                )}
              </div>
              <button
                onClick={() => setSelectedInsight(null)}
                className="p-1.5 rounded-none text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto custom-scrollbar space-y-6 flex-1">
              {selectedInsight.recordContext ? (
                <>
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-zinc-400">
                      {selectedInsight.recordContext.recordTitle}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-3 border-y border-white/[0.06]">
                      <div>
                        <div className="text-[11px] text-zinc-500">Anterior</div>
                        <div className="font-mono tabular-nums text-xl font-semibold text-zinc-300 mt-0.5">
                          {selectedInsight.recordContext.previousValue}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-zinc-500">Nova marca</div>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="font-mono tabular-nums text-xl font-bold text-white">
                            {selectedInsight.recordContext.newValue}
                          </span>
                          {selectedInsight.recordContext.delta && (
                            <span className="font-mono text-xs text-zinc-400">
                              {selectedInsight.recordContext.delta}
                            </span>
                          )}
                        </div>
                      </div>
                      {selectedInsight.recordContext.newRank && (
                        <div>
                          <div className="text-[11px] text-zinc-500">Posição histórica</div>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="font-mono tabular-nums text-xl font-bold text-white">
                              #{selectedInsight.recordContext.newRank}
                            </span>
                            {selectedInsight.recordContext.previousRank && (
                              <span className="text-xs text-zinc-500">
                                era #{selectedInsight.recordContext.previousRank}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {selectedInsight.recordContext.overtakenName && (
                      <p className="text-xs text-zinc-400">
                        Ultrapassou no ranking:{' '}
                        <strong className="text-white font-semibold">
                          {selectedInsight.recordContext.overtakenName}
                        </strong>
                      </p>
                    )}
                  </div>

                  {selectedInsight.recordContext.historicalRankingTable?.length > 0 && (() => {
                    const table = selectedInsight.recordContext.historicalRankingTable;
                    return (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-zinc-300">
                          Ranking histórico no momento do GP
                        </h4>
                        <div className="border border-white/[0.07] rounded-none overflow-hidden">
                          <div className="max-h-64 overflow-y-auto custom-scrollbar">
                            <table className="w-full text-left text-xs">
                              <thead className="sticky top-0 bg-[#131316] border-b border-white/[0.07] text-zinc-500 text-[11px]">
                                <tr>
                                  <th className="py-2 px-4 w-12 text-center">#</th>
                                  <th className="py-2 px-4">Piloto / Equipe</th>
                                  <th className="py-2 px-4 text-right">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/[0.05]">
                                {table.map((row) => {
                                  const isTarget = row.isHighlighted;
                                  return (
                                    <tr
                                      key={row.rank + row.name}
                                      ref={isTarget ? highlightedRowRef : null}
                                      className={
                                        isTarget ? 'bg-white/[0.06] text-white font-semibold' : 'text-zinc-300'
                                      }
                                    >
                                      <td className="py-2 px-4 text-center font-mono tabular-nums text-zinc-500">
                                        {row.rank}
                                      </td>
                                      <td className="py-2 px-4">{row.name}</td>
                                      <td className="py-2 px-4 text-right font-mono tabular-nums">
                                        {row.value}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : (
                <p className="text-xs text-zinc-500 text-center py-8">
                  Dados consolidados para este GP.
                </p>
              )}
            </div>

            {(selectedInsight.driverSigla || selectedInsight.teamName) && (
              <div className="px-5 py-3.5 border-t border-white/[0.07] flex items-center justify-end gap-3">
                {selectedInsight.driverSigla && onSelectDriver && (
                  <button
                    onClick={() => {
                      const sigla = selectedInsight.driverSigla;
                      setSelectedInsight(null);
                      onSelectDriver(sigla);
                    }}
                    className="px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    Ver piloto <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {selectedInsight.teamName && onSelectConstructor && (
                  <button
                    onClick={() => {
                      const team = selectedInsight.teamName;
                      setSelectedInsight(null);
                      onSelectConstructor(team);
                    }}
                    className="px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    Ver equipe <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
