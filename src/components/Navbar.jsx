// src/components/Navbar.jsx - Sleek Single-Row Motorsport Navigation
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  Menu,
  X,
  Trophy,
  BarChart3,
  Radar,
  Activity,
  Flame,
  Sparkles,
  Smartphone,
  Award,
  Users,
  Shield,
  BookOpen,
  Swords,
  Zap,
} from 'lucide-react';
import { SeasonSelectorModal } from './SeasonSelectorModal';
import { SemanticSearch } from './SemanticSearch';

const PRIMARY_LINKS = [
  { id: 'home', label: 'Dashboard' },
  { id: 'standings', label: 'Classificação' },
  { id: 'calendar', label: 'Calendário' },
  { id: 'gaps', label: 'Ritmo' },
];

const ANALYTICS_MENU = [
  { id: 'live-ranking', label: 'Live Ranking', desc: 'Consistência e forma atual', icon: BarChart3 },
  { id: 'intelligence', label: 'Feed Pós-GP', desc: 'Briefings e destaques da etapa', icon: Radar },
  { id: 'data-matrix', label: 'Matrix de Dados', desc: 'Tabela completa de estatísticas', icon: Activity },
  { id: 'civil-war', label: 'Guerra Civil', desc: 'Duelos internos entre companheiros', icon: Flame },
  { id: 'telemetry', label: 'Telemetria HQ', desc: 'Comparativos técnicos e gráficos', icon: Zap },
  { id: 'oracle', label: 'Oracle', desc: 'Probabilidades e projeções', icon: Sparkles },
  { id: 'tiktok', label: 'TikTok Studio', desc: 'Pôsteres verticais 9:16', icon: Smartphone },
];

const ARCHIVE_MENU = [
  { id: 'top-seasons', label: 'Top 50 Equipes', desc: 'Maiores campanhas desde 1950', icon: Award },
  { id: 'hall', label: 'Hall of Fame', desc: 'Campeões e lendas da categoria', icon: Trophy },
  { id: 'drivers', label: 'Pilotos', desc: 'Carreira e estatísticas históricas', icon: Users },
  { id: 'constructors', label: 'Construtores', desc: 'Histórico completo das equipes', icon: Shield },
  { id: 'records', label: 'Recordes', desc: 'Marcas absolutas da Fórmula 1', icon: BookOpen },
  { id: 'h2h', label: 'Comparador', desc: 'Frente a frente entre pilotos', icon: Swords },
];

