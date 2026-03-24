import { useState, useEffect } from 'react';
import { queueAPI, adminAPI } from '../utils/api';

export default function StatusPage() {
  const [form, setForm] = useState({ queue_number: '', department_id: '' });
  const [status, setStatus] = useState(null);
  const [departments, setDepts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!status || status.patient?.status === 'completed') return;
    const interval = setInterval(async () => {
      try {
        const res = await queueAPI.getStatus(form.queue_number, form.department_id);
        setStatus(res.data);
      } catch (e) {}
    }, 5000);
    return () => clearInterval(interval);
  }, [status, form.queue_number, form.department_id]);

  const handleCheck = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await queueAPI.getStatus(form.queue_number, form.department_id);
      setStatus(res.data);
    } catch {
      setError('Queue number not found. Please check and try again.');
    }
    setLoading(false);
  };

  const statusColors = { waiting: '#f59e0b', current: '#10b981', completed: '#64748b' };
  const statusLabels = { waiting: '⏳ Waiting', current: '🔔 Being Called Now!', completed: '✅ Completed' };

  return (
    <div style={{ background: 'var(--gray-50)', minHeight: '100vh', padding: '48px 24px' }}>
      <div className="container-sm">
        <div style={{ marginBottom: 28 }}>
          <h1 className="section-title">Check Your Status</h1>
          <p className="section-subtitle">Enter your queue number to see your live position</p>
        </div>

        <div className="card animate-in" style={{ padding: 32, marginBottom: 24 }}>
          <form onSubmit={handleCheck}>
            <div className="form-group">
              <label className="form-label">Queue Number</label>
              <input className="form-input" type="number" placeholder="e.g. 42"
                style={{ fontSize: 28, textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 700 }}
                value={form.queue_number} onChange={e => setForm({ ...form, queue_number: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-select" value={form.department_id}
                onChange={e => setForm({ ...form, department_id: e.target.value })}>
                <option value="">Select Department</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            {error && <div style={{ background: 'var(--red-light)', color: 'var(--red)', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14 }}>⚠️ {error}</div>}
            <button className="btn btn-teal btn-lg" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Checking...' : '🔍 Check My Status'}
            </button>
          </form>
        </div>

        {status && (
          <div className="card animate-in" style={{ padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: 12, color: 'var(--gray-500)', fontWeight: 600, textTransform: 'uppercase' }}>Patient</p>
                <p style={{ fontSize: 20, fontWeight: 700, color: 'var(--navy)' }}>{status.patient.patient_name}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: 12, color: 'var(--gray-500)', fontWeight: 600, textTransform: 'uppercase' }}>Queue #</p>
                <div className="queue-number-display" style={{ fontSize: 44 }}>#{status.patient.queue_number}</div>
              </div>
            </div>
            <div style={{ background: statusColors[status.patient.status] + '20', border: `2px solid ${statusColors[status.patient.status]}`, borderRadius: 12, padding: 16, textAlign: 'center', marginBottom: 20 }}>
              <span style={{ color: statusColors[status.patient.status], fontWeight: 700, fontSize: 18 }}>
                {statusLabels[status.patient.status] || status.patient.status}
              </span>
            </div>
            {status.patient.status === 'waiting' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ background: 'var(--teal-pale)', borderRadius: 12, padding: 20, textAlign: 'center' }}>
                  <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--teal)', fontFamily: 'var(--font-display)' }}>{status.position}</div>
                  <div style={{ fontSize: 12, color: 'var(--gray-600)', fontWeight: 600 }}>AHEAD IN QUEUE</div>
                </div>
                <div style={{ background: 'var(--amber-light)', borderRadius: 12, padding: 20, textAlign: 'center' }}>
                  <div style={{ fontSize: 36, fontWeight: 700, color: '#92400e', fontFamily: 'var(--font-display)' }}>~{status.estimated_wait}</div>
                  <div style={{ fontSize: 12, color: '#92400e', fontWeight: 600 }}>MIN WAIT</div>
                </div>
              </div>
            )}
            <p style={{ marginTop: 14, fontSize: 12, color: 'var(--gray-400)', textAlign: 'center' }}>🔄 Auto-refreshes every 5 seconds</p>
          </div>
        )}
      </div>
    </div>
  );
}
