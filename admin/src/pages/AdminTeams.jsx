// admin/src/pages/AdminTeams.jsx
import React, { useState, useEffect } from 'react';
import { PencilIcon, TrashIcon, EyeIcon, UsersIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';

const AdminTeams = () => {
  const [teams, setTeams]           = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState('tournament'); // 'tournament' | 'all'
  const [selectedTournId, setSelectedTournId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeam, setSelectedTeam]       = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showViewModal, setShowViewModal]       = useState(false);
  const [removingTeamId, setRemovingTeamId]     = useState(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [teamsRes, tournamentsRes] = await Promise.all([
        api.get('/admin/teams'),
        api.get('/admin/tournaments')
      ]);
      setTeams(teamsRes.data);
      setTournaments(tournamentsRes.data);
    } catch {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/teams/${selectedTeam._id}`);
      setTeams(teams.filter(t => t._id !== selectedTeam._id));
      toast.success('Team deleted successfully');
    } catch {
      toast.error('Failed to delete team');
    } finally {
      setShowDeleteDialog(false);
      setSelectedTeam(null);
    }
  };

  const handleApprove = async (teamId) => {
    try {
      const response = await api.patch(`/admin/teams/${teamId}/approve`);
      setTeams(teams.map(t => t._id === teamId ? response.data : t));
      toast.success('Team approved');
    } catch {
      toast.error('Failed to approve team');
    }
  };

  const handleReject = async (teamId) => {
    try {
      await api.patch(`/admin/teams/${teamId}/reject`);
      setTeams(teams.map(t => t._id === teamId ? { ...t, status: 'rejected' } : t));
      toast.success('Team rejected');
    } catch {
      toast.error('Failed to reject team');
    }
  };

  // Remove a team from a tournament (kick/unenroll)
  const handleRemoveFromTournament = async (tId, teamId) => {
    if (!window.confirm('Remove this team from the tournament?')) return;
    setRemovingTeamId(teamId);
    try {
      await api.delete(`/admin/tournaments/${tId}/teams/${teamId}`);
      toast.success('Team removed from tournament');
      // Refresh tournaments list
      const res = await api.get('/admin/tournaments');
      setTournaments(res.data);
    } catch {
      toast.error('Failed to remove team');
    } finally {
      setRemovingTeamId(null);
    }
  };

  const selectedTournament = tournaments.find(t => t._id === selectedTournId);
  const tournamentTeams = selectedTournament?.teams || [];

  const filteredTeams = teams.filter(team =>
    team.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    team.game?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-4xl font-black text-white tracking-tighter">Team Management</h1>
        <p className="text-gray-500 text-sm mt-1">{teams.length} total teams · {tournaments.length} tournaments</p>
      </div>

      {/* Tab switcher */}
      <div className="flex bg-[#0f1117] border border-white/[0.08] rounded-2xl p-1.5 w-fit">
        {[
          { key: 'tournament', label: '🏆 By Tournament', desc: 'View participants per tournament' },
          { key: 'all',        label: '👥 All Teams',     desc: 'Global team management' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${
              activeTab === tab.key ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TOURNAMENT VIEW ─────────────────────────────────────────────── */}
      {activeTab === 'tournament' && (
        <div className="space-y-6">
          {/* Tournament selector */}
          <div className="bg-[#0f1117] border border-white/[0.08] rounded-2xl p-5">
            <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Select Tournament</label>
            <select
              value={selectedTournId}
              onChange={e => setSelectedTournId(e.target.value)}
              className="w-full max-w-xl px-4 py-3 bg-black/50 border border-white/[0.08] rounded-xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            >
              <option value="">— Choose a tournament —</option>
              {tournaments.map(t => (
                <option key={t._id} value={t._id}>
                  {t.name} ({t.game}) · {t.teams?.length || 0}/{t.maxTeams} slots · {t.status}
                </option>
              ))}
            </select>
          </div>

          {/* Tournament info */}
          {selectedTournament && (
            <div className="bg-[#0f1117] border border-white/[0.08] rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-white/[0.06] flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-white">{selectedTournament.name}</h2>
                  <p className="text-indigo-400 text-xs font-black uppercase tracking-widest mt-1">
                    {selectedTournament.game} · {tournamentTeams.length}/{selectedTournament.maxTeams} enrolled
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="bg-black/40 border border-white/[0.06] rounded-xl px-4 py-2 text-center">
                    <p className="text-2xl font-black text-indigo-400">{tournamentTeams.length}</p>
                    <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest">Enrolled</p>
                  </div>
                  <div className="bg-black/40 border border-white/[0.06] rounded-xl px-4 py-2 text-center">
                    <p className="text-2xl font-black text-gray-400">{(selectedTournament.maxTeams || 0) - tournamentTeams.length}</p>
                    <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest">Remaining</p>
                  </div>
                </div>
              </div>

              {/* Slot fill bar */}
              <div className="px-5 pt-3 pb-1">
                <div className="flex justify-between text-[9px] text-gray-600 font-black mb-1">
                  <span>Slot Fill</span>
                  <span>{selectedTournament.maxTeams > 0 ? Math.round((tournamentTeams.length / selectedTournament.maxTeams) * 100) : 0}%</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                  <div className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${selectedTournament.maxTeams > 0 ? Math.min(100, Math.round((tournamentTeams.length / selectedTournament.maxTeams) * 100)) : 0}%` }} />
                </div>
              </div>

              {/* Teams list */}
              <div className="p-5 space-y-3">
                {tournamentTeams.length === 0 ? (
                  <div className="py-16 text-center">
                    <span className="text-4xl block mb-4 opacity-20">👥</span>
                    <p className="text-gray-500 font-bold">No teams enrolled in this tournament yet.</p>
                  </div>
                ) : tournamentTeams.map((team, idx) => {
                  const tId = typeof team === 'object' ? team._id : team;
                  const tName = typeof team === 'object' ? team.name : `Team ${String(tId).slice(0,8).toUpperCase()}`;
                  
                  // Find slot number
                  const slotEntry = (selectedTournament.slotMap || []).find(s => s.team?.toString() === tId?.toString());
                  const slotNum   = slotEntry?.slotNumber || (idx + 1);

                  return (
                    <div key={tId} className="flex items-center gap-4 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                      {/* Slot badge */}
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 font-black flex items-center justify-center text-sm shrink-0">
                        #{slotNum}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm">{tName}</p>
                        <p className="text-gray-500 text-[10px] mt-0.5 font-mono">ID: {String(tId).slice(0, 14).toUpperCase()}</p>
                      </div>

                      <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black rounded-full uppercase shrink-0">Enrolled</span>

                      {/* Remove button */}
                      <button
                        onClick={() => handleRemoveFromTournament(selectedTournId, tId)}
                        disabled={removingTeamId === tId}
                        className="px-3 py-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg hover:bg-rose-500/20 text-xs font-black transition-all disabled:opacity-50 shrink-0"
                      >
                        {removingTeamId === tId ? '...' : '✕ Remove'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!selectedTournId && (
            <div className="text-center py-20 bg-[#0f1117] rounded-2xl border border-white/[0.06]">
              <span className="text-5xl block mb-4 opacity-20">🏆</span>
              <p className="text-gray-500 font-bold">Select a tournament above to view participating teams.</p>
            </div>
          )}
        </div>
      )}

      {/* ── ALL TEAMS VIEW ──────────────────────────────────────────────── */}
      {activeTab === 'all' && (
        <>
          <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-xl">
            <input
              type="text"
              placeholder="Search teams by name or game..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTeams.map((team) => (
              <div key={team._id} className="bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 overflow-hidden shadow-2xl hover:border-indigo-500/50 transition-all">
                <div className={`p-6 ${team.color && team.color !== 'bg-blue-600' ? team.color : 'bg-gradient-to-r from-indigo-900/60 to-purple-900/60 border-b border-white/10'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-2xl font-bold text-white tracking-tight">{team.name}</h3>
                      <p className="text-indigo-300 font-semibold uppercase text-xs tracking-wider mt-1">{team.game}</p>
                    </div>
                    <span className="text-4xl drop-shadow-xl">{team.logo || '🎮'}</span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-gray-400 text-sm">Captain</p>
                      <p className="text-white font-semibold">{team.captain?.username || 'Unknown'}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Members</p>
                      <p className="text-white font-semibold">{team.members?.length || 0} / {team.maxMembers || 4}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Wins/Losses</p>
                      <p className="text-white font-semibold">{team.wins || 0}W / {team.losses || 0}L</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-sm">Win Rate</p>
                      <p className="text-green-400 font-semibold">{team.winRate || 0}%</p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mt-6 pt-4 border-t border-white/10">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      team.status === 'active'  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                      team.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                                                  'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}>
                      {team.status || 'pending'}
                    </span>
                    <div className="flex space-x-2">
                      <button onClick={() => { setSelectedTeam(team); setShowViewModal(true); }}
                        className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl hover:bg-indigo-500/20 transition-all">
                        <EyeIcon className="w-5 h-5" />
                      </button>
                      {team.status === 'pending' && (
                        <>
                          <button onClick={() => handleApprove(team._id)}
                            className="px-3 py-2 bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 rounded-xl text-sm font-bold hover:bg-emerald-600 hover:text-white transition-all">
                            Approve
                          </button>
                          <button onClick={() => handleReject(team._id)}
                            className="px-3 py-2 bg-rose-600/20 text-rose-400 border border-rose-500/20 rounded-xl text-sm font-bold hover:bg-rose-600 hover:text-white transition-all">
                            Reject
                          </button>
                        </>
                      )}
                      <button onClick={() => { setSelectedTeam(team); setShowDeleteDialog(true); }}
                        className="p-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl hover:bg-rose-500/20 transition-all">
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredTeams.length === 0 && (
            <div className="text-center py-16 bg-[#0f1117] rounded-2xl border border-white/[0.06]">
              <span className="text-4xl block mb-3 opacity-30">👥</span>
              <p className="text-gray-500 font-bold">No teams found.</p>
            </div>
          )}
        </>
      )}

      {/* View Team Modal */}
      {showViewModal && selectedTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111827] rounded-3xl p-8 w-full max-w-md border border-white/10 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-6 uppercase tracking-tight">{selectedTeam.name}</h2>
            <div className="space-y-4">
              {[
                { label: 'Mode:',    value: selectedTeam.game,                         color: 'text-white font-bold' },
                { label: 'Captain:', value: selectedTeam.captain?.username,             color: 'text-indigo-400 font-bold' },
                { label: 'Members:', value: `${selectedTeam.members?.length} / ${selectedTeam.maxMembers}`, color: 'text-white font-bold' },
                { label: 'Created:', value: new Date(selectedTeam.createdAt).toLocaleDateString(), color: 'text-white font-bold' },
              ].map(row => (
                <div key={row.label} className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400 font-medium">{row.label}</span>
                  <span className={row.color}>{row.value}</span>
                </div>
              ))}
              {selectedTeam.description && (
                <div className="pt-2">
                  <p className="text-gray-400 mb-2 font-medium">Description:</p>
                  <p className="text-white/80 text-sm leading-relaxed">{selectedTeam.description}</p>
                </div>
              )}
              {selectedTeam.members?.length > 0 && (
                <div className="pt-2">
                  <p className="text-gray-400 mb-2 font-medium">Members List:</p>
                  <div className="space-y-2">
                    {selectedTeam.members.map((member, idx) => (
                      <p key={idx} className="text-white text-sm bg-white/5 px-3 py-2 rounded-lg border border-white/5">{member.username}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end mt-8">
              <button onClick={() => setShowViewModal(false)}
                className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-500 transition-all">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Team"
        message={`Are you sure you want to delete ${selectedTeam?.name}?`}
      />
    </div>
  );
};

export default AdminTeams;