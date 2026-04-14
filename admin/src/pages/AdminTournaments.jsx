// admin/src/pages/AdminTournaments.jsx
import React, { useState, useEffect } from 'react';
import { PlusIcon, PencilIcon, TrashIcon, UsersIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';

// ── Game mode config (source of truth) ──────────────────────────────────────
const GAME_MODES = {
  'Full Map - Solo': {
    playersPerTeam: 1,
    maxTeams: 48,
    label: '🎯 Solo',
    desc: '48 players · 1 per slot',
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
  },
  'Full Map - Duo': {
    playersPerTeam: 2,
    maxTeams: 24,
    label: '👥 Duo',
    desc: '24 teams · 2 players each · 48 total',
    color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  },
  'Full Map - Squad': {
    playersPerTeam: 4,
    maxTeams: 12,
    label: '🎮 Squad',
    desc: '12 teams · 4 players each · 48 total',
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  },
  'Clash Squad 4v4': {
    playersPerTeam: 4,
    maxTeams: 2,
    label: '⚔️ Clash Squad',
    desc: '2 teams · 4v4 · 8 players total',
    color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  },
};

const getModeConfig = (game) => GAME_MODES[game] || { playersPerTeam: 1, maxTeams: 50 };
const getTotalPlayers = (game, maxTeams) => getModeConfig(game).playersPerTeam * (maxTeams || 0);

const calcPrizeBreakdown = (game, entryFee, enrolledTeams, maxTeams) => {
  const isCS   = game === 'Clash Squad 4v4';
  const isSolo = game === 'Full Map - Solo';
  const teams  = enrolledTeams || 0;

  const totalCollected = teams    * entryFee;
  const maxCollected   = maxTeams * entryFee;
  const winnersPool    = Math.round(totalCollected * 0.85);
  const maxWinnersPool = Math.round(maxCollected   * 0.85);
  const organizerFee   = Math.round(totalCollected * 0.15);

  // ── Clash Squad: winner takes everything ──────────────────────────────────
  if (isCS) {
    return {
      isCS, isSolo: false, totalCollected, maxCollected, winnersPool, maxWinnersPool, organizerFee,
      placements: [{ label: '👑 Winner — Takes All', pct: 1.00, amount: winnersPool, maxAmount: maxWinnersPool }],
      killBountyPool: 0, killBountyMax: 0, perKillValue: 0, perKillMax: 0,
    };
  }

  // ── Solo: per-kill = entryFee−5, 1st place gets the rest of the 85% pool ──
  if (isSolo) {
    const perKillValue   = Math.max(1, entryFee - 5);         // e.g. ₹20 entry → ₹15/kill
    const totalKills     = Math.max(1, (teams    || maxTeams) - 1);
    const totalKillsMax  = Math.max(1, maxTeams - 1);
    const killBountyPool = totalKills    * perKillValue;
    const killBountyMax  = totalKillsMax * perKillValue;
    const firstPrize     = Math.max(0, winnersPool    - killBountyPool);
    const firstPrizeMax  = Math.max(0, maxWinnersPool - killBountyMax);
    return {
      isCS: false, isSolo: true,
      totalCollected, maxCollected, winnersPool, maxWinnersPool, organizerFee,
      placements: [{ label: '🥇 1st Place — Winner', amount: firstPrize, maxAmount: firstPrizeMax }],
      killBountyPool, killBountyMax, perKillValue, totalKills, totalKillsMax,
    };
  }

  // ── Duo / Squad: 50% / 30% / 20% — full 85% pool to top 3 (no kill bonus) ─
  const PLACEMENT = [
    { label: '🥇 1st Place', pct: 0.50 },
    { label: '🥈 2nd Place', pct: 0.30 },
    { label: '🥉 3rd Place', pct: 0.20 },
  ];
  const placements = PLACEMENT.map(p => ({
    ...p,
    amount:    Math.round(winnersPool    * p.pct),
    maxAmount: Math.round(maxWinnersPool * p.pct),
  }));
  return {
    isCS: false, isSolo: false, totalCollected, maxCollected, winnersPool, maxWinnersPool, organizerFee,
    placements, killBountyPool: 0, killBountyMax: 0, perKillValue: 0, perKillMax: 0,
  };
};

// ── Shared form field component ──────────────────────────────────────────────
const Field = ({ label, children }) => (
  <div>
    <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm";

// ── Tournament Form (reused for create + edit) ───────────────────────────────
const TournamentForm = ({ formData, setFormData, onSubmit, onCancel, submitLabel }) => {
  const modeConf = getModeConfig(formData.game);
  const totalPlayers = getTotalPlayers(formData.game, formData.maxTeams);
  const calculatedTotal = formData.entryFee * formData.maxTeams;
  const winnersPool = Math.round(calculatedTotal * 0.85);
  const adminFee = Math.round(calculatedTotal * 0.15);

  // When game mode changes, auto-set maxTeams, playersPerTeam, and auto-prize
  const handleGameChange = (game) => {
    const conf = getModeConfig(game);
    const autoMaxTeams = conf.maxTeams;
    setFormData(f => ({
      ...f,
      game,
      maxTeams: autoMaxTeams,
      playersPerTeam: conf.playersPerTeam,
      // Auto-update prize if paid
      prize: f.entryFee > 0
        ? `₹${Math.round(autoMaxTeams * f.entryFee * 0.85).toLocaleString('en-IN')} (Max)`
        : f.prize,
    }));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5">

      {/* Game Mode Selector */}
      <Field label="Game Mode *">
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(GAME_MODES).map(([mode, conf]) => (
            <button
              key={mode}
              type="button"
              onClick={() => handleGameChange(mode)}
              className={`p-3 rounded-xl border text-left transition-all ${
                formData.game === mode
                  ? conf.color + ' border-opacity-100 shadow-lg'
                  : 'bg-white/[0.03] border-white/[0.08] text-gray-500 hover:border-white/20'
              }`}
            >
              <p className="font-black text-sm">{conf.label}</p>
              <p className={`text-[10px] mt-0.5 ${formData.game === mode ? '' : 'text-gray-600'}`}>{conf.desc}</p>
            </button>
          ))}
        </div>
      </Field>

      {/* Slot Summary Banner */}
      <div className="bg-[#0d1117] border border-white/[0.08] rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Slot Configuration</p>
          <p className="text-white font-black text-lg mt-1">
            {formData.maxTeams} {formData.playersPerTeam > 1 ? 'teams' : 'slots'}
            <span className="text-gray-500 font-normal text-sm ml-2">×</span>
            <span className="text-indigo-400 ml-2">{formData.playersPerTeam} player{formData.playersPerTeam > 1 ? 's' : ''}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Total Players</p>
          <p className="text-3xl font-black text-emerald-400 tabular-nums">{totalPlayers}</p>
        </div>
      </div>

      {/* Tournament Name */}
      <Field label="Tournament Name *">
        <input
          type="text" required value={formData.name}
          onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))}
          className={inputCls} placeholder="e.g. FF Champions Cup Season 4"
        />
      </Field>

      {/* Prize Pool — removed manual field for paid tournaments, auto-calculated */}
      {formData.entryFee === 0 && (
        <Field label="Sponsored Prize (for free tournaments)">
          <input
            type="text" value={formData.prize}
            onChange={(e) => setFormData(f => ({ ...f, prize: e.target.value }))}
            className={inputCls} placeholder="e.g. Trophy + ₹500 sponsored prize"
          />
        </Field>
      )}

      {/* Entry Fee */}
      <div>
        <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Entry Fee (₹)</label>
        {/* Quick pick buttons */}
        <div className="flex flex-wrap gap-2 mb-2">
          {[0, 50, 100, 150, 200, 500].map(amt => (
            <button
              key={amt}
              type="button"
              onClick={() => {
                const autoMaxPrize = Math.round(formData.maxTeams * amt * 0.85);
                setFormData(f => ({
                  ...f,
                  entryFee: amt,
                  prize: amt > 0
                    ? `₹${autoMaxPrize.toLocaleString('en-IN')} (Max)`
                    : f.prize,
                }));
              }}
              className={`px-4 py-2 rounded-lg border text-xs font-black uppercase tracking-widest transition-all ${
                formData.entryFee === amt
                  ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                  : 'bg-white/[0.03] border-white/[0.08] text-gray-500 hover:text-white hover:border-white/20'
              }`}
            >
              {amt === 0 ? 'FREE' : `₹${amt}`}
            </button>
          ))}
        </div>
        {/* Manual text input — no spinners */}
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm select-none">₹</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={formData.entryFee === 0 ? '' : formData.entryFee}
            onChange={(e) => {
              const val = e.target.value.replace(/[^0-9]/g, '');
              const fee = val === '' ? 0 : parseInt(val);
              const autoMaxPrize = Math.round(formData.maxTeams * fee * 0.85);
              setFormData(f => ({
                ...f,
                entryFee: fee,
                // Auto-set prize string for backend storage
                prize: fee > 0
                  ? `₹${autoMaxPrize.toLocaleString('en-IN')} (Max)`
                  : f.prize,
              }));
            }}
            placeholder="Enter amount or pick above"
            className={`${inputCls} pl-8`}
          />
        </div>
      </div>

      {/* Live Prize Preview banner (paid tournaments) */}
      {formData.entryFee > 0 && (
        <div className="bg-yellow-500/[0.06] border border-yellow-500/20 rounded-xl px-5 py-3 flex items-center justify-between">
          <div>
            <p className="text-yellow-400 text-[10px] font-black uppercase tracking-widest">Auto Prize Pool</p>
            <p className="text-gray-400 text-xs mt-0.5">Grows as players enroll · Based on current entry fee</p>
          </div>
          <div className="text-right">
            <p className="text-yellow-300 font-black text-2xl">
              ₹{Math.round(formData.maxTeams * formData.entryFee * 0.85).toLocaleString('en-IN')}
            </p>
            <p className="text-gray-500 text-[10px]">max at full capacity</p>
          </div>
        </div>
      )}

      {/* Auto Prize Distribution */}
      {calculatedTotal > 0 && (() => {
        const pb = calcPrizeBreakdown(formData.game, formData.entryFee, formData.maxTeams, formData.maxTeams);
        return (
          <div className="bg-[#0d1117] border border-emerald-500/20 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-emerald-400 text-[10px] font-black uppercase tracking-widest">Prize Distribution</p>
              <span className="text-gray-500 text-[10px] font-bold">{formData.maxTeams} slots × ₹{formData.entryFee} entry</span>
            </div>

            {/* 85 / 15 split bar */}
            <div>
              <div className="flex rounded-lg overflow-hidden h-6 text-[10px] font-black">
                <div className="bg-indigo-500/30 border border-indigo-500/40 flex items-center justify-center text-indigo-300" style={{ width: '85%' }}>
                  85% → Players  ₹{pb.winnersPool.toLocaleString('en-IN')}
                </div>
                <div className="bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400" style={{ width: '15%' }}>
                  15%
                </div>
              </div>
              <div className="flex justify-between text-[9px] text-gray-600 mt-1 px-0.5">
                <span>Players Prize Pool (85%)</span>
                <span>Organizer (15%) ₹{pb.organizerFee.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Total pool */}
            <div className="flex items-center justify-between bg-white/[0.03] rounded-lg px-4 py-2.5 border border-white/[0.05]">
              <span className="text-gray-400 text-xs font-bold">Total Collected (100%)</span>
              <span className="text-white font-black">₹{pb.totalCollected.toLocaleString('en-IN')}</span>
            </div>

            {/* Per-mode placement breakdown */}
            <div className="space-y-1.5">
              <p className="text-gray-600 text-[9px] uppercase tracking-widest font-black">
                {pb.isCS ? 'Clash Squad — Winner Takes All' : pb.isSolo ? 'Solo — 65% Winner + Per-Kill Bonus' : 'Duo / Squad — Top 3 Share 100% of Pool'}
              </p>

              {pb.placements.map((pl, i) => (
                <div key={i} className="flex items-center justify-between bg-white/[0.02] rounded-lg px-3 py-2 border border-white/[0.04]">
                  <span className="text-sm font-bold text-gray-300">{pl.label}</span>
                  <div className="text-right">
                    <span className="text-emerald-400 font-black text-sm">₹{pl.amount.toLocaleString('en-IN')}</span>
                    {pl.pct && <span className="text-gray-600 text-[10px] ml-1">({Math.round(pl.pct * 100)}% of pool)</span>}
                  </div>
                </div>
              ))}

              {/* Kill Bonus — Solo only */}
              {pb.isSolo && pb.killBountyPool > 0 && (
                <div className="flex items-center justify-between bg-rose-500/[0.06] rounded-lg px-3 py-2 border border-rose-500/20">
                  <div>
                    <span className="text-sm font-bold text-rose-300">⚔️ Kill Bonus (per kill)</span>
                    {pb.perKillValue > 0 && (
                      <p className="text-[10px] text-rose-400/80 font-bold mt-0.5">₹{pb.perKillValue}/kill</p>
                    )}
                  </div>
                  <span className="text-rose-400 font-black text-sm">₹{pb.killBountyPool.toLocaleString('en-IN')} pool</span>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Dates — click anywhere on the field to open picker */}
      <div className="grid grid-cols-2 gap-4">
        <Field label="Start Date *">
          <div
            className="relative cursor-pointer"
            onClick={(e) => { const inp = e.currentTarget.querySelector('input'); if (inp) inp.showPicker?.(); }}
          >
            <input
              type="date" required value={formData.startDate}
              onChange={(e) => setFormData(f => ({ ...f, startDate: e.target.value }))}
              className={`${inputCls} cursor-pointer hover:border-indigo-500/60 hover:ring-1 hover:ring-indigo-500/30 transition-all`}
            />
          </div>
        </Field>
        <Field label="End Date">
          <div
            className="relative cursor-pointer"
            onClick={(e) => { const inp = e.currentTarget.querySelector('input'); if (inp) inp.showPicker?.(); }}
          >
            <input
              type="date" value={formData.endDate}
              onChange={(e) => setFormData(f => ({ ...f, endDate: e.target.value }))}
              className={`${inputCls} cursor-pointer hover:border-indigo-500/60 hover:ring-1 hover:ring-indigo-500/30 transition-all`}
            />
          </div>
        </Field>
      </div>

      {/* Match Series */}
      <Field label="Match Series">
        <div className="flex gap-3">
          {['1 Match', '3 Matches', '5 Matches'].map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => setFormData(f => ({ ...f, matchSeries: opt }))}
              className={`flex-1 py-3 rounded-xl border text-xs font-black uppercase tracking-widest transition-all ${
                formData.matchSeries === opt
                  ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                  : 'bg-white/[0.03] border-white/[0.08] text-gray-500 hover:text-white hover:border-white/20'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </Field>

      {/* Description */}
      <Field label="Description">
        <textarea
          rows="3" value={formData.description}
          onChange={(e) => setFormData(f => ({ ...f, description: e.target.value }))}
          className={inputCls} placeholder="Tournament rules, schedule, or any important info..."
        />
      </Field>

      {/* Organizer */}
      <Field label="Organizer">
        <input type="text" value={formData.organizer}
          onChange={(e) => setFormData(f => ({ ...f, organizer: e.target.value }))}
          className={inputCls} placeholder="Organizer name / brand"
        />
      </Field>

      {/* Room Credentials */}
      <div className="bg-black/30 border border-white/[0.06] rounded-xl p-4">
        <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-3">🔒 Custom Room Credentials</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Room ID">
            <input type="text" value={formData.roomId}
              onChange={(e) => setFormData(f => ({ ...f, roomId: e.target.value }))}
              className={inputCls} placeholder="e.g. 5192837"
            />
          </Field>
          <Field label="Room Password">
            <input type="text" value={formData.password}
              onChange={(e) => setFormData(f => ({ ...f, password: e.target.value }))}
              className={inputCls} placeholder="e.g. pass123"
            />
          </Field>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="px-6 py-3 bg-white/5 border border-white/10 text-white rounded-xl font-bold hover:bg-white/10 transition-all text-sm"
        >
          Cancel
        </button>
        <button type="submit"
          className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-sm transition-all shadow-lg hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
};

// ── Main Component ───────────────────────────────────────────────────────────
const AdminTournaments = () => {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTournament, setSelectedTournament] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEntriesModal, setShowEntriesModal] = useState(false);

  const defaultFormData = () => ({
    name: '',
    game: 'Full Map - Solo',
    description: '',
    prize: '',
    entryFee: 0,
    startDate: '',
    endDate: '',
    format: 'single elimination',
    maxTeams: 48,
    playersPerTeam: 1,
    organizer: '',
    roomId: '',
    password: '',
    matchSeries: '1 Match',
  });

  const [formData, setFormData] = useState(defaultFormData());

  useEffect(() => { fetchTournaments(); }, []);

  const fetchTournaments = async () => {
    try {
      const response = await api.get('/admin/tournaments');
      setTournaments(response.data);
    } catch (error) {
      toast.error('Failed to fetch tournaments');
    } finally {
      setLoading(false);
    }
  };

  const buildPayload = (data) => ({
    ...data,
    playersPerTeam: getModeConfig(data.game).playersPerTeam,
    roomDetails: { roomId: data.roomId, password: data.password },
    prizePoolDetails: {
      total: data.entryFee * data.maxTeams,
      playersShare: Math.round(data.entryFee * data.maxTeams * 0.85),
      adminShare: Math.round(data.entryFee * data.maxTeams * 0.15),
    },
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/admin/tournaments', buildPayload(formData));
      setTournaments([response.data, ...tournaments]);
      toast.success('Tournament created!');
      setShowCreateModal(false);
      setFormData(defaultFormData());
    } catch (error) {
      toast.error('Failed to create tournament');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const response = await api.put(`/admin/tournaments/${selectedTournament._id}`, buildPayload(formData));
      setTournaments(tournaments.map(t => t._id === selectedTournament._id ? response.data : t));
      toast.success('Tournament updated!');
      setShowEditModal(false);
    } catch (error) {
      toast.error('Failed to update tournament');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/admin/tournaments/${selectedTournament._id}`);
      setTournaments(tournaments.filter(t => t._id !== selectedTournament._id));
      toast.success('Tournament deleted');
    } catch (error) {
      toast.error('Failed to delete tournament');
    } finally {
      setShowDeleteDialog(false);
      setSelectedTournament(null);
    }
  };

  const handleStatusChange = async (tournamentId, newStatus) => {
    try {
      const response = await api.patch(`/admin/tournaments/${tournamentId}/status`, { status: newStatus });
      setTournaments(tournaments.map(t => t._id === tournamentId ? response.data : t));
      toast.success(`Status → ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const openEditModal = (tournament) => {
    setSelectedTournament(tournament);
    setFormData({
      name: tournament.name,
      game: tournament.game,
      description: tournament.description || '',
      prize: tournament.prize,
      entryFee: tournament.entryFee || 0,
      startDate: tournament.startDate ? new Date(tournament.startDate).toISOString().split('T')[0] : '',
      endDate: tournament.endDate ? new Date(tournament.endDate).toISOString().split('T')[0] : '',
      format: tournament.format,
      maxTeams: tournament.maxTeams,
      playersPerTeam: tournament.playersPerTeam || getModeConfig(tournament.game).playersPerTeam,
      organizer: tournament.organizer || '',
      roomId: tournament.roomDetails?.roomId || '',
      password: tournament.roomDetails?.password || '',
      matchSeries: tournament.matchSeries || '1 Match',
    });
    setShowEditModal(true);
  };

  const statusColors = {
    upcoming:  'bg-indigo-500/20 text-indigo-400 border-indigo-500/40',
    ongoing:   'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
    completed: 'bg-gray-500/20 text-gray-400 border-gray-500/40',
  };

  const filteredTournaments = tournaments.filter(t =>
    t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.game?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 pb-8">

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tighter">Tournament Control</h1>
          <p className="text-gray-500 text-sm mt-1">{tournaments.length} total · {tournaments.filter(t => t.status === 'ongoing').length} live now</p>
        </div>
        <button
          onClick={() => { setFormData(defaultFormData()); setShowCreateModal(true); }}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-lg hover:shadow-[0_0_20px_rgba(99,102,241,0.4)]"
        >
          <PlusIcon className="w-4 h-4" />
          Create Tournament
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search by name or mode..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full px-5 py-3.5 bg-[#0f1117] border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
      />

      {/* Tournament Cards */}
      {filteredTournaments.length === 0 ? (
        <div className="py-24 text-center bg-[#0f1117] rounded-2xl border border-white/[0.06]">
          <span className="text-5xl block mb-4 opacity-30">🏆</span>
          <p className="text-gray-500 font-bold">No tournaments found. Create one!</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTournaments.map((tournament) => {
            const modeConf = GAME_MODES[tournament.game] || {};
            const ppt = tournament.playersPerTeam || getModeConfig(tournament.game).playersPerTeam;
            const totalPlayersCount = ppt * (tournament.maxTeams || 0);
            const enrolledCount = tournament.teams?.length || 0;
            const enrolledPlayers = ppt * enrolledCount;
            const fillPct = tournament.maxTeams > 0 ? Math.round((enrolledCount / tournament.maxTeams) * 100) : 0;

            return (
              <div key={tournament._id} className="bg-[#0f1117] border border-white/[0.08] rounded-2xl overflow-hidden shadow-xl hover:border-indigo-500/40 transition-all group">

                {/* Top band */}
                <div className="h-24 bg-gradient-to-br from-indigo-900/40 to-purple-900/40 relative flex items-end p-4">
                  <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2220%22%20height%3D%2220%22%20viewBox%3D%220%200%2020%2020%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22%239C92AC%22%20fill-opacity%3D%220.05%22%3E%3Ccircle%20cx%3D%221%22%20cy%3D%221%22%20r%3D%221%22/%3E%3C/g%3E%3C/svg%3E')]"></div>
                  <div className="flex items-center justify-between w-full relative z-10">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider ${modeConf.color || 'text-gray-400 bg-white/5 border-white/10'}`}>
                      {modeConf.label || tournament.game}
                    </span>
                    <select
                      value={tournament.status}
                      onChange={(e) => handleStatusChange(tournament._id, e.target.value)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer outline-none ${statusColors[tournament.status] || 'bg-white/10 text-white border-white/20'}`}
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5">
                  <h3 className="text-lg font-black text-white mb-1 truncate group-hover:text-indigo-300 transition-colors">{tournament.name}</h3>

                  {/* Slot breakdown */}
                  <div className="bg-black/30 rounded-xl p-3 mb-4 border border-white/[0.05]">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Slots Filled</span>
                      <span className="text-white text-xs font-black">{enrolledCount}/{tournament.maxTeams} teams ({enrolledPlayers}/{totalPlayersCount} players)</span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${fillPct >= 100 ? 'bg-emerald-500' : fillPct > 50 ? 'bg-indigo-500' : 'bg-indigo-500/50'}`}
                        style={{ width: `${Math.min(fillPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs mb-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Prize Pool</span>
                      {(() => {
                        if (!tournament.entryFee || tournament.entryFee === 0) {
                          return <span className="text-amber-400 font-bold">{tournament.prize}</span>;
                        }
                        const collected = (tournament.teams?.length || 0) * tournament.entryFee;
                        const winnersPool = Math.round(collected * 0.85);
                        const maxPool = Math.round((tournament.maxTeams || 0) * tournament.entryFee * 0.85);
                        return (
                          <span className="text-amber-400 font-bold flex items-center gap-1">
                            <span className="w-1 h-1 bg-amber-400 rounded-full animate-pulse"></span>
                            ₹{winnersPool.toLocaleString('en-IN')}
                            <span className="text-gray-600 font-normal">/ ₹{maxPool.toLocaleString('en-IN')}</span>
                          </span>
                        );
                      })()}
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Entry Fee</span>
                      <span className="text-emerald-400 font-bold">{tournament.entryFee ? `₹${tournament.entryFee}` : 'Free'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Players per slot</span>
                      <span className="text-white font-bold">{ppt} player{ppt > 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Start Date</span>
                      <span className="text-white">{new Date(tournament.startDate).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 border-t border-white/[0.06] pt-4">
                    <button
                      onClick={() => { setSelectedTournament(tournament); setShowEntriesModal(true); }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl hover:bg-emerald-500/20 transition-all text-xs font-black"
                      title="View Entries"
                    >
                      <UsersIcon className="w-4 h-4" /> Entries
                    </button>
                    <button
                      onClick={() => openEditModal(tournament)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl hover:bg-indigo-500/20 transition-all text-xs font-black"
                    >
                      <PencilIcon className="w-4 h-4" /> Edit
                    </button>
                    <button
                      onClick={() => { setSelectedTournament(tournament); setShowDeleteDialog(true); }}
                      className="py-2 px-3 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl hover:bg-rose-500/20 transition-all"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal helper */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto pt-16 pb-12 px-4">
          <div className="bg-[#0d1117] border border-white/10 rounded-3xl p-8 w-full max-w-2xl shadow-2xl my-auto">
            <h2 className="text-2xl font-black text-white mb-6 tracking-tight">
              {showCreateModal ? '🏆 Create Tournament' : '✏️ Edit Tournament'}
            </h2>
            <TournamentForm
              formData={formData}
              setFormData={setFormData}
              onSubmit={showCreateModal ? handleCreate : handleUpdate}
              onCancel={() => { setShowCreateModal(false); setShowEditModal(false); }}
              submitLabel={showCreateModal ? 'Create Tournament' : 'Save Changes'}
            />
          </div>
        </div>
      )}

      {/* Entries Modal */}
      {showEntriesModal && selectedTournament && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0d1117] border border-white/10 rounded-3xl p-8 w-full max-w-2xl shadow-2xl">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-black text-white">{selectedTournament.name}</h2>
                <p className="text-indigo-400 text-xs font-black uppercase tracking-widest mt-1">
                  {selectedTournament.game} ·{' '}
                  {(selectedTournament.teams?.length || 0)} / {selectedTournament.maxTeams} teams ·{' '}
                  {(selectedTournament.playersPerTeam || getModeConfig(selectedTournament.game).playersPerTeam) * (selectedTournament.teams?.length || 0)} / {getTotalPlayers(selectedTournament.game, selectedTournament.maxTeams)} players
                </p>
              </div>
              <button onClick={() => setShowEntriesModal(false)}
                className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center text-gray-400 hover:text-white text-sm"
              >✕</button>
            </div>

            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
              {selectedTournament.teams?.length > 0 ? (
                selectedTournament.teams.map((team, idx) => (
                  <div key={team._id || idx} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <div className="w-9 h-9 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 font-black flex items-center justify-center text-xs">
                        #{idx + 1}
                      </div>
                      <div>
                        <p className="text-white font-bold text-sm">{team.name || 'Unknown Team'}</p>
                        <p className="text-gray-500 text-[10px] mt-0.5">ID: {team._id?.substring(0, 10).toUpperCase()}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black rounded-full uppercase">Enrolled</span>
                  </div>
                ))
              ) : (
                <div className="py-16 text-center">
                  <span className="text-4xl block mb-4 opacity-30">👥</span>
                  <p className="text-gray-500 font-bold">No teams enrolled yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Tournament"
        message={`Are you sure you want to delete "${selectedTournament?.name}"? This cannot be undone.`}
      />
    </div>
  );
};

export default AdminTournaments;