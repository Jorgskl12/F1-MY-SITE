// src/components/TikTokStudioView.jsx - Split Studio Noir & TikTok Poster Generator
import React, { useState, useRef, useEffect, useMemo } from 'react';
import html2canvas from 'html2canvas';
import {
  Download,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trophy,
  Check,
  Smartphone,
  Camera,
  Crown,
  Medal,
  Flame,
  Grid,
  Columns,
  Sparkles,
  Layout,
  Sliders,
  Upload,
  Trash2,
  Move,
  Maximize2,
  ZoomIn,
} from 'lucide-react';
import {
  getDriverSeasonStats,
  getConstructorSeasonStats,
  getSeasonData,
  getAvailableYears,
  isSeasonComplete,
} from '../services/f1DataEngine';
import {
  DRIVER_PORTRAITS,
  getRaceFlagCode,
  formatOrdinal,
  getCoronationData,
  getShortTrackName,
} from '../services/posterAssets';
import { TeamLogo } from './TeamLogo';
import { CustomSelect } from './CustomControls';

export function TikTokStudioView({
  selectedYear: initialYear = 2016,
  initialDriverId = null,
  initialConstructorName = null,
  onNavigateTab,
}) {
  const availableYears = useMemo(() => getAvailableYears(), []);
  const [year, setYear] = useState(initialYear);
  const [mode, setMode] = useState(initialConstructorName ? 'WCC' : 'WDC'); // 'WDC' | 'WCC'
  const [currentIndex, setCurrentIndex] = useState(0);

  // Layout & Aesthetic Preferences
  const [layoutStyle, setLayoutStyle] = useState('split'); // 'split' | 'overlay'
  const [raceFilter, setRaceFilter] = useState('all'); // 'all' | 'completed'
  const [posDensity, setPosDensity] = useState('tight'); // 'tight' (#GP + Flag + Pos colados) | 'full' (#GP + Flag + Track + Pos)
  const [itemScale, setItemScale] = useState('large'); // 'normal' | 'large' (large numbers and flags!)
  const [cardPosition, setCardPosition] = useState('bottom-right'); // 'bottom-right' | 'bottom-left' | 'banner' | 'hidden'
  const [aspectRatio, setAspectRatio] = useState('9:16'); // '9:16' | '4:5' | '1:1'
  const [previewZoom, setPreviewZoom] = useState(0.85);

  // Photo Manipulation & Drag-and-Drop
  const [customPhotoUrl, setCustomPhotoUrl] = useState(null);
  const [imgScale, setImgScale] = useState(1);
  const [imgOffset, setImgOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isDragHover, setIsDragHover] = useState(false);

  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const posterRef = useRef(null);
  const fileInputRef = useRef(null);

  // Data fetching
  const seasonData = useMemo(() => getSeasonData(year), [year]);
  const driverStats = useMemo(() => getDriverSeasonStats(year), [year]);
  const constructorStats = useMemo(() => getConstructorSeasonStats(year), [year]);
  const coronationInfo = useMemo(() => getCoronationData(year), [year]);

  // Sorted items list
  const currentPool = useMemo(() => {
    return mode === 'WDC' ? driverStats : constructorStats;
  }, [mode, driverStats, constructorStats]);

  // Initial selection hook
  useEffect(() => {
    if (initialDriverId && mode === 'WDC') {
      const idx = driverStats.findIndex((d) => d.sigla === initialDriverId);
      if (idx !== -1) setCurrentIndex(idx);
    } else if (initialConstructorName && mode === 'WCC') {
      const idx = constructorStats.findIndex(
        (c) => c.nome.toLowerCase() === initialConstructorName.toLowerCase()
      );
      if (idx !== -1) setCurrentIndex(idx);
    }
  }, [initialDriverId, initialConstructorName, driverStats, constructorStats, mode]);

  // Reset photo zoom/pan when item changes
  useEffect(() => {
    setCustomPhotoUrl(null);
    setImgScale(1);
    setImgOffset({ x: 0, y: 0 });
  }, [currentIndex, mode, year]);

  const currentItem = currentPool[currentIndex] || currentPool[0];
  const rankNumber = currentIndex + 1;
  const isComplete = useMemo(() => isSeasonComplete(year), [year]);
  const completedRacesCount = useMemo(() => {
    return seasonData?.races?.filter((r) => r.results && r.results.race && r.results.race.grid?.length > 0)?.length || 0;
  }, [seasonData]);
  const totalRacesCount = seasonData?.races?.length || 0;

  // Points Gap calculations
  const leaderItem = currentPool[0];
  const leaderPts = leaderItem?.pontos || 0;
  const currentPts = currentItem?.pontos || 0;
  const gapToLeader = currentIndex === 0 ? 0 : Math.round(leaderPts - currentPts);
  const prevItem = currentIndex > 0 ? currentPool[currentIndex - 1] : null;
  const gapToPrev = prevItem ? Math.round(prevItem.pontos - currentPts) : 0;
  const p2Pts = currentPool[1]?.pontos || 0;
  const leaderAdvantage = Math.round(leaderPts - p2Pts);

  // Champion logic: only declare champion if season is completed/clinched!
  // In 2016, 22 of 38 races are completed -> season in progress -> leader is provisional, not champion!
  // In 2015, Hamilton clinched at Las Vegas (GP #35)!
  const isChampion = isComplete && rankNumber === 1;
  const isViceChampion = isComplete && rankNumber === 2;
  const isLeader = !isComplete && rankNumber === 1;
  const isViceLeader = !isComplete && rankNumber === 2;

  // Coronation GP identification (only valid for true champions)
  const isCoronationGP = (raceId) => {
    if (!isChampion || !coronationInfo || !coronationInfo.isComplete) return false;
    if (mode === 'WDC') {
      return raceId === coronationInfo.driverCoronationRaceId;
    } else {
      return raceId === coronationInfo.teamCoronationRaceId;
    }
  };

  const coronationRound = mode === 'WDC' ? coronationInfo?.driverCoronationRound : coronationInfo?.teamCoronationRound;
  const coronationTrack = mode === 'WDC' ? coronationInfo?.driverCoronationTrack : coronationInfo?.teamCoronationTrack;

  // Navigation handlers
  const handleStep = (direction) => {
    if (!currentPool.length) return;
    const nextIdx = (currentIndex + direction + currentPool.length) % currentPool.length;
    setCurrentIndex(nextIdx);
  };

  // Process dropped or selected image file
  const processImageFile = (file) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomPhotoUrl(event.target?.result);
        setImgScale(1.05);
        setImgOffset({ x: 0, y: 0 });
      };
      reader.readAsDataURL(file);
    }
  };

  // Image upload handler via file picker
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragHover(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragHover(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragHover(false);

    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      processImageFile(files[0]);
    } else {
      // Fallback for dragged image URLs
      const uri = e.dataTransfer?.getData('text/uri-list') || e.dataTransfer?.getData('text/plain');
      if (uri && (uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('data:image/'))) {
        setCustomPhotoUrl(uri);
        setImgScale(1.05);
        setImgOffset({ x: 0, y: 0 });
      }
    }
  };

  // Drag pan handlers for moving the image
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - imgOffset.x, y: e.clientY - imgOffset.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setImgOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Mobile touch pan support
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - imgOffset.x,
        y: e.touches[0].clientY - imgOffset.y,
      });
    }
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    setImgOffset({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    });
  };

  // High-Resolution Export
  const handleGeneratePoster = async () => {
    if (!posterRef.current || isExporting) return;
    setIsExporting(true);
    setDownloadSuccess(false);

    try {
      const canvas = await html2canvas(posterRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#000000',
        logging: false,
      });

      const fileName = `F1_${mode}_${year}_${
        mode === 'WDC' ? currentItem?.sigla || 'DRIVER' : currentItem?.nome?.replace(/\s+/g, '_') || 'TEAM'
      }_TIKTOK_${layoutStyle}_${aspectRatio.replace(':', '_')}.png`;

      const link = document.createElement('a');
      link.download = fileName;
      link.href = canvas.toDataURL('image/png');
      link.click();

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err) {
      console.error('Falha ao exportar poster:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Driver Visual Metadata
  const driverVisual = useMemo(() => {
    if (mode !== 'WDC' || !currentItem) return null;
    return DRIVER_PORTRAITS[currentItem.sigla] || {
      sigla: currentItem.sigla,
      nome: currentItem.nome,
      numero: currentItem.numero || '01',
      pais: currentItem.pais || 'F1',
      paisCode: (currentItem.pais || 'un').toLowerCase().slice(0, 2),
      team: currentItem.equipe,
      teamLogo: '/logos/mer.svg',
      teamColor: currentItem.corEquipe || '#00D2BE',
      accentColor: '#FFFFFF',
      portraitUrl: null,
    };
  }, [mode, currentItem]);

  // Race results list with full GP names, exact round numbers, and coronation marker
  const raceResults = useMemo(() => {
    if (!seasonData?.races || !currentItem) return [];

    const sortedRaces = [...seasonData.races].sort((a, b) => a.id - b.id);

    return sortedRaces.map((race, index) => {
      const roundNum = index + 1;
      const roundStr = String(roundNum).padStart(2, '0');
      const flagCode = getRaceFlagCode(year, race.id, race.circuito || race.gp_nome);
      const shortTrack = getShortTrackName(race.circuito, race.gp_nome);
      const isCoronation = isCoronationGP(race.id);

      let posDisplay = '-';
      let posType = 'future';

      if (race.results?.race) {
        if (mode === 'WDC') {
          const item = race.results.race.grid?.find((x) => x.piloto_sigla === currentItem.sigla);
          if (item) {
            if (item.tempo === 'DNF' || item.pos === 'DNF') {
              posDisplay = 'DNF';
              posType = 'dnf';
            } else if (typeof item.pos === 'number') {
              posDisplay = formatOrdinal(item.pos).toLowerCase();
              if (item.pos === 1) posType = 'gold';
              else if (item.pos === 2) posType = 'silver';
              else if (item.pos === 3) posType = 'bronze';
              else if (item.pos <= 10) posType = 'points';
              else posType = 'standard';
            }
          } else {
            posDisplay = 'DNS';
            posType = 'dnf';
          }
        } else {
          // Team Mode
          const teamDrivers = Object.keys(seasonData.pilotos).filter(
            (sig) => seasonData.pilotos[sig].equipe_sigla === currentItem.id || seasonData.pilotos[sig].equipe_sigla === currentItem.nome
          );
          const tRes = race.results.race.grid?.filter((r) => teamDrivers.includes(r.piloto_sigla)) || [];
          const validNums = tRes.map((r) => (r.tempo === 'DNF' || r.pos === 'DNF' ? 999 : r.pos));
          const bestPos = validNums.length ? Math.min(...validNums) : 999;

          if (bestPos === 999) {
            posDisplay = 'DNF';
            posType = 'dnf';
          } else if (typeof bestPos === 'number') {
            posDisplay = formatOrdinal(bestPos).toLowerCase();
            if (bestPos === 1) posType = 'gold';
            else if (bestPos === 2) posType = 'silver';
            else if (bestPos === 3) posType = 'bronze';
            else if (bestPos <= 10) posType = 'points';
            else posType = 'standard';
          }
        }
      }

      return {
        id: race.id,
        roundNum,
        roundStr,
        gp: race.gp_nome,
        shortTrack,
        flagCode,
        posDisplay,
        posType,
        isCoronation,
        isSprint: race.is_sprint,
      };
    });
  }, [seasonData, currentItem, mode, year, isChampion]);

  // Dynamic race results filter: completed only or full calendar
  const displayRaces = useMemo(() => {
    if (raceFilter === 'completed') {
      const completed = raceResults.filter(r => r.posType !== 'future');
      return completed.length > 0 ? completed : raceResults.slice(0, 10);
    }
    return raceResults;
  }, [raceResults, raceFilter]);

  // Split into columns dynamically
  const numColumns = layoutStyle === 'split' 
    ? (displayRaces.length <= 8 ? 1 : 2)
    : (aspectRatio === '9:16' ? (displayRaces.length <= 12 ? 2 : 3) : 4);
  const racesPerCol = Math.ceil(displayRaces.length / numColumns);
  const columns = useMemo(() => {
    const cols = [];
    for (let i = 0; i < numColumns; i++) {
      cols.push(displayRaces.slice(i * racesPerCol, (i + 1) * racesPerCol));
    }
    return cols;
  }, [displayRaces, numColumns, racesPerCol]);

  // Canvas Dimensions
  const canvasWidth = aspectRatio === '9:16' ? 540 : aspectRatio === '4:5' ? 600 : 640;
  const canvasHeight = aspectRatio === '9:16' ? 960 : aspectRatio === '4:5' ? 750 : 640;

  // Split Panel Widths: Wider left side to give ample space for big flags and bold numbers!
  const splitLeftWidth = aspectRatio === '9:16' ? 285 : aspectRatio === '4:5' ? 295 : 310;
  const splitRightWidth = canvasWidth - splitLeftWidth;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      {/* Top Header Card */}
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-none bg-[#e10600] text-white text-xs font-black font-mono tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" /> APEX TIKTOK STUDIO · SPLIT NOIR
              </span>
              <span className="px-2.5 py-0.5 rounded-none bg-white/[0.06] text-zinc-300 text-xs font-mono">
                {layoutStyle === 'split' ? 'SPLIT LADO A LADO' : 'SOBREPOSTO'}
              </span>
              <span className="px-2.5 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] text-xs font-mono font-bold">
                {seasonData?.races?.length || 0} GPS · BANDEIRAS & NÚMEROS AMPLIADOS
              </span>
              {isChampion ? (
                <span className="px-3 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] text-xs font-mono font-bold flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-amber-400" /> CAMPEÃO MUNDIAL {year} · TÍTULO EM LAS VEGAS (GP #35)
                </span>
              ) : isLeader ? (
                <span className="px-3 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] text-xs font-mono font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" /> LÍDER PROVISÓRIO {year} ({completedRacesCount}/{totalRacesCount} GPS · TÍTULO EM ABERTO)
                </span>
              ) : null}
            </div>

            <h1 className="font-display uppercase text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-tight">
              Gerador de Pôsteres para TikTok & Stories
            </h1>

            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Design split moderno: resultados e posições colados com bandeiras e números em alta definição. Drag & Drop de imagens ativado. Card de pontos compacto com cálculo de <strong>Points Gap</strong> em tempo real.
            </p>
          </div>

          {/* Quick Stats & Points Gap Pill */}
          <div className="bg-[#050506]/90 border border-white/[0.07] rounded-none p-4 flex items-center gap-6 shrink-0 font-mono text-xs">
            <div>
              <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">MUNDIAL {year}</span>
              <span className={`text-xl font-black ${isChampion ? 'text-amber-400' : isLeader ? 'text-sky-400' : 'text-white'}`}>
                {isLeader ? '1º LÍDER' : formatOrdinal(rankNumber)} {mode === 'WDC' ? 'WDC' : 'WCC'}
              </span>
              {/* Points Gap indicator */}
              <span className="block text-[11px] font-bold mt-0.5">
                {currentIndex === 0 ? (
                  <span className="text-emerald-400">+{leaderAdvantage} pts (sobre P2)</span>
                ) : (
                  <span className="text-rose-400">-{gapToLeader} pts (do líder)</span>
                )}
              </span>
            </div>
            <div className="border-l border-white/[0.07] pl-6">
              <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">TOTAL PONTOS</span>
              <span className="text-xl font-black text-white">
                {Math.round(currentItem?.pontos || 0)} <span className="text-xs text-red-500">PTS</span>
              </span>
              <span className="block text-[10px] text-zinc-400 mt-0.5">
                {currentItem?.vitorias || 0} vitórias • {currentItem?.podiums || 0} pódios
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Toolbar */}
      <div className="bg-[#0c0c0e]/95 border border-white/[0.07] rounded-none p-4 flex flex-wrap items-center justify-between gap-4 sticky top-16 z-30">
        {/* Navigation & Selector */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Year Select */}
          <div className="w-36">
            <CustomSelect
              value={year}
              onChange={(val) => setYear(Number(val))}
              options={availableYears.map((y) => ({ value: y, label: `S${y - 2000} (${y})` }))}
            />
          </div>

          {/* Mode Switcher */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => {
                setMode('WDC');
                setCurrentIndex(0);
              }}
              className={`px-3 py-1.5 rounded-none transition ${
                mode === 'WDC'
                  ? 'bg-[#e10600] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              PILOTOS (WDC)
            </button>
            <button
              onClick={() => {
                setMode('WCC');
                setCurrentIndex(0);
              }}
              className={`px-3 py-1.5 rounded-none transition ${
                mode === 'WCC'
                  ? 'bg-[#e10600] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              EQUIPES (WCC)
            </button>
          </div>

          {/* Prev / Next Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleStep(-1)}
              className="p-2 rounded-none bg-[#050506] hover:bg-white/[0.08] border border-white/[0.07] text-zinc-300 hover:text-white transition"
              title="Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="font-mono text-xs font-bold text-zinc-300 px-2">
              {currentIndex + 1} / {currentPool.length}
            </span>

            <button
              onClick={() => handleStep(1)}
              className="p-2 rounded-none bg-[#050506] hover:bg-white/[0.08] border border-white/[0.07] text-zinc-300 hover:text-white transition"
              title="Próximo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Select by Name */}
          <div className="w-48 sm:w-56">
            <CustomSelect
              value={currentIndex}
              onChange={(val) => setCurrentIndex(Number(val))}
              options={currentPool.map((item, idx) => ({
                value: idx,
                label: `${formatOrdinal(idx + 1)} · ${item.nome.toUpperCase()}`,
              }))}
            />
          </div>
        </div>

        {/* Layout & Format Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Layout Style Toggle (Split vs Overlay) */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => setLayoutStyle('split')}
              className={`px-3 py-1.5 rounded-none transition flex items-center gap-1.5 ${
                layoutStyle === 'split'
                  ? 'bg-[#e10600] text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
              title="Resultados à esquerda e foto inteira à direita (estilo moderno do site)"
            >
              <Columns className="w-3.5 h-3.5" /> Lado a Lado
            </button>
            <button
              onClick={() => setLayoutStyle('overlay')}
              className={`px-3 py-1.5 rounded-none transition flex items-center gap-1.5 ${
                layoutStyle === 'overlay'
                  ? 'bg-[#e10600] text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
              title="Foto de fundo com sobreposição"
            >
              <Layout className="w-3.5 h-3.5" /> Sobreposto
            </button>
          </div>

          {/* Filtro de GPs: Concluídos vs Todos */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => setRaceFilter('all')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                raceFilter === 'all' ? 'bg-[#e10600] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
              title="Exibir todos os GPs da temporada"
            >
              Todos ({totalRacesCount})
            </button>
            <button
              onClick={() => setRaceFilter('completed')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                raceFilter === 'completed' ? 'bg-[#e10600] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
              title="Exibir apenas GPs já disputados com destaque grande"
            >
              Concluídos ({completedRacesCount})
            </button>
          </div>

          {/* Vão do Piloto & Bandeira */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => setPosDensity('tight')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                posDensity === 'tight' ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:text-white'
              }`}
              title="Posição colada à bandeira sem vão exagerado"
            >
              Colado
            </button>
            <button
              onClick={() => setPosDensity('full')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                posDensity === 'full' ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:text-white'
              }`}
              title="Incluir sigla da pista"
            >
              Com Pista
            </button>
          </div>

          {/* Tamanho das Bandeiras & Números */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => setItemScale('normal')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                itemScale === 'normal' ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:text-white'
              }`}
              title="Tamanho padrão de bandeiras e números"
            >
              Normal
            </button>
            <button
              onClick={() => setItemScale('large')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                itemScale === 'large' ? 'bg-[#e10600] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
              title="Bandeiras e números grandes e ultra nítidos"
            >
              Ampliado
            </button>
          </div>

          {/* Posição do Card de Pontos */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => setCardPosition('bottom-right')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                cardPosition === 'bottom-right' ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:text-white'
              }`}
              title="Card compacto no canto inferior direito"
            >
              Card Direita
            </button>
            <button
              onClick={() => setCardPosition('bottom-left')}
              className={`px-2.5 py-1.5 rounded-none transition ${
                cardPosition === 'bottom-left' ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:text-white'
              }`}
              title="Card compacto no canto inferior esquerdo da foto"
            >
              Card Esquerda
            </button>
            <button
              onClick={() => setCardPosition('hidden')}
              className={`px-2 py-1.5 rounded-none transition ${
                cardPosition === 'hidden' ? 'bg-white/[0.06] text-white' : 'text-zinc-400 hover:text-white'
              }`}
              title="Ocultar card flutuante para ver a foto 100% limpa"
            >
              Sem Card
            </button>
          </div>

          {/* Format Switcher */}
          <div className="flex bg-[#050506] p-1 rounded-none border border-white/[0.07] text-xs font-mono font-bold">
            <button
              onClick={() => setAspectRatio('9:16')}
              className={`px-3 py-1.5 rounded-none transition ${
                aspectRatio === '9:16' ? 'bg-white/[0.06] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              9:16
            </button>
            <button
              onClick={() => setAspectRatio('4:5')}
              className={`px-3 py-1.5 rounded-none transition ${
                aspectRatio === '4:5' ? 'bg-white/[0.06] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              4:5
            </button>
            <button
              onClick={() => setAspectRatio('1:1')}
              className={`px-3 py-1.5 rounded-none transition ${
                aspectRatio === '1:1' ? 'bg-white/[0.06] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              1:1
            </button>
          </div>

          {/* Download Action */}
          <button
            onClick={handleGeneratePoster}
            disabled={isExporting}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-none text-xs font-black font-mono tracking-wider transition  ${
              downloadSuccess
                ? 'bg-[#e10600] text-white '
                : 'bg-white hover:bg-slate-200 text-black shadow-white/20'
            }`}
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
                <span>RENDERIZANDO...</span>
              </>
            ) : downloadSuccess ? (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>BAIXADO COM SUCESSO!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-black" />
                <span>BAIXAR POSTER</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Studio Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Drag & Drop Dropzone, Photo Controls & Points Gap Dossier */}
        <div className="lg:col-span-4 space-y-4">
          {/* DRAG & DROP PHOTO UPLOAD ZONE */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative bg-white/[0.015] border-2 border-dashed rounded-none p-5 text-center transition-all cursor-pointer ${
              isDragHover
                ? 'border-white/30 bg-white/[0.05] scale-[1.01]'
                : 'border-white/[0.08] hover:border-white/[0.16]'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              accept="image/*"
              className="hidden"
            />
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-none bg-[#050506] border border-white/[0.07] flex items-center justify-center text-amber-400">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <span className="font-mono text-xs font-bold text-white block uppercase">
                  Arraste & Solte uma imagem aqui
                </span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  ou clique para selecionar do computador
                </span>
              </div>

              {customPhotoUrl && (
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/[0.07] w-full justify-center">
                  <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1">
                    <Check className="w-3 h-3" /> Foto Personalizada Ativa
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCustomPhotoUrl(null);
                      setImgScale(1);
                      setImgOffset({ x: 0, y: 0 });
                    }}
                    className="p-1 px-2 rounded-none bg-rose-950/80 hover:bg-rose-900 border border-rose-800/60 text-rose-300 text-[10px] font-mono flex items-center gap-1 transition"
                    title="Restaurar avatar original"
                  >
                    <Trash2 className="w-3 h-3" /> Restaurar Padrão
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Photo Adjustment Slider & Enquadramento */}
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono flex items-center justify-between">
              <span>Zoom da Foto no Pôster</span>
              <span className="text-white font-mono">{Math.round(imgScale * 100)}%</span>
            </h3>

            <input
              type="range"
              min="0.6"
              max="3.0"
              step="0.05"
              value={imgScale}
              onChange={(e) => setImgScale(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-[#050506] rounded-none appearance-none cursor-pointer accent-red-500"
            />
            <p className="text-[11px] text-zinc-400 font-mono leading-relaxed flex items-center gap-1.5">
              <Move className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Clique e arraste diretamente na foto do pôster para mover e enquadrar.</span>
            </p>
          </div>

          {/* Zoom Preview Controls */}
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono font-bold text-zinc-400 uppercase">
              <span>Zoom da Área de Trabalho</span>
              <span className="text-white">{Math.round(previewZoom * 100)}%</span>
            </div>
            <div className="flex items-center gap-2">
              {[0.7, 0.85, 1.0, 1.15].map((z) => (
                <button
                  key={z}
                  onClick={() => setPreviewZoom(z)}
                  className={`flex-1 py-1 rounded-none font-mono text-xs font-bold transition border ${
                    previewZoom === z
                      ? 'bg-[#e10600] text-white border-red-500'
                      : 'bg-[#050506] text-zinc-400 border-white/[0.07] hover:text-white'
                  }`}
                >
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>

          {/* Champion Coronation or Leader Dossier */}
          {isChampion ? (
            <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none p-5 space-y-3 relative overflow-hidden">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-black uppercase tracking-wider">
                <Crown className="w-5 h-5 text-amber-400" /> CAMPEÃO MUNDIAL {year}
              </div>
              <h4 className="text-2xl font-mono font-black text-white uppercase tracking-tight">
                {currentItem?.nome}
              </h4>
              <p className="text-xs text-amber-200/90 font-mono leading-relaxed">
                🏆 Título matematicamente assegurado no <strong>GP #{coronationRound} ({coronationTrack})</strong>.
              </p>
            </div>
          ) : isLeader ? (
            <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-2">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase">
                <Sparkles className="w-4 h-4 text-sky-400" /> LÍDER PROVISÓRIO {year}
              </div>
              <h4 className="text-xl font-black text-white uppercase">{currentItem?.nome}</h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Lidera com <strong>{Math.round(currentItem?.pontos || 0)} pts</strong> (+{leaderAdvantage} pts de vantagem sobre o vice). Temporada em andamento ({completedRacesCount}/{totalRacesCount} GPs disputados).
              </p>
            </div>
          ) : isViceChampion ? (
            <div className="bg-transparent border-t border-b border-white/[0.08] rounded-none p-5 space-y-2 font-mono">
              <div className="flex items-center gap-2 text-zinc-300 text-xs font-bold uppercase">
                <Medal className="w-4 h-4 text-zinc-300" /> VICE-CAMPEÃO MUNDIAL {year}
              </div>
              <h4 className="text-xl font-black text-white uppercase">{currentItem?.nome}</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                2º colocado com {Math.round(currentItem?.pontos || 0)} pts (-{gapToLeader} pts do campeão).
              </p>
            </div>
          ) : (
            <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-2 font-mono">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 text-xs font-bold uppercase">
                  {formatOrdinal(rankNumber)} COLOCADO ({year})
                </span>
                <span className="px-2 py-0.5 rounded-none bg-rose-950/60 text-rose-400 border border-rose-800/40 text-[10px] font-bold">
                  -{gapToLeader} PTS DO LÍDER
                </span>
              </div>
              <h4 className="text-xl font-black text-white uppercase">{currentItem?.nome}</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Diferença para a posição anterior: <strong>-{gapToPrev} pts</strong>.
              </p>
            </div>
          )}

          {/* Quick Dossier */}
          <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none p-5 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div>
                <h4 className="text-white font-bold uppercase text-sm">{currentItem?.nome}</h4>
                <span className="text-zinc-400 text-xs">
                  {mode === 'WDC' ? currentItem?.equipe : 'CONSTRUTOR'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-zinc-500 block">TOTAL CORRIDAS</span>
                <span className="text-white font-bold">{seasonData?.races?.length || 0} GPS</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
              <div className="bg-[#050506] p-2.5 rounded-none border border-white/[0.07]">
                <span className="text-zinc-500 block">VITÓRIAS</span>
                <span className="text-sm font-black text-amber-400">{currentItem?.vitorias || 0}</span>
              </div>
              <div className="bg-[#050506] p-2.5 rounded-none border border-white/[0.07]">
                <span className="text-zinc-500 block">PÓDIOS</span>
                <span className="text-sm font-black text-zinc-200">{currentItem?.podiums || 0}</span>
              </div>
              <div className="bg-[#050506] p-2.5 rounded-none border border-white/[0.07]">
                <span className="text-zinc-500 block">GAP LÍDER</span>
                <span className="text-sm font-black text-rose-400">
                  {currentIndex === 0 ? '0 (LÍDER)' : `-${gapToLeader} pts`}
                </span>
              </div>
              <div className="bg-[#050506] p-2.5 rounded-none border border-white/[0.07]">
                <span className="text-zinc-500 block">INTERVALO ANTERIOR</span>
                <span className="text-sm font-black text-amber-300">
                  {currentIndex === 0 ? '-' : `-${gapToPrev} pts`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: High-Resolution Poster Canvas (Unclipped, Crisp, Ultra-Legible, Drag & Drop Active) */}
        <div className="lg:col-span-8 flex justify-center overflow-x-auto pb-4">
          <div
            style={{
              transform: `scale(${previewZoom})`,
              transformOrigin: 'top center',
            }}
            className="transition-transform duration-200"
          >
            <div
              ref={posterRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative bg-black text-white select-none overflow-hidden shadow-[0_25px_80px_rgba(0,0,0,0.95)] border ${
                isChampion ? 'border-white/[0.12] ' : 'border-neutral-800'
              } transition-all`}
              style={{
                width: `${canvasWidth}px`,
                height: `${canvasHeight}px`,
                minWidth: `${canvasWidth}px`,
                minHeight: `${canvasHeight}px`,
              }}
            >
              {/* Drag Hover High-Tech Overlay */}
              {isDragHover && (
                <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md border-2 border-dashed border-white/30 flex flex-col items-center justify-center gap-3 p-6 text-center animate-in fade-in duration-150">
                  <div className="w-14 h-14 rounded-none bg-white/[0.06] border border-white/20 flex items-center justify-center text-white">
                    <Upload className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-black font-mono text-white uppercase tracking-tight">
                    Solte a Imagem Aqui
                  </h3>
                  <p className="text-xs font-mono text-amber-300 max-w-xs">
                    Ela será ajustada instantaneamente no enquadramento do pôster.
                  </p>
                </div>
              )}

              {layoutStyle === 'split' ? (
                /* ============================================================== */
                /* SPLIT STUDIO LAYOUT (RESULTADOS COLADOS + FOTO DESOBSTRUÍDA)   */
                /* ============================================================== */
                <div className="w-full h-full flex flex-row">
                  {/* LEFT COLUMN: Deep Black Results Panel with Crisp Big Flags & Numbers */}
                  <div
                    className="h-full bg-neutral-950 border-r border-neutral-800/80 flex flex-col justify-between p-3.5 z-20 shrink-0 relative"
                    style={{ width: `${splitLeftWidth}px` }}
                  >
                    {/* Header: Year + Team Logo + Pilot Name */}
                    <div className="space-y-1 pb-2 border-b border-neutral-800">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-black text-4xl text-white tracking-tighter leading-none">
                          {year}
                        </span>
                        <div className="w-9 h-9 rounded-none bg-neutral-900 border border-neutral-800 flex items-center justify-center p-1.5">
                          <TeamLogo
                            siglaOrName={currentItem?.equipe || currentItem?.nome}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>

                      <div className="pt-0.5">
                        <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block font-bold truncate">
                          {mode === 'WDC' ? currentItem?.equipe : 'CONSTRUCTOR'}
                        </span>
                        <h2 className="text-base font-mono font-black text-white uppercase tracking-tight truncate leading-tight">
                          {currentItem?.nome}
                        </h2>
                      </div>

                      {/* Coronation / Status Tag */}
                      {isChampion ? (
                        <div className="px-2 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] text-[9px] font-mono text-amber-300 font-bold flex items-center gap-1">
                          <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="truncate">TÍTULO NO GP #{coronationRound} ({coronationTrack})</span>
                        </div>
                      ) : isLeader ? (
                        <div className="px-2 py-0.5 rounded-none bg-white/[0.05] text-zinc-200 border border-white/[0.1] text-[9px] font-mono text-sky-300 font-bold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
                          <span className="truncate">LÍDER ({completedRacesCount}/{totalRacesCount} GPS)</span>
                        </div>
                      ) : null}
                    </div>

                    {/* Results Grid: Suporte inteligente para Concluídos Grandes ou Grid Completo */}
                    {displayRaces.length <= 8 ? (
                      /* Layout Ampliado de Alto Impacto para GPs Concluídos */
                      <div className="flex-1 flex flex-col justify-center gap-2.5 py-3 overflow-hidden">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold px-1 flex items-center justify-between">
                          <span>Resultados da Temporada</span>
                          <span className="text-amber-400">{completedRacesCount}/{totalRacesCount} GPs</span>
                        </div>
                        {displayRaces.map((race) => (
                          <div
                            key={race.id}
                            className={`flex items-center justify-between p-2.5 rounded-none border transition ${
                              race.posType === 'gold'
                                ? 'bg-white/[0.05] border-white/[0.15] '
                                : race.posType === 'silver'
                                ? 'bg-white/[0.03] border-b border-white/[0.2]'
                                : race.posType === 'bronze'
                                ? 'bg-white/[0.03] border-white/[0.09]'
                                : 'bg-neutral-900/50 border-neutral-800'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono font-black text-amber-400 text-xs w-6 shrink-0">
                                #{race.roundStr}
                              </span>
                              <img
                                src={`https://flagcdn.com/w40/${race.flagCode}.png`}
                                alt={race.gp}
                                className="w-6 h-4.5 object-cover rounded-none shadow border border-neutral-700 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-mono font-black text-white text-xs truncate">
                                  {race.gp.replace(/^GP (da|do|de|dos|das) /i, '')}
                                </div>
                                <div className="font-mono text-[10px] text-neutral-400">
                                  {race.shortTrack}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0 pl-2">
                              <span
                                className={`font-mono italic font-black text-base sm:text-lg flex items-center gap-1 ${
                                  race.posType === 'gold'
                                    ? 'text-amber-400 drop-'
                                    : race.posType === 'silver'
                                    ? 'text-zinc-100'
                                    : race.posType === 'bronze'
                                    ? 'text-amber-500'
                                    : race.posType === 'dnf'
                                    ? 'text-red-500'
                                    : 'text-white'
                                }`}
                              >
                                {race.isCoronation && '👑'}
                                {race.posDisplay}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* Layout de Grid Completo com bandeira e posição coladas (SEM VÃO VAZIO) */
                      <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-1 py-1.5 content-start overflow-hidden">
                        {columns.map((col, colIdx) => (
                          <div key={colIdx} className="flex flex-col gap-0.5 justify-start">
                            {col.map((race) => (
                              <div
                                key={race.id}
                                className={`flex items-center px-1.5 py-0.5 rounded-none transition ${
                                  race.isCoronation
                                    ? 'bg-amber-500/35 border border-amber-400  ring-1 ring-amber-300/80 font-bold'
                                    : 'hover:bg-neutral-900/60 bg-neutral-900/20'
                                }`}
                              >
                                {/* Left Pair: #GP Number + Country Flag */}
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className={`font-mono font-bold shrink-0 text-amber-400 ${
                                    itemScale === 'large' ? 'text-[11px] w-5' : 'text-[10px] w-4.5'
                                  }`}>
                                    #{race.roundStr}
                                  </span>

                                  <img
                                    src={`https://flagcdn.com/w40/${race.flagCode}.png`}
                                    alt={race.gp}
                                    crossOrigin="anonymous"
                                    className={`object-cover rounded-none shrink-0 border border-neutral-700 ${
                                      itemScale === 'large' ? 'w-5 h-3.5' : 'w-4 h-3'
                                    }`}
                                    onError={(e) => {
                                      e.currentTarget.style.visibility = 'hidden';
                                    }}
                                  />
                                </div>

                                {/* Optional short track name */}
                                {posDensity === 'full' && (
                                  <span className="font-mono text-[9px] text-neutral-400 truncate max-w-[26px] mx-1">
                                    {race.shortTrack}
                                  </span>
                                )}

                                {/* Finishing Position: COLADO DIRETAMENTE À BANDEIRA, SEM VÃO! */}
                                <span
                                  className={`font-mono italic tracking-tighter shrink-0 flex items-center gap-0.5 ml-1.5 ${
                                    itemScale === 'large' ? 'text-xs sm:text-[13px] font-black' : 'text-xs font-black'
                                  } ${
                                    race.posType === 'gold'
                                      ? 'text-amber-400 drop- font-bold'
                                      : race.posType === 'silver'
                                      ? 'text-zinc-100 font-bold'
                                      : race.posType === 'bronze'
                                      ? 'text-amber-600 font-bold'
                                      : race.posType === 'dnf'
                                      ? 'text-red-500 font-black'
                                      : race.posType === 'points'
                                      ? 'text-white font-bold'
                                      : 'text-neutral-500'
                                  }`}
                                >
                                  {race.isCoronation && '👑'}
                                  {race.posDisplay}
                                </span>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Left Footer: FIA Brand + Season GP Count */}
                    <div className="pt-1.5 border-t border-neutral-900 text-[9px] font-mono text-neutral-500 uppercase tracking-widest flex items-center justify-between">
                      <span>FIA F1 WORLD CHAMPIONSHIP</span>
                      <span>{mode}</span>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: Full Driver Photo Area (Accepts Drag & Drop directly) */}
                  <div
                    className="h-full relative overflow-hidden bg-neutral-900 cursor-grab active:cursor-grabbing"
                    style={{ width: `${splitRightWidth}px` }}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleMouseUp}
                  >
                    {customPhotoUrl ? (
                      <img
                        src={customPhotoUrl}
                        alt="Custom Pilot"
                        className="absolute top-1/2 left-1/2 object-cover min-w-full min-h-full pointer-events-none select-none transition-transform duration-75"
                        style={{
                          transform: `translate(calc(-50% + ${imgOffset.x}px), calc(-50% + ${imgOffset.y}px)) scale(${imgScale})`,
                        }}
                      />
                    ) : mode === 'WDC' && driverVisual?.portraitUrl ? (
                      <img
                        src={driverVisual.portraitUrl}
                        alt={driverVisual.nome}
                        crossOrigin="anonymous"
                        className="absolute top-1/2 left-1/2 object-cover min-w-full min-h-full pointer-events-none select-none transition-transform duration-75"
                        style={{
                          transform: `translate(calc(-50% + ${imgOffset.x}px), calc(-50% + ${imgOffset.y}px)) scale(${imgScale})`,
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      /* High-Tech Procedural Silhouette Avatar */
                      <div
                        className="absolute inset-0 flex flex-col items-center justify-center"
                        style={{
                          transform: `translate(${imgOffset.x}px, ${imgOffset.y}px) scale(${imgScale})`,
                        }}
                      >
                        <div className="relative z-10 flex flex-col items-center">
                          <div className="w-36 h-36 rounded-full border-4 border-white/20 bg-neutral-900/90 flex items-center justify-center backdrop-blur-md">
                            {mode === 'WDC' ? (
                              <span className="font-mono font-black text-5xl text-white tracking-tighter">
                                #{driverVisual?.numero || currentItem?.numero || '01'}
                              </span>
                            ) : (
                              <TeamLogo siglaOrName={currentItem?.nome} className="w-20 h-20 text-white" />
                            )}
                          </div>
                          <span className="mt-3 font-mono font-black text-xs text-neutral-400 tracking-widest uppercase">
                            {mode === 'WDC' ? driverVisual?.nome : currentItem?.nome}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Drag and Drop Subtle Hint in the canvas */}
                    {!customPhotoUrl && (
                      <div className="absolute top-4 right-4 bg-black/60 border border-white/10 rounded-none px-2.5 py-1 text-[9px] font-mono text-neutral-400 flex items-center gap-1.5 backdrop-blur-md pointer-events-none">
                        <Upload className="w-3 h-3 text-amber-400" />
                        <span>Arraste uma foto aqui</span>
                      </div>
                    )}

                    {/* Modern Sleek Floating Stats Badge with Points Gap */}
                    {cardPosition !== 'hidden' && (
                      <div
                        className={`absolute bg-black/85 border border-neutral-800/90 rounded-none p-3 shadow-[0_15px_40px_rgba(0,0,0,0.9)] backdrop-blur-md font-mono z-30 pointer-events-auto ${
                          cardPosition === 'bottom-left'
                            ? 'bottom-4 left-4 text-left'
                            : 'bottom-4 right-4 text-right'
                        }`}
                      >
                        {/* Rank Line */}
                        <div className="text-sm font-black text-white leading-tight flex items-center gap-1.5 justify-end">
                          <span className="text-neutral-400 text-xs">{mode}:</span>
                          <span
                            className={
                              isChampion
                                ? 'text-amber-400 font-black'
                                : isLeader
                                ? 'text-sky-400 font-black'
                                : 'text-zinc-200 font-black'
                            }
                          >
                            {isLeader ? '1ST (LÍDER)' : formatOrdinal(rankNumber)}
                          </span>
                        </div>

                        {/* Points & Points Gap Line */}
                        <div className="flex items-baseline gap-2 justify-end mt-0.5">
                          <div className="text-xl sm:text-2xl font-black text-white tracking-tight">
                            {Math.round(currentItem?.pontos || 0)}{' '}
                            <span className="text-xs text-red-500 font-sans font-bold">Pts</span>
                          </div>
                        </div>

                        {/* Points Gap Highlight */}
                        <div className="text-[10px] pt-1 mt-1 border-t border-neutral-800/80 flex items-center justify-end gap-1.5">
                          {currentIndex === 0 ? (
                            <span className="text-emerald-400 font-bold">+{leaderAdvantage} pts liderança</span>
                          ) : (
                            <>
                              <span className="text-rose-400 font-bold">Gap: -{gapToLeader} pts</span>
                              <span className="text-neutral-600">•</span>
                              <span className="text-amber-400 font-bold">Int: -{gapToPrev} pts</span>
                            </>
                          )}
                        </div>

                        {/* Wins and Podiums */}
                        <div className="text-[9px] text-neutral-400 pt-1 flex items-center justify-end gap-2">
                          <span className="text-amber-300 font-bold">{currentItem?.vitorias || 0} vitórias</span>
                          <span>•</span>
                          <span className="text-zinc-300 font-bold">{currentItem?.podiums || 0} pódios</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* ============================================================== */
                /* OVERLAY HUD LAYOUT (FORMATO SOBREPOSTO DE TELA INTEIRA)        */
                /* ============================================================== */
                <div className="w-full h-full relative p-5 flex flex-col justify-between">
                  {/* Photo Background Layer */}
                  <div
                    className="absolute inset-0 z-0 overflow-hidden cursor-grab active:cursor-grabbing"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleMouseUp}
                  >
                    {customPhotoUrl ? (
                      <img
                        src={customPhotoUrl}
                        alt="Custom Pilot"
                        className="absolute top-1/2 left-1/2 object-cover min-w-full min-h-full pointer-events-none select-none transition-transform duration-75"
                        style={{
                          transform: `translate(calc(-50% + ${imgOffset.x}px), calc(-50% + ${imgOffset.y}px)) scale(${imgScale})`,
                        }}
                      />
                    ) : mode === 'WDC' && driverVisual?.portraitUrl ? (
                      <img
                        src={driverVisual.portraitUrl}
                        alt={driverVisual.nome}
                        crossOrigin="anonymous"
                        className="absolute top-1/2 left-1/2 object-cover min-w-full min-h-full pointer-events-none select-none transition-transform duration-75"
                        style={{
                          transform: `translate(calc(-50% + ${imgOffset.x}px), calc(-50% + ${imgOffset.y}px)) scale(${imgScale})`,
                        }}
                      />
                    ) : null}

                    {/* Gradient Vignette */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(90deg, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.88) 55%, rgba(0,0,0,0.5) 85%, rgba(0,0,0,0.2) 100%)',
                      }}
                    />
                  </div>

                  {/* Top Content */}
                  <div className="relative z-10 space-y-1">
                    <div className="flex items-center justify-between">
                      <h1 className="font-display uppercase font-extrabold text-5xl text-white">{year}</h1>
                      <div className="text-right">
                        <span className="text-[10px] font-mono text-neutral-400 block uppercase font-bold">
                          {mode === 'WDC' ? currentItem?.equipe : 'CONSTRUCTOR'}
                        </span>
                        <span className="text-lg font-mono font-black text-white uppercase">
                          {currentItem?.nome}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Results Grid */}
                  <div className="relative z-10 grid grid-cols-3 gap-x-3 gap-y-1 my-2 flex-1 content-start">
                    {columns.map((col, colIdx) => (
                      <div key={colIdx} className="flex flex-col gap-1 justify-start">
                        {col.map((race) => (
                          <div
                            key={race.id}
                            className={`flex items-center px-2 py-0.5 rounded-none bg-black/60 border border-neutral-800 ${
                              race.isCoronation ? 'bg-white/[0.08] border-white/[0.14]' : ''
                            }`}
                          >
                            <span className="font-mono text-[10px] text-amber-400 w-5 shrink-0">#{race.roundStr}</span>
                            <img
                              src={`https://flagcdn.com/w40/${race.flagCode}.png`}
                              alt={race.gp}
                              className="w-4.5 h-3 object-cover rounded-none shrink-0 border border-neutral-700 mx-1"
                            />
                            {posDensity === 'full' && (
                              <span className="font-mono text-[9px] text-neutral-400 truncate max-w-[28px] shrink-0 mr-1">
                                {race.shortTrack}
                              </span>
                            )}
                            <span className="font-mono text-xs font-black italic ml-1 shrink-0 text-white">{race.posDisplay}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Bottom Stats Banner with Points Gap */}
                  <div className="relative z-10 bg-neutral-950/95 border border-neutral-800 p-3.5 rounded-none flex items-center justify-between backdrop-blur-md font-mono">
                    <div>
                      <span className="text-[9px] text-neutral-400 block uppercase">RANK</span>
                      <span className="font-black text-2xl text-amber-400">
                        {formatOrdinal(rankNumber)}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-[9px] text-neutral-400 block uppercase">POINTS GAP</span>
                      <span className="text-xs font-bold text-rose-400">
                        {currentIndex === 0 ? 'LÍDER' : `-${gapToLeader} PTS`}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] text-neutral-400 block uppercase">PONTOS</span>
                      <span className="font-black text-2xl text-white">
                        {Math.round(currentItem?.pontos || 0)} PTS
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TikTokStudioView;
