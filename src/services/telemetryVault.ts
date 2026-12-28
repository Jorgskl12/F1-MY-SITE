// src/services/telemetryVault.ts
// Cofre Persistente Otimizado (IndexedDB v3 + Memória Síncrona + Arquivo Próprio .f1vault.gz)
// Garante autosave instantâneo sobrevivendo a F5, fechamento do navegador ou queda de energia.

import {
  CompactSessionRecord,
  SessionSlotKey,
  compactRecordToPaceSummary,
  formatMs,
  isHostSlot,
} from './raceReportParser';
import { saveTelemetryRobust, saveSeasonSnapshotRobust } from './telemetryStorageService';

const VAULT_DB_NAME = 'F1_ARCHIVE_VAULT_V3';
const VAULT_DB_VERSION = 1;
const STORE_SESSIONS = 'sessions';
const STORE_SEASONS = 'seasons';
const META_KEY = 'f1_vault_meta_v3';

export interface VaultFileEnvelope {
  format: 'paddock-hub-vault/v1';
  exportedAt: string;
  yearFilter: number | 'all';
  sessionCount: number;
  totalRawBytes: number;
  totalOptimizedBytes: number;
  sessions: CompactSessionRecord[];
}

export interface VaultStats {
  sessionCount: number;
  totalRawBytes: number;
  totalOptimizedBytes: number;
  savingsPct: number;
  lastSavedAt: string | null;
  byYear: Record<number, number>;
  bySlot: Record<string, number>;
}

// Cache síncrono em memória para renderização imediata sem flicker
const sessionMemoryMap = new Map<string, CompactSessionRecord>();
let vaultHydrated = false;
let lastSavedAtCache: string | null = null;

function openVaultV3(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
      req.onupgradeneeded = (e: any) => {
        const db = e.target.result as IDBDatabase;
        if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
          const store = db.createObjectStore(STORE_SESSIONS, { keyPath: 'key' });
          store.createIndex('byYear', 'year', { unique: false });
          store.createIndex('byGp', ['year', 'gpId'], { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_SEASONS)) {
          db.createObjectStore(STORE_SEASONS, { keyPath: 'year' });
        }
      };
      req.onsuccess = (e: any) => resolve(e.target.result as IDBDatabase);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function buildKey(year: number, gpId: number, slot: SessionSlotKey): string {
  return `${year}_${gpId}_${slot}`;
}

function emitVaultUpdated(detail: Record<string, any> = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('f1_vault_updated', { detail }));
  window.dispatchEvent(new CustomEvent('f1_season_updated', { detail }));
}

function updateMetaSnapshot() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const stats = getVaultStats();
    window.localStorage.setItem(META_KEY, JSON.stringify({
      lastSavedAt: stats.lastSavedAt,
      sessionCount: stats.sessionCount,
      totalRawBytes: stats.totalRawBytes,
      totalOptimizedBytes: stats.totalOptimizedBytes,
    }));
  } catch {
    // Non-blocking
  }
}

/**
 * Converte um CompactSessionRecord nos arrays consumidos por CalendarView, RaceDetailModal e StandingsView.
 * Preserva nomes/equipes/cores reais mesmo quando o arquivo for de outra era (ex: 2021/2026 no calendário 2017).
 */
