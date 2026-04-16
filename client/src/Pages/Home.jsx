import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

// Game mode definitions — keys match tournament.game from DB
const MODES = [
  {
    key:   'Full Map - Solo',
    icon:  '🎯',
    label: 'Full Map Solo',
    short: 'Solo',
    desc:  '48 players · 1 per slot · Last man standing · Kill bonuses apply',
    color: 'from-sky-600 to-sky-900',
    border:'border-sky-500/30',
    glow:  'rgba(14,165,233,0.25)',
    accent:'text-sky-400',
  },
  {
    key:   'Full Map - Duo',
    icon:  '👥',
    label: 'Full Map Duo',
    short: 'Duo',
    desc:  '24 teams · 2 players each · 48 total · Top 3 share the prize pool',
    color: 'from-indigo-600 to-indigo-900',
    border:'border-indigo-500/30',
    glow:  'rgba(99,102,241,0.25)',
    accent:'text-indigo-400',
  },
  {
    key:   'Full Map - Squad',
    icon:  '🛡️',
    label: 'Full Map Squad',
    short: 'Squad',
    desc:  '12 teams · 4 players each · 48 total · Top 3 share the prize pool',
    color: 'from-purple-600 to-purple-900',
    border:'border-purple-500/30',
    glow:  'rgba(168,85,247,0.25)',
    accent:'text-purple-400',
  },
  {
    key:   'Clash Squad 4v4',
    icon:  '⚔️',
    label: 'Clash Squad 4v4',
    short: 'CS',
    desc:  '2 teams · 4 vs 4 · Winner takes all 85% of prize pool',
    color: 'from-rose-600 to-rose-900',
    border:'border-rose-500/30',
    glow:  'rgba(244,63,94,0.25)',
    accent:'text-rose-400',
  },
];

// ── Shared prize engine (mirrors backend logic exactly) ──────────────────────
const calcWinnersPool  = (teams, entryFee) => Math.round((teams || 0) * entryFee * 0.85);
const calcMaxPool      = (maxTeams, entryFee) => Math.round((maxTeams || 0) * entryFee * 0.85);

// Per-kill prize — Solo only (35% of winners pool / number of kills)
function calcKillBonus(game, entryFee, teams) {
  if (game === 'Full Map - Solo' && entryFee > 0 && teams > 0) {
    const wp = calcWinnersPool(teams, entryFee);
    const kills = Math.max(1, teams - 1);
    const killPool = Math.round(wp * 0.35);
    return { perKill: kills > 0 ? Math.round(killPool / kills) : 0 };
  }
  return { perKill: 0 };
}

