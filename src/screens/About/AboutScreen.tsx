import { ProfileStackScreenProps } from '@navigation/tabs/ProfileStack';
import * as Application from 'expo-application';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Divider, List, Text, useTheme } from 'react-native-paper';

type Props = ProfileStackScreenProps<'AboutScreen'>;

export default function AboutScreen({ navigation }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.BackAction
          color={colors.onPrimary}
          onPress={() =>
            navigation.navigate('ProfileStack', {
              screen: 'SettingsScreen',
            })
          }
        />
        <Appbar.Content title="Sobre o app" titleStyle={{ color: colors.onPrimary }} />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="titleMedium" style={{ color: colors.onBackground, marginBottom: 12 }}>
          Propósito
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onBackground, marginBottom: 16 }}>
          Aproximar o cidadão de informações de segurança pública, com mapa de ocorrências por
          região e acesso rápido à denúncia online.
        </Text>
        <List.Section>
          <List.Subheader style={{ color: colors.primary }}>O que já faz</List.Subheader>
          <List.Item
            left={() => <List.Icon icon="map" color={colors.primary} />}
            title="Mapa com ocorrências"
          />
          <List.Item
            left={() => <List.Icon icon="crosshairs-gps" color={colors.primary} />}
            title="Geolocalização"
          />
          <List.Item
            left={() => <List.Icon icon="shield-check-outline" color={colors.primary} />}
            title="Denúncia via Delegacia Virtual (SINESP)"
          />
          <List.Item
            left={() => <List.Icon icon="routes" color={colors.primary} />}
            title="Rotas com contexto de risco"
          />
        </List.Section>
        <Divider style={styles.divider} />
        <Text variant="bodySmall" style={{ color: colors.outline }}>
          Versão: {Application.nativeApplicationVersion} • Aviso legal: sem afiliação com SINESP ou
          Fogo Cruzado.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24 },
  divider: { marginVertical: 16 },
});
