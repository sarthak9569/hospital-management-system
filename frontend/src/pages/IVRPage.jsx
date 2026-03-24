import { useState, useEffect, useRef } from 'react';
import { queueAPI, adminAPI } from '../utils/api';

const SAMPLE_CALLERS = [
  { phone: '9876543210', name: 'Rajesh Kumar' },
  { phone: '8765432109', name: 'Sunita Devi' },
  { phone: '7654321098', name: 'Amit Singh' },
  { phone: '9123456789', name: 'Priya Sharma' },
];

const LANGUAGES = [
  { key: '1', label: 'English', hi: 'English' },
  { key: '2', label: 'Hindi', hi: 'हिंदी' },
  { key: '3', label: 'Tamil', hi: 'தமிழ்' },
  { key: '4', label: 'Telugu', hi: 'తెలుగు' },
];

const MESSAGES = {
  English: {
    welcome: 'Welcome to Government District Hospital CareQueue.',
    selectLang: 'Press 1 for English. Press 2 for Hindi. Press 3 for Tamil. Press 4 for Telugu.',
    mainMenu: 'Press 1 to Register in Queue. Press 2 to Check Queue Status. Press 9 to go back.',
    enterPhone: 'Please enter your 10-digit mobile number, then press #.',
    selectDept: 'Please select your department:',
    confirmReg: 'Press 1 to Confirm Registration. Press 2 to Change Department. Press 9 for Main Menu.',
    checkStatus: 'Please enter your Queue Number, then press #.',
    goodbye: 'Thank you for calling CareQueue. Goodbye!',
    registered: 'Your token has been registered. Your queue number is',
    waitTime: 'Your estimated wait time is',
    minutes: 'minutes. Please visit the hospital and wait to be called.',
    notFound: 'Queue number not found. Please try again.',
    invalidInput: 'Invalid input. Please try again.',
    position: 'Your position in queue is',
    processing: 'Please wait. Processing your request...',
  },
  Hindi: {
    welcome: 'सरकारी जिला अस्पताल CareQueue में आपका स्वागत है।',
    selectLang: '1 दबाएं English के लिए। 2 दबाएं हिंदी के लिए। 3 दबाएं Tamil के लिए। 4 दबाएं Telugu के लिए।',
    mainMenu: '1 दबाएं Queue में Registration के लिए। 2 दबाएं Queue Status जांचने के लिए। 9 दबाएं वापस जाने के लिए।',
    enterPhone: 'कृपया अपना 10 अंकों का मोबाइल नंबर दर्ज करें, फिर # दबाएं।',
    selectDept: 'कृपया अपना विभाग चुनें:',
    confirmReg: '1 दबाएं पंजीकरण की पुष्टि के लिए। 2 दबाएं विभाग बदलने के लिए। 9 दबाएं मुख्य मेनू के लिए।',
    checkStatus: 'कृपया अपना Queue नंबर दर्ज करें, फिर # दबाएं।',
    goodbye: 'CareQueue पर कॉल करने के लिए धन्यवाद। नमस्ते!',
    registered: 'आपका टोकन पंजीकृत हो गया है। आपका Queue नंबर है',
    waitTime: 'आपका अनुमानित प्रतीक्षा समय है',
    minutes: 'मिनट। कृपया अस्पताल जाएं और बुलाए जाने की प्रतीक्षा करें।',
    notFound: 'Queue नंबर नहीं मिला। कृपया पुनः प्रयास करें।',
    invalidInput: 'अमान्य इनपुट। कृपया पुनः प्रयास करें।',
    position: 'Queue में आपकी स्थिति है',
    processing: 'कृपया प्रतीक्षा करें...',
  },
};

const getMsg = (lang, key) => {
  const m = MESSAGES[lang] || MESSAGES['English'];
  return m[key] || MESSAGES['English'][key] || '';
};

// IVR Flow States:
// idle → language → main_menu → register_phone → register_dept → register_confirm → register_done
//                             → status_input → status_result → main_menu

