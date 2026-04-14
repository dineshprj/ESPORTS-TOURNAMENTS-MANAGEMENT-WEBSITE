import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const CATEGORIES = ['Tournament', 'Match Result', 'Payment', 'Account', 'Other'];

const FAQ = [
  {
    q: 'How do I enroll in a tournament?',
    a: 'Go to Tournaments → pick a tournament → click "Enroll Now". For paid tournaments, complete the Razorpay payment to confirm your slot.',
  },
  {
    q: 'When will room ID and password be shared?',
    a: 'Room credentials are shared in the Tournament Details page once you are registered and the admin has set them.',
  },
  {
    q: 'How is the prize pool distributed?',
    a: 'For Solo Full Map: each kill earns ₹(entry fee − ₹5) — e.g. ₹20 entry gives ₹15/kill. The 1st place winner gets whatever remains from the 85% pool after all kills are paid out. For Duo & Squad: 85% of collected entry fees splits as 50% (1st) · 30% (2nd) · 20% (3rd) — no kill bonus. For Clash Squad, the winner takes 100% of the 85% pool. The remaining 15% covers platform fees.',
  },
  {
    q: 'When do I receive my prize money?',
    a: 'Prizes are distributed within 24–48 hours after the admin marks the match as Completed and verifies results.',
  },
  {
    q: 'How can I get a certificate for my win?',
    a: "Certificates are issued by the admin after tournament completion. Go to 'Certificates' page to generate & download yours.",
  },
  {
    q: 'My payment was deducted but I am not enrolled, what do I do?',
    a: 'Contact us immediately with your transaction ID. We will verify and manually enroll you or initiate a refund.',
  },
];

