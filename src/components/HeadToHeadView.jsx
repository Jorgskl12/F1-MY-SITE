// src/components/HeadToHeadView.jsx - Comparador Direto de Pilotos (Visual Minimalista)
import React, { useState, useMemo } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { getAllTimeHallOfFame, getSeasonHallOfFame } from '../services/f1DataEngine';
import { CustomSelect } from './CustomControls';

export function HeadToHeadView({
  selectedYear,
  onSelectDriverModal,
}) {
  const [mode, setMode] = useState('allTime');

  const driversList = useMemo(() => {
    return mode === 'allTime'
      ? getAllTimeHallOfFame()
      : getSeasonHallOfFame(selectedYear);
  }, [mode, selectedYear]);

  const [driverAId, setDriverAId] = useState('HAM');
  const [driverBId, setDriverBId] = useState('ROS');

  const driverA = useMemo(() => {
    return driversList.find((d) => d.id === driverAId) || driversList[0] || null;
  }, [driversList, driverAId]);

  const driverB = useMemo(() => {
    return driversList.find((d) => d.id === driverBId) || driversList[1] || null;
  }, [driversList, driverBId]);

  const swapDrivers = () => {
    setDriverAId(driverBId);
    setDriverBId(driverAId);
  };

  const metrics = useMemo(() => {
    if (!driverA || !driverB) return [];
    return [
      { label: 'Títulos mundiais', valA: driverA.titulos, valB: driverB.titulos },
      { label: 'Vitórias em GPs', valA: driverA.vitorias, valB: driverB.vitorias },
      { label: 'Pódios', valA: driverA.podiums, valB: driverB.podiums },
      { label: 'Pole positions', valA: driverA.poles, valB: driverB.poles },
      { label: 'Voltas mais rápidas', valA: driverA.fastest_laps, valB: driverB.fastest_laps },
      { label: 'Pontos totais', valA: driverA.pontos, valB: driverB.pontos },
      { label: 'Taxa de vitórias', valA: driverA.win_rate, valB: driverB.win_rate, unit: '%' },
      { label: 'Ultrapassagens', valA: driverA.overtakes, valB: driverB.overtakes },
      { label: 'GPs disputados', valA: driverA.corridas, valB: driverB.corridas },
    ];
  }, [driverA, driverB]);

  const headToHeadScore = useMemo(() => {
    let scoreA = 0;
    let scoreB = 0;
    for (const m of metrics) {
      if (m.valA > m.valB) scoreA++;
      else if (m.valB > m.valA) scoreB++;
    }
    return { scoreA, scoreB };
  }, [metrics]);

  const driverOptions = useMemo(() => {
    return driversList.map((d) => ({
      value: d.id,
      label: `${d.nome} (${d.pais})`,
    }));
  }, [driversList]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Comparador <span className="text-zinc-600 mx-1">·</span> Duelo Direto
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Head-to-Head
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            Compare o desempenho e os números de dois pilotos na história ou na temporada selecionada.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-[#0c0c0e] p-1 border border-white/[0.07] rounded-none self-start">
          <button
            onClick={() => setMode('allTime')}
            className={`px-3.5 py-1.5 rounded-none text-xs font-medium transition-colors cursor-pointer ${
              mode === 'allTime' ? 'bg-white/[0.09] text-white' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            All-Time
          </button>
          <button
            onClick={() => setMode('season')}
            className={`px-3.5 py-1.5 rounded-none text-xs font-medium transition-colors cursor-pointer ${
              mode === 'season' ? 'bg-white/[0.09] text-white' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            Temporada {selectedYear}
          </button>
        </div>
      </div>

      {/* Arena */}
      <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-stretch">
        {/* Driver A */}
        <div className="md:col-span-5 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">Piloto 1</span>
            <CustomSelect
              value={driverAId}
              onChange={setDriverAId}
              options={driverOptions}
              className="max-w-[220px]"
            />
          </div>

          {driverA && (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <span className="w-12 h-12 rounded-none bg-[#131316] border border-white/[0.08] flex items-center justify-center font-mono font-bold text-sm text-white shrink-0">
                  {driverA.id}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-extrabold text-white uppercase tracking-tight truncate">
                    {driverA.nome}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {driverA.pais}
                    {driverA.titulos > 0 && (
                      <>
                        <span className="text-zinc-600 mx-1.5">·</span>
                        <span className="text-zinc-200 tabular-nums">
                          {driverA.titulos} {driverA.titulos === 1 ? 'título' : 'títulos'}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-zinc-500">{driverA.equipeAtual || 'Lenda Histórica'}</span>
                <button
                  onClick={() => onSelectDriverModal && onSelectDriverModal(driverA)}
                  className="text-zinc-300 hover:text-white font-medium transition-colors cursor-pointer"
                >
                  Ver perfil
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Center Score & Swap */}
        <div className="md:col-span-1 flex md:flex-col items-center justify-center gap-2 py-1">
          <div className="font-mono tabular-nums text-lg font-bold text-white">
            {headToHeadScore.scoreA}–{headToHeadScore.scoreB}
          </div>
          <button
            onClick={swapDrivers}
            className="p-2 rounded-none bg-white/[0.012] border-t border-b border-white/[0.07] hover:bg-white/[0.05] text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title="Inverter pilotos"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Driver B */}
        <div className="md:col-span-5 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">Piloto 2</span>
            <CustomSelect
              value={driverBId}
              onChange={setDriverBId}
              options={driverOptions}
              className="max-w-[220px]"
            />
          </div>

          {driverB && (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <span className="w-12 h-12 rounded-none bg-[#131316] border border-white/[0.08] flex items-center justify-center font-mono font-bold text-sm text-white shrink-0">
                  {driverB.id}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-extrabold text-white uppercase tracking-tight truncate">
                    {driverB.nome}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {driverB.pais}
                    {driverB.titulos > 0 && (
                      <>
                        <span className="text-zinc-600 mx-1.5">·</span>
                        <span className="text-zinc-200 tabular-nums">
                          {driverB.titulos} {driverB.titulos === 1 ? 'título' : 'títulos'}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                <span className="text-zinc-500">{driverB.equipeAtual || 'Lenda Histórica'}</span>
                <button
                  onClick={() => onSelectDriverModal && onSelectDriverModal(driverB)}
                  className="text-zinc-300 hover:text-white font-medium transition-colors cursor-pointer"
                >
                  Ver perfil
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hairline Metric Comparison Table */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
          <h3 className="text-xs font-semibold text-zinc-300">Comparação por estatística</h3>
          <div className="flex items-center gap-4 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-0.5 bg-[#e10600] rounded-full" />
              {driverA?.id}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-0.5 bg-slate-400 rounded-full" />
              {driverB?.id}
            </span>
          </div>
        </div>

        <div className="divide-y divide-white/[0.05]">
          {metrics.map((m) => {
            const aWins = m.valA > m.valB;
            const bWins = m.valB > m.valA;
            const total = (m.valA || 0) + (m.valB || 0);
            const pctA = total > 0 ? (m.valA / total) * 100 : 50;

            return (
              <div key={m.label} className="px-5 py-3.5 space-y-2">
                <div className="grid grid-cols-3 items-baseline gap-3">
                  <div
                    className={`font-mono tabular-nums text-sm ${
                      aWins ? 'text-white font-bold' : 'text-zinc-500'
                    }`}
                  >
                    {m.valA}
                    {m.unit || ''}
                  </div>
                  <div className="text-xs text-zinc-400 text-center">{m.label}</div>
                  <div
                    className={`font-mono tabular-nums text-sm text-right ${
                      bWins ? 'text-white font-bold' : 'text-zinc-500'
                    }`}
                  >
                    {m.valB}
                    {m.unit || ''}
                  </div>
                </div>

                <div className="h-[3px] w-full bg-white/[0.05] rounded-none overflow-hidden flex">
                  <div
                    className={`h-full transition-all duration-300 ${
                      aWins ? 'bg-[#e10600]' : 'bg-white/[0.14]'
                    }`}
                    style={{ width: `${pctA}%` }}
                  />
                  <div
                    className={`h-full transition-all duration-300 ${
                      bWins ? 'bg-slate-300' : 'bg-white/[0.07]'
                    }`}
                    style={{ width: `${100 - pctA}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
