import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { queueAPI, adminAPI } from '../utils/api';
import { colors } from '../theme';

export default function KioskScreen() {
  const [step, setStep] = useState('home');
  const [name, setName] = useState('');
  const [deptId, setDeptId] = useState('');
  const [departments, setDepts] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentQueue, setCurrentQueue] = useState([]);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    adminAPI.getDepartments().then((r) => setDepts(r.data.departments || [])).catch(() => {});
    const clock = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    const fetch = async () => {
      try {
        const r = await queueAPI.getQueue();
        setCurrentQueue(r.data.queue?.filter((q) => q.status === 'current') || []);
      } catch (e) {}
    };
    fetch();
    const i = setInterval(fetch, 5000);
    return () => clearInterval(i);
  }, []);

  const handleJoin = async () => {
    if (!name.trim() || !deptId) return;
    setLoading(true);
    try {
      const res = await queueAPI.join({ patient_name: name, department_id: deptId, source: 'kiosk' });
      setResult(res.data);
      setStep('success');
      setTimeout(() => {
        setStep('home');
        setName('');
        setDeptId('');
        setResult(null);
      }, 15000);
    } catch (e) {}
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logo}><Text style={styles.logoEmoji}>🏥</Text></View>
          <View>
            <Text style={styles.headerTitle}>Government District Hospital</Text>
            <Text style={styles.headerSub}>Virtual Queue · Kiosk</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.time}>{time.toLocaleTimeString()}</Text>
          <Text style={styles.date}>{time.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        </View>
      </View>

      {currentQueue.length > 0 && (
        <View style={styles.nowBar}>
          <Text style={styles.nowLabel}>🔔 NOW SERVING: </Text>
          {currentQueue.map((p) => (
            <Text key={p.id} style={styles.nowText}>#{p.queue_number} — {p.patient_name} ({p.department_name})</Text>
          ))}
        </View>
      )}

      <View style={styles.content}>
        {step === 'home' && (
          <View style={styles.homeCenter}>
            <Text style={styles.homeEmoji}>👆</Text>
            <Text style={styles.homeTitle}>Touch to Get Token</Text>
            <Text style={styles.homeSub}>Join the queue without waiting in line</Text>
            <TouchableOpacity style={styles.homeBtn} onPress={() => setStep('form')}>
              <Text style={styles.homeBtnText}>🎟️ Get Queue Token</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 'form' && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Enter Your Details</Text>
            <Text style={styles.formLabel}>Your Name</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Type your name..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              value={name}
              onChangeText={setName}
            />
            <Text style={styles.formLabel}>Department</Text>
            <View style={styles.deptGrid}>
              {departments.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.deptBtn, deptId === String(d.id) && styles.deptBtnActive]}
                  onPress={() => setDeptId(String(d.id))}
                >
                  <Text style={styles.deptBtnText}>{d.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.formActions}>
              <TouchableOpacity style={styles.backBtn} onPress={() => { setStep('home'); setName(''); setDeptId(''); }}>
                <Text style={styles.backBtnText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, (!name.trim() || !deptId || loading) && styles.submitBtnDisabled]}
                onPress={handleJoin}
                disabled={!name.trim() || !deptId || loading}
              >
                {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitBtnText}>🎟️ Get Token →</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {step === 'success' && result && (
          <View style={styles.successCenter}>
            <View style={styles.successIcon}><Text style={styles.successIconEmoji}>✅</Text></View>
            <Text style={styles.successLabel}>Token issued for</Text>
            <Text style={styles.successName}>{result.patient_name}</Text>
            <View style={styles.successNumBox}>
              <Text style={styles.successNumLabel}>QUEUE NUMBER</Text>
              <Text style={styles.successNum}>#{result.queue_number}</Text>
            </View>
            <View style={styles.successStats}>
              <View style={styles.successStat}>
                <Text style={styles.successStatNum}>{result.position}</Text>
                <Text style={styles.successStatLabel}>People Ahead</Text>
              </View>
              <View style={styles.successStat}>
                <Text style={[styles.successStatNum, { color: '#fbbf24' }]}>{result.estimated_wait} min</Text>
                <Text style={styles.successStatLabel}>Est. Wait</Text>
              </View>
            </View>
            <Text style={styles.successHint}>Please be seated · Auto-closing in 15s</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navy },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  logo: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  logoEmoji: { fontSize: 26 },
  headerTitle: { color: colors.white, fontWeight: '700', fontSize: 18 },
  headerSub: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  headerRight: { alignItems: 'flex-end' },
  time: { color: colors.white, fontSize: 24, fontWeight: '300' },
  date: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  nowBar: { backgroundColor: colors.teal, padding: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  nowLabel: { color: colors.white, fontWeight: '700', fontSize: 13 },
  nowText: { color: colors.white, fontWeight: '600' },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  homeCenter: { alignItems: 'center' },
  homeEmoji: { fontSize: 64, marginBottom: 20 },
  homeTitle: { color: colors.white, fontSize: 32, fontWeight: '600', marginBottom: 8 },
  homeSub: { color: 'rgba(255,255,255,0.6)', fontSize: 18, marginBottom: 40 },
  homeBtn: { backgroundColor: colors.teal, paddingVertical: 20, paddingHorizontal: 48, borderRadius: 20 },
  homeBtnText: { color: colors.white, fontSize: 20, fontWeight: '700' },
  formCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 24, padding: 32, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  formTitle: { color: colors.white, fontSize: 28, fontWeight: '600', marginBottom: 24, textAlign: 'center' },
  formLabel: { color: 'rgba(255,255,255,0.7)', fontWeight: '600', fontSize: 16, marginBottom: 10 },
  formInput: { width: '100%', padding: 18, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.08)', color: colors.white, fontSize: 20, marginBottom: 24 },
  deptGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  deptBtn: { padding: 16, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.05)', minWidth: '45%' },
  deptBtnActive: { borderColor: colors.teal, backgroundColor: 'rgba(14,165,160,0.25)' },
  deptBtnText: { color: colors.white, fontWeight: '600', fontSize: 14 },
  formActions: { flexDirection: 'row', gap: 16 },
  backBtn: { flex: 1, padding: 18, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center' },
  backBtnText: { color: colors.white, fontSize: 18, fontWeight: '600' },
  submitBtn: { flex: 2, padding: 18, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  submitBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.15)' },
  submitBtnText: { color: colors.white, fontSize: 18, fontWeight: '700' },
  successCenter: { alignItems: 'center' },
  successIcon: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.greenLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successIconEmoji: { fontSize: 48 },
  successLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 16, marginBottom: 8 },
  successName: { color: colors.white, fontSize: 32, fontWeight: '700', marginBottom: 24 },
  successNumBox: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 32, marginBottom: 24, alignItems: 'center' },
  successNumLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: '600', letterSpacing: 2 },
  successNum: { color: colors.white, fontSize: 72, fontWeight: '700' },
  successStats: { flexDirection: 'row', gap: 24, marginBottom: 24 },
  successStat: { backgroundColor: 'rgba(14,165,160,0.2)', borderRadius: 16, padding: 16, paddingHorizontal: 28, alignItems: 'center' },
  successStatNum: { color: colors.tealLight, fontSize: 28, fontWeight: '700' },
  successStatLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  successHint: { color: 'rgba(255,255,255,0.4)', fontSize: 14 },
});