export function applyCompactSessionToSeason(
  year: number,
  gpId: number,
  slot: SessionSlotKey,
  rec: CompactSessionRecord
): boolean {
  if (typeof window === 'undefined' || !window.F1_DB || !window.F1_DB[year]) {
    return false;
  }
  const season = window.F1_DB[year];
  const race = season.races?.find((r: any) => r.id === gpId);
  if (!race) return false;

  if (!race.results) race.results = {};

  const mapPracticeRow = (d: CompactSessionRecord['drivers'][0]) => ({
    pos: d.pos,
    piloto_sigla: d.sigla,
    nome: d.name,
    numero: d.number,
    equipe: d.team,
    corEquipe: d.teamColor,
    tempo: d.bestMs > 0 ? formatMs(d.bestMs) : 'Sem tempo',
    avg_clean: d.avgCleanMs > 0 ? formatMs(d.avgCleanMs) : '—',
    gap: d.gapFormatted,
    voltas: d.laps,
    clean_laps: d.cleanLaps,
    pneu: d.tyre && d.tyre !== '—' ? d.tyre : '—',
    speed_trap: d.maxSpeed > 0 ? `${d.maxSpeed.toFixed(1)} km/h` : '—',
    s1: d.bestSectors[0] > 0 ? formatMs(d.bestSectors[0]) : '—',
    s2: d.bestSectors[1] > 0 ? formatMs(d.bestSectors[1]) : '—',
    s3: d.bestSectors[2] > 0 ? formatMs(d.bestSectors[2]) : '—',
    score: d.score,
  });

  const mapQualyRow = (d: CompactSessionRecord['drivers'][0]) => ({
    pos: d.pos,
    piloto_sigla: d.sigla,
    nome: d.name,
    numero: d.number,
    equipe: d.team,
    corEquipe: d.teamColor,
    tempo: d.bestMs > 0 ? formatMs(d.bestMs) : 'Sem tempo',
    gap: d.pos === 1 && d.bestMs > 0 ? 'POLE' : d.gapFormatted,
    voltas: d.laps,
    clean_laps: d.cleanLaps,
    pneu: d.tyre && d.tyre !== '—' ? d.tyre : '—',
    speed_trap: d.maxSpeed > 0 ? `${d.maxSpeed.toFixed(1)} km/h` : '—',
    s1: d.bestSectors[0] > 0 ? formatMs(d.bestSectors[0]) : '—',
    s2: d.bestSectors[1] > 0 ? formatMs(d.bestSectors[1]) : '—',
    s3: d.bestSectors[2] > 0 ? formatMs(d.bestSectors[2]) : '—',
    avg_clean: d.avgCleanMs > 0 ? formatMs(d.avgCleanMs) : '—',
    score: d.score,
  });

  const mapRaceGridRow = (d: CompactSessionRecord['drivers'][0]) => ({
    pos: d.pos,
    grid_pos: d.grid,
    piloto_sigla: d.sigla,
    nome: d.name,
    numero: d.number,
    equipe: d.team,
    corEquipe: d.teamColor,
    tempo: d.gapFormatted,
    best_lap: d.bestMs > 0 ? formatMs(d.bestMs) : '—',
    pontos: d.points,
    overtakes: d.overtakes,
    laps: d.laps,
    session_fastest_laps:
      d.bestMs > 0 && rec.fastestLap.timeMs > 0 && d.bestMs === rec.fastestLap.timeMs ? 1 : 0,
    estrategia_pneus:
      d.stints.length > 0 ? d.stints.map((s) => s.tyre).filter(Boolean) : d.tyre && d.tyre !== '—' ? [d.tyre] : [],
    pitstops: d.pits.map((p) => ({ lap: p.lap, to: p.to, laneSec: p.laneSec })),
    speed_trap: d.maxSpeed > 0 ? `${d.maxSpeed.toFixed(1)} km/h` : '—',
    score: d.score,
  });

  if (slot === 'tl1' || slot === 'tl2' || slot === 'tl3') {
    const rows = rec.drivers.map(mapPracticeRow);
    race.has_practice = true;
    if (!race.results.practice_sessions) race.results.practice_sessions = {};
    race.results.practice_sessions[slot] = rows;
    // Mantém results.practice sincronizado com TL1 (ou o primeiro slot preenchido) para compatibilidade
    if (slot === 'tl1' || !race.results.practice || race.results.practice.length === 0) {
      race.results.practice = rows;
    }
  } else if (slot === 'sprint_qualy') {
    race.is_sprint = true;
    race.results.sprint_qualy = rec.drivers.map(mapQualyRow);
  } else if (slot === 'qualy') {
    race.results.main_qualy = rec.drivers.map(mapQualyRow);
  } else if (slot === 'sprint') {
    race.is_sprint = true;
    const grid = rec.drivers.map(mapRaceGridRow);
    const lapsLed = rec.drivers
      .filter((d) => d.lapsLed > 0)
      .map((d) => ({ sigla: d.sigla, laps: d.lapsLed }))
      .sort((a, b) => b.laps - a.laps);
    race.results.sprint_race = {
      fastest_lap_piloto_sigla: rec.fastestLap.sigla,
      fastest_lap_time: rec.fastestLap.timeFormatted,
      laps_led_stats: lapsLed,
      grid,
    };
  } else if (slot === 'race') {
    const grid = rec.drivers.map(mapRaceGridRow);
    const lapsLed = rec.drivers
      .filter((d) => d.lapsLed > 0)
      .map((d) => ({ sigla: d.sigla, laps: d.lapsLed }))
      .sort((a, b) => b.laps - a.laps);
    race.results.race = {
      fastest_lap_piloto_sigla: rec.fastestLap.sigla,
      fastest_lap_time: rec.fastestLap.timeFormatted,
      laps_led_stats:
        lapsLed.length > 0
          ? lapsLed
          : rec.drivers[0]
          ? [{ sigla: rec.drivers[0].sigla, laps: rec.drivers[0].laps || rec.completedLaps }]
          : [],
      grid,
    };
  }

  return true;
}

