import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { notificationsAPI } from '../services/api';
import { BellIcon, CheckCircleIcon, XCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';


const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [dismissingIds, setDismissingIds] = useState(new Set()); // IDs being animated out
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Notifications logic
  const fetchUnreadCount = async () => {
    if (!user) return;
    try {
      const { data } = await notificationsAPI.getUnreadCount();
      setUnreadCount(data.count);
    } catch (err) { console.error('Failed to fetch unread count'); }
  };

  const fetchNotifications = async () => {
    if (!user) return;
    setLoadingNotifs(true);
    try {
      const { data } = await notificationsAPI.getAll();
      setNotifications(data);
    } catch (err) { console.error('Failed to fetch notifications'); }
    finally { setLoadingNotifs(false); }
  };

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 60000); // Poll every minute
      return () => clearInterval(interval);
    }
  }, [user]);

  const toggleNotifications = () => {
    if (!showNotifications) {
      fetchNotifications();
      // Auto-clear badge the moment user opens the panel
      if (unreadCount > 0) {
        setUnreadCount(0);
        notificationsAPI.markAllAsRead().catch(() => {});
      }
    }
    setShowNotifications(!showNotifications);
  };

  const dismissNotification = async (notif, e) => {
    if (e) e.stopPropagation();
    // Instantly mark as dismissing (start fade)
    setDismissingIds(prev => new Set([...prev, notif._id]));
    // Decrement badge if unread
    if (!notif.isRead) setUnreadCount(c => Math.max(0, c - 1));
    try {
      await notificationsAPI.dismiss(notif._id);
    } catch (err) { console.error('Dismiss failed', err); }
    // Remove from list after animation (300ms)
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n._id !== notif._id));
      setDismissingIds(prev => { const s = new Set(prev); s.delete(notif._id); return s; });
    }, 300);
  };

  const dismissAll = async () => {
    // Animate all out
    setDismissingIds(new Set(notifications.map(n => n._id)));
    setUnreadCount(0);
    try { await notificationsAPI.dismissAll(); } catch (err) { console.error('Dismiss all failed', err); }
    setTimeout(() => {
      setNotifications([]);
      setDismissingIds(new Set());
    }, 350);
  };

  // Close mobile menu on route change
  useEffect(() => {
    setIsOpen(false);
    setShowNotifications(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsOpen(false);
    setUnreadCount(0);
  };

  const navLinks = [
    { name: 'Home',        path: '/' },
    { name: 'Tournaments', path: '/tournaments' },
    { name: 'Live',        path: '/matches/live', badge: true },
    { name: 'Rankings',    path: '/leaderboard' },
    { name: 'Certificates',path: '/certificates' },
    { name: 'Support',     path: '/support' },
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 ${
      scrolled 
      ? 'py-6 bg-[#070709]/80 backdrop-blur-2xl border-b border-white/5 shadow-2xl' 
      : 'py-12 bg-transparent'
    }`}>
      <div className="container mx-auto px-6 flex justify-between items-center transition-all duration-500">
        
        {/* LOGO AREA */}
        <Link to="/" className="group flex items-center space-x-3">
          <div className="w-12 h-12 bg-white flex items-center justify-center rounded-2xl group-hover:rotate-[360deg] transition-transform duration-700 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
             <span className="text-black font-black text-2xl tracking-tighter">S</span>
          </div>
          <div className="flex flex-col h-full justify-center">
             <div className="flex items-baseline gap-2 text-xl font-black text-white leading-none tracking-tighter uppercase group-hover:text-indigo-400 transition-colors">
               <span>Satyam</span>
               <span>Esports</span>
             </div>
             <span className="text-[9px] font-black tracking-[0.4em] text-gray-500 uppercase mt-1">Pro Gaming</span>
          </div>
        </Link>

        {/* DESKTOP NAV DOCKED */}
        <div className="hidden lg:flex items-center bg-white/[0.03] border border-white/5 backdrop-blur-xl px-2 py-2 rounded-2xl shadow-inner">
          {navLinks.map((link) => (
            <Link 
              key={link.name} 
              to={link.path}
              className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 relative group ${
                location.pathname === link.path 
                ? 'bg-white text-black shadow-lg translate-y-[-1px]' 
                : 'text-gray-500 hover:text-white'
              }`}
            >
              {link.name}
              {link.badge && (
                <span className="absolute top-1 right-2 flex h-1.5 w-1.5">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                   <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-indigo-500"></span>
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* RIGHT ACTION BUTTONS */}
        <div className="hidden lg:flex items-center space-x-6">
          {user ? (
            <div className="flex items-center space-x-6 relative">
              {/* Notification Bell */}
              <div className="relative">
                <button 
                  onClick={toggleNotifications}
                  className={`p-2.5 rounded-xl border transition-all ${
                    showNotifications 
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]' 
                    : 'bg-white/[0.03] border-white/5 text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <BellIcon className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center bg-red-600 text-white text-[10px] font-black rounded-full border-2 border-[#070709] shadow-lg">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-4 w-96 bg-[#0f111a] border border-white/[0.08] rounded-[2rem] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] overflow-hidden z-[120]">
                    <div className="p-6 border-b border-white/5 flex items-center justify-between">
                      <h3 className="text-white font-black uppercase tracking-widest text-xs">Notifications</h3>
                      {notifications.length > 0 && (
                        <button onClick={dismissAll} className="text-[10px] font-black text-red-400 hover:text-red-300 uppercase tracking-widest border border-red-500/20 px-2.5 py-1 rounded-full hover:bg-red-500/10 transition-all">
                          Clear All
                        </button>
                      )}
                    </div>
                    
                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                      {loadingNotifs ? (
                        <div className="p-20 flex flex-col items-center justify-center space-y-4">
                          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-gray-600 text-[10px] font-black uppercase tracking-widest">Loading...</p>
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="p-20 text-center">
                          <p className="text-gray-600 text-xs font-bold uppercase tracking-widest italic opacity-40">Frequency Clear</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-white/[0.04]">
                          {notifications.map((n) => (
                            <div
                              key={n._id}
                              onClick={(e) => dismissNotification(n, e)}
                              className={`p-5 hover:bg-white/[0.04] transition-all relative group cursor-pointer select-none ${
                                !n.isRead ? 'bg-indigo-500/[0.03]' : ''
                              } ${
                                dismissingIds.has(n._id)
                                  ? 'opacity-0 scale-95 pointer-events-none'
                                  : 'opacity-100 scale-100'
                              }`}
                              style={{ transition: 'opacity 0.28s ease, transform 0.28s ease' }}
                            >
                              {!n.isRead && <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500 shadow-[0_0_10px_rgba(79,70,229,0.5)]" />}

                              <div className="flex gap-4 items-start">
                                {/* Icon */}
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${
                                  n.type === 'team_approval' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                                  n.type === 'team_rejection' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                  'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                                }`}>
                                  {n.type === 'team_approval' ? <CheckCircleIcon className="w-5 h-5" /> :
                                   n.type === 'team_rejection' ? <XCircleIcon className="w-5 h-5" /> :
                                   <InformationCircleIcon className="w-5 h-5" />}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0 space-y-0.5">
                                  <p className="text-white text-xs font-black tracking-tight truncate">{n.title}</p>
                                  <p className="text-gray-500 text-[11px] leading-snug">{n.message}</p>
                                  <p className="text-[9px] text-gray-700 font-black uppercase mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                                </div>

                                {/* Dismiss ✕ button */}
                                <button
                                  onClick={(e) => dismissNotification(n, e)}
                                  className="shrink-0 w-6 h-6 rounded-lg bg-white/[0.02] border border-white/[0.05] flex items-center justify-center text-gray-700 hover:text-white hover:bg-red-500/20 hover:border-red-500/30 opacity-0 group-hover:opacity-100 transition-all text-[10px] font-black"
                                  title="Dismiss"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <Link to="/dashboard" onClick={() => setShowNotifications(false)} className="block p-4 bg-white/5 border-t border-white/5 text-center text-[10px] font-black text-gray-500 hover:text-white hover:bg-white/10 transition-all uppercase tracking-[0.2em]">
                      View All Notifications →
                    </Link>
                  </div>
                )}
              </div>

              <Link to="/dashboard" className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors">Dashboard</Link>
              <button 
                onClick={handleLogout}
                className="px-8 py-3 bg-red-600/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-lg active:scale-95"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-8">
              <Link to="/login" className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors">Login</Link>
              <Link 
                to="/register" 
                className="px-8 py-3 bg-white text-black rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(79,70,229,0.4)]"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE TRIGGER */}
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="lg:hidden w-12 h-12 flex flex-col items-center justify-center space-y-1.5 focus:outline-none"
        >
          <div className={`w-6 h-0.5 bg-white transition-all duration-300 ${isOpen ? 'rotate-45 translate-y-2' : ''}`}></div>
          <div className={`w-6 h-0.5 bg-white transition-all duration-300 ${isOpen ? 'opacity-0' : ''}`}></div>
          <div className={`w-6 h-0.5 bg-white transition-all duration-300 ${isOpen ? '-rotate-45 -translate-y-2' : ''}`}></div>
        </button>
      </div>

      {/* MOBILE FULLSCREEN OVERLAY */}
      <div className={`fixed inset-0 bg-[#070709] z-[110] flex flex-col items-center justify-center space-y-10 transition-all duration-500 lg:hidden ${
        isOpen ? 'translate-y-0' : 'translate-y-[-100%] pointer-events-none'
      }`}>
        <button onClick={() => setIsOpen(false)} className="absolute top-8 right-8 text-white">
           <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
        
        <div className="flex flex-col items-center space-y-8">
          {navLinks.map((link) => (
            <Link 
              key={link.name} 
              to={link.path}
              className="text-4xl font-black uppercase tracking-tighter hover:text-indigo-500 transition-colors"
            >
              {link.name}
            </Link>
          ))}
        </div>

        <div className="pt-10 flex flex-col items-center space-y-6 w-full px-12">
           {user ? (
             <>
               {/* MOBILE NOTIFICATIONS */}
               <div className="w-full space-y-4">
                 <div className="flex items-center justify-between">
                   <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Notifications</p>
                   {unreadCount > 0 && <span className="px-2 py-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full">{unreadCount} New</span>}
                 </div>
                 {notifications.length > 0 ? (
                   <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2">
                     {notifications.slice(0, 3).map(n => (
                       <div key={n._id} className="p-3 bg-white/[0.03] border border-white/5 rounded-xl">
                         <p className="text-white text-[10px] font-bold">{n.title}</p>
                         <p className="text-gray-500 text-[9px] mt-1">{n.message}</p>
                       </div>
                     ))}
                   </div>
                 ) : (
                   <p className="text-gray-600 text-[10px] text-center py-4 border border-dashed border-white/5 rounded-xl">No active signals</p>
                 )}
               </div>

               <Link to="/dashboard" onClick={() => setIsOpen(false)} className="text-2xl font-black text-gray-500 hover:text-white transition-colors">DASHBOARD</Link>
               <button onClick={handleLogout} className="w-full py-6 bg-red-600 rounded-3xl font-black uppercase tracking-widest hover:bg-red-500 transition-colors shadow-lg active:scale-95">LOGOUT</button>
             </>
           ) : (
             <>
               <Link to="/login" className="text-2xl font-black text-gray-500">LOGIN</Link>
               <Link to="/register" className="w-full py-6 bg-white text-black rounded-3xl font-black uppercase tracking-widest text-center">REGISTER</Link>
             </>
           )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;