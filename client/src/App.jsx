// frontend/src/App.jsx
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './Components/ProtectedRoute';
import Navbar from './Components/Navbar';
import Footer from './Components/Footer';
import Home from './Pages/Home';
import Login from './Pages/Login';
import Register from './Pages/Register';
import ForgotPassword from './Pages/ForgotPassword';
import ResetPassword from './Pages/ResetPassword';
import Dashboard from './Pages/Dashboard';
import Teams from './Pages/Teams';
import TeamDetails from './Pages/TeamDetails';
import Tournaments from './Pages/Tournaments';
import TournamentDetails from './Pages/TournamentDetails';
import LiveMatches from './Pages/LiveMatches';
import Leaderboard from './Pages/Leaderboard';
import Certificates from './Pages/Certificates';
import Maintenance from './Pages/Maintenance';
import Support from './Pages/Support';

function App() {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [siteName, setSiteName] = useState('Satyam Esports');
  const [settingsChecked, setSettingsChecked] = useState(false);

  useEffect(() => {
    // Check maintenance mode from public API on every load
    fetch('/api/settings/public')
      .then(r => r.json())
      .then(data => {
        setMaintenanceMode(data.maintenanceMode || false);
        setSiteName(data.siteName || 'Satyam Esports');
      })
      .catch(() => {})
      .finally(() => setSettingsChecked(true));
  }, []);

  // Don't render anything until we know the maintenance state
  if (!settingsChecked) {
    return (
      <div className="min-h-screen bg-[#07080c] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // If maintenance mode is active, block the entire client site
  if (maintenanceMode) {
    return <Maintenance siteName={siteName} />;
  }

  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen bg-[#070709] font-inter text-white selection:bg-indigo-500/30">
          <Navbar />
          <div className="flex-grow w-full relative flex flex-col">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              {/* Teams — view only, creation is admin-controlled */}
              <Route path="/teams" element={<Teams />} />
              <Route path="/teams/:id" element={<TeamDetails />} />
              {/* Tournaments */}
              <Route path="/tournaments" element={<Tournaments />} />
              <Route path="/tournaments/:id" element={<TournamentDetails />} />
              {/* Matches — admin creates, users view results */}
              <Route path="/matches/live" element={<LiveMatches />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/certificates" element={<Certificates />} />
              <Route path="/support" element={<Support />} />
            </Routes>
          </div>
          <Footer />
          {/* Floating Support Button */}
          <a
            href="/support"
            title="Contact Support"
            className="fixed bottom-8 right-8 z-50 w-14 h-14 bg-indigo-600 hover:bg-indigo-500 rounded-full shadow-[0_0_30px_rgba(99,102,241,0.5)] flex items-center justify-center transition-all hover:scale-110 hover:shadow-[0_0_40px_rgba(99,102,241,0.7)] group"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <span className="absolute right-16 bg-[#0f1117] border border-white/10 text-white text-xs font-black px-3 py-1.5 rounded-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
              Need Help?
            </span>
          </a>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;