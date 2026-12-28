import React from 'react';
import { TeamLogo } from './TeamLogo';
import { ModalPortal } from './common/ModalPortal';
import {
  calculateSimulationAge,
  getSimulationReferenceYear,
} from '../services/f1DataEngine';
import { X, Trophy, ChevronRight, Smartphone } from 'lucide-react';

function formatBirthDatePt(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const months = [
    'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
    'jul', 'ago', 'set', 'out', 'nov', 'dez',
  ];
  const monthName = months[parseInt(m, 10) - 1] || m;
  return `${parseInt(d, 10)} ${monthName} ${y}`;
}

export function DriverDetailModal({
  driver,
  onClose,
  onSelectSeason,
  onOpenTikTokStudio,
  referenceYear,
}) {
  if (!driver) return null;

  const simYear = referenceYear || getSimulationReferenceYear();
  const legacy = driver.sourcesBreakdown?.legacy;
  const seasonsBreakdown = driver.sourcesBreakdown?.seasons || {};
  const seasonYears = Object.keys(seasonsBreakdown)
    .map(Number)
    .filter((y) => y <= simYear)
    .sort((a, b) => b - a);

  const birthFormatted = formatBirthDatePt(driver.data_nascimento);
  const simAge = calculateSimulationAge(driver.data_nascimento, simYear);
  const championshipYears = (driver.championshipYears || []).filter((y) => y <= simYear);

  const radar = driver.radar_stats || {
    pace: 90,
    racecraft: 90,
    consistency: 90,
    qualifying: 90,
    wetPerformance: 88,
  };

  const kpis = [
    { label: 'Corridas', value: driver.corridas, sub: `${driver.points_per_race || '—'} pts/GP` },
    { label: 'Vitórias', value: driver.vitorias, sub: `${driver.win_rate || 0}% taxa` },
    { label: 'Pódios', value: driver.podiums, sub: `${driver.podium_rate || 0}% taxa` },
    { label: 'Poles', value: driver.poles, sub: `${driver.pole_rate || 0}% taxa` },
    { label: 'Pontos', value: driver.pontos, sub: `Até ${simYear}` },
    { label: 'V. Lideradas', value: driver.laps_led, sub: 'No topo' },
  ];

  const advancedStats = [
    { label: 'Conversão de Pole', value: `${driver.pole_conversion_rate || 0}%`, sub: `${driver.wins_from_pole || 0} vitórias do P1` },
    { label: 'Hat-Tricks', value: driver.hat_tricks || 0, sub: 'Pole + VR + Vitória' },
    { label: 'Grand Slams', value: driver.grand_slams || 0, sub: 'Pole + VR + Vit + Líder' },
    { label: 'Largadas 1ª Fila', value: driver.front_row_starts || 0, sub: 'Grid P1 ou P2' },
    { label: 'Confiabilidade', value: `${driver.reliability_rate || 100}%`, sub: `${driver.dnfs || 0} abandonos` },
    { label: 'Ultrapassagens', value: driver.overtakes || '—', sub: 'Registradas' },
    { label: 'Top 5', value: driver.top5_finishes || 0, sub: 'Chegadas em P1–P5' },
    { label: 'Top 10', value: driver.top10_finishes || 0, sub: 'Zona de pontos' },
    { label: 'Voltas Rápidas', value: driver.fastest_laps || 0, sub: 'Em corrida' },
  ];

  const ratingBars = [
    { label: 'Ritmo de corrida', value: radar.pace },
    { label: 'Classificação (1 volta)', value: radar.qualifying },
    { label: 'Ultrapassagens & disputa', value: radar.racecraft },
    { label: 'Consistência & gestão', value: radar.consistency },
    { label: 'Desempenho na chuva', value: radar.wetPerformance },
  ];

  return (
    <ModalPortal onClose={onClose}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        />

        <div
          className="relative w-full max-w-5xl bg-[#050506] border border-white/[0.08] rounded-none overflow-hidden flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Dedicated Top Utility Row (zero overlap with content) */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-white/[0.06] bg-[#0c0c0e] shrink-0">
            <div className="text-[11px] font-medium text-zinc-500">
              Perfil de piloto · Temporada de referência{' '}
              <span className="text-zinc-300 font-mono tabular-nums">{simYear}</span>
            </div>
            <div className="flex items-center gap-2">
              {onOpenTikTokStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTikTokStudio(driver.id || driver.sigla);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                  title="Criar pôster 9:16"
                >
                  <Smartphone className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="hidden sm:inline">Card 9:16</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-none hover:bg-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Fechar"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Clean Header Hero */}
          <div className="shrink-0 border-b border-white/[0.07] bg-[#0c0c0e] px-6 sm:px-8 py-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5 min-w-0">
                <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-none bg-[#131316] border border-white/[0.08] flex flex-col items-center justify-center shrink-0">
                  <span className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-none tabular-nums">
                    {driver.numero || driver.id.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-[10px] text-[#e10600] font-mono font-bold uppercase tracking-widest mt-1">
                    {driver.id}
                  </span>
                </div>

                <div className="min-w-0">
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight leading-none truncate">
                    {driver.nome}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-xs text-zinc-400">
                    <span className="text-zinc-200 font-medium">{driver.pais}</span>
                    {birthFormatted && (
                      <>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className="tabular-nums">
                          {birthFormatted}
                          {simAge !== null ? ` (${simAge} anos)` : ''}
                        </span>
                      </>
                    )}
                    {driver.isActiveInCurrentEra && (
                      <>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className="text-emerald-400">Grid ativo</span>
                      </>
                    )}
                    {driver.goatScore && (
                      <>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className="font-mono tabular-nums text-zinc-300">
                          Rank #{driver.goatRank || '—'} ({driver.goatScore} pts)
                        </span>
                      </>
                    )}
                  </div>

                  {(driver.teamsParticipated || []).length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      {driver.teamsParticipated.map((eq) => (
                        <span
                          key={eq}
                          className="inline-flex items-center gap-1.5 text-xs text-zinc-300"
                        >
                          <TeamLogo siglaOrName={eq} className="w-4 h-4 shrink-0" />
                          <span>{eq}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {championshipYears.length > 0 && (
                <div className="flex flex-col md:items-end shrink-0 md:border-l md:border-white/[0.07] md:pl-6">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span className="font-display text-2xl font-extrabold uppercase tracking-tight leading-none">
                      {championshipYears.length}× Campeão Mundial
                    </span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-zinc-400 mt-1.5">
                    {championshipYears.join(' · ')}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-8 bg-[#050506] space-y-6">
            {/* KPI Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {kpis.map((item) => (
                <div
                  key={item.label}
                  className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-4"
                >
                  <div className="text-[11px] text-zinc-500 font-medium">
                    {item.label}
                  </div>
                  <div className="font-display text-3xl font-extrabold text-white tabular-nums leading-tight mt-1">
                    {item.value}
                  </div>
                  <div className="text-[11px] text-zinc-400 font-mono tabular-nums mt-0.5">
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 cols */}
              <div className="lg:col-span-2 space-y-6">
                {/* Advanced Stats */}
                <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6">
                  <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                    Estatísticas de carreira
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5">
                    {advancedStats.map((s) => (
                      <div key={s.label} className="border-t border-white/[0.06] pt-3">
                        <div className="text-[11px] text-zinc-500">{s.label}</div>
                        <div className="font-mono text-xl font-bold text-white tabular-nums mt-0.5">
                          {s.value}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{s.sub}</div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Best Circuits */}
                {driver.best_circuits && driver.best_circuits.length > 0 && (
                  <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6">
                    <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                      Pistas de maior domínio
                    </h3>
                    <div className="divide-y divide-white/[0.06]">
                      {driver.best_circuits.map((circ, idx) => (
                        <div
                          key={idx}
                          className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {circ.gp}
                            </div>
                            <div className="text-xs text-zinc-500 truncate">
                              {circ.circuit}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                            <span className="text-white font-semibold">
                              {circ.wins} vit
                            </span>
                            <span className="text-zinc-600">·</span>
                            <span className="text-zinc-400">
                              {circ.podiums} pód
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column */}
              <div className="space-y-6">
                {/* Performance Ratings */}
                <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6">
                  <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                    Perfil de desempenho
                  </h3>
                  <div className="space-y-3.5">
                    {ratingBars.map((bar) => (
                      <div key={bar.label}>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-zinc-400">{bar.label}</span>
                          <span className="font-mono font-semibold text-white tabular-nums">
                            {bar.value}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#131316] rounded-none overflow-hidden">
                          <div
                            className="h-full bg-[#e10600]/90 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(0, bar.value))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Season History */}
                <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden flex flex-col max-h-[380px]">
                  <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between shrink-0">
                    <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      Histórico por temporada
                    </h3>
                    <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                      {seasonYears.length + (legacy ? 1 : 0)} períodos
                    </span>
                  </div>

                  <div className="divide-y divide-white/[0.06] overflow-y-auto custom-scrollbar flex-1">
                    {seasonYears.map((year) => {
                      const s = seasonsBreakdown[year];
                      const isChamp = championshipYears.includes(year);
                      return (
                        <button
                          key={year}
                          type="button"
                          onClick={() => {
                            if (onSelectSeason) {
                              onSelectSeason(year);
                              onClose();
                            }
                          }}
                          className={`w-full text-left px-5 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                            onSelectSeason ? 'hover:bg-white/[0.04] cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-sm font-semibold tabular-nums ${
                                  isChamp ? 'text-amber-400' : 'text-white'
                                }`}
                              >
                                {year}
                              </span>
                              {isChamp && (
                                <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                              {s.vitorias || 0} vit · {s.podiums || 0} pód · {s.pontos || 0} pts
                            </div>
                          </div>
                          {onSelectSeason && (
                            <ChevronRight className="w-4 h-4 text-zinc-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}

                    {legacy && (
                      <div className="px-5 py-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-zinc-300">
                            1950–2014
                          </span>
                          <span className="text-[11px] text-zinc-500">Legado</span>
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-zinc-500 mt-0.5">
                          {legacy.vitorias || 0} vit · {legacy.podiums || 0} pód · {legacy.pontos || 0} pts
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
