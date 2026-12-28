// src/components/LiveRankingView.jsx - Live Performance & Consistency Index (Visual Minimalista)
import React, { useState, useMemo } from 'react';
import { getLiveRankingData, getConstructorLiveRankingData } from '../services/f1DataEngine';
import { BarChart3, Search } from 'lucide-react';

const MOMENTUM_LABEL = {
  HOT: 'Em alta',
  WARM: 'Subindo',
  COLD: 'Em queda',
};

export function LiveRankingView({ selectedYear }) {
  const [category, setCategory] = useState('drivers');
  const [searchTerm, setSearchTerm] = useState('');

  const rawDriverRanking = useMemo(() => getLiveRankingData(selectedYear), [selectedYear]);
  const rawConstructorRanking = useMemo(() => getConstructorLiveRankingData(selectedYear), [selectedYear]);

  const driverRanking = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return rawDriverRanking.filter(
      (r) =>
        r.nome.toLowerCase().includes(q) ||
        r.sigla.toLowerCase().includes(q) ||
        r.equipe.toLowerCase().includes(q)
    );
  }, [rawDriverRanking, searchTerm]);

  const constructorRanking = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return rawConstructorRanking.filter(
      (r) =>
        r.nome.toLowerCase().includes(q) ||
        r.equipe_sigla.toLowerCase().includes(q) ||
        r.pilotos?.some((p) => p.nome.toLowerCase().includes(q) || p.sigla.toLowerCase().includes(q))
    );
  }, [rawConstructorRanking, searchTerm]);

  const isDrivers = category === 'drivers';
  const rawCurrent = isDrivers ? rawDriverRanking : rawConstructorRanking;
  const leader = isDrivers ? driverRanking[0] : constructorRanking[0];

  if (rawDriverRanking.length === 0 && rawConstructorRanking.length === 0) {
    return (
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none py-16 px-6 text-center space-y-2">
        <BarChart3 className="w-7 h-7 mx-auto text-zinc-600" />
        <h2 className="font-display text-2xl font-bold text-white uppercase">
          Sem dados de Live Ranking em {selectedYear}
        </h2>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          O índice de performance e consistência é gerado automaticamente assim que a primeira corrida for registrada.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400">
            Temporada {selectedYear}
            <span className="mx-1.5 text-zinc-600">·</span>
            Índice de performance e consistência
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
            Live Ranking
          </h1>
          <p className="text-sm text-zinc-400 max-w-2xl">
            {isDrivers
              ? 'Pontuação oficial ponderada por consistência, ritmo recente e confiabilidade mecânica.'
              : 'Desempenho combinado das equipes com dobradinhas, confiabilidade do conjunto e ritmo recente.'}
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="font-display text-2xl font-extrabold text-white tabular-nums">{rawCurrent.length}</div>
            <div className="text-[11px] text-zinc-500">{isDrivers ? 'Pilotos' : 'Equipes'}</div>
          </div>
          <div className="w-px h-7 bg-white/[0.08]" />
          <div>
            <div className="font-display text-2xl font-extrabold text-white truncate max-w-[180px]">
              {leader?.nome || '—'}
            </div>
            <div className="text-[11px] text-zinc-500">Líder atual</div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-5 border-b border-white/[0.07] sm:border-b-0">
          {[
            { id: 'drivers', label: 'Pilotos' },
            { id: 'constructors', label: 'Equipes' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setCategory(t.id)}
              className={`relative pb-2 sm:pb-1 text-xs font-medium transition-colors cursor-pointer ${
                category === t.id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {t.label}
              {category === t.id && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
              )}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder={isDrivers ? 'Buscar piloto ou equipe...' : 'Buscar equipe ou piloto...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-transparent border-b border-white/[0.14] focus:border-white/25 rounded-none text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                <th className="py-3 px-4 w-20 text-center">Pos</th>
                <th className="py-3 px-4">{isDrivers ? 'Piloto' : 'Equipe'}</th>
                <th className="py-3 px-4 text-right">Score</th>
                <th className="py-3 px-4 text-right">Oficiais</th>
                <th className="py-3 px-4 text-right">Gap</th>
                <th className="py-3 px-4 text-right">Término</th>
                <th className="py-3 px-4 text-right">Último GP</th>
                <th className="py-3 px-4 text-center">Momento</th>
                <th className="py-3 px-4 text-right">{isDrivers ? 'V / P / DNF' : 'V / P / 1-2 / DNF'}</th>
                <th className="py-3 px-4 text-right">Projeção</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {(isDrivers ? driverRanking : constructorRanking).map((row) => {
                const isLeader = row.pos === 1;
                const teamColor = isDrivers ? row.corEquipe : row.cor;
                return (
                  <tr key={isDrivers ? row.sigla : row.nome} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4 text-center font-mono tabular-nums">
                      <span className={isLeader ? 'text-white font-bold' : 'text-zinc-400'}>
                        {row.pos}
                      </span>
                      {row.posDelta > 0 && (
                        <span className="ml-1.5 text-[10px] text-emerald-400/90">+{row.posDelta}</span>
                      )}
                      {row.posDelta < 0 && (
                        <span className="ml-1.5 text-[10px] text-rose-400/90">{row.posDelta}</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-1 h-7 rounded-none shrink-0"
                          style={{ backgroundColor: teamColor || '#475569' }}
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{row.nome}</div>
                          <div className="text-[11px] text-zinc-500 truncate">
                            {isDrivers
                              ? `${row.equipe} · #${row.numero}`
                              : (row.pilotos || []).map((p) => p.nome).join(', ') || 'Grid principal'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-white">
                      {row.pontos}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                      {row.officialPontos ?? '—'}
                      {row.sprintPontos > 0 && (
                        <span className="block text-[10px] text-zinc-500">+{row.sprintPontos} spr</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-400">
                      {isLeader ? '—' : `-${row.gapLeader}`}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                      {row.consistencyRate ?? 100}%
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                      {(row.lastGpPts || 0) > 0 ? `+${row.lastGpPts}` : row.lastGpPts || 0}
                    </td>

                    <td className="py-3 px-4 text-center text-zinc-400">
                      {MOMENTUM_LABEL[row.formTrend] || 'Estável'}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                      {isDrivers
                        ? `${row.vitorias}V · ${row.podios}P · ${row.dnfs || 0} DNF`
                        : `${row.vitorias}V · ${row.podios}P · ${row.oneTwoFinishes || 0} 1-2 · ${row.dnfs || 0}`}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                      {row.projectedEndSeasonPoints}
                    </td>

                    <td className="py-3 px-4 text-right text-zinc-400 whitespace-nowrap">
                      {row.isEliminated ? 'Eliminado' : 'Na briga'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
