import React from 'react';
import { TeamLogo } from './TeamLogo';
import { ModalPortal } from './common/ModalPortal';
import { getSimulationReferenceYear } from '../services/f1DataEngine';
import { X, Trophy, ChevronRight, Smartphone } from 'lucide-react';

export function ConstructorDetailModal({
  constructor: team,
  onClose,
  onSelectSeason,
  onOpenTikTokStudio,
  referenceYear,
}) {
  if (!team) return null;

  const simYear = referenceYear || getSimulationReferenceYear();
  const historyYears = Object.keys(team.seasonsHistory || {})
    .map(Number)
    .filter((y) => y <= simYear)
    .sort((a, b) => b - a);
  const championshipYears = (team.championshipYears || []).filter((y) => y <= simYear);

  const radar = team.radar_stats || {
    aerodynamics: 88,
    powerUnit: 90,
    strategy: 88,
    pitCrew: 90,
    reliability: 88,
  };

  const kpis = [
    { label: 'Títulos WCC', value: team.titulos, sub: 'Construtores' },
    { label: 'Títulos WDC', value: team.driver_titles || 0, sub: 'Pilotos' },
    { label: 'Vitórias', value: team.vitorias, sub: 'Em GPs' },
    { label: 'Pódios', value: team.podiums, sub: 'Chegadas' },
    { label: 'Poles', value: team.poles, sub: 'Qualificação' },
    { label: 'Dobradinhas', value: team.one_two_finishes, sub: `${team.one_two_rate || 0}% das vit.` },
  ];

  const advancedStats = [
    { label: '1ª Fila Completa', value: team.front_row_lockouts || 0, sub: 'P1 + P2 na qualy' },
    { label: 'Pit Stop Médio', value: `${team.avg_pitstop_time || 2.25}s`, sub: 'Eficiência de box' },
    { label: 'Confiabilidade', value: `${team.reliability_index || 90}%`, sub: 'Corridas sem quebra' },
    { label: 'Voltas Lideradas', value: team.laps_led || '—', sub: 'Total acumulado' },
    { label: 'Voltas Rápidas', value: team.fastest_laps || '—', sub: 'Em corrida' },
    { label: 'Pontos Totais', value: team.pontos || 0, sub: `Até ${simYear}` },
  ];

  const ratingBars = [
    { label: 'Aerodinâmica & carga', value: radar.aerodynamics },
    { label: 'Unidade de potência', value: radar.powerUnit },
    { label: 'Estratégia de corrida', value: radar.strategy },
    { label: 'Pit crew', value: radar.pitCrew },
    { label: 'Confiabilidade mecânica', value: radar.reliability },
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
          {/* Dedicated Top Utility Row */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-white/[0.06] bg-[#0c0c0e] shrink-0">
            <div className="text-[11px] font-medium text-zinc-500">
              Perfil de construtor · Temporada de referência{' '}
              <span className="text-zinc-300 font-mono tabular-nums">{simYear}</span>
            </div>
            <div className="flex items-center gap-2">
              {onOpenTikTokStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTikTokStudio(null, team.nome);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none bg-white/[0.05] hover:bg-white/[0.1] text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                  title="Criar pôster 9:16 da equipe"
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
                <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-none bg-[#131316] border border-white/[0.08] flex items-center justify-center p-3 shrink-0">
                  <TeamLogo siglaOrName={team.nome} className="w-12 h-12 object-contain" />
                </div>

                <div className="min-w-0">
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight leading-none truncate">
                    {team.nome}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-xs text-zinc-400">
                    <span className="text-zinc-200 font-medium">{team.pais}</span>
                    {team.era && (
                      <>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span>{team.era.replace(/Presente/gi, String(simYear))}</span>
                      </>
                    )}
                    {team.isActive && (
                      <>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className="text-emerald-400">Grid ativo</span>
                      </>
                    )}
                    {team.engine_partners?.[0] && (
                      <>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span>Motor {team.engine_partners[0]}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {championshipYears.length > 0 && (
                <div className="flex flex-col md:items-end shrink-0 md:border-l md:border-white/[0.07] md:pl-6">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span className="font-display text-2xl font-extrabold uppercase tracking-tight leading-none">
                      {championshipYears.length}× Campeã WCC
                    </span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-zinc-400 mt-1.5 max-w-xs md:text-right">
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
                  <div className="text-[11px] text-zinc-500 font-medium">{item.label}</div>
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
                <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6">
                  <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                    Métricas de engenharia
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

                {team.hall_of_fame_drivers && team.hall_of_fame_drivers.length > 0 && (
                  <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6">
                    <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                      Pilotos históricos da equipe
                    </h3>
                    <div className="divide-y divide-white/[0.06]">
                      {team.hall_of_fame_drivers.map((drv, idx) => (
                        <div
                          key={idx}
                          className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {drv.name}
                            </div>
                            <div className="text-xs text-zinc-500">{drv.era}</div>
                          </div>
                          <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                            <span className="text-white font-semibold">
                              {drv.winsWithTeam} vit
                            </span>
                            {drv.titlesWithTeam > 0 && (
                              <>
                                <span className="text-zinc-600">·</span>
                                <span className="text-amber-400 font-semibold">
                                  {drv.titlesWithTeam}× título
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column */}
              <div className="space-y-6">
                <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6">
                  <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-4">
                    Avaliação técnica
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

                {historyYears.length > 0 && (
                  <section className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden flex flex-col max-h-[380px]">
                    <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between shrink-0">
                      <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                        Temporadas registradas
                      </h3>
                      <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                        {historyYears.length} anos
                      </span>
                    </div>

                    <div className="divide-y divide-white/[0.06] overflow-y-auto custom-scrollbar flex-1">
                      {historyYears.map((year) => {
                        const sh = team.seasonsHistory?.[year];
                        if (!sh) return null;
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
                                    sh.isChampion ? 'text-amber-400' : 'text-white'
                                  }`}
                                >
                                  {year}
                                </span>
                                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                                  P{sh.pos} WCC
                                </span>
                                {sh.isChampion && (
                                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                                {sh.pontos} pts · {sh.vitorias} vit · {sh.podiums} pód
                              </div>
                            </div>
                            {onSelectSeason && (
                              <ChevronRight className="w-4 h-4 text-zinc-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
