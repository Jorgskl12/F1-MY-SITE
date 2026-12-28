// src/components/DataMatrixView.jsx - Tabela Telemetria e Matriz de Dados F1 360º
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getDataMatrixStats } from '../services/f1DataEngine';
import {
  Search,
  SlidersHorizontal,
  ChevronUp,
  ChevronDown,
  Info,
  HelpCircle,
  X,
  Award,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  Flame,
  ArrowUpDown,
  BookOpen,
  Trophy
} from 'lucide-react';
import { SeasonMilestoneSummary } from './SeasonMilestoneSummary';

export const METRIC_GLOSSARY = {
  pos: {
    sigla: 'POS',
    nome: 'Posição no Campeonato',
    categoria: 'Classificação',
    desc: 'Posição oficial do piloto na classificação do Campeonato Mundial de Pilotos da FIA.',
    formula: 'Ordenação decrescente por total de pontos acumulados (desempate por vitórias e melhores resultados).'
  },
  nome: {
    sigla: 'PILOTO',
    nome: 'Piloto & Construtor',
    categoria: 'Identificação',
    desc: 'Nome do piloto, equipe oficial e código FIA de 3 letras.',
    formula: 'Cadastro e registro oficial de pilotos FIA.'
  },
  pnt: {
    sigla: 'PNT',
    nome: 'Pontos Totais',
    categoria: 'Pontuação',
    desc: 'Pontuação total somada pelo piloto na temporada (Corridas Principais, Sprints e Voltas Mais Rápidas).',
    formula: 'Pontos Corrida + Pontos Sprint + Ponto Volta Mais Rápida'
  },
  pntDelta: {
    sigla: 'PNT Δ',
    nome: 'Delta de Pontos',
    categoria: 'Pontuação',
    desc: 'Diferença de pontos em relação ao piloto imediatamente à frente na tabela (ou status de LÍDER).',
    formula: 'Pontos do piloto na posição N-1 menos Pontos do piloto na posição N'
  },
  form: {
    sigla: 'FORM',
    nome: 'Forma Recente (Sparkline)',
    categoria: 'Performance',
    desc: 'Mini-gráfico com as últimas 5 corridas disputadas, ilustrando se o piloto está em ascensão ou queda.',
    formula: 'Sequência cronológica das últimas 5 posições de chegada'
  },
  mira: {
    sigla: 'MIRA',
    nome: 'Miracle Index (Superação)',
    categoria: 'Performance',
    desc: 'Índice proprietário que mede o ganho de posições entre a largada e a bandeirada, bonificado por vitórias e penalizado por abandonos.',
    formula: '(AVG Grid - AVG Corrida) × 1.4 + (Vitórias × 1.5) - (Abandonos × 0.4)'
  },
  gp: {
    sigla: 'GP',
    nome: 'GPs Disputados',
    categoria: 'Participação',
    desc: 'Total de Grandes Prêmios que o piloto participou e largou na temporada.',
    formula: 'Contagem de largadas oficiais confirmadas'
  },
  win: {
    sigla: 'WIN',
    nome: 'Vitórias (P1)',
    categoria: 'Resultados',
    desc: 'Total de triunfos e primeiros lugares conquistados em Corridas Principais.',
    formula: 'Total de chegadas na 1ª colocação'
  },
  pdm: {
    sigla: 'PDM',
    nome: 'Pódios (Top 3)',
    categoria: 'Resultados',
    desc: 'Total de chegadas no pódio oficial (1º, 2º e 3º lugares).',
    formula: 'Soma de chegadas em P1 + P2 + P3'
  },
  fl: {
    sigla: 'FL',
    nome: 'Voltas Mais Rápidas',
    categoria: 'Ritmo',
    desc: 'Total de voltas mais rápidas oficiais homologadas durante a corrida de domingo.',
    formula: 'Melhor volta oficial do GP'
  },
  br: {
    sigla: 'BR',
    nome: 'Melhor Chegada (Best Race)',
    categoria: 'Resultados',
    desc: 'A melhor posição final de chegada conquistada pelo piloto no ano.',
    formula: 'Mínimo da posição de chegada em corrida'
  },
  fin: {
    sigla: 'FIN',
    nome: 'Corridas Completadas',
    categoria: 'Confiabilidade',
    desc: 'Total de corridas em que o piloto viu a bandeira quadriculada sem abandonar.',
    formula: 'GPs Disputados - Abandonos (DNFs)'
  },
  pntF: {
    sigla: 'PNT F',
    nome: 'Chegadas nos Pontos',
    categoria: 'Pontuação',
    desc: 'Quantidade de corridas em que o piloto terminou dentro da zona de pontuação (Top 10).',
    formula: 'Contagem de corridas com Pontuação > 0'
  },
  dnf: {
    sigla: 'DNF',
    nome: 'Abandonos (Did Not Finish)',
    categoria: 'Confiabilidade',
    desc: 'Corridas não finalizadas devido a acidentes, batidas, falhas de motor ou problemas mecânicos.',
    formula: 'Contagem de status DNF no ano'
  },
  avgR: {
    sigla: 'AVG R',
    nome: 'Média de Chegada',
    categoria: 'Ritmo',
    desc: 'Média aritmética da posição de chegada em todas as corridas que disputou.',
    formula: 'Soma das posições de chegada / GPs disputados'
  },
  pp: {
    sigla: 'PP',
    nome: 'Pole Positions',
    categoria: 'Qualificação',
    desc: 'Total de primeiros lugares conquistados na sessão oficial de Treino Classificatório (Q3).',
    formula: 'Contagem de P1 na Qualificação'
  },
  bg: {
    sigla: 'BG',
    nome: 'Melhor Grid (Best Grid)',
    categoria: 'Qualificação',
    desc: 'A melhor posição em que o piloto largou no grid de largada no ano.',
    formula: 'Mínimo da posição de largada no grid'
  },
  avgG: {
    sigla: 'AVG G',
    nome: 'Média de Grid',
    categoria: 'Qualificação',
    desc: 'Posição média em que o piloto alinhou no grid de largada ao longo da temporada.',
    formula: 'Soma das posições do Grid / GPs disputados'
  },
  tbGp: {
    sigla: 'TB GP',
    nome: 'Teammate Battle: Corridas',
    categoria: 'Duelo Interno',
    desc: 'Saldo de vitórias em corrida contra o colega de equipe no mesmo carro (+ = na frente, - = atrás).',
    formula: 'Corridas terminadas à frente do colega - Corridas terminadas atrás'
  },
  tbQ: {
    sigla: 'TB Q',
    nome: 'Teammate Battle: Quali',
    categoria: 'Duelo Interno',
    desc: 'Saldo de treinos classificatórios vencidos contra o companheiro de equipe.',
    formula: 'Qualificações à frente do colega - Qualificações atrás'
  },
  sprintP: {
    sigla: 'SPRINT',
    nome: 'Pontos Sprint',
    categoria: 'Pontuação',
    desc: 'Total de pontos somados exclusivamente nas Corridas Sprint de sábado.',
    formula: 'Soma de pontos nas baterias Sprint'
  },
  pen: {
    sigla: 'PEN',
    nome: 'Penalidades / Incidentes',
    categoria: 'Disciplina',
    desc: 'Pontos acumulados na superlicença FIA e punições aplicadas pelos comissários de prova.',
    formula: 'Contagem de penalidades e incidentes punidos'
  },
  consist: {
    sigla: 'CONSIST',
    nome: 'Índice de Consistência (%)',
    categoria: 'Confiabilidade',
    desc: 'Métrica composta avaliando percentual de corridas concluídas e percentual de chegadas nos pontos.',
    formula: '(Taxa de Conclusão × 50%) + (Taxa de Pontuação × 50%)'
  }
};

