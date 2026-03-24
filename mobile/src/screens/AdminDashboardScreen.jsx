import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { queueAPI, adminAPI, qrAPI } from '../utils/api';
import { colors } from '../theme';

function useStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    const fetch = async () => {
      try {
        const r = await queueAPI.getStats();
        setStats(r.data.stats);
      } catch (e) {}
    };
    fetch();
    const i = setInterval(fetch, 5000);
    return () => clearInterval(i);
  }, []);
  return stats;
}

const tabs = ['overview', 'doctors', 'queue', 'qr'];
const tabLabels = { overview: '📊 Overview', doctors: '👨‍⚕️ Doctors', queue: '📋 Queue', qr: '📱 QR' };

export default function AdminDashboardScreen() {
  const [tab, setTab] = useState('overview');
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepts] = useState([]);
  const [fullQueue, setFullQueue] = useState([]);
  const [newDoctor, setNewDoctor] = useState({ name: '', department_id: '' });
  const [qrCode, setQrCode] = useState('');
  const [qrDept, setQrDept] = useState('');
  const [toast, setToast] = useState('');
  const stats = useStats();

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const load = async () => {
    try {
      const [d, doc, q] = await Promise.all([adminAPI.getDepartments(), adminAPI.getDoctors(), adminAPI.getFullQueue()]);
      setDepts(d.data.departments || []);
      setDoctors(doc.data.doctors || []);
      setFullQueue(q.data.queue || []);
    } catch (e) {}
  };

  useEffect(() => {
    load();
  }, []);

  const handleReset = () => {
    Alert.alert('Reset Queue', 'Reset entire queue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: async () => {
        await queueAPI.reset();
        showToast('🔄 Queue reset!');
        load();
      }},
    ]);
  };

  const handleAddDoctor = async () => {
    try {
      await adminAPI.addDoctor(newDoctor);
      setNewDoctor({ name: '', department_id: '' });
      showToast('✅ Doctor added!');
      load();
    } catch {
      showToast('❌ Failed to add doctor');
    }
  };

  const handleDeleteDoctor = (doc) => {
    Alert.alert('Delete', 'Delete this doctor?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await adminAPI.deleteDoctor(doc.id);
        load();
      }},
    ]);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>⚙️ Admin Dashboard</Text>
          <Text style={styles.subtitle}>Manage hospital queue</Text>
        </View>
        <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
          <Text style={styles.resetBtnText}>🔄 Reset</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabRow}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{tabLabels[t]}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'overview' && stats && (
        <>
          <View style={styles.statsRow}>
            <View style={[styles.statCard, { backgroundColor: colors.amberLight }]}>
              <Text style={styles.statEmoji}>⏳</Text>
              <Text style={[styles.statNum, { color: colors.amber }]}>{stats.waiting}</Text>
              <Text style={styles.statLabel}>Waiting</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.greenLight }]}>
              <Text style={styles.statEmoji}>🔔</Text>
              <Text style={[styles.statNum, { color: colors.green }]}>{stats.current}</Text>
              <Text style={styles.statLabel}>Serving</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.tealPale }]}>
              <Text style={styles.statEmoji}>✅</Text>
              <Text style={[styles.statNum, { color: colors.navy }]}>{stats.completed_today}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>By Department</Text>
            {(stats.by_department || []).map((d) => (
              <View key={d.name} style={styles.deptRow}>
                <Text style={styles.deptName}>{d.name}</Text>
                <View style={styles.badge}><Text style={styles.badgeText}>{d.count} waiting</Text></View>
              </View>
            ))}
          </View>
        </>
      )}

      {tab === 'doctors' && (
        <>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Add Doctor</Text>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Dr. Full Name"
              placeholderTextColor={colors.gray400}
              value={newDoctor.name}
              onChangeText={(t) => setNewDoctor({ ...newDoctor, name: t })}
            />
            <Text style={styles.label}>Department</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {departments.map((d) => (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.chip, newDoctor.department_id === String(d.id) && styles.chipActive]}
                  onPress={() => setNewDoctor({ ...newDoctor, department_id: String(d.id) })}
                >
                  <Text style={[styles.chipText, newDoctor.department_id === String(d.id) && styles.chipTextActive]}>{d.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAddDoctor}>
              <Text style={styles.primaryBtnText}>➕ Add Doctor</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Doctors ({doctors.length})</Text>
            {doctors.map((d) => (
              <View key={d.id} style={styles.doctorRow}>
                <View>
                  <Text style={styles.doctorName}>{d.name}</Text>
                  <Text style={styles.doctorDept}>{d.department_name}</Text>
                </View>
                <TouchableOpacity style={styles.delBtn} onPress={() => handleDeleteDoctor(d)}>
                  <Text style={styles.delBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </>
      )}

      {tab === 'queue' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>All Patients Today ({fullQueue.length})</Text>
          {fullQueue.map((p) => (
            <View key={p.id} style={styles.queueRow}>
              <Text style={styles.qNum}>#{p.queue_number}</Text>
              <Text style={styles.qName}>{p.patient_name}</Text>
              <Text style={styles.qDept}>{p.department_name}</Text>
              <View style={[styles.badge, styles.badgeSm]}><Text style={styles.badgeText}>{p.status}</Text></View>
            </View>
          ))}
        </View>
      )}

      {tab === 'qr' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Generate QR Code</Text>
          <Text style={styles.label}>Department</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity style={[styles.chip, !qrDept && styles.chipActive]} onPress={() => setQrDept('')}>
              <Text style={[styles.chipText, !qrDept && styles.chipTextActive]}>All</Text>
            </TouchableOpacity>
            {departments.map((d) => (
              <TouchableOpacity
                key={d.id}
                style={[styles.chip, qrDept === String(d.id) && styles.chipActive]}
                onPress={() => setQrDept(String(d.id))}
              >
                <Text style={[styles.chipText, qrDept === String(d.id) && styles.chipTextActive]}>{d.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={async () => {
              try {
                const r = await qrAPI.generate(qrDept);
                setQrCode(r.data.qr);
              } catch (e) {}
            }}
          >
            <Text style={styles.primaryBtnText}>📱 Generate QR</Text>
          </TouchableOpacity>
          {qrCode ? (
            <View style={styles.qrWrap}>
              <Text style={styles.qrHint}>QR URL generated. Use backend to serve image.</Text>
              <Text style={styles.qrUrl} numberOfLines={2}>{qrCode}</Text>
            </View>
          ) : null}
        </View>
      )}

      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { padding: 24, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 22, fontWeight: '700', color: colors.navy },
  subtitle: { color: colors.gray500, marginTop: 4 },
  resetBtn: { backgroundColor: colors.red, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  resetBtnText: { color: colors.white, fontWeight: '600', fontSize: 13 },
  tabRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  tab: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, backgroundColor: colors.white },
  tabActive: { backgroundColor: colors.navy },
  tabText: { color: colors.gray600, fontWeight: '600', fontSize: 14 },
  tabTextActive: { color: colors.white },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: { flex: 1, padding: 20, borderRadius: 16 },
  statEmoji: { fontSize: 24, marginBottom: 8 },
  statNum: { fontSize: 28, fontWeight: '700' },
  statLabel: { fontSize: 12, color: colors.gray500, fontWeight: '600', marginTop: 4 },
  card: { backgroundColor: colors.white, borderRadius: 16, padding: 24, marginBottom: 16 },
  cardTitle: { fontWeight: '700', color: colors.navy, marginBottom: 16 },
  label: { fontWeight: '600', fontSize: 14, color: colors.gray700, marginBottom: 6 },
  input: { borderWidth: 2, borderColor: colors.gray200, borderRadius: 8, padding: 14, marginBottom: 16 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, marginRight: 8, backgroundColor: colors.gray100 },
  chipActive: { backgroundColor: colors.navy },
  chipText: { color: colors.gray700, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  primaryBtn: { backgroundColor: colors.navy, padding: 14, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: colors.white, fontWeight: '700' },
  deptRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  deptName: { fontWeight: '500' },
  badge: { backgroundColor: colors.amberLight, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  badgeSm: { backgroundColor: colors.gray100 },
  badgeText: { fontSize: 12, fontWeight: '600', color: '#92400e' },
  doctorRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  doctorName: { fontWeight: '600' },
  doctorDept: { fontSize: 13, color: colors.gray500 },
  delBtn: { backgroundColor: colors.redLight, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  delBtnText: { color: colors.red, fontWeight: '600' },
  queueRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  qNum: { fontWeight: '700', color: colors.navy, width: 48 },
  qName: { flex: 1 },
  qDept: { fontSize: 13, color: colors.gray500, width: 80 },
  qrWrap: { marginTop: 16, padding: 12, backgroundColor: colors.gray50, borderRadius: 8 },
  qrHint: { fontSize: 13, color: colors.gray500, marginBottom: 8 },
  qrUrl: { fontSize: 11, color: colors.gray600 },
  toast: { position: 'absolute', bottom: 24, left: 24, right: 24, backgroundColor: colors.navy, padding: 14, borderRadius: 12, alignItems: 'center' },
  toastText: { color: colors.white, fontWeight: '600', fontSize: 14 },
});
