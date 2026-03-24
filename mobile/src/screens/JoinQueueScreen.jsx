import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { queueAPI, adminAPI } from '../utils/api';
import { colors } from '../theme';

const SAMPLE_PATIENTS = [
  { name: 'Rajesh Kumar', phone: '9876543210' },
  { name: 'Priya Sharma', phone: '9123456789' },
  { name: 'Mohammed Ali', phone: '8765432109' },
  { name: 'Sunita Devi', phone: '7654321098' },
  { name: 'Amit Singh', phone: '9988776655' },
];

function SuccessModal({ result, onClose, onAnother }) {
  return (
    <Modal visible transparent animationType="fade">
      <View style={modalStyles.overlay}>
        <View style={modalStyles.box}>
          <Text style={modalStyles.emoji}>✅</Text>
          <Text style={modalStyles.title}>Registration Successful!</Text>
          <Text style={modalStyles.name}>Welcome, {result.patient_name}!</Text>
          <View style={modalStyles.queueBox}>
            <Text style={modalStyles.queueLabel}>Your Queue Number</Text>
            <Text style={modalStyles.queueNumber}>#{result.queue_number}</Text>
            <Text style={modalStyles.deptName}>{result.department_name || 'Your Department'}</Text>
          </View>
          <View style={modalStyles.statsRow}>
            <View style={modalStyles.statBox}>
              <Text style={modalStyles.statNum}>{result.position}</Text>
              <Text style={modalStyles.statLabel}>People Ahead</Text>
            </View>
            <View style={[modalStyles.statBox, { backgroundColor: colors.amberLight }]}>
              <Text style={[modalStyles.statNum, { color: '#92400e' }]}>~{result.estimated_wait}</Text>
              <Text style={[modalStyles.statLabel, { color: '#92400e' }]}>Min Wait</Text>
            </View>
          </View>
          <View style={modalStyles.buttonRow}>
            <TouchableOpacity style={modalStyles.btnOutline} onPress={onAnother}>
              <Text style={modalStyles.btnOutlineText}>Register Another</Text>
            </TouchableOpacity>
            <TouchableOpacity style={modalStyles.btnPrimary} onPress={onClose}>
              <Text style={modalStyles.btnPrimaryText}>Track Status →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: colors.white, borderRadius: 24, padding: 28, alignItems: 'center' },
  emoji: { fontSize: 50, marginBottom: 12 },
  title: { fontSize: 12, fontWeight: '800', color: colors.teal, letterSpacing: 2, marginBottom: 4 },
  name: { fontSize: 22, fontWeight: '700', color: colors.navy, marginBottom: 16 },
  queueBox: { backgroundColor: colors.navy, borderRadius: 16, padding: 24, width: '100%', alignItems: 'center', marginBottom: 16 },
  queueLabel: { fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '700', letterSpacing: 2 },
  queueNumber: { fontSize: 56, fontWeight: '700', color: colors.white },
  deptName: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 6 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statBox: { flex: 1, backgroundColor: colors.tealPale, borderRadius: 14, padding: 16, alignItems: 'center' },
  statNum: { fontSize: 28, fontWeight: '700', color: colors.teal },
  statLabel: { fontSize: 12, color: colors.gray600, fontWeight: '600' },
  buttonRow: { flexDirection: 'row', gap: 12, width: '100%' },
  btnOutline: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 2, borderColor: colors.gray200, alignItems: 'center' },
  btnOutlineText: { fontWeight: '600', color: colors.gray600 },
  btnPrimary: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center' },
  btnPrimaryText: { fontWeight: '600', color: colors.white },
});

