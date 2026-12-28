// src/components/TopTeamSeasonsView.tsx
// Top 50 Maiores Equipes & Temporadas da História da F1
// Visual editorial minimalista unificado (#050506 / #0c0c0e / hairline dividers)

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Search,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import {
  getTop50TeamSeasons,
  filterAndSortTeamSeasons,
  getConstructorPalette,
  TeamSeasonEntry,
} from '../services/topTeamSeasonsEngine';
import { TeamLogo } from './TeamLogo';

interface TopTeamSeasonsViewProps {
  onSelectSeason?: (year: number) => void;
  onSelectDriverModal?: (siglaOrId: string) => void;
  onSelectConstructorModal?: (teamName: string) => void;
}

const SORT_OPTIONS: Array<{
  id: 'rank' | 'wins' | 'win_rate' | 'one_two' | 'titles';
  label: string;
}> = [
  { id: 'rank', label: 'Rank' },
  { id: 'wins', label: 'Vitórias' },
  { id: 'win_rate', label: '% Vitórias' },
  { id: 'one_two', label: 'Dobradinhas' },
  { id: 'titles', label: 'Títulos' },
];

const AVAILABLE_ERAS = [
  { id: 'all', label: 'Todas as eras' },
  { id: 'V6 Turbo-Híbrida', label: 'V6 Híbrida (2014+)' },
  { id: 'Era V8 Atmosférica', label: 'V8 Aspirado (2006–2013)' },
  { id: 'Era V10 de Ouro', label: 'V10 de Ouro (1995–2005)' },
  { id: 'Era V10 / V12 Clássica', label: 'V10 / V12 (1989–1994)' },
  { id: 'Primeira Era Turbo', label: 'Turbo Clássico (1977–1988)' },
  { id: 'Era Cosworth 3.0L', label: 'Cosworth DFV (1966–1976)' },
  { id: 'Era Fundacional (1950–1960)', label: 'Era Clássica (1950–1965)' },
];

