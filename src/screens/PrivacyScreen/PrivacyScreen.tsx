import { ProfileStackScreenProps } from '@navigation/tabs/ProfileStack';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Divider, List, Text, useTheme } from 'react-native-paper';

type Props = ProfileStackScreenProps<'PrivacyScreen'>;

export default function PrivacyScreen({ navigation }: Props) {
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
        <Appbar.Content title="Privacidade" titleStyle={{ color: colors.onPrimary }} />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="titleMedium" style={{ color: colors.onBackground, marginBottom: 12 }}>
          Seu controle, sua privacidade
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onBackground, marginBottom: 16 }}>
          Coletamos apenas o necessário para exibir o mapa e funcionalidades. Você pode gerenciar
          permissões a qualquer momento.
        </Text>
        <List.Section>
          <List.Subheader style={{ color: colors.primary }}>Dados tratados no app</List.Subheader>
          <List.Item
            left={() => <List.Icon icon="map-marker" color={colors.primary} />}
            title="Localização (com permissão)"
            description="Usada para centralizar o mapa/direções e persistida localmente."
            descriptionNumberOfLines={10}
            descriptionEllipsizeMode="tail"
          />
          <List.Item
            left={() => <List.Icon icon="history" color={colors.primary} />}
            title="Locais recentes"
            description="Salvos para agilizar buscas no app."
            descriptionNumberOfLines={10}
            descriptionEllipsizeMode="tail"
          />
          <List.Item
            left={() => <List.Icon icon="cog-outline" color={colors.primary} />}
            title="Preferências e conta"
            description="Tema e notificações"
            descriptionNumberOfLines={10}
            descriptionEllipsizeMode="tail"
          />
        </List.Section>
        <Divider style={styles.divider} />
        <List.Section>
          <List.Subheader style={{ color: colors.primary }}>
            Dados enviados a serviços
          </List.Subheader>
          <List.Item
            left={() => <List.Icon icon="cloud-outline" color={colors.primary} />}
            title="API SafeReport"
            description="Enviamos latitude/longitude aproximadas para buscar ocorrências (sem identificadores pessoais)."
            descriptionNumberOfLines={10}
            descriptionEllipsizeMode="tail"
          />
          <List.Item
            left={() => <List.Icon icon="shield-lock-outline" color={colors.primary} />}
            title="Delegacia Virtual (SINESP)"
            description="Denúncia feita diretamente no site oficial dentro do app. Não armazenamos o conteúdo do formulário."
            descriptionNumberOfLines={10}
            descriptionEllipsizeMode="tail"
          />
        </List.Section>
        <Divider style={styles.divider} />
        <List.Section>
          <List.Subheader style={{ color: colors.primary }}>Permissões</List.Subheader>
          <List.Item
            left={() => <List.Icon icon="crosshairs-gps" color={colors.primary} />}
            title="Localização"
          />
          <List.Item
            left={() => <List.Icon icon="bell-outline" color={colors.primary} />}
            title="Notificações"
          />
        </List.Section>
        <Text variant="bodySmall" style={{ color: colors.outline, marginTop: 8 }}>
          Aviso legal: SafeReport não possui afiliação com SINESP ou Fogo Cruzado. Este texto é
          informativo e não constitui aconselhamento jurídico.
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
