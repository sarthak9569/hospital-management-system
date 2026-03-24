import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { queueAPI, adminAPI } from '../utils/api';
import { colors } from '../theme';

const SAMPLE_CALLERS = [
  { phone: '9876543210', name: 'Rajesh Kumar' },
  { phone: '8765432109', name: 'Sunita Devi' },
  { phone: '7654321098', name: 'Amit Singh' },
  { phone: '9123456789', name: 'Priya Sharma' },
];

const LANGUAGES = [
  { key: '1', label: 'English' },
  { key: '2', label: 'Hindi' },
  { key: '3', label: 'Tamil' },
  { key: '4', label: 'Telugu' },
];

export default function IVRScreen() {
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
    adminAPI.getDepartments().then((r) => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  const addLog = (msg, type = 'info') => setLog((prev) => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);

  const voice = (msg) => addLog('🔊 ' + msg, 'voice');
  const input = (msg) => addLog('🔢 ' + msg, 'input');
  const success = (msg) => addLog('✅ ' + msg, 'success');
  const system = (msg) => addLog('📡 ' + msg, 'system');
  const error = (msg) => addLog('❌ ' + msg, 'error');

  const startCall = (caller) => {
    setActiveCaller(caller);
    setState('language');
    setPhone(caller ? caller.phone : '');
    setInputBuffer('');
    setDeptId('');
    setDeptName('');
    setResult(null);
    setStatusResult(null);
    setLog([]);
    system('Call connected · ' + (caller ? caller.name + ' (' + caller.phone + ')' : 'Unknown'));
    voice('Welcome to CareQueue. Press 1-4 for language.');
  };

  const endCall = () => {
    voice('Thank you for calling. Goodbye!');
    system('Call ended.');
    setTimeout(() => {
      setState('idle');
      setActiveCaller(null);
      setLog([]);
      setResult(null);
      setStatusResult(null);
    }, 1500);
  };

  const goMainMenu = () => {
    setState('main_menu');
    voice('Press 1 to Register. Press 2 to Check Status. Press 9 for Language.');
  };

  const handleKey = (key) => {
    if (state === 'idle' || state === 'processing') return;
    setPressed(key);
    setTimeout(() => setPressed(''), 150);
    input('Key: ' + key);

    if (state === 'language') {
      const chosen = LANGUAGES.find((l) => l.key === key);
      if (chosen) {
        setLang(chosen.label);
        success('Language: ' + chosen.label);
        setTimeout(goMainMenu, 200);
      }
      return;
    }

    if (state === 'main_menu') {
      if (key === '1') {
        setState('register_phone');
        if (activeCaller) {
          success('Phone: ' + activeCaller.phone);
          voice('Select department. Press 1-' + departments.length);
          setState('register_dept');
        } else {
          voice('Enter 10-digit phone then #');
          setInputBuffer('');
        }
      } else if (key === '2') {
        setState('status_input');
        voice('Enter queue number then #');
        setInputBuffer('');
      } else if (key === '9') {
        setState('language');
        voice('Press 1-4 for language.');
      }
      return;
    }

    if (state === 'register_phone') {
      if (key === '#') {
        if (inputBuffer.length < 6) {
          error('Invalid number');
          setInputBuffer('');
          return;
        }
        setPhone(inputBuffer);
        success('Phone: ' + inputBuffer);
        setInputBuffer('');
        setState('register_dept');
        voice('Select department. Press 1-' + departments.length);
      } else if (key === '*') setInputBuffer('');
      else if (/\d/.test(key) && inputBuffer.length < 10) setInputBuffer((b) => b + key);
      return;
    }

    if (state === 'register_dept') {
      const idx = parseInt(key) - 1;
      if (idx >= 0 && idx < departments.length) {
        setDeptId(String(departments[idx].id));
        setDeptName(departments[idx].name);
        success('Dept: ' + departments[idx].name);
        setState('register_confirm');
        voice('Press 1 to Confirm. 2 to change. 9 for menu.');
      }
      return;
    }

    if (state === 'register_confirm') {
      if (key === '1') handleRegister();
      else if (key === '2') {
        setState('register_dept');
        setDeptId('');
        setDeptName('');
        voice('Select department.');
      } else if (key === '9') goMainMenu();
      return;
    }

    if (state === 'status_input') {
      if (key === '#') {
        if (!inputBuffer) return;
        handleCheckStatus(inputBuffer);
        setInputBuffer('');
      } else if (key === '*') setInputBuffer('');
      else if (/\d/.test(key)) setInputBuffer((b) => b + key);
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
    try {
      const callerName = activeCaller?.name || 'Caller-' + (phone || inputBuffer).slice(-4);
      const res = await queueAPI.join({
        patient_name: callerName,
        phone: phone || inputBuffer,
        department_id: deptId,
        source: 'ivr',
      });
      setResult(res.data);
      setState('register_done');
      success('Registered! #' + res.data.queue_number);
      voice('Your queue number is ' + res.data.queue_number + '. Est. wait ' + res.data.estimated_wait + ' min.');
    } catch (e) {
      error('Registration failed');
      setState('register_confirm');
    }
    setLoading(false);
  };

  const handleCheckStatus = async (queueNum) => {
    setState('processing');
    setLoading(true);
    let found = false;
    for (const dept of departments) {
      try {
        const res = await queueAPI.getStatus(queueNum, dept.id);
        if (res.data?.patient) {
          setStatusResult(res.data);
          setState('status_result');
          success('Found #' + queueNum + ' — ' + res.data.patient.patient_name);
          voice('Position ' + res.data.position + '. Wait ' + res.data.estimated_wait + ' min.');
          found = true;
          break;
        }
      } catch (e) {}
    }
    if (!found) {
      error('Queue number not found');
      setState('status_input');
      voice('Enter queue number then #');
    }
    setLoading(false);
  };

  const screenTop = state === 'idle' ? 'STANDBY' : state === 'language' ? 'LANG' : state === 'main_menu' ? 'MENU' : state === 'register_phone' ? 'PHONE' : state === 'register_dept' ? 'DEPT' : state === 'register_confirm' ? 'CONFIRM' : state === 'status_input' ? 'QUEUE NO' : state === 'processing' ? 'WAIT...' : state === 'register_done' ? 'DONE!' : state === 'status_result' ? 'STATUS' : '';
  const screenMain = state === 'register_phone' || state === 'status_input' ? inputBuffer + '_' : state === 'register_done' ? '#' + (result?.queue_number || '') : state === 'status_result' ? '#' + (statusResult?.patient?.queue_number || '') : state === 'main_menu' ? '1=REG 2=STATUS' : '';

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.title}>📞 IVR Queue System</Text>
      <Text style={styles.subtitle}>Simulate phone calls</Text>

      <View style={styles.sampleRow}>
        {SAMPLE_CALLERS.map((c, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.callerBtn, activeCaller?.phone === c.phone && styles.callerBtnActive]}
            onPress={() => startCall(c)}
          >
            <Text style={[styles.callerBtnText, activeCaller?.phone === c.phone && styles.callerBtnTextActive]}>📱 {c.name}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.manualBtn} onPress={() => startCall(null)}>
          <Text style={styles.manualBtnText}>📞 Manual</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.phoneBox}>
        <View style={styles.screen}>
          <Text style={styles.screenTop}>CAREQUEUE · {screenTop}</Text>
          <Text style={styles.screenMain}>{screenMain}</Text>
        </View>
        <View style={styles.keypad}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
            <TouchableOpacity
              key={k}
              style={[styles.key, pressed === k && styles.keyPressed, (state === 'idle' || state === 'processing') && styles.keyDisabled]}
              onPress={() => handleKey(k)}
              disabled={state === 'idle' || state === 'processing'}
            >
              <Text style={[styles.keyText, (k === '*' || k === '#') && styles.keyTextSpecial]}>{k}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={[styles.endBtn, state === 'idle' && styles.endBtnDisabled]} onPress={endCall} disabled={state === 'idle'}>
          <Text style={styles.endBtnText}>📵 End</Text>
        </TouchableOpacity>
      </View>

      {(result || statusResult) && (
        <View style={[styles.resultCard, result && styles.resultCardGreen]}>
          <Text style={styles.resultTitle}>{result ? '🎉 Registered!' : '🔍 Status'}</Text>
          {result && (
            <>
              <Text style={styles.resultNum}>#{result.queue_number}</Text>
              <Text style={styles.resultName}>{result.patient_name}</Text>
              <Text style={styles.resultMeta}>Position {result.position} · ~{result.estimated_wait} min wait</Text>
            </>
          )}
          {statusResult && !result && (
            <>
              <Text style={styles.resultNum}>#{statusResult.patient.queue_number}</Text>
              <Text style={styles.resultName}>{statusResult.patient.patient_name}</Text>
              <Text style={styles.resultMeta}>Position {statusResult.position} · ~{statusResult.estimated_wait} min</Text>
            </>
          )}
        </View>
      )}

      <View style={styles.logCard}>
        <Text style={styles.logTitle}>📋 Call Log</Text>
        <ScrollView ref={logRef} style={styles.logScroll} onContentSizeChange={() => logRef.current?.scrollToEnd()}>
          {log.length === 0 ? (
            <Text style={styles.logEmpty}>Click a caller to start...</Text>
          ) : (
            log.map((l, i) => (
              <Text key={i} style={styles.logLine}>
                <Text style={styles.logTime}>{l.time} </Text>
                {l.msg}
              </Text>
            ))
          )}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '700', color: colors.navy, marginBottom: 4 },
  subtitle: { color: colors.gray500, marginBottom: 20 },
  sampleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  callerBtn: { padding: 10, borderRadius: 10, borderWidth: 2, borderColor: colors.teal, backgroundColor: colors.tealPale },
  callerBtnActive: { backgroundColor: colors.teal },
  callerBtnText: { color: colors.navy, fontWeight: '600', fontSize: 13 },
  callerBtnTextActive: { color: colors.white },
  manualBtn: { padding: 10, borderRadius: 10, backgroundColor: colors.navy },
  manualBtnText: { color: colors.white, fontWeight: '600', fontSize: 13 },
  phoneBox: { backgroundColor: '#1c1c1e', borderRadius: 24, padding: 24, marginBottom: 20 },
  screen: { backgroundColor: '#000', borderRadius: 12, padding: 16, marginBottom: 16 },
  screenTop: { color: colors.teal, fontSize: 10, letterSpacing: 2, marginBottom: 6 },
  screenMain: { color: '#00ff88', fontSize: 18, fontFamily: 'monospace', fontWeight: '700' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  key: { width: '30%', aspectRatio: 1.2, backgroundColor: '#2c2c2e', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  keyPressed: { backgroundColor: colors.teal },
  keyDisabled: { opacity: 0.35 },
  keyText: { color: colors.white, fontSize: 20, fontWeight: '700' },
  keyTextSpecial: { color: colors.teal },
  endBtn: { backgroundColor: colors.red, padding: 14, borderRadius: 14, alignItems: 'center' },
  endBtnDisabled: { backgroundColor: '#3c3c3e' },
  endBtnText: { color: colors.white, fontSize: 18 },
  resultCard: { backgroundColor: colors.tealPale, borderRadius: 16, padding: 24, marginBottom: 20, borderWidth: 2, borderColor: colors.teal },
  resultCardGreen: { backgroundColor: colors.greenLight, borderColor: colors.green },
  resultTitle: { fontSize: 18, fontWeight: '700', color: colors.navy, marginBottom: 12 },
  resultNum: { fontSize: 40, fontWeight: '700', color: colors.navy },
  resultName: { fontSize: 16, fontWeight: '600', marginTop: 4 },
  resultMeta: { fontSize: 13, color: colors.gray600, marginTop: 8 },
  logCard: { backgroundColor: colors.white, borderRadius: 16, overflow: 'hidden' },
  logTitle: { padding: 12, backgroundColor: colors.navy, color: colors.white, fontWeight: '700' },
  logScroll: { padding: 14, backgroundColor: '#0d1117', maxHeight: 280 },
  logEmpty: { color: colors.gray500, textAlign: 'center', marginTop: 24 },
  logLine: { color: '#34d399', fontSize: 12, marginBottom: 4 },
  logTime: { color: '#6b7280' },
});