function sanitizeCompactSession(rec: CompactSessionRecord): CompactSessionRecord {
  const driversList = Array.isArray(rec.drivers) ? rec.drivers : [];
  const hasAnyHost = driversList.some((d) => isHostSlot(d.name, d.skin));
  const idxRemap = new Map<number, number>();
  const cleanDrivers = driversList
    .filter((d) => !isHostSlot(d.name, d.skin))
    .map((d, newIdx) => {
      idxRemap.set(d.idx, newIdx);
      return { ...d, idx: newIdx };
    });

  const cleanLaps = Array.isArray(rec.laps)
    ? hasAnyHost
      ? rec.laps
          .filter((t) => idxRemap.has(t[0]))
          .map((t) => [idxRemap.get(t[0])!, ...t.slice(1)] as CompactSessionRecord['laps'][number])
      : rec.laps
    : [];

  const flIsHost = rec.fastestLap?.driver && isHostSlot(rec.fastestLap.driver);
  const fastestFallback = [...cleanDrivers].filter((d) => d.bestMs > 0).sort((a, b) => a.bestMs - b.bestMs)[0];

  return {
    ...rec,
    drivers: cleanDrivers,
    laps: cleanLaps,
    events: (rec.events || []).filter((e) => !isHostSlot(e.driver || '')),
    overtakes: (rec.overtakes || []).filter((o) => !isHostSlot(o.driver || '') && !isHostSlot(o.passed || '')),
    awards: (rec.awards || []).filter((a) => !isHostSlot(a.driver || '')),
    insights: (rec.insights || []).filter((s) => !isHostSlot(s)),
    structuredInsights: rec.structuredInsights?.filter((s) => !isHostSlot(s.detail || '')),
    fastestSectors: (rec.fastestSectors || []).filter((fs) => !isHostSlot(fs.driver || '')),
    fastestLap: flIsHost
      ? {
          driver: fastestFallback?.name || '—',
          sigla: fastestFallback?.sigla || '—',
          team: fastestFallback?.team || '—',
          lap: fastestFallback?.bestLapNum || 0,
          timeMs: fastestFallback?.bestMs || 0,
          timeFormatted: fastestFallback?.bestMs ? formatMs(fastestFallback.bestMs) : '—',
        }
      : rec.fastestLap,
  };
}

/**
 * Salva uma sessão otimizada no Cofre (Memória + IndexedDB + F1_DB + Backup em disco)
 */
