// src/components/DriversHub.jsx - Comprehensive Driver Catalog & History
import React, { useState, useMemo } from 'react';
import {
  Search,
  Trophy,
  Award,
  Flag,
  Zap,
  ChevronRight,
  Filter,
  ArrowUpDown,
  Sparkles,
  Timer,
  TrendingUp,
  Activity,
  BarChart2,
} from 'lucide-react';
import { getAllTimeHallOfFame } from '../services/f1DataEngine';
import { CustomSelect } from './CustomControls';

export function DriversHub({ onSelectDriver }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [eraFilter, setEraFilter] = useState('all');
  const [sortBy, setSortBy] = useState('goatScore');

  const allDrivers = useMemo(() => {
    return getAllTimeHallOfFame();
  }, []);

  const filteredAndSortedDrivers = useMemo(() => {
    return allDrivers
      .filter((d) => {
        const matchesSearch =
          d.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
          d.pais.toLowerCase().includes(searchTerm.toLowerCase()) ||
          d.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (d.equipeAtual && d.equipeAtual.toLowerCase().includes(searchTerm.toLowerCase()));

        if (!matchesSearch) return false;

        if (eraFilter === 'modern') return d.isActiveInCurrentEra;
        if (eraFilter === 'historical') return !d.isActiveInCurrentEra;
        if (eraFilter === 'champions') return d.titulos > 0;
        if (eraFilter === 'top_goat') return (d.goatScore || 0) >= 88;

        return true;
      })
      .sort((a, b) => {
        const valA = a[sortBy] ?? 0;
        const valB = b[sortBy] ?? 0;
        if (valB !== valA) return valB - valA;
        if (b.titulos !== a.titulos) return b.titulos - a.titulos;
        return b.vitorias - a.vitorias;
      });
  }, [allDrivers, searchTerm, eraFilter, sortBy]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Banner */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-6 sm:p-8 relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="text-xs font-medium text-zinc-400">
              Arquivo Histórico & Grid Oficial
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight mt-1">
              Pilotos da Fórmula 1
            </h2>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
              Histórico completo de pilotos, taxas de conversão, pontuação composta e desempenho por temporada.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <div className="text-[11px] text-zinc-500">Registrados</div>
              <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-0.5">
                {allDrivers.length}
              </div>
            </div>
            <div className="w-px h-9 bg-white/[0.08]" />
            <div>
              <div className="text-[11px] text-zinc-500">Campeões</div>
              <div className="font-display text-3xl font-extrabold text-amber-400 tabular-nums mt-0.5">
                {allDrivers.filter((d) => d.titulos > 0).length}
              </div>
            </div>
            <div className="w-px h-9 bg-white/[0.08]" />
            <div>
              <div className="text-[11px] text-zinc-500">Grid Atual</div>
              <div className="font-display text-3xl font-extrabold text-white tabular-nums mt-0.5">
                {allDrivers.filter((d) => d.isActiveInCurrentEra).length}
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters Bar */}
        <div className="mt-8 pt-6 border-t border-white/[0.07] flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por nome, país, sigla (ex: HAM, SEN, MSC) ou equipe..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#050506] border border-white/[0.07] rounded-none text-xs font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-[#050506] p-1 border border-white/[0.07] rounded-none">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'champions', label: 'Campeões' },
                { id: 'top_goat', label: 'Top Ranking' },
                { id: 'modern', label: 'Grid Atual' },
                { id: 'historical', label: 'Lendas' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setEraFilter(f.id)}
                  className={`px-3 py-1.5 rounded-none text-xs font-bold transition font-mono ${
                    eraFilter === f.id
                      ? 'bg-white/[0.06] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-zinc-500 font-mono hidden sm:inline">Ordenar por:</span>
              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                options={[
                  { value: 'goatScore', label: 'Rating All-Time' },
                  { value: 'titulos', label: 'Títulos Mundiais' },
                  { value: 'vitorias', label: 'Vitórias' },
                  { value: 'podiums', label: 'Pódios' },
                  { value: 'poles', label: 'Pole Positions' },
                  { value: 'win_rate', label: '% Vitórias (Win Rate)' },
                  { value: 'corridas', label: 'GPs Disputados' },
                  { value: 'pontos', label: 'Pontos Totais' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredAndSortedDrivers.map((driver) => {
          const isChamp = driver.titulos > 0;
          return (
            <div
              key={driver.id + driver.nome}
              onClick={() => onSelectDriver(driver)}
              className="group bg-transparent border-t border-b border-white/[0.07] hover:bg-white/[0.025] hover:border-white/[0.2] rounded-none p-5 transition-colors cursor-pointer flex flex-col justify-between relative overflow-hidden"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-none bg-[#131316] border border-white/[0.07] group-hover:border-[#e10600]/60 transition-colors flex flex-col items-center justify-center font-mono font-bold text-white shrink-0">
                      <span className="text-[9px] text-zinc-500 leading-none">
                        {driver.numero ? `#${driver.numero}` : 'F1'}
                      </span>
                      <span className="text-xs font-extrabold mt-0.5">{driver.id}</span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold text-white uppercase tracking-tight group-hover:text-[#e10600] transition-colors leading-tight truncate">
                        {driver.nome}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-zinc-400">
                        <span>{driver.pais}</span>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className={driver.isActiveInCurrentEra ? 'text-emerald-400' : 'text-zinc-500'}>
                          {driver.isActiveInCurrentEra ? 'Ativo' : 'Histórico'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isChamp && (
                      <div className="flex items-center gap-1 text-amber-400 font-mono text-xs font-bold tabular-nums">
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>{driver.titulos}×</span>
                      </div>
                    )}
                    {driver.goatScore && (
                      <div className="text-[11px] font-mono tabular-nums text-zinc-400">
                        {driver.goatRank === 1 ? (
                          <span className="text-amber-400 font-semibold">#1 · {driver.goatScore}</span>
                        ) : (
                          <span>#{driver.goatRank || '—'} · <span className="text-zinc-200">{driver.goatScore}</span></span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3.5 text-xs text-zinc-400 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="truncate">
                    {driver.equipeAtual
                      ? driver.equipeAtual
                      : driver.teamsParticipated.length > 0
                      ? driver.teamsParticipated.slice(0, 2).join(', ')
                      : 'Lenda histórica'}
                  </span>
                  <span className="text-[11px] text-zinc-500 font-mono tabular-nums shrink-0 ml-2">
                    {driver.corridas} GPs
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-x-4 gap-y-3 mt-4 tabular-nums">
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Vitórias</span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-base font-semibold text-white font-mono">{driver.vitorias}</span>
                      <span className="text-[10px] text-zinc-500 font-mono">{driver.win_rate}%</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Pódios</span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-base font-semibold text-white font-mono">{driver.podiums}</span>
                      <span className="text-[10px] text-zinc-500 font-mono">{driver.podium_rate}%</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Poles</span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-base font-semibold text-white font-mono">{driver.poles}</span>
                      <span className="text-[10px] text-zinc-500 font-mono">{driver.pole_rate || 0}%</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Pontos</span>
                    <span className="text-sm font-medium text-zinc-200 font-mono block mt-0.5">{driver.pontos}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Voltas rápidas</span>
                    <span className="text-sm font-medium text-zinc-200 font-mono block mt-0.5">{driver.fastest_laps}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Líder (voltas)</span>
                    <span className="text-sm font-medium text-zinc-200 font-mono block mt-0.5">{driver.laps_led || 0}</span>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-500 tabular-nums">
                    <span>Conversão em pódio</span>
                    <span className="font-mono text-zinc-300">{driver.podium_rate}%</span>
                  </div>
                  <div className="h-1 w-full bg-white/[0.06] rounded-none overflow-hidden">
                    <div
                      className="h-full bg-[#e10600] rounded-full"
                      style={{ width: `${Math.min(100, driver.podium_rate)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-medium text-zinc-400 group-hover:text-white transition-colors">
                <span>Ver perfil completo</span>
                <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
