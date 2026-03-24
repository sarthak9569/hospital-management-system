import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, FlatList, Alert } from 'react-native';
import { queueAPI, adminAPI } from '../utils/api';
import { colors } from '../theme';

export default function DoctorDashboardScreen() {
  const [selectedDept, setSelectedDept] = useState('');
  const [queue, setQueue] = useState([]);
  const [departments, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchQueue = useCallback(async () => {
    try {
      const res = await queueAPI.getQueue(selectedDept);
      setQueue(res.data.queue || []);
    } catch (e) {}
    finally {
      setLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    adminAPI.getDepartments().then((r) => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchQueue();
    const i = setInterval(fetchQueue, 5000);
    return () => clearInterval(i);
  }, [fetchQueue]);

  const handleComplete = async (id, name) => {
    setCompleting(id);
    try {
      const res = await queueAPI.complete(id);
      const next = res.data.next_patient;
      showToast(next ? `✅ ${name} done. Now: ${next.patient_name} (#${next.queue_number})` : `✅ ${name} done. Queue empty!`);
      fetchQueue();
    } catch {
      showToast('Error completing patient');
    }
    setCompleting(null);
  };

  const handleCallNext = async () => {
    try {
      await queueAPI.callNext(selectedDept);
      fetchQueue();
    } catch (e) {}
  };

  const currentPatient = queue.find((q) => q.status === 'current');
  const waitingPatients = queue.filter((q) => q.status === 'waiting');

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>👨‍⚕️ Doctor Dashboard</Text>
          <Text style={styles.subtitle}>Auto-refreshes every 5s</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptScroll}>
          <TouchableOpacity style={[styles.deptChip, !selectedDept && styles.deptChipActive]} onPress={() => setSelectedDept('')}>
            <Text style={[styles.deptChipText, !selectedDept && styles.deptChipTextActive]}>All</Text>
          </TouchableOpacity>
          {departments.map((d) => (
            <TouchableOpacity
              key={d.id}
              style={[styles.deptChip, selectedDept === String(d.id) && styles.deptChipActive]}
              onPress={() => setSelectedDept(String(d.id))}
            >
              <Text style={[styles.deptChipText, selectedDept === String(d.id) && styles.deptChipTextActive]}>{d.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.nowServing}>
        <Text style={styles.nowServingLabel}>NOW SERVING</Text>
        {currentPatient ? (
          <View style={styles.currentRow}>
            <View>
              <Text style={styles.currentNum}>#{currentPatient.queue_number}</Text>
              <Text style={styles.currentName}>{currentPatient.patient_name}</Text>
              <Text style={styles.currentMeta}>{currentPatient.department_name} · {currentPatient.phone || 'No phone'}</Text>
            </View>
            <TouchableOpacity
              style={[styles.completeBtn, completing === currentPatient.id && styles.completeBtnDisabled]}
              onPress={() => handleComplete(currentPatient.id, currentPatient.patient_name)}
              disabled={completing === currentPatient.id}
            >
              <Text style={styles.completeBtnText}>{completing === currentPatient.id ? '...' : '✓ Mark Complete'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyServing}>
            <Text style={styles.emptyEmoji}>😴</Text>
            <Text style={styles.emptyText}>No patient currently being served</Text>
            {waitingPatients.length > 0 && (
              <TouchableOpacity style={styles.callNextBtn} onPress={handleCallNext}>
                <Text style={styles.callNextBtnText}>📣 Call Next Patient</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Waiting ({waitingPatients.length})</Text>
          {waitingPatients.length > 0 && !currentPatient && (
            <TouchableOpacity style={styles.smBtn} onPress={handleCallNext}>
              <Text style={styles.smBtnText}>📣 Call Next</Text>
            </TouchableOpacity>
          )}
        </View>
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.teal} />
          </View>
        ) : waitingPatients.length === 0 ? (
          <View style={styles.emptyQueue}>
            <Text style={styles.emptyQueueEmoji}>🎉</Text>
            <Text style={styles.emptyQueueText}>Queue is empty!</Text>
          </View>
        ) : (
          waitingPatients.map((p, i) => (
            <View key={p.id} style={styles.waitRow}>
              <View style={styles.waitInfo}>
                <Text style={styles.waitNum}>#{p.queue_number}</Text>
                <Text style={styles.waitName}>{p.patient_name}</Text>
                <Text style={styles.waitMeta}>{p.department_name} · ~{p.estimated_wait} min</Text>
              </View>
              {i === 0 && !currentPatient && (
                <TouchableOpacity
                  style={[styles.callBtn, completing === p.id && styles.callBtnDisabled]}
                  onPress={() => handleComplete(p.id, p.patient_name)}
                  disabled={completing === p.id}
                >
                  <Text style={styles.callBtnText}>Call</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>

      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.gray50 },
  container: { padding: 24, paddingBottom: 40 },
  headerRow: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: '700', color: colors.navy },
  subtitle: { color: colors.gray500, marginTop: 4 },
  deptScroll: { marginTop: 12 },
  deptChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10, marginRight: 8, backgroundColor: colors.gray100 },
  deptChipActive: { backgroundColor: colors.teal },
  deptChipText: { color: colors.gray700, fontWeight: '600' },
  deptChipTextActive: { color: colors.white },
  nowServing: { backgroundColor: colors.navy, borderRadius: 16, padding: 24, marginBottom: 16 },
  nowServingLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.6)', letterSpacing: 2, marginBottom: 12 },
  currentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  currentNum: { fontSize: 40, fontWeight: '700', color: colors.white },
  currentName: { fontSize: 18, fontWeight: '600', color: colors.white, marginTop: 4 },
  currentMeta: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 4 },
  completeBtn: { backgroundColor: colors.teal, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12 },
  completeBtnDisabled: { opacity: 0.6 },
  completeBtnText: { color: colors.white, fontWeight: '700' },
  emptyServing: { alignItems: 'center', paddingVertical: 12 },
  emptyEmoji: { fontSize: 36, marginBottom: 8 },
  emptyText: { color: colors.white, fontSize: 16 },
  callNextBtn: { backgroundColor: colors.teal, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, marginTop: 14 },
  callNextBtnText: { color: colors.white, fontWeight: '700' },
  card: { backgroundColor: colors.white, borderRadius: 16, padding: 0, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  cardTitle: { fontWeight: '700', color: colors.navy },
  smBtn: { backgroundColor: colors.teal, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  smBtnText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  loadingWrap: { padding: 40, alignItems: 'center' },
  emptyQueue: { padding: 48, alignItems: 'center' },
  emptyQueueEmoji: { fontSize: 36, marginBottom: 8 },
  emptyQueueText: { fontWeight: '600', color: colors.gray400 },
  waitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  waitInfo: {},
  waitNum: { fontSize: 18, fontWeight: '700', color: colors.navy },
  waitName: { fontWeight: '600', color: colors.gray800 },
  waitMeta: { fontSize: 13, color: colors.gray500, marginTop: 2 },
  callBtn: { backgroundColor: colors.teal, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  callBtnDisabled: { opacity: 0.6 },
  callBtnText: { color: colors.white, fontWeight: '600' },
  toast: { position: 'absolute', bottom: 24, left: 24, right: 24, backgroundColor: colors.green, padding: 14, borderRadius: 12, alignItems: 'center' },
  toastText: { color: colors.white, fontWeight: '600', fontSize: 14 },
});
