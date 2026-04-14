import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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

  // Close mobile menu on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsOpen(false);
  };

  const navLinks = [
    { name: 'Home',        path: '/' },
    { name: 'Tournaments', path: '/tournaments' },
    { name: 'Live',        path: '/matches/live', badge: true },
    { name: 'Rankings',    path: '/leaderboard' },
    { name: 'Certs',       path: '/certificates' },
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
            <div className="flex items-center space-x-6">
              <Link to="/dashboard" className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors">Dashboard</Link>
              <button 
                onClick={handleLogout}
                className="px-8 py-3 bg-red-600/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-lg active:scale-95"
              >
                Terminate
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-8">
              <Link to="/login" className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors">Login</Link>
              <Link 
                to="/register" 
                className="px-8 py-3 bg-white text-black rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(79,70,229,0.4)]"
              >
                Initialize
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
               <Link to="/dashboard" className="text-2xl font-black text-gray-500">DASHBOARD</Link>
               <button onClick={handleLogout} className="w-full py-6 bg-red-600 rounded-3xl font-black uppercase tracking-widest">LOGOUT</button>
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