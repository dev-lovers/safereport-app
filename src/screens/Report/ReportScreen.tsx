import { ReportStackScreenProps } from '@navigation/tabs/ReportStack';
import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Appbar, useTheme } from 'react-native-paper';
import { WebView } from 'react-native-webview';

type Props = ReportStackScreenProps<'ReportScreen'>;

export default function ReportScreen({ navigation }: Props) {
  const { colors } = useTheme();

  const webRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);

  const reportUrl = 'https://delegaciavirtual.sinesp.gov.br/portal/home';

  const handleBack = () => {
    if (canGoBack) {
      webRef.current?.goBack();
      return true;
    }
    return false;
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [canGoBack]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        {canGoBack && <Appbar.BackAction onPress={handleBack} color={colors.onPrimary} />}
        <Appbar.Content
          title="Denúncia"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <WebView
          ref={webRef}
          source={{ uri: reportUrl }}
          onNavigationStateChange={navState => setCanGoBack(navState.canGoBack)}
          startInLoadingState
          renderLoading={() => (
            <View style={[styles.loader, { backgroundColor: colors.background }]}>
              <ActivityIndicator animating color={colors.primary} size="large" />
            </View>
          )}
          style={{ backgroundColor: colors.background }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