const Support = () => {
  const { user } = useContext(AuthContext);
  const [form, setForm]         = useState({
    name:     user?.username || '',
    email:    user?.email    || '',
    category: 'Tournament',
    subject:  '',
    message:  '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [error,      setError]      = useState('');
  const [openFaq,    setOpenFaq]    = useState(null);

  const handleChange = (e) =>
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res  = await fetch('/api/support', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...form, userId: user?._id || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Submission failed');
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] pb-28 font-inter text-white">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="relative pt-[180px] pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/25 via-purple-900/15 to-[#0A0A0B]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-indigo-500/[0.07] rounded-full blur-[120px]" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-3 bg-indigo-500/10 border border-indigo-500/20 px-6 py-2.5 rounded-full mb-6">
            <span className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse" />
            <span className="text-indigo-400 font-black text-xs uppercase tracking-widest">Support Center</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-4">
            <span className="text-white">How can we</span>{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">help you?</span>
          </h1>
          <p className="text-gray-400 font-light text-lg max-w-xl mx-auto">
            Got a question about a tournament, match result, or payment? We reply within <span className="text-white font-bold">24 hours</span>.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-10 items-start">

          {/* ── Left: Contact Form ──────────────────────────────────────── */}
          <div className="bg-[#0f1117] border border-white/[0.08] rounded-3xl p-8 shadow-2xl">
            {submitted ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-20 h-20 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center text-4xl mx-auto">
                  ✅
                </div>
                <h2 className="text-2xl font-black text-white">Ticket Submitted!</h2>
                <p className="text-gray-400 font-light">
                  We've received your message and will respond to{' '}
                  <span className="text-indigo-400 font-bold">{form.email}</span> within 24 hours.
                </p>
                <button
                  onClick={() => { setSubmitted(false); setForm(f => ({ ...f, subject: '', message: '' })); }}
                  className="mt-4 px-8 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold rounded-xl transition-all text-sm uppercase tracking-widest"
                >
                  Send Another
                </button>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <h2 className="text-2xl font-black text-white mb-1">Send a Message</h2>
                  <p className="text-gray-500 text-sm">Fill in the details and our team will get back to you.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Your Name</label>
                      <input
                        required name="name" value={form.name} onChange={handleChange}
                        placeholder="In-game name or real name"
                        className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Email Address</label>
                      <input
                        required name="email" type="email" value={form.email} onChange={handleChange}
                        placeholder="your@email.com"
                        className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                      />
                    </div>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Category</label>
                    <div className="flex flex-wrap gap-2">
                      {CATEGORIES.map(cat => (
                        <button
                          key={cat} type="button"
                          onClick={() => setForm(f => ({ ...f, category: cat }))}
                          className={`px-4 py-2 rounded-lg border text-xs font-black uppercase tracking-widest transition-all ${
                            form.category === cat
                              ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                              : 'bg-white/[0.03] border-white/[0.08] text-gray-500 hover:text-white hover:border-white/20'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Subject</label>
                    <input
                      required name="subject" value={form.subject} onChange={handleChange}
                      placeholder="Brief description of your issue"
                      className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2">Message</label>
                    <textarea
                      required name="message" value={form.message} onChange={handleChange}
                      rows={5} placeholder="Describe your issue in detail — include tournament name, match number, or any other relevant info..."
                      className="w-full px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all resize-none"
                    />
                  </div>

                  {error && (
                    <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3 text-rose-400 text-sm font-bold">
                      ⚠️ {error}
                    </div>
                  )}

                  <button
                    type="submit" disabled={submitting}
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-wait text-white font-black rounded-xl uppercase tracking-widest text-sm transition-all shadow-lg hover:shadow-[0_0_25px_rgba(99,102,241,0.4)] flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Sending...
                      </>
                    ) : '📨 Send Message'}
                  </button>
                </form>
              </>
            )}
          </div>

          {/* ── Right: FAQ + Quick Contact ──────────────────────────────── */}
          <div className="space-y-8">

            {/* Quick contact tiles */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: '💬', label: 'Discord', sub: 'Join our server', href: '#', color: 'from-indigo-600/20 to-purple-600/20 border-indigo-500/20 hover:border-indigo-400/40' },
                { icon: '📱', label: 'WhatsApp', sub: '+91 80926 87295', href: 'https://wa.me/918092687295', color: 'from-emerald-600/20 to-teal-600/20 border-emerald-500/20 hover:border-emerald-400/40' },
                { icon: '📸', label: 'Instagram', sub: '@satyamesports', href: '#', color: 'from-pink-600/20 to-rose-600/20 border-pink-500/20 hover:border-pink-400/40' },
                { icon: '📧', label: 'Email', sub: 'support@satyamesports.com', href: 'mailto:support@satyamesports.com', color: 'from-amber-600/20 to-orange-600/20 border-amber-500/20 hover:border-amber-400/40' },
              ].map(item => (
                <a
                  key={item.label} href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`bg-gradient-to-br ${item.color} border rounded-2xl p-5 flex items-center gap-4 transition-all hover:-translate-y-0.5 group`}
                >
                  <span className="text-3xl">{item.icon}</span>
                  <div>
                    <p className="font-black text-white text-sm group-hover:text-indigo-300 transition-colors">{item.label}</p>
                    <p className="text-gray-500 text-xs font-bold">{item.sub}</p>
                  </div>
                </a>
              ))}
            </div>

            {/* Response time banner */}
            <div className="bg-indigo-500/[0.08] border border-indigo-500/20 rounded-2xl px-6 py-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-xl shrink-0">⚡</div>
              <div>
                <p className="text-white font-black text-sm">Average Response Time</p>
                <p className="text-indigo-400 font-bold text-sm">Under 24 hours · We reply on Discord within 2 hours</p>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="bg-[#0f1117] border border-white/[0.08] rounded-3xl p-6">
              <h3 className="text-xl font-black text-white mb-6">Frequently Asked Questions</h3>
              <div className="space-y-3">
                {FAQ.map((item, i) => (
                  <div key={i} className="border border-white/[0.06] rounded-2xl overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full flex items-center justify-between p-5 text-left hover:bg-white/[0.03] transition-colors group"
                    >
                      <span className="text-sm font-bold text-gray-200 group-hover:text-white transition-colors pr-4">{item.q}</span>
                      <span className={`text-gray-500 font-black text-lg shrink-0 transition-transform duration-300 ${openFaq === i ? 'rotate-45' : ''}`}>+</span>
                    </button>
                    {openFaq === i && (
                      <div className="px-5 pb-5 text-gray-400 text-sm leading-relaxed border-t border-white/[0.05] pt-4">
                        {item.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;
