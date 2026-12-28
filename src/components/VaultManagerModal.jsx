// src/components/VaultManagerModal.jsx
// Gerenciador do Cofre Otimizado (.f1vault.gz) — mostra economia real de espaço,
// lista todas as sessões salvas automaticamente no IndexedDB e permite exportar/restaurar.

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Download, Upload, Trash2, ExternalLink, CheckCircle2, RotateCcw } from 'lucide-react';
import { ModalPortal } from './common/ModalPortal';
import { formatBytes } from '../services/raceReportParser';
import {
  getAllCompactSessionsSync,
  getVaultStats,
  exportVaultFile,
  importVaultFile,
  deleteCompactSession,
  resetSeasonTelemetry,
  clearAllVaultData,
} from '../services/telemetryVault';

const SLOT_LABEL = {
  tl1: 'TL1',
  tl2: 'TL2',
  tl3: 'TL3',
  qualy: 'Qualy',
  sprint_qualy: 'Sprint Qualy',
  sprint: 'Sprint',
  race: 'Corrida GP',
};

export function VaultManagerModal({ isOpen, onClose, selectedYear, onJumpToSession }) {
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState(() => getVaultStats());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState(null);
  const [confirmBulk, setConfirmBulk] = useState(null); // 'season' | 'all' | null
  const inputRef = useRef(null);

  const refresh = () => {
    setSessions(getAllCompactSessionsSync());
    setStats(getVaultStats());
  };

  useEffect(() => {
    if (!isOpen) return;
    refresh();
    setNotice('');
    setError('');
    setConfirmDeleteKey(null);
    setConfirmBulk(null);
    window.addEventListener('f1_vault_updated', refresh);
    return () => window.removeEventListener('f1_vault_updated', refresh);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExport = async (scope) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await exportVaultFile(scope);
      setNotice(
        `Arquivo ${res.fileName} gerado (${formatBytes(res.bytes)} · ${res.sessionCount} ${
          res.sessionCount === 1 ? 'sessão' : 'sessões'
        }${res.compressed ? ' · gzip' : ''}).`
      );
    } catch (err) {
      setError(err?.message || 'Falha ao exportar arquivo do cofre.');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await importVaultFile(file);
      refresh();
      setNotice(
        `Restauradas ${res.importedCount} ${res.importedCount === 1 ? 'sessão' : 'sessões'} de ${file.name}.`
      );
    } catch (err) {
      setError(err?.message || 'Arquivo .f1vault inválido.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (s) => {
    if (confirmDeleteKey !== s.key) {
      setConfirmDeleteKey(s.key);
      return;
    }
    setBusy(true);
    try {
      await deleteCompactSession(s.year, s.gpId, s.slot);
      setConfirmDeleteKey(null);
      refresh();
      setNotice(`Sessão ${SLOT_LABEL[s.slot] || s.slot} removida do cofre.`);
    } finally {
      setBusy(false);
    }
  };

  const handleResetSeason = async () => {
    if (confirmBulk !== 'season') {
      setConfirmBulk('season');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const removed = await resetSeasonTelemetry(selectedYear);
      setConfirmBulk(null);
      refresh();
      setNotice(`Temporada ${selectedYear} reiniciada (${removed} ${removed === 1 ? 'sessão removida' : 'sessões removidas'}).`);
    } finally {
      setBusy(false);
    }
  };

  const handleClearAll = async () => {
    if (confirmBulk !== 'all') {
      setConfirmBulk('all');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const removed = await clearAllVaultData();
      setConfirmBulk(null);
      refresh();
      setNotice(`Cofre limpo com sucesso (${removed} ${removed === 1 ? 'sessão removida' : 'sessões removidas'}).`);
    } finally {
      setBusy(false);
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
                Cofre Otimizado de Dados
              </h2>
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-zinc-400 mt-1.5 tabular-nums">
                <span>
                  {stats.sessionCount} {stats.sessionCount === 1 ? 'sessão salva' : 'sessões salvas'}
                </span>
                {stats.totalRawBytes > 0 && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span>
                      {formatBytes(stats.totalRawBytes)} →{' '}
                      <strong className="text-emerald-400 font-semibold">
                        {formatBytes(stats.totalOptimizedBytes)}
                      </strong>
                    </span>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-mono">−{stats.savingsPct}%</span>
                  </>
                )}
                {stats.lastSavedAt && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span>
                      Autosave{' '}
                      {new Date(stats.lastSavedAt).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar cofre"
              className="p-2 -mr-1 -mt-1 rounded-none text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Barra de ações */}
          <div className="px-6 py-3 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3 bg-[#050506]/50">
            <p className="text-xs text-zinc-400">
              Autosave ativo no IndexedDB local — sobrevive a recarregamentos e queda de energia.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={inputRef}
                type="file"
                accept=".f1vault,.gz,.json"
                onChange={handleImport}
                className="hidden"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleResetSeason}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                  confirmBulk === 'season'
                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                    : 'border-white/[0.1] text-zinc-400 hover:text-white hover:border-white/25'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{confirmBulk === 'season' ? `Confirmar reset ${selectedYear}` : `Reiniciar ${selectedYear}`}</span>
              </button>
              {sessions.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClearAll}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    confirmBulk === 'all'
                      ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                      : 'border-white/[0.1] text-zinc-400 hover:text-rose-400 hover:border-rose-500/40'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{confirmBulk === 'all' ? 'Confirmar exclusão total' : 'Limpar tudo'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-medium text-zinc-200 bg-white/[0.06] hover:bg-white/[0.1] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar .f1vault</span>
              </button>
              <button
                type="button"
                disabled={busy || sessions.length === 0}
                onClick={() => handleExport('all')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-semibold text-white bg-[#e10600] hover:bg-[#c80500] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar .f1vault.gz</span>
              </button>
            </div>
          </div>

          {(notice || error) && (
            <div className="px-6 py-2.5 border-b border-white/[0.06] text-xs">
              {notice && (
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}
              {error && <div className="text-rose-400">{error}</div>}
            </div>
          )}

          {/* Lista de sessões salvas */}
          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/[0.06]">
            {sessions.length === 0 ? (
              <div className="px-6 py-16 text-center space-y-2">
                <h3 className="font-display text-xl font-bold text-white uppercase tracking-tight">
                  Nenhuma sessão salva ainda
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Arraste seus arquivos RaceReport, QualyReport ou Practice (.txt ou .json) no calendário. Tudo será otimizado e salvo aqui automaticamente.
                </p>
              </div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.key}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-semibold text-white">
                        {s.gpName || s.trackKey}
                      </span>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span className={s.isSprint ? 'text-amber-400 font-medium text-xs' : 'text-zinc-300 font-medium text-xs'}>
                        {SLOT_LABEL[s.slot] || s.slot}
                      </span>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span className="text-xs text-zinc-500 font-mono tabular-nums">{s.year}</span>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-zinc-500 tabular-nums">
                      <span className="font-mono truncate max-w-[240px]">{s.fileName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.drivers?.length || 0} pilotos</span>
                      {s.distanceKm > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{s.distanceKm.toFixed(1)} km</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-zinc-400">
                        {formatBytes(s.stats?.rawBytes || 0)} → {formatBytes(s.stats?.optimizedBytes || 0)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {onJumpToSession && s.year === selectedYear && (
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToSession(s.gpId, s.slot);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>Abrir</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(s)}
                      className={`inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        confirmDeleteKey === s.key
                          ? 'text-rose-400'
                          : 'text-zinc-500 hover:text-rose-400'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{confirmDeleteKey === s.key ? 'Confirmar' : 'Excluir'}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </ModalPortal>
  );
}
