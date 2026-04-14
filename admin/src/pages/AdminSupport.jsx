// admin/src/pages/AdminSupport.jsx
import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const categoryColors = {
  Tournament: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  'Match Result': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  Payment: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  Account: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  Other: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

const statusColors = {
  open: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  replied: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  closed: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

const AdminSupport = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await api.get('/support/admin');
      setTickets(res.data);
    } catch (err) {
      toast.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return toast.error('Reply cannot be empty');
    setReplying(true);
    try {
      const res = await api.put(`/support/admin/${selectedTicket._id}/reply`, {
        reply: replyText,
        status: 'replied'
      });
      toast.success('Reply sent successfully!');
      setTickets(prev => prev.map(t => t._id === res.data._id ? res.data : t));
      setSelectedTicket(res.data);
      setReplyText('');
    } catch (err) {
      toast.error('Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  const handleClose = async (ticketId) => {
    try {
      const res = await api.patch(`/support/admin/${ticketId}/close`);
      toast.success('Ticket closed');
      setTickets(prev => prev.map(t => t._id === res.data._id ? res.data : t));
      if (selectedTicket?._id === ticketId) setSelectedTicket(res.data);
    } catch (err) {
      toast.error('Failed to close ticket');
    }
  };

  const filtered = tickets
    .filter(t => filterStatus === 'all' || t.status === filterStatus)
    .filter(t =>
      searchTerm === '' ||
      t.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'open').length,
    replied: tickets.filter(t => t.status === 'replied').length,
    closed: tickets.filter(t => t.status === 'closed').length,
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tighter">Support Tickets</h1>
          <p className="text-gray-500 text-sm mt-1">
            {stats.open} open · {stats.replied} replied · {stats.closed} closed
          </p>
        </div>
        <button
          onClick={fetchTickets}
          className="px-4 py-2.5 bg-white/5 border border-white/10 text-white rounded-xl font-bold text-xs hover:bg-white/10 transition-all"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total', value: stats.total, color: 'text-white' },
          { label: 'Open', value: stats.open, color: 'text-rose-400' },
          { label: 'Replied', value: stats.replied, color: 'text-blue-400' },
          { label: 'Closed', value: stats.closed, color: 'text-gray-400' },
        ].map(s => (
          <div key={s.label} className="bg-[#0f1117] border border-white/[0.08] rounded-2xl p-5 text-center">
            <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-gray-600 text-xs font-bold uppercase tracking-widest mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Search by name, email, or subject..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="flex-1 min-w-[200px] px-4 py-3 bg-[#0f1117] border border-white/[0.08] rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div className="flex gap-2">
          {['all', 'open', 'replied', 'closed'].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${
                filterStatus === s
                  ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                  : 'bg-white/[0.03] border-white/[0.08] text-gray-500 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Layout: Ticket List + Detail */}
      <div className="grid xl:grid-cols-2 gap-6">
        {/* Ticket List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="py-20 text-center bg-[#0f1117] rounded-2xl border border-white/[0.06]">
              <span className="text-5xl block mb-4 opacity-30">💬</span>
              <p className="text-gray-500 font-bold">No tickets found.</p>
            </div>
          ) : (
            filtered.map(ticket => (
              <button
                key={ticket._id}
                onClick={() => { setSelectedTicket(ticket); setReplyText(''); }}
                className={`w-full text-left bg-[#0f1117] border rounded-2xl p-5 transition-all hover:border-indigo-500/40 ${
                  selectedTicket?._id === ticket._id
                    ? 'border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.15)]'
                    : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-black text-sm truncate">{ticket.subject}</p>
                    <p className="text-gray-500 text-xs mt-0.5 truncate">{ticket.name} · {ticket.email}</p>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border uppercase ${categoryColors[ticket.category] || categoryColors.Other}`}>
                      {ticket.category}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border uppercase ${statusColors[ticket.status] || ''}`}>
                      {ticket.status}
                    </span>
                  </div>
                </div>
                <p className="text-gray-400 text-xs leading-relaxed line-clamp-2">{ticket.message}</p>
                <p className="text-gray-700 text-[10px] mt-2 font-bold">
                  {new Date(ticket.createdAt).toLocaleString('en-IN')}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Ticket Detail / Reply Panel */}
        {selectedTicket ? (
          <div className="bg-[#0d1117] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col sticky top-5" style={{ maxHeight: '80vh' }}>
            {/* Header */}
            <div className="p-6 border-b border-white/[0.06]">
              <div className="flex items-start justify-between gap-4 mb-3">
                <h2 className="text-xl font-black text-white">{selectedTicket.subject}</h2>
                <div className="flex gap-2 flex-shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border uppercase ${statusColors[selectedTicket.status] || ''}`}>
                    {selectedTicket.status}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-gray-600 font-bold uppercase tracking-widest text-[9px]">From</p>
                  <p className="text-white font-bold mt-0.5">{selectedTicket.name}</p>
                  <p className="text-gray-400">{selectedTicket.email}</p>
                </div>
                <div>
                  <p className="text-gray-600 font-bold uppercase tracking-widest text-[9px]">Category</p>
                  <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black border uppercase mt-0.5 ${categoryColors[selectedTicket.category] || ''}`}>
                    {selectedTicket.category}
                  </span>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-600 font-bold uppercase tracking-widest text-[9px]">Submitted</p>
                  <p className="text-gray-400 mt-0.5">{new Date(selectedTicket.createdAt).toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* User's message */}
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                <p className="text-indigo-400 text-[10px] font-black uppercase tracking-widest mb-2">Player Message</p>
                <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{selectedTicket.message}</p>
              </div>

              {/* Admin reply if exists */}
              {selectedTicket.adminReply && (
                <div className="bg-indigo-500/[0.08] border border-indigo-500/20 rounded-xl p-4">
                  <p className="text-indigo-400 text-[10px] font-black uppercase tracking-widest mb-2">
                    Admin Reply · {selectedTicket.repliedAt ? new Date(selectedTicket.repliedAt).toLocaleString('en-IN') : ''}
                  </p>
                  <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{selectedTicket.adminReply}</p>
                </div>
              )}
            </div>

            {/* Reply / Actions */}
            {selectedTicket.status !== 'closed' ? (
              <div className="p-6 border-t border-white/[0.06] space-y-3">
                <form onSubmit={handleReply} className="space-y-3">
                  <textarea
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    rows={4}
                    placeholder="Type your reply here..."
                    className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={replying || !replyText.trim()}
                      className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all"
                    >
                      {replying ? 'Sending...' : '📨 Send Reply'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClose(selectedTicket._id)}
                      className="px-4 py-3 bg-gray-500/10 text-gray-400 border border-gray-500/20 hover:bg-gray-500/20 rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                      title="Close this ticket"
                    >
                      Close
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="p-6 border-t border-white/[0.06]">
                <p className="text-center text-gray-600 font-bold text-sm">This ticket is closed.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-24 text-center bg-[#0f1117] rounded-2xl border border-white/[0.06] flex flex-col items-center justify-center">
            <span className="text-5xl block mb-4 opacity-20">💬</span>
            <p className="text-gray-500 font-bold">Select a ticket to view details and reply</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSupport;
