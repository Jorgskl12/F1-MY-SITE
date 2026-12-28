// src/services/telemetryStorageService.ts
// Sistema Ultra-Robusto de Autosave e Persistência de Ritmo e Telemetria
// 1. IndexedDB (Capacidade ilimitada para todas as voltas e dados de telemetria)
// 2. Memória Síncrona (Acesso imediato nos hooks useMemo do React)
// 3. LocalStorage com fallback e compressão
// 4. Gravação física em arquivo (/api/telemetry/save) para o site ler permanentemente

import { TelemetryPaceSummary } from './telemetryPaceAnalyzer';

const DB_NAME = 'F1_TELEMETRY_VAULT_DB';
const DB_VERSION = 2;
const STORE_TELEMETRY = 'telemetry_analyses';
const STORE_SEASONS = 'season_snapshots';
const STORAGE_PREFIX = 'f1_telemetry_pace_';

// Cache síncrono em memória
const memoryCache = new Map<string, TelemetryPaceSummary>();

/**
 * Abre ou inicializa o banco de dados IndexedDB
 */
function openVaultDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result as IDBDatabase;
        if (!db.objectStoreNames.contains(STORE_TELEMETRY)) {
          db.createObjectStore(STORE_TELEMETRY, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_SEASONS)) {
          db.createObjectStore(STORE_SEASONS, { keyPath: 'year' });
        }
      };

      request.onsuccess = (event: any) => {
        resolve(event.target.result as IDBDatabase);
      };

      request.onerror = (err) => {
        console.warn('Não foi possível inicializar IndexedDB:', err);
        resolve(null);
      };
    } catch (e) {
      console.warn('Erro ao abrir IndexedDB:', e);
      resolve(null);
    }
  });
}

/**
 * Gera a chave padrão de armazenamento
 */
export function buildTelemetryStorageKey(year: number, gpId: number, sessionType: string = 'race'): string {
  return `${year}_${gpId}_${String(sessionType).toLowerCase()}`;
}

/**
 * Salva a análise de telemetria em todas as camadas de autosave:
 * - Memória síncrona
 * - IndexedDB (persistência permanente sem limite de cota)
 * - LocalStorage (espelho)
 * - Arquivo no servidor (/api/telemetry/save)
 */
export async function saveTelemetryRobust(
  year: number,
  gpId: number,
  sessionType: string,
  analysis: TelemetryPaceSummary
): Promise<boolean> {
  const key = buildTelemetryStorageKey(year, gpId, sessionType);
  const localKey = `${STORAGE_PREFIX}${key}`;

  // 1. Armazena no cache em memória síncrono (garante que trocas de aba tenham acesso instantâneo)
  memoryCache.set(key, analysis);

  // 2. Salva no IndexedDB (Suporta dezenas de megabytes com todas as voltas)
  try {
    const db = await openVaultDB();
    if (db) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_TELEMETRY], 'readwrite');
        const store = tx.objectStore(STORE_TELEMETRY);
        const record = {
          key,
          year,
          gpId,
          sessionType: String(sessionType).toLowerCase(),
          savedAt: new Date().toISOString(),
          analysis,
        };
        const putReq = store.put(record);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      });
    }
  } catch (err) {
    console.warn('Erro ao salvar no IndexedDB:', err);
  }

  // 3. Salva no LocalStorage como espelho (compactando se necessário)
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(localKey, JSON.stringify(analysis));
    } catch (e) {
      try {
        const compact = { ...analysis, rawAcJson: null };
        window.localStorage.setItem(localKey, JSON.stringify(compact));
      } catch (inner) {
        // Ignora cota de localStorage pois o IndexedDB é o guardião primário
      }
    }
  }

  // 4. Envia para o servidor local salvar fisicamente como arquivo (.json e atualiza Sxx.js)
  try {
    const seasonData = typeof window !== 'undefined' && window.F1_DB ? window.F1_DB[year] : null;
    fetch('/api/telemetry/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        year,
        gpId,
        sessionType: String(sessionType).toLowerCase(),
        analysis,
        seasonData,
      }),
    }).catch(() => {
      // Falha silenciosa no modo estático offline
    });
  } catch (e) {
    // Non-blocking
  }

  // 5. Salva o snapshot da temporada no IndexedDB para sobreviver a recarregamentos de página
  if (typeof window !== 'undefined' && window.F1_DB && window.F1_DB[year]) {
    saveSeasonSnapshotRobust(year, window.F1_DB[year]);
  }

  return true;
}

