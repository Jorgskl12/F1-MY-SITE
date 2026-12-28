// src/components/ConstructorsHub.jsx - Comprehensive Teams Hub & Constructor Archives
import React, { useState, useMemo } from 'react';
import { TeamLogo } from './TeamLogo';
import {
  Search,
  Trophy,
  Award,
  Flag,
  Zap,
  ChevronRight,
  Shield,
  Layers,
  ArrowUpDown,
  Sparkles,
  Users,
} from 'lucide-react';
import { getAllTimeConstructors, getSimulationReferenceYear } from '../services/f1DataEngine';
import { CustomSelect } from './CustomControls';

export function ConstructorsHub({ onSelectConstructor }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [sortBy, setSortBy] = useState('titulos');
  const simYear = useMemo(() => getSimulationReferenceYear(), []);

  const allConstructors = useMemo(() => {
    return getAllTimeConstructors();
  }, []);

  const filteredTeams = useMemo(() => {
    return allConstructors
      .filter((t) => {
        const matchesSearch =
          t.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.pais.toLowerCase().includes(searchTerm.toLowerCase()) ||
          t.era.replace(/Presente/gi, String(simYear)).toLowerCase().includes(searchTerm.toLowerCase());

        if (!matchesSearch) return false;

        if (activeFilter === 'active') return t.isActive;
        if (activeFilter === 'historic') return !t.isActive;
        if (activeFilter === 'champions') return t.titulos > 0;

        return true;
      })
      .sort((a, b) => {
        if (b[sortBy] !== a[sortBy]) {
          return b[sortBy] - a[sortBy];
        }
        if (b.titulos !== a.titulos) return b.titulos - a.titulos;
        return b.vitorias - a.vitorias;
      });
  }, [allConstructors, searchTerm, activeFilter, sortBy]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Banner */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-6 sm:p-8 relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="text-xs font-medium text-zinc-400">
              Equipes & Fabricantes
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight mt-1">
              Construtores da Fórmula 1
            </h2>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
              Histórico de escuderias e montadoras com títulos WCC, vitórias, dobradinhas e desempenho por temporada.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <div className="text-[11px] text-zinc-500">Equipes</div>
              <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-0.5">
                {allConstructors.length}
              </div>
            </div>
            <div className="w-px h-9 bg-white/[0.08]" />
            <div>
              <div className="text-[11px] text-zinc-500">Campeãs</div>
              <div className="font-display text-3xl font-extrabold text-amber-400 tabular-nums mt-0.5">
                {allConstructors.filter((c) => c.titulos > 0).length}
              </div>
            </div>
            <div className="w-px h-9 bg-white/[0.08]" />
            <div>
              <div className="text-[11px] text-zinc-500">Grid Atual</div>
              <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-0.5">
                {allConstructors.filter((c) => c.isActive).length}
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-8 pt-6 border-t border-white/[0.07] flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por equipe, montadora, país ou era..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#050506] border border-white/[0.07] rounded-none text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-[#050506] p-1 border border-white/[0.07] rounded-none">
              {[
                { id: 'all', label: 'Todas' },
                { id: 'champions', label: 'Campeãs WCC' },
                { id: 'active', label: 'Grid Atual' },
                { id: 'historic', label: 'Históricas' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-3 py-1.5 rounded-none text-xs font-bold transition font-mono ${
                    activeFilter === f.id
                      ? 'bg-white/[0.06] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-zinc-500 font-mono hidden sm:inline">Ordenar:</span>
              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                options={[
                  { value: 'titulos', label: 'Títulos WCC' },
                  { value: 'vitorias', label: 'Vitórias' },
                  { value: 'podiums', label: 'Pódios' },
                  { value: 'poles', label: 'Pole Positions' },
                  { value: 'one_two_finishes', label: 'Dobradinhas (1-2)' },
                  { value: 'corridas', label: 'GPs Disputados' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredTeams.map((team) => {
          const isChamp = team.titulos > 0;
          return (
            <div
              key={team.nome}
              onClick={() => onSelectConstructor(team)}
              className="group bg-transparent border-t border-b border-white/[0.07] hover:bg-white/[0.025] hover:border-white/[0.2] rounded-none p-5 transition-colors cursor-pointer flex flex-col justify-between relative overflow-hidden"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-none flex items-center justify-center shrink-0 border border-white/[0.08] bg-[#131316] p-2">
                      <TeamLogo siglaOrName={team.nome} className="w-7 h-7 object-contain" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold text-white uppercase tracking-tight group-hover:text-[#e10600] transition-colors leading-tight truncate">
                        {team.nome}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-zinc-400">
                        <span>{team.pais}</span>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className={team.isActive ? 'text-emerald-400' : 'text-zinc-500'}>
                          {team.isActive ? 'Ativa' : 'Histórica'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isChamp && (
                    <div className="flex items-center gap-1 text-amber-400 font-mono text-xs font-bold tabular-nums shrink-0">
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      <span>{team.titulos}×</span>
                    </div>
                  )}
                </div>

                <div className="mt-3.5 text-xs text-zinc-400 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="truncate text-zinc-500">
                    <span className="text-zinc-300">{team.era.replace(/Presente/gi, String(simYear))}</span>
                  </span>
                  <span className="text-[11px] text-zinc-500 font-mono tabular-nums shrink-0 ml-2">
                    {team.corridas} GPs
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-3 mt-4 tabular-nums">
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Vitórias</span>
                    <span className="text-base font-semibold text-white font-mono mt-0.5 block">{team.vitorias}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Pódios</span>
                    <span className="text-base font-semibold text-white font-mono mt-0.5 block">{team.podiums}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Poles</span>
                    <span className="text-base font-semibold text-white font-mono mt-0.5 block">{team.poles}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">1-2</span>
                    <span className="text-base font-semibold text-zinc-200 font-mono mt-0.5 block">{team.one_two_finishes}</span>
                  </div>
                </div>

                {team.driversEverRaced && team.driversEverRaced.length > 0 && (
                  <div className="mt-4 text-xs text-zinc-500 truncate">
                    {team.driversEverRaced.slice(0, 4).join(', ')}
                    {team.driversEverRaced.length > 4 && ` +${team.driversEverRaced.length - 4}`}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-medium text-zinc-400 group-hover:text-white transition-colors">
                <span>Ver perfil da equipe</span>
                <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
