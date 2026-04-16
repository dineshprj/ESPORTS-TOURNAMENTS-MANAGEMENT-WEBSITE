import React, { useState, useEffect, useContext } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

// ── Command Console Modal ────────────────────────────────────────────────────
const CommandConsoleModal = ({ isOpen, onClose, teamId, teamName }) => {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [copiedField, setCopiedField] = useState(null); // `${tid}_roomId` or `${tid}_password`

  useEffect(() => {
    if (!isOpen || !teamId) return;
    setLoading(true);
    setTournaments([]);
    fetchRoomData();
  }, [isOpen, teamId]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchRoomData = async () => {
    try {
      const token = localStorage.getItem('token');

      // Step 1: Get all tournaments this team is directly enrolled in
      const tRes = await fetch(`/api/tournaments/by-team/${teamId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!tRes.ok) {
        setTournaments([]);
        setLoading(false);
        return;
      }

      const enrolled = await tRes.json();

      if (enrolled.length === 0) {
        setTournaments([]);
        setLoading(false);
        return;
      }

      // Step 2: Fetch room credentials for each enrolled tournament
      const results = await Promise.all(
        enrolled.map(async (t) => {
          try {
            const rRes = await fetch(`/api/tournaments/${t._id}/room-access`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ teamId })
            });
            const roomData = rRes.ok ? await rRes.json() : null;
            return { ...t, roomData };
          } catch {
            return { ...t, roomData: null };
          }
        })
      );

      setTournaments(results);
    } catch (err) {
      console.error('Command console fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const copy = (text, key) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />

      {/* Panel */}
      <div className="relative bg-[#0d0d14] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
        style={{ maxHeight: '85vh', overflowY: 'auto' }}>

        {/* Header */}
        <div className="bg-[#080810] px-7 py-5 border-b border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600/20 border border-indigo-500/30 rounded-xl flex items-center justify-center text-lg">
              📡
            </div>
            <div>
              <p className="text-white font-black text-sm">Command Console</p>
              <p className="text-gray-600 text-[10px] uppercase tracking-widest">{teamName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {loading ? (
            <div className="py-14 flex flex-col items-center gap-4">
              <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              <p className="text-gray-600 text-sm">Connecting to server...</p>
            </div>
          ) : tournaments.length === 0 ? (
            <div className="py-14 text-center space-y-3">
              <div className="w-14 h-14 bg-white/[0.03] border border-white/[0.06] rounded-2xl flex items-center justify-center mx-auto text-2xl">🏆</div>
              <p className="text-gray-400 font-bold text-sm">No Active Tournament Enrollments</p>
              <p className="text-gray-600 text-xs max-w-xs mx-auto">
                This team hasn't been enrolled in any upcoming or live tournaments yet.
              </p>
              <Link to="/tournaments"
                onClick={onClose}
                className="inline-block mt-2 text-[10px] font-black uppercase tracking-widest text-indigo-400 border border-indigo-500/20 px-4 py-2 rounded-full hover:bg-indigo-500/10 transition-all">
                Browse Tournaments →
              </Link>
            </div>
          ) : (
            tournaments.map((t) => {
              const roomData   = t.roomData;
              const hasCreds   = roomData?.hasCredentials;
              const statusColor = t.status === 'ongoing' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10';

              return (
                <div key={t._id} className="bg-[#111118] border border-white/[0.06] rounded-2xl overflow-hidden">
                  {/* Tournament header row */}
                  <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-white/[0.05]">
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-black text-sm truncate">{t.name}</p>
                      <p className="text-gray-600 text-[10px] uppercase mt-0.5">{t.game}</p>
                    </div>
                    <span className={`shrink-0 text-[9px] font-black px-2.5 py-1 rounded-full border uppercase tracking-widest ${statusColor}`}>
                      {t.status === 'ongoing' ? '🔴 Live' : t.status?.toUpperCase()}
                    </span>
                  </div>

                  {/* Credentials area */}
                  <div className="p-5">
                    {!roomData ? (
                      <div className="text-center py-3">
                        <p className="text-gray-600 text-xs">Could not load credentials</p>
                      </div>
                    ) : hasCreds ? (
                      <div className="space-y-3">
                        {/* Room ID */}
                        <div className="flex items-center justify-between bg-black/40 border border-white/[0.06] rounded-xl px-4 py-3 gap-3">
                          <div>
                            <p className="text-gray-600 text-[9px] font-black uppercase tracking-widest mb-0.5">Room ID</p>
                            <p className="text-white font-mono font-bold text-sm tracking-widest">{roomData.roomId}</p>
                          </div>
                          <button
                            onClick={() => copy(roomData.roomId, `${t._id}_roomId`)}
                            className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all border ${
                              copiedField === `${t._id}_roomId`
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-white/[0.03] text-gray-500 border-white/[0.06] hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {copiedField === `${t._id}_roomId` ? '✓ Copied' : 'Copy'}
                          </button>
                        </div>

                        {/* Password */}
                        <div className="flex items-center justify-between bg-black/40 border border-amber-500/10 rounded-xl px-4 py-3 gap-3">
                          <div>
                            <p className="text-gray-600 text-[9px] font-black uppercase tracking-widest mb-0.5">Password</p>
                            <p className="text-amber-300 font-mono font-bold text-sm tracking-widest">{roomData.password}</p>
                          </div>
                          <button
                            onClick={() => copy(roomData.password, `${t._id}_password`)}
                            className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all border ${
                              copiedField === `${t._id}_password`
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-white/[0.03] text-gray-500 border-white/[0.06] hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {copiedField === `${t._id}_password` ? '✓ Copied' : 'Copy'}
                          </button>
                        </div>

                        <p className="text-center text-[10px] text-gray-700 pt-1">
                          🔒 Do not share these credentials — team use only
                        </p>
                      </div>
                    ) : (
                      /* Pending state */
                      <div className="text-center py-4 space-y-2">
                        <div className="w-8 h-8 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center mx-auto text-sm">🔐</div>
                        <p className="text-indigo-300 font-bold text-xs">Enrolled — Awaiting Credentials</p>
                        <p className="text-gray-600 text-[10px] max-w-xs mx-auto leading-tight">
                          Room credentials will be shared by admin before the tournament starts.
                        </p>
                        <p className="text-[10px] text-gray-700">
                          📅 {new Date(t.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {!loading && tournaments.length > 0 && (
          <div className="px-6 pb-5">
            <button
              onClick={fetchRoomData}
              className="w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 border border-white/[0.06] hover:border-white/20 hover:text-gray-400 transition-all"
            >
              ↻ Refresh
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Main TeamDetails Component ────────────────────────────────────────────────
const TeamDetails = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab]     = useState('overview');
  const [team, setTeam]               = useState(null);
  const [loading, setLoading]         = useState(true);
  const [joining, setJoining]         = useState(false);
  const [joinError, setJoinError]     = useState('');
  const [consoleOpen, setConsoleOpen] = useState(false);

  useEffect(() => { fetchTeamDetails(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchTeamDetails = async () => {
    try {
      const response = await fetch(`/api/teams/${id}`);
      const data = await response.json();
      setTeam(data);
    } catch (err) {
      console.error('Error fetching team:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinTeam = async () => {
    if (!user) { setJoinError('You must be logged in to join a team.'); return; }
    setJoining(true); setJoinError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/teams/${id}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) fetchTeamDetails();
      else setJoinError(data.message || 'Could not join team');
    } catch { setJoinError('Network error. Please try again.'); }
    finally { setJoining(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full" />
        <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );

  if (!team) return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center text-white text-center px-4">
      <span className="text-7xl opacity-20 mb-6">⚠️</span>
      <h1 className="text-4xl font-black uppercase tracking-tight">Team Not Found</h1>
      <p className="text-gray-500 mt-3 max-w-sm">This team may have disbanded or the link is invalid.</p>
      <Link to="/teams" className="mt-6 px-6 py-3 bg-indigo-600 rounded-xl font-bold hover:bg-indigo-500 transition-colors">Back to Teams</Link>
    </div>
  );

  const isMember  = user && team.members?.some(m => m._id === user.id || m._id === user._id || m.username === user.username);
  const isCaptain = user && (team.captain?._id === user.id || team.captain?._id === user._id);
  const isFull    = (team.members?.length || 0) >= (team.maxMembers || 5);
  const winRate   = (team.wins || 0) + (team.losses || 0) > 0
    ? Math.round(((team.wins || 0) / ((team.wins || 0) + (team.losses || 0))) * 100)
    : 0;

  // Show console button if user is captain OR member (they need credentials too)
  const canAccessConsole = isMember || isCaptain;

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-32">

      {/* ── HERO HEADER ─────────────────────────────────────────────────── */}
      <div className="relative h-[520px] w-full overflow-hidden border-b border-indigo-500/10 group">
        {/* BG */}
        <div className="absolute inset-0 bg-black">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?ixlib=rb-1.2.1&auto=format&fit=crop&w=1950&q=80')] bg-cover bg-center opacity-20 grayscale mix-blend-screen transform scale-105 group-hover:scale-100 transition-transform duration-[20s]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/70 to-transparent" />
          <div className="absolute inset-0 opacity-[0.07]"
            style={{ backgroundImage: 'linear-gradient(to right, #4f46e5 1px, transparent 1px)', backgroundSize: '80px 80px' }} />
        </div>

        <div className="absolute bottom-0 w-full z-10 container mx-auto px-4 pb-12 flex flex-col justify-end h-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">

            {/* Team Identity */}
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              {/* Logo */}
              <div className="relative w-28 h-28 shrink-0">
                <div className="absolute -inset-0.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl blur opacity-40" />
                <div className="relative w-full h-full bg-[#0e0e12]/80 backdrop-blur-xl border border-white/10 rounded-2xl flex items-center justify-center text-5xl shadow-2xl">
                  {team.logo || '🎮'}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-full text-xs font-bold uppercase tracking-widest">
                    {team.game} Roster
                  </span>
                  <span className={`flex items-center gap-1.5 px-3 py-1 bg-black/40 border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest ${team.status === 'active' ? 'text-emerald-400' : 'text-yellow-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${team.status === 'active' ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
                    {team.status || 'Active'}
                  </span>
                </div>
                <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 tracking-tighter">
                  {team.name}
                </h1>
              </div>
            </div>

            {/* Action Panel */}
            <div className="bg-[#0e0e12]/80 backdrop-blur-xl border border-white/10 p-5 rounded-2xl min-w-[280px] shadow-2xl shrink-0">
              {/* Stats */}
              <div className="flex justify-between items-center mb-5 pb-4 border-b border-white/[0.06]">
                <div>
                  <p className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mb-1">Roster</p>
                  <p className="text-2xl font-black text-white tabular-nums">
                    {team.members?.length || 0} <span className="text-gray-700">/ {team.maxMembers || 5}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mb-1">Win Rate</p>
                  <p className="text-2xl font-black text-indigo-400 tabular-nums">{winRate}%</p>
                </div>
              </div>

              {/* Primary Action */}
              {canAccessConsole ? (
                <button
                  onClick={() => setConsoleOpen(true)}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-indigo-600/20 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>📡</span>
                  Access Command Console
                </button>
              ) : (
                <button
                  onClick={handleJoinTeam}
                  disabled={joining || isFull}
                  className={`w-full px-5 py-3.5 rounded-xl font-black uppercase tracking-widest text-xs transition-all ${
                    isFull
                      ? 'bg-white/5 text-gray-600 border border-white/10 cursor-not-allowed'
                      : 'bg-white text-black hover:bg-gray-100 shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:scale-[1.02]'
                  }`}
                >
                  {joining ? 'Connecting...' : isFull ? 'Roster Full' : 'Request to Join'}
                </button>
              )}

              {/* Join error */}
              {joinError && (
                <p className="text-red-400 text-[10px] font-bold mt-2 text-center">⚠ {joinError}</p>
              )}

              {/* Status tag for non-member */}
              {!canAccessConsole && !isFull && (
                <p className="text-gray-700 text-[9px] uppercase tracking-widest text-center mt-2">
                  {user ? 'Click to request membership' : 'Login required to join'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── TAB NAV ─────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 mt-6 relative z-30">
        <div className="flex overflow-x-auto gap-1 border-b border-white/[0.05] pb-0 mb-10">
          {['overview', 'members', 'matches', 'statistics'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3.5 relative font-bold uppercase tracking-widest text-xs transition-all duration-200 whitespace-nowrap ${
                activeTab === tab ? 'text-white' : 'text-gray-600 hover:text-gray-400'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 w-full h-[2px] bg-indigo-500 shadow-[0_0_10px_rgba(79,70,229,0.8)]" />
              )}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW ──────────────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">

              {/* Description */}
              <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-8">
                <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">About</h2>
                <p className="text-gray-400 leading-relaxed text-base">
                  {team.description || 'This team has not added a description yet. Their actions speak louder than words.'}
                </p>
              </div>

              {/* Performance */}
              <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-8">
                <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-6">Performance</h2>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Total Matches', value: (team.wins || 0) + (team.losses || 0), color: 'text-white' },
                    { label: 'Victories',     value: team.wins || 0,                        color: 'text-emerald-400' },
                    { label: 'Defeats',       value: team.losses || 0,                      color: 'text-red-400' },
                  ].map(s => (
                    <div key={s.label} className="bg-white/[0.02] border border-white/[0.05] rounded-xl p-5 text-center">
                      <p className={`text-4xl font-black tabular-nums ${s.color}`}>{s.value}</p>
                      <p className="text-gray-600 text-[9px] uppercase tracking-widest font-black mt-1">{s.label}</p>
                    </div>
                  ))}
                </div>
                {/* Win rate bar */}
                {(team.wins || 0) + (team.losses || 0) > 0 && (
                  <div className="mt-5 pt-4 border-t border-white/[0.05]">
                    <div className="flex justify-between text-[10px] font-black text-gray-600 mb-2 uppercase tracking-wider">
                      <span>Win Rate</span>
                      <span className="text-indigo-400">{winRate}%</span>
                    </div>
                    <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000"
                        style={{ width: `${winRate}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div>
              <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-6 sticky top-24 space-y-3">
                <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">Quick Links</h2>
                {canAccessConsole && (
                  <button
                    onClick={() => setConsoleOpen(true)}
                    className="w-full flex items-center gap-3 p-3.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl transition-all group"
                  >
                    <span className="text-base">📡</span>
                    <span className="text-indigo-400 text-xs font-bold uppercase tracking-widest flex-1 text-left">Room Credentials</span>
                    <span className="text-indigo-600 group-hover:text-indigo-400 transition-colors text-sm">→</span>
                  </button>
                )}
                <Link to="/tournaments"
                  className="flex items-center gap-3 p-3.5 bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.05] rounded-xl transition-all group">
                  <span className="text-base">🏆</span>
                  <span className="text-gray-400 text-xs font-bold uppercase tracking-widest flex-1">Browse Tournaments</span>
                  <span className="text-gray-700 group-hover:text-white transition-colors text-sm">→</span>
                </Link>
                <Link to="/matches/live"
                  className="flex items-center gap-3 p-3.5 bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.05] rounded-xl transition-all group">
                  <span className="text-base">🔴</span>
                  <span className="text-gray-400 text-xs font-bold uppercase tracking-widest flex-1">Live Matches</span>
                  <span className="text-gray-700 group-hover:text-white transition-colors text-sm">→</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── MEMBERS ──────────────────────────────────────────────────── */}
        {activeTab === 'members' && (
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-base font-black text-white">Active Roster</h2>
              <span className="text-gray-600 text-sm font-black">
                {(team.members?.length || 0) + (team.inGameNames?.length || 0)} / {team.maxMembers || 5}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">

              {/* ── Registered User members ── */}
              {team.members?.map((member, idx) => (
                <div key={member._id}
                  className="bg-[#12121a] border border-white/[0.05] hover:border-indigo-500/30 rounded-2xl p-6 text-center transition-all hover:-translate-y-1 group relative">
                  {member._id === team.captain?._id && (
                    <div className="absolute top-2 right-2 text-sm">👑</div>
                  )}
                  <div className="relative w-16 h-16 mx-auto mb-4">
                    <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-lg group-hover:bg-indigo-500/40 transition-all" />
                    <div className="relative w-full h-full bg-gradient-to-br from-indigo-900 to-black rounded-full border-2 border-indigo-500/50 flex items-center justify-center font-black text-white text-2xl">
                      {member.username?.charAt(0).toUpperCase() || 'P'}
                    </div>
                  </div>
                  <p className="text-white font-bold text-sm truncate group-hover:text-indigo-300 transition-colors">{member.username}</p>
                  <p className="text-gray-700 text-[9px] uppercase tracking-widest font-black mt-1">
                    {member._id === team.captain?._id ? 'Captain' : 'Member'}
                  </p>
                </div>
              ))}

              {/* ── IGN-only teammate entries (typed during enrollment) ── */}
              {team.inGameNames?.map((ign, idx) => (
                <div key={`ign-${idx}`}
                  className="bg-[#12121a] border border-white/[0.05] hover:border-purple-500/30 rounded-2xl p-6 text-center transition-all hover:-translate-y-1 group relative">
                  <div className="relative w-16 h-16 mx-auto mb-4">
                    <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-lg group-hover:bg-purple-500/40 transition-all" />
                    <div className="relative w-full h-full bg-gradient-to-br from-purple-900 to-black rounded-full border-2 border-purple-500/40 flex items-center justify-center font-black text-white text-2xl">
                      {ign?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                  </div>
                  <p className="text-white font-bold text-sm truncate group-hover:text-purple-300 transition-colors">{ign}</p>
                  <p className="text-purple-600 text-[9px] uppercase tracking-widest font-black mt-1">In-Game Name</p>
                </div>
              ))}

              {/* ── Truly empty slots ── */}
              {[...Array(Math.max(0, (team.maxMembers || 5) - (team.members?.length || 0) - (team.inGameNames?.length || 0)))].map((_, i) => (
                <div key={`empty-${i}`}
                  className="bg-white/[0.01] border-2 border-dashed border-white/[0.06] rounded-2xl p-6 flex flex-col items-center justify-center text-center opacity-40">
                  <div className="w-12 h-12 rounded-full border border-gray-800 flex items-center justify-center mb-3 text-xl">🔒</div>
                  <p className="text-gray-700 font-bold uppercase tracking-widest text-[9px]">Vacant</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── MATCHES / STATS ──────────────────────────────────────────── */}
        {(activeTab === 'matches' || activeTab === 'statistics') && (
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-20 text-center">
            <span className="text-5xl block mb-4 opacity-30">{activeTab === 'matches' ? '⚔️' : '📊'}</span>
            <h3 className="text-2xl font-black text-white mb-2">No {activeTab === 'matches' ? 'Match' : 'Statistics'} Data Yet</h3>
            <p className="text-gray-600 text-sm max-w-sm mx-auto">
              {activeTab === 'matches'
                ? "This team hasn't competed in any official matches on the platform yet."
                : 'Statistics will appear once this team has played at least 5 official matches.'}
            </p>
          </div>
        )}
      </div>

      {/* ── COMMAND CONSOLE MODAL ──────────────────────────────────────── */}
      <CommandConsoleModal
        isOpen={consoleOpen}
        onClose={() => setConsoleOpen(false)}
        teamId={id}
        teamName={team.name}
      />
    </div>
  );
};

export default TeamDetails;