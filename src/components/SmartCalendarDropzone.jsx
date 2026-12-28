// src/components/SmartCalendarDropzone.jsx
// Central Universal de Drag & Drop (.txt RaceReport/QualyReport/Practice, .json e .f1vault.gz)
// Com otimização automática para arquivos grandes, revisão de sessão e acesso ao Cofre Persistente.

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UploadCloud, FolderOpen, Database, CheckCircle2 } from 'lucide-react';
import { parseAnyTelemetryFile, formatBytes } from '../services/raceReportParser';
import { importVaultFile, getVaultStats } from '../services/telemetryVault';
import { getSeasonData } from '../services/f1DataEngine';
import { SmartImportReviewModal } from './SmartImportReviewModal';

export function SmartCalendarDropzone({
  selectedYear,
  onSessionsSaved,
  onOpenVault,
  onBatchProcessed,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isWindowDragOver, setIsWindowDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [reviewCandidates, setReviewCandidates] = useState([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [vaultStats, setVaultStats] = useState(() => getVaultStats());
  const fileInputRef = useRef(null);

  useEffect(() => {
    const syncStats = () => setVaultStats(getVaultStats());
    syncStats();
    window.addEventListener('f1_vault_updated', syncStats);
    return () => window.removeEventListener('f1_vault_updated', syncStats);
  }, [selectedYear]);

  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e) => {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files')) {
        dragCounter++;
        setIsWindowDragOver(true);
      }
    };

    const handleDragLeave = (e) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        setIsWindowDragOver(false);
      }
    };

    const handleDragOver = (e) => {
      e.preventDefault();
    };

    const handleDrop = (e) => {
      e.preventDefault();
      dragCounter = 0;
      setIsWindowDragOver(false);
      setIsDragOver(false);

      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(Array.from(e.dataTransfer.files));
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [selectedYear]);

  const season = getSeasonData(selectedYear);
  const seasonRaces = season?.races || [];

  const handleFiles = async (files) => {
    setFeedbackError('');
    setFeedbackSuccess('');

    const validFiles = files.filter((f) => {
      const n = f.name.toLowerCase();
      return (
        n.endsWith('.json') ||
        n.endsWith('.txt') ||
        n.endsWith('.f1vault') ||
        n.endsWith('.f1vault.gz') ||
        n.endsWith('.f1vault.json') ||
        n.endsWith('.gz') ||
        f.type === 'application/json' ||
        f.type === 'text/plain'
      );
    });

    if (validFiles.length === 0) {
      setFeedbackError('Solte arquivos .txt (RaceReport, QualyReport, Practice), .json ou .f1vault.gz.');
      return;
    }

    setIsProcessing(true);
    const candidates = [];
    const errors = [];
    let restoredVaultCount = 0;

    try {
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const lower = file.name.toLowerCase();

        // Se for um arquivo próprio .f1vault, restaura tudo diretamente no cofre
        if (lower.includes('.f1vault') || lower.endsWith('.gz')) {
          setProcessingStatus(`Restaurando cofre ${file.name}...`);
          const res = await importVaultFile(file);
          restoredVaultCount += res.importedCount;
          continue;
        }

        setProcessingStatus(
          `Analisando ${i + 1}/${validFiles.length}: ${file.name} (${formatBytes(file.size)})`
        );
        try {
          const parsed = await parseAnyTelemetryFile(file, seasonRaces, selectedYear, (stage) => {
            setProcessingStatus(stage);
          });
          candidates.push(parsed);
        } catch (err) {
          console.error(`Erro ao ler ${file.name}:`, err);
          errors.push(`${file.name}: ${err?.message || 'Formato não reconhecido'}`);
        }
      }
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }

    if (restoredVaultCount > 0) {
      setFeedbackSuccess(
        `Cofre restaurado com ${restoredVaultCount} ${restoredVaultCount === 1 ? 'sessão salva' : 'sessões salvas'}.`
      );
      setVaultStats(getVaultStats());
      onSessionsSaved?.([]);
    }

    if (errors.length > 0) {
      setFeedbackError(errors.join(' · '));
    }

    if (candidates.length > 0) {
      setReviewCandidates(candidates);
      setReviewOpen(true);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
    e.target.value = '';
  };

  const handleReviewSaved = (savedRecords) => {
    setVaultStats(getVaultStats());
    const totalRaw = savedRecords.reduce((a, r) => a + (r.stats?.rawBytes || 0), 0);
    const totalOpt = savedRecords.reduce((a, r) => a + (r.stats?.optimizedBytes || 0), 0);
    setFeedbackSuccess(
      `${savedRecords.length} ${savedRecords.length === 1 ? 'sessão salva' : 'sessões salvas'} automaticamente (${formatBytes(totalRaw)} → ${formatBytes(totalOpt)}).`
    );
    onSessionsSaved?.(savedRecords);
    onBatchProcessed?.(savedRecords);
  };

  const lastSavedLabel = vaultStats.lastSavedAt
    ? new Date(vaultStats.lastSavedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <>
      <AnimatePresence>
        {isWindowDragOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#050506]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-md w-full bg-[#0c0c0e] border border-dashed border-[#e10600]/60 rounded-none p-8 text-center space-y-3"
            >
              <div className="w-12 h-12 rounded-none bg-[#e10600]/10 border border-[#e10600]/25 flex items-center justify-center mx-auto text-[#e10600]">
                <UploadCloud className="w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
                Solte seus relatórios aqui
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Aceita RaceReport, QualyReport e Practice (.txt ou .json) e backups .f1vault.gz. Arquivos pesados são compactados automaticamente.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFiles(Array.from(e.dataTransfer.files));
          }
        }}
        className={`border-y transition-colors py-4 ${
          isDragOver
            ? 'border-[#e10600]/60 bg-[#e10600]/[0.04]'
            : 'border-white/[0.07] bg-transparent'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <UploadCloud
              className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 transition-colors ${
                isDragOver ? 'text-[#e10600]' : 'text-zinc-500'
              }`}
            />

            <div className="min-w-0 space-y-0.5">
              <h3 className="text-sm font-semibold text-white tracking-tight">
                Importar relatórios (.txt, .json ou .f1vault.gz)
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl tabular-nums">
                Arraste RaceReport, QualyReport ou Practice — arquivos pesados são otimizados e salvos automaticamente no navegador.
                {vaultStats.sessionCount > 0 && (
                  <span className="text-zinc-300">
                    {' '}· {vaultStats.sessionCount} {vaultStats.sessionCount === 1 ? 'sessão' : 'sessões'} ({formatBytes(vaultStats.totalOptimizedBytes)})
                    {lastSavedLabel ? ` · salvo às ${lastSavedLabel}` : ''}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-stretch sm:self-auto">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.json,.f1vault,.gz"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-none bg-[#e10600] hover:bg-[#c80500] disabled:opacity-50 text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Selecionar arquivos</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenVault?.()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-zinc-400 hover:text-white border-b border-white/[0.12] hover:border-white/[0.35] font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Cofre{vaultStats.sessionCount > 0 ? ` (${vaultStats.sessionCount})` : ''}</span>
            </button>
          </div>
        </div>

        {feedbackSuccess && !isProcessing && (
          <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center gap-2 text-xs text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{feedbackSuccess}</span>
          </div>
        )}

        {feedbackError && (
          <div className="mt-3 pt-3 border-t border-white/[0.06] text-xs text-rose-400">
            {feedbackError}
          </div>
        )}

        {isProcessing && (
          <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center gap-2.5 text-xs text-zinc-300">
            <div className="w-3.5 h-3.5 border-2 border-[#e10600] border-t-transparent rounded-full animate-spin shrink-0" />
            <span>{processingStatus}</span>
          </div>
        )}
      </div>

      <SmartImportReviewModal
        isOpen={reviewOpen}
        onClose={() => {
          setReviewOpen(false);
          setReviewCandidates([]);
        }}
        candidates={reviewCandidates}
        races={seasonRaces}
        selectedYear={selectedYear}
        onSaved={handleReviewSaved}
      />
    </>
  );
}
