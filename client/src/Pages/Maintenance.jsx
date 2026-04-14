import React, { useEffect, useState } from 'react';

const Maintenance = ({ siteName = 'Satyam Esports' }) => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(d => d.length >= 3 ? '' : d + '.');
    }, 600);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#07080c] flex flex-col items-center justify-center text-white font-inter relative overflow-hidden">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{ backgroundImage: 'linear-gradient(to right, #4f46e5 1px, transparent 1px), linear-gradient(to bottom, #4f46e5 1px, transparent 1px)', backgroundSize: '60px 60px' }}
      />

      {/* Animated glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />

      <div className="relative z-10 max-w-lg text-center px-6">
        {/* Logo */}
        <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center font-black text-3xl mx-auto mb-8 shadow-[0_0_40px_rgba(99,102,241,0.5)]">
          S
        </div>

        {/* Status badge */}
        <div className="inline-flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest mb-8">
          <span className="w-2 h-2 bg-rose-400 rounded-full animate-pulse" />
          System Offline
        </div>

        <h1 className="text-5xl md:text-6xl font-black tracking-tighter mb-4">
          Under
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
            Maintenance
          </span>
        </h1>

        <p className="text-gray-400 text-lg font-light leading-relaxed mb-10">
          <strong className="text-white">{siteName}</strong> is temporarily down for scheduled maintenance. Our engineers are working to get things back online.
        </p>

        {/* Progress indicator */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-500 text-xs font-bold uppercase tracking-widest">System Status</span>
            <span className="text-indigo-400 text-xs font-black">Restoring{dots}</span>
          </div>
          <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
              style={{ animation: 'progress 2s ease-in-out infinite alternate', width: '65%' }}
            />
          </div>
          <p className="text-gray-600 text-xs mt-3">Please check back shortly. Planned downtime is usually brief.</p>
        </div>
      </div>

      <style>{`
        @keyframes progress {
          from { width: 30%; }
          to { width: 80%; }
        }
      `}</style>
    </div>
  );
};

export default Maintenance;
