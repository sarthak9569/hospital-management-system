import { useState, useEffect } from 'react';
import { queueAPI, adminAPI } from '../utils/api';

export default function KioskPage() {
  const [step, setStep] = useState('home');
  const [name, setName] = useState('');
  const [deptId, setDeptId] = useState('');
  const [departments, setDepts] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentQueue, setCurrentQueue] = useState([]);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(()=>{});
    const clock = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    const fetch = async () => { try { const r = await queueAPI.getQueue(); setCurrentQueue(r.data.queue?.filter(q=>q.status==='current')||[]); } catch(e){} };
    fetch(); const i = setInterval(fetch, 5000); return () => clearInterval(i);
  }, []);

  const handleJoin = async () => {
    if (!name.trim() || !deptId) return;
    setLoading(true);
    try {
      const res = await queueAPI.join({ patient_name: name, department_id: deptId, source: 'kiosk' });
      setResult(res.data); setStep('success');
      setTimeout(() => { setStep('home'); setName(''); setDeptId(''); setResult(null); }, 15000);
    } catch(e) {}
    setLoading(false);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', background: 'linear-gradient(160deg, #0f2744 0%, #1a3a5c 50%, #0c4a47 100%)', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'var(--font-body)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ background: 'var(--teal)', borderRadius: 14, width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>🏥</div>
          <div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 22 }}>Government District Hospital</div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>Virtual Queue · Kiosk Terminal</div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: 'white', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 300 }}>{time.toLocaleTimeString()}</div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>{time.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</div>
        </div>
      </div>

      {currentQueue.length > 0 && (
        <div style={{ background: 'var(--teal)', padding: '12px 40px', display: 'flex', gap: 24, alignItems: 'center' }}>
          <span style={{ color: 'white', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 }}>🔔 NOW SERVING:</span>
          {currentQueue.map(p => <span key={p.id} style={{ color: 'white', fontWeight: 600 }}>#{p.queue_number} — {p.patient_name} ({p.department_name})</span>)}
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        {step === 'home' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 80, marginBottom: 24 }}>👆</div>
            <h1 style={{ color: 'white', fontFamily: 'var(--font-display)', fontSize: 52, fontWeight: 300, marginBottom: 12 }}>Touch to <em>Get Token</em></h1>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 20, marginBottom: 48 }}>Join the queue without waiting in line</p>
            <button onClick={() => setStep('form')}
              style={{ background: 'var(--teal)', color: 'white', border: 'none', borderRadius: 20, padding: '24px 64px', fontSize: 22, fontWeight: 700, cursor: 'pointer', boxShadow: '0 8px 32px rgba(14,165,160,0.4)', fontFamily: 'var(--font-body)' }}>
              🎟️ Get Queue Token
            </button>
          </div>
        )}

        {step === 'form' && (
          <div style={{ background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(12px)', borderRadius: 24, padding: 48, width: '100%', maxWidth: 600, border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ color: 'white', fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 600, marginBottom: 32, textAlign: 'center' }}>Enter Your Details</h2>
            <div style={{ marginBottom: 24 }}>
              <label style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600, fontSize: 16, display: 'block', marginBottom: 10 }}>Your Name</label>
              <input value={name} onChange={e => setName(e.target.value)} autoFocus
                style={{ width: '100%', padding: '18px 20px', borderRadius: 12, border: '2px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: 'white', fontSize: 22, outline: 'none', fontFamily: 'var(--font-body)' }}
                placeholder="Type your name..." />
            </div>
            <div style={{ marginBottom: 32 }}>
              <label style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600, fontSize: 16, display: 'block', marginBottom: 10 }}>Department</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {departments.map(d => (
                  <button key={d.id} onClick={() => setDeptId(String(d.id))}
                    style={{ padding: 16, borderRadius: 12, border: `2px solid ${deptId===String(d.id)?'var(--teal)':'rgba(255,255,255,0.15)'}`, background: deptId===String(d.id)?'rgba(14,165,160,0.25)':'rgba(255,255,255,0.05)', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 14, transition: 'all 0.15s', fontFamily: 'var(--font-body)' }}>
                    {d.name}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              <button onClick={() => { setStep('home'); setName(''); setDeptId(''); }}
                style={{ flex: 1, padding: 18, borderRadius: 12, border: '2px solid rgba(255,255,255,0.2)', background: 'transparent', color: 'white', fontSize: 18, cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-body)' }}>← Back</button>
              <button onClick={handleJoin} disabled={!name.trim() || !deptId || loading}
                style={{ flex: 2, padding: 18, borderRadius: 12, border: 'none', background: name&&deptId?'var(--teal)':'rgba(255,255,255,0.15)', color: 'white', fontSize: 18, cursor: 'pointer', fontWeight: 700, fontFamily: 'var(--font-body)' }}>
                {loading ? '⏳ Processing...' : '🎟️ Get Token →'}
              </button>
            </div>
          </div>
        )}

        {step === 'success' && result && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 120, height: 120, background: 'var(--green-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, margin: '0 auto 32px' }}>✅</div>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 18, marginBottom: 8 }}>Token issued for</p>
            <h2 style={{ color: 'white', fontSize: 36, fontWeight: 700, marginBottom: 24 }}>{result.patient_name}</h2>
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: '32px 64px', display: 'inline-block', marginBottom: 32 }}>
              <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 2 }}>QUEUE NUMBER</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 96, color: 'white', fontWeight: 700, lineHeight: 1 }}>#{result.queue_number}</div>
            </div>
            <div style={{ display: 'flex', gap: 24, justifyContent: 'center', marginBottom: 32 }}>
              <div style={{ background: 'rgba(14,165,160,0.2)', borderRadius: 16, padding: '16px 32px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, color: 'var(--teal-light)', fontWeight: 700 }}>{result.position}</div>
                <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>People Ahead</div>
              </div>
              <div style={{ background: 'rgba(245,158,11,0.2)', borderRadius: 16, padding: '16px 32px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, color: '#fbbf24', fontWeight: 700 }}>{result.estimated_wait} min</div>
                <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>Est. Wait</div>
              </div>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 16 }}>Please be seated in the waiting area · Auto-closing in 15 seconds</p>
          </div>
        )}
      </div>
    </div>
  );
}
