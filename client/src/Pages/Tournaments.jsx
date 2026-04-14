import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const Tournaments = () => {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchTournaments();
    // Refresh every 30s — prize pools and slots update dynamically
    const interval = setInterval(fetchTournaments, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchTournaments = async () => {
    try {
      const response = await fetch('/api/tournaments');
      const data = await response.json();
      setTournaments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching tournaments:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTournaments = tournaments.filter(t => {
    const matchesStatus = filter === 'all' || t.status === filter;
    const matchesMode   = modeFilter === 'all' || t.game === modeFilter;
    const matchesSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          t.game.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesMode && matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <div className="relative w-24 h-24">
           <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
           <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-24">
      
      {/* Immersive Cyberpunk Hero Section */}
      <div className="relative pt-[180px] pb-32 overflow-hidden">
        {/* Animated Tech Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[#070709] z-0"></div>
          {/* Glowing Orbs */}
          <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-purple-600/30 rounded-full blur-[120px] mix-blend-screen animate-pulse"></div>
          <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-indigo-600/20 rounded-full blur-[100px] mix-blend-screen"></div>
          
          {/* Hex/Grid Pattern overlay */}
          <div className="absolute inset-0 z-10 opacity-[0.05]" 
               style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#070709] to-transparent z-20"></div>
        </div>
        
        <div className="relative z-30 container mx-auto px-4 mt-8">
          <div className="text-center max-w-4xl mx-auto">
            <span className="text-indigo-500 font-bold tracking-[0.3em] uppercase text-sm mb-4 block animate-bounce">Live Operations</span>
            <h1 className="text-6xl md:text-8xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 tracking-tight leading-none drop-shadow-lg">
              CLASH. <br/><span className="text-indigo-500">CONQUER.</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 font-light mx-auto mb-12 max-w-2xl">
              Engage in sanctioned tournament lobbies. Secure your legacy, dominate the bracket, and claim the ultimate prize.
            </p>
          </div>
        </div>
      </div>

      {/* Floating UI Search & Filter Console */}
      <div className="container mx-auto px-4 relative z-40 -mt-24 mb-16">
        <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2.5rem] p-4 md:p-6 border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col lg:flex-row gap-6 items-center">
            
            {/* Search Input */}
            <div className="relative flex-grow w-full">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </div>
              <input
                type="text"
                placeholder="Search tournaments, games, events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-16 pr-6 py-5 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium text-lg shadow-inner"
              />
            </div>
            
            {/* Status Filter Tabs */}
            <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5 w-full lg:w-auto h-full overflow-x-auto no-scrollbar">
              {['all', 'upcoming', 'ongoing', 'completed'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-8 py-4 rounded-xl font-bold uppercase tracking-widest text-xs transition-all duration-300 min-w-[120px] ${
                    filter === f 
                      ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)] scale-100'
                      : 'text-gray-500 hover:text-white hover:bg-white/5 scale-95'
                  }`}
                >
                  {f === 'ongoing' ? '● Live' : f}
                </button>
              ))}
            </div>

          </div>

          {/* ── Game Mode Filter Row ── */}
          <div className="mt-4 flex flex-wrap gap-2 px-2">
            <span className="text-gray-600 text-[10px] font-black uppercase tracking-widest self-center mr-1">Mode:</span>
            {[
              { key: 'all',                label: '🎮 All Modes' },
              { key: 'Full Map - Solo',    label: '🎯 Solo' },
              { key: 'Full Map - Duo',     label: '👥 Duo' },
              { key: 'Full Map - Squad',   label: '🛡️ Squad' },
              { key: 'Clash Squad 4v4',    label: '⚔️ Clash Squad' },
            ].map(m => (
              <button
                key={m.key}
                onClick={() => setModeFilter(m.key)}
                className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition-all duration-200 ${
                  modeFilter === m.key
                    ? 'bg-purple-600/30 border-purple-500/60 text-purple-300 shadow-[0_0_12px_rgba(147,51,234,0.3)]'
                    : 'bg-white/[0.03] border-white/[0.06] text-gray-500 hover:text-white hover:border-white/20'
                }`}
              >
                {m.label}
              </button>
            ))}
            {/* Live count badge */}
            <span className="ml-auto self-center text-gray-600 text-xs font-bold">
              {filteredTournaments.length} tournament{filteredTournaments.length !== 1 ? 's' : ''} found
            </span>
          </div>

        </div>
      </div>

      {/* Dynamic Tournament Grid */}
      <div className="container mx-auto px-4 relative z-40">
        {filteredTournaments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredTournaments.map(tournament => (
              <Link 
                to={`/tournaments/${tournament._id}`} 
                key={tournament._id} 
                className="group relative bg-[#0e0e12] rounded-[2.5rem] border border-white/[0.05] hover:border-indigo-500/50 hover:-translate-y-2 transition-all duration-500 block overflow-hidden shadow-2xl"
              >
                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 blur-[60px] transition-opacity duration-500 pointer-events-none z-0"></div>
                
                {/* Thumbnail / Header */}
                <div className="h-56 relative overflow-hidden">
                  <div className={`absolute inset-0 bg-gradient-to-br transition-all duration-700 group-hover:scale-110 ${
                    tournament.status === 'ongoing' ? 'from-green-600/40 to-emerald-900/60' :
                    tournament.status === 'completed' ? 'from-gray-800 to-black' :
                    'from-indigo-600/40 to-purple-900/60'
                  }`}></div>
                  
                  {/* Decorative game art placeholder */}
                  <div className="absolute inset-0 opacity-20 mix-blend-overlay bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80')] bg-cover bg-center"></div>

                  <div className="absolute top-6 right-6">
                    <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-md border ${
                      tournament.status === 'ongoing' ? 'bg-green-500/20 text-green-400 border-green-500/50 animate-pulse' :
                      tournament.status === 'upcoming' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/50' :
                      'bg-white/10 text-gray-400 border-white/20'
                    }`}>
                      {tournament.status === 'ongoing' ? 'Live Operations' : tournament.status}
                    </span>
                  </div>

                  <div className="absolute bottom-6 left-8">
                    <h3 className="text-3xl font-black text-white mb-1 group-hover:text-indigo-400 transition-colors uppercase tracking-tight">{tournament.name}</h3>
                    <div className="flex items-center space-x-2">
                       <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                       <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{tournament.game}</p>
                    </div>
                  </div>
                </div>
                
                <div className="p-8 relative z-10 bg-[#0e0e12]">
                  <div className="grid grid-cols-3 gap-2 mb-8">
                    <div className="bg-[#13131a] rounded-2xl p-3 border border-white/5 group-hover:border-yellow-500/20 transition-colors relative overflow-hidden">
                      <p className="text-gray-500 text-[9px] uppercase tracking-widest font-black mb-1">
                        {tournament.entryFee > 0 ? '🔥 Live Prize' : 'Prize'}
                      </p>
                      {(() => {
                        if (!tournament.entryFee || tournament.entryFee === 0) {
                          return <p className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-yellow-600 truncate">{tournament.prize}</p>;
                        }
                        const collected = (tournament.teams?.length || 0) * tournament.entryFee;
                        const winnersPool = Math.round(collected * 0.85);
                        return (
                          <p className="text-sm font-black text-yellow-400 truncate">
                            ₹{winnersPool.toLocaleString('en-IN')}
                          </p>
                        );
                      })()}
                    </div>
                    <div className="bg-[#13131a] rounded-2xl p-3 border border-white/5 group-hover:border-indigo-500/20 transition-colors">
                      <p className="text-gray-500 text-[9px] uppercase tracking-widest font-black mb-1">Entry Fee</p>
                      <p className={`text-sm md:text-base font-black ${tournament.entryFee ? 'text-green-400' : 'text-indigo-400'}`}>
                        {tournament.entryFee ? `₹${tournament.entryFee}` : 'FREE'}
                      </p>
                    </div>
                    <div className="bg-[#13131a] rounded-2xl p-3 border border-white/5 group-hover:border-indigo-500/20 transition-colors relative overflow-hidden">
                      <div className="absolute inset-0 bg-indigo-500/5 z-0"></div>
                      <div className="relative z-10">
                        {(() => {
                          const ppt = tournament.playersPerTeam || (
                            tournament.game === 'Full Map - Solo' ? 1 :
                            tournament.game === 'Full Map - Duo' ? 2 :
                            (tournament.game === 'Full Map - Squad' || tournament.game === 'Clash Squad 4v4') ? 4 : 1
                          );
                          const totalPlayers = (tournament.maxTeams || 0) * ppt;
                          const filledPlayers = (tournament.teams?.length || 0) * ppt;
                          const leftPlayers = totalPlayers - filledPlayers;
                          return (
                            <>
                              <p className="text-indigo-400/80 text-[9px] uppercase tracking-widest font-black mb-1">Players Left</p>
                              <p className={`text-sm md:text-base font-black ${leftPlayers === 0 ? 'text-rose-400' : 'text-white'}`}>
                                {leftPlayers === 0 ? 'FULL' : leftPlayers}
                              </p>
                              <p className="text-[8px] text-gray-600 font-bold mt-0.5">{totalPlayers} total</p>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between group-hover:translate-x-2 transition-transform duration-300">
                    <span className="text-xs font-black uppercase tracking-[0.3em] text-indigo-500">
                      {tournament.status === 'upcoming' ? 'Book Slot & Enroll' : 'View Details'}
                    </span>
                    <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="max-w-4xl mx-auto bg-white/[0.02] backdrop-blur-2xl rounded-[3rem] border border-white/10 p-20 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>
            
            <div className="relative z-10 w-40 h-40 mx-auto mb-10 border-2 border-dashed border-white/20 rounded-full flex items-center justify-center bg-black/40">
              <span className="text-6xl opacity-30">🏆</span>
            </div>

            <h2 className="text-4xl font-black text-white mb-6 uppercase tracking-tight">System Outage</h2>
            <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed font-light">
              We couldn't detect any active tournament signatures matching your current filter. The arena is quiet... for now.
            </p>

            <button 
              onClick={() => { setFilter('all'); setModeFilter('all'); setSearchTerm(''); }}
              className="px-10 py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-105 hover:bg-indigo-400 hover:text-white transition-all duration-300 shadow-[0_0_40px_rgba(255,255,255,0.15)]"
            >
              Reset Scanners
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Tournaments;
