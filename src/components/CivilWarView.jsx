// src/components/CivilWarView.jsx - Duelos Internos de Equipe (Visual Minimalista)
import React, { useState, useMemo } from 'react';
import { Search, Users } from 'lucide-react';
import { getCivilWarDuels, getSeasonData, isSeasonComplete } from '../services/f1DataEngine';

export function CivilWarView({ selectedYear, onSelectDriver }) {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const season = getSeasonData(selectedYear);
  const completedRacesCount = useMemo(() => {
    if (!season?.races) return 0;
    return season.races.filter((r) => r.results && r.results.race).length;
  }, [season]);

  const duels = useMemo(() => {
    if (completedRacesCount === 0) return [];
    return getCivilWarDuels(selectedYear);
  }, [selectedYear, completedRacesCount]);

  const isComplete = isSeasonComplete(selectedYear);

  const filteredDuels = useMemo(() => {
    return duels.filter((d) => {
      const matchesSearch =
        d.equipe.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.driverA.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.driverB.nome.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      if (filter === 'close') return Math.abs(d.driverA.sharePct - d.driverB.sharePct) <= 25;
      if (filter === 'dominant') return Math.abs(d.driverA.sharePct - d.driverB.sharePct) > 25;
      return true;
    });
  }, [duels, searchTerm, filter]);

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Temporada {selectedYear}
            <span className="mx-1.5 text-zinc-600">·</span>
            {isComplete ? 'Encerrada' : completedRacesCount > 0 ? 'Em andamento' : 'Aguardando abertura'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Guerra Civil
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            Confronto direto entre companheiros de equipe em classificação, corrida, divisão de pontos e médias.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">{duels.length}</div>
            <div className="text-[11px] text-zinc-500">Equipes</div>
          </div>
          <div className="w-px h-7 bg-white/[0.08]" />
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">{completedRacesCount}</div>
            <div className="text-[11px] text-zinc-500">Etapas</div>
          </div>
        </div>
      </div>

      {completedRacesCount === 0 ? (
        <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none py-16 px-6 text-center space-y-2">
          <Users className="w-7 h-7 text-zinc-600 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-white uppercase">
            Nenhum duelo em {selectedYear}
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Assim que a primeira etapa da temporada for registrada no Calendário, os confrontos internos aparecerão aqui.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-5 border-b border-white/[0.07] sm:border-b-0">
              {[
                { id: 'all', label: `Todas (${duels.length})` },
                { id: 'close', label: 'Acirradas' },
                { id: 'dominant', label: 'Vantagem sólida' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`relative pb-2 sm:pb-1 text-xs font-medium transition-colors cursor-pointer ${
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

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Buscar equipe ou piloto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-transparent border-b border-white/[0.14] focus:border-white/25 rounded-none text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDuels.map((duel) => {
              const totalQualy = duel.driverA.qualyWins + duel.driverB.qualyWins;
              const qualyPctA = totalQualy > 0 ? Math.round((duel.driverA.qualyWins / totalQualy) * 100) : 50;
              const totalRace = duel.driverA.raceWins + duel.driverB.raceWins;
              const racePctA = totalRace > 0 ? Math.round((duel.driverA.raceWins / totalRace) * 100) : 50;

              return (
                <div
                  key={duel.equipe}
                  className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-4"
                >
                  <div className="flex items-baseline justify-between pb-3 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: duel.corEquipe }}
                      />
                      <h3 className="font-display text-xl font-bold text-white uppercase tracking-tight">
                        {duel.equipe}
                      </h3>
                    </div>
                    <span className="text-[11px] text-zinc-500">{duel.statusLabel}</span>
                  </div>

                  {/* Driver pair (unboxed hairline columns) */}
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => onSelectDriver && onSelectDriver(duel.driverA.sigla)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="text-xs text-zinc-400 group-hover:text-white transition-colors truncate">
                        {duel.driverA.nome} <span className="font-mono text-zinc-600">#{duel.driverA.numero}</span>
                      </div>
                      <div className="font-mono tabular-nums text-2xl font-bold text-white mt-0.5">
                        {duel.driverA.pontos}
                        <span className="text-xs font-normal text-zinc-500 ml-1">pts</span>
                      </div>
                      <div className="text-[11px] text-zinc-500 tabular-nums">
                        {duel.driverA.sharePct}% · {duel.driverA.vitorias} vit
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectDriver && onSelectDriver(duel.driverB.sigla)}
                      className="text-right group cursor-pointer"
                    >
                      <div className="text-xs text-zinc-400 group-hover:text-white transition-colors truncate">
                        <span className="font-mono text-zinc-600">#{duel.driverB.numero}</span> {duel.driverB.nome}
                      </div>
                      <div className="font-mono tabular-nums text-2xl font-bold text-white mt-0.5">
                        {duel.driverB.pontos}
                        <span className="text-xs font-normal text-zinc-500 ml-1">pts</span>
                      </div>
                      <div className="text-[11px] text-zinc-500 tabular-nums">
                        {duel.driverB.sharePct}% · {duel.driverB.vitorias} vit
                      </div>
                    </button>
                  </div>

                  {/* Minimal Hairline Bars */}
                  <div className="space-y-3 pt-3 border-t border-white/[0.06] text-xs">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-500">
                        <span className="font-mono text-zinc-300 tabular-nums">{duel.driverA.sigla} {duel.driverA.qualyWins}</span>
                        <span>Classificação</span>
                        <span className="font-mono text-zinc-300 tabular-nums">{duel.driverB.qualyWins} {duel.driverB.sigla}</span>
                      </div>
                      <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden flex">
                        <div className="h-full bg-[#e10600]" style={{ width: `${qualyPctA}%` }} />
                        <div className="h-full bg-slate-500" style={{ width: `${100 - qualyPctA}%` }} />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-500">
                        <span className="font-mono text-zinc-300 tabular-nums">{duel.driverA.sigla} {duel.driverA.raceWins}</span>
                        <span>Corrida</span>
                        <span className="font-mono text-zinc-300 tabular-nums">{duel.driverB.raceWins} {duel.driverB.sigla}</span>
                      </div>
                      <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden flex">
                        <div className="h-full bg-[#e10600]" style={{ width: `${racePctA}%` }} />
                        <div className="h-full bg-slate-500" style={{ width: `${100 - racePctA}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 text-[11px] text-zinc-500 font-mono tabular-nums">
                      <span>Grid médio: P{duel.driverA.avgGrid.toFixed(1)} vs P{duel.driverB.avgGrid.toFixed(1)}</span>
                      <span>Chegada: P{duel.driverA.avgFinish.toFixed(1)} vs P{duel.driverB.avgFinish.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
