import '../notifications/notificationHandler';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Linking, Platform } from 'react-native';

import { usePublishEvent } from '../eventBus/EventBusContext';
import { NotificationContextData } from '../types';

const CHANNEL_ALERTS = 'sr-alerts';
const CHANNEL_MUTED = 'sr-muted';

const NotificationContext = createContext<NotificationContextData | null>(null);

export const NotificationsProvider = ({ children }: { children: ReactNode }) => {
  const publish = usePublishEvent();

  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [lastNotification, setLastNotification] = useState<Notifications.Notification | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [toggling, setToggling] = useState(false);

  const notificationListener = useRef<ReturnType<
    typeof Notifications.addNotificationReceivedListener
  > | null>(null);
  const responseListener = useRef<ReturnType<
    typeof Notifications.addNotificationResponseReceivedListener
  > | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const value = await AsyncStorage.getItem('notificationsEnabled');
        if (value !== null) setNotificationsEnabled(value === 'true');
      } catch (err) {
        if (__DEV__) console.error('Erro ao ler notificationsEnabled do AsyncStorage:', err);
      }
    })();
  }, []);

  const ensureAndroidChannels = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ALERTS, {
        name: 'SafeReport Alerts',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      });
      await Notifications.setNotificationChannelAsync(CHANNEL_MUTED, {
        name: 'SafeReport Muted',
        importance: Notifications.AndroidImportance.NONE,
      });
    } catch (err) {
      if (__DEV__) console.error('Erro ao garantir canais de notificação (Android):', err);
    }
  }, []);

  useEffect(() => {
    ensureAndroidChannels();
  }, [ensureAndroidChannels]);

  const registerForPushNotificationsAsync = useCallback(async (): Promise<string | null> => {
    if (expoPushToken) return expoPushToken;

    if (!Device.isDevice) {
      publish({
        type: 'dialog',
        title: 'Notificações indisponíveis',
        message: 'O recebimento de notificações funciona apenas em dispositivos físicos.',
      });
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      publish({
        type: 'dialog',
        title: 'Permissão de notificações negada',
        message:
          'Para receber alertas, permita notificações do SafeReport nas configurações do sistema.',
        actions: [
          { label: 'Agora não' },
          { label: 'Abrir configurações', onPress: () => Linking.openSettings() },
        ],
      });
      return null;
    }

    try {
      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      if (!projectId) throw new Error('Project ID não encontrado.');

      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      if (__DEV__) console.log('[ExpoPushToken]', tokenData.data);
      return tokenData.data;
    } catch (error) {
      if (__DEV__) console.error('Erro ao obter token de push:', error);
      return null;
    }
  }, [expoPushToken, publish]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (expoPushToken) return true;

    const token = await registerForPushNotificationsAsync();
    const granted = !!token;
    if (granted) setExpoPushToken(token);
    return granted;
  }, [expoPushToken, registerForPushNotificationsAsync]);

  const scheduleNotification = useCallback(
    async (title: string, body: string, data: Record<string, any> = {}) => {
      if (!title || !body) {
        console.warn('[Notificação] Título e corpo são obrigatórios.');
        return;
      }
      if (!notificationsEnabled) return;

      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            data,
            ...(Platform.OS === 'android'
              ? { channelId: notificationsEnabled ? CHANNEL_ALERTS : CHANNEL_MUTED }
              : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 5,
            repeats: false,
          },
        });
      } catch (err) {
        if (__DEV__) console.error('Erro ao agendar notificação:', err);

        publish({ type: 'toast', message: 'Não foi possível agendar a notificação.' });
      }
    },
    [notificationsEnabled, publish],
  );

  const toggleNotifications = useCallback(async (): Promise<void> => {
    if (toggling) return;
    setToggling(true);

    try {
      const newValue = !notificationsEnabled;
      setNotificationsEnabled(newValue);

      try {
        await AsyncStorage.setItem('notificationsEnabled', JSON.stringify(newValue));
      } catch (err) {
        if (__DEV__) console.error('Erro ao persistir notificationsEnabled:', err);
      }

      if (!newValue) {
        try {
          await Notifications.cancelAllScheduledNotificationsAsync();
        } catch (err) {
          if (__DEV__) console.error('Erro ao cancelar notificações agendadas:', err);
        }
        setExpoPushToken(null);

        publish({
          type: 'dialog',
          title: 'Notificações desativadas',
          message:
            'As notificações foram desativadas no app. Para bloquear totalmente no sistema, ajuste nas Configurações do Android.',
          actions: [{ label: 'Abrir configurações', onPress: () => Linking.openSettings() }],
        });
      } else {
        await ensureAndroidChannels();
        const token = await registerForPushNotificationsAsync();

        if (token) {
          setExpoPushToken(token);
        } else {
          setNotificationsEnabled(false);
          try {
            await AsyncStorage.setItem('notificationsEnabled', 'false');
          } catch (err) {
            if (__DEV__) console.error('Rollback notificationsEnabled=false falhou:', err);
          }
          publish({
            type: 'dialog',
            title: 'Permissão de notificações necessária',
            message: 'Não foi possível habilitar notificações. Verifique as permissões do sistema.',
            actions: [{ label: 'Abrir configurações', onPress: () => Linking.openSettings() }],
          });
        }
      }
    } finally {
      setToggling(false);
    }
  }, [
    toggling,
    notificationsEnabled,
    ensureAndroidChannels,
    registerForPushNotificationsAsync,
    publish,
  ]);

  useEffect(() => {
    if (notificationsEnabled) {
      registerForPushNotificationsAsync().then(token => {
        if (token) setExpoPushToken(token);
      });

      notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
        setLastNotification(notification);
      });

      responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
        const data = response.notification.request.content.data;
        if (__DEV__) console.log('Interação com notificação:', data);
      });
    }

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
      notificationListener.current = null;
      responseListener.current = null;
    };
  }, [notificationsEnabled, registerForPushNotificationsAsync]);

  const value = useMemo<NotificationContextData>(
    () => ({
      expoPushToken,
      requestPermission,
      scheduleNotification,
      lastNotification,
      notificationsEnabled,
      toggleNotifications,
    }),
    [
      expoPushToken,
      requestPermission,
      scheduleNotification,
      lastNotification,
      notificationsEnabled,
      toggleNotifications,
    ],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export function useNotificationsContext() {
  const ctx = useContext(NotificationContext);
  if (!ctx)
    throw new Error('useNotificationsContext deve ser usado dentro de um NotificationsProvider.');
  return ctx;
}
