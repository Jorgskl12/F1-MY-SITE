// src/components/SmartImportReviewModal.jsx
// Modal de revisão antes de gravar no cofre otimizado.
// Permite escolher GP/Etapa, dividir Practice (TL1/TL2/TL3),
// alternar Qualy Normal vs Sprint Qualy e confirmar Sprint (~100 km) vs Corrida Principal.

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Check, AlertTriangle, ArrowRight } from 'lucide-react';
import { ModalPortal } from './common/ModalPortal';
import { formatBytes } from '../services/raceReportParser';
import { saveCompactSessionToVault } from '../services/telemetryVault';

const FORMAT_LABELS = {
  racereport_txt: 'RaceReport .txt',
  qualyreport_txt: 'QualyReport .txt',
  practice_txt: 'Practice .txt',
  racereport_json: 'RaceReport .json',
  ac_json: 'AC JSON',
  text_fallback: 'Texto adaptativo',
  f1vault: 'Vault .f1vault',
};

const SLOT_LABELS = {
  tl1: 'TL1',
  tl2: 'TL2',
  tl3: 'TL3',
  qualy: 'Qualy Normal',
  sprint_qualy: 'Sprint Qualy',
  sprint: 'Sprint',
  race: 'Corrida GP',
};

export function SmartImportReviewModal({
  isOpen,
  onClose,
  candidates = [],
  races = [],
  selectedYear,
  onSaved,
}) {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (isOpen && candidates.length > 0) {
      setItems(
        candidates.map((c) => ({
          ...c,
          selectedGpId: c.selectedGpId || races[0]?.id || 1,
          selectedSlot: c.selectedSlot,
        }))
      );
      setSaveError('');
    }
  }, [isOpen, candidates, races]);

  if (!isOpen || items.length === 0) return null;

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      if (next.length === 0) onClose();
      return next;
    });
  };

  const totalRaw = items.reduce((a, b) => a + (b.rawBytes || 0), 0);
  const totalOpt = items.reduce((a, b) => a + (b.estimatedOptimizedBytes || 0), 0);
  const totalSavingPct = totalRaw > 0 ? Math.max(0, Math.round((1 - totalOpt / totalRaw) * 1000) / 10) : 0;

  const handleConfirmSave = async () => {
    setSaving(true);
    setSaveError('');
    try {
      const savedRecords = [];
      for (const item of items) {
        const rec = await saveCompactSessionToVault(
          selectedYear,
          Number(item.selectedGpId),
          item.selectedSlot,
          item.compact
        );
        savedRecords.push(rec);
      }
      setSaving(false);
      onSaved?.(savedRecords);
      onClose();
    } catch (err) {
      console.error('Erro ao salvar no cofre:', err);
      setSaveError(err?.message || 'Não foi possível salvar os arquivos no cofre local.');
      setSaving(false);
    }
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-4xl bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.08] rounded-none overflow-hidden flex flex-col max-h-[88vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 pt-5 pb-4 border-b border-white/[0.07] flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white uppercase tracking-tight leading-none">
                Revisar e salvar no cofre
              </h2>
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-zinc-400 mt-1.5 tabular-nums">
                <span>
                  {items.length} {items.length === 1 ? 'arquivo pronto' : 'arquivos prontos'}
                </span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span>
                  {formatBytes(totalRaw)} → <strong className="text-emerald-400 font-semibold">{formatBytes(totalOpt)}</strong>
                </span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="text-emerald-400 font-mono">−{totalSavingPct}% de espaço</span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span>Temporada {selectedYear}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar revisão"
              className="p-2 -mr-1 -mt-1 rounded-none text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Lista de arquivos detectados */}
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/[0.06]">
            {items.map((item) => {
              const distanceKm = item.configuredDistanceKm || item.completedDistanceKm;
              const isQualy = item.category === 'QUALY';
              const isPractice = item.category === 'PRACTICE';
              const isRace = item.category === 'RACE';

              return (
                <div key={item.id} className="px-6 py-4 space-y-3">
                  {/* Linha 1: Arquivo + metadados otimização + remover */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-white truncate max-w-[360px]">
                          {item.fileName}
                        </span>
                        <span className="text-zinc-600 text-xs" aria-hidden="true">·</span>
                        <span className="text-xs text-zinc-400">
                          {FORMAT_LABELS[item.sourceFormat] || item.sourceFormat}
                        </span>
                      </div>

                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-zinc-500 mt-1 tabular-nums">
                        <span className="font-mono">{item.trackRaw}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.activeDriversCount} pilotos</span>
                        {item.excludedHosts > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.excludedHosts} host ignorado</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-zinc-400">
                          {formatBytes(item.rawBytes)} → {formatBytes(item.estimatedOptimizedBytes)} (−{item.compressionPct}%)
                        </span>
                        {item.conditionsOriginal > item.conditionsKept && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              clima {item.conditionsOriginal.toLocaleString('pt-BR')} → {item.conditionsKept} pts
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-xs text-zinc-500 hover:text-rose-400 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      Remover
                    </button>
                  </div>

                  {/* Linha 2: Controles de Etapa (GP) + Seletor de Sessão (Qualy Normal/Sprint, TL1-TL3, Corrida/Sprint) */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    {/* Seletor de GP */}
                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                        Etapa no calendário
                      </label>
                      <select
                        value={item.selectedGpId}
                        onChange={(e) => updateItem(item.id, { selectedGpId: Number(e.target.value) })}
                        className="w-full h-9 px-3 rounded-none bg-[#050506] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#e10600]/70"
                      >
                        {races.map((r) => (
                          <option key={r.id} value={r.id}>
                            R{String(r.id).padStart(2, '0')} · {r.gp_nome} ({r.circuito})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Seletor específico de tipo de sessão */}
                    <div className="md:col-span-7">
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                        {isQualy
                          ? 'Classificação: escolha Qualy Normal ou Sprint Qualy'
                          : isPractice
                          ? 'Treino Livre: escolha o slot da sessão'
                          : 'Corrida: confirme GP Principal ou Sprint (~100 km)'}
                      </label>

                      {isQualy && (
                        <div className="inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-none bg-[#050506] border border-white/[0.08]">
                          {[
                            { key: 'qualy', label: 'Qualy Normal (Q1–Q3)' },
                            { key: 'sprint_qualy', label: 'Sprint Qualy (SQ1–SQ3)' },
                          ].map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => updateItem(item.id, { selectedSlot: opt.key })}
                              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-none text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                item.selectedSlot === opt.key
                                  ? opt.key === 'sprint_qualy'
                                    ? 'bg-amber-500 text-slate-950 font-semibold'
                                    : 'bg-[#e10600] text-white font-semibold'
                                  : 'text-zinc-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {isPractice && (
                        <div className="inline-flex items-center gap-1 p-1 rounded-none bg-[#050506] border border-white/[0.08]">
                          {['tl1', 'tl2', 'tl3'].map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => updateItem(item.id, { selectedSlot: slot })}
                              className={`px-4 py-1.5 rounded-none text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                item.selectedSlot === slot
                                  ? 'bg-[#e10600] text-white font-semibold'
                                  : 'text-zinc-400 hover:text-white'
                              }`}
                            >
                              {slot.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      )}

                      {isRace && (
                        <div className="inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-none bg-[#050506] border border-white/[0.08]">
                          {[
                            { key: 'race', label: 'Corrida GP (~305 km)' },
                            { key: 'sprint', label: 'Sprint (~100 km)' },
                          ].map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => updateItem(item.id, { selectedSlot: opt.key })}
                              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-none text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                item.selectedSlot === opt.key
                                  ? opt.key === 'sprint'
                                    ? 'bg-amber-500 text-slate-950 font-semibold'
                                    : 'bg-[#e10600] text-white font-semibold'
                                  : 'text-zinc-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Linha 3: Detalhes de distância/detecção & líder */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400 pt-1 tabular-nums">
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                      <span>{item.sprintConfidenceReason}</span>
                      {item.lapTarget > 0 && (
                        <>
                          <span className="text-zinc-600" aria-hidden="true">·</span>
                          <span className="font-mono text-zinc-300">
                            {item.lapTarget} voltas ({distanceKm.toFixed(1)} km)
                          </span>
                        </>
                      )}
                      {item.completedLaps > 0 && item.completedLaps !== item.lapTarget && (
                        <>
                          <span className="text-zinc-600" aria-hidden="true">·</span>
                          <span className="text-zinc-500">
                            {item.completedLaps} capturadas
                          </span>
                        </>
                      )}
                    </div>

                    {item.leaderPreview && (
                      <div className="text-zinc-300 shrink-0 whitespace-nowrap">
                        P1 <strong className="text-white">{item.leaderPreview.name}</strong>
                        {item.leaderPreview.timeFormatted !== '—' && (
                          <span className="font-mono text-zinc-400 ml-1.5">
                            {item.leaderPreview.timeFormatted}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {!item.detectedTrack && (
                    <div className="flex items-center gap-2 text-xs text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Pista não reconhecida automaticamente — selecione a etapa correta acima.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-zinc-500">
              {saveError ? (
                <span className="text-rose-400">{saveError}</span>
              ) : (
                <span>
                  Salvo automaticamente no navegador (IndexedDB). Você pode exportar o arquivo <span className="font-mono text-zinc-400">.f1vault.gz</span> quando quiser.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 rounded-none text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.08] hover:border-white/[0.16] transition-colors whitespace-nowrap cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={saving}
                className="px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] disabled:opacity-50 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {saving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      Salvar {items.length === 1 ? SLOT_LABELS[items[0].selectedSlot] : `${items.length} sessões`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </ModalPortal>
  );
}
