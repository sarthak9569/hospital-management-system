import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius, shadow, typography } from '../utils/theme';
import { adminAPI, queueAPI } from '../utils/api';

export default function HomeScreen({ navigation }) {
  const [departments, setDepts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [d, s] = await Promise.all([adminAPI.getDepartments(), queueAPI.getStats()]);
        setDepts(d.data.departments || []);
        setStats(s.data.stats);
      } catch (e) {
        Alert.alert('Connection Error', 'Cannot connect to server. Check your network.');
      }
      setLoading(false);
    };
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  const deptIcons = ['🫀','🦴','👶','🧠','👁','👂','🦷','🩺','💊','🩻'];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>CareQueue</Text>
            <Text style={styles.headerSub}>Government District Hospital</Text>
          </View>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        {/* Stats row */}
        {stats && (
          <View style={styles.statsRow}>
            {[
              { label: 'Waiting', value: stats.waiting, color: colors.amber, bg: colors.amberLight },
              { label: 'Serving', value: stats.current, color: colors.green, bg: colors.greenLight },
              { label: 'Done Today', value: stats.completed_today, color: colors.navy, bg: colors.tealPale },
            ].map(s => (
              <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
                <Text style={[styles.statNum, { color: s.color }]}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.navy }]}
            onPress={() => navigation.navigate('JoinQueue')}>
            <Text style={styles.actionIcon}>🎟️</Text>
            <Text style={styles.actionLabel}>Join Queue</Text>
            <Text style={styles.actionSub}>Register online</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.teal }]}
            onPress={() => navigation.navigate('QRScanner')}>
            <Text style={styles.actionIcon}>📷</Text>
            <Text style={styles.actionLabel}>Scan QR</Text>
            <Text style={styles.actionSub}>At department</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#6366f1' }]}
            onPress={() => navigation.navigate('Status')}>
            <Text style={styles.actionIcon}>📋</Text>
            <Text style={styles.actionLabel}>My Status</Text>
            <Text style={styles.actionSub}>Track queue</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]}
            onPress={() => navigation.navigate('IVR')}>
            <Text style={styles.actionIcon}>📞</Text>
            <Text style={styles.actionLabel}>IVR</Text>
            <Text style={styles.actionSub}>By phone</Text>
          </TouchableOpacity>
        </View>

        {/* Departments */}
        <Text style={styles.sectionTitle}>Departments</Text>
        {loading ? (
          <ActivityIndicator color={colors.teal} style={{ margin: 24 }} />
        ) : (
          <View style={styles.deptGrid}>
            {departments.map((d, i) => {
              const deptStat = stats?.by_department?.find(s => s.name === d.name);
              return (
                <TouchableOpacity key={d.id} style={styles.deptCard}
                  onPress={() => navigation.navigate('JoinQueue', { department_id: d.id, department_name: d.name })}>
                  <Text style={styles.deptIcon}>{deptIcons[i % deptIcons.length]}</Text>
                  <Text style={styles.deptName} numberOfLines={2}>{d.name}</Text>
                  <Text style={styles.deptTime}>~{d.avg_consultation_time} min</Text>
                  {deptStat && (
                    <View style={styles.deptBadge}>
                      <Text style={styles.deptBadgeText}>{deptStat.count} waiting</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray50 },
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, paddingBottom: spacing.md, backgroundColor: colors.navy },
  headerTitle: { fontSize: 24, fontWeight: '800', color: colors.white },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ade80' },
  liveText: { color: 'white', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', gap: 10, padding: spacing.md, backgroundColor: colors.navy, paddingTop: 0 },
  statCard: { flex: 1, borderRadius: radius.md, padding: 12, alignItems: 'center' },
  statNum: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.gray600, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.navy, paddingHorizontal: spacing.md, marginTop: spacing.lg, marginBottom: spacing.sm },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: spacing.md },
  actionBtn: { width: '47%', borderRadius: radius.lg, padding: spacing.md, ...shadow.md },
  actionIcon: { fontSize: 28, marginBottom: 6 },
  actionLabel: { color: 'white', fontWeight: '700', fontSize: 15 },
  actionSub: { color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 2 },
  deptGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: spacing.md },
  deptCard: { width: '47%', backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow.sm, borderWidth: 1, borderColor: colors.gray100 },
  deptIcon: { fontSize: 26, marginBottom: 6 },
  deptName: { fontSize: 13, fontWeight: '700', color: colors.navy, lineHeight: 18 },
  deptTime: { fontSize: 11, color: colors.gray500, marginTop: 4 },
  deptBadge: { marginTop: 6, backgroundColor: colors.amberLight, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  deptBadgeText: { fontSize: 11, color: '#92400e', fontWeight: '600' },
});
