import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

// Free Fire MAX placement points (standard)
const PLACEMENT_PTS = { 1:12, 2:9, 3:8, 4:7, 5:6, 6:5, 7:4, 8:3, 9:2, 10:1, 11:0, 12:0 };

const isClashSquad = (game) => game === 'Clash Squad 4v4';

const AdminMatches = () => {
  const [matches, setMatches]             = useState([]);
  const [tournaments, setTournaments]     = useState([]);
  const [loading, setLoading]             = useState(true);
  const [showModal, setShowModal]         = useState(false);
  const [selectedTournament, setSelectedTournament] = useState('');
  const [csWinner, setCsWinner]           = useState('');

  const [formData, setFormData] = useState({
    matchNumber: 1,
    map: 'Bermuda',
    status: 'completed',
    results: []
  });

  // Only completed tournaments can have results
  const completedTournaments = tournaments.filter(t => t.status === 'completed');
  const activeTournament = tournaments.find(t => t._id === selectedTournament);
  const clashMode = activeTournament ? isClashSquad(activeTournament.game) : false;

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [matchesRes, tournamentsRes] = await Promise.all([
        api.get('/admin/matches'),
        api.get('/admin/tournaments')
      ]);
      setMatches(matchesRes.data);
      setTournaments(tournamentsRes.data);
    } catch {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleTournamentSelect = async (e) => {
    const tId = e.target.value;
    setSelectedTournament(tId);
    setCsWinner('');

    if (!tId) { setFormData(f => ({ ...f, results: [] })); return; }

    // Fetch fresh tournament details to get populated teams list
    try {
      const res = await api.get(`/admin/tournaments/${tId}`);
      const tournament = res.data;
      const teams = tournament.teams || [];

      if (isClashSquad(tournament.game)) {
        setFormData(f => ({ ...f, results: [] }));
      } else {
        const initialResults = teams.map(team => ({
          team:      team._id || team,
          teamName:  team.name || 'Unknown Team',
          placement: teams.length,
          kills:     0,
          score:     PLACEMENT_PTS[Math.min(teams.length, 12)] || 0
        }));
        setFormData(f => ({ ...f, results: initialResults }));
      }
    } catch {
      toast.error('Failed to load tournament teams');
    }
  };

  const handleResultChange = (teamId, field, value) => {
    const numericValue = parseInt(value) || 0;
    setFormData(f => ({
      ...f,
      results: f.results.map(res => {
        if (res.team !== teamId) return res;
        const updated  = { ...res, [field]: numericValue };
        const safePl   = Math.min(Math.max(updated.placement, 1), 12);
        return { ...updated, score: (PLACEMENT_PTS[safePl] || 0) + updated.kills };
      })
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTournament) return toast.error('Select a tournament');

    try {
      if (clashMode) {
        if (!csWinner) return toast.error('Select the winning team');
        const loserTeam = activeTournament.teams.find(t => (t._id || t) !== csWinner);
        await api.post('/admin/matches', {
          tournament: selectedTournament,
          matchNumber: formData.matchNumber,
          map: formData.map,
          status: 'completed',
          matchType: 'clash-squad',
          csWinner,
          results: [
            { team: csWinner, placement: 1, kills: 0, score: 1 },
            ...(loserTeam ? [{ team: loserTeam._id || loserTeam, placement: 2, kills: 0, score: 0 }] : [])
          ]
        });
      } else {
        if (formData.results.length === 0) return toast.error('No teams found for this tournament');
        await api.post('/admin/matches', {
          tournament: selectedTournament,
          matchNumber: formData.matchNumber,
          map: formData.map,
          status: formData.status,
          matchType: 'full-map',
          results: formData.results.map(r => ({
            team:      r.team,
            placement: r.placement,
            kills:     r.kills,
            score:     r.score
          }))
        });
      }

      toast.success(`✅ Result uploaded for "${activeTournament?.name}"`);
      fetchData();
      setShowModal(false);
      resetForm();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to upload result';
      toast.error(msg);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this match result?')) return;
    try {
      await api.delete(`/admin/matches/${id}`);
      toast.success('Match result deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const resetForm = () => {
    setSelectedTournament('');
    setCsWinner('');
    setFormData({ matchNumber: 1, map: 'Bermuda', status: 'completed', results: [] });
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 pb-8">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tighter">Match Results</h1>
          <p className="text-gray-500 text-sm mt-1">{matches.length} results uploaded</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-lg hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]"
        >
          + Upload Result
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-amber-500/[0.07] border border-amber-500/20 rounded-xl px-5 py-3 text-amber-300 text-xs font-bold flex items-center gap-3">
        <span className="text-xl">⚠️</span>
        <span>Match results can only be created for <strong>Completed</strong> tournaments. Set a tournament status to "Completed" first in Tournament Control.</span>
      </div>

      {/* Match List */}
      <div className="space-y-5">
        {matches.length === 0 ? (
          <div className="text-center py-24 bg-[#0f1117] rounded-2xl border border-white/[0.06]">
            <span className="text-5xl block mb-4 opacity-30">⚔️</span>
            <p className="text-gray-500 font-bold">No match results uploaded yet.</p>
          </div>
        ) : matches.map(match => {
          const isCS  = match.matchType === 'clash-squad' || match.tournament?.game === 'Clash Squad 4v4';
          const winner = isCS
            ? match.results?.find(r => r.placement === 1)
            : match.results?.sort((a, b) => (b.score || 0) - (a.score || 0))[0];

          return (
            <div key={match._id} className="bg-[#0f1117] border border-white/[0.08] rounded-2xl p-7 shadow-xl">
              <div className="flex justify-between items-start mb-6 pb-5 border-b border-white/[0.06]">
                <div>
                  <h3 className="text-xl font-black text-white">{match.tournament?.name || 'Deleted Tournament'}</h3>
                  <p className="text-indigo-400 font-bold text-xs uppercase tracking-widest mt-1">
                    {isCS ? '⚔️ Clash Squad 4v4' : `📍 Match #${match.matchNumber} · ${match.map}`}
                    {' · '}{match.tournament?.game}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(match._id)}
                  className="px-3 py-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg hover:bg-rose-500/20 text-xs font-black transition-all"
                >
                  Delete
                </button>
              </div>

              {isCS ? (
                <div className="grid grid-cols-3 gap-4 items-center text-center">
                  {match.results?.sort((a, b) => a.placement - b.placement).map((res, idx) => (
                    <div key={res._id || idx} className={`rounded-xl p-5 border ${idx === 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-white/[0.03] border-white/[0.06]'}`}>
                      {idx === 0 && <p className="text-amber-400 text-[10px] font-black uppercase tracking-widest mb-1">👑 Winner</p>}
                      {idx !== 0 && <p className="text-gray-600 text-[10px] font-black uppercase tracking-widest mb-1">Eliminated</p>}
                      <p className={`font-black text-lg ${idx === 0 ? 'text-white' : 'text-gray-500'}`}>{res.team?.name || 'Unknown'}</p>
                    </div>
                  ))}
                  <div className="text-4xl font-black text-white/20">VS</div>
                </div>
              ) : (
                <div className="bg-black/30 rounded-xl border border-white/[0.05] overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-black/50 border-b border-white/[0.06] text-[10px] uppercase font-black text-gray-500 tracking-widest">
                      <tr>
                        <th className="px-5 py-3">Placement</th>
                        <th className="px-5 py-3">Team</th>
                        <th className="px-5 py-3 text-center">Kills</th>
                        <th className="px-5 py-3 text-right text-emerald-400">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {match.results.sort((a, b) => a.placement - b.placement).map(res => (
                        <tr key={res._id} className="hover:bg-white/[0.03] transition-all">
                          <td className="px-5 py-3 font-black text-white">{res.placement === 1 ? '👑 #1' : `#${res.placement}`}</td>
                          <td className="px-5 py-3 text-gray-300 font-semibold">{res.team?.name || 'Unknown'}</td>
                          <td className="px-5 py-3 text-center text-gray-400">{res.kills}</td>
                          <td className="px-5 py-3 text-right text-emerald-400 font-black">{res.score} pts</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Upload Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-start justify-center z-50 overflow-y-auto py-16 px-4">
          <div className="bg-[#0d1117] rounded-3xl p-8 w-full max-w-4xl border border-white/10 shadow-2xl my-auto">
            <h2 className="text-2xl font-black text-white mb-2 tracking-tight">Upload Match Result</h2>
            <p className="text-gray-500 text-xs mb-6 font-bold">Only <span className="text-emerald-400">Completed</span> tournaments appear below.</p>

            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Tournament + Match# + Map */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-black/30 p-5 rounded-2xl border border-white/[0.05]">
                <div>
                  <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Select Tournament</label>
                  <select required value={selectedTournament} onChange={handleTournamentSelect}
                    className="w-full px-4 py-3 bg-black/50 border border-white/[0.08] rounded-xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm">
                    <option value="" disabled>Choose completed tournament...</option>
                    {completedTournaments.length === 0 && (
                      <option disabled>No completed tournaments found</option>
                    )}
                    {completedTournaments.map(t => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.game}) — {t.teams?.length || 0} teams
                      </option>
                    ))}
                  </select>
                  {completedTournaments.length === 0 && (
                    <p className="text-rose-400 text-[10px] font-bold mt-1.5">⚠️ Mark a tournament as "completed" first.</p>
                  )}
                </div>
                <div>
                  <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Match Number</label>
                  <input type="number" min="1" required value={formData.matchNumber}
                    onChange={(e) => {
                      const mNum = parseInt(e.target.value) || 1;
                      const maps = ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'NeXTerra'];
                      setFormData(f => ({ ...f, matchNumber: mNum, map: maps[(mNum - 1) % maps.length] }));
                    }}
                    className="w-full px-4 py-3 bg-black/50 border border-white/[0.08] rounded-xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Map Played</label>
                  <select value={formData.map} onChange={(e) => setFormData(f => ({ ...f, map: e.target.value }))}
                    className="w-full px-4 py-3 bg-black/50 border border-white/[0.08] rounded-xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm">
                    {['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'NeXTerra'].map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              {/* Clash Squad — winner selector */}
              {selectedTournament && clashMode && (
                <div className="bg-rose-500/[0.06] border border-rose-500/20 rounded-2xl p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <span className="text-2xl">⚔️</span>
                    <div>
                      <p className="text-white font-black uppercase tracking-widest text-sm">Clash Squad 4v4 · Select Winner</p>
                      <p className="text-gray-500 text-xs mt-0.5">No points system. One team wins, one team is eliminated.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {(activeTournament?.teams || []).map(team => {
                      const tId   = team._id || team;
                      const tName = team.name || `Team ${tId.toString().slice(0,6)}`;
                      return (
                        <button key={tId} type="button" onClick={() => setCsWinner(tId)}
                          className={`p-5 rounded-xl border-2 text-left transition-all font-black ${
                            csWinner === tId
                              ? 'border-amber-400 bg-amber-500/20 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                              : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <p className="text-lg">{tName}</p>
                          {csWinner === tId && <p className="text-amber-400 text-xs font-black uppercase tracking-widest mt-1">👑 WINNER</p>}
                        </button>
                      );
                    })}
                  </div>
                  {(activeTournament?.teams || []).length !== 2 && (
                    <p className="text-rose-400 text-xs font-bold mt-4">⚠️ Clash Squad needs exactly 2 enrolled teams.</p>
                  )}
                </div>
              )}

              {/* Full Map — placement/kills table */}
              {selectedTournament && !clashMode && formData.results.length > 0 && (
                <div>
                  <p className="text-indigo-400 font-black uppercase text-xs tracking-widest mb-4">
                    📊 Full Map Scoreboard — {formData.results.length} Teams enrolled
                  </p>
                  <div className="max-h-96 overflow-y-auto pr-1 space-y-3">
                    {formData.results.map((res, idx) => (
                      <div key={res.team} className="flex gap-4 items-center bg-white/[0.03] p-4 rounded-xl border border-white/[0.06]">
                        <div className="w-1/3 flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black text-xs border border-indigo-500/40 flex-shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-white font-bold text-sm truncate">{res.teamName}</span>
                        </div>
                        <div className="w-1/5">
                          <label className="block text-[9px] uppercase text-gray-500 font-black mb-1">Place (1-12)</label>
                          <input type="number" min="1" max="12" value={res.placement}
                            onChange={(e) => handleResultChange(res.team, 'placement', e.target.value)}
                            className="w-full px-3 py-2 bg-black/60 border border-white/[0.08] rounded-lg text-white font-mono text-center text-sm"
                          />
                        </div>
                        <div className="w-1/5">
                          <label className="block text-[9px] uppercase text-gray-500 font-black mb-1">Kills</label>
                          <input type="number" min="0" value={res.kills}
                            onChange={(e) => handleResultChange(res.team, 'kills', e.target.value)}
                            className="w-full px-3 py-2 bg-black/60 border border-white/[0.08] rounded-lg text-white font-mono text-center text-sm"
                          />
                        </div>
                        <div className="ml-auto text-right">
                          <span className="block text-[9px] uppercase text-emerald-500 font-black mb-1">Score</span>
                          <span className="text-2xl font-black text-emerald-400">{res.score}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No teams warning */}
              {selectedTournament && !clashMode && formData.results.length === 0 && (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-5 text-rose-400 font-bold text-sm">
                  ⚠️ This tournament has no enrolled teams. Enroll teams before uploading results.
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.06]">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }}
                  className="px-6 py-3 bg-white/[0.05] border border-white/10 text-white rounded-xl font-bold hover:bg-white/10 transition-all text-sm">
                  Cancel
                </button>
                <button type="submit"
                  className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black uppercase tracking-widest text-sm transition-all shadow-lg">
                  {clashMode ? 'Declare Match Winner' : 'Save Scoreboard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMatches;