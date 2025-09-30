import { useAuthContext, useNotificationsContext } from '@context';
import { HomeStackScreenProps } from '@navigation/tabs/HomeStack';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Appbar, Avatar, Button, Card, Text, useTheme } from 'react-native-paper';

type Props = HomeStackScreenProps<'HomeScreen'>;

export default function HomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { user } = useAuthContext();
  const { notificationsEnabled, toggleNotifications } = useNotificationsContext();

  const [activatingNotif, setActivatingNotif] = useState(false);

  const handleEnableNotifications = async () => {
    if (activatingNotif) return;
    setActivatingNotif(true);
    try {
      await toggleNotifications();
    } finally {
      setActivatingNotif(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title="Home"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <Card mode="contained" style={styles.card}>
          <Card.Title
            title={`Olá, ${user?.name || 'visitante'} 👋`}
            subtitle="Bem-vindo ao SafeReport"
            left={() => (
              <Avatar.Icon
                icon="shield-check"
                size={40}
                style={{ backgroundColor: colors.secondaryContainer ?? colors.primary }}
                color={colors.onSecondaryContainer ?? colors.onPrimary}
              />
            )}
          />
          <Card.Content>
            <Text variant="bodyMedium" style={{ marginBottom: 8, color: colors.onSurface }}>
              Aplicativo desenvolvido para exibir ocorrências criminais em mapa conforme sua
              localização, indicar rotas seguras até o destino e permitir o envio de denúncias. Sua
              participação ajuda a tornar a cidade mais segura.
            </Text>
            <Button
              mode="contained"
              onPress={() =>
                navigation.navigate('ReportStack', {
                  screen: 'ReportScreen',
                })
              }
              style={{ marginBottom: 8 }}
            >
              Registrar denúncia
            </Button>
            {!notificationsEnabled && (
              <>
                <Text variant="labelSmall" style={{ color: colors.error, marginBottom: 4 }}>
                  ⚠️ As notificações estão desativadas.
                </Text>
                <Button
                  mode="outlined"
                  onPress={handleEnableNotifications}
                  loading={activatingNotif}
                  disabled={activatingNotif}
                >
                  Ativar notificações
                </Button>
              </>
            )}
          </Card.Content>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24 },
  card: { padding: 16 },
});
