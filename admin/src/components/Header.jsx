import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BellIcon, UserCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import api from '../services/api';

const POLL_INTERVAL_MS = 60_000; // refresh every 60 seconds

const Header = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('adminUser') || '{}');

  // ── Notification state ──────────────────────────────────────────────────────
  const [notifications, setNotifications] = useState(null); // null = loading
  const [showPanel, setShowPanel] = useState(false);
  const [panelLoading, setPanelLoading] = useState(false);
  const panelRef = useRef(null);
  const bellRef = useRef(null);

  // Fetch notification summary from backend
  const fetchNotifications = useCallback(async (showLoader = false) => {
    if (showLoader) setPanelLoading(true);
    try {
      const res = await api.get('/admin/notifications');
      setNotifications(res.data);
    } catch {
      // silently fail — don't spam toast on poll failure
    } finally {
      if (showLoader) setPanelLoading(false);
    }
  }, []);

  // Initial load + polling
  useEffect(() => {
    fetchNotifications();
    const id = setInterval(fetchNotifications, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target) &&
        bellRef.current && !bellRef.current.contains(e.target)
      ) {
        setShowPanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleBellClick = () => {
    const opening = !showPanel;
    setShowPanel(opening);
    if (opening) fetchNotifications(true);
  };

  const totalCount = notifications?.totalCount ?? 0;

  // ── Notification item helpers ────────────────────────────────────────────────
  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <header className="bg-white/5 backdrop-blur-md border-b border-white/10 px-6 py-4 relative z-50">
      <div className="flex items-center justify-between">
        {/* Left: page greeting */}
        <h1 className="text-xl font-semibold text-white">
          Welcome back, <span className="text-indigo-400">{user?.name || 'Admin'}</span>
        </h1>

        <div className="flex items-center space-x-3">

          {/* ── Notification Bell ─────────────────────────────────────────── */}
          <div className="relative">
            <button
              ref={bellRef}
              onClick={handleBellClick}
              className={`relative p-2.5 rounded-xl transition-all duration-200 border ${
                showPanel
                  ? 'bg-indigo-500/20 border-indigo-500/50 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-white/10 border-transparent'
              }`}
              title="Notifications"
            >
              <BellIcon className="w-6 h-6" />
              {/* Badge */}
              {totalCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-lg shadow-rose-500/40 tabular-nums">
                  {totalCount > 99 ? '99+' : totalCount}
                </span>
              )}
              {totalCount === 0 && notifications !== null && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              )}
            </button>

            {/* ── Notification Dropdown Panel ──────────────────────────────── */}
            {showPanel && (
              <div
                ref={panelRef}
                className="absolute right-0 top-full mt-2 w-[380px] bg-[#0d1117] border border-white/10 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden"
              >
                {/* Panel header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
                  <div>
                    <p className="text-white font-black text-sm">Notifications</p>
                    <p className="text-gray-500 text-xs mt-0.5">
                      {totalCount > 0 ? `${totalCount} item${totalCount > 1 ? 's' : ''} need attention` : 'All clear ✓'}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowPanel(false)}
                    className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </div>

                {panelLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : (
                  <div className="max-h-[420px] overflow-y-auto">

                    {/* ── Summary chips ── */}
                    <div className="grid grid-cols-3 gap-3 p-4 border-b border-white/[0.06]">
                      <Link
                        to="/teams"
                        onClick={() => setShowPanel(false)}
                        className="flex flex-col items-center gap-1 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl hover:border-amber-500/50 transition-all group"
                      >
                        <span className="text-2xl font-black text-amber-400 tabular-nums group-hover:scale-110 transition-transform">
                          {notifications?.pendingTeams ?? 0}
                        </span>
                        <span className="text-[10px] font-black text-amber-500/80 uppercase tracking-widest">Teams</span>
                        <span className="text-[9px] text-amber-600">Pending</span>
                      </Link>
                      <Link
                        to="/support"
                        onClick={() => setShowPanel(false)}
                        className="flex flex-col items-center gap-1 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl hover:border-rose-500/50 transition-all group"
                      >
                        <span className="text-2xl font-black text-rose-400 tabular-nums group-hover:scale-110 transition-transform">
                          {notifications?.openTickets ?? 0}
                        </span>
                        <span className="text-[10px] font-black text-rose-500/80 uppercase tracking-widest">Tickets</span>
                        <span className="text-[9px] text-rose-600">Open</span>
                      </Link>
                      <Link
                        to="/matches"
                        onClick={() => setShowPanel(false)}
                        className="flex flex-col items-center gap-1 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl hover:border-emerald-500/50 transition-all group"
                      >
                        <span className="text-2xl font-black text-emerald-400 tabular-nums group-hover:scale-110 transition-transform">
                          {notifications?.liveMatches ?? 0}
                        </span>
                        <span className="text-[10px] font-black text-emerald-500/80 uppercase tracking-widest">Matches</span>
                        <span className="text-[9px] text-emerald-600">Live</span>
                      </Link>
                    </div>

                    {/* ── Pending teams list ── */}
                    {notifications?.items?.teams?.length > 0 && (
                      <div className="px-4 pt-4 pb-2">
                        <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">
                          🟡 Pending Team Approvals
                        </p>
                        <div className="space-y-1">
                          {notifications.items.teams.map((team) => (
                            <Link
                              key={team._id}
                              to="/teams"
                              onClick={() => setShowPanel(false)}
                              className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.04] transition-all group"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center text-amber-400 text-sm font-black">
                                  🎮
                                </div>
                                <div>
                                  <p className="text-white text-xs font-bold group-hover:text-amber-300 transition-colors">
                                    {team.name}
                                  </p>
                                  <p className="text-gray-600 text-[10px]">{team.game}</p>
                                </div>
                              </div>
                              <span className="text-gray-600 text-[10px] font-bold shrink-0">
                                {timeAgo(team.createdAt)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* ── Open support tickets list ── */}
                    {notifications?.items?.tickets?.length > 0 && (
                      <div className="px-4 pt-3 pb-4">
                        <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">
                          🔴 Open Support Tickets
                        </p>
                        <div className="space-y-1">
                          {notifications.items.tickets.map((ticket) => (
                            <Link
                              key={ticket._id}
                              to="/support"
                              onClick={() => setShowPanel(false)}
                              className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.04] transition-all group"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 bg-rose-500/20 rounded-lg flex items-center justify-center text-rose-400 text-sm font-black shrink-0">
                                  💬
                                </div>
                                <div className="min-w-0">
                                  <p className="text-white text-xs font-bold truncate group-hover:text-rose-300 transition-colors">
                                    {ticket.subject}
                                  </p>
                                  <p className="text-gray-600 text-[10px]">{ticket.name} · {ticket.category}</p>
                                </div>
                              </div>
                              <span className="text-gray-600 text-[10px] font-bold shrink-0 ml-2">
                                {timeAgo(ticket.createdAt)}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* ── Empty state ── */}
                    {totalCount === 0 && (
                      <div className="py-12 flex flex-col items-center gap-3">
                        <span className="text-4xl opacity-30">🎉</span>
                        <p className="text-gray-500 font-bold text-sm">Everything is under control!</p>
                        <p className="text-gray-600 text-xs">No pending approvals or open tickets.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer */}
                <div className="border-t border-white/[0.06] px-4 py-3 flex gap-2">
                  <Link
                    to="/teams"
                    onClick={() => setShowPanel(false)}
                    className="flex-1 text-center py-2 bg-white/[0.04] hover:bg-white/[0.08] text-gray-400 hover:text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-all"
                  >
                    Teams
                  </Link>
                  <Link
                    to="/support"
                    onClick={() => setShowPanel(false)}
                    className="flex-1 text-center py-2 bg-white/[0.04] hover:bg-white/[0.08] text-gray-400 hover:text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-all"
                  >
                    Support
                  </Link>
                  <button
                    onClick={() => { fetchNotifications(true); }}
                    className="flex-1 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all border border-indigo-500/20"
                  >
                    ↻ Refresh
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── Admin Profile Button ────────────────────────────────────────── */}
          <button
            onClick={() => navigate('/settings')}
            className="flex items-center space-x-3 hover:bg-white/10 px-3 py-2 rounded-xl transition-colors border border-transparent hover:border-white/10"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/30 flex-shrink-0">
              <span className="text-white font-black text-sm">
                {user?.name?.charAt(0)?.toUpperCase() || 'A'}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-white text-sm font-semibold leading-none">{user?.name || 'Admin'}</p>
              <p className="text-xs text-gray-500 mt-0.5">Administrator</p>
            </div>
          </button>

        </div>
      </div>
    </header>
  );
};

export default Header;