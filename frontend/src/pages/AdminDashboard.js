import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshInterval, setRefreshInterval] = useState(5000);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval]);

  const fetchData = async () => {
    try {
      const [statsRes, queueRes] = await Promise.all([
        axios.get(`${API_URL}/api/queue/stats`),
        axios.get(`${API_URL}/api/admin/queue`)
      ]);
      setStats(statsRes.data);
      setQueue(queueRes.data);
      setError('');
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const callNextPatient = async (departmentId) => {
    try {
      await axios.post(`${API_URL}/api/queue/next`, { department_id: departmentId });
      fetchData();
    } catch (err) {
      setError('Failed to call next patient');
    }
  };

  const completePatient = async (patientId) => {
    try {
      await axios.put(`${API_URL}/api/queue/complete/${patientId}`, {});
      fetchData();
    } catch (err) {
      setError('Failed to complete patient');
    }
  };

  if (loading) {
    return <div className="loading"><h2>Loading Dashboard...</h2></div>;
  }

  return (
    <div className="container" style={{ marginTop: '1rem' }}>
      <h1 style={{ marginTop: 0 }}>Admin Dashboard</h1>

      {error && <div className="error-message">{error}</div>}

      {stats && (
        <div className="dashboard-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.waiting || 0}</div>
            <div className="stat-label">Waiting</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.serving || 0}</div>
            <div className="stat-label">Serving</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.completed || 0}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">
              {stats.avg_time ? Math.round(stats.avg_time) : 0}
            </div>
            <div className="stat-label">Avg Wait (min)</div>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ color: '#2c3e50', margin: 0 }}>Current Queue</h2>
          <button 
            className="button" 
            onClick={fetchData}
            style={{ margin: 0 }}
          >
            🔄 Refresh
          </button>
        </div>

        {queue.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#7f8c8d' }}>No patients in queue</p>
        ) : (
          <div className="queue-list">
            {queue.map((patient, index) => (
              <div key={patient.id} className="queue-item">
                <div className="queue-info">
                  <div className="queue-number-small">#{patient.queue_number}</div>
                  <p className="queue-name"><strong>{patient.patient_name}</strong></p>
                  <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: '#7f8c8d' }}>
                    Status: <span className={`status-badge ${patient.status}`}>{patient.status.toUpperCase()}</span>
                  </p>
                </div>
                <div>
                  {patient.status === 'waiting' && (
                    <button 
                      className="button" 
                      onClick={() => callNextPatient(patient.department_id)}
                      style={{ margin: 0, padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                    >
                      Call
                    </button>
                  )}
                  {patient.status === 'serving' && (
                    <button 
                      className="button secondary" 
                      onClick={() => completePatient(patient.id)}
                      style={{ margin: 0, padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.9rem', color: '#7f8c8d' }}>
          <label>
            Auto-refresh every 
            <select 
              value={refreshInterval} 
              onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
              style={{ margin: '0 0.5rem', padding: '0.25rem' }}
            >
              <option value={3000}>3s</option>
              <option value={5000}>5s</option>
              <option value={10000}>10s</option>
              <option value={30000}>30s</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
