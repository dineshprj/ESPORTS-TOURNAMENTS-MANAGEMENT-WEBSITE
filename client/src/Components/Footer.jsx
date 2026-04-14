import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-[#070709] border-t border-white/5 py-24 relative overflow-hidden">
      {/* Decorative Blur Backgrounds */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[100px] pointer-events-none translate-x-1/2 -translate-y-1/2"></div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 lg:gap-24 mb-20">
          
          {/* Brand Identity */}
          <div className="lg:col-span-2">
            <Link to="/" className="group flex items-center space-x-3 mb-10">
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
            <p className="text-gray-500 text-lg font-light leading-loose max-w-md">
              The premier ecosystem for next-generation competitive gaming. Manage factions, dominate tournament lobbies, and build your digital legacy on a foundation of performance-driven data.
            </p>
            <div className="flex space-x-4 mt-10">
               {['𝕏', '🎮', '🎥', '🎯'].map((icon, idx) => (
                  <button key={idx} className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center text-xl hover:bg-white hover:text-black transition-all hover:-translate-y-1">
                     {icon}
                  </button>
               ))}
            </div>
          </div>

          {/* Navigation Matrix */}
          <div>
            <h3 className="text-white font-black uppercase tracking-[0.3em] text-[10px] mb-8">System Directory</h3>
            <ul className="space-y-4">
              <li><Link to="/tournaments" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Tournaments</Link></li>
              <li><Link to="/teams" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Faction Lab</Link></li>
              <li><Link to="/matches/live" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Live Operations</Link></li>
              <li><Link to="/leaderboard" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Rankings</Link></li>
            </ul>
          </div>

          {/* Operational Support */}
          <div>
            <h3 className="text-white font-black uppercase tracking-[0.3em] text-[10px] mb-8">Base Support</h3>
            <ul className="space-y-4">
              <li><a href="#" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Help Center</a></li>
              <li><a href="#" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">API Docs</a></li>
              <li><a href="#" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Status</a></li>
              <li><a href="#" className="text-gray-500 hover:text-indigo-400 font-bold uppercase tracking-widest text-[11px] transition-colors">Legal Terms</a></li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom Fine Print */}
        <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
           <p className="text-[10px] font-bold text-gray-700 uppercase tracking-[0.3em]">
              © 2026 Satyam Esports Ecosystem. All Rights Reserved.
           </p>
           <div className="flex space-x-8 text-[10px] font-bold text-gray-700 uppercase tracking-widest">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Cookie Notice</a>
              <a href="#" className="hover:text-white transition-colors">Conduct Policy</a>
           </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