export async function saveCompactSessionToVault(
  year: number,
  gpId: number,
  slot: SessionSlotKey,
  rawRecord: CompactSessionRecord
): Promise<CompactSessionRecord> {
  const season = typeof window !== 'undefined' && window.F1_DB ? window.F1_DB[year] : null;
  const race = season?.races?.find((r: any) => r.id === gpId);

  const isSprint = slot === 'sprint' || slot === 'sprint_qualy';
  const category =
    slot === 'tl1' || slot === 'tl2' || slot === 'tl3'
      ? 'PRACTICE'
      : slot === 'qualy' || slot === 'sprint_qualy'
      ? 'QUALY'
      : 'RACE';

  const cleanBase = sanitizeCompactSession(rawRecord);

  // Recalcula pontuação se usuário alternou entre GP e Sprint na revisão
  const F1_RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  const F1_SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1];
  const drivers = cleanBase.drivers.map((d, i) => ({
    ...d,
    points:
      category === 'RACE' && !d.dnf
        ? (isSprint ? F1_SPRINT_POINTS[i] : F1_RACE_POINTS[i]) || 0
        : 0,
  }));

  const nowIso = new Date().toISOString();
  const key = buildKey(year, gpId, slot);

  const record: CompactSessionRecord = {
    ...cleanBase,
    key,
    year,
    gpId,
    slot,
    category,
    isSprint,
    gpName: race?.gp_nome || cleanBase.gpName,
    circuitName: race?.circuito || cleanBase.circuitName,
    savedAt: nowIso,
    drivers,
  };

  // Recalcula bytes reais otimizados
  const optimizedJson = JSON.stringify(record);
  const optBytes = new Blob([optimizedJson]).size;
  record.stats = {
    ...record.stats,
    optimizedBytes: optBytes,
    compressionPct:
      record.stats.rawBytes > 0
        ? Math.max(0, Math.round((1 - optBytes / record.stats.rawBytes) * 1000) / 10)
        : 0,
  };

  // 1. Memória síncrona
  sessionMemoryMap.set(key, record);
  lastSavedAtCache = nowIso;

  // 2. IndexedDB v3 (autosave principal, ilimitado e sobrevive a refresh/queda de luz)
  const db = await openVaultV3();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SESSIONS], 'readwrite');
        tx.objectStore(STORE_SESSIONS).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  // 3. Aplica ao window.F1_DB[year] e salva snapshot da temporada
  applyCompactSessionToSeason(year, gpId, slot, record);
  if (season) {
    saveSeasonSnapshotRobust(year, season);
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction([STORE_SEASONS], 'readwrite');
          tx.objectStore(STORE_SEASONS).put({
            year,
            updatedAt: nowIso,
            races: (season.races || []).map((r: any) => ({
              id: r.id,
              is_sprint: r.is_sprint,
              has_practice: r.has_practice,
              results: r.results || null,
            })),
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  }

  // 4. Sincroniza também com telemetryStorageService (compatibilidade com PaceAnalyticsHub)
  if (slot === 'race' || slot === 'sprint') {
    const summary = compactRecordToPaceSummary(record);
    saveTelemetryRobust(year, gpId, slot, summary).catch(() => {});
  } else {
    // Envia backup otimizado compacto para o servidor local (se ativo)
    try {
      fetch('/api/telemetry/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          gpId,
          sessionType: slot,
          analysis: record,
          seasonData: season || null,
        }),
      }).catch(() => {});
    } catch {
      // Non-blocking
    }
  }

  updateMetaSnapshot();
  emitVaultUpdated({ year, gpId, slot, savedAt: nowIso });
  return record;
}

/**
 * Leitura síncrona rápida de uma sessão compacta salva no cofre
 */
export function getCompactSessionSync(
  year: number,
  gpId: number,
  slot: SessionSlotKey
): CompactSessionRecord | null {
  return sessionMemoryMap.get(buildKey(year, gpId, slot)) || null;
}

export function getAllCompactSessionsSync(year?: number): CompactSessionRecord[] {
  const all = Array.from(sessionMemoryMap.values());
  const filtered = year ? all.filter((s) => s.year === year) : all;
  return filtered.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
}

export function getCompactSessionsForRaceSync(
  year: number,
  gpId: number
): Partial<Record<SessionSlotKey, CompactSessionRecord>> {
  const out: Partial<Record<SessionSlotKey, CompactSessionRecord>> = {};
  const slots: SessionSlotKey[] = ['tl1', 'tl2', 'tl3', 'sprint_qualy', 'qualy', 'sprint', 'race'];
  for (const s of slots) {
    const found = sessionMemoryMap.get(buildKey(year, gpId, s));
    if (found) out[s] = found;
  }
  return out;
}

export function getVaultStats(): VaultStats {
  const sessions = Array.from(sessionMemoryMap.values());
  let totalRawBytes = 0;
  let totalOptimizedBytes = 0;
  let latest: string | null = lastSavedAtCache;
  const byYear: Record<number, number> = {};
  const bySlot: Record<string, number> = {};

  for (const s of sessions) {
    totalRawBytes += s.stats?.rawBytes || 0;
    totalOptimizedBytes += s.stats?.optimizedBytes || 0;
    byYear[s.year] = (byYear[s.year] || 0) + 1;
    bySlot[s.slot] = (bySlot[s.slot] || 0) + 1;
    if (s.savedAt && (!latest || s.savedAt > latest)) latest = s.savedAt;
  }

  const savingsPct =
    totalRawBytes > 0
      ? Math.max(0, Math.round((1 - totalOptimizedBytes / totalRawBytes) * 1000) / 10)
      : 0;

  return {
    sessionCount: sessions.length,
    totalRawBytes,
    totalOptimizedBytes,
    savingsPct,
    lastSavedAt: latest,
    byYear,
    bySlot,
  };
}

