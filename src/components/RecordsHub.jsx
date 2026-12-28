// src/components/RecordsHub.jsx - Redesigned All-Time Records & Traceability Vault
import React, { useState, useMemo } from 'react';
import { 
  Trophy, Search, Users, Shield, ArrowRight, ExternalLink, Activity, Target,
  Star, Flag, TrendingUp, Medal, History, Zap, Flame, BarChart2, Award,
  Sparkles, CheckCircle2, ChevronRight, LayoutGrid, List, Filter, Eye, X,
  ArrowUpDown, FileText, Compass, ChevronDown, Check, Clock, Calendar, Cake
} from 'lucide-react';
import { getLiveRecordsDb } from '../services/f1DataEngine';
import { RecordTraceabilityModal } from './records/RecordTraceabilityModal';
import { CustomSelect } from './CustomControls';

export function RecordsHub({ dataVersion = 0, onSelectDriverModal, onSelectConstructorModal }) {
  const [activeSection, setActiveSection] = useState('DRIVERS');
  const [activeCategoryKey, setActiveCategoryKey] = useState('championship');
  const [activeRecordKey, setActiveRecordKey] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [activeOnlyFilter, setActiveOnlyFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('DESC');

  const [selectedRecordItem, setSelectedRecordItem] = useState(null);

  const recordsDb = useMemo(() => getLiveRecordsDb() || {}, [dataVersion]);

  const sectionData = activeSection === 'DRIVERS' ? recordsDb.drivers : recordsDb.constructors;
  const categories = Object.keys(sectionData || {});
  
  const currentCategoryObj = sectionData?.[activeCategoryKey] || {};
  const recordsKeys = Object.keys(currentCategoryObj || {});
  
  const currentRecordKey = recordsKeys.includes(activeRecordKey) ? activeRecordKey : (recordsKeys[0] || '');
  const currentRecordObj = currentCategoryObj?.[currentRecordKey];

  const getCategoryLabel = (cat) => {
    switch (cat.toLowerCase()) {
      case 'championship': return 'Campeonatos & Marcas';
      case 'wins': return 'Vitórias & Triunfos';
      case 'podiums': return 'Pódios Oficiais';
      case 'qualifying': return 'Qualificação & Poles';
      case 'points': return 'Pontuação Histórica';
      case 'overtaking': return 'Ultrapassagens & Disputas';
      case 'performance': return 'Performance & Eficiência';
      case 'age': return 'Recordes de Idade & Longevidade';
      case 'wins_podiums_poles': return 'Vitórias, Pódios & Poles';
      default: return cat.replace(/_/g, ' ');
    }
  };

  const getIconForCategory = (cat) => {
    switch (cat.toLowerCase()) {
      case 'championship': return <Award className="w-4 h-4 text-amber-400" />;
      case 'wins': return <Trophy className="w-4 h-4 text-amber-400" />;
      case 'podiums': return <Medal className="w-4 h-4 text-amber-500" />;
      case 'qualifying': return <Target className="w-4 h-4 text-sky-400" />;
      case 'points': return <BarChart2 className="w-4 h-4 text-emerald-400" />;
      case 'overtaking': return <TrendingUp className="w-4 h-4 text-indigo-400" />;
      case 'performance': return <Activity className="w-4 h-4 text-purple-400" />;
      case 'age': return <Clock className="w-4 h-4 text-rose-400" />;
      case 'wins_podiums_poles': return <Trophy className="w-4 h-4 text-amber-400" />;
      default: return <History className="w-4 h-4 text-zinc-400" />;
    }
  };

  const formatValue = (val) => {
    if (typeof val === 'number') {
      return Number.isInteger(val) ? val : val.toFixed(1);
    }
    return val;
  };

  const getMetricUnitLabel = (recordLabel) => {
    const lower = (recordLabel || '').toLowerCase();
    if (lower.includes('consecutiva') || lower.includes('consecutivo')) return 'GPs CONSECUTIVOS';
    if (lower.includes('título')) return 'TÍTULOS';
    if (lower.includes('vitória')) return 'VITÓRIAS';
    if (lower.includes('pódio')) return 'PÓDIOS';
    if (lower.includes('pole')) return 'POLES';
    if (lower.includes('volta rápida') || lower.includes('voltas mais')) return 'VOLTAS RÁPIDAS';
    if (lower.includes('ponto')) return 'PONTOS';
    if (lower.includes('liderada')) return 'VOLTAS';
    if (lower.includes('ultrapassage')) return 'MANOBRAS';
    if (lower.includes('corrida') || lower.includes('largada') || lower.includes('gp') || lower.includes('disputado')) return 'GPs';
    if (lower.includes('%') || lower.includes('taxa') || lower.includes('aproveitamento')) return '% TAXA';
    if (lower.includes('dobradinha')) return 'DOBRADINHAS';
    if (lower.includes('grand slam')) return 'GRAND SLAMS';
    if (lower.includes('hat-trick')) return 'HAT-TRICKS';
    if (lower.includes('idade') || lower.includes('jovem') || lower.includes('velho') || lower.includes('anos')) return 'IDADE';
    return 'MARCA OFICIAL';
  };

  const currentUnitLabel = getMetricUnitLabel(currentRecordObj?.label || '');

  // Global search across all records
  const globalSearchResults = useMemo(() => {
    if (!globalSearch.trim() || globalSearch.length < 2) return [];
    const query = globalSearch.toLowerCase().trim();
    const results = [];

    const searchSection = (secName, data) => {
      if (!data) return;
      for (const catKey of Object.keys(data)) {
        const cat = data[catKey];
        for (const recKey of Object.keys(cat)) {
          const rec = cat[recKey];
          if (rec.label && rec.label.toLowerCase().includes(query)) {
            results.push({
              section: secName,
              catKey,
              catLabel: getCategoryLabel(catKey),
              recKey,
              recLabel: rec.label,
              matchType: 'record',
              entry: rec.allTime?.list?.[0],
              rank: 1,
            });
          }

          if (rec.allTime?.list) {
            rec.allTime.list.forEach((item, idx) => {
              const nameMatch = item.name && item.name.toLowerCase().includes(query);
              const noteMatch = item.note && item.note.toLowerCase().includes(query);
              if (nameMatch || noteMatch) {
                results.push({
                  section: secName,
                  catKey,
                  catLabel: getCategoryLabel(catKey),
                  recKey,
                  recLabel: rec.label,
                  matchType: 'entry',
                  entry: item,
                  rank: idx + 1,
                });
              }
            });
          }
        }
      }
    };

    searchSection('DRIVERS', recordsDb.drivers);
    searchSection('CONSTRUCTORS', recordsDb.constructors);

    return results.slice(0, 15);
  }, [globalSearch, recordsDb]);

  // Process and filter items for the active record
  const processedItems = useMemo(() => {
    if (!currentRecordObj?.allTime?.list) return [];
    let items = [...currentRecordObj.allTime.list];

    // Filter by name / note
    if (nameFilter.trim()) {
      const q = nameFilter.toLowerCase().trim();
      items = items.filter(
        (i) => (i.name && i.name.toLowerCase().includes(q)) || (i.note && i.note.toLowerCase().includes(q))
      );
    }

    // Filter by active status
    if (activeOnlyFilter === 'ACTIVE') {
      items = items.filter((i) => !!i.active);
    } else if (activeOnlyFilter === 'HISTORIC') {
      items = items.filter((i) => !i.active);
    }

    // Sort order
    items.sort((a, b) => {
      const valA = typeof a.val === 'number' ? a.val : parseFloat(String(a.val)) || 0;
      const valB = typeof b.val === 'number' ? b.val : parseFloat(String(b.val)) || 0;
      return sortOrder === 'DESC' ? valB - valA : valA - valB;
    });

    return items;
  }, [currentRecordObj, nameFilter, activeOnlyFilter, sortOrder]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* 1. CABEÇALHO DO HUB DE RECORDES */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <div className="text-xs text-zinc-500">
              Acervo histórico (1950 — atual)
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white uppercase tracking-wide mt-1 leading-none">
              Recordes Históricos
            </h1>
            <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
              Marcas, sequências consecutivas e recordes absolutos. Clique em qualquer item para ver a comprovação cronológica.
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar piloto, equipe ou recorde..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              className="w-full bg-[#050506] border border-white/[0.08] focus:border-white/25 rounded-none pl-9 pr-8 py-2 text-xs text-white placeholder:text-zinc-500 transition-colors"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {globalSearchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.1] rounded-none z-50 max-h-80 overflow-y-auto custom-scrollbar divide-y divide-white/[0.06] shadow-2xl shadow-black/60">
                {globalSearchResults.map((res, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setActiveSection(res.section);
                      setActiveCategoryKey(res.catKey);
                      setActiveRecordKey(res.recKey);
                      setGlobalSearch('');
                      if (res.entry) {
                        setSelectedRecordItem({
                          item: res.entry,
                          meta: {
                            categoryKey: res.catKey,
                            categoryLabel: res.catLabel,
                            recordKey: res.recKey,
                            recordLabel: res.recLabel,
                            unitLabel: getMetricUnitLabel(res.recLabel),
                            rank: res.rank,
                          },
                        });
                      }
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-white/[0.04] transition-colors flex items-center justify-between text-xs group"
                  >
                    <div className="min-w-0">
                      <div className="text-white font-medium truncate">{res.recLabel}</div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {res.catLabel} · {res.entry?.name} ({res.entry?.val})
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-white shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="inline-flex items-center bg-[#050506] p-0.5 rounded-none border border-white/[0.07] self-start">
            <button
              type="button"
              onClick={() => {
                setActiveSection('DRIVERS');
                setActiveCategoryKey('championship');
                setActiveRecordKey('');
              }}
              className={`px-4 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                activeSection === 'DRIVERS'
                  ? 'bg-[#131316] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Pilotos
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('CONSTRUCTORS');
                setActiveCategoryKey('championship');
                setActiveRecordKey('');
              }}
              className={`px-4 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                activeSection === 'CONSTRUCTORS'
                  ? 'bg-[#131316] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Construtores
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#050506] p-0.5 rounded-none border border-white/[0.07] self-end sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-none transition-colors ${viewMode === 'grid' ? 'bg-[#131316] text-white' : 'text-zinc-500 hover:text-white'}`}
              title="Visualização em grade"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-none transition-colors ${viewMode === 'table' ? 'bg-[#131316] text-white' : 'text-zinc-500 hover:text-white'}`}
              title="Visualização em tabela"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. ABAS DE CATEGORIAS */}
      <div className="border-b border-white/[0.07] overflow-x-auto no-scrollbar flex items-center gap-1">
        {categories.map((catKey) => {
          const isSelected = activeCategoryKey === catKey;
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => {
                setActiveCategoryKey(catKey);
                setActiveRecordKey('');
              }}
              className={`px-3.5 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 -mb-px transition-colors shrink-0 ${
                isSelected
                  ? 'border-[#e10600] text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {getCategoryLabel(catKey)}
            </button>
          );
        })}
      </div>

      {/* 3. LAYOUT PRINCIPAL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lista lateral de indicadores */}
        <div className="lg:col-span-4 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden lg:sticky lg:top-4">
          <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
            <span className="text-xs font-semibold text-white">
              {getCategoryLabel(activeCategoryKey)}
            </span>
            <span className="text-xs text-zinc-500 tabular-nums">
              {recordsKeys.length}
            </span>
          </div>

          <div className="divide-y divide-white/[0.05] max-h-[600px] overflow-y-auto custom-scrollbar">
            {recordsKeys.map((recKey) => {
              const rec = currentCategoryObj[recKey];
              const isSelected = currentRecordKey === recKey;
              const topHolder = rec?.allTime?.list?.[0];

              return (
                <button
                  key={recKey}
                  type="button"
                  onClick={() => setActiveRecordKey(recKey)}
                  className={`w-full text-left px-5 py-3 transition-colors flex items-center justify-between gap-2 group ${
                    isSelected
                      ? 'bg-white/[0.06] text-white'
                      : 'text-zinc-300 hover:bg-white/[0.025]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-xs font-medium truncate ${isSelected ? 'text-white' : 'group-hover:text-white'}`}>
                      {rec.label}
                    </div>
                    {topHolder && (
                      <div className="text-[11px] text-zinc-500 mt-0.5 truncate tabular-nums">
                        {topHolder.name} · {topHolder.val}
                      </div>
                    )}
                  </div>
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-colors ${isSelected ? 'text-[#ff4d47]' : 'text-zinc-600'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Painel de detalhe do recorde selecionado */}
        <div className="lg:col-span-8 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
          {currentRecordObj ? (
            <>
              <div className="px-6 py-5 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-zinc-500">
                    {getCategoryLabel(activeCategoryKey)} · {currentUnitLabel}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-wide mt-0.5 leading-tight">
                    {currentRecordObj.label}
                  </h2>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Filtrar nome..."
                      value={nameFilter}
                      onChange={(e) => setNameFilter(e.target.value)}
                      className="bg-[#050506] border border-white/[0.08] focus:border-white/25 rounded-none pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 w-36 sm:w-44 transition-colors"
                    />
                  </div>

                  <CustomSelect
                    value={activeOnlyFilter}
                    onChange={setActiveOnlyFilter}
                    options={[
                      { value: 'ALL', label: 'Todos' },
                      { value: 'ACTIVE', label: 'Ativos no grid' },
                      { value: 'HISTORIC', label: 'Históricos' },
                    ]}
                  />

                  <button
                    type="button"
                    onClick={() => setSortOrder(sortOrder === 'DESC' ? 'ASC' : 'DESC')}
                    className="px-2.5 py-2 rounded-none bg-[#050506] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors inline-flex items-center gap-1 text-xs font-mono"
                    title="Inverter ordem"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>{sortOrder === 'DESC' ? '↓' : '↑'}</span>
                  </button>
                </div>
              </div>

              {viewMode === 'grid' ? (
                <div className="divide-y divide-white/[0.06]">
                  {processedItems.map((item, idx) => (
                    <button
                      key={item.name + idx}
                      type="button"
                      onClick={() => setSelectedRecordItem({
                        item,
                        meta: {
                          categoryKey: activeCategoryKey,
                          categoryLabel: getCategoryLabel(activeCategoryKey),
                          recordKey: currentRecordKey,
                          recordLabel: currentRecordObj.label,
                          unitLabel: currentUnitLabel,
                          rank: idx + 1,
                        },
                      })}
                      className="w-full text-left px-6 py-4 hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 group"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <span className="w-6 text-xs font-mono text-zinc-500 tabular-nums shrink-0 pt-0.5">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <h3 className="text-sm font-semibold text-white group-hover:text-[#ff4d47] transition-colors">
                              {item.name}
                            </h3>
                            <span className="text-[11px] text-zinc-500">
                              {item.active ? 'Grid atual' : 'Histórico'}
                            </span>
                          </div>
                          {item.note && (
                            <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-md">
                              {item.note}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 tabular-nums">
                        <div className="text-right">
                          <span className="font-mono text-lg font-semibold text-white block leading-none">
                            {formatValue(item.val)}
                          </span>
                          <span className="text-[10px] text-zinc-500 mt-0.5 block">
                            {currentUnitLabel}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-white/[0.07] text-zinc-500 text-[11px] font-medium">
                        <th className="py-3 px-4 w-12 text-center">#</th>
                        <th className="py-3 px-4">Nome</th>
                        <th className="py-3 px-4">Contexto</th>
                        <th className="py-3 px-4 text-right">{currentUnitLabel}</th>
                        <th className="py-3 px-4 w-12"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {processedItems.map((item, idx) => (
                        <tr
                          key={item.name + idx}
                          onClick={() => setSelectedRecordItem({
                            item,
                            meta: {
                              categoryKey: activeCategoryKey,
                              categoryLabel: getCategoryLabel(activeCategoryKey),
                              recordKey: currentRecordKey,
                              recordLabel: currentRecordObj.label,
                              unitLabel: currentUnitLabel,
                              rank: idx + 1,
                            },
                          })}
                          className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                        >
                          <td className="py-3 px-4 text-center font-mono text-zinc-500">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4 font-medium text-white group-hover:text-[#ff4d47] transition-colors">
                            {item.name}
                          </td>
                          <td className="py-3 px-4 text-zinc-400 max-w-xs truncate">
                            {item.note || '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-white">
                            {formatValue(item.val)}
                          </td>
                          <td className="py-3 px-4 text-right text-zinc-600 group-hover:text-white transition-colors">
                            <ChevronRight className="w-4 h-4 inline" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="py-14 text-center text-xs text-zinc-500">
              Nenhum recorde encontrado para a categoria selecionada.
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4. MODAL DE COMPROVAÇÃO DE PRECISÃO CRONOLÓGICA */}
      {/* ======================================================== */}
      {selectedRecordItem && (
        <RecordTraceabilityModal
          isOpen={!!selectedRecordItem}
          onClose={() => setSelectedRecordItem(null)}
          recordItem={selectedRecordItem.item}
          recordMeta={selectedRecordItem.meta}
          section={activeSection}
          onSelectDriverModal={onSelectDriverModal}
          onSelectConstructorModal={onSelectConstructorModal}
        />
      )}
    </div>
  );
}
