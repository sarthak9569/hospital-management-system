import React from 'react';

function Home({ onNavigate }) {
  return (
    <div className="container">
      <div className="card" style={{ textAlign: 'center', marginTop: '2rem' }}>
        <h1 style={{ color: '#2c3e50', marginTop: 0 }}>CareQueue</h1>
        <h2 style={{ color: '#7f8c8d' }}>Hospital Virtual Queue System</h2>
        
        <div style={{ marginTop: '2rem' }}>
          <button 
            className="button" 
            onClick={() => onNavigate('join')}
            style={{ display: 'block', width: '100%', marginBottom: '1rem' }}
          >
            📋 Join Queue
          </button>
          
          <button 
            className="button secondary" 
            onClick={() => onNavigate('status')}
            style={{ display: 'block', width: '100%', marginBottom: '1rem' }}
          >
            📍 Check Status
          </button>
          
          <button 
            className="button secondary" 
            onClick={() => onNavigate('admin')}
            style={{ display: 'block', width: '100%' }}
          >
            🔧 Admin Panel
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#555' }}>
        <h3 style={{ color: '#2c3e50', marginTop: 0 }}>How it works:</h3>
        <ul style={{ textAlign: 'left' }}>
          <li>Click "Join Queue" to join a hospital queue</li>
          <li>Get your queue number and estimated wait time</li>
          <li>Use "Check Status" to track your progress</li>
          <li>Admins can monitor queue using the admin panel</li>
        </ul>
      </div>
    </div>
  );
}

export default Home;
