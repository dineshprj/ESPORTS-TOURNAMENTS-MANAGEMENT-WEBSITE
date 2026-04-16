import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import PaymentModal from '../Components/PaymentModal';

// Prize distribution utility (mirrors backend logic)

const calcPrizeBreakdown = (game, entryFee, enrolledTeams, maxTeams) => {
  const isCS   = game === 'Clash Squad 4v4';
  const isSolo = game === 'Full Map - Solo';
  const teams  = enrolledTeams || 0;

  const totalCollected = teams    * entryFee;
  const winnersPool    = Math.round(totalCollected * 0.85);
  const organizerFee   = Math.round(totalCollected * 0.15);
  const maxPool        = Math.round((maxTeams || 0) * entryFee * 0.85);

  // ── Clash Squad ───────────────────────────────────────────────────────────
  if (isCS) {
    return {
      isCS, isSolo: false, winnersPool, organizerFee, totalCollected, maxPool,
      placements: [{ label: '👑 Winner — Takes All', pct: 1.00, amount: winnersPool, color: 'text-amber-400 border-amber-500/30 bg-amber-500/[0.07]' }],
      killBountyPool: 0, perKillValue: 0,
    };
  }

  // ── Solo: per-kill = entryFee−5, 1st place gets the rest of the 85% pool ──
  if (isSolo) {
    const perKillValue   = Math.max(1, entryFee - 5);       // e.g. ₹20 entry → ₹15/kill
    const totalKills     = Math.max(1, (teams || maxTeams || 1) - 1);
    const killBountyPool = totalKills * perKillValue;
    const firstPrize     = Math.max(0, winnersPool - killBountyPool);

    return {
      isCS: false, isSolo: true, winnersPool, organizerFee, totalCollected, maxPool,
      placements: [{
        label:  '🥇 1st Place — Winner',
        amount: firstPrize,
        color:  'text-yellow-400 border-yellow-500/30 bg-yellow-500/[0.07]',
      }],
      killBountyPool, perKillValue, totalKills,
    };
  }

  // Duo / Squad: 50% / 30% / 20% — full 85% pool to top 3, no kill bonus
  const PLACEMENT = [
    { label: '🥇 1st Place', pct: 0.50, color: 'text-yellow-400 border-yellow-500/30 bg-yellow-500/[0.07]' },
    { label: '🥈 2nd Place', pct: 0.30, color: 'text-gray-300  border-gray-500/30  bg-gray-500/[0.07]'  },
    { label: '🥉 3rd Place', pct: 0.20, color: 'text-amber-600 border-amber-700/30 bg-amber-700/[0.07]' },
  ];

  const placements = PLACEMENT.map(p => ({ ...p, amount: Math.round(winnersPool * p.pct) }));

  return { isCS: false, isSolo: false, winnersPool, organizerFee, totalCollected, maxPool, placements, killBountyPool: 0, perKillValue: 0 };
};

// Removed: loadRazorpayScript — replaced by in-house PaymentModal

const TournamentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userTeams, setUserTeams] = useState([]);
  const [teammateIGNs, setTeammateIGNs] = useState([]);
  const [myRegisteredTeamId, setMyRegisteredTeamId] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [winnerTeamId, setWinnerTeamId] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [hasAgreedToRules, setHasAgreedToRules] = useState(false);
  const [roomDetails, setRoomDetails] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [paymentModal, setPaymentModal] = useState(false);
  const [pendingTeamId, setPendingTeamId] = useState(null);
  const [enrollError, setEnrollError] = useState('');
  const [copiedField, setCopiedField] = useState(null); // 'roomId' | 'password'

  const isRegisteredState = !!myRegisteredTeamId;

  useEffect(() => {
    if (isRegisteredState && myRegisteredTeamId) {
      const fetchRoomAccess = async () => {
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(`/api/tournaments/${id}/room-access`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ teamId: myRegisteredTeamId })
          });
          const data = await response.json();
          if (response.ok) {
            setRoomDetails(data);
          }
        } catch (error) {
          console.error('Error fetching room access:', error);
        }
      };
      fetchRoomAccess();
    } else {
      setRoomDetails(null);
    }
  }, [isRegisteredState, myRegisteredTeamId, id]);

  useEffect(() => {
    const initData = async () => {
      const tourneyData = await fetchTournamentDetails();
      if (user && tourneyData) {
        fetchUserTeams(tourneyData);
      }
    };
    initData();
  }, [id, user]);

  // Live data polling — prize amounts update automatically as teams enroll
  useEffect(() => {
    const refreshLive = async () => {
      try {
        const [res, lbRes] = await Promise.all([
          fetch(`/api/tournaments/${id}`),
          fetch(`/api/tournaments/${id}/leaderboard`)
        ]);
        const data   = await res.json();
        const lbData = lbRes.ok ? await lbRes.json() : [];
        setTournament(data);
        setLeaderboard(lbData);
      } catch (e) { /* silent — don't interrupt UX */ }
    };
    const interval = setInterval(refreshLive, 20000);
    return () => clearInterval(interval);
  }, [id]);

  const fetchTournamentDetails = async () => {
    try {
      const [response, lbResponse] = await Promise.all([
        fetch(`/api/tournaments/${id}`),
        fetch(`/api/tournaments/${id}/leaderboard`)
      ]);
      const data = await response.json();
      const lbData = lbResponse.ok ? await lbResponse.json() : [];
      
      // Initialize IGN array size based on game mode
      const ppt = data.playersPerTeam || (
        data.game === 'Full Map - Solo'  ? 1 :
        data.game === 'Full Map - Duo'   ? 2 :
        (data.game === 'Full Map - Squad' || data.game === 'Clash Squad 4v4') ? 4 : 1
      );
      const companions = ppt - 1; // user is slot 0, companions fill the rest
      setTeammateIGNs(Array(companions).fill(''));

      setTournament(data);
      setLeaderboard(lbData);
      if (data.teams && data.teams.length > 0) {
        setWinnerTeamId(data.teams[0]);
      }
      return data;
    } catch (error) {
      console.error('Error fetching tournament:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserTeams = async (tourneyData) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/auth/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();

      // data.teams = non-temp teams only (for display)
      // But we need all teams to check if user is registered (via temp teams)
      // So we fetch the user's full team list from a separate call
      if (data.teams) setUserTeams(data.teams);

      // Check if user is registered by scanning ALL their teams (incl. temp)
      // via a separate endpoint that returns all team IDs
      const allTeamsRes = await fetch('/api/teams/mine', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      let allTeamIds = [];
      if (allTeamsRes.ok) {
        const allTeams = await allTeamsRes.json();
        allTeamIds = allTeams.map(t => t._id?.toString());
      } else {
        // Fallback: use non-temp teams only
        allTeamIds = (data.teams || []).map(t => t._id?.toString());
      }

      // Find which team of mine is in this tournament's team list
      const tournamentTeamStrings = (tourneyData.teams || []).map(t => t.toString());
      const matchingTeamId = allTeamIds.find(tid => tournamentTeamStrings.includes(tid));

      if (matchingTeamId) {
        setMyRegisteredTeamId(matchingTeamId);
      }
    } catch (error) {
      console.error('Error fetching user teams:', error);
    }
  };

  const proceedWithRegistration = async (targetTeamId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/tournaments/${id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ teamId: targetTeamId })
      });
      const data = await response.json();
      if (response.ok) {
        window.location.reload();
      } else {
        setEnrollError(data.message || 'Error registering for this tournament.');
        setRegistering(false);
      }
    } catch (error) {
      console.error('Registration error:', error);
      setEnrollError('Network error during registration. Please try again.');
      setRegistering(false);
    }
  };

  const handleRegister = async () => {
    if (!user) { navigate('/login'); return; }
    setEnrollError('');

    // Validate teammate IGNs
    if (teammateIGNs.length > 0 && teammateIGNs.some(ign => ign.trim() === '')) {
      setEnrollError(`Please provide all ${teammateIGNs.length} teammate IGN(s) required for ${tournament.game}.`);
      return;
    }

    setRegistering(true);
    let dynamicTeamId = null;

    try {
      const token = localStorage.getItem('token');
      const teamRes = await fetch('/api/teams/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ game: tournament.game, inGameNames: teammateIGNs })
      });
      const teamData = await teamRes.json();
      if (!teamRes.ok) throw new Error(teamData.message || 'Failed to initialize squad');
      dynamicTeamId = teamData._id;
    } catch (teamErr) {
      setEnrollError(teamErr.message || 'Failed to create registration profile.');
      setRegistering(false);
      return;
    }

    if (tournament.entryFee > 0) {
      // Paid tournament — open payment modal
      setPendingTeamId(dynamicTeamId);
      setPaymentModal(true);
      setRegistering(false); // re-enable button; modal controls the flow
    } else {
      // Free tournament — enroll directly
      await proceedWithRegistration(dynamicTeamId);
    }
  };

  // Called by PaymentModal after simulated payment succeeds + is recorded
  const handlePaymentSuccess = async () => {
    setPaymentModal(false);
    setRegistering(true);
    await proceedWithRegistration(pendingTeamId);
  };


  const handleIssueCertificate = async () => {
    if (!winnerTeamId) return alert('No team selected to win.');
    if (!confirm('Are you sure you want to issue official certificates to this team?')) return;
    
    setIssuing(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/certificates/issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          teamId: winnerTeamId, 
          tournamentName: tournament.name,
          game: tournament.game,
          rank: 'First Rank' // Defaulting to First Rank as per new rules
        })
      });
      const data = await response.json();
      if (response.ok) {
        alert(data.message || 'Certificates generated successfully!');
      } else {
        alert(data.message || 'Error issuing certificates');
      }
    } catch (error) {
      console.error('Issue cert error:', error);
      alert('Network error');
    } finally {
      setIssuing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex flex-col items-center justify-center text-white text-center pb-24">
        <span className="text-6xl mb-6">⚠️</span>
        <h1 className="text-4xl font-bold mb-4">Tournament Not Found</h1>
        <p className="text-xl text-gray-400 max-w-md">The tournament you are attempting to access does not exist or has been removed.</p>
        <Link to="/tournaments" className="mt-8 px-8 py-3 bg-indigo-600 rounded-xl font-bold hover:bg-indigo-500 transition-colors">Return to Directory</Link>
      </div>
    );
  }

  const isRegistered = !!myRegisteredTeamId;

  return (
    <div className="min-h-screen bg-[#0A0A0B] pb-24 font-inter text-white">
      {/* Header */}
      <div className="relative pt-[180px] pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/30 to-purple-900/30"></div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div>
              <div className="flex items-center gap-4 mb-4">
                <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wider border ${
                  tournament.status === 'ongoing' ? 'bg-green-500/20 text-green-400 border-green-500/50' : 
                  tournament.status === 'upcoming' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/50' :
                  'bg-white/10 text-gray-400 border-white/20'
                }`}>
                  {tournament.status === 'ongoing' ? 'LIVE NOW' : tournament.status?.toUpperCase() || 'UPCOMING'}
                </span>
                <span className="text-gray-400 font-medium">{tournament.game} | {tournament.format} Bracket</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-bold mb-4 tracking-tight">{tournament.name}</h1>
              <p className="text-xl text-gray-400 font-light max-w-2xl">
                Start Date: {new Date(tournament.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            
            {(() => {
              const ppt = tournament.playersPerTeam || (
                tournament.game === 'Full Map - Solo' ? 1 :
                tournament.game === 'Full Map - Duo' ? 2 :
                (tournament.game === 'Full Map - Squad' || tournament.game === 'Clash Squad 4v4') ? 4 : 1
              );
              const totalSlots = (tournament.maxTeams || 0) * ppt;
              const filledSlots = (tournament.teams?.length || 0) * ppt;
              const slotsLeft = totalSlots - filledSlots;
              const fillPct = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;
              return (
                <div className="bg-white/5 backdrop-blur-md border border-white/10 p-8 rounded-3xl min-w-[260px] shadow-2xl text-center space-y-4">
                  <div>
                    {(() => {
                      if (!tournament.entryFee || tournament.entryFee === 0) {
                        return (
                          <>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-black mb-1">Prize Pool</p>
                            <p className="text-4xl font-black text-yellow-500">{tournament.prize}</p>
                          </>
                        );
                      }
                      const enrolled = tournament.teams?.length || 0;
                      const collected = enrolled * tournament.entryFee;
                      const winnersPool = Math.round(collected * 0.85);
                      const maxPool = (tournament.maxTeams || 0) * tournament.entryFee;
                      const maxWinners = Math.round(maxPool * 0.85);
                      return (
                        <>
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider font-black mb-1 flex items-center justify-center gap-1">
                            <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse inline-block"></span>
                            Live Prize Pool
                          </p>
                          <p className="text-4xl font-black text-yellow-400">₹{winnersPool.toLocaleString('en-IN')}</p>
                          <p className="text-xs text-gray-500 mt-1">{enrolled} enrolled · Max ₹{maxWinners.toLocaleString('en-IN')}</p>
                        </>
                      );
                    })()}
                  </div>
                  <div className="border-t border-white/10 pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Total Slots</span>
                      <span className="font-bold text-white">{totalSlots} players</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Filled</span>
                      <span className="font-bold text-indigo-400">{filledSlots} / {totalSlots}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Available</span>
                      <span className={`font-bold ${slotsLeft === 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {slotsLeft === 0 ? 'FULL' : `${slotsLeft} left`}
                      </span>
                    </div>
                  </div>
                  {/* Fill bar */}
                  <div>
                    <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${fillPct >= 100 ? 'bg-rose-500' : 'bg-indigo-500'}`}
                        style={{ width: `${Math.min(fillPct, 100)}%` }} />
                    </div>
                    <p className="text-xs text-gray-500 mt-1.5">{fillPct}% filled · {tournament.teams?.length || 0}/{tournament.maxTeams} teams</p>
                  </div>
                  <div className="border-t border-white/10 pt-4 flex justify-between text-sm">
                    <span className="text-gray-400">Entry Fee</span>
                    <span className="font-black text-emerald-400">{tournament.entryFee ? `₹${tournament.entryFee}` : 'FREE'}</span>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        {/* Tabs */}
        <div className="flex justify-center mb-12">
          <div className="flex gap-2 bg-white/5 p-1.5 rounded-2xl backdrop-blur-md border border-white/10 flex-wrap">
            {['overview', 'participants', 'leaderboard'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-8 py-3 rounded-xl font-bold capitalize transition-all duration-300 ${
                  activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 space-y-8">
            {/* Overview Profile */}
            {activeTab === 'overview' && (() => {
              const enrolled  = tournament.teams?.length || 0;
              const maxTeams  = tournament.maxTeams || 0;
              const entryFee  = tournament.entryFee || 0;
              const isPaid    = entryFee > 0;

              // CURRENT amounts — always based on actual enrolled count
              const pb    = isPaid ? calcPrizeBreakdown(tournament.game, entryFee, enrolled, maxTeams) : null;
              // MAX amounts — at full capacity, always shown as target
              const maxPb = isPaid ? calcPrizeBreakdown(tournament.game, entryFee, maxTeams, maxTeams) : null;

              // Fill % for progress bar
              const fillPct = maxTeams > 0 ? Math.round((enrolled / maxTeams) * 100) : 0;

              return (
                <div className="space-y-6">
                  {/* Description */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
                    <h2 className="text-2xl font-bold mb-4">Tournament Overview</h2>
                    <p className="text-gray-400 text-lg leading-relaxed whitespace-pre-wrap">
                      {tournament.description || "Join the competition and show your skills in this official Free Fire MAX tournament. Gather your team, prepare your strategies, and battle for the prize pool."}
                    </p>
                  </div>

                  {/* Prize Money — always shown for paid tournaments */}
                  {isPaid && pb && (
                    <div className="bg-[#0d0d14] border border-yellow-500/20 rounded-3xl overflow-hidden">

                      {/* Top header bar */}
                      <div className="flex items-center justify-between px-8 pt-7 pb-4">
                        <div>
                          <h2 className="text-2xl font-black text-white">Prize Pool</h2>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`w-1.5 h-1.5 rounded-full inline-block ${enrolled > 0 ? 'bg-yellow-400 animate-pulse' : 'bg-gray-600'}`} />
                            <span className="text-gray-500 text-sm">
                              {enrolled > 0
                                ? `${enrolled} team${enrolled !== 1 ? 's' : ''} enrolled · ₹${(enrolled * entryFee).toLocaleString('en-IN')} collected`
                                : 'No teams enrolled yet — be the first!'}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          {/* CURRENT prize pool — the hero number */}
                          <p className="text-yellow-400 font-black text-4xl tabular-nums">
                            ₹{pb.winnersPool.toLocaleString('en-IN')}
                          </p>
                          <p className="text-gray-600 text-xs mt-0.5">
                            current pool · max ₹{maxPb.winnersPool.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>

                      {/* Live fill progress bar */}
                      <div className="px-8 pb-5">
                        <div className="flex justify-between text-[10px] font-black text-gray-600 mb-1.5">
                          <span>{enrolled} / {maxTeams} teams</span>
                          <span>{fillPct}% full</span>
                        </div>
                        <div className="h-2 bg-white/[0.04] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              fillPct >= 100 ? 'bg-rose-500' :
                              fillPct >= 75  ? 'bg-orange-400' :
                              fillPct >= 40  ? 'bg-yellow-400' : 'bg-emerald-400'
                            }`}
                            style={{ width: `${Math.max(fillPct, enrolled > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                        <p className="text-gray-700 text-[10px] font-bold mt-1">
                          Each new team adds ₹{Math.round(entryFee * 0.85).toLocaleString('en-IN')} to the prize pool
                        </p>
                      </div>

                      {/* Prize rows — CURRENT left, MAX right */}
                      <div className="border-t border-white/[0.05] px-8 pb-8 pt-5 space-y-3">
                        {pb.placements.map((pl, i) => {
                          const maxAmt = maxPb?.placements[i]?.amount || 0;
                          return (
                            <div key={i} className={`flex items-center justify-between rounded-2xl px-5 py-4 border ${pl.color || 'text-amber-400 border-amber-500/30 bg-amber-500/[0.07]'}`}>
                              <p className="font-black text-base">{pl.label}</p>
                              <div className="text-right">
                                {/* Current amount — always shown */}
                                <p className="font-black text-xl tabular-nums">
                                  ₹{pl.amount.toLocaleString('en-IN')}
                                </p>
                                {/* Max potential — muted below */}
                                {maxAmt > pl.amount && (
                                  <p className="text-[10px] opacity-40 font-bold mt-0.5">
                                    ₹{maxAmt.toLocaleString('en-IN')} at full
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* Kill Bonus — Solo only */}
                        {pb.isSolo && (() => {
                          const maxKill = maxPb?.killBountyPool || 0;
                          return (
                            <div className="flex items-center justify-between rounded-2xl px-5 py-4 border border-rose-500/30 bg-rose-500/[0.06] text-rose-300">
                              <div>
                                <p className="font-black text-base">⚔️ Kill Bonus Pool</p>
                                {pb.perKillValue > 0 && (
                                  <p className="text-rose-400 text-xs font-black mt-0.5">
                                    ₹{pb.perKillValue} per kill · {pb.totalKills} kill{pb.totalKills !== 1 ? 's' : ''} in lobby
                                  </p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="font-black text-xl tabular-nums">
                                  ₹{pb.killBountyPool.toLocaleString('en-IN')}
                                </p>
                                {maxKill > pb.killBountyPool && (
                                  <p className="text-[10px] opacity-40 font-bold mt-0.5">
                                    ₹{maxKill.toLocaleString('en-IN')} at full
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}


            {/* Participants Hub */}
            {activeTab === 'participants' && (() => {
              const ppt = tournament.playersPerTeam || (
                tournament.game === 'Full Map - Solo' ? 1 :
                tournament.game === 'Full Map - Duo' ? 2 :
                (tournament.game === 'Full Map - Squad' || tournament.game === 'Clash Squad 4v4') ? 4 : 1
              );
              const totalPlayers = (tournament.teams?.length || 0) * ppt;
              return (
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <h2 className="text-2xl font-bold">Registered Teams ({tournament.teams?.length || 0})</h2>
                  <span className="text-emerald-400 text-sm font-black">{totalPlayers} / {(tournament.maxTeams || 0) * ppt} players</span>
                </div>
                {tournament.teams?.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {tournament.teams.map((teamId, idx) => (
                      <Link 
                        key={idx} 
                        to={`/teams/${teamId}`} 
                        className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-indigo-500/50 transition-all hover:bg-white/10 group flex justify-between items-center"
                      >
                         <div>
                            <p className="text-indigo-400 text-sm font-bold mb-1">Team #{idx + 1}</p>
                            <p className="text-xl font-bold text-white group-hover:text-indigo-300 truncate w-48">ID: {teamId.substring(0, 8).toUpperCase()}</p>
                         </div>
                         <div className="w-10 h-10 bg-indigo-600/20 text-indigo-400 rounded-full flex items-center justify-center font-bold">
                           {idx + 1}
                         </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-16 text-center">
                    <p className="text-gray-400 text-lg">No teams have registered yet. Be the first!</p>
                  </div>
                )}
              </div>
              );
            })()}

            {/* Leaderboard Module */}
            {activeTab === 'leaderboard' && (
               <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
                 <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                   <span className="text-yellow-500">🏆</span> Official Scoreboard
                 </h2>
                 
                 <div className="bg-indigo-900/10 border border-indigo-500/20 rounded-2xl p-6 mb-8 flex flex-col lg:flex-row gap-8 shadow-inner">
                    <div className="flex-1">
                      <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-4 flex items-center"><span className="text-base mr-2">🎯</span> PLACEMENT POINTS</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
                        {['1ST: 12', '2ND: 9', '3RD: 8', '4TH: 7', '5TH: 6', '6TH: 5', '7TH: 4', '8TH: 3', '9TH: 2', '10TH: 1', '11TH: 0', '12TH: 0'].map((pt, i) => (
                           <div key={i} className={`border py-2 px-3 rounded-lg flex justify-between shadow-sm ${i === 0 ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-black/40 border-white/5'}`}>
                             <span className={`${i === 0 ? 'text-yellow-500' : 'text-gray-400'} font-bold`}>{pt.split(':')[0]}</span>
                             <span className={`${i === 0 ? 'text-yellow-400' : 'text-white'} font-black`}>{pt.split(':')[1]}</span>
                           </div>
                        ))}
                      </div>
                    </div>
                    <div className="w-px bg-white/10 hidden lg:block"></div>
                    <div className="lg:w-48 flex flex-col justify-center items-center bg-black/40 border border-red-500/20 rounded-xl p-6 text-center shadow-[0_0_20px_rgba(239,68,68,0.05)]">
                      <h3 className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em] mb-2 flex items-center"><span className="text-base mr-2">⚔️</span> KILL POINTS</h3>
                      <p className="text-4xl font-black text-white mt-1">1 <span className="text-[10px] text-gray-500 uppercase tracking-widest block mt-1">Per Elimination</span></p>
                    </div>
                 </div>
                 
                 {leaderboard.length > 0 ? (
                   <div className="bg-black/30 rounded-2xl overflow-hidden border border-white/5">
                     <table className="w-full text-left">
                       <thead className="bg-black/60 text-gray-400 text-xs font-bold uppercase border-b border-white/10">
                         <tr>
                            <th className="px-6 py-4"># Rank</th>
                            <th className="px-6 py-4">Team</th>
                            <th className="px-6 py-4 text-center">Booyahs</th>
                            <th className="px-6 py-4 text-center">Kills</th>
                            <th className="px-6 py-4 text-right text-emerald-400">Total Score</th>
                         </tr>
                       </thead>
                       <tbody className="divide-y divide-white/5 text-sm">
                          {leaderboard.map((lb, index) => (
                             <tr key={index} className={`hover:bg-white/5 transition-colors ${index === 0 ? 'bg-yellow-500/10' : ''}`}>
                               <td className="px-6 py-5 font-bold">
                                 {index === 0 ? <span className="text-yellow-400">#1 👑</span> : 
                                  index === 1 ? <span className="text-gray-300">#2 🥈</span> : 
                                  index === 2 ? <span className="text-amber-600">#3 🥉</span> : 
                                  <span className="text-gray-500">#{index + 1}</span>}
                               </td>
                               <td className="px-6 py-5 font-bold text-white flex items-center gap-3">
                                  {lb.team?.name || 'Deleted Team'}
                               </td>
                               <td className="px-6 py-5 text-center font-bold text-white">{lb.booyahs}</td>
                               <td className="px-6 py-5 text-center font-bold text-gray-300">{lb.totalKills}</td>
                               <td className="px-6 py-5 text-right font-black text-emerald-400 text-lg">{lb.totalScore}</td>
                             </tr>
                          ))}
                       </tbody>
                     </table>
                   </div>
                 ) : (
                   <div className="text-center py-16 bg-black/20 rounded-2xl border border-white/5">
                      <p className="text-gray-400 mb-2">The tournament matches have not concluded yet.</p>
                      <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest">Scoreboard is currently blank</p>
                   </div>
                 )}
               </div>
            )}


          </div>

          {/* Side Module Form */}
          <div>
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-8 sticky top-24">
              <h2 className="text-2xl font-bold mb-6">Registration</h2>
              
              <div className="space-y-6 border-t border-white/10 pt-6">
                {/* Always show Slot Availability */}
                <div className="bg-indigo-900/20 border border-indigo-500/30 p-4 rounded-xl flex justify-between items-center mb-6">
                  <div>
                    <p className="text-indigo-400 font-bold uppercase tracking-widest text-xs mb-1">Slot Availability</p>
                    <p className="text-2xl font-black text-white">
                      {(tournament.maxTeams || 0) - (tournament.teams?.length || 0)} 
                      <span className="text-sm font-medium text-gray-400 ml-2">Remaining</span>
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-indigo-600/20 rounded-full flex items-center justify-center text-indigo-400 text-xl font-black border border-indigo-500/50 shadow-[0_0_15px_rgba(79,70,229,0.3)]">
                    🎮
                  </div>
                </div>

                {tournament.status !== 'upcoming' && (
                  <div className="bg-red-500/10 p-4 rounded-xl mt-4">
                    <p className="text-red-400 font-bold mb-1">Registration Locked</p>
                    <p className="text-gray-400 text-sm">This tournament has already crossed the initialization threshold.</p>
                  </div>
                )}

                {tournament.status === 'upcoming' && (
                  <>
                    {user && !isRegistered && (
                      <div className="space-y-3">
                         <div className="bg-black/40 border border-white/10 rounded-xl p-4 flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-lg uppercase shadow-lg">
                               {user.username.charAt(0)}
                            </div>
                            <div>
                               <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Enrolling Officer</p>
                               <p className="text-white font-bold">{user.username}</p>
                            </div>
                         </div>
                         
                         {teammateIGNs.length > 0 && (
                            <div className="space-y-2 mt-4 bg-black/20 p-4 border border-white/5 rounded-xl">
                               <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-3">Teammate Loadout ({teammateIGNs.length})</p>
                               {teammateIGNs.map((ign, idx) => (
                                  <input 
                                     key={idx}
                                     type="text"
                                     value={ign}
                                     onChange={(e) => {
                                        const newIGNs = [...teammateIGNs];
                                        newIGNs[idx] = e.target.value;
                                        setTeammateIGNs(newIGNs);
                                     }}
                                     placeholder={`Teammate ${idx + 1} IGN`}
                                     className="w-full bg-black/50 border border-white/10 text-white p-3 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm placeholder:text-gray-600"
                                  />
                               ))}
                            </div>
                         )}
                      </div>
                    )}
                    
                    {/* Mandatory Rules Verification */}
                    <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4 mt-6">
                      <p className="text-red-400 font-bold uppercase tracking-widest text-xs mb-3 text-center">⚠ Mandatory Rules</p>
                      <ul className="text-gray-300 text-xs space-y-2 mb-4 list-disc pl-4">
                        <li>Sit slot-wise or you will be kicked.</li>
                        <li>Duo entry mandatory (solo players kicked).</li>
                        <li>No chatting in custom room (ban if violated).</li>
                        <li>Do not exit custom after match starts.</li>
                        <li>No glitch/bug abuse allowed.</li>
                        <li>Strict discipline required.</li>
                        <li>POV recording is mandatory (no POV = DQ).</li>
                        <li>Any hacks (panel, hologram) = PERMABAN.</li>
                      </ul>
                      <label className="flex items-start space-x-3 cursor-pointer bg-black/40 p-3 rounded-lg border border-white/5 hover:border-indigo-500/50 transition-all">
                        <input 
                          type="checkbox" 
                          className="mt-1 w-4 h-4 rounded appearance-none checked:bg-indigo-600 border border-indigo-500/50 flex-shrink-0"
                          checked={hasAgreedToRules}
                          onChange={(e) => setHasAgreedToRules(e.target.checked)}
                        />
                        <span className="text-xs text-gray-300 font-medium">I have read and agree to all rules. I understand that violation will lead to immediate disqualification without refund.</span>
                      </label>
                    </div>
                    
                    {/* Inline error display */}
                    {enrollError && (
                      <div className="bg-red-950/50 border border-red-500/30 rounded-xl px-4 py-3 mt-2">
                        <p className="text-red-300 text-sm font-medium">⚠ {enrollError}</p>
                      </div>
                    )}

                    <button
                      onClick={handleRegister}
                      disabled={registering || isRegistered || !hasAgreedToRules}
                      className={`w-full py-4 rounded-xl font-bold transition-all shadow-lg mt-4 ${
                        isRegistered
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30 cursor-not-allowed'
                        : (registering || !hasAgreedToRules)
                        ? 'bg-indigo-600/30 text-white/50 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      }`}
                    >
                      {isRegistered ? 'Registered Successfully ✓' : registering ? 'Processing...' : !hasAgreedToRules ? 'Accept Rules to Enroll' : tournament.entryFee ? `Pay ₹${tournament.entryFee} & Book Slot` : 'Book Slot for Free'}
                    </button>
                  </>
                )}

                {/* ── COMMAND CENTER (Room Credentials) ── */}
                {isRegistered && (
                  <div className="mt-6">
                    {roomDetails ? (
                      roomDetails.hasCredentials ? (
                        /* Credentials are LIVE */
                        <div className="border border-emerald-500/40 bg-emerald-950/30 rounded-2xl overflow-hidden">
                          <div className="px-5 py-4 border-b border-emerald-500/20 flex items-center gap-3">
                            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                            <span className="text-emerald-400 font-black text-sm uppercase tracking-widest">Room Credentials Ready</span>
                          </div>
                          <div className="p-5 space-y-3">

                            {/* Room ID */}
                            <div className="bg-black/50 border border-white/[0.06] rounded-xl p-3.5 flex items-center justify-between gap-3">
                              <div>
                                <p className="text-gray-500 text-[9px] font-black uppercase tracking-widest mb-1">Room ID</p>
                                <p className="text-white font-mono font-bold text-base tracking-wider">{roomDetails.roomId}</p>
                              </div>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(roomDetails.roomId);
                                  setCopiedField('roomId');
                                  setTimeout(() => setCopiedField(null), 2000);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all shrink-0 ${
                                  copiedField === 'roomId'
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white'
                                }`}
                              >
                                {copiedField === 'roomId' ? '✓ Copied' : 'Copy'}
                              </button>
                            </div>

                            {/* Password */}
                            <div className="bg-black/50 border border-amber-500/10 rounded-xl p-3.5 flex items-center justify-between gap-3">
                              <div>
                                <p className="text-gray-500 text-[9px] font-black uppercase tracking-widest mb-1">Password</p>
                                <p className="text-amber-300 font-mono font-bold text-base tracking-wider">{roomDetails.password}</p>
                              </div>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(roomDetails.password);
                                  setCopiedField('password');
                                  setTimeout(() => setCopiedField(null), 2000);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all shrink-0 ${
                                  copiedField === 'password'
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white'
                                }`}
                              >
                                {copiedField === 'password' ? '✓ Copied' : 'Copy'}
                              </button>
                            </div>

                            <p className="text-[10px] text-gray-600 text-center pt-1 leading-tight">
                              🔒 These credentials are for your team only. Do not share.
                            </p>
                          </div>
                        </div>
                      ) : (
                        /* Credentials not yet set by admin */
                        <div className="border border-indigo-500/20 bg-indigo-950/20 rounded-2xl p-5 text-center space-y-3">
                          <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center mx-auto">
                            <span className="text-lg">🔐</span>
                          </div>
                          <div>
                            <p className="text-indigo-300 font-black text-sm mb-1">You're Registered!</p>
                            <p className="text-gray-500 text-xs">Room credentials will be shared before the tournament starts. Check back closer to the start date.</p>
                          </div>
                          <div className="bg-black/30 rounded-xl p-2.5 border border-white/[0.05]">
                            <p className="text-[10px] text-gray-600">📅 Start: <span className="text-gray-400 font-bold">{new Date(tournament.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></p>
                          </div>
                        </div>
                      )
                    ) : (
                      /* Loading / fetching credentials */
                      <div className="border border-white/[0.06] bg-white/[0.02] rounded-2xl p-5 text-center">
                        <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-gray-600 text-xs">Loading room access...</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={paymentModal}
        onClose={() => { setPaymentModal(false); setRegistering(false); }}
        amount={tournament?.entryFee}
        tournamentName={tournament?.name}
        tournamentId={id}
        teamId={pendingTeamId}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
};

export default TournamentDetails;