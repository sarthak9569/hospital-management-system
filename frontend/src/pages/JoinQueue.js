import React, { useState } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function JoinQueue({ onBack }) {
  const [formData, setFormData] = useState({
    patient_name: '',
    phone: '',
    department_id: '1'
  });
  const [queueInfo, setQueueInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!formData.patient_name.trim()) {
      setError('Please enter your name');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/api/queue/join`, formData);
      setQueueInfo(response.data);
      setFormData({ patient_name: '', phone: '', department_id: '1' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join queue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2 style={{ color: '#2c3e50', marginTop: 0 }}>Join Queue</h2>

        {error && <div className="error-message">{error}</div>}

        {queueInfo ? (
          <div style={{ textAlign: 'center' }}>
            <div className="success-message">✓ Successfully joined the queue!</div>
            <div className="status-card">
              <p style={{ margin: 0, color: '#7f8c8d' }}>Your Queue Number</p>
              <div className="queue-number">{queueInfo.queue_number}</div>
              <p style={{ margin: '0.5rem 0', color: '#2c3e50' }}>
                Position in Queue: <strong>{queueInfo.position + 1}</strong>
              </p>
              <p style={{ margin: '0.5rem 0', color: '#2c3e50' }}>
                Estimated Wait: <strong>{queueInfo.estimated_wait} minutes</strong>
              </p>
              <p style={{ fontSize: '0.9rem', color: '#7f8c8d', marginTop: '1rem' }}>
                Patient ID: {queueInfo.id}
              </p>
              <button 
                className="button" 
                onClick={() => setQueueInfo(null)}
                style={{ marginTop: '1rem' }}
              >
                Join Another Queue
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="patient_name">Your Name *</label>
              <input
                type="text"
                id="patient_name"
                name="patient_name"
                value={formData.patient_name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="input-group">
              <label htmlFor="department_id">Department</label>
              <select
                id="department_id"
                name="department_id"
                value={formData.department_id}
                onChange={handleInputChange}
              >
                <option value="1">General Consultation</option>
                <option value="2">Emergency</option>
                <option value="3">Cardiology</option>
                <option value="4">Orthopedics</option>
              </select>
            </div>

            <button 
              type="submit" 
              className="button"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'Joining...' : 'Join Queue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default JoinQueue;