export function TopTeamSeasonsView({
  onSelectSeason,
  onSelectDriverModal,
  onSelectConstructorModal,
}: TopTeamSeasonsViewProps) {
  const [teamSeasons, setTeamSeasons] = useState<TeamSeasonEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<TeamSeasonEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rank' | 'wins' | 'win_rate' | 'titles' | 'poles' | 'one_two'>('rank');
  const [selectedEra, setSelectedEra] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setIsLoading(true);
      try {
        const data = await getTop50TeamSeasons();
        if (isMounted) {
          setTeamSeasons(data);
          if (data.length > 0) {
            setSelectedEntry(data[0]);
          }
        }
      } catch (err) {
        console.error('Falha ao carregar top 50 equipes:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredList = useMemo(() => {
    return filterAndSortTeamSeasons(teamSeasons, searchQuery, sortBy, selectedEra);
  }, [teamSeasons, searchQuery, sortBy, selectedEra]);

  useEffect(() => {
    if (filteredList.length > 0) {
      const stillInList = filteredList.find((e) => e.entry_id === selectedEntry?.entry_id);
      if (!stillInList) {
        setSelectedEntry(filteredList[0]);
      }
    }
  }, [filteredList]);

  const uniqueConstructorsCount = useMemo(() => {
    const set = new Set(teamSeasons.map((t) => t.constructor.name));
    return set.size;
  }, [teamSeasons]);

  const verifiedRecords = useMemo(() => {
    if (!selectedEntry?.record_cards) return [];
    return selectedEntry.record_cards.filter(
      (rc) => rc.record_status !== 'broken_historical_milestone' && !rc.superseded_by
    );
  }, [selectedEntry]);

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-zinc-400">
            Histórico <span className="text-zinc-600 mx-1">·</span> Construtores <span className="text-zinc-600 mx-1">·</span> Ranking All-Time
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight uppercase">
            Top 50 Equipes &amp; Temporadas
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            As campanhas mais dominantes da Fórmula 1 desde 1950. Cada entrada reúne equipe e ano, avaliada por vitórias, títulos e contexto da época.
          </p>
        </div>

        {/* Unboxed inline stats */}
        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">50</div>
            <div className="text-[11px] text-zinc-500">Temporadas</div>
          </div>
          <div className="w-px h-7 bg-white/[0.08]" />
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">
              {uniqueConstructorsCount || 14}
            </div>
            <div className="text-[11px] text-zinc-500">Construtores</div>
          </div>
          <div className="w-px h-7 bg-white/[0.08]" />
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">1950+</div>
            <div className="text-[11px] text-zinc-500">Acervo</div>
          </div>
        </div>
      </div>

      {/* Controls: Search, Underline Sort Tabs & Era Select */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4 overflow-x-auto border-b border-white/[0.07] lg:border-b-0">
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setSortBy(opt.id)}
                className={`relative pb-2.5 lg:pb-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {opt.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar equipe, piloto ou chassi..."
              className="w-full pl-9 pr-3 py-2 bg-transparent border-b border-white/[0.14] focus:border-white/25 rounded-none text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none transition-colors"
            />
          </div>

          <select
            value={selectedEra}
            onChange={(e) => setSelectedEra(e.target.value)}
            className="bg-transparent border-b border-white/[0.14] focus:border-white/25 text-zinc-300 text-xs rounded-none px-3 py-2 focus:outline-none transition-colors cursor-pointer"
          >
            {AVAILABLE_ERAS.map((era) => (
              <option key={era.id} value={era.id} className="bg-[#0c0c0e]">
                {era.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split View: Equal height, clean hairline surfaces */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Clean Ranked List */}
        <div className="lg:col-span-7 flex flex-col bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden lg:h-[760px]">
          <div className="grid grid-cols-12 gap-2 px-4 py-3 border-b border-white/[0.07] text-[11px] font-medium text-zinc-500 shrink-0">
            <div className="col-span-1 text-center">#</div>
            <div className="col-span-7">Equipe &amp; Temporada</div>
            <div className="col-span-2 text-center">Títulos</div>
            <div className="col-span-2 text-right">% Vit.</div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] custom-scrollbar">
            {isLoading ? (
              <div className="p-16 text-center space-y-3">
                <div className="w-6 h-6 border-2 border-white/15 border-t-[#e10600] rounded-full animate-spin mx-auto" />
                <p className="text-xs text-zinc-500">Carregando temporadas...</p>
              </div>
            ) : filteredList.length === 0 ? (
              <div className="p-16 text-center space-y-1.5">
                <p className="text-sm font-semibold text-white">Nenhuma temporada encontrada</p>
                <p className="text-xs text-zinc-500">Ajuste a busca ou o filtro de era.</p>
              </div>
            ) : (
              filteredList.map((entry) => {
                const isSelected = selectedEntry?.entry_id === entry.entry_id;
                const isChampionDouble = entry.championship.both_titles;
                const isConstructorsOnly =
                  entry.championship.constructors_championship_title &&
                  !entry.championship.drivers_championship_winner;
                const palette = getConstructorPalette(entry.constructor.name);

                return (
                  <button
                    key={entry.entry_id}
                    type="button"
                    onClick={() => setSelectedEntry(entry)}
                    className={`w-full text-left grid grid-cols-12 gap-2 items-center px-4 py-3 cursor-pointer transition-colors relative ${
                      isSelected ? 'bg-white/[0.05]' : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    {isSelected && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r"
                        style={{ backgroundColor: palette.primary || '#e10600' }}
                      />
                    )}

                    {/* Rank */}
                    <div className="col-span-1 text-center font-mono tabular-nums text-xs">
                      <span
                        className={
                          entry.rank === 1
                            ? 'text-white font-bold'
                            : isSelected
                            ? 'text-zinc-200 font-semibold'
                            : 'text-zinc-500'
                        }
                      >
                        {entry.rank}
                      </span>
                    </div>

                    {/* Team & Meta */}
                    <div className="col-span-7 flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 flex items-center justify-center shrink-0 opacity-90">
                        <TeamLogo
                          siglaOrName={entry.constructor.name}
                          className="w-6 h-6 object-contain"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="text-sm font-semibold text-white truncate">
                            {entry.constructor.name}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-zinc-400 shrink-0">
                            {entry.season}
                          </span>
                          {entry.isModernAutomated && (
                            <span className="text-[10px] text-zinc-500 shrink-0 hidden sm:inline">
                              · Híbrida
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-500 truncate mt-0.5">
                          {entry.drivers.map((d) => d.name.split(' ').pop()).join(', ')}
                          <span className="mx-1.5 text-zinc-700">·</span>
                          <span className="font-mono text-[11px]">{entry.technical_package.chassis}</span>
                        </div>
                      </div>
                    </div>

                    {/* Titles (quiet icon count, zero yellow pill box) */}
                    <div className="col-span-2 flex items-center justify-center gap-1">
                      {isChampionDouble ? (
                        <span
                          className="inline-flex items-center gap-0.5 text-zinc-200"
                          title="Construtores + Pilotos"
                        >
                          <Trophy className="w-3.5 h-3.5 text-zinc-200" />
                          <Trophy className="w-3.5 h-3.5 text-zinc-400" />
                        </span>
                      ) : isConstructorsOnly ? (
                        <span title="Construtores">
                          <Trophy className="w-3.5 h-3.5 text-zinc-400" />
                        </span>
                      ) : entry.championship.drivers_championship_winner ? (
                        <span title={`Pilotos: ${entry.championship.drivers_championship_winner}`}>
                          <Trophy className="w-3.5 h-3.5 text-zinc-400" />
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-700">—</span>
                      )}
                    </div>

                    {/* Win rate */}
                    <div className="col-span-2 text-right font-mono tabular-nums">
                      <div className="text-xs font-semibold text-white">
                        {entry.statistics.win_rate_percent_of_team_entered_gps.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {entry.statistics.team_race_wins}/{entry.statistics.championship_rounds}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Editorial Detail Panel (flat, zero nested mini-cards) */}
        <div className="lg:col-span-5 flex flex-col bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden lg:h-[760px]">
          <AnimatePresence mode="wait">
            {selectedEntry ? (
              <motion.div
                key={selectedEntry.entry_id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                {/* Header */}
                <div
                  className="p-5 border-b border-white/[0.07] shrink-0"
                  style={{
                    borderTop: `2px solid ${getConstructorPalette(selectedEntry.constructor.name).primary || '#e10600'}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-[11px] text-zinc-400 font-medium">
                        Rank <span className="font-mono text-white">#{selectedEntry.rank}</span>
                        <span className="mx-1.5 text-zinc-600">·</span>
                        {selectedEntry.profile.era}
                        <span className="mx-1.5 text-zinc-600">·</span>
                        <span className="tabular-nums">{selectedEntry.scope.season_rounds} GPs</span>
                      </p>

                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <h2
                          onClick={() =>
                            onSelectConstructorModal &&
                            onSelectConstructorModal(selectedEntry.constructor.name)
                          }
                          className={`font-display text-3xl font-extrabold text-white uppercase tracking-tight leading-none ${
                            onSelectConstructorModal ? 'cursor-pointer hover:text-zinc-300 transition-colors' : ''
                          }`}
                        >
                          {selectedEntry.constructor.name}
                        </h2>
                        <span className="font-display text-2xl font-bold text-zinc-400 tabular-nums leading-none">
                          {selectedEntry.season}
                        </span>
                      </div>
                    </div>

                    <div className="w-11 h-11 flex items-center justify-center shrink-0 opacity-95">
                      <TeamLogo
                        siglaOrName={selectedEntry.constructor.name}
                        className="w-10 h-10 object-contain"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed mt-3">
                    {selectedEntry.profile.tagline}
                  </p>

                  {onSelectSeason && (
                    <button
                      onClick={() => onSelectSeason(selectedEntry.season)}
                      className="w-full mt-4 py-2 px-3 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Abrir temporada {selectedEntry.season} no calendário</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Scrollable Hairline Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 custom-scrollbar">
                  {/* Unboxed Tabular Stats Grid */}
                  <div>
                    <div className="flex items-baseline justify-between mb-3">
                      <h3 className="text-xs font-semibold text-zinc-300">Estatísticas da temporada</h3>
                      <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                        Índice {selectedEntry.statistics.dominance_score || '—'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-x-4 gap-y-4 py-3 border-y border-white/[0.06]">
                      <div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {selectedEntry.statistics.team_race_wins}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          Vitórias / {selectedEntry.statistics.championship_rounds}
                        </div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {selectedEntry.statistics.win_rate_percent_of_team_entered_gps.toFixed(1)}%
                        </div>
                        <div className="text-[11px] text-zinc-500">Conversão</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {selectedEntry.statistics.team_pole_positions}
                        </div>
                        <div className="text-[11px] text-zinc-500">Poles</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {selectedEntry.statistics.team_one_two_finishes ?? '—'}
                        </div>
                        <div className="text-[11px] text-zinc-500">Dobradinhas</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {selectedEntry.statistics.team_podium_finishes}
                        </div>
                        <div className="text-[11px] text-zinc-500">Pódios</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white">
                          {selectedEntry.statistics.official_constructors_points !== null
                            ? selectedEntry.statistics.official_constructors_points
                            : '—'}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {selectedEntry.statistics.official_constructors_points !== null ? 'Pontos' : 'Pré-1958'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Drivers Lineup */}
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-300 mb-2">Formação de pilotos</h3>
                    <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                      {selectedEntry.drivers.map((driver) => {
                        const isChampion =
                          selectedEntry.championship.drivers_championship_winner === driver.name;
                        return (
                          <div
                            key={driver.name}
                            onClick={() =>
                              onSelectDriverModal &&
                              onSelectDriverModal(driver.sigla || driver.name)
                            }
                            className="flex items-center justify-between py-2.5 gap-3 hover:bg-white/[0.02] -mx-2 px-2 rounded-none transition-colors cursor-pointer group"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-white truncate group-hover:text-[#e10600] transition-colors">
                                  {driver.name}
                                </span>
                                {isChampion && (
                                  <span className="text-[11px] text-zinc-400 shrink-0">
                                    · Campeão
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-500">{driver.nationality}</div>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <div className="text-xs font-semibold text-zinc-200">
                                {driver.wins} vit · {driver.poles} poles
                              </div>
                              <div className="text-[11px] text-zinc-500">
                                {driver.points} pts · {driver.podiums} pódios
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Technical Package */}
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-300 mb-2">Pacote técnico</h3>
                    <dl className="divide-y divide-white/[0.06] border-t border-white/[0.06] text-xs">
                      <div className="flex items-baseline justify-between gap-4 py-2">
                        <dt className="text-zinc-500 shrink-0">Chassi</dt>
                        <dd className="font-mono font-semibold text-white text-right">
                          {selectedEntry.technical_package.chassis}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4 py-2">
                        <dt className="text-zinc-500 shrink-0">Motor</dt>
                        <dd className="text-zinc-200 text-right font-medium">
                          {selectedEntry.technical_package.engine}
                        </dd>
                      </div>
                      {selectedEntry.technical_package.technical_director_or_designer && (
                        <div className="flex items-baseline justify-between gap-4 py-2">
                          <dt className="text-zinc-500 shrink-0">Direção técnica</dt>
                          <dd className="text-zinc-200 text-right">
                            {selectedEntry.technical_package.technical_director_or_designer}
                          </dd>
                        </div>
                      )}
                    </dl>
                    {selectedEntry.technical_package.technical_description && (
                      <p className="text-xs text-zinc-500 leading-relaxed pt-2">
                        {selectedEntry.technical_package.technical_description}
                      </p>
                    )}
                  </div>

                  {/* Verified Historical Records */}
                  {verifiedRecords.length > 0 && (
                    <div>
                      <div className="flex items-baseline justify-between mb-2">
                        <h3 className="text-xs font-semibold text-zinc-300">Recordes históricos</h3>
                        <span className="text-[11px] text-zinc-500 tabular-nums">
                          {verifiedRecords.length} {verifiedRecords.length === 1 ? 'marco' : 'marcos'}
                        </span>
                      </div>
                      <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                        {verifiedRecords.map((rc) => (
                          <div key={rc.id} className="py-2.5 space-y-0.5">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="text-xs font-medium text-zinc-200 leading-snug">
                                {rc.label}
                              </span>
                              <span className="text-xs font-mono font-semibold text-white shrink-0 tabular-nums">
                                {rc.display_value}
                              </span>
                            </div>
                            {rc.note && (
                              <p className="text-[11px] text-zinc-500 leading-relaxed">{rc.note}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Highlights */}
                  {selectedEntry.profile.highlights && selectedEntry.profile.highlights.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-zinc-300 mb-2">Destaques</h3>
                      <ul className="space-y-1.5 border-t border-white/[0.06] pt-2.5 text-xs text-zinc-400">
                        {selectedEntry.profile.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2 leading-relaxed">
                            <span className="w-1 h-1 rounded-full bg-slate-600 shrink-0 mt-1.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
