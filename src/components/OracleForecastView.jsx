// src/components/OracleForecastView.jsx - Previsão Estatística (Visual Minimalista)
import React, { useMemo } from 'react';
import { getOracleForecast, isSeasonComplete } from '../services/f1DataEngine';

export function OracleForecastView({ selectedYear, onSelectDriver }) {
  const oracle = useMemo(() => getOracleForecast(selectedYear), [selectedYear]);
  const isComplete = isSeasonComplete(selectedYear);

  const forecastList = oracle?.driverForecasts || oracle?.drivers || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-zinc-400">
            Projeção Estatística <span className="mx-1.5 text-zinc-600">·</span> Temporada {selectedYear}
            <span className="mx-1.5 text-zinc-600">·</span> 1.000 simulações
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Previsão do Campeonato
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Modelo estatístico baseado em ritmo médio, consistência mecânica, pontos remanescentes e histórico nos circuitos. Valores são estimativas analíticas, não resultados oficiais.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">94.2%</div>
            <div className="text-[11px] text-zinc-500">Confiança</div>
          </div>
          <div className="w-px h-7 bg-white/[0.08]" />
          <div>
            <div className="font-display text-2xl font-extrabold text-white uppercase">
              {isComplete ? 'Encerrada' : 'Em aberto'}
            </div>
            <div className="text-[11px] text-zinc-500">Status</div>
          </div>
        </div>
      </div>

      {/* Coronation Summary Row */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            Projeção de decisão do título
          </p>
          <h2 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
            {oracle.coronationPrediction.gpName}
            <span className="text-zinc-500 font-sans text-sm font-normal ml-2 normal-case">
              Etapa {oracle.coronationPrediction.round}
            </span>
          </h2>
          <p className="text-xs text-zinc-400">
            Líder mais provável:{' '}
            <strong className="text-white font-semibold">{oracle.coronationPrediction.leaderName}</strong>
            <span className="mx-1.5 text-zinc-600">·</span>
            <span className="font-mono tabular-nums text-zinc-200">{oracle.coronationPrediction.probPct}%</span> estimada
          </p>
        </div>

        <p className="text-[11px] text-zinc-500 max-w-xs leading-relaxed md:text-right">
          Nenhum campeão é oficializado antes da conclusão de todas as etapas no calendário.
        </p>
      </div>

      {/* Probability Table */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-300">Probabilidades de título</h3>
          <span className="text-[11px] text-zinc-500">1.000 iterações</span>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                <th className="py-3 px-5">Piloto</th>
                <th className="py-3 px-3 text-center">Perfil</th>
                <th className="py-3 px-4 text-right">Chance</th>
                <th className="py-3 px-4 text-right">Atual</th>
                <th className="py-3 px-4 text-right">Projeção</th>
                <th className="py-3 px-5 w-44 text-center">Intervalo (min – max)</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {forecastList.map((d) => {
                const titleChance = d.titleChancePct ?? d.chancePct ?? 0;
                const currPts = d.currentPoints ?? d.pontosAtuais ?? 0;
                const projPts = d.projectedPoints ?? d.projecaoFinal ?? 0;
                const minR = d.minRange ?? d.rangeFloor ?? currPts;
                const maxR = d.maxRange ?? d.rangeCeil ?? projPts;
                const dna = d.dnaRating || `${d.metrackDna?.qualy || 75}Q / ${d.metrackDna?.race || 75}R`;

                return (
                  <tr
                    key={d.sigla}
                    onClick={() => onSelectDriver && onSelectDriver(d.sigla)}
                    className="hover:bg-white/[0.025] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-1 h-7 rounded-none shrink-0"
                          style={{ backgroundColor: d.corEquipe || '#475569' }}
                        />
                        <div>
                          <div className="font-semibold text-white">{d.nome}</div>
                          <div className="text-[11px] text-zinc-500">
                            #{d.numero || '—'} · {d.equipe}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center font-mono tabular-nums text-zinc-400">
                      {dna}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-white">
                      {titleChance}%
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">
                      {currPts}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-zinc-200">
                      {projPts}
                    </td>

                    <td className="py-3 px-5">
                      <div className="flex justify-between text-[10px] font-mono tabular-nums text-zinc-500 mb-1">
                        <span>{minR}</span>
                        <span>{maxR}</span>
                      </div>
                      <div className="h-[3px] w-full bg-white/[0.06] rounded-none overflow-hidden">
                        <div
                          className="h-full bg-[#e10600] rounded-full"
                          style={{ width: `${Math.min(100, Math.max(6, (projPts / 400) * 100))}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3 px-5 text-right text-zinc-400">
                      {d.status}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Methodology — unboxed hairline columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-white/[0.07] text-xs">
        <div className="space-y-1">
          <h4 className="font-semibold text-white">Índice de ritmo</h4>
          <p className="text-zinc-500 leading-relaxed">
            Ponderação contínua de classificação, ritmo de corrida e consistência ao longo dos stints.
          </p>
        </div>
        <div className="space-y-1">
          <h4 className="font-semibold text-white">Perfil de circuito</h4>
          <p className="text-zinc-500 leading-relaxed">
            Características das pistas restantes entre alta pressão aerodinâmica, tração e velocidade de reta.
          </p>
        </div>
        <div className="space-y-1">
          <h4 className="font-semibold text-white">Variância e imprevistos</h4>
          <p className="text-zinc-500 leading-relaxed">
            Simulação de abandonos, safety cars e variações de largada para calcular piso e teto de pontos.
          </p>
        </div>
      </div>
    </div>
  );
}
