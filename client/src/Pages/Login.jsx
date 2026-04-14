import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const EyeIcon = ({ open }) => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    {open ? (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zm-9.071 4.929A9.969 9.969 0 0112 19c2.21 0 4.248-.716 5.899-1.921M3 3l18 18M9.88 9.88A3 3 0 0014.12 14.12" />
    ) : (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    )}
  </svg>
);

const InputField = ({ id, label, type = 'text', value, onChange, placeholder, required, children, rightElement }) => (
  <div className="space-y-2">
    <label htmlFor={id} className="block text-sm font-semibold text-gray-300">{label}</label>
    <div className="relative">
      <input
        id={id}
        type={type}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full px-4 py-3.5 bg-[#0d0d14] border border-white/10 rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all"
      />
      {rightElement && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightElement}</div>
      )}
    </div>
    {children}
  </div>
);

const Login = () => {
  const [tab, setTab]         = useState('email');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]   = useState(false);
  const [otp, setOtp]         = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [error, setError]     = useState('');
  const [info, setInfo]       = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { user, login } = useContext(AuthContext);

  useEffect(() => { if (user) navigate('/dashboard', { replace: true }); }, [user, navigate]);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res  = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (res.ok) { login(data.user, data.token); navigate('/dashboard'); }
      else setError(data.message || 'Invalid credentials');
    } catch { setError('Server unreachable. Try again.'); }
    finally { setLoading(false); }
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setLoading(true); setError(''); setInfo('');
    try {
      const res  = await fetch('/api/auth/send-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await res.json();
      if (res.ok) { setOtpStep(true); setInfo('OTP sent to your email!'); }
      else setError(data.message || 'Failed to send OTP');
    } catch { setError('Server unreachable.'); }
    finally { setLoading(false); }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res  = await fetch('/api/auth/verify-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, otp }) });
      const data = await res.json();
      if (res.ok) { login(data.user, data.token); navigate('/dashboard'); }
      else setError(data.message || 'Invalid or expired OTP');
    } catch { setError('Server unreachable.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#08080f] flex font-inter">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12 pt-44">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 via-[#08080f] to-purple-900/30" />
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[100px]" />
        {/* Grid lines */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#6366f1 1px, transparent 1px), linear-gradient(90deg, #6366f1 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

        {/* Logo */}
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <span className="text-white font-black text-xl">S</span>
            </div>
            <div className="flex items-baseline gap-2 text-white font-black text-xl tracking-tight">
              <span>Satyam</span>
              <span>Esports</span>
            </div>
          </Link>
        </div>

        {/* Quote */}
        <div className="relative z-10 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-0.5 bg-indigo-500" />
              <span className="text-indigo-400 text-xs font-bold uppercase tracking-[0.2em]">Free Fire MAX Esports</span>
            </div>
            <h2 className="text-4xl font-black text-white leading-tight">
              Compete.<br />Conquer.<br /><span className="text-indigo-400">Claim Glory.</span>
            </h2>
            <p className="text-gray-400 text-base leading-relaxed max-w-sm">
              India's premier Free Fire MAX tournament platform. Register your team, battle for prize pools, and rise through the ranks.
            </p>
          </div>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { v: '500+', l: 'Tournaments' },
              { v: '12K+', l: 'Players' },
              { v: '₹5L+', l: 'Prize Pool' },
            ].map(s => (
              <div key={s.l} className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-white">{s.v}</p>
                <p className="text-gray-500 text-xs font-bold mt-0.5">{s.l}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-gray-700 text-xs">© 2026 Satyam Esports. All rights reserved.</p>
      </div>

      {/* Right: Login form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 lg:pt-44 pt-40">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 mb-10">
            <div className="w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-base">S</span>
            </div>
            <div className="flex items-baseline gap-2 text-white font-black text-lg tracking-tight">
              <span>Satyam</span>
              <span>Esports</span>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-black text-white mb-2">Welcome back</h1>
            <p className="text-gray-400 text-sm">Sign in to access your dashboard and tournaments.</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-[#0d0d14] border border-white/[0.08] rounded-xl p-1 mb-6">
            {[{ key: 'email', label: 'Password' }, { key: 'otp', label: 'Email OTP' }].map(t => (
              <button key={t.key} onClick={() => { setTab(t.key); setError(''); setOtpStep(false); setOtp(''); }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
                  tab === t.key ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'text-gray-500 hover:text-gray-300'
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Error / Info */}
          {error && (
            <div className="flex items-start gap-3 bg-red-950/50 border border-red-500/30 rounded-xl px-4 py-3 mb-5">
              <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
              <p className="text-red-300 text-sm font-medium">{error}</p>
            </div>
          )}
          {info && (
            <div className="flex items-start gap-3 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-4 py-3 mb-5">
              <svg className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
              <p className="text-emerald-300 text-sm font-medium">{info}</p>
            </div>
          )}

          {/* Email form */}
          {tab === 'email' && (
            <form onSubmit={handleEmailLogin} className="space-y-5">
              <InputField id="email" label="Email address" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
              <InputField id="password" label="Password" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required
                rightElement={
                  <button type="button" onClick={() => setShowPw(!showPw)} className="text-gray-500 hover:text-gray-300 transition-colors">
                    <EyeIcon open={showPw} />
                  </button>
                }
              >
                <div className="flex justify-end mt-1">
                  <Link to="/forgot-password" className="text-indigo-400 text-xs font-semibold hover:text-indigo-300 transition-colors">Forgot password?</Link>
                </div>
              </InputField>

              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 text-sm mt-2">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" /><path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" className="opacity-75" strokeLinecap="round" /></svg>
                    Signing in...
                  </span>
                ) : 'Sign In'}
              </button>
            </form>
          )}

          {/* Email OTP — Step 1 */}
          {tab === 'otp' && !otpStep && (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-300">Email address</label>
                <div className="flex gap-2">
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 px-4 py-3.5 bg-[#0d0d14] border border-white/10 rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
                </div>
                <p className="text-gray-500 text-xs">An OTP will be sent to this email for verification.</p>
              </div>
              <button type="submit" disabled={loading || !email}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/40 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all text-sm">
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          )}

          {/* Email OTP — Step 2 */}
          {tab === 'otp' && otpStep && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="bg-indigo-950/40 border border-indigo-500/20 rounded-xl px-4 py-3 text-sm text-indigo-300 font-medium overflow-hidden text-ellipsis whitespace-nowrap">
                OTP sent to {email}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-300">Enter 6-digit OTP</label>
                <input type="text" required maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g,'').slice(0,6))}
                  placeholder="• • • • • •"
                  className="w-full px-4 py-4 bg-[#0d0d14] border border-white/10 rounded-xl text-white font-black text-2xl text-center tracking-[0.5em] placeholder-gray-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setOtpStep(false); setOtp(''); setError(''); }}
                  className="flex-1 py-3.5 bg-white/[0.04] border border-white/10 text-gray-300 font-bold rounded-xl hover:bg-white/[0.08] transition-all text-sm">
                  Change Email
                </button>
                <button type="submit" disabled={loading || otp.length < 6}
                  className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-600/40 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all text-sm">
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
              </div>
              <p className="text-center text-gray-500 text-sm">
                Didn't receive? <button type="button" onClick={handleSendOtp} className="text-indigo-400 font-semibold hover:text-indigo-300">Resend OTP</button>
              </p>
            </form>
          )}

          {/* Footer link */}
          <p className="mt-8 text-center text-gray-500 text-sm">
            Don't have an account?{' '}
            <Link to="/register" className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
