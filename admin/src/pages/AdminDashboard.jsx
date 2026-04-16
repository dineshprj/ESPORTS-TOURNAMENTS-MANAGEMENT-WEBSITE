import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const MetricCard = ({ label, value, sub, icon, accent, trend, trendLabel }) => {
  const accentMap = {
    indigo: { bg: 'bg-indigo-500/10', border: 'border-indigo-500/30', text: 'text-indigo-400', glow: 'shadow-[0_0_20px_rgba(99,102,241,0.15)]', badge: 'bg-indigo-500/20 text-indigo-300' },
    emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]', badge: 'bg-emerald-500/20 text-emerald-300' },
    amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.15)]', badge: 'bg-amber-500/20 text-amber-300' },
    purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400', glow: 'shadow-[0_0_20px_rgba(168,85,247,0.15)]', badge: 'bg-purple-500/20 text-purple-300' },
    rose: { bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-400', glow: 'shadow-[0_0_20px_rgba(244,63,94,0.15)]', badge: 'bg-rose-500/20 text-rose-300' },
    sky: { bg: 'bg-sky-500/10', border: 'border-sky-500/30', text: 'text-sky-400', glow: 'shadow-[0_0_20px_rgba(14,165,233,0.15)]', badge: 'bg-sky-500/20 text-sky-300' },
  };
  const c = accentMap[accent] || accentMap.indigo;

  return (
    <div className={`relative bg-[#0f1117] border ${c.border} rounded-2xl p-6 ${c.glow} hover:scale-[1.02] transition-all duration-300 group overflow-hidden`}>
      {/* Background glow blob */}
      <div className={`absolute -right-8 -top-8 w-32 h-32 ${c.bg} rounded-full blur-2xl opacity-60 group-hover:opacity-100 transition-opacity`}></div>
      
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 ${c.bg} border ${c.border} rounded-xl flex items-center justify-center text-2xl`}>
            {icon}
          </div>
          {trend !== undefined && (
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${trend >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </span>
          )}
        </div>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">{label}</p>
        <p className={`text-4xl font-black ${c.text} tabular-nums tracking-tight`}>{value}</p>
        {sub && <p className="text-gray-600 text-xs mt-2 font-medium">{sub}</p>}
        {trendLabel && <p className="text-gray-600 text-[10px] mt-1">{trendLabel}</p>}
      </div>
    </div>
  );
};

const QuickAction = ({ to, icon, label, accent }) => {
  const colors = {
    indigo: 'from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 shadow-indigo-500/25',
    emerald: 'from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 shadow-emerald-500/25',
    purple: 'from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 shadow-purple-500/25',
    amber: 'from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 shadow-amber-500/25',
    rose: 'from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 shadow-rose-500/25',
    sky: 'from-sky-600 to-sky-700 hover:from-sky-500 hover:to-sky-600 shadow-sky-500/25',
  };
  return (
    <Link
      to={to}
      className={`flex flex-col items-center justify-center gap-3 p-5 bg-gradient-to-br ${colors[accent] || colors.indigo} rounded-2xl font-bold text-white shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-sm`}
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-xs font-black uppercase tracking-widest text-center">{label}</span>
    </Link>
  );
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(false);
    try {
      const [statsRes, usersRes, activitiesRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/activities')
      ]);
      setStats(statsRes.data);
      setRecentUsers(usersRes.data.slice(0, 6));
      setRecentActivities(activitiesRes.data.slice(0, 8));
      setLastRefreshed(new Date());
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  // Connection error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
        <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-center text-3xl">
          ⚠️
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-black text-white mb-2">Connection Failed</h2>
          <p className="text-gray-500 text-sm max-w-sm">
            Could not reach the backend server. Make sure the backend is running on port 5000.
          </p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-sm transition-all shadow-lg"
        >
          ↻ Retry Connection
        </button>
      </div>
    );
  }

  const winRate = stats
    ? stats.completedMatches > 0
      ? Math.round(((stats.completedMatches) / (stats.completedMatches + stats.upcomingMatches + stats.liveMatches)) * 100)
      : 0
    : 0;

  return (
    <div className="space-y-8 pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tighter">Command Center</h1>
          <p className="text-gray-500 text-sm mt-1 font-medium">
            Real-time platform overview · {lastRefreshed ? `Updated ${lastRefreshed.toLocaleTimeString()}` : ''}
          </p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="flex items-center gap-2 px-5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-all text-sm font-bold"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Players"
          value={stats?.totalUsers || 0}
          sub={`${stats?.activeUsers || 0} active accounts`}
          icon="👤"
          accent="indigo"
          trend={stats?.userGrowth}
          trendLabel="vs last month"
        />
        <MetricCard
          label="Revenue Collected"
          value={`₹${(stats?.revenue || 0).toLocaleString('en-IN')}`}
          sub={`${stats?.totalPayments || 0} paid entries`}
          icon="💰"
          accent="emerald"
        />
        <MetricCard
          label="Tournaments"
          value={stats?.totalTournaments || 0}
          sub={`${stats?.ongoingTournaments || 0} live · ${stats?.upcomingTournaments || 0} upcoming`}
          icon="🏆"
          accent="amber"
        />
        <MetricCard
          label="Active Teams"
          value={stats?.totalTeams || 0}
          sub={`${stats?.pendingTeams || 0} pending approval`}
          icon="🎮"
          accent="purple"
          trend={stats?.teamGrowth}
          trendLabel="vs last month"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard label="Live Matches" value={stats?.liveMatches || 0} icon="🔴" accent="rose" sub="Currently live" />
        <MetricCard label="Upcoming Matches" value={stats?.upcomingMatches || 0} icon="📅" accent="sky" sub="Scheduled" />
        <MetricCard label="Completed Matches" value={stats?.completedMatches || 0} icon="✅" accent="emerald" sub="With results" />
        <MetricCard label="Certificates Issued" value={stats?.totalCertificates || 0} icon="🏅" accent="indigo" sub="Total issued" />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Recent Players */}
        <div className="lg:col-span-2 bg-[#0f1117] border border-white/10 rounded-2xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-black text-white uppercase tracking-widest">Recent Players</h2>
            <Link to="/users" className="text-indigo-400 hover:text-indigo-300 text-xs font-bold uppercase tracking-widest transition-colors">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {recentUsers.length > 0 ? recentUsers.map((user) => (
              <div key={user._id} className="flex items-center justify-between p-3 bg-white/[0.03] border border-white/5 rounded-xl hover:border-indigo-500/30 transition-all group">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-lg text-white font-black text-sm">
                    {user.username?.charAt(0)?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white font-bold text-sm group-hover:text-indigo-300 transition-colors">{user.username}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${user.role === 'admin' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-white/5 text-gray-500 border border-white/5'}`}>
                    {user.role}
                  </span>
                  <span className="text-xs text-gray-600">
                    {new Date(user.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              </div>
            )) : (
              <div className="py-12 text-center text-gray-600">
                <span className="text-4xl block mb-3">👤</span>
                <p className="text-sm font-bold">No players registered yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 shadow-xl">
          <h2 className="text-lg font-black text-white uppercase tracking-widest mb-6">Activity Log</h2>
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {recentActivities.length > 0 ? recentActivities.map((activity, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-white/[0.03] rounded-xl border border-white/5">
                <div className="w-2 h-2 mt-2 bg-indigo-500 rounded-full flex-shrink-0 shadow-[0_0_6px_rgba(99,102,241,0.8)]"></div>
                <div>
                  <p className="text-white text-xs font-semibold leading-relaxed">{activity.action}</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    {activity.time ? new Date(activity.time).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : 'Just now'}
                  </p>
                </div>
              </div>
            )) : (
              <div className="py-12 text-center text-gray-600">
                <span className="text-4xl block mb-3">📋</span>
                <p className="text-sm font-bold">No activities yet</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 shadow-xl">
        <h2 className="text-lg font-black text-white uppercase tracking-widest mb-6">Quick Actions</h2>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
          <QuickAction to="/tournaments" icon="🏆" label="Tournaments" accent="amber" />
          <QuickAction to="/matches" icon="⚔️" label="Match Results" accent="rose" />
          <QuickAction to="/users" icon="👤" label="Players" accent="indigo" />
          <QuickAction to="/teams" icon="🎮" label="Teams" accent="purple" />
          <QuickAction to="/certificates" icon="🏅" label="Certificates" accent="emerald" />
          <QuickAction to="/settings" icon="⚙️" label="Settings" accent="sky" />
        </div>
      </div>

      {/* Platform Health Bar */}
      <div className="bg-[#0f1117] border border-white/10 rounded-2xl p-6 shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-black text-white uppercase tracking-widest">Platform Health</h2>
          <span className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            All Systems Operational
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
            <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-2">Match Completion Rate</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-white/5 rounded-full h-2">
                <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-2 rounded-full transition-all duration-1000" style={{ width: `${winRate}%` }}></div>
              </div>
              <span className="text-white font-black text-sm tabular-nums">{winRate}%</span>
            </div>
          </div>
          <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
            <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-2">User Activation Rate</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-white/5 rounded-full h-2">
                {(() => {
                  const rate = stats?.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0;
                  return (
                    <>
                      <div className="bg-gradient-to-r from-indigo-500 to-indigo-400 h-2 rounded-full transition-all duration-1000" style={{ width: `${rate}%` }}></div>
                      <span className="text-white font-black text-sm tabular-nums sr-only">{rate}%</span>
                    </>
                  );
                })()}
              </div>
              <span className="text-white font-black text-sm tabular-nums">
                {stats?.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0}%
              </span>
            </div>
          </div>
          <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
            <p className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-2">Tournament Fill Rate</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-white/5 rounded-full h-2">
                {(() => {
                  const rate = stats?.totalTournaments > 0 ? Math.round(((stats.ongoingTournaments + stats.completedMatches) / Math.max(stats.totalTournaments, 1)) * 100) : 0;
                  const capped = Math.min(rate, 100);
                  return (
                    <div className="bg-gradient-to-r from-amber-500 to-amber-400 h-2 rounded-full transition-all duration-1000" style={{ width: `${capped}%` }}></div>
                  );
                })()}
              </div>
              <span className="text-white font-black text-sm tabular-nums">
                {stats?.ongoingTournaments || 0}/{stats?.totalTournaments || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;