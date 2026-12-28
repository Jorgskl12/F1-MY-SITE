// src/components/SemanticSearch.jsx - Ultra-Intelligence F1 Command Palette & Search Hub
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Search, 
  Trophy, 
  Shield, 
  Flag, 
  User, 
  X, 
  Sparkles, 
  Zap, 
  ChevronRight,
  CornerDownLeft,
  Activity,
  Flame,
  Gauge,
  Award
} from 'lucide-react';
import { performSemanticSearch } from '../services/semanticSearchEngine';

export function SemanticSearch({ 
  selectedYear = 2016, 
  onNavigateTab, 
  onSelectDriver, 
  onSelectConstructor 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL'); // 'ALL' | 'DRIVER' | 'CONSTRUCTOR' | 'RACE' | 'RECORD' | 'MODULE'
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Atalho global Ctrl+K / Cmd+K e Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Foca o input automaticamente e trava o scroll da página enquanto o modal estiver aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 60);
      setSelectedIndex(0);
    } else {
      document.body.style.overflow = '';
      setQuery('');
      setSelectedCategory('ALL');
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Busca semântica e contextual em tempo real
  const searchPayload = useMemo(() => {
    return performSemanticSearch(query, selectedYear);
  }, [query, selectedYear]);

  // Filtra por categoria ativa caso o usuário clique nos filtros
  const filteredMatches = useMemo(() => {
    if (selectedCategory === 'ALL') {
      return searchPayload.matches;
    }
    return searchPayload.matches.filter(m => m.category === selectedCategory);
  }, [searchPayload.matches, selectedCategory]);

  // Reseta seleção ao alterar query ou categoria
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, selectedCategory]);

  // Auto scroll para o item selecionado pelo teclado
  useEffect(() => {
    if (listRef.current && filteredMatches.length > 0) {
      const activeEl = listRef.current.children[selectedIndex];
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex, filteredMatches.length]);

  const handleSelect = (item) => {
    if (!item || !item.action) return;
    setIsOpen(false);

    const { action } = item;
    if (action.type === 'NAVIGATE') {
      onNavigateTab && onNavigateTab(action.targetTab);
    } else if (action.type === 'OPEN_DRIVER') {
      onSelectDriver && onSelectDriver(action.driverSigla);
    } else if (action.type === 'OPEN_CONSTRUCTOR') {
      onSelectConstructor && onSelectConstructor(action.constructorName);
    }
  };

  const handleKeyDownModal = (e) => {
    if (filteredMatches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredMatches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredMatches.length) % filteredMatches.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(filteredMatches[selectedIndex]);
    }
  };

  // Ícone por categoria
  const getCategoryIcon = (category) => {
    switch (category) {
      case 'DRIVER':
        return <User className="w-4 h-4 text-amber-400" />;
      case 'CONSTRUCTOR':
        return <Shield className="w-4 h-4 text-sky-400" />;
      case 'RACE':
        return <Flag className="w-4 h-4 text-emerald-400" />;
      case 'RECORD':
        return <Trophy className="w-4 h-4 text-yellow-400" />;
      case 'MODULE':
      default:
        return <Zap className="w-4 h-4 text-red-400" />;
    }
  };

  const getCategoryLabel = (cat) => {
    switch (cat) {
      case 'DRIVER': return 'Piloto';
      case 'CONSTRUCTOR': return 'Equipe';
      case 'RACE': return 'GP / Etapa';
      case 'RECORD': return 'Recorde';
      case 'MODULE': return 'Módulo';
      default: return 'Geral';
    }
  };

  const getCategoryTagStyle = (category) => {
    switch (category) {
      case 'DRIVER':
        return 'text-zinc-300 bg-white/[0.05] border-white/[0.08]';
      case 'CONSTRUCTOR':
        return 'text-zinc-300 bg-white/[0.05] border-white/[0.08]';
      case 'RACE':
        return 'text-zinc-300 bg-white/[0.05] border-white/[0.08]';
      case 'RECORD':
        return 'text-zinc-300 bg-white/[0.05] border-white/[0.08]';
      case 'MODULE':
      default:
        return 'text-red-300 bg-red-500/10 border-red-500/20';
    }
  };

  const categories = [
    { id: 'ALL', label: 'Tudo' },
    { id: 'DRIVER', label: 'Pilotos' },
    { id: 'CONSTRUCTOR', label: 'Equipes' },
    { id: 'RACE', label: 'Corridas' },
    { id: 'RECORD', label: 'Recordes' },
    { id: 'MODULE', label: 'Módulos' },
  ];

  // Acessos rápidos exibidos quando não há termo digitado
  const quickHighlights = [
    {
      title: 'Lewis Hamilton',
      desc: '#44 · Mercedes',
      badge: 'Piloto',
      icon: <User className="w-4 h-4 text-zinc-400" />,
      action: { type: 'OPEN_DRIVER', driverSigla: 'HAM' }
    },
    {
      title: 'Sebastian Vettel',
      desc: '#5 · Ferrari',
      badge: 'Piloto',
      icon: <User className="w-4 h-4 text-zinc-400" />,
      action: { type: 'OPEN_DRIVER', driverSigla: 'VET' }
    },
    {
      title: 'Scuderia Ferrari',
      desc: 'Perfil histórico e campanhas',
      badge: 'Equipe',
      icon: <Shield className="w-4 h-4 text-zinc-400" />,
      action: { type: 'OPEN_CONSTRUCTOR', constructorName: 'Ferrari' }
    },
    {
      title: 'Live Ranking',
      desc: 'Consistência e forma atual',
      badge: 'Análise',
      icon: <Activity className="w-4 h-4 text-zinc-400" />,
      action: { type: 'NAVIGATE', targetTab: 'live-ranking' }
    },
    {
      title: 'Guerra Civil',
      desc: 'Duelo entre companheiros de equipe',
      badge: 'Duelo',
      icon: <Zap className="w-4 h-4 text-zinc-400" />,
      action: { type: 'NAVIGATE', targetTab: 'civil-war' }
    },
    {
      title: 'Top 50 Equipes',
      desc: 'Maiores campanhas desde 1950',
      badge: 'Ranking',
      icon: <Award className="w-4 h-4 text-zinc-400" />,
      action: { type: 'NAVIGATE', targetTab: 'top-seasons' }
    },
    {
      title: 'Recordes Históricos',
      desc: 'Vitórias, poles, pódios e sequências',
      badge: 'Acervo',
      icon: <Trophy className="w-4 h-4 text-zinc-400" />,
      action: { type: 'NAVIGATE', targetTab: 'records' }
    },
  ];

  return (
    <>
      {/* Botão de Busca minimalista com linha hairline */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full h-8 inline-flex items-center justify-between gap-2 px-1 bg-transparent border-b border-white/[0.15] hover:border-white/[0.45] text-zinc-400 hover:text-zinc-100 transition-colors text-[13px] cursor-pointer leading-none"
        title="Buscar (Ctrl + K)"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          <span className="truncate text-[13px]">Buscar...</span>
        </div>
        <kbd className="hidden md:inline-block text-[10px] text-zinc-600 font-mono tracking-tight shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Modal de Busca Global */}
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-10 sm:pt-16 px-4 pb-8 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
            onClick={() => setIsOpen(false)}
          />

          <div
            className="relative z-10 w-full max-w-2xl bg-[#09090b]/96 border border-white/[0.11] shadow-2xl shadow-black/90 overflow-hidden flex flex-col font-sans backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDownModal}
          >
            {/* Input */}
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center gap-3.5">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Buscar pilotos, equipes, circuitos ou recordes..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full min-w-0 bg-transparent text-sm sm:text-[15px] text-white placeholder:text-zinc-500 focus:outline-none"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                  title="Limpar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-zinc-500 hover:text-white transition-colors text-[10px] font-mono uppercase cursor-pointer px-1.5 py-0.5 border border-white/[0.1] shrink-0"
                title="Fechar (ESC)"
              >
                ESC
              </button>
            </div>

            {/* Categorias */}
            <div className="px-6 border-b border-white/[0.08] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-5">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`py-2.5 text-xs font-medium whitespace-nowrap border-b-2 -mb-px transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#e10600] text-white'
                          : 'border-transparent text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {query.trim() && (
                <span className="text-[11px] text-zinc-500 shrink-0 tabular-nums">
                  {filteredMatches.length} {filteredMatches.length === 1 ? 'resultado' : 'resultados'}
                </span>
              )}
            </div>

            {/* Resultados / Atalhos */}
            <div
              ref={listRef}
              className="max-h-[56vh] overflow-y-auto custom-scrollbar divide-y divide-white/[0.05]"
            >
              {query.trim() && filteredMatches.length === 0 && (
                <div className="py-14 px-6 text-center space-y-1.5">
                  <div className="text-sm font-medium text-white">
                    Nenhum resultado para “{query}”
                  </div>
                  <p className="text-xs text-zinc-500">
                    Tente buscar por nome, sigla (HAM, VET), equipe ou circuito.
                  </p>
                </div>
              )}

              {!query.trim() && (
                <div className="px-6 py-4 space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-zinc-500 pb-2 border-b border-white/[0.05]">
                      <span>Acessos rápidos</span>
                      <span className="tabular-nums font-mono">Temporada {selectedYear}</span>
                    </div>

                    <div className="divide-y divide-white/[0.05]">
                      {quickHighlights.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelect(item)}
                          className="w-full flex items-center justify-between py-2.5 px-1 hover:bg-white/[0.03] transition-colors text-left group cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-sm font-medium text-white group-hover:text-[#ff4d47] transition-colors truncate">
                                {item.title}
                              </span>
                              <span className="text-[11px] text-zinc-500">{item.badge}</span>
                            </div>
                            <div className="text-xs text-zinc-400 truncate mt-0.5">
                              {item.desc}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-white shrink-0 ml-3 transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1">
                    <div className="text-[11px] uppercase tracking-wider text-zinc-500 mb-2">Buscas frequentes</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {['Hamilton', 'Vettel', 'Verstappen', 'Mercedes', 'Ferrari', 'Spa', 'Monaco', 'Interlagos', 'Poles'].map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="text-zinc-400 hover:text-white text-xs transition-colors cursor-pointer underline-offset-4 hover:underline"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {filteredMatches.map((item, index) => {
                const isSelected = index === selectedIndex;

                return (
                  <button
                    key={item.id + index}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full text-left px-5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-white/[0.06] text-white' : 'hover:bg-white/[0.03] text-zinc-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium text-white truncate">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-zinc-500 shrink-0">
                          {item.badge || getCategoryLabel(item.category)}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5 truncate">
                        {item.subtitle}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isSelected ? (
                        <CornerDownLeft className="w-3.5 h-3.5 text-[#ff4d47]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-zinc-600" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-white/[0.08] bg-[#060608] flex items-center justify-between gap-4 text-[11px] text-zinc-500 min-w-0">
              <div className="flex items-center gap-4 font-mono min-w-0 truncate">
                <span className="whitespace-nowrap">↑↓ navegar</span>
                <span className="whitespace-nowrap">↵ abrir</span>
                <span className="hidden sm:inline whitespace-nowrap">esc fechar</span>
              </div>
              <span className="shrink-0 whitespace-nowrap tracking-[0.08em] uppercase text-[10px] text-zinc-400 font-medium">
                Paddock Hub
              </span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
