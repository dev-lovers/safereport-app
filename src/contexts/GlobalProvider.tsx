import { checkOtaAndPrompt } from '@services';
import { getTheme } from '@theme';
import { StatusBar } from 'expo-status-bar';
import React, { ReactNode, useEffect, useMemo, useRef } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  AppProvider,
  AuthProvider,
  DirectionsProvider,
  EventBusProvider,
  FeedbackBridge,
  FeedbackProvider,
  LocationFeedbackWatcher,
  NotificationsProvider,
  PlacesProvider,
  PreferencesProvider,
  usePreferencesContext,
  usePublishEvent,
} from './index';

function ThemedShell({ children }: { children: ReactNode }) {
  const { theme } = usePreferencesContext();
  const currentTheme = useMemo(() => getTheme(theme === 'dark'), [theme]);
  const statusStyle = theme === 'dark' ? 'light' : 'dark';

  return (
    <PaperProvider theme={currentTheme}>
      <SafeAreaProvider>
        <StatusBar style={statusStyle} />
        {children}
      </SafeAreaProvider>
    </PaperProvider>
  );
}

function OtaBootstrap() {
  const publish = usePublishEvent();
  const ranRef = useRef(false);
  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    checkOtaAndPrompt(publish);
  }, [publish]);
  return null;
}

export default function GlobalProvider({ children }: { children: ReactNode }) {
  return (
    <EventBusProvider>
      <OtaBootstrap />
      <AppProvider>
        <AuthProvider>
          <PreferencesProvider>
            <ThemedShell>
              <FeedbackProvider>
                <FeedbackBridge />
                <LocationFeedbackWatcher />
                <NotificationsProvider>
                  <PlacesProvider>
                    <DirectionsProvider>{children}</DirectionsProvider>
                  </PlacesProvider>
                </NotificationsProvider>
              </FeedbackProvider>
            </ThemedShell>
          </PreferencesProvider>
        </AuthProvider>
      </AppProvider>
    </EventBusProvider>
  );
}
