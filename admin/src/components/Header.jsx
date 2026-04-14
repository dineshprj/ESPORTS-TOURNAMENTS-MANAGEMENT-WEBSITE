import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BellIcon, UserCircleIcon } from '@heroicons/react/24/outline';

const Header = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('adminUser'));

  return (
    <header className="bg-white/5 backdrop-blur-md border-b border-white/10 px-6 py-4 relative z-10">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">
          Welcome back, {user?.name || 'Admin'}
        </h1>
        
        <div className="flex items-center space-x-4">
          <button className="relative p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors">
            <BellIcon className="w-6 h-6" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>
          
          <button 
            onClick={() => navigate('/settings')}
            className="flex items-center space-x-3 hover:bg-white/10 p-2 rounded-xl transition-colors"
          >
            <div className="w-9 h-9 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-white font-bold">
                {user?.name?.charAt(0) || 'A'}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-white text-sm font-semibold">{user?.name || 'Admin'}</p>
              <p className="text-xs text-gray-400">Administrator</p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;