// ── Home Page ────────────────────────────────────────────────────────────────
const Home = () => {
  const { user } = useContext(AuthContext);
  const [allTournaments, setAllTournaments] = useState([]);
  const [liveMatches,    setLiveMatches]    = useState([]);
  const [topPlayers,     setTopPlayers]     = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [activeMode,     setActiveMode]     = useState('Full Map - Solo');

  useEffect(() => {
    fetchHomeData();
    // Auto-refresh every 30 seconds so prize pools and slots stay live
    const interval = setInterval(fetchHomeData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchHomeData = async () => {
    try {
      const [tourRes, matchRes, playerRes] = await Promise.all([
        fetch('/api/tournaments'),
        fetch('/api/matches/live'),
        fetch('/api/leaderboard'),
      ]);
      const tours   = await tourRes.json();
      const matches = matchRes.ok ? await matchRes.json() : [];
      const players = await playerRes.json();

      setAllTournaments(Array.isArray(tours)   ? tours   : []);
      setLiveMatches(Array.isArray(matches)    ? matches : []);
      setTopPlayers(Array.isArray(players)     ? players.slice(0, 5) : []);
    } catch (err) {
      console.error('Home fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Tournaments filtered by selected mode (upcoming + ongoing)
  const modeTournaments = allTournaments.filter(
    t => t.game === activeMode && (t.status === 'upcoming' || t.status === 'ongoing')
  );

  // Stats for the mode card header
  const modeData   = MODES.find(m => m.key === activeMode);
  const totalSlots = modeTournaments.reduce((acc, t) => acc + (t.maxTeams || 0), 0);
  const filled     = modeTournaments.reduce((acc, t) => acc + (t.teams?.length || 0), 0);
  const totalLive  = modeTournaments.filter(t => t.status === 'ongoing').length;
  const totalMaxPool = modeTournaments.reduce((acc, t) =>
    t.entryFee > 0 ? acc + calcMaxPool(t.maxTeams, t.entryFee) : acc, 0
  );

  if (loading) return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center">
      <div className="w-16 h-16 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-32 selection:bg-orange-500/30">

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center justify-center pt-[180px] pb-32 overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[#070709]" />
          <div className="absolute top-1/4 left-1/4 w-[700px] h-[700px] bg-orange-600/10 rounded-full blur-[180px] mix-blend-screen animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[150px] mix-blend-screen" />
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
        </div>

        <div className="relative z-10 container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-3 px-6 py-2.5 bg-orange-500/10 border border-orange-500/30 rounded-full mb-10 backdrop-blur-md">
            <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
            <span className="text-orange-400 font-black uppercase tracking-[0.4em] text-[10px]">
              Free Fire MAX · Official Esports Hub
            </span>
          </div>

          <h1 className="text-7xl md:text-[9rem] font-black tracking-tighter leading-[0.85] mb-10 drop-shadow-2xl">
            SURVIVE.{' '}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-red-400 to-yellow-400">
              BOOYAH.
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-gray-400 font-light max-w-3xl mx-auto mb-14 leading-relaxed">
            India's premier <strong className="text-white">Free Fire MAX</strong> tournament platform.
            Enter Solo, Duo, Squad & Clash Squad lobbies. Win. Dominate. Collect the prize.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link to="/tournaments"
              className="w-full sm:w-auto px-14 py-5 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-105 hover:shadow-[0_0_40px_rgba(249,115,22,0.4)] transition-all duration-500 shadow-lg"
            >
              🏆 Enter Tournament
            </Link>
            {!user && (
              <Link to="/register"
                className="w-full sm:w-auto px-14 py-5 bg-white/[0.05] border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-white hover:text-black transition-all duration-500 backdrop-blur-xl"
              >
                Create Account
              </Link>
            )}
            {user && (
              <Link to="/dashboard"
                className="w-full sm:w-auto px-14 py-5 bg-white/[0.05] border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-white hover:text-black transition-all duration-500 backdrop-blur-xl"
              >
                My Dashboard →
              </Link>
            )}
          </div>

          {/* Live stats bar */}
          <div className="mt-16 inline-flex flex-wrap justify-center items-center gap-6 bg-white/[0.03] border border-white/[0.08] rounded-2xl px-8 py-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-rose-400 rounded-full animate-pulse" />
              <span className="text-rose-400 font-black">{liveMatches.length} Live Matches</span>
            </div>
            <div className="w-px h-4 bg-white/10 hidden sm:block" />
            <span className="text-gray-400">
              {allTournaments.filter(t => t.status === 'upcoming' || t.status === 'ongoing').length} Active Tournaments
            </span>
            <div className="w-px h-4 bg-white/10 hidden sm:block" />
            <span className="text-gray-400">
              {topPlayers.length > 0 ? `👑 ${topPlayers[0]?.username || ''} leading` : 'Rankings live'}
            </span>
          </div>
        </div>

        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 opacity-20 animate-bounce">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7-7v14" />
          </svg>
        </div>
      </section>

      <div className="container mx-auto px-4 py-24 space-y-32">

        {/* ── GAME MODES + LIVE TOURNAMENTS ────────────────────────────────── */}
        <section>
          <div className="text-center mb-14">
            <span className="text-orange-500 font-black uppercase tracking-[0.3em] text-[10px] mb-4 block">Game Modes</span>
            <h2 className="text-5xl md:text-6xl font-black tracking-tight uppercase">Pick Your Battle</h2>
            <p className="text-gray-500 mt-4 font-light max-w-xl mx-auto">
              Select a mode to see live & upcoming tournaments with real-time prize pools.
            </p>
          </div>

          {/* Mode tabs */}
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            {MODES.map(m => {
              const cnt = allTournaments.filter(
                t => t.game === m.key && (t.status === 'upcoming' || t.status === 'ongoing')
              ).length;
              return (
                <button key={m.key} onClick={() => setActiveMode(m.key)}
                  className={`relative px-6 py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all duration-300 ${
                    activeMode === m.key
                      ? 'bg-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.4)]'
                      : 'bg-white/[0.03] text-gray-500 hover:text-white hover:bg-white/5 border border-white/[0.06]'
                  }`}
                >
                  {m.icon} {m.label}
                  {cnt > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                      {cnt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mode detail banner — dynamic stats */}
          {modeData && (
            <div className={`relative bg-gradient-to-br ${modeData.color} rounded-3xl p-8 md:p-12 border ${modeData.border} overflow-hidden shadow-2xl transition-all duration-500 mb-10`}
              style={{ boxShadow: `0 0 80px ${modeData.glow}` }}>
              <div className="absolute inset-0 opacity-[0.05]"
                style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="flex items-center gap-6">
                  <span className="text-6xl">{modeData.icon}</span>
                  <div>
                    <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white mb-1">{modeData.label}</h3>
                    <p className="text-white/60 text-sm font-light">{modeData.desc}</p>
                  </div>
                </div>

                {/* Live dynamic stats */}
                <div className="flex flex-wrap gap-4">
                  <div className="bg-black/30 rounded-2xl px-5 py-3 text-center border border-white/10">
                    <p className="text-white/50 text-[9px] font-black uppercase tracking-widest mb-1">Active</p>
                    <p className="text-white font-black text-2xl">{modeTournaments.length}</p>
                    <p className="text-white/40 text-[9px]">tournaments</p>
                  </div>
                  {totalLive > 0 && (
                    <div className="bg-rose-500/20 rounded-2xl px-5 py-3 text-center border border-rose-500/30">
                      <p className="text-rose-400 text-[9px] font-black uppercase tracking-widest mb-1 animate-pulse">🔴 Live</p>
                      <p className="text-white font-black text-2xl">{totalLive}</p>
                      <p className="text-rose-400/60 text-[9px]">running now</p>
                    </div>
                  )}
                  <div className="bg-black/30 rounded-2xl px-5 py-3 text-center border border-white/10">
                    <p className="text-white/50 text-[9px] font-black uppercase tracking-widest mb-1">Slots</p>
                    <p className="text-white font-black text-2xl">{filled}<span className="text-white/30 text-base">/{totalSlots}</span></p>
                    <p className="text-white/40 text-[9px]">filled</p>
                  </div>
                  {totalMaxPool > 0 && (
                    <div className="bg-yellow-500/10 rounded-2xl px-5 py-3 text-center border border-yellow-500/20">
                      <p className="text-yellow-500/70 text-[9px] font-black uppercase tracking-widest mb-1">Max Prize</p>
                      <p className="text-yellow-400 font-black text-2xl">₹{totalMaxPool.toLocaleString('en-IN')}</p>
                      <p className="text-yellow-500/40 text-[9px]">at full capacity</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Live tournament cards for selected mode */}
          {modeTournaments.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {modeTournaments.slice(0, 6).map(t => {
                const ppt = t.playersPerTeam || (
                  t.game === 'Full Map - Solo' ? 1 :
                  t.game === 'Full Map - Duo'  ? 2 : 4
                );
                const enrolled    = t.teams?.length || 0;
                const maxTeams    = t.maxTeams || 0;
                const filledP     = enrolled * ppt;
                const totalP      = maxTeams  * ppt;
                const fillPct     = totalP > 0 ? Math.round((filledP / totalP) * 100) : 0;
                const winnersPool = t.entryFee > 0 ? calcWinnersPool(enrolled, t.entryFee) : 0;
                const maxPool     = t.entryFee > 0 ? calcMaxPool(maxTeams, t.entryFee) : 0;
                const { perKill } = t.entryFee > 0 ? calcKillBonus(t.game, t.entryFee, enrolled, maxTeams) : {};

                return (
                  <Link to={`/tournaments/${t._id}`} key={t._id}
                    className="group bg-[#0e0e12] rounded-2xl border border-white/[0.06] hover:border-orange-500/40 transition-all duration-400 block overflow-hidden shadow-xl hover:-translate-y-1"
                  >
                    {/* Header */}
                    <div className="h-36 relative overflow-hidden bg-black">
                      <div className={`absolute inset-0 bg-gradient-to-br ${
                        t.status === 'ongoing' ? 'from-emerald-800/60 to-black' : 'from-orange-900/60 to-black'
                      } transition-all duration-700 group-hover:scale-110`} />
                      <div className="absolute inset-0 opacity-[0.06]"
                        style={{ backgroundImage: 'linear-gradient(to right, #f97316 1px, transparent 1px), linear-gradient(to bottom, #f97316 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

                      <div className="absolute top-3 right-3">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                          t.status === 'ongoing'
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse'
                            : 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                        }`}>
                          {t.status === 'ongoing' ? '🔴 Live' : 'Upcoming'}
                        </span>
                      </div>

                      <div className="absolute bottom-3 left-5">
                        <p className="text-orange-400 text-[9px] font-black uppercase tracking-widest mb-0.5">{t.game}</p>
                        <h3 className="text-lg font-black tracking-tight text-white uppercase group-hover:text-orange-300 transition-colors">
                          {t.name.length > 24 ? t.name.slice(0, 24) + '…' : t.name}
                        </h3>
                      </div>
                    </div>

                    <div className="p-5">
                      {/* Stats row */}
                      <div className="grid grid-cols-3 gap-2 mb-4">
                        {/* Prize pool */}
                        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 text-center">
                          <p className="text-gray-600 text-[8px] uppercase tracking-widest font-black mb-1">
                            {t.entryFee > 0 ? '🔥 Prize' : 'Prize'}
                          </p>
                          <p className="text-yellow-400 font-black text-xs leading-tight">
                            {t.entryFee > 0
                              ? (winnersPool > 0 ? `₹${winnersPool.toLocaleString('en-IN')}` : `₹${maxPool.toLocaleString('en-IN')} max`)
                              : (t.prize || 'Free')
                            }
                          </p>
                        </div>
                        {/* Entry */}
                        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 text-center">
                          <p className="text-gray-600 text-[8px] uppercase tracking-widest font-black mb-1">Entry</p>
                          <p className={`font-black text-xs ${t.entryFee > 0 ? 'text-emerald-400' : 'text-indigo-400'}`}>
                            {t.entryFee > 0 ? `₹${t.entryFee}` : 'FREE'}
                          </p>
                        </div>
                        {/* Slots */}
                        <div className="bg-orange-500/[0.06] border border-orange-500/20 rounded-xl p-3 text-center">
                          <p className="text-orange-500/70 text-[8px] uppercase tracking-widest font-black mb-1">Slots</p>
                          <p className={`font-black text-xs ${fillPct >= 100 ? 'text-rose-400' : 'text-white'}`}>
                            {fillPct >= 100 ? 'FULL' : `${filledP}/${totalP}`}
                          </p>
                        </div>
                      </div>

                      {/* Fill bar */}
                      <div className="mb-3">
                        <div className="flex justify-between text-[9px] font-black text-gray-600 mb-1">
                          <span>Enrollment</span>
                          <span>{fillPct}%</span>
                        </div>
                        <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              fillPct >= 100 ? 'bg-rose-500' :
                              fillPct >= 75  ? 'bg-orange-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(fillPct, 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Kill bonus badge — Solo only */}
                      {t.entryFee > 0 && t.game === 'Full Map - Solo' && perKill > 0 && (
                        <div className="mb-3 bg-rose-500/[0.07] border border-rose-500/20 rounded-lg px-3 py-1.5 flex items-center justify-between">
                          <span className="text-rose-400 text-[9px] font-black uppercase tracking-widest">⚔️ Kill Bonus</span>
                          <span className="text-rose-300 text-[10px] font-black">₹{perKill}/kill</span>
                        </div>
                      )}
                      {/* Duo/Squad prize tiers badge */}
                      {t.entryFee > 0 && (t.game === 'Full Map - Duo' || t.game === 'Full Map - Squad') && winnersPool > 0 && (
                        <div className="mb-3 bg-indigo-500/[0.07] border border-indigo-500/20 rounded-lg px-3 py-1.5 flex items-center justify-between">
                          <span className="text-indigo-400 text-[9px] font-black uppercase tracking-widest">🏆 Top 3 Prizes</span>
                          <span className="text-indigo-300 text-[10px] font-black">50 · 30 · 20%</span>
                        </div>
                      )}
                      {t.entryFee > 0 && t.game === 'Clash Squad 4v4' && (
                        <div className="mb-3 bg-rose-500/[0.07] border border-rose-500/20 rounded-lg px-3 py-1.5 flex items-center justify-between">
                          <span className="text-rose-400 text-[9px] font-black uppercase tracking-widest">🏆 Winner Takes All</span>
                          <span className="text-rose-300 text-[10px] font-black">100% of pool</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs group-hover:translate-x-1 transition-transform duration-300">
                        <span className="text-orange-400 font-black uppercase tracking-widest">
                          {t.status === 'upcoming' ? 'Enroll Now →' : 'View Match →'}
                        </span>
                        {t.startDate && (
                          <span className="text-gray-600 text-[9px] font-bold">
                            {new Date(t.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="py-20 bg-white/[0.02] rounded-3xl border border-dashed border-white/10 text-center">
              <span className="text-5xl block mb-4">{modeData?.icon}</span>
              <p className="text-gray-500 font-black uppercase tracking-widest text-xs mb-4">
                No active {modeData?.label} tournaments right now
              </p>
              <Link to="/tournaments"
                className="inline-block px-8 py-3 bg-orange-500/10 border border-orange-500/30 text-orange-400 font-black uppercase tracking-widest text-xs rounded-xl hover:bg-orange-500/20 transition-all"
              >
                Browse All Tournaments →
              </Link>
            </div>
          )}

          {modeTournaments.length > 6 && (
            <div className="text-center mt-8">
              <Link to="/tournaments"
                className="inline-block px-10 py-4 bg-white/[0.04] border border-white/10 text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-white/10 transition-all"
              >
                View All {modeData?.label} Tournaments ({modeTournaments.length}) →
              </Link>
            </div>
          )}
        </section>

        {/* ── TOP PLAYERS ──────────────────────────────────────────────────── */}
        <section className="bg-[#0e0e12] border border-white/[0.08] rounded-[3rem] p-12 md:p-20 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-orange-600/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="relative z-10 grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-orange-500 font-black uppercase tracking-[0.3em] text-[10px] mb-6 block">🎯 Elite Players</span>
              <h2 className="text-5xl md:text-6xl font-black uppercase tracking-tight mb-6">
                BOOYAH<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-yellow-400">MASTERS</span>
              </h2>
              <p className="text-lg text-gray-400 font-light leading-relaxed mb-10">
                Only the deadliest survivors earn a spot on the leaderboard. Track the top operators.
              </p>
              <Link to="/leaderboard"
                className="inline-block px-10 py-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-[0_0_20px_rgba(249,115,22,0.3)]"
              >
                Full Rankings →
              </Link>
            </div>

            <div className="space-y-3">
              {topPlayers.length > 0 ? topPlayers.map((player, idx) => (
                <div key={player._id} className="group bg-black/40 border border-white/[0.05] p-5 rounded-2xl flex items-center justify-between hover:border-orange-500/30 transition-all hover:translate-x-2">
                  <div className="flex items-center gap-5">
                    <span className={`text-2xl font-black tabular-nums w-10 ${idx === 0 ? 'text-yellow-400' : 'text-gray-700'}`}>
                      {idx === 0 ? '👑' : `#${idx + 1}`}
                    </span>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-white text-sm ${
                      idx === 0 ? 'bg-gradient-to-br from-yellow-400 to-orange-500' : 'bg-indigo-900 border border-indigo-500/40'
                    }`}>
                      {player.username.charAt(0).toUpperCase()}
                    </div>
                    <p className="font-black text-lg group-hover:text-orange-300 transition-colors uppercase tracking-tight">{player.username}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-0.5">XP</p>
                    <p className="text-xl font-black text-orange-400 tabular-nums">{player.xp ?? 0}</p>
                  </div>
                </div>
              )) : (
                <div className="py-16 text-center opacity-40">
                  <span className="text-4xl block mb-3">🎮</span>
                  <p className="text-gray-500 font-bold">No players ranked yet</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────────────── */}
        <section className="text-center relative">
          <div className="max-w-4xl mx-auto bg-gradient-to-b from-[#13131a] to-[#070709] border border-white/[0.08] p-20 rounded-[4rem] shadow-3xl relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent" />
            <span className="text-5xl block mb-6">🔥</span>
            <h2 className="text-5xl md:text-6xl font-black tracking-tight mb-6 uppercase">
              Ready for<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">Booyah?</span>
            </h2>

            {user ? (
              /* Logged-in CTA */
              <>
                <p className="text-lg text-gray-400 font-light mb-10 max-w-lg mx-auto">
                  You're already in. Browse open tournaments, enroll your team, and fight for the prize pool.
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-4">
                  <Link to="/tournaments"
                    className="px-12 py-5 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-[0_0_30px_rgba(249,115,22,0.4)]"
                  >
                    Browse Tournaments
                  </Link>
                  <Link to="/dashboard"
                    className="px-12 py-5 bg-white/[0.05] border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white hover:text-black transition-all"
                  >
                    My Dashboard →
                  </Link>
                </div>
              </>
            ) : (
              /* Guest CTA */
              <>
                <p className="text-lg text-gray-400 font-light mb-10 max-w-lg mx-auto">
                  Register, enroll in a Free Fire MAX tournament, and fight for the prize pool. One server. One winner.
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-4">
                  <Link to="/register"
                    className="px-12 py-5 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-[0_0_30px_rgba(249,115,22,0.4)]"
                  >
                    Create Account
                  </Link>
                  <Link to="/tournaments"
                    className="px-12 py-5 bg-white/[0.05] border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white hover:text-black transition-all"
                  >
                    Browse Tournaments
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;