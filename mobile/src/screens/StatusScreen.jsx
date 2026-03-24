import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { queueAPI, adminAPI } from '../utils/api';
import { colors } from '../theme';

export default function StatusScreen() {
  const [form, setForm] = useState({ queue_number: '', department_id: '' });
  const [status, setStatus] = useState(null);
  const [departments, setDepts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    adminAPI.getDepartments().then((r) => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!status || status.patient?.status === 'completed') return;
    const interval = setInterval(async () => {
      try {
        const res = await queueAPI.getStatus(form.queue_number, form.department_id);
        setStatus(res.data);
      } catch (e) {}
    }, 5000);
    return () => clearInterval(interval);
  }, [status, form.queue_number, form.department_id]);

  const handleCheck = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await queueAPI.getStatus(form.queue_number, form.department_id);
      setStatus(res.data);
    } catch {
      setError('Queue number not found. Please check and try again.');
    }
    setLoading(false);
  };

  const statusColors = { waiting: colors.amber, current: colors.green, completed: colors.gray500 };
  const statusLabels = { waiting: '⏳ Waiting', current: '🔔 Being Called Now!', completed: '✅ Completed' };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Check Your Status</Text>
      <Text style={styles.subtitle}>Enter your queue number to see your live position</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Queue Number</Text>
        <TextInput
          style={[styles.input, styles.inputCenter]}
          placeholder="e.g. 42"
          placeholderTextColor={colors.gray400}
          value={form.queue_number}
          onChangeText={(t) => setForm({ ...form, queue_number: t })}
          keyboardType="number-pad"
        />
        <Text style={styles.label}>Department</Text>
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
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
          </View>
        ) : null}
        <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleCheck} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>🔍 Check My Status</Text>}
        </TouchableOpacity>
      </View>

      {status && (
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <View>
              <Text style={styles.statusLabel}>Patient</Text>
              <Text style={styles.patientName}>{status.patient.patient_name}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.statusLabel}>Queue #</Text>
              <Text style={styles.queueNum}>#{status.patient.queue_number}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColors[status.patient.status] + '20', borderColor: statusColors[status.patient.status] }]}>
            <Text style={[styles.statusBadgeText, { color: statusColors[status.patient.status] }]}>
              {statusLabels[status.patient.status] || status.patient.status}
            </Text>
          </View>
          {status.patient.status === 'waiting' && (
            <View style={styles.statsRow}>
              <View style={styles.miniStat}>
                <Text style={styles.miniStatNum}>{status.position}</Text>
                <Text style={styles.miniStatLabel}>AHEAD IN QUEUE</Text>
              </View>
              <View style={[styles.miniStat, { backgroundColor: colors.amberLight }]}>
                <Text style={[styles.miniStatNum, { color: '#92400e' }]}>~{status.estimated_wait}</Text>
                <Text style={[styles.miniStatLabel, { color: '#92400e' }]}>MIN WAIT</Text>
              </View>
            </View>
          )}
          <Text style={styles.autoRefresh}>🔄 Auto-refreshes every 5 seconds</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.gray50 },
  container: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', color: colors.navy, marginBottom: 4 },
  subtitle: { color: colors.gray500, marginBottom: 24 },
  card: { backgroundColor: colors.white, borderRadius: 16, padding: 24, marginBottom: 16 },
  label: { fontWeight: '600', fontSize: 14, color: colors.gray700, marginBottom: 6 },
  input: { borderWidth: 2, borderColor: colors.gray200, borderRadius: 8, padding: 14, fontSize: 18, marginBottom: 16 },
  inputCenter: { textAlign: 'center', fontWeight: '700' },
  deptScroll: { marginBottom: 16 },
  deptChip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, marginRight: 8, backgroundColor: colors.gray100 },
  deptChipActive: { backgroundColor: colors.teal, borderWidth: 2, borderColor: colors.teal },
  deptChipText: { color: colors.gray700, fontWeight: '600' },
  deptChipTextActive: { color: colors.white },
  errorBox: { backgroundColor: colors.redLight, padding: 12, borderRadius: 8, marginBottom: 16 },
  errorText: { color: colors.red, fontSize: 14 },
  btn: { backgroundColor: colors.teal, padding: 16, borderRadius: 12, alignItems: 'center' },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  statusLabel: { fontSize: 12, color: colors.gray500, fontWeight: '600' },
  patientName: { fontSize: 20, fontWeight: '700', color: colors.navy },
  queueNum: { fontSize: 36, fontWeight: '700', color: colors.navy },
  statusBadge: { borderWidth: 2, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16 },
  statusBadgeText: { fontWeight: '700', fontSize: 18 },
  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  miniStat: { flex: 1, backgroundColor: colors.tealPale, borderRadius: 12, padding: 20, alignItems: 'center' },
  miniStatNum: { fontSize: 32, fontWeight: '700', color: colors.teal },
  miniStatLabel: { fontSize: 12, color: colors.gray600, fontWeight: '600' },
  autoRefresh: { fontSize: 12, color: colors.gray400, textAlign: 'center' },
});
