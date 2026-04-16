import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { notificationsAPI } from '../services/api';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading]             = useState(true);
  const [editingIGN, setEditingIGN]       = useState(false);
  const [ignValue, setIgnValue]           = useState('');
  const [saving, setSaving]               = useState(false);
  const [saveError, setSaveError]         = useState('');
  const [localNotifications, setLocalNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(true);
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');
      const response = await fetch('/api/auth/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return navigate('/login');
      }
      const data = await response.json();
      setDashboardData(data);
      setIgnValue(data.user?.inGameName || '');
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifs = async () => {
    try {
      const { data } = await notificationsAPI.getAll();
      setLocalNotifications(Array.isArray(data) ? data.slice(0, 4) : []);
    } catch { /* non-critical */ } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    if (user) { fetchDashboard(); fetchNotifs(); }
    else { setLoading(false); setLoadingNotifs(false); }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSaveIGN = async () => {
    setSaving(true); setSaveError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/auth/update-profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ inGameName: ignValue })
      });
      if (res.ok) { setEditingIGN(false); fetchDashboard(); }
      else { const d = await res.json(); setSaveError(d.message || 'Save failed'); }
    } catch { setSaveError('Network error. Try again.'); }
    finally { setSaving(false); }
  };

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 border-4 border-orange-500/20 rounded-full" />
          <div className="absolute inset-0 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-gray-600 text-sm font-bold uppercase tracking-widest">Loading dashboard...</p>
      </div>
    </div>
  );

  if (!dashboardData) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <div className="text-center space-y-4">
        <p className="text-gray-400 font-bold">Failed to load dashboard.</p>
        <button onClick={fetchDashboard} className="px-6 py-2 bg-orange-500 text-white rounded-xl font-black text-sm hover:bg-orange-400 transition-colors">
          Retry
        </button>
      </div>
    </div>
  );

  const {
    stats = { wins: 0, losses: 0, xp: 0 },
    upcomingTournaments  = [],
    ongoingTournaments   = [],
    completedTournaments = [],
  } = dashboardData;

  const activeTournaments = [...ongoingTournaments, ...upcomingTournaments];
  const totalPlayed       = (stats.wins || 0) + (stats.losses || 0);
  const winRate           = totalPlayed > 0 ? Math.round((stats.wins / totalPlayed) * 100) : 0;
  const avatarLetter      = (user?.username || 'U').charAt(0).toUpperCase();
  const avatarColor       = [
    'from-orange-500 to-red-600',
    'from-indigo-500 to-purple-600',
    'from-emerald-500 to-teal-600',
    'from-pink-500 to-rose-600',
    'from-yellow-500 to-orange-600',
  ][(user?.username || 'A').charCodeAt(0) % 5];

  return (
    <div className="min-h-screen bg-[#070709] text-white pb-24 selection:bg-orange-500/30">

      {/* ── PROFILE BANNER ───────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-900/15 via-transparent to-indigo-900/15 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-orange-500/[0.05] rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '36px 36px' }} />

        <div className="relative z-10 container mx-auto px-4 pt-28 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end gap-6">

            {/* Avatar */}
            <div className="relative shrink-0">
              <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-3xl sm:text-4xl font-black shadow-2xl`}>
                {avatarLetter}
              </div>
              <span className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-emerald-400 border-2 border-[#070709] rounded-full" />
            </div>

            {/* Identity */}
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-[10px] font-black text-orange-400 uppercase tracking-[0.25em] bg-orange-500/10 border border-orange-500/20 px-2.5 py-0.5 rounded-full">
                  🎮 Free Fire MAX
                </span>
                <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                  ● Online
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white truncate">{user?.username}</h1>
              <p className="text-gray-500 text-sm mt-0.5">{user?.email}</p>

              {/* IGN */}
              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                {!editingIGN ? (
                  <>
                    <span className="text-gray-400 text-sm">
                      IGN: <span className="text-indigo-300 font-bold">{dashboardData.user?.inGameName || '—'}</span>
                    </span>
                    <button
                      onClick={() => { setEditingIGN(true); setSaveError(''); }}
                      className="text-[9px] font-black uppercase tracking-widest text-indigo-400 border border-indigo-500/30 px-2.5 py-1 rounded-full hover:bg-indigo-500/10 transition-all"
                    >✏️ Edit</button>
                  </>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 bg-black/40 border border-indigo-500/30 rounded-xl px-3 py-2">
                      <input
                        autoFocus
                        value={ignValue}
                        onChange={e => setIgnValue(e.target.value)}
                        placeholder="Your Free Fire MAX IGN"
                        maxLength={24}
                        className="bg-transparent text-white text-sm font-bold outline-none placeholder-gray-600 w-40"
                      />
                      <button onClick={handleSaveIGN} disabled={saving}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-black uppercase disabled:opacity-50">
                        {saving ? '...' : 'Save'}
                      </button>
                      <button
                        onClick={() => { setEditingIGN(false); setIgnValue(dashboardData.user?.inGameName || ''); setSaveError(''); }}
                        className="text-gray-500 hover:text-white text-xs font-black px-1">✕</button>
                    </div>
                    {saveError && <p className="text-red-400 text-xs font-bold">{saveError}</p>}
                  </div>
                )}
              </div>

              {/* Phone */}
              {dashboardData.user?.phone && (
                <p className="text-gray-600 text-xs mt-1">📱 +91 {dashboardData.user.phone}</p>
              )}
            </div>

            {/* Stats pills — desktop only */}
            <div className="hidden sm:flex gap-3 shrink-0 pb-1">
              {[
                { label: 'XP', value: stats.xp || 0, color: 'text-orange-400', icon: '⚡' },
                { label: 'Wins', value: stats.wins || 0, color: 'text-emerald-400', icon: '🏆' },
                { label: 'Win Rate', value: `${winRate}%`, color: 'text-indigo-400', icon: '📈' },
              ].map(s => (
                <div key={s.label} className="bg-white/[0.04] border border-white/[0.07] rounded-2xl px-5 py-3 text-center min-w-[80px]">
                  <p className="text-base mb-0.5">{s.icon}</p>
                  <p className={`text-xl font-black tabular-nums ${s.color}`}>{s.value}</p>
                  <p className="text-gray-600 text-[9px] font-black uppercase tracking-wider mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Stats pills — mobile only */}
          <div className="flex sm:hidden gap-3 mt-5 overflow-x-auto pb-1">
            {[
              { label: 'XP', value: stats.xp || 0, color: 'text-orange-400', icon: '⚡' },
              { label: 'Wins', value: stats.wins || 0, color: 'text-emerald-400', icon: '🏆' },
              { label: 'Win Rate', value: `${winRate}%`, color: 'text-indigo-400', icon: '📈' },
              { label: 'Active', value: ongoingTournaments.length, color: 'text-rose-400', icon: '🔴' },
            ].map(s => (
              <div key={s.label} className="bg-white/[0.04] border border-white/[0.07] rounded-2xl px-4 py-3 text-center shrink-0">
                <p className="text-sm mb-0.5">{s.icon}</p>
                <p className={`text-lg font-black tabular-nums ${s.color}`}>{s.value}</p>
                <p className="text-gray-600 text-[9px] font-black uppercase tracking-wider mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── MAIN GRID ────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 py-8 grid lg:grid-cols-3 gap-6">

        {/* ── LEFT SIDEBAR ── */}
        <div className="space-y-5">

          {/* Combat Stats */}
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-5">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">📊 Combat Stats</p>
            <div className="space-y-0">
              {[
                { label: 'Tournaments Won',  value: stats.wins || 0,   color: 'text-emerald-400' },
                { label: 'Tournaments Lost', value: stats.losses || 0, color: 'text-gray-500'    },
                { label: 'Total Played',     value: totalPlayed,       color: 'text-white'       },
                { label: 'Active Events',    value: ongoingTournaments.length, color: 'text-orange-400' },
              ].map((s, i, arr) => (
                <div key={s.label} className={`flex items-center justify-between py-3 ${i < arr.length - 1 ? 'border-b border-white/[0.04]' : ''}`}>
                  <span className="text-gray-500 text-sm">{s.label}</span>
                  <span className={`font-black text-xl tabular-nums ${s.color}`}>{s.value}</span>
                </div>
              ))}
            </div>
            {totalPlayed > 0 && (
              <div className="mt-4 pt-4 border-t border-white/[0.05]">
                <div className="flex justify-between text-[10px] font-black text-gray-600 mb-2 uppercase tracking-wider">
                  <span>Win Rate</span>
                  <span className="text-emerald-400">{winRate}%</span>
                </div>
                <div className="h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000"
                    style={{ width: `${winRate}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-5">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">🔔 Notifications</p>
            {loadingNotifs ? (
              <div className="py-8 flex justify-center">
                <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              </div>
            ) : localNotifications.length === 0 ? (
              <p className="text-gray-700 text-[11px] font-bold uppercase tracking-wider text-center py-6">No new notifications</p>
            ) : (
              <div className="space-y-2.5">
                {localNotifications.map(n => (
                  <div key={n._id} className="flex gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] relative overflow-hidden">
                    {!n.isRead && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-indigo-500" />}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs border ${
                      n.type === 'team_approval'   ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                      n.type === 'team_rejection'  ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                                      'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    }`}>
                      {n.type === 'team_approval' ? '✓' : n.type === 'team_rejection' ? '✕' : 'ℹ'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-white mb-0.5 truncate">{n.title}</p>
                      <p className="text-gray-600 text-[10px] leading-tight">{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-5">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">🔗 Quick Links</p>
            <div className="space-y-1.5">
              {[
                { to: '/tournaments',   icon: '🏆', label: 'Browse Tournaments' },
                { to: '/matches/live',  icon: '🔴', label: 'Live Matches'       },
                { to: '/leaderboard',   icon: '📊', label: 'Leaderboard'        },
                { to: '/certificates',  icon: '📜', label: 'My Certificates'    },
                { to: '/support',       icon: '💬', label: 'Support'            },
              ].map(link => (
                <Link key={link.to} to={link.to}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.04] hover:border-orange-500/25 transition-all group">
                  <span className="text-base">{link.icon}</span>
                  <span className="text-sm font-bold text-gray-300 group-hover:text-white transition-colors flex-1">{link.label}</span>
                  <span className="text-gray-700 group-hover:text-orange-400 transition-colors text-sm">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── MAIN COLUMN ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Active Tournaments */}
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-black text-white">My Tournaments</h2>
                <p className="text-gray-600 text-xs mt-0.5">
                  {activeTournaments.length > 0
                    ? `Enrolled in ${activeTournaments.length} active tournament${activeTournaments.length !== 1 ? 's' : ''}`
                    : 'No active enrollments'}
                </p>
              </div>
              <Link to="/tournaments"
                className="text-[10px] font-black uppercase tracking-widest text-orange-400 hover:text-orange-300 border border-orange-500/20 px-3 py-1.5 rounded-full hover:bg-orange-500/10 transition-all">
                Browse →
              </Link>
            </div>

            {activeTournaments.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {activeTournaments.map(t => {
                  const isLive = t.date === 'Live Now';
                  return (
                    <Link key={t.id} to={`/tournaments/${t.id}`}
                      className="group bg-[#12121a] rounded-xl p-4 border border-white/[0.05] hover:border-orange-500/30 transition-all hover:-translate-y-0.5">
                      <div className="flex items-start justify-between mb-3">
                        <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest border ${
                          isLive
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 animate-pulse'
                            : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                        }`}>{isLive ? '🔴 Live' : 'Upcoming'}</span>
                        {t.mySlot && (
                          <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            Slot #{t.mySlot}
                          </span>
                        )}
                      </div>
                      <h3 className="font-black text-sm text-white group-hover:text-orange-300 transition-colors truncate mb-1">{t.name}</h3>
                      <p className="text-gray-600 text-[9px] font-black uppercase mb-3">{t.game}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-gray-500">📅 {t.date}</span>
                        <span className="text-orange-500 text-[9px] font-black uppercase">View →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center border border-dashed border-white/[0.06] rounded-xl">
                <span className="text-3xl block mb-2">🏆</span>
                <p className="text-gray-600 text-xs font-bold mb-3">You haven't enrolled in any tournaments yet.</p>
                <Link to="/tournaments"
                  className="inline-block text-[10px] font-black uppercase tracking-widest text-orange-400 hover:text-orange-300 border border-orange-500/20 px-4 py-2 rounded-full hover:bg-orange-500/10 transition-all">
                  Find Tournaments →
                </Link>
              </div>
            )}
          </div>

          {/* Tournament History */}
          <div className="bg-[#0e0e12] border border-white/[0.07] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-black text-white">Tournament History</h2>
                <p className="text-gray-600 text-xs mt-0.5">
                  {completedTournaments.length > 0
                    ? `${completedTournaments.length} completed tournament${completedTournaments.length !== 1 ? 's' : ''}`
                    : 'No history yet'}
                </p>
              </div>
            </div>

            {completedTournaments.length > 0 ? (
              <div className="space-y-2">
                {completedTournaments.map((t, idx) => (
                  <Link key={idx} to={`/tournaments/${t.id}`}
                    className="flex items-center gap-4 px-4 py-3.5 bg-white/[0.02] rounded-xl border border-white/[0.04] hover:bg-white/[0.05] hover:border-white/10 transition-all group">
                    <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-xs font-black text-gray-600 shrink-0 group-hover:text-gray-400 transition-colors">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-300 group-hover:text-white transition-colors truncate text-sm">{t.name}</p>
                      <p className="text-gray-600 text-[10px] font-bold uppercase mt-0.5">{t.game}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {t.mySlot && <p className="text-amber-400 text-[10px] font-black">Slot #{t.mySlot}</p>}
                      {t.prize && t.prize !== 'Free' ? (
                        <p className="text-emerald-400 font-black text-sm">{t.prize}</p>
                      ) : (
                        <p className="text-gray-600 text-xs">Completed</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center opacity-50">
                <span className="text-3xl block mb-2">🎮</span>
                <p className="text-gray-500 text-xs font-bold">No tournament history yet</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;