import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { queueAPI, adminAPI } from '../utils/api';

// ── Confetti ──────────────────────────────────────────────────────────────────
function Confetti() {
  const colors = ['#0ea5a0','#f59e0b','#10b981','#0f2744','#ef4444','#8b5cf6','#ec4899'];
  const pieces = Array.from({ length: 50 }, (_, i) => ({
    id: i, left: Math.random() * 100,
    color: colors[Math.floor(Math.random() * colors.length)],
    delay: Math.random() * 1, size: Math.random() * 9 + 5,
    duration: Math.random() * 1.2 + 1, rotate: Math.random() * 360,
  }));
  return (
    <>
      {pieces.map(p => (
        <div key={p.id} style={{
          position: 'fixed', left: `${p.left}vw`, top: '-20px',
          width: p.size, height: p.size, background: p.color,
          borderRadius: Math.random() > 0.5 ? '50%' : '2px',
          animationName: 'confetti-fall', animationDuration: `${p.duration}s`,
          animationDelay: `${p.delay}s`, animationFillMode: 'forwards',
          animationTimingFunction: 'ease-in', zIndex: 3000, pointerEvents: 'none',
          transform: `rotate(${p.rotate}deg)`,
        }} />
      ))}
    </>
  );
}

// ── Notification Toast ────────────────────────────────────────────────────────
function NotificationToast({ message, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 6000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{
      position: 'fixed', top: 20, right: 20, zIndex: 9999,
      background: 'linear-gradient(135deg, #0f2744, #1a3a5c)',
      color: 'white', borderRadius: 16, padding: '16px 20px',
      maxWidth: 340, boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
      animation: 'slide-in 0.4s ease', border: '1px solid rgba(14,165,160,0.4)',
      display: 'flex', gap: 12, alignItems: 'flex-start',
    }}>
      <div style={{ fontSize: 28, flexShrink: 0 }}>🔔</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Almost Your Turn!</div>
        <div style={{ fontSize: 13, opacity: 0.85, lineHeight: 1.5 }}>{message}</div>
      </div>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: 18, padding: 0, lineHeight: 1 }}>×</button>
    </div>
  );
}

// ── Success Modal ─────────────────────────────────────────────────────────────
function SuccessModal({ result, onClose, onAnother }) {
  const [showConfetti, setShowConfetti] = useState(true);
  useEffect(() => { const t = setTimeout(() => setShowConfetti(false), 2800); return () => clearTimeout(t); }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24, backdropFilter: 'blur(6px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      {showConfetti && <Confetti />}
      <div style={{ background: 'white', borderRadius: 28, padding: '40px 36px', maxWidth: 460, width: '100%', textAlign: 'center', animation: 'scale-in 0.5s cubic-bezier(0.34,1.56,0.64,1)', position: 'relative', zIndex: 1001 }}>

        <div style={{ width: 100, height: 100, borderRadius: '50%', background: 'linear-gradient(135deg, #10b981, #0ea5a0)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, margin: '0 auto 20px', boxShadow: '0 8px 32px rgba(16,185,129,0.4)', animation: 'scale-in 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.1s both' }}>✅</div>

        <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--teal)', textTransform: 'uppercase', letterSpacing: 3, marginBottom: 6 }}>Registration Successful!</div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 30, color: 'var(--navy)', marginBottom: 4 }}>Welcome, {result.patient_name}!</h2>
        <p style={{ color: 'var(--gray-500)', fontSize: 14, marginBottom: 28 }}>You are now in the queue. Please proceed to the waiting area.</p>

        {/* Big queue number */}
        <div style={{ background: 'linear-gradient(135deg, #0f2744 0%, #1a3a5c 100%)', borderRadius: 20, padding: '28px 24px', marginBottom: 20, animation: 'scale-in 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.2s both' }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 3, marginBottom: 6 }}>Your Queue Number</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 80, fontWeight: 700, color: 'white', lineHeight: 1 }}>#{result.queue_number}</div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 6 }}>{result.department_name || 'Your Department'}</div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          <div style={{ background: 'var(--teal-pale)', borderRadius: 14, padding: '16px 12px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, color: 'var(--teal)' }}>{result.position}</div>
            <div style={{ fontSize: 12, color: 'var(--gray-600)', fontWeight: 600 }}>People Ahead</div>
          </div>
          <div style={{ background: 'var(--amber-light)', borderRadius: 14, padding: '16px 12px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, color: '#92400e' }}>~{result.estimated_wait}</div>
            <div style={{ fontSize: 12, color: '#92400e', fontWeight: 600 }}>Min Wait</div>
          </div>
        </div>

        {/* Notification note */}
        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 12, padding: '12px 16px', marginBottom: 20, display: 'flex', gap: 10, alignItems: 'flex-start', textAlign: 'left' }}>
          <span style={{ fontSize: 18 }}>🔔</span>
          <div style={{ fontSize: 13, color: '#166534', lineHeight: 1.5 }}>
            <strong>You will be notified</strong> when you are within 5 patients of being called. Keep this page open!
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onAnother} style={{ flex: 1, padding: 14, borderRadius: 12, border: '2px solid var(--gray-200)', background: 'transparent', cursor: 'pointer', fontWeight: 600, fontSize: 14, color: 'var(--gray-600)', fontFamily: 'var(--font-body)' }}>Register Another</button>
          <button onClick={onClose} className="btn btn-teal" style={{ flex: 1, borderRadius: 12 }}>📋 Track Status →</button>
        </div>
      </div>
    </div>
  );
}

// ── QR Scanner Modal ──────────────────────────────────────────────────────────
function QRScannerModal({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const html5QrRef = useRef(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
    script.onload = () => startScanner();
    script.onerror = () => setError('Could not load QR scanner library.');
    document.head.appendChild(script);
    return () => {
      stopScanner();
      document.head.removeChild(script);
    };
  }, []);

  const startScanner = () => {
    if (!window.Html5Qrcode) return;
    setScanning(true);
    const scanner = new window.Html5Qrcode('qr-reader');
    html5QrRef.current = scanner;
    scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 250 } },
      (decodedText) => {
        stopScanner();
        onScan(decodedText);
      },
      () => {}
    ).catch(err => {
      setError('Camera access denied. Please allow camera permission and try again.');
      setScanning(false);
    });
  };

  const stopScanner = () => {
    if (html5QrRef.current) {
      html5QrRef.current.stop().catch(() => {});
      html5QrRef.current = null;
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 24 }}>
      <div style={{ background: 'white', borderRadius: 24, padding: 32, maxWidth: 400, width: '100%', textAlign: 'center' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--navy)', marginBottom: 8 }}>📷 Scan QR Code</h3>
        <p style={{ color: 'var(--gray-500)', fontSize: 14, marginBottom: 20 }}>Point your camera at the QR code placed outside the department</p>

        {error ? (
          <div style={{ background: 'var(--red-light)', color: 'var(--red)', padding: 16, borderRadius: 12, marginBottom: 20, fontSize: 14 }}>⚠️ {error}</div>
        ) : (
          <div id="qr-reader" ref={scannerRef} style={{ width: '100%', borderRadius: 12, overflow: 'hidden', marginBottom: 20, minHeight: 280, background: '#000' }} />
        )}

        {!scanning && !error && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <div className="spinner" />
          </div>
        )}

        <button onClick={() => { stopScanner(); onClose(); }} style={{ width: '100%', padding: 14, borderRadius: 12, border: '2px solid var(--gray-200)', background: 'transparent', cursor: 'pointer', fontWeight: 600, color: 'var(--gray-600)', fontFamily: 'var(--font-body)', fontSize: 15 }}>Cancel</button>
      </div>
    </div>
  );
}

// ── Notification Watcher ──────────────────────────────────────────────────────
function useQueueNotification(myQueueNumber, departmentId, enabled) {
  const [notification, setNotification] = useState(null);
  const [notified, setNotified] = useState(false);

  useEffect(() => {
    if (!enabled || !myQueueNumber || !departmentId || notified) return;

    const check = async () => {
      try {
        const res = await queueAPI.getQueue(departmentId);
        const queue = res.data.queue || [];
        const currentPatient = queue.find(q => q.status === 'current');
        if (!currentPatient) return;

        const currentNum = currentPatient.queue_number;
        const myNum = parseInt(myQueueNumber);
        const diff = myNum - currentNum;

        if (diff > 0 && diff <= 5) {
          setNotification(`Queue #${currentNum} is being served now. Only ${diff} patient${diff === 1 ? '' : 's'} before you (#${myNum}). Please be ready!`);
          setNotified(true);

          // Browser notification if permitted
          if (window.Notification?.permission === 'granted') {
            new window.Notification('CareQueue — Almost Your Turn!', {
              body: `Only ${diff} patient${diff === 1 ? '' : 's'} before you. Queue #${myNum}.`,
              icon: '/favicon.ico',
            });
          }
        }
      } catch (e) {}
    };

    const interval = setInterval(check, 8000);
    check();
    return () => clearInterval(interval);
  }, [myQueueNumber, departmentId, enabled, notified]);

  return { notification, clearNotification: () => setNotification(null) };
}

// ── Sample Patients ───────────────────────────────────────────────────────────
const SAMPLE_PATIENTS = [
  { name: 'Rajesh Kumar', phone: '9876543210' },
  { name: 'Priya Sharma', phone: '9123456789' },
  { name: 'Mohammed Ali', phone: '8765432109' },
  { name: 'Sunita Devi', phone: '7654321098' },
  { name: 'Amit Singh', phone: '9988776655' },
];

