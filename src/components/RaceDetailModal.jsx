import React, { useState, useEffect } from 'react';
import { getEnrichedRaceDetail } from '../services/f1DataEngine';
import { TeamLogo } from './TeamLogo';
import { ModalPortal } from './common/ModalPortal';
import { TelemetryPaceModal } from './TelemetryPaceModal';
import { getF1WeekendSessions } from '../utils/f1WeekendFormat';
import { 
  X, 
  Zap, 
  Timer, 
  Clock, 
  Flag, 
  AlertTriangle, 
  ArrowUpRight, 
  ArrowDownRight, 
  Minus,
  Calendar,
  Globe,
  MapPin,
  Gauge,
  Thermometer,
  Shield,
  Layers,
  ChevronRight,
  Wrench,
  Activity
} from 'lucide-react';

/**
 * Formata datas ISO (ex: 2016-09-04T13:00:00Z ou 2016-09-04) em formato legível e profissional
 */
function formatRaceDateTime(rawDateStr) {
  if (!rawDateStr) {
    return {
      dateFormatted: 'Data a definir',
      localTrackTime: '14:00 (Horário Local)',
      utcTime: '12:00 UTC',
      brtTime: '09:00 BRT',
      dayOfWeek: 'Domingo'
    };
  }

  // Tenta parsear datas ISO ou normais
  let d = new Date(rawDateStr);
  if (isNaN(d.getTime())) {
    // Caso seja apenas YYYY-MM-DD
    const parts = rawDateStr.split('-');
    if (parts.length === 3) {
      d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 14, 0);
    }
  }

  if (isNaN(d.getTime())) {
    return {
      dateFormatted: rawDateStr,
      localTrackTime: '14:00 (Horário Local)',
      utcTime: '12:00 UTC',
      brtTime: '09:00 BRT',
      dayOfWeek: 'Domingo'
    };
  }

  const dateFormatted = d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const dayOfWeek = d.toLocaleDateString('pt-BR', { weekday: 'long' });
  const dayCapitalized = dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1);

  // UTC Time
  const utcHours = String(d.getUTCHours()).padStart(2, '0');
  const utcMinutes = String(d.getUTCMinutes()).padStart(2, '0');
  const utcTime = `${utcHours}:${utcMinutes} UTC`;

  // Local Track Time (Aproximação CEST UTC+2 para corridas europeias em geral)
  const localTrackHours = String((d.getUTCHours() + 2) % 24).padStart(2, '0');
  const localTrackTime = `${localTrackHours}:${utcMinutes} (Horário Local do Circuito)`;

  // Horário de Brasília (BRT - UTC-3)
  const brtHours = String((d.getUTCHours() - 3 + 24) % 24).padStart(2, '0');
  const brtTime = `${brtHours}:${utcMinutes} BRT (Brasília)`;

  return {
    dateFormatted,
    localTrackTime,
    utcTime,
    brtTime,
    dayOfWeek: dayCapitalized
  };
}