export default function IVRPage() {
  const [state, setState] = useState('idle');
  const [lang, setLang] = useState('English');
  const [phone, setPhone] = useState('');
  const [inputBuffer, setInputBuffer] = useState('');
  const [deptId, setDeptId] = useState('');
  const [deptName, setDeptName] = useState('');
  const [departments, setDepts] = useState([]);
  const [result, setResult] = useState(null);
  const [statusResult, setStatusResult] = useState(null);
  const [log, setLog] = useState([]);
  const [pressed, setPressed] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeCaller, setActiveCaller] = useState(null);
  const logRef = useRef(null);

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  const addLog = (msg, type = 'info') =>
    setLog(prev => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);

  const voice = (msg) => addLog('🔊 ' + msg, 'voice');
  const input = (msg) => addLog('🔢 ' + msg, 'input');
  const success = (msg) => addLog('✅ ' + msg, 'success');
  const system = (msg) => addLog('📡 ' + msg, 'system');
  const info = (msg) => addLog('ℹ️  ' + msg, 'info');
  const error = (msg) => addLog('❌ ' + msg, 'error');

  const startCall = (caller) => {
    setActiveCaller(caller);
    setState('language');
    setPhone(caller ? caller.phone : '');
    setInputBuffer('');
    setDeptId(''); setDeptName('');
    setResult(null); setStatusResult(null);
    setLog([]);
    system('Call connected · ' + (caller ? caller.name + ' (' + caller.phone + ')' : 'Unknown caller'));
    voice(getMsg('English', 'welcome'));
    voice(getMsg('English', 'selectLang'));
    LANGUAGES.forEach(l => info('Press ' + l.key + ' → ' + l.label + ' (' + l.hi + ')'));
  };

  const endCall = () => {
    voice(getMsg(lang, 'goodbye'));
    system('Call ended.');
    setTimeout(() => {
      setState('idle');
      setActiveCaller(null);
      setLog([]);
      setResult(null); setStatusResult(null);
      setPhone(''); setInputBuffer('');
    }, 2000);
  };

  const goMainMenu = (language) => {
    const l = language || lang;
    setState('main_menu');
    voice(getMsg(l, 'mainMenu'));
    info('Press 1 → Register in Queue');
    info('Press 2 → Check Queue Status');
    info('Press 9 → Language Menu');
  };

  const handleKey = (key) => {
    if (state === 'idle') return;
    setPressed(key);
    setTimeout(() => setPressed(''), 180);
    input('Key pressed: ' + key);

    if (state === 'language') {
      const chosen = LANGUAGES.find(l => l.key === key);
      if (chosen) {
        setLang(chosen.label);
        success('Language selected: ' + chosen.label);
        setTimeout(() => goMainMenu(chosen.label), 200);
      } else { error(getMsg(lang, 'invalidInput')); }
      return;
    }

    if (state === 'main_menu') {
      if (key === '1') {
        setState('register_phone');
        if (activeCaller) {
          // auto-fill phone for sample callers
          success('Phone auto-detected: ' + activeCaller.phone);
          voice(getMsg(lang, 'selectDept'));
          departments.forEach((d, i) => info('Press ' + (i + 1) + ' → ' + d.name));
          setState('register_dept');
        } else {
          voice(getMsg(lang, 'enterPhone'));
          setInputBuffer('');
        }
      } else if (key === '2') {
        setState('status_input');
        voice(getMsg(lang, 'checkStatus'));
        setInputBuffer('');
      } else if (key === '9') {
        setState('language');
        voice(getMsg('English', 'selectLang'));
        LANGUAGES.forEach(l => info('Press ' + l.key + ' → ' + l.label));
      } else { error(getMsg(lang, 'invalidInput')); }
      return;
    }

    if (state === 'register_phone') {
      if (key === '#') {
        if (inputBuffer.length < 6) { error('Invalid number. Please re-enter.'); setInputBuffer(''); return; }
        setPhone(inputBuffer);
        success('Phone confirmed: ' + inputBuffer);
        setInputBuffer('');
        setState('register_dept');
        voice(getMsg(lang, 'selectDept'));
        departments.forEach((d, i) => info('Press ' + (i + 1) + ' → ' + d.name));
      } else if (key === '*') {
        setInputBuffer('');
        info('Cleared. Enter phone number again.');
      } else if (/\d/.test(key) && inputBuffer.length < 10) {
        setInputBuffer(b => b + key);
      }
      return;
    }

    if (state === 'register_dept') {
      const idx = parseInt(key) - 1;
      if (idx >= 0 && idx < departments.length) {
        setDeptId(String(departments[idx].id));
        setDeptName(departments[idx].name);
        success('Department selected: ' + departments[idx].name);
        setState('register_confirm');
        voice(getMsg(lang, 'confirmReg'));
        info('Press 1 → Confirm & Register');
        info('Press 2 → Change Department');
        info('Press 9 → Main Menu');
      } else { error(getMsg(lang, 'invalidInput')); }
      return;
    }

    if (state === 'register_confirm') {
      if (key === '1') {
        handleRegister();
      } else if (key === '2') {
        setState('register_dept');
        setDeptId(''); setDeptName('');
        voice(getMsg(lang, 'selectDept'));
        departments.forEach((d, i) => info('Press ' + (i + 1) + ' → ' + d.name));
      } else if (key === '9') {
        goMainMenu();
      } else { error(getMsg(lang, 'invalidInput')); }
      return;
    }

    if (state === 'status_input') {
      if (key === '#') {
        if (!inputBuffer) { error('Please enter a queue number.'); return; }
        handleCheckStatus(inputBuffer);
        setInputBuffer('');
      } else if (key === '*') {
        setInputBuffer('');
        info('Cleared. Enter queue number again.');
      } else if (/\d/.test(key)) {
        setInputBuffer(b => b + key);
      }
      return;
    }

    if (state === 'status_result' || state === 'register_done') {
      if (key === '9') goMainMenu();
      else if (key === '0') endCall();
    }
  };

  const handleRegister = async () => {
    setState('processing');
    setLoading(true);
    info(getMsg(lang, 'processing'));
    try {
      const callerName = activeCaller?.name || ('Caller-' + (phone || inputBuffer).slice(-4));
      const res = await queueAPI.join({
        patient_name: callerName,
        phone: phone || inputBuffer,
        department_id: deptId,
        source: 'ivr'
      });
      setResult(res.data);
      setState('register_done');
      success('REGISTERED! Queue number: #' + res.data.queue_number);
      voice(getMsg(lang, 'registered') + ' ' + res.data.queue_number + '.');
      voice(getMsg(lang, 'waitTime') + ' ' + res.data.estimated_wait + ' ' + getMsg(lang, 'minutes'));
      info('Position in queue: ' + res.data.position);
      info('Press 9 for Main Menu · Press 0 to End Call');
    } catch (e) {
      error('Registration failed. Please try again.');
      setState('register_confirm');
    }
    setLoading(false);
  };

  const handleCheckStatus = async (queueNum) => {
    setState('processing');
    setLoading(true);
    info(getMsg(lang, 'processing'));
    // Try each department
    let found = false;
    for (const dept of departments) {
      try {
        const res = await queueAPI.getStatus(queueNum, dept.id);
        if (res.data?.patient) {
          setStatusResult(res.data);
          setState('status_result');
          success('Found! Queue #' + queueNum + ' — ' + res.data.patient.patient_name);
          voice(getMsg(lang, 'position') + ' ' + res.data.position + '.');
          voice(getMsg(lang, 'waitTime') + ' ' + res.data.estimated_wait + ' ' + getMsg(lang, 'minutes'));
          info('Status: ' + res.data.patient.status);
          info('Press 9 for Main Menu · Press 0 to End Call');
          found = true;
          break;
        }
      } catch (e) {}
    }
    if (!found) {
      error(getMsg(lang, 'notFound'));
      setState('status_input');
      voice(getMsg(lang, 'checkStatus'));
    }
    setLoading(false);
  };

  const logColors = {
    system: 'var(--log-system)', voice: '#a5b4fc', input: '#34d399',
    success: '#4ade80', error: '#f87171', info: '#6b7280'
  };

  const screenText = () => {
    if (state === 'idle') return { top: 'READY', main: '● STANDBY' };
    if (state === 'language') return { top: 'LANG SELECT', main: '1/2/3/4' };
    if (state === 'main_menu') return { top: 'MAIN MENU', main: '1 REG  2 STATUS' };
    if (state === 'register_phone') return { top: 'ENTER PHONE', main: inputBuffer + (inputBuffer.length < 10 ? '_' : '') };
    if (state === 'register_dept') return { top: 'SELECT DEPT', main: '1-' + departments.length };
    if (state === 'register_confirm') return { top: 'CONFIRM?', main: '1=YES  2=BACK' };
    if (state === 'status_input') return { top: 'QUEUE NO.', main: inputBuffer + '_' };
    if (state === 'status_result') return { top: 'STATUS', main: '#' + (statusResult?.patient?.queue_number || '') };
    if (state === 'processing') return { top: 'PROCESSING', main: '⏳ WAIT...' };
    if (state === 'register_done') return { top: 'REGISTERED!', main: '#' + (result?.queue_number || '') + ' ✓' };
    return { top: '', main: '' };
  };

  const screen = screenText();
  const stateColors = { idle: '#444', language: '#0ea5a0', main_menu: '#6366f1', register_phone: '#f59e0b', register_dept: '#8b5cf6', register_confirm: '#f59e0b', status_input: '#3b82f6', status_result: '#10b981', processing: '#f59e0b', register_done: '#10b981' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--gray-50)', padding: '40px 24px' }}>
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>

        <div style={{ marginBottom: 28 }}>
          <h1 className="section-title">📞 IVR Queue System</h1>
          <p className="section-subtitle">Interactive Voice Response — for patients without smartphones</p>
        </div>

        {/* Flow diagram */}
        <div className="card" style={{ padding: 20, marginBottom: 24, background: 'linear-gradient(135deg, #0f2744 0%, #1a3a5c 100%)', border: 'none' }}>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 14 }}>IVR FLOW</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 0, flexWrap: 'wrap', rowGap: 8 }}>
            {[
              { label: 'Call', icon: '📞' },
              { label: 'Language', icon: '🌐', keys: '1-4' },
              { label: 'Main Menu', icon: '📋', keys: '1 or 2' },
              { label: 'Register', icon: '✍️', keys: 'Phone→Dept→Confirm' },
              { label: 'Token', icon: '🎟️' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '8px 14px', textAlign: 'center', minWidth: 80 }}>
                  <div style={{ fontSize: 18, marginBottom: 2 }}>{s.icon}</div>
                  <div style={{ color: 'white', fontSize: 12, fontWeight: 600 }}>{s.label}</div>
                  {s.keys && <div style={{ color: 'var(--teal-light)', fontSize: 10, marginTop: 2 }}>{s.keys}</div>}
                </div>
                {i < 4 && <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 18, margin: '0 4px' }}>→</div>}
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 18, margin: '0 4px' }}>or</div>
              <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '8px 14px', textAlign: 'center', minWidth: 80 }}>
                <div style={{ fontSize: 18, marginBottom: 2 }}>🔍</div>
                <div style={{ color: 'white', fontSize: 12, fontWeight: 600 }}>Check Status</div>
                <div style={{ color: 'var(--teal-light)', fontSize: 10, marginTop: 2 }}>Queue No.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sample callers */}
        <div className="card" style={{ padding: 20, marginBottom: 24 }}>
          <p style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>
            🧪 Simulate a phone call — click any caller:
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {SAMPLE_CALLERS.map((c, i) => (
              <button key={i} onClick={() => startCall(c)}
                style={{ padding: '10px 18px', borderRadius: 10, border: '2px solid var(--teal)', background: activeCaller?.phone === c.phone ? 'var(--teal)' : 'var(--teal-pale)', color: activeCaller?.phone === c.phone ? 'white' : 'var(--navy)', cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'var(--font-body)', transition: 'all 0.15s' }}>
                📱 {c.name}
                <span style={{ display: 'block', fontSize: 11, fontWeight: 400, opacity: 0.7 }}>{c.phone}</span>
              </button>
            ))}
            <button onClick={() => startCall(null)}
              style={{ padding: '10px 18px', borderRadius: 10, border: '2px solid var(--navy)', background: 'var(--navy)', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'var(--font-body)' }}>
              📞 Manual Call
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

          {/* Phone */}
          <div>
            <div style={{ background: '#1c1c1e', borderRadius: 28, padding: 28, boxShadow: '0 24px 64px rgba(0,0,0,0.5)' }}>

              {/* Caller ID bar */}
              <div style={{ background: '#2c2c2e', borderRadius: 12, padding: '10px 16px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ color: '#8e8e93', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Caller</div>
                  <div style={{ color: 'white', fontSize: 14, fontWeight: 600 }}>{activeCaller?.name || (state !== 'idle' ? 'Unknown Caller' : '—')}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#8e8e93', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Language</div>
                  <div style={{ color: '#0ea5a0', fontSize: 13, fontWeight: 600 }}>{state === 'idle' ? '—' : lang}</div>
                </div>
              </div>

              {/* Screen */}
              <div style={{ background: '#000', borderRadius: 16, padding: '16px 20px', marginBottom: 20 }}>
                <div style={{ color: stateColors[state] || '#0ea5a0', fontSize: 10, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 6 }}>
                  CAREQUEUE IVR · {screen.top}
                </div>
                <div style={{ color: '#00ff88', fontSize: state === 'register_phone' || state === 'status_input' ? 22 : 18, fontFamily: 'monospace', letterSpacing: 2, minHeight: 32, fontWeight: 700 }}>
                  {screen.main}
                </div>
                {state === 'register_dept' && deptName && (
                  <div style={{ color: '#a5b4fc', fontSize: 11, fontFamily: 'monospace', marginTop: 6 }}>DEPT: {deptName}</div>
                )}
                {state === 'main_menu' && (
                  <div style={{ color: '#6b7280', fontSize: 11, fontFamily: 'monospace', marginTop: 4 }}>1=REGISTER  2=STATUS  9=LANG</div>
                )}
              </div>

              {/* Step indicator */}
              <div style={{ display: 'flex', gap: 4, marginBottom: 16, justifyContent: 'center' }}>
                {['language', 'main_menu', 'register_dept', 'register_confirm', 'register_done'].map((s, i) => (
                  <div key={i} style={{ height: 3, flex: 1, borderRadius: 2, background: state === s ? '#0ea5a0' : ((['register_done', 'status_result'].includes(state) && i < 4) ? '#0ea5a0' : '#3c3c3e'), transition: 'background 0.3s' }} />
                ))}
              </div>

              {/* Keypad */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                {['1','2','3','4','5','6','7','8','9','*','0','#'].map(k => (
                  <button key={k} onClick={() => handleKey(k)}
                    disabled={state === 'idle' || state === 'processing'}
                    style={{
                      background: pressed === k ? '#0ea5a0' : '#2c2c2e',
                      color: k === '*' || k === '#' ? '#0ea5a0' : 'white',
                      border: 'none', borderRadius: 10, padding: '14px', fontSize: 20,
                      fontWeight: 700, cursor: 'pointer', transition: 'all 0.1s',
                      transform: pressed === k ? 'scale(0.88)' : 'scale(1)',
                      opacity: (state === 'idle' || state === 'processing') ? 0.35 : 1,
                      fontFamily: 'var(--font-body)'
                    }}>
                    {k}
                  </button>
                ))}
              </div>

              {/* End call */}
              <button onClick={endCall} disabled={state === 'idle'}
                style={{ width: '100%', background: state !== 'idle' ? '#ef4444' : '#3c3c3e', color: 'white', border: 'none', borderRadius: 14, padding: 14, fontSize: 22, cursor: state !== 'idle' ? 'pointer' : 'default', transition: 'all 0.2s' }}>
                📵
              </button>
            </div>

            {/* Quick guide */}
            <div className="card" style={{ padding: 20, marginTop: 16 }}>
              <p style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 12, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 }}>Quick Guide</p>
              {[
                ['📞', 'Click a caller or Manual Call to start'],
                ['🌐', 'Press 1-4 to select language'],
                ['1', 'Register — phone auto-filled for sample callers'],
                ['2', 'Check status — enter queue number + press #'],
                ['#', 'Confirm number entry'],
                ['*', 'Clear / re-enter'],
                ['9', 'Go back / Main Menu'],
                ['📵', 'End call anytime'],
              ].map(([icon, text], i) => (
                <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 6, alignItems: 'flex-start' }}>
                  <span style={{ background: '#f1f5f9', borderRadius: 6, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--navy)', flexShrink: 0 }}>{icon}</span>
                  <span style={{ fontSize: 13, color: 'var(--gray-600)', paddingTop: 2 }}>{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Success card */}
            {(result || statusResult) && (
              <div className="card animate-scale" style={{ padding: 24, border: result ? '2px solid var(--green)' : '2px solid var(--teal)', background: result ? 'var(--green-light)' : 'var(--teal-pale)' }}>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{ fontSize: 36, marginBottom: 6 }}>{result ? '🎉' : '🔍'}</div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: result ? '#065f46' : 'var(--navy)' }}>
                    {result ? 'Registration Successful!' : 'Queue Status Found'}
                  </h3>
                </div>

                {result && (
                  <>
                    <div style={{ background: 'white', borderRadius: 12, padding: '16px', textAlign: 'center', marginBottom: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1 }}>Queue Number</div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 52, fontWeight: 700, color: 'var(--navy)', lineHeight: 1 }}>#{result.queue_number}</div>
                      <div style={{ fontSize: 13, color: 'var(--gray-500)', marginTop: 4 }}>{result.patient_name}</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div style={{ background: 'white', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--teal)', fontFamily: 'var(--font-display)' }}>{result.position}</div>
                        <div style={{ fontSize: 11, color: 'var(--gray-500)', fontWeight: 600 }}>Position</div>
                      </div>
                      <div style={{ background: 'white', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 700, color: '#92400e', fontFamily: 'var(--font-display)' }}>{result.estimated_wait} min</div>
                        <div style={{ fontSize: 11, color: 'var(--gray-500)', fontWeight: 600 }}>Wait Time</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 10, padding: '10px 14px', background: 'white', borderRadius: 10, fontSize: 12, color: 'var(--gray-600)' }}>
                      📍 Please visit the hospital and wait in the <strong>waiting area</strong> to be called.
                    </div>
                  </>
                )}

                {statusResult && !result && (
                  <>
                    <div style={{ background: 'white', borderRadius: 12, padding: 16, marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{statusResult.patient.patient_name}</span>
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--navy)', fontWeight: 700 }}>#{statusResult.patient.queue_number}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <div style={{ flex: 1, background: 'var(--teal-pale)', borderRadius: 8, padding: 10, textAlign: 'center' }}>
                          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--teal)' }}>{statusResult.position}</div>
                          <div style={{ fontSize: 11, color: 'var(--gray-600)' }}>Position</div>
                        </div>
                        <div style={{ flex: 1, background: 'var(--amber-light)', borderRadius: 8, padding: 10, textAlign: 'center' }}>
                          <div style={{ fontSize: 20, fontWeight: 700, color: '#92400e' }}>{statusResult.estimated_wait}m</div>
                          <div style={{ fontSize: 11, color: '#92400e' }}>Wait</div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Call log */}
            <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: '12px 20px', background: 'var(--navy)', borderRadius: '16px 16px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>📋 Live Call Log</span>
                {state !== 'idle' && <span style={{ background: '#ef4444', borderRadius: 6, width: 8, height: 8, display: 'inline-block', animation: 'spin 1s linear infinite' }} />}
              </div>
              <div ref={logRef} style={{ flex: 1, padding: 14, overflowY: 'auto', fontFamily: 'monospace', fontSize: 11.5, background: '#0d1117', minHeight: 320, maxHeight: 440, lineHeight: 1.9 }}>
                {log.length === 0 ? (
                  <div style={{ color: '#333', textAlign: 'center', marginTop: 60, fontSize: 13 }}>
                    Click a caller above to start a simulation...
                  </div>
                ) : log.map((l, i) => (
                  <div key={i} style={{ color: logColors[l.type] || '#aaa' }}>
                    <span style={{ color: '#2d2d2d', fontSize: 10 }}>{l.time} </span>
                    {l.msg}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
