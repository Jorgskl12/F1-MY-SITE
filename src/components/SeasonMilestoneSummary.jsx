// src/components/SeasonMilestoneSummary.jsx
// Resumo minimalista de marcas da temporada (100% em português)
import React, { useState, useMemo } from 'react';
import { getSeasonData } from '../services/f1DataEngine';
import { TeamLogo } from './TeamLogo';
import { Search } from 'lucide-react';

export function SeasonMilestoneSummary({ selectedYear, onSelectDriver, onSelectConstructor }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const season = getSeasonData(selectedYear);
  const completedRaces = useMemo(() => {
    return (season?.races || []).filter((r) => !!r.results?.race);
  }, [season]);

  const normalizeTeam = (equipeSigla) => {
    if (!equipeSigla) return '—';
    const low = equipeSigla.toLowerCase();
    if (low.includes('racing point') || low.includes('force india') || low === 'for') {
      return selectedYear === 2017 ? 'Racing Point' : 'Force India';
    }
    if (low.includes('mercedes') || low === 'mer') return 'Mercedes';
    if (low.includes('ferrari') || low === 'fer') return 'Ferrari';
    if (low.includes('red bull') || low === 'rb') return 'Red Bull';
    if (low.includes('williams') || low === 'wil') return 'Williams';
    if (low.includes('renault') || low === 'ren') return 'Renault';
    if (low.includes('toro rosso') || low === 'tor') return 'Toro Rosso';
    if (low.includes('haas')) return 'Haas';
    if (low.includes('mclaren') || low === 'mcl') return 'McLaren';
    if (low.includes('sauber') || low === 'sau') return 'Sauber';
    if (low.includes('manor') || low === 'mar') return 'Manor';
    return equipeSigla;
  };

  const getDriverMeta = (sigla) => {
    const p = season?.pilotos?.[sigla];
    return {
      driverName: p?.nome || sigla,
      team: normalizeTeam(p?.equipe_sigla || p?.equipe),
    };
  };

  const assignRanks = (list) => {
    let currentRank = 1;
    return list.map((item, index) => {
      if (index > 0 && item.count < list[index - 1].count) {
        currentRank = index + 1;
      }
      return { ...item, rank: currentRank };
    });
  };

  const milestones = useMemo(() => {
    const winsMap = {};
    const polesMap = {};
    const fastestLapsMap = {};
    const sprintWinsMap = {};
    const sprintPolesMap = {};
    const podiumsMap = {};
    const lapsLedMap = {};

    completedRaces.forEach((r) => {
      const gpName = (r.gp_nome || r.nome || '').replace(/^GP (da|do|de|dos|das) /i, '').trim();

      const winner = r.results.race?.grid?.find((g) => g.pos === 1);
      if (winner) {
        winsMap[winner.piloto_sigla] = winsMap[winner.piloto_sigla] || [];
        winsMap[winner.piloto_sigla].push(gpName);
      }

      const pole = r.results.main_qualy?.[0] || r.results.qualy?.[0];
      if (pole) {
        polesMap[pole.piloto_sigla] = polesMap[pole.piloto_sigla] || [];
        polesMap[pole.piloto_sigla].push(gpName);
      }

      const flSigla =
        r.results.race?.fastest_lap_piloto_sigla ||
        r.results.race?.grid?.find((g) => g.fastest_lap)?.piloto_sigla;
      if (flSigla) {
        fastestLapsMap[flSigla] = fastestLapsMap[flSigla] || [];
        fastestLapsMap[flSigla].push(gpName);
      }

      if (r.results.sprint_race?.grid) {
        const spWinner = r.results.sprint_race.grid.find((g) => g.pos === 1);
        if (spWinner) {
          sprintWinsMap[spWinner.piloto_sigla] = sprintWinsMap[spWinner.piloto_sigla] || [];
          sprintWinsMap[spWinner.piloto_sigla].push(gpName);
        }
      }

      if (r.results.sprint_qualy && r.results.sprint_qualy.length > 0) {
        const spPole = r.results.sprint_qualy[0];
        if (spPole) {
          sprintPolesMap[spPole.piloto_sigla] = sprintPolesMap[spPole.piloto_sigla] || [];
          sprintPolesMap[spPole.piloto_sigla].push(gpName);
        }
      }

      if (r.results.race?.grid) {
        r.results.race.grid
          .filter((g) => g.pos <= 3)
          .forEach((g) => {
            podiumsMap[g.piloto_sigla] = podiumsMap[g.piloto_sigla] || [];
            podiumsMap[g.piloto_sigla].push(gpName);
          });
      }

      if (r.results.race?.laps_led_stats) {
        r.results.race.laps_led_stats.forEach((l) => {
          if (l.laps > 0) {
            lapsLedMap[l.sigla] = (lapsLedMap[l.sigla] || 0) + l.laps;
          }
        });
      }
    });

    const buildList = (mapObj) => {
      const entries = Object.entries(mapObj).map(([sigla, gps]) => {
        const meta = getDriverMeta(sigla);
        return {
          sigla,
          driverName: meta.driverName,
          team: meta.team,
          count: Array.isArray(gps) ? gps.length : gps,
          gps: Array.isArray(gps) ? gps : [],
        };
      });
      entries.sort((a, b) => b.count - a.count || a.driverName.localeCompare(b.driverName));
      return assignRanks(entries);
    };

    return {
      wins: buildList(winsMap),
      poles: buildList(polesMap),
      fastestLaps: buildList(fastestLapsMap),
      sprintWins: buildList(sprintWinsMap),
      sprintPoles: buildList(sprintPolesMap),
      podiums: buildList(podiumsMap),
      lapsLed: assignRanks(
        Object.entries(lapsLedMap)
          .map(([sigla, laps]) => {
            const meta = getDriverMeta(sigla);
            return {
              sigla,
              driverName: meta.driverName,
              team: meta.team,
              count: laps,
              gps: [`${laps} voltas`],
            };
          })
          .sort((a, b) => b.count - a.count)
      ),
    };
  }, [completedRaces, season, selectedYear]);

  const renderTable = (title, countHeader, items) => {
    if (!items || items.length === 0) return null;

    const q = searchTerm.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          (item) =>
            item.driverName.toLowerCase().includes(q) ||
            item.team.toLowerCase().includes(q) ||
            item.gps.some((g) => g.toLowerCase().includes(q))
        )
      : items;

    if (filtered.length === 0) return null;

    return (
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'piloto' : 'pilotos'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-zinc-500 text-[11px] font-medium">
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4 min-w-[180px]">Piloto</th>
                <th className="py-2.5 px-4 min-w-[150px]">Equipe</th>
                <th className="py-2.5 px-4 w-24 text-right">{countHeader}</th>
                <th className="py-2.5 px-4">Etapas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.map((item, idx) => (
                <tr
                  key={`${item.sigla}-${idx}`}
                  onClick={() => onSelectDriver?.(item.sigla)}
                  className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4 text-center font-mono text-zinc-500 tabular-nums">
                    {item.rank}
                  </td>
                  <td className="py-3 px-4 font-medium text-white group-hover:text-[#ff4d47] transition-colors whitespace-nowrap">
                    {item.driverName}
                  </td>
                  <td className="py-3 px-4 text-zinc-400">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectConstructor?.(item.team);
                      }}
                      className="flex items-center gap-2 hover:text-white transition-colors"
                    >
                      <TeamLogo siglaOrName={item.team} className="w-4 h-4 object-contain shrink-0" />
                      <span className="truncate">{item.team}</span>
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-white tabular-nums">
                    {item.count}
                  </td>
                  <td className="py-3 px-4 text-zinc-400">
                    <div className="truncate max-w-md sm:max-w-xl">
                      {item.gps.join(', ')}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (completedRaces.length === 0) {
    return (
      <div className="bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none px-6 py-14 text-center">
        <p className="text-sm font-medium text-white">Sem marcas registradas em {selectedYear}</p>
        <p className="text-xs text-zinc-500 mt-1">
          Os resumos de vitórias, poles, voltas rápidas e pódios aparecem conforme as corridas são importadas.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-0.5 bg-white/[0.012] border-t border-b border-white/[0.07] rounded-none overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'wins', label: 'Vitórias' },
            { id: 'fastestLaps', label: 'Voltas rápidas' },
            { id: 'poles', label: 'Poles' },
            { id: 'sprints', label: 'Sprints' },
            { id: 'podiums', label: 'Pódios' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`px-3 py-1.5 rounded-none text-xs font-medium whitespace-nowrap transition-colors ${
                activeFilter === f.id
                  ? 'bg-[#131316] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Filtrar piloto, equipe ou GP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-transparent border-b border-white/[0.14] focus:border-white/25 rounded-none text-xs text-white placeholder:text-zinc-500 transition-colors"
          />
        </div>
      </div>

      <div className="space-y-5">
        {(activeFilter === 'all' || activeFilter === 'wins') &&
          renderTable(`Vitórias em ${selectedYear}`, 'Vitórias', milestones.wins)}
        {(activeFilter === 'all' || activeFilter === 'fastestLaps') &&
          renderTable(`Voltas mais rápidas em ${selectedYear}`, 'Voltas', milestones.fastestLaps)}
        {(activeFilter === 'all' || activeFilter === 'poles') &&
          renderTable(`Poles em ${selectedYear}`, 'Poles', milestones.poles)}
        {(activeFilter === 'all' || activeFilter === 'sprints') &&
          milestones.sprintWins.length > 0 &&
          renderTable(`Vitórias em Sprint — ${selectedYear}`, 'Sprints', milestones.sprintWins)}
        {(activeFilter === 'all' || activeFilter === 'sprints') &&
          milestones.sprintPoles.length > 0 &&
          renderTable(`Poles em Sprint — ${selectedYear}`, 'Poles', milestones.sprintPoles)}
        {(activeFilter === 'all' || activeFilter === 'podiums') &&
          renderTable(`Pódios em ${selectedYear}`, 'Pódios', milestones.podiums)}
        {activeFilter === 'all' &&
          milestones.lapsLed.length > 0 &&
          renderTable(`Voltas lideradas em ${selectedYear}`, 'Voltas', milestones.lapsLed)}
      </div>
    </div>
  );
}

export default SeasonMilestoneSummary;
