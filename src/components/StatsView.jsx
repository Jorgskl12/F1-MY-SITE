// src/components/StatsView.jsx - Estatísticas da Temporada (Visual Minimalista)
import React, { useState, useMemo } from 'react';
import {
  getDriverSeasonStats,
  getAllTimeHallOfFame,
  getSeasonData,
} from '../services/f1DataEngine';
import { CustomSelect } from './CustomControls';

export function StatsView({ selectedYear }) {
  const [activeTab, setActiveTab] = useState('overtakes');

  const seasonDrivers = useMemo(() => getDriverSeasonStats(selectedYear), [selectedYear]);
  const allTimeDrivers = useMemo(() => getAllTimeHallOfFame(), []);
  const seasonData = useMemo(() => getSeasonData(selectedYear), [selectedYear]);

  const [driver1Sigla, setDriver1Sigla] = useState('HAM');
  const [driver2Sigla, setDriver2Sigla] = useState('ROS');

  const validD1 = seasonDrivers.find((d) => d.sigla === driver1Sigla) || seasonDrivers[0];
  const validD2 =
    seasonDrivers.find((d) => d.sigla === driver2Sigla) ||
    seasonDrivers[1] ||
    seasonDrivers[0];

  const h2hStats = useMemo(() => {
    if (!seasonData || !validD1 || !validD2) return { d1Ahead: 0, d2Ahead: 0, total: 0 };
    let d1Ahead = 0;
    let d2Ahead = 0;
    for (const race of seasonData.races) {
      const grid = race.results?.race?.grid;
      if (!grid) continue;
      const p1 = grid.find((g) => g.piloto_sigla === validD1.sigla);
      const p2 = grid.find((g) => g.piloto_sigla === validD2.sigla);
      if (p1 && p2) {
        if (p1.pos < p2.pos) d1Ahead += 1;
        else if (p2.pos < p1.pos) d2Ahead += 1;
      }
    }
    return { d1Ahead, d2Ahead, total: d1Ahead + d2Ahead };
  }, [seasonData, validD1, validD2]);

  const seasonOvertakesRanking = useMemo(
    () => [...seasonDrivers].filter((d) => d.overtakes > 0).sort((a, b) => b.overtakes - a.overtakes),
    [seasonDrivers]
  );

  const seasonLapsRanking = useMemo(
    () => [...seasonDrivers].filter((d) => d.laps_led > 0).sort((a, b) => b.laps_led - a.laps_led),
    [seasonDrivers]
  );

  const allTimeOvertakes = useMemo(
    () =>
      [...allTimeDrivers]
        .filter((d) => d.overtakes > 0)
        .sort((a, b) => b.overtakes - a.overtakes)
        .slice(0, 10),
    [allTimeDrivers]
  );

  const maxSeasonOvertakes = seasonOvertakesRanking[0]?.overtakes || 1;
  const maxSeasonLaps = seasonLapsRanking[0]?.laps_led || 1;
  const maxAllTimeOvertakes = allTimeOvertakes[0]?.overtakes || 1;

  return (
    <div className="space-y-6">
      {/* Header + Underline Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Temporada {selectedYear} <span className="mx-1.5 text-zinc-600">·</span> Estatísticas Avançadas
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Métricas de Pista
          </h1>
          <p className="text-sm text-zinc-400">
            Ultrapassagens, voltas lideradas e comparativo direto na temporada.
          </p>
        </div>

        <div className="flex items-center gap-5 border-b border-white/[0.07] md:border-b-0">
          {[
            { id: 'overtakes', label: 'Ultrapassagens' },
            { id: 'laps', label: 'Voltas lideradas' },
            { id: 'h2h', label: 'Confronto direto' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-2 md:pb-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
              )}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overtakes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-white/[0.06]">
              <h3 className="text-sm font-semibold text-white">Ultrapassagens em {selectedYear}</h3>
              <span className="text-xs text-zinc-500 font-mono tabular-nums">{selectedYear}</span>
            </div>

            {seasonOvertakesRanking.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">
                Nenhuma ultrapassagem registrada nesta temporada.
              </p>
            ) : (
              <div className="space-y-3">
                {seasonOvertakesRanking.map((d, idx) => (
                  <div key={d.sigla} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs gap-2">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono text-zinc-600 tabular-nums w-5">{idx + 1}</span>
                        <span className="font-medium text-white truncate">{d.nome}</span>
                        <span className="text-[11px] text-zinc-500 truncate">{d.equipe}</span>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-zinc-200 shrink-0">
                        {d.overtakes}
                      </span>
                    </div>
                    <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden">
                      <div
                        className="h-full bg-[#e10600] rounded-full"
                        style={{ width: `${Math.round((d.overtakes / maxSeasonOvertakes) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-white/[0.06]">
              <h3 className="text-sm font-semibold text-white">Recordistas históricos</h3>
              <span className="text-xs text-zinc-500">Acumulado</span>
            </div>

            <div className="space-y-3">
              {allTimeOvertakes.map((d, idx) => (
                <div key={d.id + d.nome} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-zinc-600 tabular-nums w-5">{idx + 1}</span>
                      <span className="font-medium text-white truncate">{d.nome}</span>
                      <span className="text-[11px] text-zinc-500">{d.pais}</span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-zinc-200 shrink-0">
                      {d.overtakes}
                    </span>
                  </div>
                  <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden">
                    <div
                      className="h-full bg-slate-300 rounded-full"
                      style={{ width: `${Math.min(100, Math.round((d.overtakes / maxAllTimeOvertakes) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'laps' && (
        <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-4">
          <div className="flex items-baseline justify-between pb-3 border-b border-white/[0.06]">
            <h3 className="text-sm font-semibold text-white">Voltas lideradas em {selectedYear}</h3>
            <span className="text-xs text-zinc-500 tabular-nums">
              {seasonLapsRanking.length} pilotos
            </span>
          </div>

          {seasonLapsRanking.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Nenhuma volta liderada registrada nesta temporada.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {seasonLapsRanking.map((d) => {
                const pct = Math.round((d.laps_led / maxSeasonLaps) * 100);
                return (
                  <div key={d.sigla} className="py-3 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-1.5 h-4 rounded-none shrink-0"
                          style={{ backgroundColor: d.corEquipe || '#475569' }}
                        />
                        <span className="text-sm font-medium text-white truncate">{d.nome}</span>
                        <span className="text-xs text-zinc-500 truncate">{d.equipe}</span>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-white shrink-0">
                        {d.laps_led} <span className="text-xs font-normal text-zinc-500">voltas</span>
                      </span>
                    </div>
                    <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden">
                      <div className="h-full bg-[#e10600] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'h2h' && validD1 && validD2 && (
        <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block mb-1.5">
                Piloto 1
              </label>
              <CustomSelect
                value={validD1.sigla}
                onChange={setDriver1Sigla}
                options={seasonDrivers.map((d) => ({
                  value: d.sigla,
                  label: `${d.nome} (${d.equipe})`,
                }))}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider block mb-1.5">
                Piloto 2
              </label>
              <CustomSelect
                value={validD2.sigla}
                onChange={setDriver2Sigla}
                options={seasonDrivers.map((d) => ({
                  value: d.sigla,
                  label: `${d.nome} (${d.equipe})`,
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 items-center text-center py-5 border-y border-white/[0.06]">
            <div>
              <div className="text-[11px] font-mono text-zinc-500">#{validD1.numero}</div>
              <div className="font-display text-2xl font-extrabold text-white uppercase mt-0.5">{validD1.nome}</div>
              <div className="text-xs text-zinc-400">{validD1.equipe}</div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-2">
                {validD1.pontos} <span className="text-xs font-normal text-zinc-500">pts</span>
              </div>
            </div>
            <div className="font-mono text-xs uppercase tracking-widest text-zinc-600">VS</div>
            <div>
              <div className="text-[11px] font-mono text-zinc-500">#{validD2.numero}</div>
              <div className="font-display text-2xl font-extrabold text-white uppercase mt-0.5">{validD2.nome}</div>
              <div className="text-xs text-zinc-400">{validD2.equipe}</div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white mt-2">
                {validD2.pontos} <span className="text-xs font-normal text-zinc-500">pts</span>
              </div>
            </div>
          </div>

          <div className="max-w-xl mx-auto divide-y divide-white/[0.05]">
            {[
              { label: 'Chegadas à frente', v1: h2hStats.d1Ahead, v2: h2hStats.d2Ahead },
              { label: 'Vitórias', v1: validD1.vitorias, v2: validD2.vitorias },
              { label: 'Pódios', v1: validD1.podiums, v2: validD2.podiums },
              { label: 'Pole positions', v1: validD1.poles, v2: validD2.poles },
              { label: 'Voltas rápidas', v1: validD1.fastest_laps, v2: validD2.fastest_laps },
              { label: 'Ultrapassagens', v1: validD1.overtakes, v2: validD2.overtakes },
              { label: 'Voltas lideradas', v1: validD1.laps_led, v2: validD2.laps_led },
              { label: 'Melhor posição', v1: validD1.bestFinish ? `P${validD1.bestFinish}` : '—', v2: validD2.bestFinish ? `P${validD2.bestFinish}` : '—' },
            ].map((m) => (
              <div key={m.label} className="grid grid-cols-3 items-baseline py-2.5 text-xs">
                <span className="font-mono tabular-nums font-semibold text-white text-right pr-4">{m.v1}</span>
                <span className="text-zinc-400 text-center">{m.label}</span>
                <span className="font-mono tabular-nums font-semibold text-white text-left pl-4">{m.v2}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
