import React from 'react';

const StatusBadge = ({ status }) => {
  const getStatusStyles = () => {
    switch (status?.toLowerCase()) {
      case 'active':
      case 'live':
      case 'completed':
        return 'bg-green-500/20 text-green-400';
      case 'pending':
      case 'upcoming':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'inactive':
      case 'cancelled':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyles()}`}>
      {status}
    </span>
  );
};

export default StatusBadge;