/**
 * Salva o snapshot de toda a temporada no IndexedDB
 */
export async function saveSeasonSnapshotRobust(year: number, seasonData: any): Promise<boolean> {
  try {
    const db = await openVaultDB();
    if (db) {
      return new Promise<boolean>((resolve) => {
        const tx = db.transaction([STORE_SEASONS], 'readwrite');
        const store = tx.objectStore(STORE_SEASONS);
        const req = store.put({ year, updatedAt: new Date().toISOString(), data: seasonData });
        req.onsuccess = () => resolve(true);
        req.onerror = () => resolve(false);
      });
    }
  } catch (e) {
    console.warn('Erro ao salvar snapshot da temporada:', e);
  }
  return false;
}

/**
 * Carrega a análise de telemetria de forma síncrona/imediata (Memória -> LocalStorage)
 */
export function loadTelemetryRobustSync(
  year: number,
  gpId: number,
  sessionType: string = 'race'
): TelemetryPaceSummary | null {
  const key = buildTelemetryStorageKey(year, gpId, sessionType);

  // 1. Verifica cache de memória
  if (memoryCache.has(key)) {
    return memoryCache.get(key) || null;
  }

  // 2. Verifica localStorage
  if (typeof window !== 'undefined' && window.localStorage) {
    const localKey = `${STORAGE_PREFIX}${key}`;
    const raw = window.localStorage.getItem(localKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        memoryCache.set(key, parsed);
        return parsed;
      } catch (e) {}
    }
  }

  return null;
}

/**
 * Carrega a análise de telemetria de forma assíncrona (tentando IndexedDB se não achou síncrono)
 */
export async function loadTelemetryRobustAsync(
  year: number,
  gpId: number,
  sessionType: string = 'race'
): Promise<TelemetryPaceSummary | null> {
  const sync = loadTelemetryRobustSync(year, gpId, sessionType);
  if (sync) return sync;

  const key = buildTelemetryStorageKey(year, gpId, sessionType);
  try {
    const db = await openVaultDB();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction([STORE_TELEMETRY], 'readonly');
        const store = tx.objectStore(STORE_TELEMETRY);
        const req = store.get(key);
        req.onsuccess = () => {
          if (req.result && req.result.analysis) {
            memoryCache.set(key, req.result.analysis);
            resolve(req.result.analysis);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      });
    }
  } catch (e) {}

  return null;
}

/**
 * Verifica se há telemetria gravada para a corrida
 */
export function hasTelemetryRobust(year: number, gpId: number): boolean {
  const raceKey = buildTelemetryStorageKey(year, gpId, 'race');
  const sprintKey = buildTelemetryStorageKey(year, gpId, 'sprint');

  if (memoryCache.has(raceKey) || memoryCache.has(sprintKey)) return true;

  if (typeof window !== 'undefined' && window.localStorage) {
    if (window.localStorage.getItem(`${STORAGE_PREFIX}${raceKey}`)) return true;
    if (window.localStorage.getItem(`${STORAGE_PREFIX}${sprintKey}`)) return true;
  }

  return false;
}

/**
 * Remove telemetria de um GP em todas as camadas
 */