const VAULT_TEST_RESET_KEY = 'f1_vault_test_reset_v2_20261228';

async function runOneTimeVaultTestPurge(db: IDBDatabase | null): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (window.localStorage.getItem(VAULT_TEST_RESET_KEY) === 'done') return;

  sessionMemoryMap.clear();
  lastSavedAtCache = null;

  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SESSIONS, STORE_SEASONS], 'readwrite');
        tx.objectStore(STORE_SESSIONS).clear();
        tx.objectStore(STORE_SEASONS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  try {
    window.localStorage.removeItem(META_KEY);
    if (window.F1_DB?.[2017]?.races) {
      window.F1_DB[2017].races.forEach((r: any) => {
        r.results = null;
      });
    }
    window.localStorage.setItem(VAULT_TEST_RESET_KEY, 'done');
  } catch {
    // Non-blocking
  }
}

/**
 * Hidrata TODO o Cofre V3 do IndexedDB no carregamento da página
 * (sobrevive a F5, fechamento do navegador e queda de energia).
 */
export async function hydrateVaultV3(preferredYear?: number): Promise<number> {
  if (typeof window === 'undefined') return 0;
  const db = await openVaultV3();
  await runOneTimeVaultTestPurge(db);
  if (!db) return 0;

  let loaded = 0;
  try {
    // 1. Restaura todas as sessões compactas salvas
    const sessions: CompactSessionRecord[] = await new Promise((resolve) => {
      try {
        const tx = db.transaction([STORE_SESSIONS], 'readonly');
        const req = tx.objectStore(STORE_SESSIONS).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });

    for (const rawRec of sessions) {
      if (!rawRec || !rawRec.key) continue;
      const rec = sanitizeCompactSession(rawRec);
      sessionMemoryMap.set(rec.key, rec);
      if (rec.savedAt && (!lastSavedAtCache || rec.savedAt > lastSavedAtCache)) {
        lastSavedAtCache = rec.savedAt;
      }
      loaded++;
    }

    // 2. Restaura snapshots das temporadas primeiro
    if (window.F1_DB) {
      const seasonSnaps: any[] = await new Promise((resolve) => {
        try {
          const tx = db.transaction([STORE_SEASONS], 'readonly');
          const req = tx.objectStore(STORE_SEASONS).getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => resolve([]);
        } catch {
          resolve([]);
        }
      });

      for (const snap of seasonSnaps) {
        const dbSeason = window.F1_DB[snap.year];
        if (!dbSeason || !Array.isArray(snap.races)) continue;
        for (const sr of snap.races) {
          const target = dbSeason.races?.find((r: any) => r.id === sr.id);
          if (target && sr.results) {
            target.results = { ...(target.results || {}), ...sr.results };
            if (sr.is_sprint) target.is_sprint = true;
            if (sr.has_practice) target.has_practice = true;
          }
        }
      }

      // 3. Re-aplica todas as sessões higienizadas do cofre por cima para consistência absoluta
      for (const rec of sessionMemoryMap.values()) {
        applyCompactSessionToSeason(rec.year, rec.gpId, rec.slot, rec);
      }
    }

    vaultHydrated = true;
    updateMetaSnapshot();
    if (loaded > 0) {
      emitVaultUpdated({ restored: loaded, year: preferredYear });
    }
  } catch (err) {
    console.warn('Falha ao hidratar cofre V3:', err);
  }
  return loaded;
}

export function isVaultHydrated(): boolean {
  return vaultHydrated;
}

/**
 * Remove uma única sessão do cofre e limpa do GP correspondente
 */
export async function deleteCompactSession(
  year: number,
  gpId: number,
  slot: SessionSlotKey
): Promise<boolean> {
  const key = buildKey(year, gpId, slot);
  sessionMemoryMap.delete(key);

  const db = await openVaultV3();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SESSIONS], 'readwrite');
        tx.objectStore(STORE_SESSIONS).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  if (typeof window !== 'undefined' && window.F1_DB?.[year]) {
    const race = window.F1_DB[year].races?.find((r: any) => r.id === gpId);
    if (race?.results) {
      if (slot === 'tl1' || slot === 'tl2' || slot === 'tl3') {
        if (race.results.practice_sessions) delete race.results.practice_sessions[slot];
        if (slot === 'tl1') {
          race.results.practice =
            race.results.practice_sessions?.tl2 || race.results.practice_sessions?.tl3 || [];
        }
      } else if (slot === 'sprint_qualy') {
        delete race.results.sprint_qualy;
      } else if (slot === 'qualy') {
        delete race.results.main_qualy;
      } else if (slot === 'sprint') {
        delete race.results.sprint_race;
      } else if (slot === 'race') {
        delete race.results.race;
      }
      if (!race.results.sprint_qualy && !race.results.sprint_race) {
        race.is_sprint = false;
      }
    }

    // Atualiza snapshot da temporada no IndexedDB
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction([STORE_SEASONS], 'readwrite');
          tx.objectStore(STORE_SEASONS).put({
            year,
            updatedAt: new Date().toISOString(),
            races: (window.F1_DB![year].races || []).map((r: any) => ({
              id: r.id,
              is_sprint: r.is_sprint,
              has_practice: r.has_practice,
              results: r.results || null,
            })),
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
  }

  try {
    fetch('/api/telemetry/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, gpId, sessionType: slot }),
    }).catch(() => {});
  } catch {
    // Non-blocking
  }

  updateMetaSnapshot();
  emitVaultUpdated({ year, gpId, slot, deleted: true });
  return true;
}