export function RaceDetailModal({ year, raceId, onClose }) {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('RACE');
  const [telemetryModalOpen, setTelemetryModalOpen] = useState(false);

  useEffect(() => {
    if (raceId) {
      const detail = getEnrichedRaceDetail(year, raceId);
      setData(detail);
      setActiveTab('RACE');
    } else {
      setData(null);
    }
  }, [year, raceId]);

  if (!raceId || !data) return null;

  const dateTimeInfo = formatRaceDateTime(data.data);

  return (
    <ModalPortal onClose={onClose}>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden"
      >
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity" 
          onClick={onClose} 
        />
        <div 
          className="bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.08] rounded-none w-full max-w-5xl max-h-[92vh] flex flex-col relative overflow-hidden font-sans"
          onClick={e => e.stopPropagation()}
        >
        {/* Top Accent Line */}
        <div className="h-[2px] w-full bg-[#e10600]/80 shrink-0" />

        {/* Header */}
        <div className="p-6 sm:p-7 border-b border-white/[0.07] bg-[#050506] flex items-start justify-between shrink-0 gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5 text-xs font-medium text-zinc-400">
              <span className="text-white tabular-nums">Etapa {data.id}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className={data.isSprint ? 'text-amber-400 font-semibold' : 'text-zinc-300'}>
                {data.isSprint ? 'Fim de semana Sprint' : 'Fim de semana padrão'}
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className={data.isCompleted ? 'text-emerald-400' : 'text-zinc-400'}>
                {data.isCompleted ? 'Concluído' : 'Agendado'}
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight truncate">
              {data.gp_nome}
            </h2>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-zinc-400 mt-2 font-mono flex-wrap">
              <span className="flex items-center gap-1.5 text-zinc-200 font-semibold">
                <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                {data.circuito}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1.5 text-zinc-300">
                <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                {data.pais}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {dateTimeInfo.dateFormatted}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTelemetryModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] rounded-none text-xs font-medium transition cursor-pointer"
              title="Analisar Telemetria e Ritmo do Assetto Corsa"
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ritmo & Telemetria AC</span>
            </button>

            <button 
              onClick={onClose}
              className="p-2.5 text-zinc-400 hover:text-white bg-white/[0.04] hover:bg-white/10 rounded-none transition border border-white/10 shrink-0 cursor-pointer"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Highlights para Corridas Concluídas */}
        {data.isCompleted && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 px-6 sm:px-8 py-3.5 bg-[#0c0c0e] border-b border-white/[0.06] shrink-0">
            <div className="flex items-center gap-3.5 bg-white/[0.02] rounded-none p-3 border border-white/[0.06]">
              <div className="w-9 h-9 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase font-bold text-zinc-400 font-mono tracking-wider">Pole Position</div>
                <div className="text-xs sm:text-sm font-bold text-white font-mono truncate">{data.polePosition?.nome || '-'}</div>
                <div className="text-[11px] text-zinc-400 font-mono">{data.polePosition?.tempo || '-'}</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 bg-white/[0.02] rounded-none p-3 border border-white/[0.06]">
              <div className="w-9 h-9 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-sky-400" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase font-bold text-zinc-400 font-mono tracking-wider">Volta Mais Rápida</div>
                <div className="text-xs sm:text-sm font-bold text-white font-mono truncate">{data.fastestLap?.nome || '-'}</div>
                <div className="text-[11px] text-zinc-400 font-mono">{data.fastestLap?.tempo ? `${data.fastestLap.tempo} (V${data.fastestLap.lap})` : '-'}</div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 bg-white/[0.02] rounded-none p-3 border border-white/[0.06]">
              <div className="w-9 h-9 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-purple-400" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase font-bold text-zinc-400 font-mono tracking-wider">Total de Voltas</div>
                <div className="text-xs sm:text-sm font-bold text-white font-mono">{data.totalLaps > 0 ? data.totalLaps : '-'} Voltas</div>
                <div className="text-[11px] text-zinc-400 font-mono">{data.lapsLed?.length ? `${data.lapsLed.length} líderes de prova` : '-'}</div>
              </div>
            </div>
          </div>
        )}

        {/* Corpo do Modal */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#050506]">
          {!data.isCompleted ? (
            /* VISUAL ULTRA-PROFISSIONAL PARA SESSÕES NÃO REALIZADAS / FUTURAS */
            <div className="p-6 sm:p-8 space-y-8 animate-in fade-in duration-300">
              {/* Banner de Status & Horários do Evento */}
              <div className="p-6 rounded-none bg-[#131316] border border-white/[0.07] relative overflow-hidden">
                <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
                  <span className="text-xs font-medium text-zinc-400">
                    Calendário Oficial {year} · {data.isSprint ? 'Formato Sprint' : 'Formato Padrão'}
                  </span>
                  <div className="text-xs font-mono tabular-nums text-zinc-400">
                    Etapa {data.id} de {data.totalSeasonRaces || 40}
                  </div>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold font-mono text-white mb-2">
                  Dossiê Pré-Corrida: {data.gp_nome}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 font-mono leading-relaxed max-w-3xl">
                  Esta etapa ainda não teve seus resultados computados. Confira abaixo a programação dos horários locais do circuito, fuso horário UTC e especificações da pista.
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <button
                    onClick={() => setTelemetryModalOpen(true)}
                    className="px-5 py-2.5 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white font-mono font-bold text-xs transition flex items-center gap-2 cursor-pointer"
                  >
                    <Activity className="w-4 h-4 text-white" />
                    <span>Importar Telemetria AC desta Etapa</span>
                  </button>
                </div>

                {/* Bloco de Horários da Pista */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-white/10 font-mono">
                  <div className="bg-black/30 rounded-none p-3.5 border border-white/5">
                    <div className="text-[10px] text-zinc-400 uppercase tracking-wider">Horário Local da Pista</div>
                    <div className="text-base font-bold text-amber-300 mt-1 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                      {dateTimeInfo.localTrackTime}
                    </div>
                  </div>

                  <div className="bg-black/30 rounded-none p-3.5 border border-white/5">
                    <div className="text-[10px] text-zinc-400 uppercase tracking-wider">Horário Universal (UTC)</div>
                    <div className="text-base font-bold text-sky-300 mt-1 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                      {dateTimeInfo.utcTime}
                    </div>
                  </div>

                  <div className="bg-black/30 rounded-none p-3.5 border border-white/5">
                    <div className="text-[10px] text-zinc-400 uppercase tracking-wider">Horário de Brasília (BRT)</div>
                    <div className="text-base font-bold text-emerald-300 mt-1 flex items-center gap-1.5">
                      <Timer className="w-4 h-4 text-emerald-400 shrink-0" />
                      {dateTimeInfo.brtTime}
                    </div>
                  </div>
                </div>
              </div>

              {/* Programação Oficial do Fim de Semana F1 */}
              <div>
                <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3.5 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#e10600]" /> Programação Oficial ({data.isSprint ? 'Sprint' : 'Padrão'})
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {getF1WeekendSessions(!!data.isSprint).map((slot, idx) => (
                    <div
                      key={slot.id}
                      className={`p-3.5 rounded-none border transition-colors ${
                        slot.accent === 'red'
                          ? 'bg-[#e10600]/10 border-[#e10600]/30'
                          : slot.accent === 'amber'
                          ? 'bg-white/[0.03] border-white/[0.12]'
                          : 'bg-[#050506]/60 border-white/[0.06]'
                      }`}
                    >
                      <div className="text-[10px] font-medium uppercase flex items-center justify-between text-zinc-400">
                        <span>{slot.day}</span>
                        <span className="font-mono text-zinc-500">{idx + 1}. {slot.code}</span>
                      </div>
                      <div className="text-sm font-semibold text-white mt-1">{slot.label}</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">{slot.detail}</div>
                      <div className="text-xs font-mono tabular-nums text-white mt-2.5 font-semibold">
                        {slot.localTime} <span className="text-zinc-500 font-normal">local</span>
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-zinc-500 mt-0.5">
                        {slot.utcTime} · {slot.brtTime}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tabela TL1 quando houver tempos importados */}
                {data.practiceResults && data.practiceResults.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-white/[0.07]">
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-zinc-300" />
                        <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                          TL1 — Treino Livre
                        </h4>
                      </div>
                      <span className="text-xs font-mono text-zinc-400 tabular-nums">
                        {data.practiceResults.length} pilotos
                      </span>
                    </div>

                    <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden font-mono">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                              <th className="p-3.5 w-12 text-center">Pos</th>
                              <th className="p-3.5">Piloto & Equipe</th>
                              <th className="p-3.5 text-right">Melhor Volta</th>
                              <th className="p-3.5 text-right">Diferença</th>
                              <th className="p-3.5 text-center">Voltas</th>
                              <th className="p-3.5 text-center">Composto</th>
                              <th className="p-3.5 text-right hidden sm:table-cell">Speed Trap</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {data.practiceResults.map((p, idx) => {
                              const isP1 = p.pos === 1;
                              const isP2 = p.pos === 2;
                              const isP3 = p.pos === 3;
                              return (
                                <tr key={`${p.piloto_sigla}-${idx}`} className="hover:bg-white/[0.03] transition">
                                  <td className="p-3.5 text-center">
                                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-none font-black text-xs ${
                                      isP1 
                                        ? 'bg-white/[0.05] text-zinc-200 border border-white/[0.1]' 
                                        : isP2
                                        ? 'bg-white/[0.06] text-zinc-200 border border-white/[0.1]'
                                        : isP3
                                        ? 'bg-white/[0.04] text-zinc-300 border border-white/[0.08]'
                                        : 'text-zinc-400 bg-white/[0.04]'
                                    }`}>
                                      P{p.pos}
                                    </span>
                                  </td>
                                  <td className="p-3.5">
                                    <div className="flex items-center gap-2.5">
                                      <TeamLogo siglaOrName={p.equipe} className="w-5 h-5 shrink-0" />
                                      <div>
                                        <div className="font-bold text-white flex items-center gap-1.5">
                                          <span>{p.nome}</span>
                                          <span className="text-[10px] text-zinc-400 font-normal">#{p.numero}</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{p.equipe}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-3.5 text-right">
                                    <span className={`font-mono font-bold ${isP1 ? 'text-purple-400' : 'text-zinc-200'}`}>
                                      {p.tempo}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-right text-zinc-400 text-xs font-mono">
                                    <span className={isP1 ? 'text-emerald-400 font-bold' : ''}>
                                      {p.gap}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-center font-mono text-zinc-300 text-xs">
                                    {p.voltas}
                                  </td>
                                  <td className="p-3.5 text-center">
                                    <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-none uppercase tracking-wider ${
                                      p.pneu === 'ULTRASOFT'
                                        ? 'bg-white/[0.05] text-zinc-200 border border-white/[0.1]'
                                        : p.pneu === 'SUPERSOFT'
                                        ? 'bg-red-900/40 text-red-300 border border-red-500/40'
                                        : p.pneu === 'SOFT'
                                        ? 'bg-yellow-900/40 text-yellow-300 border border-yellow-500/40'
                                        : 'bg-white/[0.06] text-zinc-300 border border-white/[0.12]'
                                    }`}>
                                      {p.pneu || 'SOFT'}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-right font-mono text-cyan-400 text-xs hidden sm:table-cell">
                                    {p.speedTrap}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Ficha Técnica da Pista */}
              <div>
                <h4 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider mb-3.5 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-sky-400" /> Especificações do Circuito: {data.circuito}
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  <div className="p-3.5 rounded-none bg-white/[0.02] border border-white/[0.06]">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Extensão da Pista</div>
                    <div className="text-sm font-bold text-white mt-1">4.574 km</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">Traçado Oficial</div>
                  </div>

                  <div className="p-3.5 rounded-none bg-white/[0.02] border border-white/[0.06]">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Distância do GP</div>
                    <div className="text-sm font-bold text-white mt-1">306.4 km</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">67 Voltas Previstas</div>
                  </div>

                  <div className="p-3.5 rounded-none bg-white/[0.02] border border-white/[0.06]">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Zonas de DRS</div>
                    <div className="text-sm font-bold text-emerald-400 mt-1">2 Zonas Ativas</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">Asa Traseira Móvel</div>
                  </div>

                  <div className="p-3.5 rounded-none bg-white/[0.02] border border-white/[0.06]">
                    <div className="text-[10px] text-zinc-500 uppercase font-bold">Abrasividade do Asfalto</div>
                    <div className="text-sm font-bold text-amber-400 mt-1">Média / Alta</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">Desgaste de Pneus</div>
                  </div>
                </div>
              </div>

              {/* Preview das Equipes Confirmadas no Grid */}
              <div>
                <h4 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider mb-3.5 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-yellow-500" /> Grid de Escuderias Confirmadas
                  </span>
                  <span className="text-[10px] text-zinc-500">11 Equipes • 22 Pilotos</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 font-mono">
                  {[
                    { sigla: 'mer', name: 'Mercedes-AMG', color: '#00D2BE' },
                    { sigla: 'fer', name: 'Scuderia Ferrari', color: '#DC0000' },
                    { sigla: 'rb', name: 'Red Bull Racing', color: '#1E41CC' },
                    { sigla: 'For', name: 'Force India', color: '#FF80C7' },
                    { sigla: 'wil', name: 'Williams Racing', color: '#005AFF' },
                    { sigla: 'mcl', name: 'McLaren F1', color: '#FF8700' },
                    { sigla: 'Tor', name: 'Toro Rosso', color: '#00327D' },
                    { sigla: 'haas', name: 'Haas F1 Team', color: '#7B7B7B' },
                    { sigla: 'REN', name: 'Renault F1', color: '#FFD800' },
                    { sigla: 'sau', name: 'Sauber F1', color: '#006EFF' },
                    { sigla: 'Mar', name: 'Manor Racing', color: '#ED1B24' },
                  ].map((team) => (
                    <div 
                      key={team.sigla}
                      className="p-3 rounded-none bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/20 transition flex items-center gap-3"
                    >
                      <TeamLogo siglaOrName={team.sigla} className="w-6 h-6 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{team.name}</div>
                        <div className="text-[10px] text-zinc-500">Confirmada</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* TABELAS DE CORRIDAS REALIZADAS */
            <div className="p-6 sm:p-8 space-y-8">
              <div className="flex gap-2 border-b border-white/10 pb-4">
                <button 
                  onClick={() => setActiveTab('RACE')}
                  className={`px-4 py-2 rounded-none text-xs font-bold uppercase tracking-wider font-mono transition cursor-pointer ${activeTab === 'RACE' ? 'bg-[#e10600] text-white  ' : 'bg-[#0c0c0e] text-zinc-400 hover:bg-white/[0.08]'}`}
                >
                  Corrida (Race)
                </button>
                {data.isSprint && (
                  <>
                    <button 
                      onClick={() => setActiveTab('SPRINT')}
                      className={`px-4 py-2 rounded-none text-xs font-bold uppercase tracking-wider font-mono transition cursor-pointer ${activeTab === 'SPRINT' ? 'bg-[#e10600] text-white  ' : 'bg-[#0c0c0e] text-zinc-400 hover:bg-white/[0.08]'}`}
                    >
                      Sprint
                    </button>
                    <button 
                      onClick={() => setActiveTab('SPRINT_QUALY')}
                      className={`px-4 py-2 rounded-none text-xs font-bold uppercase tracking-wider font-mono transition cursor-pointer ${activeTab === 'SPRINT_QUALY' ? 'bg-[#e10600] text-white  ' : 'bg-[#0c0c0e] text-zinc-400 hover:bg-white/[0.08]'}`}
                    >
                      Sprint Qualy
                    </button>
                  </>
                )}
                <button 
                  onClick={() => setActiveTab('QUALY')}
                  className={`px-4 py-2 rounded-none text-xs font-semibold transition cursor-pointer ${activeTab === 'QUALY' ? 'bg-[#e10600] text-white' : 'bg-[#131316] text-zinc-400 hover:text-white'}`}
                >
                  Classificação (Q1–Q3)
                </button>
                {data.practiceResults?.length > 0 && (
                  <button 
                    onClick={() => setActiveTab('PRACTICE')}
                    className={`px-4 py-2 rounded-none text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${activeTab === 'PRACTICE' ? 'bg-[#e10600] text-white' : 'bg-[#131316] text-zinc-400 hover:text-white'}`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>TL1</span>
                  </button>
                )}

                <button
                  onClick={() => setTelemetryModalOpen(true)}
                  className="px-4 py-2 rounded-none text-xs font-bold uppercase tracking-wider font-mono transition cursor-pointer flex items-center gap-1.5 bg-white/[0.04] text-zinc-300 border border-white/[0.08] hover:bg-white/[0.08] ml-auto"
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Análise de Ritmo AC</span>
                </button>
              </div>

              {/* Aba Corrida */}
              {activeTab === 'RACE' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse font-mono">
                        <thead>
                          <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                            <th className="p-4 w-12 text-center">Pos</th>
                            <th className="p-4 w-12 text-center">+/-</th>
                            <th className="p-4">Piloto & Equipe</th>
                            <th className="p-4 text-center">Grid</th>
                            <th className="p-4">Tempo / Diferença</th>
                            <th className="p-4 text-center hidden md:table-cell">Voltas</th>
                            <th className="p-4 text-center hidden lg:table-cell">Pits</th>
                            <th className="p-4 text-right">Pts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {data.raceResults.map((r) => (
                            <tr key={r.sigla} className="hover:bg-white/[0.03] transition">
                              <td className="p-4 text-center">
                                <span className={`text-base font-black ${
                                  r.finalPosition === 1 ? 'text-amber-400' :
                                  r.finalPosition === 2 ? 'text-zinc-300' :
                                  r.finalPosition === 3 ? 'text-amber-700' : 'text-zinc-500'
                                }`}>
                                  {r.finalPosition > 0 ? r.finalPosition : r.status}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                {r.positionsGained > 0 ? (
                                  <div className="flex items-center justify-center text-emerald-400 font-bold text-xs">
                                    <ArrowUpRight className="w-3 h-3 mr-0.5" />{r.positionsGained}
                                  </div>
                                ) : r.positionsGained < 0 ? (
                                  <div className="flex items-center justify-center text-rose-400 font-bold text-xs">
                                    <ArrowDownRight className="w-3 h-3 mr-0.5" />{Math.abs(r.positionsGained)}
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center text-zinc-600">
                                    <Minus className="w-3 h-3" />
                                  </div>
                                )}
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-2.5">
                                  <TeamLogo siglaOrName={r.equipe} className="w-5 h-5 shrink-0" />
                                  <div>
                                    <div className="font-bold text-white flex items-center gap-1.5">
                                      {r.nome}
                                      {r.fastestLap && <Timer className="w-3 h-3 text-cyan-400" title="Volta Mais Rápida" />}
                                    </div>
                                    <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{r.equipe}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-center text-zinc-400 text-xs">
                                P{r.startingPosition}
                              </td>
                              <td className="p-4">
                                <div className="text-zinc-200 font-semibold">
                                  {r.timeOrGap}
                                </div>
                                {r.status !== 'Finished' && !r.timeOrGap.includes('Volta') && (
                                  <div className="text-[10px] text-rose-400 uppercase mt-0.5">
                                    {r.status}
                                  </div>
                                )}
                              </td>
                              <td className="p-4 text-center hidden md:table-cell text-zinc-400">
                                {r.lapsCompleted}
                              </td>
                              <td className="p-4 text-center hidden lg:table-cell text-zinc-400">
                                {r.pitStops}
                              </td>
                              <td className="p-4 text-right">
                                <span className={`font-black ${r.points > 0 ? 'text-emerald-400' : 'text-zinc-600'}`}>
                                  {r.points > 0 ? `+${r.points}` : '0'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Aba Qualy */}
              {activeTab === 'QUALY' && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse font-mono">
                        <thead>
                          <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                            <th className="p-4 w-16 text-center">Pos</th>
                            <th className="p-4">Piloto & Equipe</th>
                            <th className="p-4 text-center">Tempo (Qualifying)</th>
                            <th className="p-4 text-right pr-6">Diferença (Gap)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {data.qualyResults.map((q) => (
                            <tr key={q.sigla} className="hover:bg-white/[0.03] transition">
                              <td className="p-4 text-center font-bold text-zinc-400">
                                {q.position === 1 ? (
                                  <span className="w-6 h-6 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] inline-flex items-center justify-center text-xs font-black">
                                    P1
                                  </span>
                                ) : (
                                  q.position
                                )}
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-2.5">
                                  <TeamLogo siglaOrName={q.equipe} className="w-5 h-5 shrink-0" />
                                  <div>
                                    <div className="font-bold text-white">{q.nome}</div>
                                    <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{q.equipe}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-center text-white text-xs font-semibold">
                                {q.bestTime || '-'}
                              </td>
                              <td className="p-4 text-right pr-6 text-zinc-400 text-xs">
                                {q.position === 1 ? (
                                  <span className="text-amber-400 font-bold">POLE</span>
                                ) : (
                                  q.gapToPole || '-'
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Aba SPRINT_QUALY */}
              {activeTab === 'SPRINT_QUALY' && data.isSprint && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden font-mono">
                    <div className="p-4 border-b border-white/10 bg-[#050506]/70 flex items-center justify-between">
                      <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                        <Timer className="w-4 h-4 text-amber-500" /> Classificação da Sprint (Sprint Qualy)
                      </h4>
                      <span className="text-[10px] text-zinc-300 bg-white/[0.05] px-2.5 py-1 rounded-none border border-white/[0.08]">
                        Grid da Corrida Sprint
                      </span>
                    </div>
                    
                    {data.sprintQualyResults && data.sprintQualyResults.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                              <th className="p-4 w-16 text-center">Pos</th>
                              <th className="p-4">Piloto & Equipe</th>
                              <th className="p-4 text-center">Tempo (Sprint Qualy)</th>
                              <th className="p-4 text-right pr-6">Diferença (Gap)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {data.sprintQualyResults.map((q) => (
                              <tr key={q.sigla} className="hover:bg-white/[0.03] transition">
                                <td className="p-4 text-center font-bold text-zinc-400">
                                  {q.position === 1 ? (
                                    <span className="w-6 h-6 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] inline-flex items-center justify-center text-xs font-black">
                                      P1
                                    </span>
                                  ) : (
                                    q.position
                                  )}
                                </td>
                                <td className="p-4">
                                  <div className="flex items-center gap-2.5">
                                    <TeamLogo siglaOrName={q.equipe} className="w-5 h-5 shrink-0" />
                                    <div>
                                      <div className="font-bold text-white">{q.nome}</div>
                                      <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{q.equipe}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4 text-center text-white text-xs font-semibold">
                                  {q.bestTime || '-'}
                                </td>
                                <td className="p-4 text-right pr-6 text-zinc-400 text-xs">
                                  {q.position === 1 ? (
                                    <span className="text-amber-400 font-bold">POLE SPRINT</span>
                                  ) : (
                                    q.gapToPole || '-'
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-zinc-500 text-xs">
                        Classificação da Sprint não disponível para esta etapa.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Aba Sprint */}
              {activeTab === 'SPRINT' && data.isSprint && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none overflow-hidden font-mono">
                    <div className="p-4 border-b border-white/10 bg-[#050506]/70 flex items-center justify-between">
                      <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                        <Flag className="w-4 h-4 text-emerald-500" /> Corrida Sprint
                      </h4>
                      <span className="text-[10px] text-zinc-400 bg-[#0c0c0e] px-2.5 py-1 rounded-none border border-white/[0.07]">
                        Top 8 Pontuadores
                      </span>
                    </div>
                    
                    {data.sprintResults && data.sprintResults.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                              <th className="p-4 w-12 text-center">Pos</th>
                              <th className="p-4">Piloto & Equipe</th>
                              <th className="p-4">Tempo / Diferença</th>
                              <th className="p-4 text-right">Pts</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {data.sprintResults.map((r, idx) => (
                              <tr key={`${r.sigla}-${idx}`} className="hover:bg-white/[0.03] transition">
                                <td className="p-4 text-center font-bold text-zinc-400">
                                  {r.finalPosition}
                                </td>
                                <td className="p-4">
                                  <div className="flex items-center gap-2.5">
                                    <TeamLogo siglaOrName={r.equipe} className="w-5 h-5 shrink-0" />
                                    <div>
                                      <div className="font-bold text-white">{r.nome}</div>
                                      <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{r.equipe}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4 text-zinc-300 text-xs">
                                  {r.timeOrGap}
                                </td>
                                <td className="p-4 text-right">
                                  <span className={`font-black ${r.points > 0 ? 'text-emerald-400' : 'text-zinc-600'}`}>
                                    {r.points > 0 ? `+${r.points}` : '0'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-zinc-500 text-xs">
                        Classificação de Corrida Sprint não disponível para esta etapa.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Aba TL1 */}
              {activeTab === 'PRACTICE' && data.practiceResults?.length > 0 && (
                <div className="space-y-6">
                  <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
                    <div className="p-4 border-b border-white/[0.07] bg-[#050506]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-zinc-300" />
                        <div>
                          <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                            TL1 — Treino Livre
                          </h4>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {data.isSprint ? 'Sessão única de 60 minutos · Fim de semana Sprint' : 'Sessão de 60 minutos · Tempos oficiais'}
                          </p>
                        </div>
                      </div>
                      <div className="text-xs text-zinc-400 font-mono tabular-nums">
                        {data.practiceResults?.length || 0} pilotos
                      </div>
                    </div>

                    {data.practiceResults && data.practiceResults.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className="bg-[#050506]/70 border-b border-white/10 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                              <th className="p-4 w-12 text-center">Pos</th>
                              <th className="p-4">Piloto & Equipe</th>
                              <th className="p-4 text-right">Melhor Volta</th>
                              <th className="p-4 text-right">Diferença / Gap</th>
                              <th className="p-4 text-center">Voltas</th>
                              <th className="p-4 text-center">Composto</th>
                              <th className="p-4 text-right hidden sm:table-cell">Speed Trap</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {data.practiceResults.map((p, idx) => {
                              const isP1 = p.pos === 1;
                              const isP2 = p.pos === 2;
                              const isP3 = p.pos === 3;
                              return (
                                <tr key={`${p.piloto_sigla}-${idx}`} className="hover:bg-white/[0.03] transition">
                                  <td className="p-4 text-center">
                                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-none font-black text-xs ${
                                      isP1 
                                        ? 'bg-white/[0.05] text-zinc-200 border border-white/[0.1]' 
                                        : isP2
                                        ? 'bg-white/[0.06] text-zinc-200 border border-white/[0.1]'
                                        : isP3
                                        ? 'bg-white/[0.04] text-zinc-300 border border-white/[0.08]'
                                        : 'text-zinc-400 bg-white/[0.04]'
                                    }`}>
                                      P{p.pos}
                                    </span>
                                  </td>
                                  <td className="p-4">
                                    <div className="flex items-center gap-2.5">
                                      <TeamLogo siglaOrName={p.equipe} className="w-5 h-5 shrink-0" />
                                      <div>
                                        <div className="font-bold text-white flex items-center gap-1.5">
                                          <span>{p.nome}</span>
                                          <span className="text-[10px] text-zinc-400 font-normal">#{p.numero}</span>
                                        </div>
                                        <div className="text-[10px] text-zinc-400 uppercase tracking-wider">{p.equipe}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-4 text-right">
                                    <span className={`font-mono font-bold ${isP1 ? 'text-purple-400' : 'text-zinc-200'}`}>
                                      {p.tempo}
                                    </span>
                                  </td>
                                  <td className="p-4 text-right text-zinc-400 text-xs font-mono">
                                    <span className={isP1 ? 'text-emerald-400 font-bold' : ''}>
                                      {p.gap}
                                    </span>
                                  </td>
                                  <td className="p-4 text-center font-mono text-zinc-300 text-xs">
                                    {p.voltas}
                                  </td>
                                  <td className="p-4 text-center">
                                    <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-none uppercase tracking-wider ${
                                      p.pneu === 'ULTRASOFT'
                                        ? 'bg-white/[0.05] text-zinc-200 border border-white/[0.1]'
                                        : p.pneu === 'SUPERSOFT'
                                        ? 'bg-red-900/40 text-red-300 border border-red-500/40'
                                        : p.pneu === 'SOFT'
                                        ? 'bg-yellow-900/40 text-yellow-300 border border-yellow-500/40'
                                        : 'bg-white/[0.06] text-zinc-300 border border-white/[0.12]'
                                    }`}>
                                      {p.pneu || 'SOFT'}
                                    </span>
                                  </td>
                                  <td className="p-4 text-right font-mono text-cyan-400 text-xs hidden sm:table-cell">
                                    {p.speedTrap}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-12 text-center font-mono space-y-3">
                        <div className="w-12 h-12 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] flex items-center justify-center mx-auto text-emerald-400">
                          <Wrench className="w-6 h-6" />
                        </div>
                        <p className="font-bold text-white text-sm">Sessão de Practice Ainda Não Realizada</p>
                        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                          Esta etapa ainda não ocorreu no calendário. Os tempos permanecem em branco até a realização da sessão.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

    {telemetryModalOpen && (
      <TelemetryPaceModal
        year={year}
        race={data}
        onClose={() => setTelemetryModalOpen(false)}
        onDataHomologated={() => {
          const detail = getEnrichedRaceDetail(year, raceId);
          setData(detail);
          setTelemetryModalOpen(false);
        }}
      />
    )}
  </ModalPortal>
);
}
