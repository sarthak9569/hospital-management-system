import { useState, useEffect, useCallback } from 'react';
import { queueAPI, adminAPI } from '../utils/api';

export default function DoctorDashboard() {
  const [selectedDept, setSelectedDept] = useState('');
  const [queue, setQueue] = useState([]);
  const [departments, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  const fetchQueue = useCallback(async () => {
    try {
      const res = await queueAPI.getQueue(selectedDept);
      setQueue(res.data.queue || []);
    } catch (e) {} finally { setLoading(false); }
  }, [selectedDept]);

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchQueue();
    const i = setInterval(fetchQueue, 5000);
    return () => clearInterval(i);
  }, [fetchQueue]);

  const handleComplete = async (id, name) => {
    setCompleting(id);
    try {
      const res = await queueAPI.complete(id);
      const next = res.data.next_patient;
      showToast(next ? `✅ ${name} done. Now calling: ${next.patient_name} (#${next.queue_number})` : `✅ ${name} done. Queue is empty!`);
      fetchQueue();
    } catch { showToast('Error completing patient'); }
    setCompleting(null);
  };

  const currentPatient = queue.find(q => q.status === 'current');
  const waitingPatients = queue.filter(q => q.status === 'waiting');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--gray-50)', padding: '32px 24px' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <div>
            <h1 className="section-title">👨‍⚕️ Doctor Dashboard</h1>
            <p className="section-subtitle">Manage your patient queue · Auto-refreshes every 5s</p>
          </div>
          <select className="form-select" style={{ width: 220 }} value={selectedDept} onChange={e => setSelectedDept(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>

        <div className="card animate-in" style={{ padding: 32, marginBottom: 24, background: 'linear-gradient(135deg, var(--navy) 0%, var(--navy-light) 100%)', border: 'none' }}>
          <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', opacity: 0.6, color: 'white', marginBottom: 10, letterSpacing: 2 }}>NOW SERVING</p>
          {currentPatient ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 52, fontFamily: 'var(--font-display)', fontWeight: 700, lineHeight: 1, color: 'white' }}>#{currentPatient.queue_number}</div>
                <div style={{ fontSize: 22, fontWeight: 600, color: 'white', marginTop: 4 }}>{currentPatient.patient_name}</div>
                <div style={{ opacity: 0.6, fontSize: 14, marginTop: 4, color: 'white' }}>{currentPatient.department_name} · {currentPatient.phone || 'No phone'} · via {currentPatient.source}</div>
              </div>
              <button className="btn btn-teal btn-lg" disabled={completing === currentPatient.id}
                onClick={() => handleComplete(currentPatient.id, currentPatient.patient_name)}>
                {completing === currentPatient.id ? 'Processing...' : '✓ Mark Complete'}
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '12px 0', opacity: 0.7 }}>
              <div style={{ fontSize: 36, marginBottom: 8, color: 'white' }}>😴</div>
              <p style={{ fontSize: 16, color: 'white' }}>No patient currently being served</p>
              {waitingPatients.length > 0 && (
                <button className="btn btn-teal" style={{ marginTop: 14 }}
                  onClick={async () => { await queueAPI.callNext(selectedDept); fetchQueue(); }}>
                  📣 Call Next Patient
                </button>
              )}
            </div>
          )}
        </div>

        <div className="card animate-in delay-1">
          <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontWeight: 700, color: 'var(--navy)' }}>Waiting ({waitingPatients.length})</h3>
            {waitingPatients.length > 0 && !currentPatient && (
              <button className="btn btn-teal btn-sm" onClick={async () => { await queueAPI.callNext(selectedDept); fetchQueue(); }}>📣 Call Next</button>
            )}
          </div>
          {loading ? <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
            : waitingPatients.length === 0 ? <div style={{ padding: 48, textAlign: 'center', color: 'var(--gray-400)' }}><div style={{ fontSize: 36, marginBottom: 8 }}>🎉</div><p style={{ fontWeight: 600 }}>Queue is empty!</p></div>
            : (
              <table className="table">
                <thead><tr><th>#</th><th>Patient</th><th>Department</th><th>Phone</th><th>Wait</th><th>Source</th><th>Action</th></tr></thead>
                <tbody>
                  {waitingPatients.map((p, i) => (
                    <tr key={p.id}>
                      <td><strong style={{ color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: 18 }}>#{p.queue_number}</strong></td>
                      <td><span style={{ fontWeight: 600 }}>{p.patient_name}</span></td>
                      <td style={{ color: 'var(--gray-500)' }}>{p.department_name}</td>
                      <td style={{ color: 'var(--gray-500)' }}>{p.phone || '—'}</td>
                      <td><span className="badge badge-waiting">~{p.estimated_wait} min</span></td>
                      <td><span className="badge" style={{ background: 'var(--gray-100)', color: 'var(--gray-600)' }}>{p.source}</span></td>
                      <td>{i === 0 && !currentPatient && <button className="btn btn-teal btn-sm" disabled={completing === p.id} onClick={() => handleComplete(p.id, p.patient_name)}>Call</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      </div>
      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, background: 'var(--green)', color: 'white', padding: '14px 20px', borderRadius: 12, boxShadow: 'var(--shadow-lg)', fontWeight: 600, fontSize: 14, zIndex: 999, animation: 'slide-in 0.3s ease' }}>{toast}</div>}
    </div>
  );
}
