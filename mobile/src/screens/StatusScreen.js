import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, shadow } from '../utils/theme';
import { queueAPI, adminAPI } from '../utils/api';

export default function StatusScreen({ route }) {
  const prefillQN = route.params?.queue_number;
  const prefillDept = route.params?.department_id;

  const [queueNum, setQueueNum] = useState(prefillQN ? String(prefillQN) : '');
  const [deptId, setDeptId] = useState(prefillDept ? String(prefillDept) : '');
  const [departments, setDepts] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const pulse = React.useRef(new Animated.Value(1)).current;

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
    if (prefillQN && prefillDept) checkStatus(prefillQN, prefillDept);
  }, []);

  useEffect(() => {
    if (!status || status.patient?.status === 'completed') return;
    const anim = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.05, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]));
    anim.start();
    const interval = setInterval(() => checkStatus(queueNum, deptId), 8000);
    return () => { anim.stop(); clearInterval(interval); };
  }, [status]);

  const checkStatus = async (qn, dept) => {
    if (!qn || !dept) return;
    setLoading(true);
    try {
      const res = await queueAPI.getStatus(qn, dept);
      setStatus(res.data);
    } catch {
      Alert.alert('Not Found', 'Queue number not found. Please check and try again.');
    }
    setLoading(false);
  };

  const statusConfig = {
    waiting: { color: colors.amber, bg: colors.amberLight, label: '⏳ Waiting', icon: '⏳' },
    current: { color: colors.green, bg: colors.greenLight, label: '🔔 Being Called Now!', icon: '🔔' },
    completed: { color: colors.gray500, bg: colors.gray100, label: '✅ Completed', icon: '✅' },
  };
  const sc = status ? (statusConfig[status.patient?.status] || statusConfig.waiting) : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📋 Queue Status</Text>
          <Text style={styles.headerSub}>Track your live position</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Queue Number</Text>
          <TextInput style={styles.numInput} placeholder="e.g. 42" placeholderTextColor={colors.gray400}
            keyboardType="number-pad" value={queueNum} onChangeText={setQueueNum} />

          <Text style={[styles.label, { marginTop: 16 }]}>Department</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {departments.map(d => (
                <TouchableOpacity key={d.id}
                  style={[styles.deptChip, deptId === String(d.id) && styles.deptChipActive]}
                  onPress={() => setDeptId(String(d.id))}>
                  <Text style={[styles.deptChipText, deptId === String(d.id) && { color: 'white' }]}>{d.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <TouchableOpacity style={[styles.checkBtn, loading && { opacity: 0.6 }]}
            onPress={() => checkStatus(queueNum, deptId)} disabled={loading}>
            <Text style={styles.checkBtnText}>{loading ? 'Checking...' : '🔍 Check My Status'}</Text>
          </TouchableOpacity>
        </View>

        {status && sc && (
          <Animated.View style={[styles.resultCard, { transform: [{ scale: status.patient?.status === 'current' ? pulse : 1 }] }]}>
            <View style={styles.resultTop}>
              <View>
                <Text style={styles.resultName}>{status.patient.patient_name}</Text>
                <Text style={styles.resultDept}>{status.patient.department_name}</Text>
              </View>
              <Text style={styles.resultQueueNum}>#{status.patient.queue_number}</Text>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: sc.bg, borderColor: sc.color }]}>
              <Text style={[styles.statusBadgeText, { color: sc.color }]}>{sc.label}</Text>
            </View>

            {status.patient.status === 'waiting' && (
              <View style={styles.statsRow}>
                <View style={[styles.statCard, { backgroundColor: colors.tealPale }]}>
                  <Text style={[styles.statNum, { color: colors.teal }]}>{status.position}</Text>
                  <Text style={styles.statLabel}>Ahead in Queue</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.amberLight }]}>
                  <Text style={[styles.statNum, { color: '#92400e' }]}>~{status.estimated_wait}m</Text>
                  <Text style={styles.statLabel}>Wait Time</Text>
                </View>
              </View>
            )}

            {status.patient.status === 'current' && (
              <View style={[styles.callNowBox, { backgroundColor: colors.greenLight, borderColor: colors.green }]}>
                <Text style={{ fontSize: 32, marginBottom: 4 }}>🔔</Text>
                <Text style={{ color: '#065f46', fontSize: 18, fontWeight: '800', textAlign: 'center' }}>Your Turn Now!</Text>
                <Text style={{ color: '#065f46', fontSize: 14, textAlign: 'center', marginTop: 4 }}>Please proceed to the doctor's room.</Text>
              </View>
            )}

            <Text style={styles.autoRefresh}>🔄 Auto-refreshes every 8 seconds</Text>
          </Animated.View>
        )}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray50 },
  container: { flex: 1 },
  header: { backgroundColor: '#6366f1', padding: spacing.lg },
  headerTitle: { fontSize: 26, fontWeight: '800', color: 'white' },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 4 },
  form: { padding: spacing.md },
  label: { fontSize: 13, fontWeight: '700', color: colors.gray700, marginBottom: 6 },
  numInput: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 2, borderColor: colors.gray200, padding: 16, fontSize: 32, color: colors.navy, fontWeight: '800', textAlign: 'center' },
  deptChip: { backgroundColor: colors.white, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 2, borderColor: colors.gray200 },
  deptChipActive: { backgroundColor: '#6366f1', borderColor: '#6366f1' },
  deptChipText: { fontSize: 13, fontWeight: '600', color: colors.navy },
  checkBtn: { backgroundColor: '#6366f1', borderRadius: radius.lg, padding: 16, alignItems: 'center', marginTop: 20, ...shadow.md },
  checkBtnText: { color: 'white', fontSize: 16, fontWeight: '700' },
  resultCard: { margin: spacing.md, backgroundColor: colors.white, borderRadius: radius.xl, padding: 24, ...shadow.lg, borderWidth: 1, borderColor: colors.gray100 },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  resultName: { fontSize: 20, fontWeight: '700', color: colors.navy },
  resultDept: { fontSize: 13, color: colors.gray500, marginTop: 2 },
  resultQueueNum: { fontSize: 36, fontWeight: '800', color: colors.navy },
  statusBadge: { borderRadius: radius.lg, padding: 14, borderWidth: 2, alignItems: 'center', marginBottom: 16 },
  statusBadgeText: { fontSize: 18, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  statCard: { flex: 1, borderRadius: radius.md, padding: 16, alignItems: 'center' },
  statNum: { fontSize: 32, fontWeight: '800' },
  statLabel: { fontSize: 12, color: colors.gray600, fontWeight: '600', marginTop: 2 },
  callNowBox: { borderRadius: radius.lg, padding: 20, borderWidth: 2, alignItems: 'center', marginBottom: 12 },
  autoRefresh: { textAlign: 'center', color: colors.gray400, fontSize: 12, marginTop: 8 },
});
