import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { settingsAPI } from '../services/api';


const EyeIcon = ({ open }) => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    {open ? (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    ) : (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    )}
  </svg>
);

const PasswordField = ({ id, label, value, onChange, placeholder, showPw, onToggle, hint }) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-sm font-semibold text-gray-300">{label}</label>
    <div className="relative">
      <input id={id} type={showPw ? 'text' : 'password'} required value={value} onChange={onChange} placeholder={placeholder}
        className="w-full px-4 py-3.5 pr-12 bg-[#0d0d14] border border-white/10 rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
      <button type="button" onClick={onToggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"><EyeIcon open={showPw} /></button>
    </div>
    {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
  </div>
);

const Register = () => {
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [formData, setFormData] = useState({ username: '', email: '', password: '', confirmPassword: '', phone: '', inGameName: '' });
  const [showPw, setShowPw]   = useState(false);
  const [showCPw, setShowCPw] = useState(false);
  const [otp, setOtp]         = useState('');
  const [error, setError]     = useState('');
  const [info, setInfo]       = useState('');
  const [loading, setLoading] = useState(false);
  const [pwStrength, setPwStrength] = useState(0); // 0-4

  const [isRegistrationClosed, setIsRegistrationClosed] = useState(false);

  const navigate = useNavigate();
  const { user, login } = useContext(AuthContext);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const { data } = await settingsAPI.getPublic();
        if (data && data.registrationOpen === false) {
           setIsRegistrationClosed(true);
        }
      } catch (err) { console.error('Settings check failed:', err); }
    };
    checkStatus();
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  const set = (key) => (e) => {
    const val = e.target.value;
    setFormData(f => ({ ...f, [key]: val }));
    if (key === 'password') {
      let score = 0;
      if (val.length >= 8) score++;
      if (/[A-Z]/.test(val)) score++;
      if (/[0-9]/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;
      setPwStrength(score);
    }
  };

  const strengthLabel = ['Weak', 'Fair', 'Good', 'Strong'][Math.min(pwStrength - 1, 3)] || '';
  const strengthColor = ['bg-red-500', 'bg-amber-500', 'bg-yellow-400', 'bg-emerald-500'][Math.min(pwStrength - 1, 3)] || 'bg-white/10';

  const validate = () => {
    if (formData.password !== formData.confirmPassword) { setError('Passwords do not match.'); return false; }
    if (formData.password.length < 6) { setError('Password must be at least 6 characters.'); return false; }
    if (formData.phone && !/^[0-9]{10}$/.test(formData.phone)) { setError('Enter a valid 10-digit mobile number.'); return false; }
    return true;
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const res  = await fetch('/api/auth/send-otp-register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: formData.email }) });
      const data = await res.json();
      if (res.ok) { setStep('otp'); setInfo('OTP sent to your email!'); }
      else setError(data.message || 'Failed to send OTP');
    } catch { setError('Server unreachable. Try again.'); }
    finally { setLoading(false); }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res  = await fetch('/api/auth/verify-otp-register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp, phone: formData.phone, username: formData.username, password: formData.password, inGameName: formData.inGameName })
      });
      const data = await res.json();
      if (res.ok) { login(data.user, data.token); navigate('/dashboard'); }
      else setError(data.message || 'Registration failed');
    } catch { setError('Server unreachable. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#08080f] flex font-inter">

      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-2/5 relative flex-col justify-between p-12 pt-44 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/40 via-[#08080f] to-indigo-900/20" />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 left-0 w-[350px] h-[350px] bg-indigo-600/10 rounded-full blur-[100px]" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#a855f7 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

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

        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-0.5 bg-purple-500" />
              <span className="text-purple-400 text-xs font-bold uppercase tracking-[0.2em]">Join the ranks</span>
            </div>
            <h2 className="text-4xl font-black text-white leading-tight">
              Your journey<br />starts <span className="text-purple-400">today</span>.
            </h2>
            <p className="text-gray-400 text-base leading-relaxed">
              Create your account and compete in official Free Fire MAX tournaments. Earn prizes, build your reputation.
            </p>
          </div>

          {/* Feature list */}
          <ul className="space-y-3">
            {[
              'Dynamic slot allocation for every tournament',
              'Real-time prize pool tracking',
              'Official match results & leaderboards',
              'Certificate of achievement for winners',
            ].map(feat => (
              <li key={feat} className="flex items-center gap-3 text-gray-300 text-sm">
                <div className="w-5 h-5 bg-purple-500/20 border border-purple-500/40 rounded-full flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-purple-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                </div>
                {feat}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-gray-700 text-xs">© 2026 Satyam Esports. All rights reserved.</p>
      </div>

      {/* Right: Register form */}
      <div className="w-full lg:w-3/5 flex items-start justify-center overflow-y-auto pt-44 pb-10 px-6 lg:px-16">
        <div className="w-full max-w-lg">

          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 mb-8">
            <div className="w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center"><span className="text-white font-black text-base">S</span></div>
            <div className="flex items-baseline gap-2 text-white font-black text-lg tracking-tight">
              <span>Satyam</span>
              <span>Esports</span>
            </div>
          </div>

          {isRegistrationClosed ? (
            /* ── Registration Closed State ── */
            <div className="bg-[#0f111a] border border-white/[0.08] rounded-[2.5rem] p-12 text-center shadow-2xl relative overflow-hidden group">
              {/* Background glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-indigo-600/10 rounded-full blur-[80px]" />
              
              <div className="relative z-10">
                <div className="w-20 h-20 bg-amber-500/10 border border-amber-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 text-4xl shadow-lg">
                  🔒
                </div>
                <h2 className="text-3xl font-black text-white mb-4 tracking-tight uppercase">Registration Locked</h2>
                <p className="text-gray-400 text-lg font-light leading-relaxed mb-10 max-w-sm mx-auto">
                  Our system is currently at maximum capacity or registration has been temporarily closed for maintenance.
                </p>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-10">
                  <p className="text-indigo-400 font-bold uppercase tracking-widest text-[10px] mb-2">Notice from HQ</p>
                  <p className="text-gray-300 text-sm italic">"The initialize sequence is currently locked. Status monitoring is active. Please check back later."</p>
                </div>
                <Link to="/" className="inline-flex items-center gap-3 px-10 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-gray-200 transition-all shadow-xl">
                  <span>← Return to base</span>
                </Link>
              </div>
            </div>
          ) : step === 'form' ? (
            <>
              <div className="mb-8">
                <h1 className="text-3xl font-black text-white mb-2">Create your account</h1>
                <p className="text-gray-400 text-sm">Fill in your details below. An OTP will verify your email address.</p>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-3 bg-red-950/50 border border-red-500/30 rounded-xl px-4 py-3 mb-6">
                  <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                  <p className="text-red-300 text-sm font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleSendOtp} className="space-y-5">

                {/* Section: Identity */}
                <div>
                  <p className="text-xs font-black text-gray-500 uppercase tracking-[0.15em] mb-3">Account Identity</p>
                  <div className="space-y-4 bg-[#0d0d14] border border-white/[0.08] rounded-2xl p-5">
                    <div className="space-y-1.5">
                      <label htmlFor="username" className="block text-sm font-semibold text-gray-300">Username <span className="text-indigo-400">*</span></label>
                      <input id="username" type="text" required minLength={3} value={formData.username} onChange={set('username')} placeholder="e.g. NAVI_CORE"
                        className="w-full px-4 py-3.5 bg-black/40 border border-white/[0.07] rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
                      <p className="text-xs text-gray-500">This is your public identity on the platform.</p>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="inGameName" className="block text-sm font-semibold text-gray-300">Free Fire MAX In-Game Name</label>
                      <input id="inGameName" type="text" value={formData.inGameName} onChange={set('inGameName')} placeholder="Your IGN (e.g. SHADOW_K1NG)"
                        className="w-full px-4 py-3.5 bg-black/40 border border-white/[0.07] rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
                      <p className="text-xs text-gray-500">Used to identify you in match results. You can update this later.</p>
                    </div>
                  </div>
                </div>

                {/* Section: Contact */}
                <div>
                  <p className="text-xs font-black text-gray-500 uppercase tracking-[0.15em] mb-3">Contact Details</p>
                  <div className="space-y-4 bg-[#0d0d14] border border-white/[0.08] rounded-2xl p-5">
                    <div className="space-y-1.5">
                      <label htmlFor="email" className="block text-sm font-semibold text-gray-300">Email address <span className="text-indigo-400">*</span></label>
                      <input id="email" type="email" required value={formData.email} onChange={set('email')} placeholder="you@example.com"
                        className="w-full px-4 py-3.5 bg-black/40 border border-white/[0.07] rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-sm font-semibold text-gray-300">Mobile number <span className="text-indigo-400">*</span></label>
                      <div className="flex gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-3.5 bg-black/40 border border-white/[0.07] rounded-xl text-gray-400 text-sm font-semibold shrink-0">
                          🇮🇳 <span>+91</span>
                        </div>
                        <input type="tel" pattern="[0-9]{10}" value={formData.phone} onChange={e => setFormData(f => ({ ...f, phone: e.target.value.replace(/\D/g,'').slice(0,10) }))} placeholder="9876543210"
                          className="flex-1 px-4 py-3.5 bg-black/40 border border-white/[0.07] rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
                      </div>
                      <p className="text-xs text-gray-500">Optional. Only used for match contact purposes.</p>
                    </div>
                  </div>
                </div>

                {/* Section: Security */}
                <div>
                  <p className="text-xs font-black text-gray-500 uppercase tracking-[0.15em] mb-3">Security</p>
                  <div className="space-y-4 bg-[#0d0d14] border border-white/[0.08] rounded-2xl p-5">
                    <PasswordField id="password" label={<>Password <span className="text-indigo-400">*</span></>} value={formData.password} onChange={set('password')} placeholder="Min. 6 characters" showPw={showPw} onToggle={() => setShowPw(!showPw)} />

                    {/* Strength indicator */}
                    {formData.password.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex gap-1.5">
                          {[1,2,3,4].map(i => (
                            <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${pwStrength >= i ? strengthColor : 'bg-white/10'}`} />
                          ))}
                        </div>
                        {strengthLabel && <p className={`text-xs font-semibold ${pwStrength <= 1 ? 'text-red-400' : pwStrength === 2 ? 'text-amber-400' : pwStrength === 3 ? 'text-yellow-400' : 'text-emerald-400'}`}>Password strength: {strengthLabel}</p>}
                      </div>
                    )}

                    {/* Confirm password */}
                    <div className="space-y-1.5">
                      <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-300">Confirm password <span className="text-indigo-400">*</span></label>
                      <div className="relative">
                        <input id="confirmPassword" type={showCPw ? 'text' : 'password'} required value={formData.confirmPassword} onChange={set('confirmPassword')} placeholder="Re-enter your password"
                          className={`w-full px-4 py-3.5 pr-12 bg-black/40 border rounded-xl text-white placeholder-gray-600 text-sm focus:outline-none transition-all ${
                            formData.confirmPassword && formData.password !== formData.confirmPassword
                              ? 'border-red-500/50 focus:border-red-500 focus:ring-1 focus:ring-red-500/30'
                              : formData.confirmPassword && formData.password === formData.confirmPassword
                              ? 'border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                              : 'border-white/[0.07] focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50'
                          }`}
                        />
                        <button type="button" onClick={() => setShowCPw(!showCPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"><EyeIcon open={showCPw} /></button>
                      </div>
                      {formData.confirmPassword && (
                        formData.password !== formData.confirmPassword
                          ? <p className="text-xs text-red-400 font-medium flex items-center gap-1"><span>✕</span> Passwords do not match</p>
                          : <p className="text-xs text-emerald-400 font-medium flex items-center gap-1"><span>✓</span> Passwords match</p>
                      )}
                    </div>

                    <p className="text-xs text-gray-500">Use 8+ characters with uppercase, numbers, and symbols for stronger security.</p>
                  </div>
                </div>

                {/* Terms note */}
                <p className="text-gray-500 text-xs text-center">
                  By creating an account you agree to our{' '}
                  <span className="text-indigo-400 cursor-pointer hover:underline">Terms of Service</span>
                  {' '}and{' '}
                  <span className="text-indigo-400 cursor-pointer hover:underline">Privacy Policy</span>.
                </p>

                <button type="submit" disabled={loading}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 text-sm">
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/><path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" className="opacity-75" strokeLinecap="round"/></svg>
                      Sending OTP...
                    </span>
                  ) : 'Continue — Send OTP →'}
                </button>
              </form>
            </>
          ) : (
            /* ── OTP Verification step ── */
            <>
              <div className="mb-8">
                <button onClick={() => { setStep('form'); setOtp(''); setError(''); }} className="flex items-center gap-2 text-gray-400 hover:text-white text-sm font-semibold mb-6 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                  Back to form
                </button>
                <h1 className="text-3xl font-black text-white mb-2">Verify your email</h1>
                <p className="text-gray-400 text-sm">We sent a 6-digit OTP to <span className="text-white font-bold">{formData.email}</span>.</p>
                <p className="text-indigo-400 text-xs font-semibold mt-1">📟 Dev mode: OTP is printed in the backend server console.</p>
              </div>

              {error && (
                <div className="flex items-start gap-3 bg-red-950/50 border border-red-500/30 rounded-xl px-4 py-3 mb-6">
                  <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                  <p className="text-red-300 text-sm font-medium">{error}</p>
                </div>
              )}
              {info && (
                <div className="flex items-start gap-3 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-4 py-3 mb-6">
                  <svg className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  <p className="text-emerald-300 text-sm font-medium">{info}</p>
                </div>
              )}

              <form onSubmit={handleVerify} className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-300">6-Digit OTP</label>
                  <input type="text" required maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g,'').slice(0,6))}
                    placeholder="• • • • • •"
                    className="w-full px-6 py-5 bg-[#0d0d14] border border-white/10 rounded-2xl text-white font-black text-3xl text-center tracking-[0.6em] placeholder-white/10 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all" />
                  {/* OTP progress dots */}
                  <div className="flex gap-2 justify-center mt-3">
                    {[0,1,2,3,4,5].map(i => (
                      <div key={i} className={`w-2 h-2 rounded-full transition-all ${otp.length > i ? 'bg-indigo-400 scale-125' : 'bg-white/10'}`} />
                    ))}
                  </div>
                </div>

                <button type="submit" disabled={loading || otp.length < 6}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/40 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all text-sm shadow-lg shadow-indigo-600/20">
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/><path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" className="opacity-75" strokeLinecap="round"/></svg>
                      Creating your account...
                    </span>
                  ) : 'Verify OTP & Create Account'}
                </button>

                <p className="text-center text-gray-500 text-sm">
                  Didn't receive the OTP?{' '}
                  <button type="button" onClick={handleSendOtp} className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">Resend</button>
                </p>
              </form>

              {/* Summary card */}
              <div className="mt-8 bg-[#0d0d14] border border-white/[0.07] rounded-2xl p-5 space-y-2">
                <p className="text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Account Summary</p>
                {[
                  { label: 'Username', value: formData.username },
                  { label: 'Email', value: formData.email },
                  { label: 'Phone', value: `+91 ${formData.phone}` },
                  ...(formData.inGameName ? [{ label: 'IGN', value: formData.inGameName }] : []),
                ].map(row => (
                  <div key={row.label} className="flex justify-between text-sm">
                    <span className="text-gray-500">{row.label}</span>
                    <span className="text-gray-200 font-semibold">{row.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          <p className="mt-8 text-center text-gray-500 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
