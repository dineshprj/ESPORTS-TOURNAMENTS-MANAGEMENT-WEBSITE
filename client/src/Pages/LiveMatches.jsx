import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const LiveMatches = () => {
  const [matches, setMatches]                 = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [filter, setFilter]                   = useState('all');
  const [resultsModalMatch, setResultsModalMatch] = useState(null);
  const [counts, setCounts]                   = useState({ live: 0, upcoming: 0, completed: 0 });
  const intervalRef = useRef(null);

  useEffect(() => {
    fetchMatches();
    // Auto-refresh every 30 seconds
    intervalRef.current = setInterval(fetchMatches, 30000);
    return () => clearInterval(intervalRef.current);
  }, [filter]);

  const fetchMatches = async () => {
    try {
      const res  = await fetch('/api/matches');
      const all  = await res.json();
      const data = Array.isArray(all) ? all : [];

      // Calculate counts for all data regardless of filter
      setCounts({
        live:      data.filter(m => m.status === 'live').length,
        upcoming:  data.filter(m => m.status === 'upcoming').length,
        completed: data.filter(m => m.status === 'completed').length,
      });

      const filtered = filter === 'all' ? data
        : filter === 'results' ? data.filter(m => m.status === 'completed')
        : data.filter(m => m.status === filter);
      setMatches(filtered);
    } catch (error) {
      console.error('Error fetching matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusConfig = {
    live:      { label: '🔴 LIVE NOW',   bg: 'bg-rose-500/20 border-rose-500/50 text-rose-400' },
    upcoming:  { label: '📅 UPCOMING',  bg: 'bg-indigo-500/20 border-indigo-500/50 text-indigo-400' },
    completed: { label: '✅ COMPLETED', bg: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' },
  };

  const gameModeConfig = {
    'Full Map - Solo':   { label: '🎯 Solo',        color: 'text-sky-400 bg-sky-500/10 border-sky-500/30' },
    'Full Map - Duo':    { label: '👥 Duo',         color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' },
    'Full Map - Squad':  { label: '🎮 Squad',       color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
    'Clash Squad 4v4':   { label: '⚔️ Clash Squad', color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' },
  };

  const totalMatches = counts.live + counts.upcoming + counts.completed;

  return (
    <div className="min-h-screen bg-[#0A0A0B] pb-24 font-inter text-white">

      {/* ─── HEADER ─────────────────────────────────────────────────── */}
      <div className="relative pt-[180px] pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/30 to-purple-900/30" />
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'linear-gradient(to right, #4f46e5 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex items-center gap-3 mb-3">
            {counts.live > 0 && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 text-xs font-black uppercase tracking-widest">
                <span className="w-1.5 h-1.5 bg-rose-400 rounded-full animate-ping inline-block" />
                {counts.live} Live
              </span>
            )}
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-3 tracking-tight">Matches Hub</h1>
          <p className="text-xl text-gray-400 font-light mb-6">Live tournaments, upcoming battles & official results.</p>

          {/* Stats row */}
          <div className="flex flex-wrap gap-4">
            {[
              { label: 'Live Now',     count: counts.live,      color: 'text-rose-400' },
              { label: 'Upcoming',     count: counts.upcoming,  color: 'text-indigo-400' },
              { label: 'Completed',    count: counts.completed, color: 'text-emerald-400' },
              { label: 'Total Matches',count: totalMatches,     color: 'text-white' },
            ].map(s => (
              <div key={s.label} className="bg-white/[0.04] border border-white/[0.07] rounded-2xl px-5 py-3 text-center">
                <p className={`text-2xl font-black ${s.color} tabular-nums`}>{s.count}</p>
                <p className="text-gray-600 text-[10px] font-black uppercase tracking-widest mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── FILTERS ─────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mb-10">
        <div className="flex gap-2 bg-white/5 p-1.5 rounded-2xl w-fit backdrop-blur-md border border-white/10 flex-wrap">
          {[
            { key: 'all',      label: 'All' },
            { key: 'live',     label: '🔴 Live' },
            { key: 'upcoming', label: '📅 Upcoming' },
            { key: 'results',  label: '✅ Results' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-6 py-2.5 rounded-xl font-bold text-sm uppercase tracking-widest transition-all duration-300 ${
                filter === key ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {/* Auto-refresh indicator */}
        <p className="text-gray-600 text-[10px] font-bold uppercase tracking-widest mt-3">
          🔄 Auto-refreshes every 30 seconds
        </p>
      </div>

      {/* ─── MATCHES GRID ────────────────────────────────────────────── */}
      <div className="container mx-auto px-4">
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="w-12 h-12 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : matches.length > 0 ? (
          <div className="grid lg:grid-cols-2 gap-6">
            {matches.map(match => {
              const cfg      = statusConfig[match.status] || statusConfig.upcoming;
              const gameMode = gameModeConfig[match.tournament?.game] || { label: match.tournament?.game || 'Free Fire', color: 'text-gray-400 bg-white/5 border-white/10' };
              const isCS     = match.matchType === 'clash-squad' || match.tournament?.game === 'Clash Squad 4v4';
              const topResult = isCS
                ? match.csWinner
                : match.results?.sort((a, b) => (b.score || 0) - (a.score || 0))[0];

              return (
                <div key={match._id}
                  className="group bg-white/[0.03] border border-white/[0.08] rounded-3xl p-8 hover:border-indigo-500/30 transition-all duration-300 hover:-translate-y-1 relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-600/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="relative z-10">
                    {/* Top row */}
                    <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-black tracking-widest border ${cfg.bg}`}>
                        {cfg.label}
                      </span>
                      {/* Game mode pill */}
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${gameMode.color}`}>
                        {gameMode.label}
                      </span>
                    </div>

                    {/* Tournament name */}
                    <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">
                      {match.tournament?.name || 'Free Fire Tournament'}
                    </p>

                    {/* Match info */}
                    <div className="mb-5">
                      <h3 className="text-2xl font-black text-white tracking-tight">
                        {isCS ? '⚔️ Clash Squad Match' : `Match #${match.matchNumber || 1}`}
                      </h3>
                      {!isCS && (
                        <p className="text-gray-500 text-sm mt-1">
                          Map: <span className="text-gray-300 font-bold">{match.map || 'Bermuda'}</span>
                          {' · '}{match.results?.length || 0} teams
                        </p>
                      )}
                    </div>

                    {/* Winner snippet */}
                    {match.status === 'completed' && topResult && (
                      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-5 flex items-center gap-4">
                        <span className="text-2xl">👑</span>
                        <div>
                          <p className="text-amber-400 text-[10px] font-black uppercase tracking-widest">Winner</p>
                          <p className="text-white font-black text-lg">
                            {isCS ? (topResult.name || topResult.team?.name || 'Unknown') : (topResult.team?.name || 'Unknown')}
                          </p>
                          {!isCS && topResult.score != null && (
                            <p className="text-amber-300 text-xs font-bold">{topResult.score} pts · {topResult.kills} kills</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* CTA */}
                    {match.status === 'completed' ? (
                      <button
                        onClick={() => setResultsModalMatch(match)}
                        className="w-full py-3 bg-white/5 border border-white/10 hover:bg-indigo-600 hover:border-indigo-500 text-gray-300 hover:text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                      >
                        View Full Scoreboard →
                      </button>
                    ) : (
                      <div className="py-3 bg-white/[0.03] border border-white/[0.06] rounded-xl text-center text-gray-600 text-xs font-bold uppercase tracking-widest">
                        {match.status === 'live' ? '🔴 In Progress — Results posted after match' : '⏳ Match not started yet'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-24 bg-white/[0.02] rounded-3xl border border-white/[0.06]">
            <span className="text-6xl block mb-6 opacity-30">⚔️</span>
            <h3 className="text-3xl font-bold text-white mb-3">
              {filter === 'live' ? 'No Live Matches' : filter === 'upcoming' ? 'No Upcoming Matches' : filter === 'results' ? 'No Results Yet' : 'No Matches Found'}
            </h3>
            <p className="text-gray-500 text-lg mb-8">
              {filter === 'live' ? 'There are no matches in progress right now.' :
               filter === 'upcoming' ? 'No matches scheduled at the moment.' :
               filter === 'results' ? 'Match results will appear here after tournaments complete.' :
               'No matches at the moment.'}
            </p>
            <Link to="/tournaments"
              className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-black text-sm uppercase tracking-widest transition-all">
              🏆 Browse Tournaments
            </Link>
          </div>
        )}
      </div>

      {/* ─── RESULTS MODAL ───────────────────────────────────────────── */}
      {resultsModalMatch && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[999] px-4 py-12"
          onClick={() => setResultsModalMatch(null)}
        >
          <div
            className="bg-[#0f1117] border border-white/10 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <div>
                <p className="text-indigo-400 text-xs font-black uppercase tracking-widest">
                  {resultsModalMatch.tournament?.name || 'Tournament'} · Match #{resultsModalMatch.matchNumber}
                </p>
                <h2 className="text-2xl font-black text-white mt-1">Official Scoreboard</h2>
                <p className="text-gray-500 text-xs mt-0.5">Map: {resultsModalMatch.map} · {resultsModalMatch.results?.length} teams</p>
              </div>
              <button onClick={() => setResultsModalMatch(null)}
                className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition-all font-bold">✕</button>
            </div>

            {/* Results */}
            {(() => {
              const isModalCS = resultsModalMatch.matchType === 'clash-squad' || resultsModalMatch.tournament?.game === 'Clash Squad 4v4';
              if (isModalCS) {
                return (
                  <div className="p-10 flex flex-col md:flex-row items-center justify-center gap-8">
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-8 text-center flex-1 shadow-[0_0_30px_rgba(245,158,11,0.15)] w-full">
                      <span className="text-5xl block mb-4">👑</span>
                      <p className="text-amber-400 font-black text-xs uppercase tracking-widest mb-1">Champions</p>
                      <h3 className="text-3xl font-black text-white">{resultsModalMatch.csWinner?.name || 'Unknown'}</h3>
                    </div>
                    <span className="text-4xl font-black text-white/20 italic">VS</span>
                    <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-8 text-center flex-1 opacity-60 w-full">
                      <span className="text-5xl block mb-4 grayscale">💀</span>
                      <p className="text-gray-500 font-black text-xs uppercase tracking-widest mb-1">Eliminated</p>
                      <h3 className="text-3xl font-black text-gray-400">
                        {resultsModalMatch.results?.find(r => (!resultsModalMatch.csWinner || r.team?._id !== resultsModalMatch.csWinner._id))?.team?.name || 'Unknown'}
                      </h3>
                    </div>
                  </div>
                );
              }

              return (
                <>
                  <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
                    <table className="w-full text-left">
                      <thead className="bg-black/40 text-gray-500 text-[10px] font-black uppercase tracking-widest sticky top-0">
                        <tr>
                          <th className="px-6 py-4">Rank</th>
                          <th className="px-6 py-4">Team</th>
                          <th className="px-6 py-4 text-center">Placement</th>
                          <th className="px-6 py-4 text-center">Kills</th>
                          <th className="px-6 py-4 text-right text-emerald-400">Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-sm">
                        {[...(resultsModalMatch.results || [])]
                          .sort((a, b) => (b.score || 0) - (a.score || 0))
                          .map((res, idx) => (
                            <tr key={res._id || idx} className={`transition-colors hover:bg-white/[0.03] ${idx === 0 ? 'bg-amber-500/[0.06]' : ''}`}>
                              <td className="px-6 py-4 font-black">
                                {idx === 0 ? <span className="text-amber-400">👑 #1</span>
                                 : idx === 1 ? <span className="text-gray-300">🥈 #2</span>
                                 : idx === 2 ? <span className="text-amber-700">🥉 #3</span>
                                 : <span className="text-gray-600">#{idx + 1}</span>}
                              </td>
                              <td className="px-6 py-4 text-white font-bold">{res.team?.name || 'Unknown Team'}</td>
                              <td className="px-6 py-4 text-center text-gray-400 font-mono">#{res.placement}</td>
                              <td className="px-6 py-4 text-center text-gray-400 font-mono">{res.kills}</td>
                              <td className="px-6 py-4 text-right text-emerald-400 font-black">{res.score} pts</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="p-4 border-t border-white/[0.06] text-center text-gray-600 text-[10px] font-bold uppercase tracking-widest">
                    Score = Placement Points + Kill Points · Placement #1 = 12pts bonus
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveMatches;