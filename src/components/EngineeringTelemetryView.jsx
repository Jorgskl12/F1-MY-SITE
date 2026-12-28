// src/components/EngineeringTelemetryView.jsx — Telemetria HQ & Engenharia (Minimalista + RaceReport 3.4)
import React, { useState, useMemo, useEffect } from 'react';
import {
  getEngineeringHQData,
  getPerformanceMatrixData,
  getDriverSeasonStats,
} from '../services/f1DataEngine';
import { getAllCompactSessionsSync } from '../services/telemetryVault';
import { DeepTelemetryLab } from './DeepTelemetryLab';

export function EngineeringTelemetryView({ selectedYear, onSelectDriver }) {
  const [vaultTick, setVaultTick] = useState(0);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  useEffect(() => {
    const sync = () => setVaultTick((v) => v + 1);
    window.addEventListener('f1_vault_updated', sync);
    window.addEventListener('f1_season_updated', sync);
    return () => {
      window.removeEventListener('f1_vault_updated', sync);
      window.removeEventListener('f1_season_updated', sync);
    };
  }, []);

  const vaultSessions = useMemo(
    () => getAllCompactSessionsSync(),
    [selectedYear, vaultTick]
  );

  // Abre automaticamente no Laboratório RaceReport caso já existam relatórios salvos (ou mantém disponível no 1º clique)
  const [activeTab, setActiveTab] = useState(() =>
    getAllCompactSessionsSync().length > 0 ? 'live' : 'hq'
  );

  const engineeringTeams = useMemo(() => getEngineeringHQData(selectedYear), [selectedYear, vaultTick]);
  const scatterPoints = useMemo(() => getPerformanceMatrixData(selectedYear), [selectedYear, vaultTick]);
  const drivers = useMemo(() => getDriverSeasonStats(selectedYear), [selectedYear, vaultTick]);

  return (
    <div className="space-y-6">
      {/* Header + Underline Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-zinc-400">
            Temporada {selectedYear} <span className="mx-1.5 text-zinc-600">·</span> Telemetria HQ &amp; Engenharia
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Telemetria &amp; Matriz
          </h1>
          <p className="text-sm text-zinc-400">
            Leitura direta de telemetria RaceReport (acelerador, frenagem, curvas, setores e pneus) somada ao R&amp;D da temporada.
          </p>
        </div>

        <div className="flex items-center gap-5 border-b border-white/[0.07] md:border-b-0 overflow-x-auto no-scrollbar">
          {[
            {
              id: 'live',
              label: vaultSessions.length > 0 ? `Telemetria RaceReport (${vaultSessions.length})` : 'Telemetria RaceReport',
            },
            { id: 'hq', label: 'Equipes R&D' },
            { id: 'scatter', label: 'Grid vs. Corrida' },
            { id: 'telemetry', label: 'Pilotos' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-2 md:pb-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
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

      {/* Laboratório RaceReport 3.4 */}
      {activeTab === 'live' && (
        <DeepTelemetryLab selectedYear={selectedYear} compactHeader />
      )}

      {/* HQ R&D */}
      {activeTab === 'hq' && (
        <div className="space-y-4">
          <div className="border-l-2 border-[#e10600] pl-4 py-1 text-xs text-zinc-400">
            <strong className="text-white">Como ler:</strong> Aerodinâmica indica eficiência em curvas rápidas; Confiabilidade mede a resistência de motor e câmbio para cruzar a bandeirada sem quebras.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {engineeringTeams.map((team) => (
              <div
                key={team.nome}
                className="bg-transparent border-t border-b border-white/[0.07] rounded-none p-5 space-y-4"
              >
                <div className="flex items-baseline justify-between pb-3 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-1.5 h-4 rounded-none shrink-0"
                      style={{ backgroundColor: team.cor || '#475569' }}
                    />
                    <h3 className="font-display text-xl font-bold text-white uppercase tracking-tight">
                      {team.nome}
                    </h3>
                  </div>
                  <span className="font-mono tabular-nums text-lg font-bold text-white">
                    {team.overallScore.toFixed(1)}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Aerodinâmica</span>
                      <span className="font-mono tabular-nums text-zinc-200">{team.aeroEff}%</span>
                    </div>
                    <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden">
                      <div
                        className="h-full rounded-none"
                        style={{ width: `${team.aeroEff}%`, backgroundColor: team.cor || '#e10600' }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Confiabilidade</span>
                      <span className="font-mono tabular-nums text-zinc-200">{team.reliability}%</span>
                    </div>
                    <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden">
                      <div
                        className="h-full rounded-none bg-zinc-300"
                        style={{ width: `${team.reliability}%` }}
                      />
                    </div>
                  </div>
                </div>

                <dl className="divide-y divide-white/[0.05] border-t border-white/[0.06] text-xs pt-1">
                  <div className="flex justify-between py-1.5">
                    <dt className="text-zinc-500">Pacote aéreo</dt>
                    <dd className="text-zinc-200 font-medium">{team.aeroRating}</dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt className="text-zinc-500">Chassi</dt>
                    <dd className="text-zinc-200 font-medium">{team.chassisRating}</dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt className="text-zinc-500">Unidade de potência</dt>
                    <dd className="text-zinc-200 font-medium">{team.powerUnitRating}</dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt className="text-zinc-500">Orçamento</dt>
                    <dd className="font-mono tabular-nums text-zinc-300">{team.budgetCap}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scatter Plot */}
      {activeTab === 'scatter' && (
        <div className="bg-transparent border-t border-b border-white/[0.07] rounded-none p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Grid médio vs. chegada média</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Quem fica no canto superior esquerdo larga na frente e vence; quem aparece abaixo à esquerda ganha muitas posições no domingo.
              </p>
            </div>
            {hoveredPoint && (
              <div className="text-xs text-zinc-300 font-mono tabular-nums">
                <strong className="text-white font-sans">{hoveredPoint.nome}</strong>
                <span className="mx-1.5 text-zinc-600">·</span>
                Grid P{hoveredPoint.avgQualy.toFixed(1)} · Corrida P{hoveredPoint.avgRace.toFixed(1)}
              </div>
            )}
          </div>

          <div className="relative w-full aspect-[16/9] max-h-[480px] bg-[#050506] border border-white/[0.06] rounded-none p-6 overflow-hidden">
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/[0.06]" />
            <div className="absolute top-1/2 left-0 right-0 h-px bg-white/[0.06]" />

            <span className="absolute top-3 left-4 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
              Elite (Grid &amp; Corrida)
            </span>
            <span className="absolute top-3 right-4 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
              Forte em classificação
            </span>
            <span className="absolute bottom-3 left-4 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
              Recupera em corrida
            </span>
            <span className="absolute bottom-3 right-4 text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
              Pelotão intermediário
            </span>

            <div className="relative w-full h-full">
              {scatterPoints.map((pt) => {
                const xPct = 5 + ((pt.avgQualy - 1) / 21) * 90;
                const yPct = 8 + ((pt.avgRace - 1) / 21) * 82;
                return (
                  <button
                    key={pt.sigla}
                    type="button"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    onClick={() => onSelectDriver && onSelectDriver(pt.sigla)}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform hover:scale-110 z-10"
                    style={{ left: `${xPct}%`, top: `${yPct}%` }}
                  >
                    <span
                      className="w-7 h-7 rounded-none flex items-center justify-center font-mono text-[9px] font-bold text-white border border-white/25"
                      style={{ backgroundColor: pt.corEquipe || '#475569' }}
                    >
                      {pt.sigla}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Telemetry Table */}
      {activeTab === 'telemetry' && (
        <div className="bg-transparent border-t border-b border-white/[0.07] rounded-none overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                  <th className="py-3 px-5">Piloto</th>
                  <th className="py-3 px-4">Equipe</th>
                  <th className="py-3 px-4 text-right">Ultrapassagens</th>
                  <th className="py-3 px-4 text-right">V. rápidas</th>
                  <th className="py-3 px-4 text-right">Poles</th>
                  <th className="py-3 px-4 text-right">Pódios</th>
                  <th className="py-3 px-5 text-right">Pontos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {drivers.map((d) => (
                  <tr
                    key={d.sigla}
                    onClick={() => onSelectDriver && onSelectDriver(d.sigla)}
                    className="hover:bg-white/[0.025] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-1 h-5 rounded-none shrink-0"
                          style={{ backgroundColor: d.corEquipe || '#475569' }}
                        />
                        <span className="font-semibold text-white">{d.nome}</span>
                        <span className="font-mono text-zinc-600">#{d.numero}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-400">{d.equipe}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">{d.overtakes}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">{d.fastest_laps}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">{d.poles}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">{d.podiums}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-bold text-white">{d.pontos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
