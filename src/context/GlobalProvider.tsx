import { getTheme } from '@theme';
import { StatusBar } from 'expo-status-bar';
import React, { ReactNode } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  AppProvider,
  AuthProvider,
  FeedbackProvider,
  NotificationsProvider,
  PreferencesProvider,
  ReportProvider,
  usePreferencesContext,
} from './index';

export default function GlobalProvider({ children }: { children: ReactNode }) {
  return (
    <AppProvider>
      <AuthProvider>
        <PreferencesProvider>
          <ThemedShell>
            <FeedbackProvider>
              <NotificationsProvider>
                <ReportProvider>{children}</ReportProvider>
              </NotificationsProvider>
            </FeedbackProvider>
          </ThemedShell>
        </PreferencesProvider>
      </AuthProvider>
    </AppProvider>
  );
}

function ThemedShell({ children }: { children: ReactNode }) {
  const { theme } = usePreferencesContext();
  const currentTheme = getTheme(theme === 'dark');

  return (
    <PaperProvider theme={currentTheme}>
      <SafeAreaProvider>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        {children}
      </SafeAreaProvider>
    </PaperProvider>
  );
}
