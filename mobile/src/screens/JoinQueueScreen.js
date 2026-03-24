import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Modal, Animated, Vibration } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, shadow } from '../utils/theme';
import { adminAPI, queueAPI } from '../utils/api';
import { useQueueNotification, registerForPushNotifications } from '../hooks/useNotification';

function SuccessModal({ visible, result, onClose, onTrack }) {
  const scale = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Vibration.vibrate([0, 100, 50, 100]);
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 50, friction: 6 }).start();
    } else {
      scale.setValue(0);
    }
  }, [visible]);

  if (!result) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <Animated.View style={[styles.modalBox, { transform: [{ scale }] }]}>
          {/* Checkmark */}
          <View style={styles.checkCircle}>
            <Text style={{ fontSize: 44 }}>✅</Text>
          </View>

          <Text style={styles.successLabel}>REGISTRATION SUCCESSFUL!</Text>
          <Text style={styles.welcomeText}>Welcome, {result.patient_name}!</Text>
          <Text style={styles.successSub}>You are now in the queue. Please go to the waiting area.</Text>

          {/* Big queue number */}
          <View style={styles.queueNumBox}>
            <Text style={styles.queueNumLabel}>YOUR QUEUE NUMBER</Text>
            <Text style={styles.queueNumBig}>#{result.queue_number}</Text>
            {result.department_name && (
              <Text style={styles.queueDept}>{result.department_name}</Text>
            )}
          </View>

          {/* Stats */}
          <View style={styles.statsRow2}>
            <View style={[styles.statBox2, { backgroundColor: colors.tealPale }]}>
              <Text style={[styles.statNum2, { color: colors.teal }]}>{result.position}</Text>
              <Text style={styles.statLab2}>Ahead</Text>
            </View>
            <View style={[styles.statBox2, { backgroundColor: colors.amberLight }]}>
              <Text style={[styles.statNum2, { color: '#92400e' }]}>~{result.estimated_wait}m</Text>
              <Text style={styles.statLab2}>Wait</Text>
            </View>
          </View>

          {/* Notification note */}
          <View style={styles.notifNote}>
            <Text style={styles.notifNoteText}>🔔 You'll be notified when only 5 patients are ahead of you. Keep the app open!</Text>
          </View>

          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.btnSecondary} onPress={onClose}>
              <Text style={styles.btnSecondaryText}>Register Another</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={onTrack}>
              <Text style={styles.btnPrimaryText}>Track Status →</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function JoinQueueScreen({ route, navigation }) {
  const prefillDept = route.params?.department_id;
  const prefillDeptName = route.params?.department_name;

  const [form, setForm] = useState({ patient_name: '', phone: '', department_id: prefillDept ? String(prefillDept) : '' });
  const [departments, setDepts] = useState([]);
  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifyEnabled, setNotifyEnabled] = useState(false);

  const { nearAlert, clearAlert } = useQueueNotification(result?.queue_number, form.department_id, notifyEnabled);

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
    registerForPushNotifications();
  }, []);

  useEffect(() => {
    if (nearAlert) {
      Alert.alert(
        '🔔 Almost Your Turn!',
        `Only ${nearAlert.diff} patient${nearAlert.diff === 1 ? '' : 's'} before queue #${result?.queue_number}. Please be ready!`,
        [{ text: 'OK', onPress: clearAlert }]
      );
    }
  }, [nearAlert]);

  const handleSubmit = async () => {
    if (!form.patient_name.trim()) return Alert.alert('Missing Info', 'Please enter your full name');
    if (!form.department_id) return Alert.alert('Missing Info', 'Please select a department');
    setLoading(true);
    try {
      const res = await queueAPI.join({ ...form, source: 'mobile' });
      const dept = departments.find(d => String(d.id) === form.department_id);
      setResult({ ...res.data, department_name: dept?.name || prefillDeptName });
      setShowModal(true);
      setNotifyEnabled(true);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.error || 'Failed to join queue. Check your connection.');
    }
    setLoading(false);
  };

  const selectedDept = departments.find(d => String(d.id) === form.department_id);

  return (
    <SafeAreaView style={styles.safeArea}>
      <SuccessModal
        visible={showModal}
        result={result}
        onClose={() => { setShowModal(false); setResult(null); setForm({ patient_name: '', phone: '', department_id: '' }); setNotifyEnabled(false); }}
        onTrack={() => { setShowModal(false); navigation.navigate('Status', { queue_number: result?.queue_number, department_id: form.department_id }); }}
      />

      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🎟️ Join Queue</Text>
          <Text style={styles.headerSub}>Fill in your details to get a queue token</Text>
        </View>

        {/* QR hint */}
        <TouchableOpacity style={styles.qrHint} onPress={() => navigation.navigate('QRScanner', { onScan: true })}>
          <Text style={styles.qrHintIcon}>📷</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.qrHintTitle}>Scan QR at the Department</Text>
            <Text style={styles.qrHintSub}>Auto-selects department from QR code</Text>
          </View>
          <Text style={styles.qrHintArrow}>→</Text>
        </TouchableOpacity>

        <View style={styles.form}>
          {/* Name */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput style={styles.input} placeholder="Enter your full name" placeholderTextColor={colors.gray400}
              value={form.patient_name} onChangeText={v => setForm({ ...form, patient_name: v })} />
          </View>

          {/* Phone */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Phone Number <Text style={{ color: colors.gray400, fontWeight: '400' }}>(Optional)</Text></Text>
            <TextInput style={styles.input} placeholder="+91 98765 43210" placeholderTextColor={colors.gray400}
              keyboardType="phone-pad" value={form.phone} onChangeText={v => setForm({ ...form, phone: v })} />
          </View>

          {/* Department */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Department *</Text>
            {prefillDept && prefillDeptName ? (
              <View style={[styles.input, styles.deptPrefill]}>
                <Text style={{ color: colors.teal, fontWeight: '700' }}>✅ {prefillDeptName}</Text>
                <Text style={{ color: colors.gray500, fontSize: 12, marginTop: 2 }}>Auto-selected from QR scan</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {departments.map(d => (
                    <TouchableOpacity key={d.id}
                      style={[styles.deptChip, form.department_id === String(d.id) && styles.deptChipActive]}
                      onPress={() => setForm({ ...form, department_id: String(d.id) })}>
                      <Text style={[styles.deptChipText, form.department_id === String(d.id) && { color: 'white' }]}>{d.name}</Text>
                      <Text style={[styles.deptChipTime, form.department_id === String(d.id) && { color: 'rgba(255,255,255,0.7)' }]}>~{d.avg_consultation_time}m</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>

          {selectedDept && !prefillDept && (
            <View style={styles.deptInfo}>
              <Text style={styles.deptInfoText}>📍 {selectedDept.name} · Average {selectedDept.avg_consultation_time} minutes per patient</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.6 }]} onPress={handleSubmit} disabled={loading}>
            <Text style={styles.submitBtnText}>{loading ? '⏳ Registering...' : '🎟️ Get My Queue Token'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray50 },
  container: { flex: 1 },
  header: { backgroundColor: colors.navy, padding: spacing.lg, paddingTop: spacing.xl },
  headerTitle: { fontSize: 26, fontWeight: '800', color: 'white' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.55)', marginTop: 4 },
  qrHint: { margin: spacing.md, backgroundColor: colors.tealPale, borderRadius: radius.lg, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: colors.teal },
  qrHintIcon: { fontSize: 28 },
  qrHintTitle: { fontSize: 15, fontWeight: '700', color: colors.navy },
  qrHintSub: { fontSize: 12, color: colors.gray500, marginTop: 2 },
  qrHintArrow: { fontSize: 18, color: colors.teal, fontWeight: '700' },
  form: { padding: spacing.md, gap: 4 },
  formGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '700', color: colors.gray700, marginBottom: 6 },
  input: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 2, borderColor: colors.gray200, padding: 14, fontSize: 15, color: colors.gray800 },
  deptPrefill: { paddingVertical: 12 },
  deptChip: { backgroundColor: colors.white, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 2, borderColor: colors.gray200, alignItems: 'center', minWidth: 110 },
  deptChipActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  deptChipText: { fontSize: 13, fontWeight: '600', color: colors.navy, textAlign: 'center' },
  deptChipTime: { fontSize: 11, color: colors.gray500, marginTop: 2 },
  deptInfo: { backgroundColor: colors.tealPale, borderRadius: radius.sm, padding: 10, marginBottom: 10 },
  deptInfoText: { fontSize: 13, color: colors.teal, fontWeight: '500' },
  submitBtn: { backgroundColor: colors.navy, borderRadius: radius.lg, padding: 18, alignItems: 'center', marginTop: 8, ...shadow.md },
  submitBtnText: { color: 'white', fontSize: 17, fontWeight: '700' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox: { backgroundColor: 'white', borderRadius: 28, padding: 32, width: '100%', alignItems: 'center', maxWidth: 400 },
  checkCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#d1fae5', justifyContent: 'center', alignItems: 'center', marginBottom: 16, ...shadow.md },
  successLabel: { fontSize: 11, fontWeight: '800', color: colors.teal, letterSpacing: 2, marginBottom: 6 },
  welcomeText: { fontSize: 24, fontWeight: '800', color: colors.navy, marginBottom: 4, textAlign: 'center' },
  successSub: { fontSize: 13, color: colors.gray500, textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  queueNumBox: { backgroundColor: colors.navy, borderRadius: 20, padding: 24, width: '100%', alignItems: 'center', marginBottom: 16 },
  queueNumLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, fontWeight: '800', letterSpacing: 3, marginBottom: 4 },
  queueNumBig: { fontSize: 72, fontWeight: '800', color: 'white', lineHeight: 78 },
  queueDept: { color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 4 },
  statsRow2: { flexDirection: 'row', gap: 12, width: '100%', marginBottom: 16 },
  statBox2: { flex: 1, borderRadius: radius.md, padding: 14, alignItems: 'center' },
  statNum2: { fontSize: 28, fontWeight: '800' },
  statLab2: { fontSize: 12, color: colors.gray600, fontWeight: '600', marginTop: 2 },
  notifNote: { backgroundColor: '#f0fdf4', borderRadius: radius.md, padding: 12, width: '100%', marginBottom: 20, borderWidth: 1, borderColor: '#86efac' },
  notifNoteText: { fontSize: 13, color: '#166534', lineHeight: 19, textAlign: 'center' },
  modalBtns: { flexDirection: 'row', gap: 12, width: '100%' },
  btnSecondary: { flex: 1, borderRadius: radius.md, padding: 14, borderWidth: 2, borderColor: colors.gray200, alignItems: 'center' },
  btnSecondaryText: { fontSize: 14, fontWeight: '600', color: colors.gray600 },
  btnPrimary: { flex: 1, borderRadius: radius.md, padding: 14, backgroundColor: colors.teal, alignItems: 'center' },
  btnPrimaryText: { fontSize: 14, fontWeight: '700', color: 'white' },
});
