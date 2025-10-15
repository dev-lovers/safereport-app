import { useNotificationsContext, usePreferencesContext, usePublishEvent } from '@contexts';
import { ProfileStackScreenProps } from '@navigation/tabs/ProfileStack';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Appbar, Divider, List, Switch, useTheme } from 'react-native-paper';

type Props = ProfileStackScreenProps<'SettingsScreen'>;

export default function SettingsScreen({ navigation }: Props) {
  const publish = usePublishEvent();
  const { theme, toggleTheme } = usePreferencesContext();
  const { notificationsEnabled, toggleNotifications } = useNotificationsContext();
  const { colors } = useTheme();

  const [togglingNotif, setTogglingNotif] = useState(false);
  const [togglingTheme, setTogglingTheme] = useState(false);
  const [pendingNotifToast, setPendingNotifToast] = useState<null | 'enable' | 'disable'>(null);

  const handleToggleNotifications = useCallback(async () => {
    const next = !notificationsEnabled;
    setTogglingNotif(true);
    try {
      await toggleNotifications();
      setPendingNotifToast(next ? 'enable' : 'disable');
    } catch {
      publish({
        type: 'dialog',
        title: 'Falha ao atualizar notificações',
        message: 'Tente novamente ou verifique as permissões do sistema.',
        actions: [{ label: 'Tentar novamente', onPress: () => handleToggleNotifications() }],
      });
    } finally {
      setTogglingNotif(false);
    }
  }, [notificationsEnabled, toggleNotifications, publish]);

  useEffect(() => {
    if (!pendingNotifToast) return;
    if (pendingNotifToast === 'enable' && notificationsEnabled) {
      publish({ type: 'toast', message: 'Notificações ativadas' });
      setPendingNotifToast(null);
    } else if (pendingNotifToast === 'disable' && !notificationsEnabled) {
      publish({ type: 'toast', message: 'Notificações desativadas' });
      setPendingNotifToast(null);
    }
  }, [notificationsEnabled, pendingNotifToast, publish]);

  const a11yLabelTheme =
    theme === 'light' ? 'Alternar para tema escuro' : 'Alternar para tema claro';

  const handleToggleTheme = useCallback(async () => {
    if (togglingTheme) return;
    setTogglingTheme(true);
    try {
      const next = theme === 'light' ? 'dark' : 'light';
      const res = await toggleTheme();
      publish({
        type: 'toast',
        message: res.ok
          ? next === 'dark'
            ? 'Tema escuro ativado'
            : 'Tema claro ativado'
          : res.message,
      });
    } finally {
      setTogglingTheme(false);
    }
  }, [togglingTheme, theme, toggleTheme, publish]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.BackAction
          color={colors.onPrimary}
          onPress={() =>
            navigation.navigate('ProfileStack', {
              screen: 'ProfileScreen',
            })
          }
        />
        <Appbar.Content
          title="Configurações"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <List.Item
          left={props => (
            <List.Icon
              {...props}
              icon="theme-light-dark"
              color={colors.onSurfaceVariant ?? props.color}
            />
          )}
          title="Tema escuro"
          titleStyle={{ color: colors.onSurface }}
          right={() => (
            <Switch
              disabled={togglingTheme}
              value={theme === 'dark'}
              onValueChange={handleToggleTheme}
              color={colors.primary}
              accessibilityLabel={a11yLabelTheme}
              accessibilityHint="Altera o tema do aplicativo"
            />
          )}
        />
        <List.Item
          left={props => (
            <List.Icon
              {...props}
              icon="bell-outline"
              color={colors.onSurfaceVariant ?? props.color}
            />
          )}
          title="Notificações"
          titleStyle={{ color: colors.onSurface }}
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
          left={props => (
            <List.Icon
              {...props}
              icon="star-outline"
              color={colors.onSurfaceVariant ?? props.color}
            />
          )}
          title="Avaliação"
          titleStyle={{ color: colors.onSurface }}
          description="Compartilhe sua opinião"
          descriptionNumberOfLines={10}
          descriptionEllipsizeMode="tail"
          right={props => (
            <List.Icon
              {...props}
              icon="chevron-right"
              color={colors.onSurfaceVariant ?? colors.onSurface}
            />
          )}
          onPress={() => navigation.navigate('FeedbackScreen')}
        />
        <List.Item
          left={props => (
            <List.Icon
              {...props}
              icon="shield-lock-outline"
              color={colors.onSurfaceVariant ?? props.color}
            />
          )}
          title="Privacidade"
          titleStyle={{ color: colors.onSurface }}
          right={props => (
            <List.Icon
              {...props}
              icon="chevron-right"
              color={colors.onSurfaceVariant ?? colors.onSurface}
            />
          )}
          onPress={() => navigation.navigate('PrivacyScreen')}
        />
        <List.Item
          left={props => (
            <List.Icon
              {...props}
              icon="information-outline"
              color={colors.onSurfaceVariant ?? props.color}
            />
          )}
          title="Sobre o app"
          titleStyle={{ color: colors.onSurface }}
          right={props => (
            <List.Icon
              {...props}
              icon="chevron-right"
              color={colors.onSurfaceVariant ?? colors.onSurface}
            />
          )}
          onPress={() => navigation.navigate('AboutScreen')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24 },
  divider: { marginVertical: 16 },
});