export function Navbar({
  activeTab,
  onSelectTab,
  selectedYear,
  availableYears,
  onSelectYear,
  onSelectDriver,
  onSelectConstructor,
}) {
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // 'analytics' | 'archive' | null
  const navRef = useRef(null);

  const isAnalyticsActive = ANALYTICS_MENU.some((i) => i.id === activeTab);
  const isArchiveActive = ARCHIVE_MENU.some((i) => i.id === activeTab);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleNavigate = (tabId) => {
    onSelectTab(tabId);
    setOpenDropdown(null);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <header
        ref={navRef}
        className="sticky top-0 z-40 h-14 bg-[#050506]/78 backdrop-blur-xl border-b border-white/[0.06]"
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Minimalist F1 speed-chevron mark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group whitespace-nowrap"
          >
            <svg viewBox="0 0 40 16" className="w-8 h-3.5 shrink-0" aria-hidden="true">
              <path
                d="M2 15 L11.5 5.5 C13.5 3.5 16.2 2.5 19.5 2.5 L31 2.5 L27.5 6 L19.8 6 C17.8 6 16.4 6.6 15.2 7.8 L8 15 Z"
                fill="#e10600"
              />
              <path
                d="M11.5 15 L16.2 10.2 C17.4 9 18.8 8.4 20.6 8.4 L25.2 8.4 L22.2 11.4 L19.5 11.4 L15.9 15 Z"
                fill="#e10600"
              />
              <polygon points="34.5,2.5 39,2.5 26.5,15 22,15" fill="#f8fafc" />
            </svg>
            <span className="h-3.5 w-px bg-white/[0.14]" aria-hidden="true" />
            <span className="font-display text-[15px] font-bold tracking-[0.14em] text-zinc-200 group-hover:text-white transition-colors uppercase whitespace-nowrap">
              Paddock Hub
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navegação principal">
            {PRIMARY_LINKS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative px-3.5 h-14 inline-flex items-center text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute left-3.5 right-3.5 bottom-0 h-[2px] bg-[#e10600]"
                    />
                  )}
                </button>
              );
            })}

            {/* Análises Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'analytics' ? null : 'analytics')}
                className={`relative flex items-center gap-1 px-3.5 h-14 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAnalyticsActive || openDropdown === 'analytics'
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <span>Análises</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openDropdown === 'analytics' ? 'rotate-180 text-white' : 'text-zinc-500'
                  }`}
                />
                {isAnalyticsActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-3.5 right-3.5 bottom-0 h-[2px] bg-[#e10600]"
                  />
                )}
              </button>

              <AnimatePresence>
                {openDropdown === 'analytics' && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 top-full w-72 bg-[#0a0a0c]/96 backdrop-blur-xl border border-white/[0.1] shadow-2xl shadow-black/90 divide-y divide-white/[0.05] z-50"
                  >
                    {ANALYTICS_MENU.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-white/[0.07] text-white border-l-2 border-[#e10600]'
                              : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white border-l-2 border-transparent'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#e10600]' : 'text-zinc-400'}`} />
                          <div className="min-w-0">
                            <div className="text-sm font-medium leading-tight">{item.label}</div>
                            <div className="text-[11px] text-zinc-500 truncate mt-0.5">{item.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Histórico Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'archive' ? null : 'archive')}
                className={`relative flex items-center gap-1 px-3.5 h-14 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isArchiveActive || openDropdown === 'archive'
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <span>Histórico</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openDropdown === 'archive' ? 'rotate-180 text-white' : 'text-zinc-500'
                  }`}
                />
                {isArchiveActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-3.5 right-3.5 bottom-0 h-[2px] bg-[#e10600]"
                  />
                )}
              </button>

              <AnimatePresence>
                {openDropdown === 'archive' && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 top-full w-72 bg-[#0a0a0c]/96 backdrop-blur-xl border border-white/[0.1] shadow-2xl shadow-black/90 divide-y divide-white/[0.05] z-50"
                  >
                    {ARCHIVE_MENU.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-white/[0.07] text-white border-l-2 border-[#e10600]'
                              : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white border-l-2 border-transparent'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#e10600]' : 'text-zinc-400'}`} />
                          <div className="min-w-0">
                            <div className="text-sm font-medium leading-tight">{item.label}</div>
                            <div className="text-[11px] text-zinc-500 truncate mt-0.5">{item.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Zone 3: Search + Season Switcher — exact shared h-8 baseline */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center w-44 md:w-52 h-8">
              <SemanticSearch
                selectedYear={selectedYear}
                onNavigateTab={handleNavigate}
                onSelectDriver={onSelectDriver}
                onSelectConstructor={onSelectConstructor}
              />
            </div>

            <button
              type="button"
              onClick={() => setIsSeasonModalOpen(true)}
              className="h-8 inline-flex items-center gap-2 px-1 bg-transparent border-b border-white/[0.15] hover:border-white/[0.45] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer leading-none"
              title="Trocar temporada"
            >
              <span className="font-mono tabular-nums tracking-tight">{selectedYear}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            </button>

            <button
              type="button"
              className="lg:hidden p-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Menu Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden absolute left-0 right-0 top-14 bg-[#09090b] border-b border-white/[0.08] shadow-2xl max-h-[80vh] overflow-y-auto px-4 py-4 space-y-5"
            >
              <div className="sm:hidden">
                <SemanticSearch
                  selectedYear={selectedYear}
                  onNavigateTab={handleNavigate}
                  onSelectDriver={(s) => {
                    onSelectDriver(s);
                    setIsMobileMenuOpen(false);
                  }}
                  onSelectConstructor={(c) => {
                    onSelectConstructor(c);
                    setIsMobileMenuOpen(false);
                  }}
                />
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-500 px-3 mb-1.5">Temporada {selectedYear}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PRIMARY_LINKS.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`px-3 py-2.5 rounded-none text-sm font-medium text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#e10600] text-white'
                            : 'bg-[#101012] text-zinc-300 hover:bg-[#18181b]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-500 px-3 mb-1.5">Análises</p>
                <div className="space-y-1">
                  {ANALYTICS_MENU.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-none text-sm font-medium text-left transition-colors cursor-pointer ${
                          active ? 'bg-white/[0.08] text-white' : 'text-zinc-300 hover:bg-white/[0.04]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#e10600]' : 'text-zinc-400'}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.06]">
                <p className="text-xs font-medium text-zinc-500 px-3 mb-1.5">Histórico</p>
                <div className="space-y-1">
                  {ARCHIVE_MENU.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-none text-sm font-medium text-left transition-colors cursor-pointer ${
                          active ? 'bg-white/[0.08] text-white' : 'text-zinc-300 hover:bg-white/[0.04]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#e10600]' : 'text-zinc-400'}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <SeasonSelectorModal
        isOpen={isSeasonModalOpen}
        onClose={() => setIsSeasonModalOpen(false)}
        selectedYear={selectedYear}
        availableYears={availableYears}
        onSelectYear={(y) => {
          onSelectYear(y);
          setIsSeasonModalOpen(false);
        }}
      />
    </>
  );
}
