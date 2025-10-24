import { useAuthContext } from '@contexts';
import { ProfileStackScreenProps } from '@navigation/tabs/ProfileStack';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Avatar, Button, List, Text, useTheme } from 'react-native-paper';

type Props = ProfileStackScreenProps<'ProfileScreen'>;

export default function ProfileScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { user } = useAuthContext();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title="Meu Perfil"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
        <Appbar.Action
          icon="cog"
          color={colors.onPrimary}
          onPress={() => navigation.navigate('SettingsScreen')}
        />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.scroll}>
        {user ? (
          <>
            <View style={styles.avatarContainer}>
              <Avatar.Icon
                size={96}
                icon="account"
                style={{ backgroundColor: (colors as any).secondaryContainer ?? colors.primary }}
                color={(colors as any).onSecondaryContainer ?? colors.onPrimary}
              />
              <Text
                variant="titleMedium"
                style={[styles.name, { textAlign: 'center', color: colors.onSurface }]}
              >
                {user.name}
              </Text>
              <Text
                variant="bodySmall"
                style={[
                  styles.email,
                  {
                    textAlign: 'center',
                    color: (colors as any).onSurfaceVariant ?? colors.outline,
                  },
                ]}
              >
                {user.email}
              </Text>
            </View>
            <View style={styles.section}>
              <List.Subheader
                style={{ color: (colors as any).onSurfaceVariant ?? colors.onSurface }}
                accessibilityRole="header"
              >
                Minha Conta
              </List.Subheader>

              <List.Item
                left={props => (
                  <List.Icon
                    {...props}
                    icon="account"
                    color={(colors as any).onSurfaceVariant ?? props.color}
                  />
                )}
                title="Nome"
                description={user.name}
                descriptionNumberOfLines={10}
                descriptionEllipsizeMode="tail"
              />
              <List.Item
                left={props => (
                  <List.Icon
                    {...props}
                    icon="email"
                    color={(colors as any).onSurfaceVariant ?? props.color}
                  />
                )}
                title="E-mail"
                description={user.email}
                descriptionNumberOfLines={10}
                descriptionEllipsizeMode="tail"
              />
            </View>
          </>
        ) : (
          <View style={styles.guestContainer}>
            <Avatar.Icon
              size={72}
              icon="account-circle-outline"
              style={{
                backgroundColor: (colors as any).surfaceVariant ?? colors.surface,
                marginBottom: 16,
              }}
              color={(colors as any).onSurfaceVariant ?? colors.onSurface}
            />
            <Text
              variant="titleMedium"
              style={{ textAlign: 'center', color: colors.onSurface, marginBottom: 8 }}
            >
              Você ainda não está logado
            </Text>
            <Text
              variant="bodyMedium"
              style={{
                textAlign: 'center',
                color: (colors as any).onSurfaceVariant ?? colors.outline,
                marginBottom: 24,
              }}
            >
              No momento, esta funcionalidade ainda não está disponível. Em breve, será possível
              criar uma conta gratuita ou acessar com uma conta existente para aproveitar todos os
              recursos.
            </Text>
            <Button
              disabled
              mode="contained"
              style={{ width: '100%' }}
              onPress={() => navigation.navigate('AuthScreen')}
            >
              Entrar ou Criar Conta
            </Button>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 24 },
  avatarContainer: { alignItems: 'center', marginBottom: 24 },
  name: { marginTop: 8 },
  email: { marginTop: 2 },
  section: { marginBottom: 32 },
  guestContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 32 },
});
