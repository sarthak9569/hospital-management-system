import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import JoinQueueScreen from './src/screens/JoinQueueScreen';
import StatusScreen from './src/screens/StatusScreen';
import DoctorDashboardScreen from './src/screens/DoctorDashboardScreen';
import AdminDashboardScreen from './src/screens/AdminDashboardScreen';
import KioskScreen from './src/screens/KioskScreen';
import IVRScreen from './src/screens/IVRScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.white,
        tabBarStyle: { backgroundColor: colors.navy },
        tabBarActiveTintColor: colors.tealLight,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.6)',
      }}
    >
      <Tab.Screen name="Join" component={JoinQueueScreen} options={{ title: 'CareQueue', tabBarLabel: 'Join' }} />
      <Tab.Screen name="Status" component={StatusScreen} options={{ tabBarLabel: 'My Status' }} />
      <Tab.Screen name="Doctor" component={DoctorDashboardScreen} options={{ tabBarLabel: 'Doctor' }} />
      <Tab.Screen name="More" component={MoreStack} options={{ tabBarLabel: 'More' }} />
    </Tab.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.navy }, headerTintColor: colors.white }}>
      <Stack.Screen name="MoreList" component={MoreListScreen} options={{ title: 'More' }} />
      <Stack.Screen name="Admin" component={AdminDashboardScreen} options={{ title: 'Admin' }} />
      <Stack.Screen name="Kiosk" component={KioskScreen} options={{ title: 'Kiosk' }} />
      <Stack.Screen name="IVR" component={IVRScreen} options={{ title: 'IVR' }} />
    </Stack.Navigator>
  );
}

function MoreListScreen({ navigation }) {
  const { View, Text, TouchableOpacity, StyleSheet } = require('react-native');
  const list = [
    { name: 'Admin', screen: 'Admin', icon: '⚙️' },
    { name: 'Kiosk', screen: 'Kiosk', icon: '🖥️' },
    { name: 'IVR', screen: 'IVR', icon: '📞' },
  ];
  return (
    <View style={styles.container}>
      {list.map((item) => (
        <TouchableOpacity key={item.screen} style={styles.row} onPress={() => navigation.navigate(item.screen)}>
          <Text style={styles.icon}>{item.icon}</Text>
          <Text style={styles.label}>{item.name}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.gray50, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.white, borderRadius: 12, marginBottom: 12 },
  icon: { fontSize: 24, marginRight: 12 },
  label: { fontSize: 16, fontWeight: '600', color: colors.gray800 },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
