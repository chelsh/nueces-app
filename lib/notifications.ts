import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import api from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const registerPushToken = async (): Promise<void> => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return;
  }

  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: '570da1df-3d1b-4519-9198-8e15e0c449cd',
  });

  const token = tokenData.data;

  try {
    await api.post('/auth/push-token', { token });
    console.log('✓ Push token registered:', token.substring(0, 30) + '...');
  } catch (err) {
    console.warn('Failed to register push token:', err);
  }
};

export const unregisterPushToken = async (): Promise<void> => {
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: '570da1df-3d1b-4519-9198-8e15e0c449cd',
    });
    await api.delete('/auth/push-token', { data: { token: tokenData.data } });
  } catch {
    // ignore
  }
};
