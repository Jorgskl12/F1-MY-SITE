// src/components/HallOfFame.tsx
import React, { useState, useMemo } from 'react';
import type { HallOfFameDriver } from '../types';
import {
  getAllTimeHallOfFame,
  getSeasonHallOfFame,
  getConstructorSeasonStats,
} from '../services/f1DataEngine';
import { DriverDetailModal } from './DriverDetailModal';
import { ConstructorDetailModal } from './ConstructorDetailModal';
import { CustomCheckbox } from './CustomControls';
import { getAllTimeConstructors } from '../services/f1DataEngine';
import type { ConstructorAllTimeStats } from '../types';
import {
  Trophy,
  Award,
  Zap,
  Flag,
  Rocket,
  Timer,
  Search,
  CheckCircle2,
  SlidersHorizontal,
  Info,
  ChevronRight,
  Shield,
} from 'lucide-react';

interface Props {
  selectedYear: number;
  onSelectYear?: (year: number) => void;
}

type HallMode = 'all-time' | 'temporada';
type MetricTab = 'geral' | 'titulos' | 'vitorias' | 'podiums' | 'poles' | 'overtakes' | 'laps_led' | 'pontos';

export const HallOfFame: React.FC<Props> = ({ selectedYear, onSelectYear }) => {
  const [mode, setMode] = useState<HallMode>('all-time');
  const [metricTab, setMetricTab] = useState<MetricTab>('geral');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<HallOfFameDriver | null>(null);
  const [selectedConstructor, setSelectedConstructor] = useState<ConstructorAllTimeStats | null>(null);
  const [activeOnlyFilter, setActiveOnlyFilter] = useState(false);
  const [viewType, setViewType] = useState<'drivers' | 'constructors'>('drivers');

  const allTimeConstructors = useMemo(() => getAllTimeConstructors(), []);

  // 1. All-Time data (NUNCA depende do selectedYear)
  const allTimeDrivers = useMemo(() => {
    return getAllTimeHallOfFame();
  }, []);

  // 2. Season data (Específica do selectedYear)
  const seasonDrivers = useMemo(() => {
    return getSeasonHallOfFame(selectedYear);
  }, [selectedYear]);

  // Lista base dependendo do modo ativo
  const currentList = mode === 'all-time' ? allTimeDrivers : seasonDrivers;

  // Ordenação de acordo com a aba de métrica
  const sortedList = useMemo(() => {
    let list = [...currentList];

    if (activeOnlyFilter) {
      list = list.filter((d) => d.isActiveInCurrentEra);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (d) =>
          d.nome.toLowerCase().includes(q) ||
          d.pais.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q) ||
          (d.equipeAtual && d.equipeAtual.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => {
      switch (metricTab) {
        case 'titulos':
          return b.titulos !== a.titulos ? b.titulos - a.titulos : b.vitorias - a.vitorias;
        case 'vitorias':
          return b.vitorias !== a.vitorias ? b.vitorias - a.vitorias : b.podiums - a.podiums;
        case 'podiums':
          return b.podiums !== a.podiums ? b.podiums - a.podiums : b.vitorias - a.vitorias;
        case 'poles':
          return b.poles !== a.poles ? b.poles - a.poles : b.vitorias - a.vitorias;
        case 'overtakes':
          return b.overtakes !== a.overtakes ? b.overtakes - a.overtakes : b.pontos - a.pontos;
        case 'laps_led':
          return b.laps_led !== a.laps_led ? b.laps_led - a.laps_led : b.vitorias - a.vitorias;
        case 'pontos':
          return b.pontos !== a.pontos ? b.pontos - a.pontos : b.vitorias - a.vitorias;
        case 'geral':
        default:
          if ((b.goatScore || 0) !== (a.goatScore || 0)) {
            return (b.goatScore || 0) - (a.goatScore || 0);
          }
          if (b.titulos !== a.titulos) return b.titulos - a.titulos;
          if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
          if (b.podiums !== a.podiums) return b.podiums - a.podiums;
          return b.poles - a.poles;
      }
    });

    return list;
  }, [currentList, metricTab, searchTerm, activeOnlyFilter]);

  // Estatísticas de construtores para a temporada selecionada
  const seasonConstructors = useMemo(() => {
    return getConstructorSeasonStats(selectedYear);
  }, [selectedYear]);

  // Top 3 da categoria selecionada
  const top3 = sortedList.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Cabeçalho e seletor de modo */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="text-xs text-zinc-500">
              {mode === 'all-time'
                ? 'Acumulado histórico (1950–2014 + temporadas carregadas)'
                : `Temporada ${selectedYear} (S${selectedYear - 2000})`}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-white uppercase mt-1 leading-none">
              Hall da Fama
            </h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex bg-[#050506] p-0.5 rounded-none border border-white/[0.07]">
              <button
                type="button"
                onClick={() => setMode('all-time')}
                className={`px-3.5 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                  mode === 'all-time'
                    ? 'bg-[#131316] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                All-Time
              </button>
              <button
                type="button"
                onClick={() => setMode('temporada')}
                className={`px-3.5 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                  mode === 'temporada'
                    ? 'bg-[#131316] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Temporada {selectedYear}
              </button>
            </div>

            <div className="inline-flex bg-[#050506] p-0.5 rounded-none border border-white/[0.07]">
              <button
                type="button"
                onClick={() => setViewType('drivers')}
                className={`px-3.5 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                  viewType === 'drivers'
                    ? 'bg-[#131316] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Pilotos
              </button>
              <button
                type="button"
                onClick={() => setViewType('constructors')}
                className={`px-3.5 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                  viewType === 'constructors'
                    ? 'bg-[#131316] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Construtores
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* VISTA DE CONSTRUTORES */}
      {viewType === 'constructors' ? (
        <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.07]">
            <h3 className="text-sm font-semibold text-white">
              {mode === 'all-time'
                ? 'Construtores históricos'
                : `Construtores em ${selectedYear}`}
            </h3>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {mode === 'all-time'
              ? allTimeConstructors.map((team, idx) => (
                  <button
                    key={team.nome}
                    type="button"
                    onClick={() => setSelectedConstructor(team)}
                    className="w-full text-left px-6 py-4 hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="w-6 text-xs font-mono text-zinc-500 tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-white group-hover:text-[#ff4d47] transition-colors truncate">
                            {team.nome}
                          </span>
                          <span className="text-xs text-zinc-500">{team.pais}</span>
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                          {team.vitorias} vitórias · {team.podiums} pódios
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 tabular-nums">
                      <div className="text-right">
                        <span className="text-[11px] text-zinc-500 block">Títulos</span>
                        <span className="font-mono text-base font-semibold text-white">{team.titulos}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                    </div>
                  </button>
                ))
              : seasonConstructors.map((team) => (
                  <button
                    key={team.nome}
                    type="button"
                    onClick={() => {
                      const allTimeMatch = allTimeConstructors.find((c) => c.nome.toLowerCase() === team.nome.toLowerCase());
                      if (allTimeMatch) setSelectedConstructor(allTimeMatch);
                    }}
                    className="w-full text-left px-6 py-4 hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="w-6 text-xs font-mono text-zinc-500 tabular-nums shrink-0">
                        P{team.pos}
                      </span>
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-white group-hover:text-[#ff4d47] transition-colors block truncate">
                          {team.nome}
                        </span>
                        <div className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                          {team.vitorias} vitórias · {team.podiums} pódios · {team.one_two_finishes} dobradinhas
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 tabular-nums">
                      <div className="text-right">
                        <span className="text-[11px] text-zinc-500 block">Pontos</span>
                        <span className="font-mono text-base font-semibold text-white">{team.pontos}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                    </div>
                  </button>
                ))}
          </div>
        </div>
      ) : (
        /* VISTA DE PILOTOS */
        <>
          {/* Abas de métricas */}
          <div className="flex items-center gap-1 border-b border-white/[0.07] overflow-x-auto no-scrollbar">
            {[
              { id: 'geral', label: 'Geral' },
              { id: 'titulos', label: 'Títulos' },
              { id: 'vitorias', label: 'Vitórias' },
              { id: 'podiums', label: 'Pódios' },
              { id: 'poles', label: 'Poles' },
              { id: 'overtakes', label: 'Ultrapassagens' },
              { id: 'laps_led', label: 'Voltas líder' },
              { id: 'pontos', label: 'Pontos' },
            ].map((tab) => {
              const isActive = metricTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMetricTab(tab.id as MetricTab)}
                  className={`px-3.5 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
                    isActive
                      ? 'border-[#e10600] text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Pódio Top 3 minimalista */}
          {top3.length >= 3 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { idx: 1, label: '2º lugar', drv: top3[1] },
                { idx: 0, label: '1º lugar', drv: top3[0] },
                { idx: 2, label: '3º lugar', drv: top3[2] },
              ].map(({ idx, label, drv }) => (
                <button
                  key={drv.id + drv.nome}
                  type="button"
                  onClick={() => setSelectedDriver(drv)}
                  className={`text-left rounded-none p-5 border transition-colors group ${
                    idx === 0
                      ? 'bg-white/[0.03] border-b border-white/[0.2] hover:border-white/[0.24]'
                      : 'bg-transparent border-b border-white/[0.07] hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500 mb-3">
                    <span>{label}</span>
                    <span className="font-mono">{drv.id}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white uppercase tracking-tight group-hover:text-[#ff4d47] transition-colors truncate">
                    {drv.nome}
                  </h3>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    {drv.pais}
                    {drv.isActiveInCurrentEra && ' · Ativo'}
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-baseline justify-between tabular-nums">
                    <span className="text-xs text-zinc-500">
                      {metricTab === 'geral' ? 'Rating' : metricTab === 'titulos' ? 'Títulos' : metricTab === 'vitorias' ? 'Vitórias' : metricTab === 'podiums' ? 'Pódios' : metricTab === 'poles' ? 'Poles' : metricTab === 'overtakes' ? 'Ultrapassagens' : metricTab === 'laps_led' ? 'Voltas' : 'Pontos'}
                    </span>
                    <span className={`font-mono text-2xl font-bold ${idx === 0 ? 'text-white' : 'text-zinc-200'}`}>
                      {metricTab === 'titulos' && drv.titulos}
                      {metricTab === 'vitorias' && drv.vitorias}
                      {metricTab === 'podiums' && drv.podiums}
                      {metricTab === 'poles' && drv.poles}
                      {metricTab === 'overtakes' && drv.overtakes}
                      {metricTab === 'laps_led' && drv.laps_led}
                      {metricTab === 'pontos' && drv.pontos}
                      {metricTab === 'geral' && drv.goatScore}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Filtros e Busca */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar piloto, país ou equipe..."
                className="w-full bg-transparent border-b border-white/[0.14] focus:border-white/25 rounded-none pl-9 pr-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 transition-colors"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              <CustomCheckbox
                checked={activeOnlyFilter}
                onChange={setActiveOnlyFilter}
                label="Apenas grid atual"
              />
              <span className="text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                {sortedList.length} {sortedList.length === 1 ? 'piloto' : 'pilotos'}
              </span>
            </div>
          </div>

          {/* Tabela principal */}
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4 min-w-[200px]">Piloto</th>
                    {metricTab === 'geral' && (
                      <th className="py-3 px-3 text-right">Rating</th>
                    )}
                    <th className="py-3 px-3 text-right">Títulos</th>
                    <th className="py-3 px-3 text-right">Vitórias</th>
                    <th className="py-3 px-3 text-right">Pódios</th>
                    <th className="py-3 px-3 text-right">Poles</th>
                    <th className="py-3 px-3 text-right">GPs</th>
                    <th className="py-3 px-3 text-right">% Vit.</th>
                    <th className="py-3 px-3 text-right">Ultrap.</th>
                    <th className="py-3 px-4 text-right">Pontos</th>
                    <th className="py-3 px-3 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs tabular-nums">
                  {sortedList.map((driver, idx) => (
                    <tr
                      key={driver.id + driver.nome}
                      onClick={() => setSelectedDriver(driver)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 text-center font-mono text-zinc-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-white group-hover:text-[#ff4d47] transition-colors">
                          {driver.nome}
                          <span className="ml-2 font-mono text-[11px] text-zinc-500 font-normal">
                            {driver.pais}
                          </span>
                        </div>
                        {driver.equipeAtual && (
                          <div className="text-[11px] text-zinc-500">{driver.equipeAtual}</div>
                        )}
                      </td>
                      {metricTab === 'geral' && (
                        <td className="py-3 px-3 text-right font-mono font-semibold text-white">
                          {driver.goatScore}
                        </td>
                      )}
                      <td className="py-3 px-3 text-right font-mono text-zinc-200">
                        {driver.titulos > 0 ? driver.titulos : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium text-white">
                        {driver.vitorias}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-300">
                        {driver.podiums}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-300">
                        {driver.poles}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-500">
                        {driver.corridas}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-400">
                        {driver.win_rate}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-400">
                        {driver.overtakes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-zinc-200">
                        {driver.pontos}
                      </td>
                      <td className="py-3 px-3 text-right text-zinc-600 group-hover:text-white transition-colors">
                        <ChevronRight className="w-4 h-4 inline" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal de Detalhes do Piloto com Histórico Acumulado */}
      <DriverDetailModal
        driver={selectedDriver}
        onClose={() => setSelectedDriver(null)}
        onSelectSeason={onSelectYear}
        referenceYear={selectedYear}
      />

      {/* Modal de Detalhes do Construtor */}
      <ConstructorDetailModal
        constructor={selectedConstructor}
        onClose={() => setSelectedConstructor(null)}
        onSelectSeason={onSelectYear}
        referenceYear={selectedYear}
      />
    </div>
  );
};
