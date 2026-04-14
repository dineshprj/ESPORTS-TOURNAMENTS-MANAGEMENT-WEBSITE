import React, { useState, useEffect, useContext } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const TeamDetails = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('overview');
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    fetchTeamDetails();
  }, [id]);

  const fetchTeamDetails = async () => {
    try {
      const response = await fetch(`/api/teams/${id}`);
      const data = await response.json();
      setTeam(data);
    } catch (error) {
      console.error('Error fetching team:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinTeam = async () => {
    if (!user) return alert('You must be logged in to join a team.');
    setJoining(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/teams/${id}/join`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        alert('Successfully joined the team!');
        fetchTeamDetails();
      } else {
        alert(data.message || 'Error joining team');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Network error while joining.');
    } finally {
      setJoining(false);
    }
  };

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

  if (!team) {
    return (
      <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center text-white text-center">
        <span className="text-8xl opacity-30 mb-6">⚠️</span>
        <h1 className="text-5xl font-black uppercase tracking-tight">Signal Lost</h1>
        <p className="text-xl text-gray-500 mt-4 max-w-md">This faction could not be located on the server. They may have disbanded.</p>
        <Link to="/teams" className="mt-8 px-8 py-4 bg-indigo-600 rounded-xl font-bold hover:bg-indigo-500 transition-colors">Return to Directory</Link>
      </div>
    );
  }

  const isMember = user && team.members?.some(m => m._id === user.id || m.username === user.username);
  const isCaptain = user && team.captain?._id === user.id;
  const isFull = team.members?.length >= (team.maxMembers || 5);

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-32">
      {/* Massive Cinematic Team Header */}
      <div className="relative h-[600px] w-full overflow-hidden border-b border-indigo-500/20 group">
        {/* Dynamic Background */}
        <div className="absolute inset-0 bg-black">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?ixlib=rb-1.2.1&auto=format&fit=crop&w=1950&q=80')] bg-cover bg-center opacity-30 filter grayscale mix-blend-screen transform scale-105 group-hover:scale-100 transition-transform duration-[20s]"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/80 to-transparent"></div>
          {/* Tech lines */}
          <div className="absolute inset-0 z-0 opacity-[0.1]" style={{ backgroundImage: 'linear-gradient(to right, #4f46e5 1px, transparent 1px)', backgroundSize: '100px 100px' }}></div>
        </div>
        
        <div className="absolute bottom-0 w-full z-10 container mx-auto px-4 pb-16 pt-32 flex flex-col justify-end h-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="flex flex-col md:flex-row items-start md:items-center space-y-6 md:space-y-0 md:space-x-8">
              {/* Massive Team Logo Box */}
              <div className="w-40 h-40 bg-[#0e0e12]/80 backdrop-blur-xl border border-white/10 shadow-[0_0_50px_rgba(79,70,229,0.5)] flex items-center justify-center text-7xl rounded-3xl relative">
                <div className="absolute -inset-0.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl blur opacity-30"></div>
                <div className="relative z-10">{team.logo || '🎮'}</div>
              </div>
              
              <div>
                <div className="flex items-center space-x-4 mb-2">
                  <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-full text-xs font-bold uppercase tracking-widest">
                    {team.game} Roster
                  </span>
                  <span className={`flex items-center space-x-2 px-3 py-1 bg-[#13131a] border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest ${team.status === 'active' ? 'text-green-500' : 'text-yellow-500'}`}>
                    <span className={`w-2 h-2 rounded-full ${team.status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`}></span>
                    <span>{team.status || 'Active'}</span>
                  </span>
                </div>
                
                <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 tracking-tighter drop-shadow-2xl">
                  {team.name}
                </h1>
              </div>
            </div>
            
            {/* Join/Manage Action Console */}
            <div className="bg-[#0e0e12]/80 backdrop-blur-xl border border-white/10 p-6 rounded-3xl min-w-[300px] shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">Roster Capacity</p>
                  <p className="text-3xl font-black text-white">{team.members?.length || 0} <span className="text-gray-600">/ {team.maxMembers || 5}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">Win Rate</p>
                  <p className="text-3xl font-black text-indigo-400">
                     {team.wins + team.losses > 0 ? Math.round((team.wins / (team.wins + team.losses)) * 100) : 0}%
                  </p>
                </div>
              </div>

              {isCaptain ? (
                <Link to={`/teams/${id}/edit`} className="w-full block text-center px-6 py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-sm hover:bg-gray-200 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.2)]">
                  Access Command Console
                </Link>
              ) : isMember ? (
                <button disabled className="w-full px-6 py-4 bg-green-500/10 text-green-500 border border-green-500/30 rounded-xl font-black uppercase tracking-widest text-sm cursor-not-allowed">
                  ✓ Active Roster Member
                </button>
              ) : (
                <button 
                  onClick={handleJoinTeam}
                  disabled={joining || isFull}
                  className={`w-full px-6 py-4 rounded-xl font-black uppercase tracking-widest text-sm transition-all shadow-[0_0_30px_rgba(79,70,229,0.3)] ${
                    isFull 
                      ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700' 
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:scale-[1.02]'
                  }`}
                >
                  {joining ? 'Connecting...' : isFull ? 'Roster is Locked' : 'Request to Join'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modern Tab Navigation Array */}
      <div className="container mx-auto px-4 mt-8 relative z-30">
        <div className="flex overflow-x-auto hide-scrollbar space-x-1 border-b border-white/5 pb-1 mb-12">
          {['overview', 'members', 'matches', 'statistics'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-8 py-4 relative font-bold uppercase tracking-widest text-sm transition-all duration-300 ${
                activeTab === tab
                  ? 'text-white'
                  : 'text-gray-600 hover:text-gray-300'
              }`}
            >
              {tab}
              {/* Active Tab Glowing Line underline */}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 w-full h-[3px] bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,1)]"></div>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content Rendering Container */}
        <div className="min-h-[400px]">
          
          {/* OVERVIEW PANEL */}
          {activeTab === 'overview' && (
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Left Column - Details */}
              <div className="lg:col-span-2 space-y-8">
                <div className="bg-[#0e0e12] border border-white/10 rounded-[2rem] p-10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-[60px] pointer-events-none"></div>
                  <h2 className="text-3xl font-black text-white mb-6 flex items-center">
                    <span className="w-4 h-4 bg-indigo-500 mr-4"></span>
                    ORGANIZATION MANIFESTO
                  </h2>
                  <p className="text-gray-400 leading-loose text-lg font-light">
                    {team.description || "This faction has not provided official public intel regarding their methodologies or goals. They operate in silence, letting their gameplay speak."}
                  </p>
                </div>
                
                {/* Visual Stats Row */}
                <h3 className="text-xl font-bold text-gray-500 uppercase tracking-widest mt-10 mb-6 pl-2">Performance Metrics</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Total Matches Card */}
                  <div className="bg-gradient-to-br from-[#13131a] to-[#0e0e12] border border-white/5 rounded-3xl p-8 hover:border-indigo-500/30 transition-colors">
                    <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-4">Total Engagements</p>
                    <div className="flex items-end space-x-4">
                      <p className="text-6xl font-black text-white leading-none">{(team.wins || 0) + (team.losses || 0)}</p>
                      <p className="text-sm font-bold text-gray-600 mb-1">Matches</p>
                    </div>
                  </div>
                  {/* Wins Card */}
                  <div className="bg-gradient-to-br from-[#13131a] to-[#0e0e12] border border-white/5 rounded-3xl p-8 hover:border-green-500/30 transition-colors">
                    <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-4">Victories</p>
                    <div className="flex items-end space-x-4">
                      <p className="text-6xl font-black text-green-400 leading-none">{team.wins || 0}</p>
                      <p className="text-sm font-bold text-gray-600 mb-1">Wins</p>
                    </div>
                  </div>
                  {/* Losses Card */}
                  <div className="bg-gradient-to-br from-[#13131a] to-[#0e0e12] border border-white/5 rounded-3xl p-8 hover:border-red-500/30 transition-colors">
                    <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-4">Defeats</p>
                    <div className="flex items-end space-x-4">
                      <p className="text-6xl font-black text-red-500 leading-none">{team.losses || 0}</p>
                      <p className="text-sm font-bold text-gray-600 mb-1">Losses</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Directory Actions */}
              <div>
                <div className="bg-[#0e0e12] border border-white/10 rounded-[2rem] p-8 sticky top-28 shadow-2xl">
                  <h2 className="text-sm font-bold text-gray-500 uppercase tracking-[0.2em] mb-8">System Links</h2>
                  <div className="space-y-4">
                    {isCaptain && (
                      <button className="w-full flex items-center justify-between p-5 bg-[#17171f] hover:bg-white text-gray-400 hover:text-black rounded-2xl transition-all font-bold group">
                        <span className="flex items-center space-x-4">
                           <span className="text-xl">📡</span>
                           <span className="uppercase tracking-widest text-xs">Transmit Invite</span>
                        </span>
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-[-10px] group-hover:translate-x-0">→</span>
                      </button>
                    )}
                    <Link to="/tournaments" className="w-full flex items-center justify-between p-5 bg-[#17171f] hover:bg-white text-gray-400 hover:text-black rounded-2xl transition-all font-bold group">
                      <span className="flex items-center space-x-4">
                         <span className="text-xl">🏆</span>
                         <span className="uppercase tracking-widest text-xs">Tournament Database</span>
                      </span>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-[-10px] group-hover:translate-x-0">→</span>
                    </Link>
                    <Link to="/matches/live" className="w-full flex items-center justify-between p-5 bg-[#17171f] hover:bg-white text-gray-400 hover:text-black rounded-2xl transition-all font-bold group">
                      <span className="flex items-center space-x-4">
                         <span className="text-xl">📺</span>
                         <span className="uppercase tracking-widest text-xs">Spectate Live Stream</span>
                      </span>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity transform translate-x-[-10px] group-hover:translate-x-0">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MEMBERS ROSTER PANEL */}
          {activeTab === 'members' && (
            <div className="bg-[#0e0e12] border border-white/5 rounded-[2rem] p-10">
              <div className="flex items-center justify-between mb-12">
                 <h3 className="text-3xl font-black text-white flex items-center">
                    <span className="w-4 h-4 bg-indigo-500 mr-4"></span>
                    ACTIVE ROSTER
                 </h3>
                 <span className="text-4xl font-black text-gray-800 tracking-tighter">
                   {team.members?.length || 0} / {team.maxMembers || 5}
                 </span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {team.members?.map((member, index) => (
                  <div key={member._id} className="relative group bg-[#13131a] rounded-3xl p-2 border border-white/[0.03] hover:border-indigo-500/50 hover:shadow-[0_0_30px_rgba(79,70,229,0.2)] transition-all duration-300 transform hover:-translate-y-2">
                    
                    {/* Inner glowing card */}
                    <div className="relative bg-[#0e0e12] rounded-[1.25rem] h-full p-8 flex flex-col items-center justify-center text-center overflow-hidden">
                      {/* Captain Ribbon */}
                      {member._id === team.captain?._id && (
                        <div className="absolute top-0 right-0 w-0 h-0 border-t-[40px] border-l-[40px] border-t-yellow-500 border-l-transparent flex items-start justify-end px-1 py-1 z-20">
                          <span className="absolute top-[-38px] right-2 text-xs">👑</span>
                        </div>
                      )}
                      
                      {/* Avatar Hologram effect */}
                      <div className="relative w-28 h-28 mb-6 group-hover:scale-110 transition-transform duration-500">
                        <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-[20px] group-hover:bg-indigo-500/40"></div>
                        <div className="absolute inset-2 border border-white/10 rounded-full"></div>
                        <div className="absolute inset-4 bg-gradient-to-br from-indigo-900 to-black rounded-full border-2 border-indigo-500 flex items-center justify-center font-black text-white text-4xl shadow-inset z-10">
                          {member.username?.charAt(0).toUpperCase() || 'P'}
                        </div>
                      </div>
                      
                      {/* Player Info */}
                      <p className="text-2xl font-black text-white capitalize mb-1 group-hover:text-indigo-400 transition-colors">{member.username}</p>
                      
                      <div className="px-3 py-1 bg-[#1a1a24] rounded-sm mt-3 border border-white/5">
                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500">
                           {member._id === team.captain?._id ? 'Commander' : `Operative 0${index+1}`}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Empty Slots */}
                {[...Array(Math.max(0, (team.maxMembers || 5) - (team.members?.length || 0)))].map((_, i) => (
                  <div key={`empty-${i}`} className="bg-[#0b0b0e] rounded-3xl p-8 border-2 border-dashed border-white/10 flex flex-col items-center justify-center text-center opacity-50">
                    <div className="w-20 h-20 rounded-full border border-gray-800 flex items-center justify-center mb-4">
                       <span className="text-2xl opacity-30">🔒</span>
                    </div>
                    <p className="text-gray-600 font-bold uppercase tracking-widest text-xs">Vacant Slot</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EMPTY STATES for Data Panels */}
          {(activeTab === 'matches' || activeTab === 'statistics') && (
            <div className="bg-[#0e0e12] border border-white/5 rounded-[2rem] p-32 text-center relative overflow-hidden">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[200px] opacity-[0.02] pointer-events-none">
                {activeTab === 'matches' ? '⚔️' : '📊'}
              </div>
              <div className="relative z-10">
                <div className="w-24 h-24 mx-auto mb-8 border border-white/10 rounded-2xl bg-[#13131a] flex items-center justify-center shadow-lg">
                   <span className="text-4xl text-indigo-500">{activeTab === 'matches' ? '⚔️' : '📊'}</span>
                </div>
                <h3 className="text-4xl font-black text-white mb-4 uppercase tracking-tight">
                  No {activeTab} Data Retrieved
                </h3>
                <p className="text-xl text-gray-500 font-light max-w-xl mx-auto leading-relaxed">
                  {activeTab === 'matches' && "This faction hasn't engaged in any sanctioned match lobbies on the platform yet. Awaiting initialization."}
                  {activeTab === 'statistics' && "Advanced telemetry algorithms require a minimum of 5 official matches to generate robust analytics."}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamDetails;