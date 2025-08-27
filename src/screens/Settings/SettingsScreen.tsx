import { useFeedbackContext, useNotificationsContext, usePreferencesContext } from '@context';
import { ProfileStackScreenProps } from '@navigation/stacks/ProfileStack';
import { spacing } from '@theme/spacing';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Appbar, Divider, List, Switch, useTheme } from 'react-native-paper';

type Props = ProfileStackScreenProps<'SettingsScreen'>;

export default function SettingsScreen({ navigation }: Props) {
  const feedback = useFeedbackContext();

  const { theme, toggleTheme } = usePreferencesContext();
  const { notificationsEnabled, toggleNotifications } = useNotificationsContext();
  const { colors } = useTheme();
  const [togglingNotif, setTogglingNotif] = useState(false);

  const handleToggleNotifications = useCallback(async () => {
    const next = !notificationsEnabled;
    setTogglingNotif(true);
    try {
      await toggleNotifications();
      feedback.toast({
        message: next ? 'Notificações ativadas' : 'Notificações desativadas',
      });
    } catch (error) {
      feedback.notify({
        title: 'Falha ao atualizar notificações',
        message: 'Tente novamente ou verifique as permissões do sistema.',
        actions: [{ label: 'Tentar novamente', onPress: () => handleToggleNotifications() }],
      });
    } finally {
      setTogglingNotif(false);
    }
  }, [notificationsEnabled, toggleNotifications, feedback]);

  const a11yLabelTheme =
    theme === 'light' ? 'Alternar para tema escuro' : 'Alternar para tema claro';

  const handleToggleTheme = useCallback(() => {
    toggleTheme();
    feedback.toast({
      message: theme === 'light' ? 'Tema escuro ativado' : 'Tema claro ativado',
    });
  }, [toggleTheme, theme, feedback]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.BackAction color={colors.onPrimary} onPress={() => navigation.goBack()} />
        <Appbar.Content
          title="Configurações"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <List.Item
          title="Tema escuro"
          titleStyle={{ color: colors.onBackground }}
          left={() => <List.Icon icon="theme-light-dark" color={colors.primary} />}
          right={() => (
            <Switch
              value={theme === 'dark'}
              onValueChange={handleToggleTheme}
              color={colors.primary}
              accessibilityLabel={a11yLabelTheme}
              accessibilityHint="Altera o tema do aplicativo"
            />
          )}
        />
        <List.Item
          title="Notificações"
          titleStyle={{ color: colors.onBackground }}
          left={() => <List.Icon icon="bell-outline" color={colors.primary} />}
          right={() => (
            <Switch
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              color={colors.primary}
              disabled={togglingNotif}
              accessibilityLabel="Alternar notificações"
            />
          )}
        />
        <Divider style={styles.divider} />
        <List.Item
          title="Privacidade"
          titleStyle={{ color: colors.onBackground }}
          left={() => <List.Icon icon="shield-lock-outline" color={colors.primary} />}
          right={() => <List.Icon icon="chevron-right" color={colors.onBackground} />}
          onPress={() => {}}
        />
        <List.Item
          title="Sobre o app"
          titleStyle={{ color: colors.onBackground }}
          left={() => <List.Icon icon="information-outline" color={colors.primary} />}
          right={() => <List.Icon icon="chevron-right" color={colors.onBackground} />}
          onPress={() => {}}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  divider: {
    marginVertical: spacing.md,
  },
});