export function DataMatrixView({ rows, selectedYear = 2016, onSelectDriver }) {
  const [matrixMode, setMatrixMode] = useState('summary'); // 'summary' (Resumo da Temporada) ou 'telemetry' (Matriz 23 Col)
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState('pos');
  const [sortAsc, setSortAsc] = useState(true);
  const [showGlossary, setShowGlossary] = useState(false);
  const [hoveredHeader, setHoveredHeader] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Obter dados dinamicamente com base no ano selecionado se 'rows' não for passado diretamente
  const rawRows = useMemo(() => {
    if (rows && Array.isArray(rows) && rows.length > 0) return rows;
    const yearToFetch = Number(selectedYear) || 2016;
    return getDataMatrixStats(yearToFetch);
  }, [rows, selectedYear]);

  // Filtragem e ordenação robusta
  const filteredAndSortedRows = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    const list = rawRows.filter((r) => {
      if (!term) return true;
      return (
        (r.nome && r.nome.toLowerCase().includes(term)) ||
        (r.piloto_sigla && r.piloto_sigla.toLowerCase().includes(term)) ||
        (r.equipe && r.equipe.toLowerCase().includes(term))
      );
    });

    list.sort((a, b) => {
      let valA;
      let valB;

      // Mapeamento para garantir ordenação numérica verdadeira
      if (sortField === 'pos') {
        valA = Number(a.pos) || 0;
        valB = Number(b.pos) || 0;
      } else if (sortField === 'pnt') {
        valA = Number(a.pnt) || 0;
        valB = Number(b.pnt) || 0;
      } else if (sortField === 'pntDelta') {
        valA = a.pnt_delta !== undefined ? Number(a.pnt_delta) : 999;
        valB = b.pnt_delta !== undefined ? Number(b.pnt_delta) : 999;
      } else if (sortField === 'mira') {
        valA = Number(a.mira) || 0;
        valB = Number(b.mira) || 0;
      } else if (sortField === 'gp') {
        valA = Number(a.gp) || 0;
        valB = Number(b.gp) || 0;
      } else if (sortField === 'win') {
        valA = Number(a.win) || 0;
        valB = Number(b.win) || 0;
      } else if (sortField === 'pdm') {
        valA = Number(a.pdm) || 0;
        valB = Number(b.pdm) || 0;
      } else if (sortField === 'fl') {
        valA = Number(a.fl) || 0;
        valB = Number(b.fl) || 0;
      } else if (sortField === 'br') {
        valA = parseInt(String(a.br || '99'), 10) || 99;
        valB = parseInt(String(b.br || '99'), 10) || 99;
      } else if (sortField === 'fin') {
        valA = Number(a.fin) || 0;
        valB = Number(b.fin) || 0;
      } else if (sortField === 'pntF') {
        valA = Number(a.pntF ?? a.pnt_f ?? 0);
        valB = Number(b.pntF ?? b.pnt_f ?? 0);
      } else if (sortField === 'dnf') {
        valA = Number(a.dnf) || 0;
        valB = Number(b.dnf) || 0;
      } else if (sortField === 'avgR') {
        valA = Number(a.avgR ?? a.avg_r ?? 99);
        valB = Number(b.avgR ?? b.avg_r ?? 99);
      } else if (sortField === 'pp') {
        valA = Number(a.pp) || 0;
        valB = Number(b.pp) || 0;
      } else if (sortField === 'bg') {
        valA = parseInt(String(a.bg || '99'), 10) || 99;
        valB = parseInt(String(b.bg || '99'), 10) || 99;
      } else if (sortField === 'avgG') {
        valA = Number(a.avgG ?? a.avg_g ?? 99);
        valB = Number(b.avgG ?? b.avg_g ?? 99);
      } else if (sortField === 'tbGp') {
        valA = Number(a.tb_gp ?? a.tbGp ?? 0);
        valB = Number(b.tb_gp ?? b.tbGp ?? 0);
      } else if (sortField === 'tbQ') {
        valA = Number(a.tb_q ?? a.tbQ ?? a.tbG ?? 0);
        valB = Number(b.tb_q ?? b.tbQ ?? b.tbG ?? 0);
      } else if (sortField === 'sprintP') {
        valA = Number(a.sprintP ?? a.spPnt ?? a.sp_pnt ?? 0);
        valB = Number(b.sprintP ?? b.spPnt ?? b.sp_pnt ?? 0);
      } else if (sortField === 'pen') {
        valA = Number(a.pen) || 0;
        valB = Number(b.pen) || 0;
      } else if (sortField === 'consist') {
        valA = Number(a.consist) || 0;
        valB = Number(b.consist) || 0;
      } else {
        valA = a[sortField];
        valB = b[sortField];
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
      }

      return sortAsc ? valA - valB : valB - valA;
    });

    return list;
  }, [rawRows, searchTerm, sortField, sortAsc]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      // Métricas onde maior é melhor iniciam em ordem decrescente
      if (['pnt', 'win', 'pdm', 'fl', 'pp', 'fin', 'pntF', 'mira', 'sprintP', 'consist', 'tbGp', 'tbQ'].includes(field)) {
        setSortAsc(false);
      } else {
        setSortAsc(true);
      }
    }
  };

  const renderSparkline = (form) => {
    if (!form || !Array.isArray(form) || form.length === 0) {
      return <span className="text-zinc-600 text-[10px]">N/A</span>;
    }

    const width = 64;
    const height = 18;

    const cleanForm = form.map((val) => {
      if (typeof val === 'number' && !isNaN(val)) return val;
      const parsed = parseInt(String(val), 10);
      return isNaN(parsed) ? 20 : parsed;
    });

    const maxPos = 22;
    const minPos = 1;

    const points = cleanForm
      .map((pos, idx) => {
        const x = (idx / Math.max(1, cleanForm.length - 1)) * (width - 8) + 4;
        const normalizedY = (pos - minPos) / (maxPos - minPos);
        const y = normalizedY * (height - 6) + 3;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    const lastVal = cleanForm[cleanForm.length - 1];
    const strokeColor = lastVal <= 3 ? '#38bdf8' : lastVal <= 10 ? '#10b981' : '#f43f5e';

    return (
      <div className="flex items-center justify-center gap-1.5" title={`Últimas 5 corridas: ${cleanForm.join(', ')}`}>
        <svg width={width} height={height} className="overflow-visible shrink-0">
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
          {cleanForm.map((pos, idx) => {
            const x = (idx / Math.max(1, cleanForm.length - 1)) * (width - 8) + 4;
            const normalizedY = (pos - minPos) / (maxPos - minPos);
            const y = normalizedY * (height - 6) + 3;
            return (
              <circle
                key={idx}
                cx={x}
                cy={y}
                r="2"
                fill={pos <= 3 ? '#fbbf24' : pos <= 10 ? '#34d399' : '#f87171'}
              />
            );
          })}
        </svg>
      </div>
    );
  };

  // Header interativo com Tooltip
  const renderHeaderCell = (key, label, extraClass = '') => {
    const meta = METRIC_GLOSSARY[key];
    const isSorted = sortField === key;

    return (
      <th
        onClick={() => handleSort(key)}
        onMouseEnter={() => setHoveredHeader(key)}
        onMouseLeave={() => setHoveredHeader(null)}
        className={`relative py-3.5 px-3 text-center cursor-pointer select-none transition-colors border-r border-white/[0.07] group hover:bg-white/[0.08]/70 ${
          isSorted ? 'bg-[#131316] text-white' : 'text-zinc-400'
        } ${extraClass}`}
      >
        <div className="flex items-center justify-center gap-1">
          <span className="font-black tracking-wider text-[11px] group-hover:text-white transition">
            {label}
          </span>
          {isSorted ? (
            sortAsc ? (
              <ChevronUp className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
            )
          ) : (
            <ArrowUpDown className="w-2.5 h-2.5 opacity-0 group-hover:opacity-60 transition" />
          )}
        </div>

        {/* Hover Tooltip flutuante com explicação técnica */}
        {hoveredHeader === key && meta && (
          <div className="absolute z-50 bottom-full mb-2 left-1/2 -translate-x-1/2 w-64 p-3 bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.12] text-left rounded-none pointer-events-none text-xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.07] mb-1.5">
              <span className="font-bold text-white text-xs">{meta.sigla} • {meta.nome}</span>
              <span className="px-1.5 py-0.5 rounded-none text-[9px] font-bold bg-white/[0.05] text-zinc-200 border border-white/[0.1]">
                {meta.categoria}
              </span>
            </div>
            <p className="text-zinc-300 text-[11px] leading-relaxed mb-1.5">{meta.desc}</p>
            <div className="text-[10px] text-zinc-400 bg-[#050506]/70 p-1.5 rounded-none border border-white/[0.07]">
              <span className="font-semibold text-zinc-300">Cálculo: </span>
              {meta.formula}
            </div>
          </div>
        )}
      </th>
    );
  };

  const categories = ['ALL', 'Classificação', 'Pontuação', 'Performance', 'Resultados', 'Ritmo', 'Qualificação', 'Duelo Interno', 'Confiabilidade', 'Disciplina'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* SELETOR DE ABAS DA MATRIZ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-6 overflow-x-auto">
          <button
            onClick={() => setMatrixMode('summary')}
            className={`relative pb-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              matrixMode === 'summary' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Resumo por GP
            {matrixMode === 'summary' && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
            )}
          </button>

          <button
            onClick={() => setMatrixMode('telemetry')}
            className={`relative pb-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              matrixMode === 'telemetry' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Matriz completa (23 colunas)
            {matrixMode === 'telemetry' && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#e10600] rounded-none" />
            )}
          </button>
        </div>

        <span className="text-xs text-zinc-500 font-mono tabular-nums pb-3 hidden sm:inline">
          Temporada {selectedYear}
        </span>
      </div>

      {matrixMode === 'summary' ? (
        <SeasonMilestoneSummary
          selectedYear={selectedYear}
          onSelectDriver={onSelectDriver}
        />
      ) : (
        <div className="space-y-4">
          {/* Top Bar: Search & Glossary Toggle */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-white uppercase tracking-tight">
                Matriz de Dados · 23 Métricas
              </h2>
              <p className="text-xs text-zinc-500">
                Desempenho, ritmo, consistência e duelos internos da temporada {selectedYear}.
              </p>
            </div>

        <div className="flex items-center gap-2.5">
          {/* Search Bar */}
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar piloto ou equipe..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-transparent border-b border-white/[0.14] focus:border-white/25 rounded-none text-xs text-white placeholder-zinc-600 focus:outline-none transition-colors"
            />
          </div>

          <button
            onClick={() => setShowGlossary(!showGlossary)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-medium transition-colors border cursor-pointer shrink-0 ${
              showGlossary
                ? 'bg-white/[0.09] text-white border-white/[0.16]'
                : 'bg-[#0c0c0e] text-zinc-400 border-white/[0.08] hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{showGlossary ? 'Fechar glossário' : 'Glossário'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Glossary of All 23 Acronyms */}
      <AnimatePresence>
        {showGlossary && (
          <motion.div
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="p-5 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="font-semibold text-white text-sm">Glossário das 23 siglas</h3>
              <button
                onClick={() => setShowGlossary(false)}
                className="p-1 rounded-none text-zinc-500 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-3 border-b border-white/[0.06] pb-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`text-xs transition-colors cursor-pointer ${
                    categoryFilter === cat ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {cat === 'ALL' ? 'Todas' : cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-4 max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
              {Object.entries(METRIC_GLOSSARY)
                .filter(([_, meta]) => categoryFilter === 'ALL' || meta.categoria === categoryFilter)
                .map(([key, meta]) => (
                  <div key={key} className="pb-3 border-b border-white/[0.05] space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-white">{meta.sigla}</span>
                      <span className="text-[10px] text-zinc-500">{meta.categoria}</span>
                    </div>
                    <div className="font-medium text-zinc-200 text-xs">{meta.nome}</div>
                    <p className="text-[11px] text-zinc-500 leading-snug">{meta.desc}</p>
                    <p className="text-[10px] text-zinc-600 font-mono">{meta.formula}</p>
                  </div>
                ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Table Container */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse font-mono text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-white/[0.07] bg-[#0c0c0e] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                {renderHeaderCell('pos', 'POS', 'sticky left-0 z-20 bg-[#0c0c0e] w-12')}
                {renderHeaderCell('nome', 'PILOTO & EQUIPE', 'sticky left-12 z-20 bg-[#0c0c0e] min-w-[200px]')}
                {renderHeaderCell('pnt', 'PNT', 'text-white font-semibold')}
                {renderHeaderCell('pntDelta', 'PNT Δ')}
                <th className="py-3 px-3 text-center border-r border-white/[0.06] text-zinc-500 font-medium text-[11px]">FORM</th>
                {renderHeaderCell('mira', 'MIRA')}
                {renderHeaderCell('gp', 'GP')}
                {renderHeaderCell('win', 'WIN')}
                {renderHeaderCell('pdm', 'PDM')}
                {renderHeaderCell('fl', 'FL')}
                {renderHeaderCell('br', 'BR')}
                {renderHeaderCell('fin', 'FIN')}
                {renderHeaderCell('pntF', 'PNT F')}
                {renderHeaderCell('dnf', 'DNF')}
                {renderHeaderCell('avgR', 'AVG R')}
                {renderHeaderCell('pp', 'PP')}
                {renderHeaderCell('bg', 'BG')}
                {renderHeaderCell('avgG', 'AVG G')}
                {renderHeaderCell('tbGp', 'TB GP')}
                {renderHeaderCell('tbQ', 'TB Q')}
                {renderHeaderCell('sprintP', 'SPRINT')}
                {renderHeaderCell('pen', 'PEN')}
                {renderHeaderCell('consist', 'CONSIST')}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredAndSortedRows.length === 0 ? (
                <tr>
                  <td colSpan={23} className="py-12 text-center text-zinc-500 font-sans">
                    {searchTerm ? (
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-zinc-400">Nenhum piloto corresponde à busca "{searchTerm}".</p>
                        <button
                          onClick={() => setSearchTerm('')}
                          className="px-3 py-1 bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 rounded-none text-xs transition"
                        >
                          Limpar busca
                        </button>
                      </div>
                    ) : (
                      "Nenhum piloto disponível para esta temporada."
                    )}
                  </td>
                </tr>
              ) : (
                filteredAndSortedRows.map((row, rowIdx) => {
                  const isLeader = row.pos === 1;
                  const deltaStr =
                    row.pos === 1 || row.pntDelta === 'LÍDER'
                      ? 'LÍDER'
                      : typeof row.pntDelta === 'number'
                      ? row.pntDelta > 0
                        ? `+${row.pntDelta}`
                        : `${row.pntDelta}`
                      : row.pntDelta || '-';

                  const tbGpNum = Number(row.tb_gp ?? row.tbGp ?? 0);
                  const tbQNum = Number(row.tb_q ?? row.tbQ ?? row.tbG ?? 0);
                  const consistVal = row.consist !== undefined ? Number(row.consist).toFixed(1) : '—';
                  const sprintPts = row.sprintP ?? row.spPnt ?? row.sp_pnt ?? 0;
                  const penVal = row.pen !== undefined ? row.pen : 0;

                  return (
                    <tr
                      key={row.piloto_sigla || rowIdx}
                      onClick={() => onSelectDriver && onSelectDriver(row.piloto_sigla)}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      {/* Fixed POS Column */}
                      <td className="sticky left-0 z-10 bg-[#0c0c0e] group-hover:bg-[#131316] py-3 px-3 text-center font-mono tabular-nums border-r border-white/[0.05]">
                        <span className={row.pos === 1 ? 'text-white font-bold' : 'text-zinc-400'}>
                          {row.pos}
                        </span>
                      </td>

                      {/* Fixed Driver & Team Column */}
                      <td className="sticky left-12 z-10 bg-[#0c0c0e] group-hover:bg-[#131316] py-3 px-4 border-r border-white/[0.05]">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-1 h-6 rounded-none shrink-0"
                            style={{ backgroundColor: row.corEquipe || '#475569' }}
                          />
                          <div>
                            <div className="font-semibold text-white">{row.nome}</div>
                            <div className="text-[10px] text-zinc-500 font-sans">
                              {row.equipe} · <span className="font-mono">{row.piloto_sigla}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-bold text-white border-r border-white/[0.05] tabular-nums">{row.pnt}</td>
                      <td className="py-3 px-3 text-center text-zinc-400 border-r border-white/[0.05] tabular-nums">{deltaStr}</td>
                      <td className="py-3 px-3 text-center border-r border-white/[0.05]">{renderSparkline(row.recentForm || row.form)}</td>
                      <td className="py-3 px-3 text-center text-zinc-300 border-r border-white/[0.05] tabular-nums">{row.mira > 0 ? `+${row.mira}` : row.mira}</td>
                      <td className="py-3 px-2 text-center text-zinc-400 border-r border-white/[0.05] tabular-nums">{row.gp}</td>
                      <td className={`py-3 px-2 text-center border-r border-white/[0.05] tabular-nums ${row.win > 0 ? 'text-white font-semibold' : 'text-zinc-600'}`}>{row.win}</td>
                      <td className={`py-3 px-2 text-center border-r border-white/[0.05] tabular-nums ${row.pdm > 0 ? 'text-zinc-200' : 'text-zinc-600'}`}>{row.pdm}</td>
                      <td className={`py-3 px-2 text-center border-r border-white/[0.05] tabular-nums ${row.fl > 0 ? 'text-zinc-200' : 'text-zinc-600'}`}>{row.fl}</td>
                      <td className="py-3 px-2 text-center text-zinc-400 border-r border-white/[0.05] tabular-nums">{row.br}</td>
                      <td className="py-3 px-2 text-center text-zinc-300 border-r border-white/[0.05] tabular-nums">{row.fin}</td>
                      <td className="py-3 px-2 text-center text-zinc-300 border-r border-white/[0.05] tabular-nums">{row.pntF ?? row.pnt_f ?? 0}</td>
                      <td className={`py-3 px-2 text-center border-r border-white/[0.05] tabular-nums ${row.dnf > 0 ? 'text-rose-400' : 'text-zinc-600'}`}>{row.dnf}</td>
                      <td className="py-3 px-3 text-center text-zinc-400 border-r border-white/[0.05] tabular-nums">P{row.avgR ?? row.avg_r}</td>
                      <td className={`py-3 px-2 text-center border-r border-white/[0.05] tabular-nums ${row.pp > 0 ? 'text-white font-semibold' : 'text-zinc-600'}`}>{row.pp}</td>
                      <td className="py-3 px-2 text-center text-zinc-400 border-r border-white/[0.05] tabular-nums">{row.bg}</td>
                      <td className="py-3 px-3 text-center text-zinc-400 border-r border-white/[0.05] tabular-nums">P{row.avgG ?? row.avg_g}</td>
                      <td className={`py-3 px-3 text-center border-r border-white/[0.05] tabular-nums ${tbGpNum > 0 ? 'text-zinc-200' : tbGpNum < 0 ? 'text-rose-400/80' : 'text-zinc-600'}`}>{tbGpNum > 0 ? `+${tbGpNum}` : tbGpNum}</td>
                      <td className={`py-3 px-3 text-center border-r border-white/[0.05] tabular-nums ${tbQNum > 0 ? 'text-zinc-200' : tbQNum < 0 ? 'text-rose-400/80' : 'text-zinc-600'}`}>{tbQNum > 0 ? `+${tbQNum}` : tbQNum}</td>
                      <td className="py-3 px-3 text-center text-zinc-300 border-r border-white/[0.05] tabular-nums">{sprintPts > 0 ? sprintPts : '—'}</td>
                      <td className={`py-3 px-2 text-center border-r border-white/[0.05] tabular-nums ${penVal > 0 ? 'text-zinc-200' : 'text-zinc-600'}`}>{penVal}</td>
                      <td className="py-3 px-3 text-center text-zinc-200 font-semibold tabular-nums">{consistVal}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info bar */}
        <div className="p-3 bg-[#050506] border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-500 gap-2">
          <div>
            Mostrando <span className="text-white font-bold">{filteredAndSortedRows.length}</span> de{' '}
            <span className="text-white font-bold">{rawRows.length}</span> pilotos registrados
          </div>
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-zinc-400" />
            <span>Passe o mouse no título de qualquer coluna para ver a definição técnica e a fórmula</span>
          </div>
        </div>
      </div>
        </div>
      )}
    </motion.div>
  );
}

export default DataMatrixView;
