import React, { useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { user } = React.useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading]             = useState(true);
  const [editingIGN, setEditingIGN]       = useState(false);
  const [ignValue, setIgnValue]           = useState('');
  const [saving, setSaving]               = useState(false);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');
      const response = await fetch('/api/auth/dashboard', { headers: { 'Authorization': `Bearer ${token}` } });
      if (response.status === 401) { localStorage.removeItem('token'); return navigate('/login'); }
      const data = await response.json();
      setDashboardData(data);
      setIgnValue(data.user?.inGameName || '');
    } catch (error) { console.error('Error fetching dashboard:', error); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user) fetchDashboard(); }, [user, navigate]);

  const handleSaveIGN = async () => {
    setSaving(true);
    try {
      const token  = localStorage.getItem('token');
      const res    = await fetch('/api/auth/update-profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ inGameName: ignValue })
      });
      if (res.ok) { setEditingIGN(false); await fetchDashboard(); }
      else { const d = await res.json(); alert(d.message || 'Save failed'); }
    } catch { alert('Network error'); }
    finally { setSaving(false); }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 border-4 border-orange-500/20 rounded-full" />
            <div className="absolute inset-0 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-gray-600 text-sm font-bold uppercase tracking-widest">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) return null;

  const { stats, upcomingOperations = [], ongoingOperations = [], completedOperations = [] } = dashboardData;
  const activeTournaments = [...ongoingOperations, ...upcomingOperations];
  const winRate = stats.wins + stats.losses > 0 ? Math.round((stats.wins / (stats.wins + stats.losses)) * 100) : 0;

  const avatarLetter = user.username.charAt(0).toUpperCase();
  const avatarColor  = ['from-orange-500 to-red-600','from-indigo-500 to-purple-600','from-emerald-500 to-teal-600','from-pink-500 to-rose-600','from-yellow-500 to-orange-600'][user.username.charCodeAt(0) % 5];

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-28 selection:bg-orange-500/30">

      {/* ── HERO BANNER ─────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-900/20 via-[#070709] to-indigo-900/20" />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-orange-500/[0.07] rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-500/[0.07] rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </div>

        <div className="relative z-10 container mx-auto px-4 pt-[180px] pb-12">
          <div className="flex flex-col md:flex-row md:items-center gap-8">

            {/* Avatar */}
            <div className="relative shrink-0">
              <div className={`w-24 h-24 md:w-28 md:h-28 rounded-3xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-4xl md:text-5xl font-black text-white shadow-2xl`}>
                {avatarLetter}
              </div>
              <span className="absolute -bottom-2 -right-2 w-5 h-5 bg-emerald-400 border-2 border-[#070709] rounded-full" />
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="text-xs font-black text-orange-400/80 uppercase tracking-[0.3em] bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-full">🎮 Free Fire MAX Player</span>
                <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">● Online</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white mb-1">{user.username}</h1>
              <p className="text-gray-500 text-sm">{user.email}</p>

              {/* IGN display */}
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                {!editingIGN ? (
                  <>
                    <span className="text-gray-400 text-sm">
                      IGN: <span className="text-indigo-300 font-bold">{dashboardData.user?.inGameName || '—'}</span>
                    </span>
                    <button
                      onClick={() => setEditingIGN(true)}
                      className="text-[10px] font-black uppercase tracking-widest text-indigo-400 border border-indigo-500/30 px-3 py-1 rounded-full hover:bg-indigo-500/10 transition-all"
                    >✏️ Edit IGN</button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 bg-black/40 border border-indigo-500/30 rounded-xl px-3 py-2">
                    <input
                      autoFocus
                      value={ignValue}
                      onChange={e => setIgnValue(e.target.value)}
                      placeholder="Your Free Fire MAX IGN"
                      className="bg-transparent text-white text-sm font-bold outline-none placeholder-gray-600 w-44"
                    />
                    <button onClick={handleSaveIGN} disabled={saving}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-black uppercase tracking-widest disabled:opacity-50">
                      {saving ? '...' : 'Save'}
                    </button>
                    <button onClick={() => { setEditingIGN(false); setIgnValue(dashboardData.user?.inGameName || ''); }}
                      className="px-2 py-1 rounded-lg text-gray-500 hover:text-white text-xs font-black">✕</button>
                  </div>
                )}
              </div>

              {/* Phone display */}
              {dashboardData.user?.phone && (
                <p className="text-gray-600 text-xs mt-1">📱 +91 {dashboardData.user.phone}</p>
              )}
            </div>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-3 gap-3 md:gap-4 shrink-0">
              {[
                { label: 'XP Points', value: stats.xp || 0, color: 'text-orange-400', icon: '⚡' },
                { label: 'Wins',      value: stats.wins,    color: 'text-emerald-400', icon: '🏆' },
                { label: 'Win Rate',  value: `${winRate}%`, color: 'text-indigo-400',  icon: '📈' },
              ].map(s => (
                <div key={s.label} className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4 text-center">
                  <p className="text-lg mb-1">{s.icon}</p>
                  <p className={`text-xl md:text-2xl font-black ${s.color} tabular-nums`}>{s.value}</p>
                  <p className="text-gray-600 text-[10px] font-black uppercase tracking-wider mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ──────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 py-10 grid lg:grid-cols-3 gap-8">

        {/* ── LEFT COLUMN ── */}
        <div className="space-y-6">

          {/* Stats Card */}
          <div className="bg-[#0e0e12] border border-white/[0.08] rounded-3xl p-6">
            <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-5">📊 Your Stats</h2>
            <div className="space-y-4">
              {[
                { label: 'Tournaments Won',  value: stats.wins,   color: 'text-emerald-400' },
                { label: 'Tournaments Lost', value: stats.losses, color: 'text-gray-400' },
                { label: 'Total Played',     value: stats.wins + stats.losses, color: 'text-white' },
                { label: 'Active Right Now', value: ongoingOperations.length, color: 'text-orange-400' },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-3 border-b border-white/[0.05] last:border-0">
                  <span className="text-gray-500 text-sm font-medium">{s.label}</span>
                  <span className={`font-black text-xl tabular-nums ${s.color}`}>{s.value}</span>
                </div>
              ))}
            </div>
            {stats.wins + stats.losses > 0 && (
              <div className="mt-5 pt-4 border-t border-white/[0.05]">
                <div className="flex justify-between text-[10px] font-black text-gray-600 mb-2 uppercase tracking-wider">
                  <span>Win Rate</span>
                  <span className="text-emerald-400">{winRate}%</span>
                </div>
                <div className="h-2 bg-white/[0.04] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000" style={{ width: `${winRate}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="bg-[#0e0e12] border border-white/[0.08] rounded-3xl p-6">
            <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-5">🔗 Quick Links</h2>
            <div className="space-y-2">
              {[
                { to: '/tournaments',  icon: '🏆', label: 'Browse Tournaments', sub: 'Find & join events' },
                { to: '/matches/live', icon: '🔴', label: 'Live Matches',        sub: 'Watch ongoing action' },
                { to: '/leaderboard', icon: '📊', label: 'Leaderboard',          sub: 'See global rankings' },
                { to: '/certificates',icon: '📜', label: 'My Certificates',      sub: 'Download your wins' },
                { to: '/support',     icon: '💬', label: 'Support',              sub: 'Get help fast' },
              ].map(link => (
                <Link key={link.to} to={link.to}
                  className="flex items-center gap-4 p-3.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.05] hover:border-orange-500/30 transition-all group">
                  <span className="text-xl">{link.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-200 group-hover:text-white transition-colors">{link.label}</p>
                    <p className="text-[10px] text-gray-600">{link.sub}</p>
                  </div>
                  <span className="text-gray-700 group-hover:text-orange-400 transition-colors text-lg">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className="lg:col-span-2 space-y-8">

          {/* Active / Upcoming Tournaments */}
          <div className="bg-[#0e0e12] border border-white/[0.08] rounded-3xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-black text-white">My Tournaments</h2>
                <p className="text-gray-600 text-xs mt-0.5">
                  {activeTournaments.length > 0
                    ? `You are enrolled in ${activeTournaments.length} active tournament${activeTournaments.length !== 1 ? 's' : ''}`
                    : 'You are not enrolled in any tournaments yet'}
                </p>
              </div>
              {activeTournaments.length > 0 && (
                <span className="text-2xl font-black text-orange-400 tabular-nums bg-orange-500/10 border border-orange-500/20 w-12 h-12 rounded-2xl flex items-center justify-center">
                  {activeTournaments.length}
                </span>
              )}
            </div>

            {activeTournaments.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {activeTournaments.map(op => {
                  const isLive = op.date === 'Live Now';
                  return (
                    <Link key={op.id} to={`/tournaments/${op.id}`}
                      className="group relative bg-[#13131a] rounded-2xl p-5 border border-white/[0.06] hover:border-orange-500/40 transition-all duration-300 hover:-translate-y-0.5 overflow-hidden">
                      {isLive && <div className="absolute inset-0 bg-emerald-500/[0.04] pointer-events-none" />}
                      
                      <div className="flex items-start justify-between mb-3">
                        <span className={`text-[9px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest border ${
                          isLive
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 animate-pulse'
                            : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                        }`}>
                          {isLive ? '🔴 Live Now' : '🕐 Upcoming'}
                        </span>
                        {/* Slot badge */}
                        {op.mySlot && (
                          <span className="text-[9px] font-black px-2 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-widest">
                            Slot #{op.mySlot}
                          </span>
                        )}
                      </div>

                      <h3 className="font-black text-base text-white group-hover:text-orange-300 transition-colors mb-1 truncate">{op.name}</h3>
                      <p className="text-gray-600 text-xs font-bold uppercase tracking-wider mb-4">{op.game}</p>

                      <div className="flex items-center justify-between">
                        <div className="bg-white/[0.04] rounded-lg px-3 py-1.5 text-xs font-bold text-gray-400">📅 {op.date}</div>
                        <span className="text-orange-500 text-xs font-black group-hover:translate-x-1 transition-transform inline-block">View →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-14 border border-dashed border-white/[0.08] rounded-2xl">
                <span className="text-5xl block mb-4">🏆</span>
                <p className="text-gray-400 font-bold mb-2">No active tournaments</p>
                <p className="text-gray-600 text-sm mb-6">Join a tournament and start competing</p>
                <Link to="/tournaments" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:scale-105 transition-all shadow-lg">
                  🔥 Browse Tournaments
                </Link>
              </div>
            )}
          </div>

          {/* Completed Tournament History */}
          <div className="bg-[#0e0e12] border border-white/[0.08] rounded-3xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-black text-white">Tournament History</h2>
                <p className="text-gray-600 text-xs mt-0.5">
                  {completedOperations.length > 0
                    ? `${completedOperations.length} completed tournament${completedOperations.length !== 1 ? 's' : ''}`
                    : 'No completed tournaments yet'}
                </p>
              </div>
            </div>

            {completedOperations.length > 0 ? (
              <div className="space-y-3">
                {completedOperations.map((op, idx) => (
                  <Link to={`/tournaments/${op.id}`} key={idx}
                    className="flex items-center gap-4 p-4 bg-white/[0.02] rounded-2xl border border-white/[0.05] hover:bg-white/[0.05] hover:border-white/10 transition-all group">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-xs font-black text-gray-600 shrink-0 group-hover:text-white transition-colors">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-200 group-hover:text-white transition-colors truncate">{op.name}</p>
                      <p className="text-gray-600 text-[10px] font-bold uppercase tracking-wider mt-0.5">{op.game}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {op.mySlot && (
                        <p className="text-amber-400 text-[10px] font-black mb-1">Slot #{op.mySlot}</p>
                      )}
                      {op.prize && op.prize !== 'Free' ? (
                        <p className="text-emerald-400 font-black text-sm">{op.prize}</p>
                      ) : (
                        <p className="text-gray-600 text-xs font-bold">No Prize</p>
                      )}
                      <span className="text-[9px] font-black uppercase tracking-wider text-gray-700 bg-white/[0.03] border border-white/[0.05] px-2 py-0.5 rounded-full mt-0.5 inline-block">Completed</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 opacity-50">
                <span className="text-4xl block mb-3">🎮</span>
                <p className="text-gray-500 text-sm font-bold">No tournament history yet</p>
                <p className="text-gray-600 text-xs mt-1">Your completed tournaments will appear here</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;