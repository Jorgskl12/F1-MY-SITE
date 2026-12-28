// src/components/BatchTelemetryResultsModal.jsx
// Modal minimalista de resumo da importação em lote
import React from 'react';
import { motion } from 'motion/react';
import { ModalPortal } from './common/ModalPortal';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export function BatchTelemetryResultsModal({
  isOpen,
  onClose,
  results = [],
  onSelectRace,
  onOpenPaceHub,
}) {
  if (!isOpen || !results || results.length === 0) return null;

  const successCount = results.filter((r) => r.status === 'success').length;
  const warningCount = results.filter((r) => r.status === 'warning').length;
  const errorCount = results.filter((r) => r.status === 'error').length;
  const sprintCount = results.filter((r) => r.sessionType === 'SPRINT').length;
  const raceCount = results.filter((r) => r.sessionType === 'RACE').length;

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-3xl bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.08] rounded-none overflow-hidden flex flex-col max-h-[88vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 pt-5 pb-4 border-b border-white/[0.07] flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wide leading-none">
                Resumo da Importação
              </h2>
              <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-xs text-zinc-400 mt-1.5 tabular-nums">
                <span>
                  {results.length} {results.length === 1 ? 'arquivo' : 'arquivos'}
                </span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="text-emerald-400">{successCount} importados</span>
                {sprintCount > 0 && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span>{sprintCount} {sprintCount === 1 ? 'sprint' : 'sprints'}</span>
                  </>
                )}
                {raceCount > 0 && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span>{raceCount} {raceCount === 1 ? 'corrida' : 'corridas'}</span>
                  </>
                )}
                {warningCount > 0 && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span className="text-amber-400">{warningCount} alertas</span>
                  </>
                )}
                {errorCount > 0 && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span className="text-red-400">{errorCount} erros</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar resumo da importação"
              className="p-2 -mr-1 -mt-1 rounded-none text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List with hairline dividers */}
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/[0.06]">
            {results.map((item, idx) => {
              const isSuccess = item.status === 'success';
              const isWarning = item.status === 'warning';
              const isError = item.status === 'error';
              const isSprint = item.sessionType === 'SPRINT';

              return (
                <div key={`${item.fileName}_${idx}`} className="px-6 py-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {isSuccess && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                      {isWarning && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />}
                      {isError && <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />}

                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {item.gpName || item.fileName}
                        </div>
                        <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap text-xs text-zinc-400 mt-0.5">
                          <span className="font-mono truncate max-w-[260px]">{item.fileName}</span>
                          {item.sessionType && (
                            <>
                              <span className="text-zinc-600" aria-hidden="true">·</span>
                              <span className={isSprint ? 'text-amber-400' : 'text-zinc-300'}>
                                {isSprint ? 'Sprint' : 'Corrida'}
                                {item.totalLapsRecorded ? ` (${item.totalLapsRecorded} voltas)` : ''}
                              </span>
                            </>
                          )}
                        </div>
                        {!isSuccess && item.message && (
                          <div className="text-xs text-zinc-400 mt-1">{item.message}</div>
                        )}
                      </div>
                    </div>

                    {isSuccess && item.gpId && onSelectRace && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRace(item.gpId);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors shrink-0 whitespace-nowrap"
                      >
                        <span>Ver GP</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {isSuccess && (
                    <div className="mt-3 pl-6.5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs tabular-nums">
                      <div>
                        <span className="text-zinc-500 block">Vencedor</span>
                        <span className="text-zinc-200 font-medium">
                          {item.winnerName || '—'}
                          {item.winnerTeam ? (
                            <span className="text-zinc-500 font-normal"> · {item.winnerTeam}</span>
                          ) : null}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Melhor volta</span>
                        <span className="text-zinc-200 font-mono">
                          {item.fastestLapTime || '—'}
                          {item.fastestLapDriver ? (
                            <span className="text-zinc-500 font-sans"> · {item.fastestLapDriver}</span>
                          ) : null}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Melhor ritmo</span>
                        <span className="text-zinc-200 font-medium">
                          {item.bestCarTeam || '—'}
                          {item.bestCarAveragePace ? (
                            <span className="text-zinc-500 font-mono font-normal"> · {item.bestCarAveragePace}/v</span>
                          ) : null}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs text-zinc-500">
              Classificação e gráficos atualizados automaticamente.
            </span>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              {onOpenPaceHub && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPaceHub();
                  }}
                  className="px-3.5 py-2 rounded-none text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.08] hover:border-white/[0.16] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Ver ritmo</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Concluir</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </ModalPortal>
  );
}
