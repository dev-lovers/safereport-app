import { getTheme } from '@theme';
import { StatusBar } from 'expo-status-bar';
import React, { ReactNode, useMemo } from 'react';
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
} from './index';

export default function GlobalProvider({ children }: { children: ReactNode }) {
  return (
    <EventBusProvider>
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
