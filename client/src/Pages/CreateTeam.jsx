// src/Pages/CreateTeam.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CreateTeam = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    game: '',
    description: '',
    members: 1,
    captain: '',
    logo: '🎮'
  });

  const modes = [
    'Clash Squad 4v4', 
    'Full Map - Solo', 
    'Full Map - Duo', 
    'Full Map - Squad'
  ];
  const logos = ['🎮', '👑', '⚔️', '🛡️', '🔥', '⚡', '🌟', '🎯', '🏆', '💪'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        navigate('/teams');
      } else {
        const data = await response.json();
        alert(data.message || 'Error creating team');
      }
    } catch (error) {
      console.error('Error creating team:', error);
      alert('Network error. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#070709] font-inter text-white pb-32">
      {/* Deep Space Background Overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[150px] mix-blend-screen"></div>
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] mix-blend-screen"></div>
        <div className="absolute inset-0 z-10 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      </div>

      <div className="container mx-auto px-4 pt-32 max-w-3xl relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="text-indigo-500 font-bold tracking-[0.3em] uppercase text-[10px] mb-4 block">Initialization Sequence</span>
          <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 mb-6 drop-shadow-lg tracking-tight uppercase">
            Assemble <br/> Your Roster
          </h1>
          <p className="text-xl text-gray-400 font-light">Forge an elite competitive unit and dominate the platform.</p>
        </div>

        {/* Form Card */}
        <div className="bg-white/5 backdrop-blur-2xl rounded-[3rem] border border-white/10 p-10 md:p-14 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)]">
          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Team Name */}
            <div>
              <label className="block text-gray-400 font-bold uppercase tracking-widest text-xs mb-3">
                Team Designation <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all font-bold text-lg shadow-inner"
                placeholder="Enter organization title"
                required
              />
            </div>

            {/* Game Selection */}
            <div>
              <label className="block text-gray-400 font-bold uppercase tracking-widest text-xs mb-3">
                Primary Engagement Area <span className="text-red-500">*</span>
              </label>
              <div className="relative border border-white/10 rounded-2xl bg-black/40 shadow-inner">
                <select
                  value={formData.game}
                  onChange={(e) => setFormData({...formData, game: e.target.value})}
                  className="w-full px-6 py-4 bg-transparent text-white focus:outline-none appearance-none font-bold text-lg cursor-pointer child:bg-gray-900"
                  required
                >
                  <option value="" disabled className="text-gray-500">Select target match mode</option>
                  {modes.map(mode => (
                    <option key={mode} value={mode}>{mode}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-6 flex items-center pointer-events-none">
                  <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>

            {/* Captain Name */}
            <div>
              <label className="block text-gray-400 font-bold uppercase tracking-widest text-xs mb-3">Field Commander</label>
              <input
                type="text"
                value={formData.captain}
                onChange={(e) => setFormData({...formData, captain: e.target.value})}
                className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all font-bold text-lg shadow-inner"
                placeholder="Enter commander tag"
              />
            </div>

            {/* Team Size */}
            <div>
              <label className="block text-gray-400 font-bold uppercase tracking-widest text-xs mb-4">Total Operatives</label>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setFormData({...formData, members: Math.max(1, formData.members - 1)})}
                  className="w-14 h-14 bg-white/5 border border-white/10 rounded-xl text-white text-3xl hover:bg-white/10 hover:border-indigo-500/30 transition-all flex items-center justify-center shadow-lg"
                >
                  -
                </button>
                <div className="w-24 text-center">
                   <span className="text-4xl font-black text-white tabular-nums">{formData.members}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({...formData, members: Math.min(4, formData.members + 1)})}
                  className="w-14 h-14 bg-white/5 border border-white/10 rounded-xl text-white text-3xl hover:bg-white/10 hover:border-indigo-500/30 transition-all flex items-center justify-center shadow-lg"
                >
                  +
                </button>
                <div className="ml-6 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
                   <span className="text-indigo-400 font-bold text-sm tracking-wider uppercase">Max Limit / 10</span>
                </div>
              </div>
            </div>

            {/* Team Logo */}
            <div>
              <label className="block text-gray-400 font-bold uppercase tracking-widest text-xs mb-4">Faction Insignia</label>
              <div className="grid grid-cols-5 md:grid-cols-10 gap-4">
                {logos.map(logo => (
                  <button
                    key={logo}
                    type="button"
                    onClick={() => setFormData({...formData, logo})}
                    className={`aspect-square text-4xl rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg ${
                      formData.logo === logo
                        ? 'bg-indigo-600/30 border-2 border-indigo-500 scale-110 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]'
                        : 'bg-black/40 border border-white/5 hover:bg-white/10 hover:border-indigo-500/30'
                    }`}
                  >
                    <span className="drop-shadow-lg">{logo}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-gray-400 font-bold uppercase tracking-widest text-xs mb-3">Manifesto / Operations Profile</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows="4"
                className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all font-medium text-lg resize-none shadow-inner"
                placeholder="Outline your faction's strategy or history..."
              ></textarea>
            </div>

            {/* Preview Card */}
            {formData.name && (
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6">
                <h3 className="text-white text-lg mb-3">Team Preview</h3>
                <div className="bg-white/20 backdrop-blur-lg rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white text-xl font-bold">{formData.name}</p>
                      <p className="text-white/80">{formData.game || 'Game not selected'}</p>
                    </div>
                    <span className="text-5xl">{formData.logo}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Form Buttons */}
            <div className="flex flex-col-reverse md:flex-row gap-4 pt-10 border-t border-white/5">
              <button
                type="button"
                onClick={() => navigate('/teams')}
                className="w-full md:w-auto px-10 py-5 bg-transparent border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-white/5 hover:border-white/30 transition-all duration-300 flex-1"
              >
                Abort Protocol
              </button>
              <button
                type="submit"
                className="w-full md:w-auto px-10 py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-[1.02] hover:bg-indigo-500 transition-all duration-300 shadow-[0_0_30px_rgba(79,70,229,0.4)] flex-1 text-center"
              >
                Initialize Roster
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateTeam;