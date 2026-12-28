// src/App.jsx - Paddock Hub Formula 1 Archive & Analytics
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Navbar } from './components/Navbar';
import { AmbientBackground } from './components/AmbientBackground';
import { HomeDashboard } from './components/HomeDashboard';
import { CivilWarView } from './components/CivilWarView';
import { DataMatrixView } from './components/DataMatrixView';
import { EngineeringTelemetryView } from './components/EngineeringTelemetryView';
import { QuantumOracleView } from './components/QuantumOracleView';
import { TikTokStudioView } from './components/TikTokStudioView';
import { HallOfFame } from './components/HallOfFame';
import { StandingsView } from './components/StandingsView';
import { LiveRankingView } from './components/LiveRankingView';
import { IntelligenceArchiveView } from './components/IntelligenceArchiveView';
import { CalendarView } from './components/CalendarView';
import { PaceAnalyticsHub } from './components/PaceAnalyticsHub';
import { DriversHub } from './components/DriversHub';
import { ConstructorsHub } from './components/ConstructorsHub';
import { HeadToHeadView } from './components/HeadToHeadView';
import { RecordsHub } from './components/RecordsHub';
import { TopTeamSeasonsView } from './components/TopTeamSeasonsView';
import { DriverDetailModal } from './components/DriverDetailModal';
import { ConstructorDetailModal } from './components/ConstructorDetailModal';
import { SeasonSelectorModal } from './components/SeasonSelectorModal';
import {
  getAvailableYears,
  getHallOfFameDriverByIdOrSigla,
  getConstructorAllTimeStats,
} from './services/f1DataEngine';
import { hydrateAllTelemetryAndSeasons } from './services/telemetryStorageService';
import { hydrateVaultV3 } from './services/telemetryVault';

export default function App() {
  const [availableYears, setAvailableYears] = useState([2015, 2016, 2017]);
  const [selectedYear, setSelectedYear] = useState(2017);
  const [activeTab, setActiveTab] = useState('home');
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  // Modais globais acionáveis de qualquer tela
  const [globalDriver, setGlobalDriver] = useState(null);
  const [globalConstructor, setGlobalConstructor] = useState(null);

  // TikTok Studio pre-selected entity
  const [posterDriverId, setPosterDriverId] = useState(null);
  const [posterConstructorName, setPosterConstructorName] = useState(null);

  const handleOpenTikTokStudio = useCallback((driverId = null, constructorName = null) => {
    setPosterDriverId(driverId);
    setPosterConstructorName(constructorName);
    setActiveTab('tiktok');
  }, []);

  useEffect(() => {
    const years = getAvailableYears();
    const initialYear = years.length > 0 ? (years.includes(2017) ? 2017 : years[years.length - 1]) : 2017;
    if (years.length > 0) setAvailableYears(years);
    setSelectedYear(initialYear);
    Promise.resolve(hydrateAllTelemetryAndSeasons(initialYear)).then(() => {
      hydrateVaultV3(initialYear);
    });
  }, []);

  useEffect(() => {
    const onSeasonUpdated = () => setDataVersion((v) => v + 1);
    window.addEventListener('f1_season_updated', onSeasonUpdated);
    window.addEventListener('f1_vault_updated', onSeasonUpdated);
    return () => {
      window.removeEventListener('f1_season_updated', onSeasonUpdated);
      window.removeEventListener('f1_vault_updated', onSeasonUpdated);
    };
  }, []);

  const handleSelectTab = useCallback((tab) => {
    // Normalize legacy aliases
    const normalized = tab === 'hall-of-fame' ? 'hall' : tab;
    setActiveTab(normalized);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectYear = useCallback((year) => {
    if (year === selectedYear) return;
    setSelectedYear(year);
    Promise.resolve(hydrateAllTelemetryAndSeasons(year)).then(() => {
      hydrateVaultV3(year);
    });
  }, [selectedYear]);

  const handleOpenDriverBySigla = useCallback((siglaOrId) => {
    const d = getHallOfFameDriverByIdOrSigla(siglaOrId);
    if (d) setGlobalDriver(d);
  }, []);

  const handleOpenConstructorByName = useCallback((teamName) => {
    const allConstructors = getConstructorAllTimeStats();
    const target = teamName.toLowerCase().trim();
    const found = allConstructors.find(
      (c) =>
        c.nome.toLowerCase() === target ||
        c.nome.toLowerCase().includes(target)
    );
    if (found) setGlobalConstructor(found);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#050506] text-zinc-100 flex flex-col font-sans selection:bg-[#e10600] selection:text-white antialiased overflow-x-hidden">
      {/* Animação ambiente ultra-suave atrás de todo o site */}
      <AmbientBackground />

      {/* Navegação Superior Única */}
      <div className="relative z-40">
        <Navbar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          selectedYear={selectedYear}
          availableYears={availableYears}
          onSelectYear={handleSelectYear}
          onSelectDriver={handleOpenDriverBySigla}
          onSelectConstructor={handleOpenConstructorByName}
        />
      </div>

      {/* Conteúdo Principal com Transição Leve (opacity + transform apenas) */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeTab}-${selectedYear}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {activeTab === 'home' && (
              <HomeDashboard
                selectedYear={selectedYear}
                dataVersion={dataVersion}
                onNavigateTab={handleSelectTab}
                onOpenSeasonModal={() => setIsSeasonModalOpen(true)}
                onSelectDriverModal={handleOpenDriverBySigla}
                onSelectConstructorModal={handleOpenConstructorByName}
              />
            )}

            {activeTab === 'standings' && (
              <StandingsView key={`standings-${dataVersion}`} selectedYear={selectedYear} />
            )}

            {activeTab === 'live-ranking' && (
              <LiveRankingView key={`live-${dataVersion}`} selectedYear={selectedYear} />
            )}

            {activeTab === 'intelligence' && (
              <IntelligenceArchiveView
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
                onSelectConstructor={handleOpenConstructorByName}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
                onSelectConstructor={handleOpenConstructorByName}
              />
            )}

            {activeTab === 'gaps' && (
              <PaceAnalyticsHub
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
                onSelectConstructor={handleOpenConstructorByName}
              />
            )}

            {activeTab === 'civil-war' && (
              <CivilWarView
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
              />
            )}

            {activeTab === 'data-matrix' && (
              <DataMatrixView
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
              />
            )}

            {activeTab === 'telemetry' && (
              <EngineeringTelemetryView
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
              />
            )}

            {activeTab === 'oracle' && (
              <QuantumOracleView
                selectedYear={selectedYear}
                onSelectDriver={handleOpenDriverBySigla}
                onSelectConstructor={handleOpenConstructorByName}
                onNavigateTab={handleSelectTab}
              />
            )}

            {activeTab === 'tiktok' && (
              <TikTokStudioView
                selectedYear={selectedYear}
                initialDriverId={posterDriverId}
                initialConstructorName={posterConstructorName}
                onNavigateTab={handleSelectTab}
              />
            )}

            {activeTab === 'hall' && (
              <HallOfFame
                selectedYear={selectedYear}
                onSelectYear={handleSelectYear}
              />
            )}

            {activeTab === 'top-seasons' && (
              <TopTeamSeasonsView
                onSelectSeason={(year) => {
                  handleSelectYear(year);
                  handleSelectTab('calendar');
                }}
                onSelectDriverModal={handleOpenDriverBySigla}
                onSelectConstructorModal={handleOpenConstructorByName}
              />
            )}

            {activeTab === 'drivers' && (
              <DriversHub
                onSelectDriver={(driver) => setGlobalDriver(driver)}
              />
            )}

            {activeTab === 'constructors' && (
              <ConstructorsHub
                onSelectConstructor={(team) => setGlobalConstructor(team)}
              />
            )}

            {activeTab === 'h2h' && (
              <HeadToHeadView
                selectedYear={selectedYear}
                onSelectDriverModal={handleOpenDriverBySigla}
              />
            )}

            {activeTab === 'records' && (
              <RecordsHub
                dataVersion={dataVersion}
                onSelectDriverModal={handleOpenDriverBySigla}
                onSelectConstructorModal={handleOpenConstructorByName}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Modais Globais */}
      <AnimatePresence>
        {globalDriver && (
          <DriverDetailModal
            key="driver-modal"
            driver={globalDriver}
            referenceYear={selectedYear}
            onClose={() => setGlobalDriver(null)}
            onSelectSeason={(year) => {
              handleSelectYear(year);
              handleSelectTab('standings');
            }}
            onOpenTikTokStudio={handleOpenTikTokStudio}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {globalConstructor && (
          <ConstructorDetailModal
            key="constructor-modal"
            constructor={globalConstructor}
            referenceYear={selectedYear}
            onClose={() => setGlobalConstructor(null)}
            onSelectSeason={(year) => {
              handleSelectYear(year);
              handleSelectTab('standings');
            }}
            onOpenTikTokStudio={handleOpenTikTokStudio}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSeasonModalOpen && (
          <SeasonSelectorModal
            key="season-modal"
            isOpen={isSeasonModalOpen}
            onClose={() => setIsSeasonModalOpen(false)}
            selectedYear={selectedYear}
            availableYears={availableYears}
            onSelectYear={handleSelectYear}
          />
        )}
      </AnimatePresence>

      {/* Rodapé Minimalista */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-transparent py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-sm font-bold tracking-wider text-zinc-300 uppercase">
              Paddock Hub
            </span>
            <span aria-hidden="true" className="text-zinc-700">·</span>
            <span>Arquivo Histórico 1950–{Math.max(...availableYears, 2017)}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => handleSelectTab('calendar')}
              className="hover:text-zinc-300 transition-colors cursor-pointer"
            >
              Calendário
            </button>
            <button
              onClick={() => handleSelectTab('top-seasons')}
              className="hover:text-zinc-300 transition-colors cursor-pointer"
            >
              Top 50 Equipes
            </button>
            <button
              onClick={() => handleSelectTab('records')}
              className="hover:text-zinc-300 transition-colors cursor-pointer"
            >
              Recordes
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