export async function clearTelemetryRobust(year: number, gpId: number): Promise<boolean> {
  const types = ['race', 'sprint', 'qualy', 'practice'];
  for (const t of types) {
    const key = buildTelemetryStorageKey(year, gpId, t);
    memoryCache.delete(key);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    }
  }

  // Remove do IndexedDB
  try {
    const db = await openVaultDB();
    if (db) {
      const tx = db.transaction([STORE_TELEMETRY], 'readwrite');
      const store = tx.objectStore(STORE_TELEMETRY);
      for (const t of types) {
        store.delete(buildTelemetryStorageKey(year, gpId, t));
      }
    }
  } catch (e) {}

  // Reseta no window.F1_DB
  if (typeof window !== 'undefined' && window.F1_DB && window.F1_DB[year]) {
    const r = window.F1_DB[year].races?.find((rc: any) => rc.id === gpId);
    if (r) {
      r.results = null;
    }
    saveSeasonSnapshotRobust(year, window.F1_DB[year]);
  }

  return true;
}

const S17_RESET_MIGRATION_KEY = 'f1_s17_clean_reset_v2_20261228';

async function runOneTime2017ResetMigration(): Promise<void> {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (window.localStorage.getItem(S17_RESET_MIGRATION_KEY) === 'done') return;

  // 1. Limpa chaves de telemetria de teste no localStorage e cache em memória
  const keysToRemove: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && (k.startsWith(STORAGE_PREFIX) || k === 'f1_vault_meta_v3')) {
      keysToRemove.push(k);
    }
  }
  keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  memoryCache.clear();

  // 2. Limpa registros de telemetria de teste no IndexedDB
  try {
    const db = await openVaultDB();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction([STORE_TELEMETRY, STORE_SEASONS], 'readwrite');
        tx.objectStore(STORE_TELEMETRY).clear();
        tx.objectStore(STORE_SEASONS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch (e) {
    // Non-blocking
  }

  // 3. Garante que window.F1_DB[2017] inicie zerado caso carregado em memória
  if (window.F1_DB && window.F1_DB[2017]?.races) {
    window.F1_DB[2017].races.forEach((r: any) => {
      r.results = null;
    });
  }

  try {
    window.localStorage.setItem(S17_RESET_MIGRATION_KEY, 'done');
  } catch (e) {}
}

/**
 * Hidrata todo o banco de dados e restaura as telemetrias e resultados homologados
 * Chamado automaticamente na inicialização do app e na troca de temporada
 */
export async function hydrateAllTelemetryAndSeasons(year?: number): Promise<number> {
  let restoredCount = 0;
  if (typeof window === 'undefined') return 0;

  await runOneTime2017ResetMigration();

  // 1. Tenta carregar manifesto do servidor (/api/telemetry/manifest)
  try {
    const res = await fetch('/api/telemetry/manifest');
    if (res.ok) {
      const manifest = await res.json();
      for (const item of Object.values(manifest) as any[]) {
        if (!item || !item.file) continue;
        if (year && item.year !== year) continue;

        const key = buildTelemetryStorageKey(item.year, item.gpId, item.sessionType);
        if (!memoryCache.has(key)) {
          try {
            const fileRes = await fetch(item.file);
            if (fileRes.ok) {
              const fileAnalysis = await fileRes.json();
              memoryCache.set(key, fileAnalysis);
              restoredCount++;
            }
          } catch (e) {}
        }
      }
    }
  } catch (e) {
    // Offline ou sem servidor
  }

  // 2. Carrega do IndexedDB todas as telemetrias salvas
  try {
    const db = await openVaultDB();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction([STORE_TELEMETRY], 'readonly');
        const store = tx.objectStore(STORE_TELEMETRY);
        const req = store.openCursor();
        req.onsuccess = (event: any) => {
          const cursor = event.target.result;
          if (cursor) {
            const val = cursor.value;
            if (val && val.key && val.analysis) {
              memoryCache.set(val.key, val.analysis);
              restoredCount++;
            }
            cursor.continue();
          } else {
            resolve();
          }
        };
        req.onerror = () => resolve();
      });

      // Restaura snapshots de temporada se window.F1_DB precisar
      if (window.F1_DB) {
        const targetYears = year ? [year] : [2015, 2016, 2017];
        for (const y of targetYears) {
          await new Promise<void>((resolve) => {
            const tx = db.transaction([STORE_SEASONS], 'readonly');
            const store = tx.objectStore(STORE_SEASONS);
            const req = store.get(y);
            req.onsuccess = () => {
              if (req.result && req.result.data) {
                // Mescla os resultados salvos das corridas
                const savedRaces = req.result.data.races || [];
                if (window.F1_DB && window.F1_DB[y]) {
                  const currentRaces = window.F1_DB[y].races || [];
                  savedRaces.forEach((sr: any) => {
                    if (sr.results) {
                      const cur = currentRaces.find((cr: any) => cr.id === sr.id);
                      if (cur && !cur.results) {
                        cur.results = sr.results;
                      }
                    }
                  });
                }
              }
              resolve();
            };
            req.onerror = () => resolve();
          });
        }
      }
    }
  } catch (err) {
    console.warn('Erro ao hidratar do IndexedDB:', err);
  }

  // 3. Varre localStorage para popular memoryCache caso haja itens legados
  if (window.localStorage) {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        const subKey = k.replace(STORAGE_PREFIX, '');
        if (!memoryCache.has(subKey)) {
          try {
            const raw = window.localStorage.getItem(k);
            if (raw) {
              const parsed = JSON.parse(raw);
              memoryCache.set(subKey, parsed);
              restoredCount++;
            }
          } catch (e) {}
        }
      }
    }
  }

  // 4. Para cada telemetria em memoryCache, assegura que window.F1_DB tenha os resultados da corrida
  if (window.F1_DB) {
    memoryCache.forEach((analysis, cacheKey) => {
      const parts = cacheKey.split('_');
      if (parts.length >= 3) {
        const tYear = parseInt(parts[0], 10);
        const tGpId = parseInt(parts[1], 10);
        const sType = parts[2];

        if (window.F1_DB[tYear]) {
          const race = window.F1_DB[tYear].races?.find((r: any) => r.id === tGpId);
          if (race && !race.results) {
            // Reconstrói results oficial a partir da telemetria
            const grid = analysis.driversPace.map((d) => ({
              pos: d.finalPosition,
              piloto_sigla: d.driverSigla,
              tempo: d.intervalGapFormatted,
              pontos: d.points,
              overtakes: 12,
              session_fastest_laps: d.bestLapFormatted === analysis.fastestLap?.timeFormatted ? 5 : 0,
              estrategia_pneus: d.stints?.map((s) => s.tyre) || ['S'],
              pitstops: d.pitStops?.map((p) => ({ lap: p.lap })) || [],
            }));

            if (!race.results) race.results = {};
            if (sType === 'sprint') {
              race.is_sprint = true;
              race.results.sprint_race = {
                fastest_lap_piloto_sigla: analysis.fastestLap?.driverSigla || 'HAM',
                fastest_lap_time: analysis.fastestLap?.timeFormatted || '1:30.000',
                grid,
              };
            } else {
              race.results.race = {
                fastest_lap_piloto_sigla: analysis.fastestLap?.driverSigla || 'HAM',
                fastest_lap_time: analysis.fastestLap?.timeFormatted || '1:30.000',
                laps_led_stats: [{ sigla: analysis.winner?.driverSigla || 'HAM', laps: race.lapsCount || 53 }],
                grid,
              };
            }
          }
        }
      }
    });
  }

  // Dispara evento para toda a interface atualizar de forma reativa
  window.dispatchEvent(new CustomEvent('f1_season_updated', { detail: { year, restored: restoredCount } }));

  return restoredCount;
}
