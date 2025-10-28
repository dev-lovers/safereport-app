import { usePublishEvent } from '@contexts';
import { ReportStackScreenProps } from '@navigation/tabs/ReportStack';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { Appbar, Banner, Button, Card, IconButton, List, Text, useTheme } from 'react-native-paper';

type Props = ReportStackScreenProps<'ReportScreen'>;

export default function ReportScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const publish = usePublishEvent();

  const REPORT_PORTAL_BASE_URL = process.env.EXPO_PUBLIC_OFFICIAL_REPORT_PORTAL_URL;

  const [showBanner, setShowBanner] = useState(true);

  const openPortal = useCallback(async () => {
    try {
      const result = await WebBrowser.openBrowserAsync(REPORT_PORTAL_BASE_URL, {
        enableBarCollapsing: true,
        showTitle: true,
        toolbarColor: colors.primary,
        secondaryToolbarColor: colors.primaryContainer,
      });

      if (result.type === 'cancel' || result.type === 'dismiss') {
        await Linking.openURL(REPORT_PORTAL_BASE_URL);
      }
    } catch {
      await Linking.openURL(REPORT_PORTAL_BASE_URL);
    }
  }, [REPORT_PORTAL_BASE_URL, colors.primary]);

  const shareLink = useCallback(async () => {
    await Share.share({ message: REPORT_PORTAL_BASE_URL });
  }, [REPORT_PORTAL_BASE_URL]);

  const copyLink = useCallback(async () => {
    await Clipboard.setStringAsync(REPORT_PORTAL_BASE_URL);
    publish({ type: 'toast', message: 'Link copiado para a área de transferência' });
  }, [REPORT_PORTAL_BASE_URL, publish]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title="Denúncia"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {showBanner && (
          <Banner
            visible
            icon={() => (
              <IconButton
                mode="contained"
                size={25}
                icon="information"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
              />
            )}
            actions={[{ label: 'Entendi', onPress: () => setShowBanner(false) }]}
            style={styles.banner}
          >
            <Text variant="bodyMedium" style={{ color: colors.onBackground }}>
              O SafeReport{' '}
              <Text style={{ fontWeight: 'bold' }}>não possui afiliação com o SINESP</Text>. Você
              será direcionado ao site oficial para registrar a denúncia.
            </Text>
          </Banner>
        )}
        <Card mode="elevated" style={styles.card}>
          <Card.Title
            title="Denúncia no SINESP"
            subtitle="Envio realizado no portal oficial"
            left={props => <List.Icon {...props} icon="shield-alert" color={colors.primary} />}
          />
          <Card.Content>
            <Text variant="bodyMedium" style={{ marginBottom: 12, color: colors.onBackground }}>
              Por segurança e compatibilidade, a denúncia é feita diretamente no portal do SINESP. O
              navegador do seu dispositivo valida o certificado HTTPS e lida com logins e eventuais
              CAPTCHAs.
            </Text>
            <List.Item
              left={props => <List.Icon {...props} icon="lock-check" color={colors.primary} />}
              title="Conexão segura"
              description="Validação de certificado HTTPS pelo navegador"
              descriptionNumberOfLines={10}
              descriptionEllipsizeMode="tail"
            />
            <List.Item
              left={props => <List.Icon {...props} icon="web" color={colors.primary} />}
              title="Compatibilidade total"
              description="Fluxos, autenticação e atualizações do próprio portal"
              descriptionNumberOfLines={10}
              descriptionEllipsizeMode="tail"
            />
          </Card.Content>
          <Card.Actions style={styles.actions}>
            <View style={styles.actionsCol}>
              <Button
                mode="outlined"
                onPress={shareLink}
                icon="share-variant"
                accessibilityLabel="Compartilhar link do portal do SINESP"
                style={styles.actionBtnFull}
                contentStyle={styles.actionContent}
                textColor={colors.primary}
              >
                Compartilhar
              </Button>
              <Button
                mode="outlined"
                onPress={copyLink}
                icon="content-copy"
                accessibilityLabel="Copiar link do portal do SINESP"
                style={styles.actionBtnFull}
                contentStyle={styles.actionContent}
                textColor={colors.primary}
              >
                Copiar link
              </Button>
              <Button
                mode="contained"
                onPress={openPortal}
                icon="open-in-new"
                style={styles.actionBtnFull}
                contentStyle={styles.actionContent}
                accessibilityLabel="Abrir o portal do SINESP em uma aba segura"
                buttonColor={colors.primary}
                textColor={colors.onPrimary}
              >
                Abrir portal
              </Button>
            </View>
          </Card.Actions>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 16 },
  banner: { marginBottom: 8 },
  card: { borderRadius: 16, overflow: 'hidden' },
  actions: { paddingHorizontal: 16, paddingBottom: 16 },
  actionsCol: { flexDirection: 'column', width: '100%', alignItems: 'stretch' },
  actionBtnFull: { marginTop: 8, borderRadius: 12, alignSelf: 'stretch' },
  actionContent: { paddingVertical: 8 },
});