// ── Main Component ────────────────────────────────────────────────────────────
export default function JoinQueuePage() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ patient_name: '', phone: '', department_id: searchParams.get('dept') || '' });
  const [departments, setDepts] = useState([]);
  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sampleIdx, setSampleIdx] = useState(0);
  const [notifyEnabled, setNotifyEnabled] = useState(false);

  const { notification, clearNotification } = useQueueNotification(
    result?.queue_number, form.department_id, notifyEnabled
  );

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
    // Request browser notification permission
    if (window.Notification && window.Notification.permission === 'default') {
      window.Notification.requestPermission();
    }
    // Auto-open scanner if came from QR scan
    if (searchParams.get('scan') === '1') setShowScanner(true);
  }, []);

  const handleQRScan = (url) => {
    setShowScanner(false);
    try {
      const u = new URL(url);
      const dept = u.searchParams.get('dept');
      if (dept) {
        setForm(f => ({ ...f, department_id: dept }));
        // Flash feedback
        setError('');
        const deptObj = departments.find(d => String(d.id) === String(dept));
        if (deptObj) {
          setError('✅ QR scanned! Department auto-selected: ' + deptObj.name);
          setTimeout(() => setError(''), 3000);
        }
      }
    } catch (e) {
      setError('Invalid QR code. Please try again.');
    }
  };

  const fillSample = () => {
    const s = SAMPLE_PATIENTS[sampleIdx % SAMPLE_PATIENTS.length];
    setForm(f => ({ ...f, patient_name: s.name, phone: s.phone }));
    setSampleIdx(i => i + 1);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.patient_name.trim()) return setError('Please enter your full name');
    if (!form.department_id) return setError('Please select a department');
    setLoading(true);
    try {
      const res = await queueAPI.join({ ...form, source: 'web' });
      const deptObj = departments.find(d => String(d.id) === String(form.department_id));
      setResult({ ...res.data, department_name: deptObj?.name });
      setShowModal(true);
      setNotifyEnabled(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join queue. Please check your connection.');
    }
    setLoading(false);
  };

  const deptObj = departments.find(d => String(d.id) === form.department_id);
  const isQRSuccess = error.startsWith('✅');

  return (
    <>
      {showModal && result && (
        <SuccessModal result={result}
          onClose={() => { setShowModal(false); window.location.href = '/status'; }}
          onAnother={() => { setShowModal(false); setResult(null); setForm({ patient_name: '', phone: '', department_id: '' }); setError(''); setNotifyEnabled(false); }} />
      )}
      {showScanner && <QRScannerModal onScan={handleQRScan} onClose={() => setShowScanner(false)} />}
      {notification && <NotificationToast message={notification} onClose={clearNotification} />}

      <div style={{ background: 'linear-gradient(135deg, #0f2744 0%, #1a3a5c 50%, #0c4a47 100%)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 500 }}>

          {/* Header */}
          <div className="animate-in" style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: 52, marginBottom: 10 }}>🏥</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 36, color: 'white', fontWeight: 700 }}>Join the Queue</h1>
            <p style={{ color: 'rgba(255,255,255,0.55)', marginTop: 8, fontSize: 15 }}>Get your virtual token — no waiting in line</p>
          </div>

          {/* QR Scan Button */}
          <div className="animate-in" style={{ marginBottom: 16 }}>
            <button onClick={() => setShowScanner(true)}
              style={{ width: '100%', padding: '16px 20px', borderRadius: 16, border: '2px solid rgba(14,165,160,0.6)', background: 'rgba(14,165,160,0.12)', color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: 'var(--font-body)', transition: 'all 0.2s', backdropFilter: 'blur(8px)' }}>
              <span style={{ fontSize: 24 }}>📷</span>
              Scan QR Code at Department
              <span style={{ fontSize: 12, background: 'var(--teal)', padding: '2px 8px', borderRadius: 6, marginLeft: 4 }}>QUICK</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.15)' }} />
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>or fill manually</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.15)' }} />
          </div>

          {/* Form card */}
          <div className="card animate-in delay-1" style={{ padding: 32 }}>

            {/* Sample data button */}
            <div style={{ marginBottom: 20, padding: '10px 14px', background: 'var(--teal-pale)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--teal)', fontWeight: 600 }}>🧪 Try sample patient data</span>
              <button onClick={fillSample} style={{ background: 'var(--teal)', color: 'white', border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-body)' }}>Fill Sample</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" placeholder="Enter your full name"
                  value={form.patient_name} onChange={e => setForm({ ...form, patient_name: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number <span style={{ color: 'var(--gray-400)', fontWeight: 400, fontSize: 13 }}>(Optional)</span></label>
                <input className="form-input" placeholder="+91 98765 43210" type="tel"
                  value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Department *</label>
                <select className="form-select" value={form.department_id}
                  onChange={e => setForm({ ...form, department_id: e.target.value })}>
                  <option value="">Select Department</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name} (~{d.avg_consultation_time} min)</option>
                  ))}
                </select>
                {deptObj && (
                  <div style={{ marginTop: 8, padding: '8px 12px', background: 'var(--teal-pale)', borderRadius: 8, fontSize: 13, color: 'var(--teal)', display: 'flex', gap: 8 }}>
                    📍 {deptObj.name} · avg {deptObj.avg_consultation_time} min per patient
                  </div>
                )}
              </div>

              {error && (
                <div style={{ background: isQRSuccess ? 'var(--green-light)' : 'var(--red-light)', color: isQRSuccess ? '#065f46' : 'var(--red)', padding: '12px 16px', borderRadius: 8, marginBottom: 16, fontSize: 14, fontWeight: 500 }}>
                  {error}
                </div>
              )}

              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                    Registering...
                  </span>
                ) : '🎟️ Get My Queue Token'}
              </button>
            </form>
          </div>

          <div className="animate-in delay-2" style={{ textAlign: 'center', marginTop: 20, color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>
            Can't come in person?
            <a href="/ivr" style={{ color: 'rgba(255,255,255,0.7)', marginLeft: 4, textDecoration: 'underline' }}>Register by phone →</a>
          </div>
        </div>
      </div>
    </>
  );
}
