import { useState, useEffect } from 'react';
import { adminAPI, queueAPI, qrAPI } from '../utils/api';

function useStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    const fetch = async () => { try { const r = await queueAPI.getStats(); setStats(r.data.stats); } catch(e){} };
    fetch(); const i = setInterval(fetch, 5000); return () => clearInterval(i);
  }, []);
  return stats;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepts] = useState([]);
  const [fullQueue, setFullQueue] = useState([]);
  const [newDoctor, setNewDoctor] = useState({ name: '', department_id: '' });
  const [qrCode, setQrCode] = useState('');
  const [qrDept, setQrDept] = useState('');
  const [toast, setToast] = useState('');
  const stats = useStats();

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const load = async () => {
    try {
      const [d, doc, q] = await Promise.all([adminAPI.getDepartments(), adminAPI.getDoctors(), adminAPI.getFullQueue()]);
      setDepts(d.data.departments || []); setDoctors(doc.data.doctors || []); setFullQueue(q.data.queue || []);
    } catch(e){}
  };

  useEffect(() => { load(); }, []);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    try { await adminAPI.addDoctor(newDoctor); setNewDoctor({ name: '', department_id: '' }); showToast('✅ Doctor added!'); load(); }
    catch { showToast('❌ Failed to add doctor'); }
  };

  const tabs = ['overview','doctors','queue','qr'];
  const tabLabels = { overview:'📊 Overview', doctors:'👨‍⚕️ Doctors', queue:'📋 Full Queue', qr:'📱 QR Codes' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--gray-50)', padding: '32px 24px' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <div><h1 className="section-title">⚙️ Admin Dashboard</h1><p className="section-subtitle">Manage hospital queue system</p></div>
          <button className="btn btn-danger btn-sm" onClick={async () => { if(window.confirm('Reset entire queue?')) { await queueAPI.reset(); showToast('🔄 Queue reset!'); load(); }}}>🔄 Reset Queue</button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 28, background: 'var(--white)', padding: 6, borderRadius: 12, boxShadow: 'var(--shadow)', width: 'fit-content' }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14, transition: 'all 0.2s', background: tab===t?'var(--navy)':'transparent', color: tab===t?'white':'var(--gray-600)', fontFamily: 'var(--font-body)' }}>
              {tabLabels[t]}
            </button>
          ))}
        </div>

        {tab === 'overview' && stats && (
          <div>
            <div className="grid-3" style={{ marginBottom: 28 }}>
              {[
                { label:'Waiting', value:stats.waiting, color:'#f59e0b', bg:'var(--amber-light)', icon:'⏳' },
                { label:'Being Served', value:stats.current, color:'#10b981', bg:'var(--green-light)', icon:'🔔' },
                { label:'Completed Today', value:stats.completed_today, color:'var(--navy)', bg:'var(--teal-pale)', icon:'✅' },
              ].map(s => (
                <div key={s.label} className="card" style={{ padding: 24, background: s.bg, border: 'none' }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>{s.icon}</div>
                  <div className="stat-number" style={{ color: s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 20 }}>By Department</h3>
              {stats.by_department.map(d => (
                <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <span style={{ fontWeight: 500 }}>{d.name}</span>
                  <span className="badge badge-waiting">{d.count} waiting</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'doctors' && (
          <div className="grid-2">
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 20 }}>Add Doctor</h3>
              <form onSubmit={handleAddDoctor}>
                <div className="form-group"><label className="form-label">Name</label><input className="form-input" placeholder="Dr. Full Name" value={newDoctor.name} onChange={e => setNewDoctor({...newDoctor, name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Department</label>
                  <select className="form-select" value={newDoctor.department_id} onChange={e => setNewDoctor({...newDoctor, department_id: e.target.value})}>
                    <option value="">Select</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <button className="btn btn-primary" style={{ width: '100%' }}>➕ Add Doctor</button>
              </form>
            </div>
            <div className="card" style={{ padding: 28 }}>
              <h3 style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 20 }}>Doctors ({doctors.length})</h3>
              {doctors.map(d => (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <div><div style={{ fontWeight: 600 }}>{d.name}</div><div style={{ fontSize: 13, color: 'var(--gray-500)' }}>{d.department_name}</div></div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select value={d.status} onChange={async e => { await adminAPI.updateDoctorStatus(d.id, e.target.value); load(); }}
                      style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--gray-200)', fontSize: 13, fontFamily: 'var(--font-body)' }}>
                      <option value="available">Available</option>
                      <option value="busy">Busy</option>
                      <option value="offline">Offline</option>
                    </select>
                    <button onClick={async () => { if(window.confirm('Delete?')) { await adminAPI.deleteDoctor(d.id); load(); }}}
                      style={{ background: 'var(--red-light)', color: 'var(--red)', border: 'none', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'queue' && (
          <div className="card">
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--gray-100)' }}>
              <h3 style={{ fontWeight: 700, color: 'var(--navy)' }}>All Patients Today ({fullQueue.length})</h3>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead><tr><th>#</th><th>Name</th><th>Department</th><th>Phone</th><th>Status</th><th>Source</th><th>Time</th></tr></thead>
                <tbody>
                  {fullQueue.map(p => (
                    <tr key={p.id}>
                      <td><strong style={{ fontFamily: 'var(--font-display)' }}>#{p.queue_number}</strong></td>
                      <td>{p.patient_name}</td>
                      <td style={{ color: 'var(--gray-500)', fontSize: 13 }}>{p.department_name}</td>
                      <td style={{ color: 'var(--gray-500)', fontSize: 13 }}>{p.phone || '—'}</td>
                      <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                      <td><span className="badge" style={{ background: 'var(--gray-100)', color: 'var(--gray-600)' }}>{p.source}</span></td>
                      <td style={{ fontSize: 13, color: 'var(--gray-400)' }}>{new Date(p.joined_at).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'qr' && (
          <div className="card" style={{ padding: 32, maxWidth: 460 }}>
            <h3 style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 20 }}>Generate QR Code</h3>
            <div className="form-group"><label className="form-label">Department</label>
              <select className="form-select" value={qrDept} onChange={e => setQrDept(e.target.value)}>
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" style={{ width: '100%', marginBottom: 24 }} onClick={async () => { const r = await qrAPI.generate(qrDept); setQrCode(r.data.qr); }}>📱 Generate QR</button>
            {qrCode && (
              <div style={{ textAlign: 'center' }}>
                <img src={qrCode} alt="QR" style={{ width: 200, height: 200, border: '4px solid var(--navy)', borderRadius: 12 }} />
                <p style={{ marginTop: 12, fontSize: 13, color: 'var(--gray-500)' }}>Scan to join queue</p>
                <a href={qrCode} download="hospital-qr.png" className="btn btn-sm" style={{ marginTop: 10, border: '2px solid var(--navy)', color: 'var(--navy)', display: 'inline-flex' }}>⬇️ Download</a>
              </div>
            )}
          </div>
        )}
      </div>
      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, background: 'var(--navy)', color: 'white', padding: '14px 20px', borderRadius: 12, fontWeight: 600, fontSize: 14, zIndex: 999 }}>{toast}</div>}
    </div>
  );
}
