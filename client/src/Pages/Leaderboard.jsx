import React, { useState, useEffect } from 'react';

// Free Fire MAX scoring system
const PLACEMENT_PTS = { 1:12, 2:9, 3:8, 4:7, 5:6, 6:5, 7:4, 8:3, 9:2, 10:1, 11:0, 12:0 };

const MODE_COLORS = {
  'Full Map - Solo':  'text-sky-400 bg-sky-500/10 border-sky-500/30',
  'Full Map - Duo':   'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  'Full Map - Squad': 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  'Clash Squad 4v4':  'text-rose-400 bg-rose-500/10 border-rose-500/30',
};
const MODE_ICONS = {
  'Full Map - Solo':  '🎯',
  'Full Map - Duo':   '👥',
  'Full Map - Squad': '🎮',
  'Clash Squad 4v4':  '⚔️',
};

const Leaderboard = () => {
  const [players, setPlayers]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('global');

  const filters = [
    { key: 'global',   label: '🌐 Global',         desc: 'All-time rankings' },
    { key: 'solo',     label: '🎯 Solo',            desc: 'Full Map Solo' },
    { key: 'duo',      label: '👥 Duo',             desc: 'Full Map Duo' },
    { key: 'squad',    label: '🎮 Squad',           desc: 'Full Map Squad' },
    { key: 'clash',    label: '⚔️ Clash Squad',    desc: '4v4' },
  ];

  useEffect(() => {
    fetchLeaderboard();
  }, [filter]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      // Map filter key to backend game names if needed, or use directly
      const url = filter === 'global' ? '/api/leaderboard' : `/api/leaderboard/game/${encodeURIComponent(
        filter === 'solo' ? 'Full Map - Solo' :
        filter === 'duo'  ? 'Full Map - Duo' :
        filter === 'squad' ? 'Full Map - Squad' :
        filter === 'clash' ? 'Clash Squad 4v4' : filter
      )}`;
      
      const res  = await fetch(url);
      const data = await res.json();
      setPlayers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const rankMedal = (idx) => {
    if (idx === 0) return { icon: '👑', color: 'text-yellow-400', glow: 'shadow-[0_0_20px_rgba(234,179,8,0.3)]' };
    if (idx === 1) return { icon: '🥈', color: 'text-gray-300',   glow: '' };
    if (idx === 2) return { icon: '🥉', color: 'text-amber-600',  glow: '' };
    return { icon: `#${idx + 1}`, color: 'text-gray-600', glow: '' };
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] pb-24 font-inter text-white">

      {/* Hero */}
      <div className="relative pt-[180px] pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-900/20 via-red-900/20 to-[#0A0A0B]" />
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'linear-gradient(to right, #f97316 1px, transparent 1px), linear-gradient(to bottom, #f97316 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-orange-500/10 rounded-full blur-[140px]" />

        <div className="container mx-auto px-4 relative z-10 text-center">
          {/* FF Logo-style badge */}
          <div className="inline-flex items-center gap-3 bg-orange-500/10 border border-orange-500/30 text-orange-400 px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest mb-8">
            <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
            Free Fire MAX · Official Rankings
          </div>
          <h1 className="text-5xl md:text-8xl font-black tracking-tighter mb-4">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-red-400 to-yellow-400">BOOYAH</span>
            <br />
            <span className="text-white">LEADERBOARD</span>
          </h1>
          <p className="text-gray-400 text-lg font-light max-w-xl mx-auto">
            Top Free Fire MAX players ranked by tournament wins, kills &amp; placement points.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4">

        {/* Mode filter */}
        <div className="flex justify-center mb-12">
          <div className="flex flex-wrap gap-2 bg-white/[0.03] p-2 rounded-2xl border border-white/[0.08]">
            {filters.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${
                  filter === f.key
                    ? 'bg-orange-500 text-white shadow-[0_0_15px_rgba(249,115,22,0.4)]'
                    : 'text-gray-500 hover:text-white hover:bg-white/5'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <div className="w-12 h-12 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Podium — top 3 */}
            {players.length >= 3 && (
              <div className="flex flex-col md:flex-row justify-center items-end gap-4 mb-16">
                {/* Rank 2 */}
                <div className="w-full md:w-48 bg-white/[0.03] border border-gray-500/30 rounded-t-3xl p-6 flex flex-col items-center h-52 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-400/10 to-transparent" />
                  <span className="text-2xl mb-2">🥈</span>
                  <div className="w-14 h-14 bg-gradient-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center font-black text-white text-lg shadow-lg">
                    {players[1].username.charAt(0).toUpperCase()}
                  </div>
                  <p className="mt-3 font-black text-sm truncate w-full text-center text-white">{players[1].username}</p>
                  <p className="text-orange-400 font-black text-xs mt-1">{players[1].xp || 0} XP</p>
                  <p className="text-gray-600 text-[9px] font-bold uppercase tracking-widest mt-1">{players[1].wins || 0} Booyahs</p>
                </div>

                {/* Rank 1 */}
                <div className="w-full md:w-60 bg-amber-500/10 border border-yellow-500/50 rounded-t-3xl p-6 flex flex-col items-center h-64 relative overflow-hidden shadow-[0_0_40px_rgba(234,179,8,0.15)]">
                  <div className="absolute inset-0 bg-gradient-to-t from-yellow-500/15 to-transparent" />
                  <span className="text-3xl mb-2">👑</span>
                  <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center font-black text-white text-2xl shadow-[0_0_20px_rgba(234,179,8,0.5)]">
                    {players[0].username.charAt(0).toUpperCase()}
                  </div>
                  <p className="mt-3 font-black text-lg truncate w-full text-center text-white">{players[0].username}</p>
                  <p className="text-yellow-400 font-black">{players[0].xp || 0} XP</p>
                  <p className="text-gray-500 text-[9px] font-bold uppercase tracking-widest mt-1">{players[0].wins || 0} Booyahs</p>
                </div>

                {/* Rank 3 */}
                <div className="w-full md:w-48 bg-white/[0.03] border border-amber-700/40 rounded-t-3xl p-6 flex flex-col items-center h-44 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-amber-700/10 to-transparent" />
                  <span className="text-2xl mb-2">🥉</span>
                  <div className="w-14 h-14 bg-gradient-to-br from-amber-600 to-amber-800 rounded-full flex items-center justify-center font-black text-white text-lg shadow-lg">
                    {players[2].username.charAt(0).toUpperCase()}
                  </div>
                  <p className="mt-3 font-black text-sm truncate w-full text-center text-white">{players[2].username}</p>
                  <p className="text-orange-400 font-black text-xs mt-1">{players[2].xp || 0} XP</p>
                  <p className="text-gray-600 text-[9px] font-bold uppercase tracking-widest mt-1">{players[2].wins || 0} Booyahs</p>
                </div>
              </div>
            )}

            {/* Full Table */}
            <div className="bg-[#0f1117] border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl max-w-5xl mx-auto">
              <div className="px-8 py-5 border-b border-white/[0.06] flex items-center justify-between">
                <div>
                  <p className="text-white font-black text-lg">Player Rankings</p>
                  <p className="text-gray-500 text-xs font-bold">Free Fire MAX · All Modes</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 font-bold">
                  <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                  Live Rankings
                </div>
              </div>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-black/30 border-b border-white/[0.06]">
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">Rank</th>
                    <th className="px-8 py-4 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">Player</th>
                    <th className="px-8 py-4 text-center text-[10px] font-black text-gray-500 uppercase tracking-widest">Booyahs 🏆</th>
                    <th className="px-8 py-4 text-right text-[10px] font-black text-orange-500 uppercase tracking-widest">XP Power</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {players.map((player, index) => {
                    const medal = rankMedal(index);
                    return (
                      <tr key={player._id} className={`hover:bg-white/[0.03] transition-colors group ${index === 0 ? 'bg-yellow-500/[0.05]' : ''}`}>
                        <td className="px-8 py-5 whitespace-nowrap">
                          <span className={`text-xl font-black ${medal.color} ${medal.glow}`}>{medal.icon}</span>
                        </td>
                        <td className="px-8 py-5 whitespace-nowrap">
                          <div className="flex items-center gap-4">
                            <div className={`w-11 h-11 rounded-full flex items-center justify-center font-black text-white shadow-lg text-base ${
                              index === 0 ? 'bg-gradient-to-br from-yellow-400 to-orange-500' :
                              index === 1 ? 'bg-gradient-to-br from-gray-400 to-gray-600' :
                              index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-800' :
                              'bg-gradient-to-br from-indigo-500 to-purple-600'
                            }`}>
                              {player.username?.charAt(0)?.toUpperCase()}
                            </div>
                            <div>
                              <p className="text-white font-bold group-hover:text-orange-300 transition-colors">{player.username}</p>
                              <p className="text-gray-600 text-xs">ID: {player._id?.substring(0, 8).toUpperCase()}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <span className="text-white font-black">{player.wins || 0}</span>
                          <span className="text-gray-600 text-xs ml-1">wins</span>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <span className="text-orange-400 font-black text-xl tabular-nums">{player.xp || 0}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {players.length === 0 && (
                <div className="py-24 text-center">
                  <span className="text-5xl block mb-4 opacity-30">🎮</span>
                  <p className="text-gray-500 font-bold text-lg">No players ranked yet.</p>
                  <p className="text-gray-600 text-sm mt-1">Enroll in tournaments to earn XP and rank up!</p>
                </div>
              )}
            </div>

            {/* FF Scoring guide */}
            <div className="mt-12 max-w-5xl mx-auto bg-[#0f1117] border border-white/[0.08] rounded-3xl p-8">
              <h3 className="text-white font-black text-sm uppercase tracking-widest mb-5">Free Fire MAX Scoring System</h3>
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <p className="text-orange-400 text-[10px] font-black uppercase tracking-widest mb-3">🎯 Placement Points</p>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.entries(PLACEMENT_PTS).map(([rank, pts]) => (
                      <div key={rank} className={`px-3 py-2 rounded-lg border text-center ${parseInt(rank) === 1 ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-white/[0.03] border-white/[0.06]'}`}>
                        <p className={`text-[9px] font-black uppercase ${parseInt(rank) === 1 ? 'text-yellow-400' : 'text-gray-500'}`}>#{rank}</p>
                        <p className={`font-black text-sm ${parseInt(rank) === 1 ? 'text-yellow-400' : 'text-white'}`}>{pts}pts</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col justify-between">
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-5 text-center">
                    <p className="text-rose-400 text-[10px] font-black uppercase tracking-widest mb-1">⚔️ Kill Points</p>
                    <p className="text-4xl font-black text-white">1</p>
                    <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-1">Per elimination</p>
                  </div>
                  <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 text-center mt-3">
                    <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Total Score</p>
                    <p className="text-white font-black text-sm mt-1">Placement Pts + Kill Pts</p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;