/**
 * Reinicia completamente uma temporada (remove sessões daquele ano do Cofre, IndexedDB, localStorage e disco).
 */
export async function resetSeasonTelemetry(year: number): Promise<number> {
  const keys = Array.from(sessionMemoryMap.keys()).filter((k) => {
    const rec = sessionMemoryMap.get(k);
    return rec?.year === year || k.startsWith(`${year}_`);
  });

  for (const k of keys) {
    sessionMemoryMap.delete(k);
  }

  const db = await openVaultV3();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SESSIONS, STORE_SEASONS], 'readwrite');
        const store = tx.objectStore(STORE_SESSIONS);
        for (const k of keys) store.delete(k);
        tx.objectStore(STORE_SEASONS).delete(year);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  // Limpa também F1_TELEMETRY_VAULT_DB e localStorage do ano
  if (typeof window !== 'undefined') {
    if (window.localStorage) {
      for (let i = window.localStorage.length - 1; i >= 0; i--) {
        const lk = window.localStorage.key(i);
        if (lk && lk.startsWith(`f1_telemetry_pace_${year}_`)) {
          window.localStorage.removeItem(lk);
        }
      }
    }
    try {
      const req = window.indexedDB?.open('F1_TELEMETRY_VAULT_DB', 2);
      if (req) {
        req.onsuccess = (ev: any) => {
          try {
            const legacyDb = ev.target.result as IDBDatabase;
            const tx = legacyDb.transaction(['telemetry_analyses', 'season_snapshots'], 'readwrite');
            tx.objectStore('season_snapshots').delete(year);
            const cReq = tx.objectStore('telemetry_analyses').openCursor();
            cReq.onsuccess = (e: any) => {
              const cur = e.target.result;
              if (cur) {
                if (cur.value?.year === year || String(cur.key).startsWith(`${year}_`)) {
                  cur.delete();
                }
                cur.continue();
              }
            };
          } catch {}
        };
      }
    } catch {}

    if (window.F1_DB?.[year]?.races) {
      window.F1_DB[year].races.forEach((r: any) => {
        r.results = null;
      });
    }
  }

  try {
    fetch('/api/telemetry/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year }),
    }).catch(() => {});
  } catch {}

  updateMetaSnapshot();
  emitVaultUpdated({ year, reset: true });
  return keys.length;
}

/**
 * Exclui TODAS as sessões importadas do Cofre (limpeza completa dos dados de teste/upload).
 */
