import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const Teams = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGame, setSelectedGame] = useState('All Modes');
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  const games = [
    'All Modes', 
    'Clash Squad 4v4', 
    'Full Map - Solo', 
    'Full Map - Duo', 
    'Full Map - Squad'
  ];

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await fetch('/api/teams');
      const data = await response.json();
      setTeams(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTeams = teams.filter(team => {
    const matchesSearch = team.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGame = selectedGame === 'All Modes' || team.game === selectedGame;
    return matchesSearch && matchesGame;
  });

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-24">
      
      {/* Immersive Cyberpunk Hero Section */}
      <div className="relative pt-[180px] pb-32 overflow-hidden">
        {/* Animated Tech Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[#070709] z-0"></div>
          {/* Glowing Orbs */}
          <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-600/30 rounded-full blur-[120px] mix-blend-screen animate-pulse"></div>
          <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-purple-600/20 rounded-full blur-[100px] mix-blend-screen"></div>
          
          {/* Hex/Grid Pattern overlay */}
          <div className="absolute inset-0 z-10 opacity-[0.05]" 
               style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#070709] to-transparent z-20"></div>
        </div>
        
        <div className="relative z-30 container mx-auto px-4 mt-8">
          <div className="text-center max-w-4xl mx-auto">
            <span className="text-indigo-500 font-bold tracking-[0.3em] uppercase text-sm mb-4 block">Official Rosters</span>
            <h1 className="text-6xl md:text-8xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 tracking-tight leading-none drop-shadow-lg">
              ORGANIZE. <br/><span className="text-indigo-500">DOMINATE.</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 font-light mx-auto mb-12 max-w-2xl">
              Discover elite factions, scout the best talent, or forge your own legacy in the ultimate competitive ecosystem.
            </p>
          </div>
        </div>
      </div>

      {/* Floating UI Search Console */}
      <div className="container mx-auto px-4 relative z-40 -mt-24 mb-16">
        <div className="bg-white/[0.02] backdrop-blur-2xl rounded-[2rem] p-4 md:p-6 border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            
            {/* Search Input */}
            <div className="relative flex-grow w-full">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </div>
              <input
                type="text"
                placeholder="Search orgs, teams, names..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-16 pr-6 py-5 bg-black/40 border border-white/5 rounded-2xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all font-medium text-lg shadow-inner"
              />
            </div>
            
            {/* Game Filter */}
            <div className="relative w-full md:w-auto min-w-[200px]">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
              <select
                value={selectedGame}
                onChange={(e) => setSelectedGame(e.target.value)}
                className="w-full pl-14 pr-10 py-5 bg-black/40 border border-white/5 rounded-2xl text-white appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 hover:bg-black/60 transition-all font-medium text-lg cursor-pointer"
              >
                {games.map(game => (
                  <option key={game} value={game} className="bg-gray-900">{game}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>

            {/* Create Button */}
            <Link
              to="/teams/create"
              className="w-full md:w-auto px-10 py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-105 hover:bg-indigo-400 hover:text-white transition-all duration-300 shadow-[0_0_40px_rgba(255,255,255,0.1)] hover:shadow-[0_0_40px_rgba(99,102,241,0.4)] flex items-center justify-center flex-shrink-0"
            >
              <span className="text-xl mr-3 leading-none">+</span>
              Create Roster
            </Link>
          </div>
        </div>
      </div>

      {/* Dynamic Team Grid */}
      <div className="container mx-auto px-4 relative z-40">
        {loading ? (
          <div className="flex justify-center items-center h-64">
             <div className="relative w-24 h-24">
               <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
               <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
             </div>
          </div>
        ) : filteredTeams.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredTeams.map((team) => (
              <Link 
                to={`/teams/${team._id}`} 
                key={team._id} 
                className="group relative bg-[#0e0e12] rounded-3xl p-1 border border-white/[0.05] hover:border-indigo-500/50 hover:-translate-y-2 transition-all duration-500 block overflow-hidden"
              >
                {/* Glow drop shadow on hover */}
                <div className="absolute inset-0 bg-indigo-500/20 opacity-0 group-hover:opacity-100 blur-[40px] transition-opacity duration-500 pointer-events-none z-0"></div>
                
                <div className="relative bg-[#0e0e12] rounded-[1.35rem] p-6 h-full flex flex-col z-10 overflow-hidden group-hover:bg-[#13131a] transition-colors duration-300">
                  
                  {/* Background game icon watermark (Free Fire thematic) */}
                  <div className="absolute -right-8 -bottom-8 text-8xl opacity-[0.03] group-hover:opacity-[0.06] group-hover:scale-110 transition-all duration-500 pointer-events-none transform -rotate-12">
                     {team.game?.includes('Full Map') ? '🗺️' : '⚔️'}
                  </div>

                  {/* Header Row */}
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-gray-800 to-black border border-white/10 rounded-2xl flex items-center justify-center text-2xl shadow-inner group-hover:shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all">
                        {team.logo || '🎮'}
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-white group-hover:text-indigo-400 transition-colors">{team.name}</h3>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">{team.game}</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Status & Desc */}
                  <p className="text-gray-400 text-sm mb-8 line-clamp-2 leading-relaxed flex-grow">
                    {team.description || 'This team has not provided an official manifesto.'}
                  </p>

                  {/* Footer Stats Row */}
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
                    {/* Active/Recruiting Badge */}
                    <div className="flex items-center space-x-2">
                       <span className={`w-2 h-2 rounded-full animate-pulse ${team.status === 'active' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                       <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                         {team.status || 'Active'}
                       </span>
                    </div>

                    {/* Member Avatars */}
                    <div className="flex items-center">
                      <div className="flex -space-x-3 mr-3">
                        {[...Array(Math.min(3, team.members?.length || 1))].map((_, i) => (
                          <div key={i} className="w-8 h-8 rounded-full bg-indigo-900 border-2 border-[#0e0e12] flex items-center justify-center text-[10px] text-white font-bold relative z-[3] group-hover:border-[#13131a] transition-colors">
                            P{i+1}
                          </div>
                        ))}
                      </div>
                      <div className="text-xs font-bold text-gray-400">
                        {team.members?.length || 0}
                        <span className="opacity-50">/</span>
                        {team.maxMembers || 5}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="max-w-4xl mx-auto mt-12 bg-white/[0.02] backdrop-blur-xl rounded-[3rem] border border-white/10 p-20 text-center shadow-2xl relative overflow-hidden">
            {/* Massive decorative gradient orb inside empty state */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>
            
            <div className="relative z-10 w-40 h-40 mx-auto mb-10 border-2 border-dashed border-white/20 rounded-full flex items-center justify-center bg-black/40">
              <span className="text-6xl opacity-50">📡</span>
            </div>

            <h2 className="text-4xl font-black text-white mb-6 uppercase tracking-tight">No Factions Located</h2>
            <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              {searchTerm || selectedGame !== 'All Modes' 
                ? "Our scanners couldn't find any teams matching those exact parameters. Clear your filters or try another mode." 
                : "The frontier is empty. Become a pioneer by establishing the very first competitive roster on the platform."}
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <Link
                to="/teams/create"
                className="px-10 py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-105 hover:bg-indigo-500 transition-all duration-300 shadow-[0_0_30px_rgba(79,70,229,0.4)]"
              >
                Assemble Roster
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Teams;