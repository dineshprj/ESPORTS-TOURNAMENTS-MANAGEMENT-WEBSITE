import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus('');

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      
      if (response.ok) {
        // For development purpose, we show the link. In prod, this would just say email sent.
        setStatus({ type: 'success', msg: `Check your email (or for testing copy this token): ${data.resetToken}` });
      } else {
        setStatus({ type: 'error', msg: data.message || 'Error processing request' });
      }
    } catch (err) {
      setStatus({ type: 'error', msg: 'Network error occurred' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center p-4 pt-32 relative overflow-hidden font-inter text-white">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[600px] opacity-20 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-indigo-600 rounded-full mix-blend-screen filter blur-[100px] animate-pulse"></div>
      </div>

      <div className="bg-white/5 backdrop-blur-2xl border border-white/10 p-10 rounded-3xl w-full max-w-md shadow-2xl relative z-10 transition-transform hover:-translate-y-1 duration-500">
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center space-x-2 mb-8">
            <div className="text-3xl font-black bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent transform hover:scale-105 transition-transform flex items-baseline gap-2">
              <span>Satyam</span>
              <span>Esports</span>
            </div>
          </Link>
          <h2 className="text-3xl font-bold text-white mb-2">Account Recovery</h2>
          <p className="text-gray-400 text-sm">Enter your registered email and we'll send a secure reset link.</p>
        </div>

        {status && (
          <div className={`mb-8 p-4 font-bold rounded-xl ${status.type === 'error' ? 'bg-red-500/10 border-l-4 border-red-500 text-red-500' : 'bg-green-500/10 border-l-4 border-green-500 text-green-500 break-all'}`}>
            {status.msg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-gray-400 text-sm font-bold uppercase tracking-wider mb-2">Email</label>
            <input
              id="email"
              type="email"
              required
              className="w-full bg-black/40 border border-white/10 rounded-xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-inner text-white placeholder-gray-600 font-medium"
              placeholder="support@satyamesports.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-4 rounded-xl text-white font-bold text-lg transition-all shadow-lg ${
              loading ? 'bg-indigo-600 opacity-70 cursor-wait' : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 hover:-translate-y-1'
            }`}
          >
            {loading ? 'Processing...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="mt-8 text-center text-gray-400 font-medium">
          Remembered your password?{' '}
          <Link to="/login" className="text-white hover:text-indigo-400 font-bold transition-colors">
            Return to Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
