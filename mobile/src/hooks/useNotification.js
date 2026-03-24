import { useEffect, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { queueAPI } from '../utils/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotifications() {
  if (!Device.isDevice) return null;
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('queue-alerts', {
      name: 'Queue Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0ea5a0',
    });
  }
  return true;
}

export function useQueueNotification(myQueueNumber, departmentId, enabled) {
  const [alerted, setAlerted] = useState(false);
  const [nearAlert, setNearAlert] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!enabled || !myQueueNumber || !departmentId || alerted) return;

    const check = async () => {
      try {
        const res = await queueAPI.getQueue(departmentId);
        const queue = res.data.queue || [];
        const current = queue.find(q => q.status === 'current');
        if (!current) return;

        const diff = parseInt(myQueueNumber) - current.queue_number;
        if (diff > 0 && diff <= 5) {
          setNearAlert({ diff, currentNum: current.queue_number });
          setAlerted(true);

          await Notifications.scheduleNotificationAsync({
            content: {
              title: '🔔 Almost Your Turn — CareQueue',
              body: `Only ${diff} patient${diff === 1 ? '' : 's'} before you! Queue #${myQueueNumber}. Please be ready.`,
              sound: true,
              data: { queueNumber: myQueueNumber },
            },
            trigger: null, // immediate
          });
        }
      } catch (e) {}
    };

    check();
    intervalRef.current = setInterval(check, 10000);
    return () => clearInterval(intervalRef.current);
  }, [myQueueNumber, departmentId, enabled, alerted]);

  return { nearAlert, clearAlert: () => setNearAlert(null) };
}