export default function JoinQueueScreen() {
  const navigation = useNavigation();
  const [form, setForm] = useState({ patient_name: '', phone: '', department_id: '' });
  const [departments, setDepts] = useState([]);
  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sampleIdx, setSampleIdx] = useState(0);

  useEffect(() => {
    adminAPI.getDepartments().then((r) => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  const fillSample = () => {
    const s = SAMPLE_PATIENTS[sampleIdx % SAMPLE_PATIENTS.length];
    setForm((f) => ({ ...f, patient_name: s.name, phone: s.phone }));
    setSampleIdx((i) => i + 1);
    setError('');
  };

  const handleSubmit = async () => {
    setError('');
    if (!form.patient_name.trim()) return setError('Please enter your full name');
    if (!form.department_id) return setError('Please select a department');
    setLoading(true);
    try {
      const res = await queueAPI.join({ ...form, source: 'mobile' });
      const deptObj = departments.find((d) => String(d.id) === String(form.department_id));
      setResult({ ...res.data, department_name: deptObj?.name });
      setShowModal(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join queue. Check your connection.');
    }
    setLoading(false);
  };

  const deptObj = departments.find((d) => String(d.id) === form.department_id);
  const isSuccess = error.startsWith('✅');

  return (
    <>
      {showModal && result && (
        <SuccessModal
          result={result}
          onClose={() => {
            setShowModal(false);
            setResult(null);
            navigation.navigate('Status');
          }}
          onAnother={() => {
            setShowModal(false);
            setResult(null);
            setForm({ patient_name: '', phone: '', department_id: '' });
            setError('');
          }}
        />
      )}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerEmoji}>🏥</Text>
          <Text style={styles.headerTitle}>Join the Queue</Text>
          <Text style={styles.headerSub}>Get your virtual token — no waiting in line</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sampleRow}>
            <Text style={styles.sampleLabel}>🧪 Try sample patient</Text>
            <TouchableOpacity style={styles.sampleBtn} onPress={fillSample}>
              <Text style={styles.sampleBtnText}>Fill Sample</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            placeholderTextColor={colors.gray400}
            value={form.patient_name}
            onChangeText={(t) => setForm({ ...form, patient_name: t })}
          />

          <Text style={styles.label}>Phone (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="+91 98765 43210"
            placeholderTextColor={colors.gray400}
            value={form.phone}
            onChangeText={(t) => setForm({ ...form, phone: t })}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Department *</Text>
          <View style={styles.pickerWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptScroll}>
              {departments.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.deptChip, form.department_id === String(d.id) && styles.deptChipActive]}
                  onPress={() => setForm({ ...form, department_id: String(d.id) })}
                >
                  <Text style={[styles.deptChipText, form.department_id === String(d.id) && styles.deptChipTextActive]}>{d.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          {deptObj && (
            <View style={styles.deptInfo}>
              <Text style={styles.deptInfoText}>📍 {deptObj.name} · avg {deptObj.avg_consultation_time} min</Text>
            </View>
          )}

          {error ? (
            <View style={[styles.errorBox, isSuccess && styles.successBox]}>
              <Text style={[styles.errorText, isSuccess && styles.successText]}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={[styles.submitBtn, loading && styles.submitBtnDisabled]} onPress={handleSubmit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitBtnText}>🎟️ Get My Queue Token</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.navy },
  container: { padding: 24, paddingBottom: 40 },
  header: { alignItems: 'center', marginBottom: 24 },
  headerEmoji: { fontSize: 48, marginBottom: 8 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: colors.white },
  headerSub: { color: 'rgba(255,255,255,0.6)', marginTop: 8, fontSize: 15 },
  card: { backgroundColor: colors.white, borderRadius: 20, padding: 24, marginBottom: 16 },
  sampleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, padding: 12, backgroundColor: colors.tealPale, borderRadius: 10 },
  sampleLabel: { fontSize: 13, color: colors.teal, fontWeight: '600' },
  sampleBtn: { backgroundColor: colors.teal, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  sampleBtnText: { color: colors.white, fontSize: 12, fontWeight: '600' },
  label: { fontWeight: '600', fontSize: 14, color: colors.gray700, marginBottom: 6 },
  input: { borderWidth: 2, borderColor: colors.gray200, borderRadius: 8, padding: 14, fontSize: 16, marginBottom: 16 },
  pickerWrap: { marginBottom: 8 },
  deptScroll: { marginHorizontal: -4 },
  deptChip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.08)', marginRight: 8 },
  deptChipActive: { borderColor: colors.teal, backgroundColor: 'rgba(14,165,160,0.25)' },
  deptChipText: { color: colors.white, fontWeight: '600', fontSize: 14 },
  deptChipTextActive: { color: colors.white },
  deptInfo: { marginTop: 8, padding: 10, backgroundColor: colors.tealPale, borderRadius: 8 },
  deptInfoText: { fontSize: 13, color: colors.teal },
  errorBox: { backgroundColor: colors.redLight, padding: 12, borderRadius: 8, marginBottom: 16 },
  successBox: { backgroundColor: colors.greenLight },
  errorText: { color: colors.red, fontSize: 14 },
  successText: { color: '#065f46' },
  submitBtn: { backgroundColor: colors.navy, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});
