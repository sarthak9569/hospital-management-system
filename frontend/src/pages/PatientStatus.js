import React, { useState } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function PatientStatus({ onBack }) {
  const [patientId, setPatientId] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!patientId.trim()) {
      setError('Please enter your patient ID');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(`${API_URL}/api/queue/status`, {
        params: { id: patientId }
      });
      setStatus(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Patient not found');
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'waiting': return 'waiting';
      case 'serving': return 'serving';
      case 'completed': return 'completed';
      default: return 'waiting';
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2 style={{ color: '#2c3e50', marginTop: 0 }}>Check Your Status</h2>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="patientId">Patient ID</label>
            <input
              type="text"
              id="patientId"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="Enter the patient ID you received"
            />
          </div>

          <button 
            type="submit" 
            className="button"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        {status && (
          <div style={{ marginTop: '1rem' }}>
            <div className="status-card">
              <p style={{ margin: 0, color: '#7f8c8d' }}>Queue Number</p>
              <div className="queue-number">{status.queue_number}</div>

              <div className={`status-badge ${getStatusColor(status.status)}`}>
                {status.status.toUpperCase()}
              </div>

              <p style={{ margin: '1rem 0 0 0', color: '#2c3e50' }}>
                <strong>Position in Queue:</strong> {status.position + 1}
              </p>
              <p style={{ margin: '0.5rem 0', color: '#2c3e50' }}>
                <strong>Patient Name:</strong> {status.patient_name}
              </p>
              <p style={{ margin: '0.5rem 0', color: '#2c3e50' }}>
                <strong>Estimated Wait:</strong> {status.estimated_wait} minutes
              </p>
              <p style={{ margin: '0.5rem 0', color: '#2c3e50' }}>
                <strong>Time Joined:</strong> {new Date(status.created_at).toLocaleTimeString()}
              </p>

              <button 
                className="button" 
                onClick={() => setStatus(null)}
                style={{ marginTop: '1rem', width: '100%' }}
              >
                Check Another ID
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PatientStatus;
