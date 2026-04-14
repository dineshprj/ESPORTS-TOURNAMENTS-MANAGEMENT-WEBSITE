import React, { useState, useEffect } from 'react';
import { DocumentPlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';

const AdminCertificates = () => {
  const [certificates, setCertificates] = useState([]);
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [formData, setFormData] = useState({
    targetType: 'player', // 'player' or 'team'
    targetId: '',
    tournament: '',
    game: 'Valorant',
    rank: 'First Rank'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [certsRes, usersRes, teamsRes] = await Promise.all([
        api.get('/admin/certificates'),
        api.get('/admin/users'),
        api.get('/admin/teams')
      ]);
      setCertificates(certsRes.data);
      setUsers(usersRes.data.filter(u => u.isActive));
      setTeams(teamsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (certId) => {
    try {
      await api.patch(`/admin/certificates/${certId}/verify`);
      setCertificates(certificates.map(c => 
        c.id === certId ? { ...c, verified: true } : c
      ));
      toast.success('Certificate verified');
    } catch (error) {
      toast.error('Failed to verify certificate');
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!formData.targetId || !formData.tournament) return toast.error('Please fill required fields');
    
    setGenerating(true);
    try {
      await api.post('/admin/certificates/issue', formData);
      toast.success('Certificate(s) successfully generated!');
      setIsModalOpen(false);
      fetchData(); // refresh list
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate certificates');
    } finally {
      setGenerating(false);
    }
  };

  const columns = [
    { key: 'certificateId', label: 'Certificate ID' },
    { key: 'user', label: 'User', render: (_, row) => row.user?.username || 'N/A' },
    { key: 'tournament', label: 'Tournament' },
    { key: 'rank', label: 'Rank' },
    { key: 'verified', label: 'Status', render: (verified) => (
      <StatusBadge status={verified ? 'verified' : 'pending'} />
    )},
    { key: 'date', label: 'Date', render: (date) => new Date(date).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight">Certificate Issuance Protocol</h1>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg"
        >
          <DocumentPlusIcon className="w-5 h-5" />
          Generate New Certificate
        </button>
      </div>

      <DataTable
        columns={columns}
        data={certificates}
        searchTerm={searchTerm}
        onSearch={setSearchTerm}
        onEdit={(cert) => !cert.verified && handleVerify(cert.id)}
      />

      {/* Generation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-white/10 w-full max-w-xl rounded-3xl shadow-2xl relative overflow-hidden">
            <div className="p-8 border-b border-white/10 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white uppercase tracking-tight">Generate Certificate</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition-colors bg-white/5 p-2 rounded-xl">
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleGenerate} className="p-8 space-y-6">
              <div className="flex gap-4 mb-2">
                <button 
                  type="button" 
                  onClick={() => setFormData({...formData, targetType: 'player', targetId: ''})}
                  className={`flex-1 py-4 rounded-2xl font-bold border transition-all ${formData.targetType === 'player' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5'}`}
                >
                  Issue to Individual
                </button>
                <button 
                  type="button" 
                  onClick={() => setFormData({...formData, targetType: 'team', targetId: ''})}
                  className={`flex-1 py-4 rounded-2xl font-bold border transition-all ${formData.targetType === 'team' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5'}`}
                >
                  Issue to Team
                </button>
              </div>

              <div>
                <label className="block text-gray-400 text-sm font-bold uppercase mb-2">
                  Select {formData.targetType === 'player' ? 'Player Profile' : 'Registered Team'}
                </label>
                <select 
                  className="w-full bg-black/50 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={formData.targetId}
                  onChange={(e) => setFormData({...formData, targetId: e.target.value})}
                  required
                >
                  <option value="">-- Choose {formData.targetType} --</option>
                  {formData.targetType === 'player' ? (
                    users.map(u => <option key={u._id} value={u._id}>{u.username} ({u.email})</option>)
                  ) : (
                    teams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)
                  )}
                </select>
              </div>

              <div>
                <label className="block text-gray-400 text-sm font-bold uppercase mb-2">Tournament Name (Event)</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Satyam Summer Major 2026"
                  className="w-full bg-black/50 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={formData.tournament}
                  onChange={(e) => setFormData({...formData, tournament: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-400 text-sm font-bold uppercase mb-2">Game Played</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-black/50 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={formData.game}
                    onChange={(e) => setFormData({...formData, game: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-sm font-bold uppercase mb-2">Achieved Rank</label>
                  <select 
                    required
                    className="w-full bg-black/50 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={formData.rank}
                    onChange={(e) => setFormData({...formData, rank: e.target.value})}
                  >
                    <option value="First Rank">First Rank</option>
                    <option value="Second Rank">Second Rank</option>
                    <option value="Third Rank">Third Rank</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-white/10">
                <button 
                  type="submit" 
                  disabled={generating}
                  className={`w-full py-4 rounded-xl font-bold text-white transition-all shadow-lg ${generating ? 'bg-indigo-800 text-gray-300 cursor-wait' : 'bg-indigo-600 hover:bg-indigo-500 hover:-translate-y-1'}`}
                >
                  {generating ? 'Processing Request...' : `Generate Verified Certificate`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminCertificates;