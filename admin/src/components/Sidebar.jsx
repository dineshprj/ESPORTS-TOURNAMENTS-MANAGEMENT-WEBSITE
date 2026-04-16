import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import api from '../services/api';

const navItems = [
  { path: '/dashboard',    icon: '📊', label: 'Dashboard' },
  { path: '/tournaments',  icon: '🏆', label: 'Tournaments' },
  { path: '/matches',      icon: '⚔️',  label: 'Match Results' },
  { path: '/users',        icon: '👤', label: 'Players' },
  { path: '/teams',        icon: '🎮', label: 'Teams',        badgeKey: 'pendingTeams' },
  { path: '/certificates', icon: '🏅', label: 'Certificates' },
  { path: '/support',      icon: '💬', label: 'Support Tickets', badgeKey: 'openTickets' },
  { path: '/settings',     icon: '⚙️',  label: 'Settings' },
];

const Sidebar = () => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
  const [badges, setBadges] = useState({});

  const adminUser2 = (() => {
    try { return JSON.parse(localStorage.getItem('adminUser') || '{}'); } catch { return {}; }
  })();

  // Fetch notification counts for sidebar badges
  const fetchBadges = useCallback(async () => {
    try {
      const res = await api.get('/admin/notifications');
      setBadges({
        pendingTeams: res.data.pendingTeams || 0,
        openTickets:  res.data.openTickets  || 0,
      });
    } catch {
      // silently ignore
    }
  }, []);

  useEffect(() => {
    fetchBadges();
    const id = setInterval(fetchBadges, 60_000);
    return () => clearInterval(id);
  }, [fetchBadges]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/login');
  };

  return (
    <div className={`${collapsed ? 'w-[72px]' : 'w-64'} flex flex-col h-full bg-[#08090d] border-r border-white/[0.06] transition-all duration-300 ease-in-out flex-shrink-0`}>
      
      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center px-4' : 'px-5'} h-16 border-b border-white/[0.06]`}>
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-black text-white text-sm flex-shrink-0 shadow-[0_0_12px_rgba(99,102,241,0.5)]">
          S
        </div>
        {!collapsed && (
          <div className="ml-3 overflow-hidden">
            <div className="flex items-baseline gap-2 text-white font-black text-sm tracking-widest uppercase leading-none">
              <span>Satyam</span>
              <span>Esports</span>
            </div>
            <p className="text-indigo-400 text-[9px] font-bold uppercase tracking-[0.3em] mt-0.5">Admin Console</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`${collapsed ? 'hidden' : 'ml-auto'} w-7 h-7 flex items-center justify-center rounded-lg text-gray-600 hover:text-white hover:bg-white/10 transition-all text-xs`}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          ◀
        </button>
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mx-auto mt-3 w-8 h-8 flex items-center justify-center rounded-lg text-gray-600 hover:text-white hover:bg-white/10 transition-all text-xs"
        >
          ▶
        </button>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const badgeCount = item.badgeKey ? (badges[item.badgeKey] || 0) : 0;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : ''}
              className={({ isActive }) =>
                `flex items-center ${collapsed ? 'justify-center' : 'gap-3'} px-3 py-2.5 rounded-xl transition-all duration-200 group relative ${
                  isActive
                     ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]'
                     : 'text-gray-500 hover:text-white hover:bg-white/[0.06]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="text-base flex-shrink-0 relative">
                    {item.icon}
                    {/* Badge on icon when sidebar is collapsed */}
                    {collapsed && badgeCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center tabular-nums shadow-sm">
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </span>
                    )}
                  </span>
                  {!collapsed && (
                    <>
                      <span className={`text-xs font-bold uppercase tracking-widest flex-1 ${isActive ? 'text-white' : ''}`}>
                        {item.label}
                      </span>
                      {/* Inline badge count */}
                      {badgeCount > 0 && (
                        <span className={`min-w-[20px] h-5 px-1.5 rounded-full flex items-center justify-center text-[10px] font-black tabular-nums ${
                          isActive ? 'bg-white/20 text-white' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}>
                          {badgeCount > 99 ? '99+' : badgeCount}
                        </span>
                      )}
                      {/* Active dot (only when no badge) */}
                      {badgeCount === 0 && (
                        <span className={`w-1.5 h-1.5 rounded-full transition-all ${isActive ? 'bg-white' : 'bg-transparent'}`} />
                      )}
                    </>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Admin profile + logout */}
      <div className="border-t border-white/[0.06] p-3 space-y-2">
        {!collapsed && (
          <div className="flex items-center gap-3 px-3 py-2 bg-white/[0.03] rounded-xl border border-white/[0.06]">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-black text-white text-xs flex-shrink-0">
              {adminUser2?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="text-white text-xs font-bold truncate">{adminUser2?.name || 'Admin'}</p>
              <p className="text-gray-600 text-[10px] font-medium truncate">{adminUser2?.email || ''}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          title={collapsed ? 'Logout' : ''}
          className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'} w-full px-3 py-2.5 rounded-xl text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all text-xs font-bold uppercase tracking-widest`}
        >
          <span className="text-base">🚪</span>
          {!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
