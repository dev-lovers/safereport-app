import { useAuthContext, usePublishEvent } from '@contexts';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@types';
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
        <Appbar.BackAction onPress={() => navigation.goBack()} color={colors.onPrimary} />
        <Appbar.Content
          title={isLogin ? 'Bem-vindo' : 'Crie sua Conta'}
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <Image
          source={require('@assets/logos/logo.png')}
          style={styles.image}
          resizeMode="contain"
        />
        <Text variant="titleMedium" style={[styles.title, { color: colors.onSurface }]}>
          {isLogin ? 'Acesse sua conta' : 'Cadastre-se para começar'}
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.subtitle, { color: colors.onSurfaceVariant ?? colors.onSurface }]}
        >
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
        <Button
          mode="contained"
          onPress={handleAuth}
          style={styles.button}
          loading={submitting}
          disabled={submitting}
        >
          {isLogin ? 'Entrar' : 'Cadastrar'}
        </Button>
        <Button
          mode="text"
          onPress={() => setIsLogin(v => !v)}
          style={styles.toggleButton}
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
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  image: { height: 160, alignSelf: 'center', marginBottom: 24 },
  title: { textAlign: 'center', marginBottom: 8 },
  subtitle: { textAlign: 'center', marginBottom: 24 },
  input: { marginBottom: 16 },
  button: { marginTop: 8 },
  toggleButton: { marginTop: 8, alignSelf: 'center' },
});
