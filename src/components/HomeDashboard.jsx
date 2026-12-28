// src/components/HomeDashboard.jsx - Focused, Organized & High-Clarity F1 Dashboard
import React, { useMemo } from 'react';
import { TeamLogo } from './TeamLogo';
import { ChevronRight, ArrowUpRight } from 'lucide-react';
import {
  getLatestRace,
  getNextScheduledRace,
  getDriverSeasonStats,
  getConstructorSeasonStats,
  getSeasonData,
  isSeasonComplete,
} from '../services/f1DataEngine';

export function HomeDashboard({
  selectedYear,
  dataVersion = 0,
  onNavigateTab,
  onOpenSeasonModal,
  onSelectDriverModal,
  onSelectConstructorModal,
}) {
  const season = useMemo(() => getSeasonData(selectedYear), [selectedYear, dataVersion]);
  const isComplete = useMemo(() => isSeasonComplete(selectedYear), [selectedYear, dataVersion]);
  const latest = useMemo(() => getLatestRace(selectedYear), [selectedYear, dataVersion]);
  const nextScheduled = useMemo(() => getNextScheduledRace(selectedYear), [selectedYear, dataVersion]);
  const drivers = useMemo(() => getDriverSeasonStats(selectedYear), [selectedYear, dataVersion]);
  const constructors = useMemo(() => getConstructorSeasonStats(selectedYear), [selectedYear, dataVersion]);

  const totalGps = season?.races?.length || 0;
  const completedGps = season?.races?.filter((r) => r.results && r.results.race).length || 0;
  const remainingGps = Math.max(0, totalGps - completedGps);
  const progressPct = totalGps > 0 ? Math.round((completedGps / totalGps) * 100) : 0;
  const sprintCount = season?.races?.filter((r) => r.is_sprint).length || 0;
  const hasRaceData = completedGps > 0;

  // Group official team roster for pre-season / freshly reset state
  const teamRoster = useMemo(() => {
    if (!season?.equipes || !season?.pilotos) return [];
    const byTeam = new Map();
    Object.entries(season.equipes).forEach(([sigla, team]) => {
      byTeam.set(sigla, {
        sigla,
        nome: team.nome || sigla,
        cor: team.cor || '#64748b',
        pilotos: [],
      });
    });
    Object.entries(season.pilotos).forEach(([sigla, p]) => {
      const entry = byTeam.get(p.equipe_sigla);
      if (entry) {
        entry.pilotos.push({ sigla, nome: p.nome, numero: p.numero });
      }
    });
    return Array.from(byTeam.values());
  }, [season]);

  const totalDrivers = season?.pilotos ? Object.keys(season.pilotos).length : 0;
  const totalTeams = teamRoster.length;

  const statusLabel = isComplete
    ? 'Concluída'
    : hasRaceData
    ? 'Em andamento'
    : 'Aguardando abertura';

  const formatWeekendLabel = (race) => {
    if (!race) return 'Padrão (TL1–TL3 · Q1–Q3 · Corrida)';
    if (race.is_sprint) return 'Sprint (TL1 · SQ1–SQ3 · Sprint · Q1–Q3 · Corrida)';
    return 'Padrão (TL1–TL3 · Q1–Q3 · Corrida)';
  };

  const formatDatePt = (iso) => {
    if (!iso) return 'Data a confirmar';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Data a confirmar';
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const leaderDriverPts = drivers[0]?.pontos || 0;
  const leaderConstructorPts = constructors[0]?.pontos || 0;

  return (
    <div className="space-y-10">
      {/* 1. Open Editorial Season Header */}
      <section className="pb-7 border-b border-white/[0.06]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center flex-wrap gap-2 text-xs text-zinc-400">
              <span className="text-zinc-200 font-medium">{statusLabel}</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span className="font-mono tabular-nums">
                {completedGps}/{totalGps} GPs
              </span>
              {remainingGps > 0 && hasRaceData && (
                <>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span className="font-mono tabular-nums">{remainingGps} restantes</span>
                </>
              )}
              {sprintCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span className="font-mono tabular-nums">{sprintCount} sprint</span>
                </>
              )}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight leading-none uppercase">
              Temporada {selectedYear}
            </h1>

            <p className="text-sm text-zinc-500 max-w-xl">
              {season?.temporada_nome || `Campeonato Mundial de Fórmula 1 ${selectedYear}`}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSeasonModal}
              className="px-3.5 py-2 rounded-none text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.09] hover:border-white/[0.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              Trocar ano
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="px-4 py-2 rounded-none text-xs font-semibold text-white bg-[#e10600] hover:bg-[#f01c16] transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Calendário</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Hairline Season Progress */}
        <div className="mt-6 flex items-center gap-4">
          <div className="flex-1 h-[2px] bg-white/[0.06] overflow-hidden">
            <div
              className="h-full bg-[#e10600] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[11px] font-mono tabular-nums text-zinc-400 shrink-0">
            {progressPct}%
          </span>
        </div>
      </section>

      {/* 2. Race Focus: Open hairline columns floating directly on canvas */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
        {hasRaceData && latest ? (
          <div className="flex flex-col justify-between pb-8 lg:pb-0 lg:pr-6 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs text-zinc-400">
                  Último GP <span aria-hidden="true" className="mx-1 text-zinc-600">·</span> Etapa {latest.roundNumber}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('calendar')}
                  className="text-xs font-medium text-zinc-300 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                >
                  Ver detalhes <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
                {latest.race.gp_nome}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 mb-5">{latest.race.circuito}</p>

              {/* Clean Podium List (no nested bordered boxes) */}
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {[
                  { pos: '1', label: 'Vencedor', data: latest.p1, accent: 'text-amber-400' },
                  { pos: '2', label: '2º lugar', data: latest.p2, accent: 'text-zinc-300' },
                  { pos: '3', label: '3º lugar', data: latest.p3, accent: 'text-amber-600' },
                ].map((row) => (
                  <button
                    key={row.pos}
                    type="button"
                    onClick={() => row.data?.sigla && onSelectDriverModal?.(row.data.sigla)}
                    className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`font-mono font-bold text-sm w-4 tabular-nums ${row.accent}`}>
                        {row.pos}
                      </span>
                      <span className="text-sm font-semibold text-white truncate">
                        {row.data?.nome || '—'}
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-zinc-400 shrink-0">
                      {row.data?.tempo || '—'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-4 text-xs">
              <div className="min-w-0">
                <span className="text-zinc-500 block">Pole position</span>
                <span className="text-zinc-200 font-medium truncate block mt-0.5">
                  {latest.pole?.piloto || '—'}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-zinc-500 block">Volta rápida</span>
                <span className="text-zinc-200 font-medium truncate block mt-0.5">
                  {latest.fastestLap?.piloto || '—'}
                </span>
              </div>
              <div className="min-w-0 text-right">
                <span className="text-zinc-500 block">Ultrapassagens</span>
                <span className="text-zinc-200 font-mono tabular-nums font-medium block mt-0.5">
                  {latest.totalOvertakes ?? 0}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between pb-8 lg:pb-0 lg:pr-6 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
            <div>
              <div className="text-xs text-zinc-400 mb-4">
                Resumo da temporada <span aria-hidden="true" className="mx-1 text-zinc-600">·</span> Pronta para início
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
                Temporada Zerada
              </h2>
              <p className="text-sm text-zinc-400 mt-2 leading-relaxed max-w-md">
                Nenhum resultado foi registrado em {selectedYear} ainda. O calendário oficial e o grid estão prontos para receber seus dados de treino, classificação e corrida.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.06]">
                <div>
                  <span className="text-2xl font-display font-extrabold text-white tabular-nums block">
                    {totalGps}
                  </span>
                  <span className="text-xs text-zinc-500">Etapas</span>
                </div>
                <div>
                  <span className="text-2xl font-display font-extrabold text-white tabular-nums block">
                    {totalTeams}
                  </span>
                  <span className="text-xs text-zinc-500">Equipes</span>
                </div>
                <div>
                  <span className="text-2xl font-display font-extrabold text-white tabular-nums block">
                    {totalDrivers}
                  </span>
                  <span className="text-xs text-zinc-500">Pilotos</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
              <span>{sprintCount > 0 ? `${sprintCount} etapas com Sprint` : 'Sem etapas Sprint'}</span>
              <button
                type="button"
                onClick={() => onNavigateTab('calendar')}
                className="text-white hover:text-[#ff4540] font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                Inserir resultados <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Right Panel: Next Scheduled Round (or Season Completed) */}
        {nextScheduled ? (
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs text-zinc-400">
                  {hasRaceData ? 'Próxima etapa' : 'Abertura da temporada'}{' '}
                  <span aria-hidden="true" className="mx-1 text-zinc-600">·</span>{' '}
                  Etapa {nextScheduled.roundNumber} de {nextScheduled.totalRacesCount}
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
                {nextScheduled.race.gp_nome}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 mb-5">{nextScheduled.race.circuito}</p>

              <dl className="divide-y divide-white/[0.06] border-y border-white/[0.06] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Data da corrida</dt>
                  <dd className="text-white font-medium tabular-nums text-right">
                    {formatDatePt(nextScheduled.race.datas_utc?.race)}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Formato</dt>
                  <dd className="text-zinc-200 font-medium text-right">
                    {formatWeekendLabel(nextScheduled.race)}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Situação</dt>
                  <dd className="text-zinc-300 text-right">
                    Aguardando resultados
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs text-zinc-500 font-mono tabular-nums">
                {nextScheduled.remainingRacesCount} GPs pendentes
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('calendar')}
                className="px-4 py-2 rounded-none bg-white/[0.05] hover:bg-white/[0.1] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span>Ir para a etapa</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between">
            <div>
              <div className="text-xs text-zinc-400 mb-4">Temporada encerrada</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
                {drivers[0]?.nome || 'Campeonato finalizado'}
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                {drivers[0]
                  ? `Campeão de Pilotos com ${drivers[0].pontos} pontos · ${constructors[0]?.nome || ''} nos Construtores`
                  : 'Todas as etapas foram concluídas.'}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-mono tabular-nums">{totalGps}/{totalGps} etapas registradas</span>
              <button
                type="button"
                onClick={() => onNavigateTab('standings')}
                className="text-white hover:text-[#ff4540] font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                Ver classificação final <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 3. Standings (when results exist) OR Official Grid Roster (when freshly reset) */}
      {hasRaceData ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 pt-8 border-t border-white/[0.06]">
          {/* Drivers Top 5 */}
          <div className="pb-8 lg:pb-0 lg:pr-6 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
                Pilotos · Top 5
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('standings')}
                className="text-xs font-medium text-zinc-400 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
              >
                Tabela completa <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {drivers.slice(0, 5).map((d) => {
                const gap = leaderDriverPts - d.pontos;
                return (
                  <button
                    key={d.sigla}
                    type="button"
                    onClick={() => onSelectDriverModal?.(d.sigla)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-zinc-400 w-5 text-center tabular-nums shrink-0">
                        {d.pos}
                      </span>
                      <span
                        className="w-1 h-7 rounded-none shrink-0"
                        style={{ backgroundColor: d.corEquipe || '#e10600' }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors truncate">
                            {d.nome}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-zinc-500 mt-0.5">
                          <TeamLogo siglaOrName={d.equipe} className="w-3.5 h-3.5 shrink-0 object-contain" />
                          <span className="truncate">{d.equipe}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono shrink-0 tabular-nums">
                      <div className="text-sm font-bold text-white">{d.pontos} pts</div>
                      <div className="text-[11px] text-zinc-500">
                        {d.vitorias} vit · {d.pos === 1 ? 'Líder' : `-${gap}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Constructors Top 5 */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
                Construtores · Top 5
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('standings')}
                className="text-xs font-medium text-zinc-400 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
              >
                Tabela completa <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {constructors.slice(0, 5).map((c) => {
                const maxPts = leaderConstructorPts || 1;
                const pct = Math.max(4, Math.round((c.pontos / maxPts) * 100));
                const gap = leaderConstructorPts - c.pontos;

                return (
                  <button
                    key={c.nome}
                    type="button"
                    onClick={() => onSelectConstructorModal?.(c.nome)}
                    className="w-full py-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-bold text-zinc-400 w-5 text-center tabular-nums shrink-0">
                          {c.pos}
                        </span>
                        <TeamLogo siglaOrName={c.sigla || c.nome} className="w-5 h-5 shrink-0 object-contain" />
                        <span className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors truncate">
                          {c.nome}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2.5 font-mono shrink-0 tabular-nums">
                        <span className="text-[11px] text-zinc-500">
                          {c.pos === 1 ? 'Líder' : `-${gap}`}
                        </span>
                        <span className="text-sm font-bold text-white">{c.pontos} pts</span>
                      </div>
                    </div>

                    <div className="ml-8 h-1 rounded-none bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: c.cor || '#e10600' }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <section className="pt-8 border-t border-white/[0.06]">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Grid Oficial · {selectedYear}
            </h2>
            <span className="text-xs text-zinc-500 font-mono tabular-nums">
              {totalTeams} equipes · {totalDrivers} pilotos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 divide-y md:divide-y-0 divide-white/[0.06]">
            {teamRoster.map((team) => (
              <div
                key={team.sigla}
                className="py-3.5 border-b border-white/[0.06] flex items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectConstructorModal?.(team.nome)}
                  className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                >
                  <TeamLogo siglaOrName={team.sigla || team.nome} className="w-6 h-6 shrink-0 object-contain" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors truncate">
                      {team.nome}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className="w-2.5 h-1 rounded-full shrink-0"
                        style={{ backgroundColor: team.cor }}
                      />
                      <span className="text-xs text-zinc-500 truncate">
                        {team.pilotos.map((p) => p.nome.split(' ').slice(-1)[0]).join(' · ')}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                  {team.pilotos.slice(0, 2).map((p, idx) => (
                    <React.Fragment key={p.sigla}>
                      {idx > 0 && <span className="text-zinc-700" aria-hidden="true">/</span>}
                      <button
                        type="button"
                        onClick={() => onSelectDriverModal?.(p.sigla)}
                        className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                        title={p.nome}
                      >
                        {p.sigla}
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Minimal Hairline Quick Navigation */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-t border-white/[0.06] pt-6 gap-x-8 gap-y-5">
        {[
          {
            id: 'standings',
            title: 'Classificação',
            desc: 'Pilotos, construtores e trajetória',
          },
          {
            id: 'calendar',
            title: 'Calendário & Importação',
            desc: 'Etapas, treinos e cofre otimizado',
          },
          {
            id: 'gaps',
            title: 'Ritmo & Gaps',
            desc: 'Performance comparativa por equipe',
          },
          {
            id: 'top-seasons',
            title: 'Top 50 Equipes',
            desc: 'Maiores campanhas desde 1950',
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigateTab(item.id)}
            className="group text-left transition-colors flex flex-col justify-between cursor-pointer py-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">
                {item.title}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-[#e10600] group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {item.desc}
            </p>
          </button>
        ))}
      </section>
    </div>
  );
}
