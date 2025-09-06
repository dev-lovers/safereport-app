import { useAuthContext, usePublishEvent } from '@context';
import { RootStackParamList } from '@navigation/types';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { spacing } from '@theme/spacing';
import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Appbar, Button, Text, TextInput, useTheme } from 'react-native-paper';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthScreen'>;

export default function AuthScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { signIn } = useAuthContext();
  const publish = usePublishEvent();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAuth = async () => {
    const trimmedEmail = email.trim();
    const trimmedPass = password.trim();
    if (!trimmedEmail || !trimmedPass) {
      publish({ type: 'toast', message: 'Preencha e-mail e senha.' });
      return;
    }
    setSubmitting(true);
    try {
      const token = `dev-${Date.now()}`;
      const nameFromEmail = trimmedEmail.split('@')[0] || 'Usuário';
      const res = await signIn(token, {
        id: trimmedEmail,
        name: nameFromEmail,
        email: trimmedEmail,
      });
      if (!res.ok) {
        publish({ type: 'dialog', title: 'Não foi possível entrar', message: res.message });
        return;
      }
      publish({ type: 'toast', message: isLogin ? 'Login realizado' : 'Cadastro concluído' });
      setEmail('');
      setPassword('');
      navigation.replace('Root', { screen: 'HomeStack', params: { screen: 'HomeScreen' } });
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title={isLogin ? 'Bem-vindo' : 'Crie sua conta'}
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <Image
          source={require('@assets/logos/logo.png')}
          style={styles.image}
          resizeMode="contain"
        />
        <Text variant="titleMedium" style={styles.title}>
          {isLogin ? 'Acesse sua conta' : 'Cadastre-se para começar'}
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          {isLogin
            ? 'Faça login para registrar e acompanhar suas denúncias.'
            : 'Preencha os campos abaixo para criar sua conta.'}
        </Text>
        <TextInput
          mode="outlined"
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          mode="outlined"
          label="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
        />
        <Button mode="contained" onPress={handleAuth} style={styles.button}>
          {isLogin ? 'Entrar' : 'Cadastrar'}
        </Button>
        <Button
          mode="contained"
          onPress={handleAuth}
          style={styles.button}
          loading={submitting}
          disabled={submitting}
        >
          {isLogin ? 'Criar uma conta' : 'Já tenho uma conta'}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  image: {
    height: 160,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  input: {
    marginBottom: spacing.md,
  },
  button: {
    marginTop: spacing.sm,
  },
  toggleButton: {
    marginTop: spacing.sm,
    alignSelf: 'center',
  },
});