export async function clearAllVaultData(): Promise<number> {
  const count = sessionMemoryMap.size;
  const yearsAffected = new Set<number>(Array.from(sessionMemoryMap.values()).map((s) => s.year));
  yearsAffected.add(2017);

  sessionMemoryMap.clear();
  lastSavedAtCache = null;

  const db = await openVaultV3();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SESSIONS, STORE_SEASONS], 'readwrite');
        tx.objectStore(STORE_SESSIONS).clear();
        tx.objectStore(STORE_SEASONS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  if (typeof window !== 'undefined') {
    if (window.localStorage) {
      for (let i = window.localStorage.length - 1; i >= 0; i--) {
        const lk = window.localStorage.key(i);
        if (lk && (lk.startsWith('f1_telemetry_pace_') || lk === META_KEY)) {
          window.localStorage.removeItem(lk);
        }
      }
    }
    try {
      const req = window.indexedDB?.open('F1_TELEMETRY_VAULT_DB', 2);
      if (req) {
        req.onsuccess = (ev: any) => {
          try {
            const legacyDb = ev.target.result as IDBDatabase;
            const tx = legacyDb.transaction(['telemetry_analyses', 'season_snapshots'], 'readwrite');
            tx.objectStore('telemetry_analyses').clear();
            tx.objectStore('season_snapshots').clear();
          } catch {}
        };
      }
    } catch {}

    // Reseta apenas 2017 (temporada ativa de usuário) caso não haja script oficial fixo como S15/S16
    if (window.F1_DB?.[2017]?.races) {
      window.F1_DB[2017].races.forEach((r: any) => {
        r.results = null;
      });
    }
  }

  try {
    fetch('/api/telemetry/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ all: true }),
    }).catch(() => {});
  } catch {}

  updateMetaSnapshot();
  emitVaultUpdated({ clearedAll: true });
  return count;
}

/**
 * Gera e baixa o arquivo próprio super-otimizado `.f1vault.gz` (com gzip nativo do navegador)
 * ou `.f1vault.json` minificado caso CompressionStream não esteja disponível.
 */
export async function exportVaultFile(
  yearFilter: number | 'all' = 'all'
): Promise<{ fileName: string; bytes: number; sessionCount: number; compressed: boolean }> {
  const sessions = getAllCompactSessionsSync(yearFilter === 'all' ? undefined : yearFilter);
  const stats = sessions.reduce(
    (acc, s) => {
      acc.raw += s.stats?.rawBytes || 0;
      acc.opt += s.stats?.optimizedBytes || 0;
      return acc;
    },
    { raw: 0, opt: 0 }
  );

  const envelope: VaultFileEnvelope = {
    format: 'paddock-hub-vault/v1',
    exportedAt: new Date().toISOString(),
    yearFilter,
    sessionCount: sessions.length,
    totalRawBytes: stats.raw,
    totalOptimizedBytes: stats.opt,
    sessions,
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(envelope));
  const dateStamp = new Date().toISOString().slice(0, 10);
  const tag = yearFilter === 'all' ? 'all' : String(yearFilter);

  let blob: Blob;
  let fileName: string;
  let compressed = false;

  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    writer.write(jsonBytes);
    writer.close();
    const outBuf = await new Response(cs.readable).arrayBuffer();
    blob = new Blob([outBuf], { type: 'application/gzip' });
    fileName = `paddock-hub_${tag}_${dateStamp}.f1vault.gz`;
    compressed = true;
  } else {
    blob = new Blob([jsonBytes], { type: 'application/json' });
    fileName = `paddock-hub_${tag}_${dateStamp}.f1vault.json`;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { fileName, bytes: blob.size, sessionCount: sessions.length, compressed };
}

/**
 * Lê e restaura um arquivo `.f1vault.gz` ou `.f1vault.json` diretamente no cofre IndexedDB
 */
export async function importVaultFile(file: File): Promise<{
  importedCount: number;
  years: number[];
  bytes: number;
}> {
  const buf = await file.arrayBuffer();
  const u8 = new Uint8Array(buf);
  let jsonText = '';

  // Detecta assinatura gzip (0x1f 0x8b)
  const isGzip = u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b;
  if (isGzip) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Seu navegador não suporta descompressão gzip nativa (.f1vault.gz).');
    }
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(u8);
    writer.close();
    const outBuf = await new Response(ds.readable).arrayBuffer();
    jsonText = new TextDecoder().decode(outBuf);
  } else {
    jsonText = new TextDecoder().decode(u8);
  }

  const envelope = JSON.parse(jsonText) as VaultFileEnvelope;
  if (envelope.format !== 'paddock-hub-vault/v1' || !Array.isArray(envelope.sessions)) {
    throw new Error('Arquivo .f1vault inválido ou versão incompatível.');
  }

  const yearsSet = new Set<number>();
  let importedCount = 0;

  for (const s of envelope.sessions) {
    if (!s || !s.year || !s.gpId || !s.slot) continue;
    await saveCompactSessionToVault(s.year, s.gpId, s.slot, s);
    yearsSet.add(s.year);
    importedCount++;
  }

  return {
    importedCount,
    years: Array.from(yearsSet).sort(),
    bytes: file.size,
  };
}
