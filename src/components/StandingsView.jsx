// src/components/StandingsView.jsx - Championship Standings & Trajectory
import React, { useState, useMemo } from 'react';
import { getSeasonData } from '../services/f1DataEngine';
import { Trophy, Users, Shield, Activity, CalendarDays, Filter, Sparkles, CheckCircle2 } from 'lucide-react';
import { ChampionshipTrajectory } from './ChampionshipTrajectory';
import { TeamLogo } from './TeamLogo';

export function StandingsView({ selectedYear }) {
  const season = getSeasonData(selectedYear);
  const [activeTab, setActiveTab] = useState('DRIVERS');
  const [filterMode, setFilterMode] = useState('ACTIVE'); // 'ACTIVE' | 'ALL'

  if (!season) return null;

  const driversMap = new Map();
  const constructorsMap = new Map();
  
  Object.entries(season.pilotos).forEach(([sigla, p]) => {
    driversMap.set(sigla, {
      sigla,
      nome: p.nome,
      numero: p.numero,
      equipe: p.equipe_sigla,
      corEquipe: season.equipes[p.equipe_sigla]?.cor || '#dc2626',
      pontos: 0,
      vitorias: 0,
      podios: 0,
      poles: 0,
      dnfs: 0,
      racesCompleted: 0,
      bestFinish: 99,
      resultsByRace: []
    });
  });

  Object.entries(season.equipes).forEach(([sigla, e]) => {
    constructorsMap.set(sigla, {
      sigla, nome: e.nome, cor: e.cor, pontos: 0, vitorias: 0, podios: 0, resultsByRace: []
    });
  });

  const completedRaces = season.races.filter(r => r.results && r.results.race);

  completedRaces.forEach(r => {
    const raceFl = r.results?.race?.fastest_lap_piloto_sigla;
    const poleSigla = r.results?.main_qualy?.[0]?.piloto_sigla;

    driversMap.forEach(d => {
      const g = r.results?.race?.grid?.find(grid => grid.piloto_sigla === d.sigla);
      const sprintG = r.is_sprint ? r.results?.sprint_race?.grid?.find(grid => grid.piloto_sigla === d.sigla) : null;
      const sprintQualyG = r.is_sprint ? r.results?.sprint_qualy?.find(sq => sq.piloto_sigla === d.sigla) : null;
      const mainQualyG = r.results?.main_qualy?.find(mq => mq.piloto_sigla === d.sigla);
      
      let racePts = 0;
      let sprintPts = 0;
      let pos = '-';
      let status = 'FIN';
      let isPole = poleSigla === d.sigla;
      let isFL = raceFl === d.sigla;
      let sprintPos = '-';
      let sprintStatus = 'FIN';

      if (g) {
        racePts = g.pontos || 0;
        const isDNF = g.tempo === 'DNF' || g.tempo === 'DNS' || g.tempo === 'DSQ' || g.pos === 'DNF';
        pos = isDNF ? 'DNF' : g.pos;
        status = isDNF ? (g.tempo || 'DNF') : 'FIN';
        d.racesCompleted++;
        if (isDNF) {
          d.dnfs++;
        } else {
          if (typeof g.pos === 'number' && g.pos < d.bestFinish) {
            d.bestFinish = g.pos;
          }
          if (g.pos === 1) d.vitorias++;
          if (g.pos <= 3) d.podios++;
        }
      } else {
        // Driver was NOT on the main race grid
        const enteredWeekend = mainQualyG || sprintG || sprintQualyG;
        if (enteredWeekend) {
          pos = 'DNS';
          status = 'DNS';
          d.racesCompleted++;
          d.dnfs++;
        } else {
          // Reserve driver / not entered in this Grand Prix
          pos = '-';
          status = '-';
        }
      }

      if (sprintG) {
        sprintPts = sprintG.pontos || 0;
        const isSpDNF = sprintG.tempo === 'DNF' || sprintG.tempo === 'DNS' || sprintG.tempo === 'DSQ' || sprintG.pos === 'DNF';
        sprintPos = isSpDNF ? 'DNF' : sprintG.pos;
        sprintStatus = isSpDNF ? (sprintG.tempo || 'DNF') : 'FIN';
      }

      d.pontos += racePts + sprintPts;
      if (isPole) d.poles++;

      d.resultsByRace.push({
        pos, 
        status,
        points: racePts,
        sprintPos,
        sprintStatus,
        sprintPoints: sprintPts,
        totalPoints: racePts + sprintPts,
        isPole,
        isFL
      });
    });
  });

  // Constructors points accumulation
  driversMap.forEach((d) => {
    const constr = constructorsMap.get(d.equipe);
    if (constr) {
      constr.pontos += d.pontos;
      constr.vitorias += d.vitorias;
      constr.podios += d.podios;
    }
  });

  const drivers = Array.from(driversMap.values()).sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.vitorias !== a.vitorias) return b.vitorias - a.vitorias;
    if (b.podios !== a.podios) return b.podios - a.podios;
    if (a.bestFinish !== b.bestFinish) return a.bestFinish - b.bestFinish;
    return b.racesCompleted - a.racesCompleted;
  });
  const constructors = Array.from(constructorsMap.values()).sort((a, b) => b.pontos - a.pontos || b.vitorias - a.vitorias || b.podios - a.podios);

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      {/* Minimal Open Header & Underline Tabs */}
      <div className="pb-5 border-b border-white/[0.06] flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
        <div>
          <div className="text-xs text-zinc-500">
            Temporada {selectedYear} <span aria-hidden="true" className="mx-1 text-zinc-700">·</span> Classificação Oficial
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-tight mt-1 leading-none">
            Mundial de Pilotos & Construtores
          </h1>
        </div>

        <div className="flex items-center gap-6 shrink-0" role="tablist">
          {[
            { id: 'DRIVERS', label: 'Pilotos', count: drivers.length },
            { id: 'CONSTRUCTORS', label: 'Construtores', count: constructors.length },
            { id: 'TRAJECTORY', label: 'Trajetória', count: null },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  active ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {tab.count}
                  </span>
                )}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#e10600]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Drivers Standings Table */}
      {activeTab === 'DRIVERS' && (() => {
        const activeDrivers = drivers.filter((d) => d.racesCompleted > 0);
        const displayedDrivers = filterMode === 'ACTIVE' ? activeDrivers : drivers;

        return (
          <div className="space-y-4">
            {/* Minimal Filter Line */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterMode('ACTIVE')}
                  className={`transition-colors cursor-pointer whitespace-nowrap ${
                    filterMode === 'ACTIVE'
                      ? 'text-white font-semibold'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Ativos <span className="font-mono text-[11px] text-zinc-500 tabular-nums ml-1">{activeDrivers.length}</span>
                </button>
                <span aria-hidden="true" className="text-zinc-700">·</span>
                <button
                  type="button"
                  onClick={() => setFilterMode('ALL')}
                  className={`transition-colors cursor-pointer whitespace-nowrap ${
                    filterMode === 'ALL'
                      ? 'text-white font-semibold'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Todos os inscritos <span className="font-mono text-[11px] text-zinc-500 tabular-nums ml-1">{drivers.length}</span>
                </button>
              </div>
              <span className="text-xs text-zinc-500">
                {filterMode === 'ACTIVE'
                  ? completedRaces.length === 0
                    ? `Nenhuma corrida realizada em ${selectedYear}`
                    : `${activeDrivers.length} pilotos na pista`
                  : `${drivers.length} pilotos no grid`}
              </span>
            </div>

            {displayedDrivers.length === 0 ? (
              <div className="border-t border-b border-white/[0.07] py-20 px-4 text-center space-y-4">
                <Trophy className="w-6 h-6 text-zinc-600 mx-auto" strokeWidth={1.5} />
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
                  Temporada {selectedYear} ainda sem corridas
                </h2>
                <p className="text-sm text-zinc-500 max-w-md mx-auto leading-relaxed">
                  Assim que a primeira etapa for registrada no Calendário, a classificação oficial de pilotos aparecerá aqui.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setFilterMode('ALL')}
                    className="inline-flex items-center gap-2 pb-1 border-b border-white/[0.3] hover:border-[#e10600] text-xs font-medium uppercase tracking-[0.1em] text-zinc-200 hover:text-white transition-colors cursor-pointer"
                  >
                    Ver todos os {drivers.length} pilotos inscritos
                  </button>
                </div>
              </div>
            ) : (

            <div className="border-t border-white/[0.06] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      <th className="py-3 px-3 text-center w-12">Pos</th>
                      <th className="py-3 px-4 min-w-[180px]">Piloto</th>
                      <th className="py-3 px-4 min-w-[140px]">Equipe</th>
                      <th className="py-3 px-3 text-center">Vit</th>
                      <th className="py-3 px-3 text-center">Pód</th>
                      <th className="py-3 px-3 text-center">Poles</th>
                      <th className="py-3 px-3 text-center">DNF</th>
                      <th className="py-3 px-4 text-right font-semibold text-zinc-200">Pontos</th>
                      <th className="py-3 px-4 text-right">Gap Líder</th>
                      <th className="py-3 px-4 text-right">Int.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {displayedDrivers.map((d, index) => {
                      const pos = index + 1;
                      const isReserve = d.racesCompleted === 0;
                      const leaderPts = displayedDrivers[0]?.pontos || 0;
                      const gapLeader = index === 0 ? 0 : leaderPts - d.pontos;
                      const prevPts = index === 0 ? d.pontos : displayedDrivers[index - 1].pontos;
                      const gapInterval = index === 0 ? 0 : prevPts - d.pontos;

                      return (
                        <tr key={d.sigla} className={`hover:bg-white/[0.025] transition-colors ${isReserve ? 'opacity-60' : ''}`}>
                          <td className="py-3 px-3 text-center font-mono tabular-nums font-semibold">
                            <span className={
                              pos === 1 ? 'text-amber-400' :
                              pos === 2 ? 'text-zinc-200' :
                              pos === 3 ? 'text-amber-600' : 'text-zinc-500'
                            }>
                              {pos}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-[2px] h-5 shrink-0" style={{ backgroundColor: d.corEquipe }} />
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-white text-[13px]">{d.nome}</span>
                                  {isReserve && (
                                    <span className="text-[10px] text-zinc-500 font-normal">
                                      · Reserva
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-zinc-500 block font-mono">{d.sigla}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-zinc-300 font-medium">
                            <div className="flex items-center gap-2.5">
                              <TeamLogo siglaOrName={d.equipe} className="w-5 h-5 shrink-0" />
                              <span>{d.equipe}</span>
                            </div>
                          </td>
                          <td className="py-4 px-3 text-center">
                            <span className={d.vitorias > 0 ? 'text-amber-400 font-bold' : 'text-zinc-600'}>{d.vitorias}</span>
                          </td>
                          <td className="py-4 px-3 text-center">
                            <span className={d.podios > 0 ? 'text-zinc-200 font-bold' : 'text-zinc-600'}>{d.podios}</span>
                          </td>
                          <td className="py-4 px-3 text-center">
                            <span className={d.poles > 0 ? 'text-sky-400 font-bold' : 'text-zinc-600'}>{d.poles}</span>
                          </td>
                          <td className="py-4 px-3 text-center">
                            {isReserve ? (
                              <span className="text-zinc-600 font-mono">-</span>
                            ) : (
                              <span className={d.dnfs > 0 ? 'text-rose-400 font-bold' : 'text-zinc-600'}>{d.dnfs}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white text-[13px]">
                            {d.pontos}
                          </td>
                          {/* Points Gap to Leader */}
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {index === 0 ? (
                              <span className="text-emerald-400 font-medium text-[11px]">
                                Líder
                              </span>
                            ) : isReserve ? (
                              <span className="text-zinc-700">—</span>
                            ) : (
                              <span className="text-zinc-300 text-xs">
                                -{gapLeader}
                              </span>
                            )}
                          </td>
                          {/* Interval to previous driver */}
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {index === 0 ? (
                              <span className="text-zinc-700">—</span>
                            ) : isReserve ? (
                              <span className="text-zinc-700">—</span>
                            ) : gapInterval === 0 ? (
                              <span className="text-zinc-500" title="Empatado com o piloto à frente">=</span>
                            ) : (
                              <span className="text-zinc-400 text-xs">
                                -{gapInterval}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            )}
          </div>
        );
      })()}

      {/* Constructors Standings Table */}
      {activeTab === 'CONSTRUCTORS' && (
        <div className="border-t border-white/[0.06] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
              <thead>
                <tr className="border-b border-white/[0.06] text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-3 text-center w-12">Pos</th>
                  <th className="py-3 px-4 min-w-[200px]">Construtor</th>
                  <th className="py-3 px-4 text-center">Vit</th>
                  <th className="py-3 px-4 text-center">Pód</th>
                  <th className="py-3 px-4 text-right font-semibold text-zinc-200">Pontos</th>
                  <th className="py-3 px-4 text-right">Gap Líder</th>
                  <th className="py-3 px-4 text-right">Int.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {constructors.map((c, index) => {
                  const pos = index + 1;
                  const leaderPts = constructors[0]?.pontos || 0;
                  const gapLeader = index === 0 ? 0 : leaderPts - c.pontos;
                  const prevPts = index === 0 ? c.pontos : constructors[index - 1].pontos;
                  const gapInterval = index === 0 ? 0 : prevPts - c.pontos;

                  return (
                    <tr key={c.sigla} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums font-bold">
                        <span className={
                          pos === 1 ? 'text-amber-400' :
                          pos === 2 ? 'text-zinc-200' :
                          pos === 3 ? 'text-amber-600' : 'text-zinc-400'
                        }>
                          {pos}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <TeamLogo siglaOrName={c.sigla || c.nome} className="w-5 h-5 shrink-0" />
                          <span className="font-semibold text-white text-sm">{c.nome}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums">
                        <span className={c.vitorias > 0 ? 'text-amber-400 font-semibold' : 'text-zinc-600'}>{c.vitorias}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums">
                        <span className={c.podios > 0 ? 'text-zinc-200 font-semibold' : 'text-zinc-600'}>{c.podios}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white text-[13px]">
                        {c.pontos}
                      </td>
                      {/* Points Gap to Leader */}
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {index === 0 ? (
                          <span className="text-emerald-400 font-medium text-[11px]">
                            Líder
                          </span>
                        ) : (
                          <span className="text-zinc-300 text-xs">
                            -{gapLeader}
                          </span>
                        )}
                      </td>
                      {/* Interval to previous team */}
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {index === 0 ? (
                          <span className="text-zinc-700">—</span>
                        ) : gapInterval === 0 ? (
                          <span className="text-zinc-500">=</span>
                        ) : (
                          <span className="text-zinc-400 text-xs">
                            -{gapInterval}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Trajectory Recharts Chart */}
      {activeTab === 'TRAJECTORY' && (
        <ChampionshipTrajectory
          season={season}
          drivers={drivers}
          constructors={constructors}
        />
      )}
    </div>
  );
}
