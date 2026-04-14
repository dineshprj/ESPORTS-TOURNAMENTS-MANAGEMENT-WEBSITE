// frontend/src/components/TestConnection.jsx
import React, { useState, useEffect } from 'react';
import { testAPI } from '../services/api';

const TestConnection = () => {
  const [status, setStatus] = useState('Testing...');
  const [backendData, setBackendData] = useState(null);

  useEffect(() => {
    const testBackend = async () => {
      try {
        const response = await testAPI.ping();
        setBackendData(response.data);
        setStatus('✅ Connected to Backend');
      } catch (error) {
        setStatus('❌ Cannot connect to Backend');
        console.error('Connection error:', error);
      }
    };

    testBackend();
  }, []);

  return (
    <div className="p-4 bg-gray-800 rounded-lg">
      <h3 className="text-white font-bold mb-2">Backend Status:</h3>
      <p className={status.includes('✅') ? 'text-green-400' : 'text-red-400'}>
        {status}
      </p>
      {backendData && (
        <div className="mt-2 text-sm text-gray-400">
          <p>Message: {backendData.message}</p>
          <p>Time: {new Date(backendData.timestamp).toLocaleString()}</p>
        </div>
      )}
    </div>
  );
};

export default TestConnection;