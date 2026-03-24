import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Vibration } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import { adminAPI } from '../utils/api';

export default function QRScannerScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [departments, setDepts] = useState([]);

  useEffect(() => {
    adminAPI.getDepartments().then(r => setDepts(r.data.departments || [])).catch(() => {});
  }, []);

  const handleBarCodeScanned = ({ data }) => {
    if (scanned) return;
    setScanned(true);
    Vibration.vibrate(100);

    try {
      const url = new URL(data);
      const deptId = url.searchParams.get('dept');
      if (deptId) {
        const dept = departments.find(d => String(d.id) === deptId);
        Alert.alert(
          '✅ QR Code Scanned!',
          `Department: ${dept?.name || 'Unknown'}\n\nProceed to registration?`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => setScanned(false) },
            { text: 'Register Now →', onPress: () => navigation.navigate('JoinQueue', { department_id: parseInt(deptId), department_name: dept?.name }) },
          ]
        );
      } else {
        Alert.alert('Invalid QR', 'This QR code is not a CareQueue department code.', [{ text: 'Try Again', onPress: () => setScanned(false) }]);
      }
    } catch {
      Alert.alert('Invalid QR', 'Could not read QR code. Please try again.', [{ text: 'Try Again', onPress: () => setScanned(false) }]);
    }
  };

  if (!permission) return <View style={styles.center}><Text>Requesting camera permission...</Text></View>;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <Text style={styles.permIcon}>📷</Text>
          <Text style={styles.permTitle}>Camera Permission Required</Text>
          <Text style={styles.permSub}>CareQueue needs camera access to scan QR codes at hospital departments.</Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
            <Text style={styles.permBtnText}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.gray500, fontSize: 14 }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={handleBarCodeScanned}>

        {/* Dark overlay with cutout */}
        <View style={styles.overlay}>
          <View style={styles.overlayTop} />
          <View style={styles.overlayMiddle}>
            <View style={styles.overlaySide} />
            <View style={styles.scanBox}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
              {scanned && <View style={styles.scannedOverlay}><Text style={{ fontSize: 40 }}>✅</Text></View>}
            </View>
            <View style={styles.overlaySide} />
          </View>
          <View style={styles.overlayBottom}>
            <Text style={styles.scanInstructions}>Point at the QR code outside the department</Text>
            {scanned && (
              <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)}>
                <Text style={styles.rescanBtnText}>🔄 Scan Again</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const BOX = 260;
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1 },
  camera: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: colors.white },
  permIcon: { fontSize: 56, marginBottom: 16 },
  permTitle: { fontSize: 22, fontWeight: '700', color: colors.navy, marginBottom: 8, textAlign: 'center' },
  permSub: { fontSize: 15, color: colors.gray500, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  permBtn: { backgroundColor: colors.teal, borderRadius: radius.lg, paddingHorizontal: 32, paddingVertical: 14 },
  permBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  overlay: { flex: 1 },
  overlayTop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  overlayMiddle: { flexDirection: 'row', height: BOX },
  overlaySide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  overlayBottom: { flex: 1.2, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 24, gap: 12 },
  scanBox: { width: BOX, height: BOX, backgroundColor: 'transparent', position: 'relative' },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: colors.teal, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 4 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 4 },
  scannedOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(16,185,129,0.3)', justifyContent: 'center', alignItems: 'center', borderRadius: 4 },
  scanInstructions: { color: 'white', fontSize: 15, textAlign: 'center', fontWeight: '500', paddingHorizontal: 32, lineHeight: 22 },
  rescanBtn: { backgroundColor: colors.teal, borderRadius: radius.full, paddingHorizontal: 24, paddingVertical: 10 },
  rescanBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  cancelBtn: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', borderRadius: radius.full, paddingHorizontal: 28, paddingVertical: 10 },
  cancelBtnText: { color: 'rgba(255,255,255,0.7)', fontWeight: '600', fontSize: 14 },
});
