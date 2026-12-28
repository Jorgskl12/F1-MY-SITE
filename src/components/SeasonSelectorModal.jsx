import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ModalPortal } from './common/ModalPortal';
import { Search, ChevronRight, X } from 'lucide-react';
import { getAllSeasonsSummary } from '../services/f1DataEngine';

export function SeasonSelectorModal({
  isOpen,
  onClose,
  selectedYear,
  onSelectYear,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  const seasonsList = useMemo(() => {
    return getAllSeasonsSummary().sort((a, b) => b.ano - a.ano);
  }, []);

  const filteredSeasons = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return seasonsList.filter((s) => {
      const matchesSearch =
        !q ||
        s.ano.toString().includes(q) ||
        s.nome.toLowerCase().includes(q) ||
        (s.championDriver?.nome.toLowerCase().includes(q) ?? false) ||
        (s.championConstructor?.nome.toLowerCase().includes(q) ?? false) ||
        (s.provisionalLeaderDriver?.nome.toLowerCase().includes(q) ?? false) ||
        (s.provisionalLeaderConstructor?.nome.toLowerCase().includes(q) ?? false);

      if (!matchesSearch) return false;
      if (filterType === 'completed') return s.isComplete;
      if (filterType === 'ongoing') return !s.isComplete;
      return true;
    });
  }, [seasonsList, searchTerm, filterType]);

  if (!isOpen) return null;

  return (
    <ModalPortal onClose={onClose}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-2xl bg-[#0a0a0c]/96 backdrop-blur-xl border border-white/[0.08] rounded-none overflow-hidden flex flex-col max-h-[85vh] shadow-2xl shadow-black/90"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho minimalista */}
          <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-white/[0.07]">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wide leading-none">
                  Arquivo de Temporadas
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {seasonsList.length} {seasonsList.length === 1 ? 'temporada' : 'temporadas'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1.5">
                Escolha uma temporada para explorar resultados, classificação e calendário.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar arquivo de temporadas"
              className="p-2 -mr-1 -mt-1 rounded-none text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Busca hairline e filtros de texto minimalistas */}
          <div className="px-6 py-3.5 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-0 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar ano, campeão ou equipe..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-6 pr-2 py-1.5 bg-transparent border-b border-white/[0.1] focus:border-white/35 text-xs text-white placeholder:text-zinc-600 transition-colors"
                autoFocus
              />
            </div>

            <div className="flex items-center gap-4 shrink-0 text-xs">
              {[
                { id: 'all', label: 'Todas' },
                { id: 'completed', label: 'Concluídas' },
                { id: 'ongoing', label: 'Em andamento' },
              ].map((opt, idx) => (
                <React.Fragment key={opt.id}>
                  {idx > 0 && <span className="text-zinc-800" aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => setFilterType(opt.id)}
                    className={`whitespace-nowrap transition-colors cursor-pointer ${
                      filterType === opt.id
                        ? 'text-white font-semibold'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Lista limpa com divisórias hairline */}
          <div className="overflow-y-auto custom-scrollbar divide-y divide-white/[0.06] flex-1">
            {filteredSeasons.map((s) => {
              const isSelected = s.ano === selectedYear;
              const driverLabel = s.isComplete
                ? s.championDriver?.nome || 'Pendente'
                : s.provisionalLeaderDriver?.nome
                  ? `${s.provisionalLeaderDriver.nome} (líder)`
                  : 'Pendente';
              const teamLabel = s.isComplete
                ? s.championConstructor?.nome || 'Pendente'
                : s.provisionalLeaderConstructor?.nome
                  ? `${s.provisionalLeaderConstructor.nome} (líder)`
                  : 'Pendente';
              const gpsLabel = s.isComplete
                ? `${s.totalGps} GPs`
                : `${s.completedGps}/${s.totalGps} GPs`;

              return (
                <button
                  key={s.ano}
                  type="button"
                  onClick={() => {
                    onSelectYear(s.ano);
                    onClose();
                  }}
                  className={`w-full text-left px-6 py-4 flex items-center justify-between gap-4 transition-colors group ${
                    isSelected
                      ? 'bg-white/[0.04]'
                      : 'hover:bg-white/[0.025]'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-10 font-mono text-sm font-semibold tabular-nums shrink-0 pl-2.5 border-l-2 transition-colors ${
                        isSelected
                          ? 'border-[#e10600] text-white'
                          : 'border-white/[0.08] text-zinc-500 group-hover:border-white/25 group-hover:text-zinc-300'
                      }`}
                    >
                      {s.ano}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <h3 className="text-sm font-semibold text-white truncate">
                          {s.nome}
                        </h3>
                        <span
                          className={`text-[11px] font-medium whitespace-nowrap ${
                            s.isComplete ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {s.isComplete ? 'Concluída' : 'Em andamento'}
                        </span>
                        {isSelected && (
                          <span className="text-[11px] font-medium text-[#ff4d47] whitespace-nowrap">
                            · Selecionada
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap text-xs text-zinc-400 mt-1 tabular-nums">
                        <span>
                          Pilotos: <span className="text-zinc-200">{driverLabel}</span>
                        </span>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span>
                          Equipes: <span className="text-zinc-200">{teamLabel}</span>
                        </span>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span>{gpsLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 group-hover:text-white transition-colors shrink-0">
                    <span className="hidden sm:inline">
                      {isSelected ? 'Aberta' : 'Abrir'}
                    </span>
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}

            {filteredSeasons.length === 0 && (
              <div className="text-center py-14 text-zinc-500 text-xs">
                Nenhuma temporada encontrada para “{searchTerm}”.
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
}
