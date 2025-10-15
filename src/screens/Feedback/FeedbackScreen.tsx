import { usePublishEvent } from '@contexts';
import { ProfileStackScreenProps } from '@navigation/tabs/ProfileStack';
import { isCanceledError, submitReview, type ApiError } from '@services';
import { ReviewRequest } from '@types';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, Card, SegmentedButtons, TextInput, useTheme } from 'react-native-paper';

type Props = ProfileStackScreenProps<'FeedbackScreen'>;

type Rating = 1 | 2 | 3 | 4 | 5;
const toRating = (v: string): Rating => parseInt(v, 10) as Rating;

export default function FeedbackScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const publish = usePublishEvent();

  const [mapRating, setMapRating] = useState<string | null>(null);
  const [routesRating, setRoutesRating] = useState<string | null>(null);
  const [portalRating, setPortalRating] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const canSend = useMemo(
    () => !!mapRating && !!routesRating && !!portalRating,
    [mapRating, routesRating, portalRating],
  );

  const canReset = useMemo(
    () => !!mapRating || !!routesRating || !!portalRating || comment.length > 0,
    [mapRating, routesRating, portalRating, comment],
  );

  const options = useMemo(
    () => [
      { label: '1', value: '1' },
      { label: '2', value: '2' },
      { label: '3', value: '3' },
      { label: '4', value: '4' },
      { label: '5', value: '5' },
    ],
    [],
  );

  const handleSend = useCallback(async () => {
    const payload = {
      ratings: {
        map: toRating(mapRating!),
        routes: toRating(routesRating!),
        reportPortal: toRating(portalRating!),
      },
      comment: comment.trim() || null,
    } satisfies ReviewRequest;

    try {
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setSending(true);

      const res = await submitReview(payload, { signal: abortRef.current.signal });

      Keyboard.dismiss();

      publish({ type: 'toast', message: 'Obrigado pelo feedback!' });

      setMapRating(null);
      setRoutesRating(null);
      setPortalRating(null);
      setComment('');
    } catch (e) {
      const err = e as ApiError;

      if (isCanceledError(err)) return;

      if (__DEV__)
        console.warn('[feedback] submit error', {
          message: err.message,
          status: err.status,
          code: err.code,
          endpoint: err.endpoint,
          details: err.details,
        });

      publish({
        type: 'toast',
        message: 'Não foi possível enviar sua avaliação. Tente novamente.',
      });
    } finally {
      setSending(false);
    }
  }, [mapRating, routesRating, portalRating, comment, publish]);

  const handleReset = useCallback(() => {
    setMapRating(null);
    setRoutesRating(null);
    setPortalRating(null);
    setComment('');
    publish({ type: 'toast', message: 'Campos limpos.' });
  }, [publish]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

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
        <Appbar.Content title="Avaliação" titleStyle={{ color: colors.onPrimary }} />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Card mode="outlined" style={[styles.card, { backgroundColor: colors.surface }]}>
          <Card.Title
            title="Mapa de ocorrências"
            subtitle="1 = ruim · 5 = ótimo"
            titleVariant="titleMedium"
            subtitleVariant="labelSmall"
          />
          <Card.Content style={styles.cardContent}>
            <SegmentedButtons
              value={mapRating ?? ''}
              onValueChange={setMapRating}
              buttons={options}
              density="small"
              style={styles.segmented}
            />
          </Card.Content>
        </Card>
        <Card mode="outlined" style={[styles.card, { backgroundColor: colors.surface }]}>
          <Card.Title
            title="Traçado de rotas"
            subtitle="1 = ruim · 5 = ótimo"
            titleVariant="titleMedium"
            subtitleVariant="labelSmall"
          />
          <Card.Content style={styles.cardContent}>
            <SegmentedButtons
              value={routesRating ?? ''}
              onValueChange={setRoutesRating}
              buttons={options}
              density="small"
              style={styles.segmented}
            />
          </Card.Content>
        </Card>
        <Card mode="outlined" style={[styles.card, { backgroundColor: colors.surface }]}>
          <Card.Title
            title="Portal de denúncias"
            subtitle="1 = ruim · 5 = ótimo"
            titleVariant="titleMedium"
            subtitleVariant="labelSmall"
          />
          <Card.Content style={styles.cardContent}>
            <SegmentedButtons
              value={portalRating ?? ''}
              onValueChange={setPortalRating}
              buttons={options}
              density="small"
              style={styles.segmented}
            />
          </Card.Content>
        </Card>
        <TextInput
          label="Sugestões ou comentários (opcional)"
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={5}
          mode="outlined"
          maxLength={500}
          submitBehavior="blurAndSubmit"
          onSubmitEditing={() => {
            if (canSend && !sending) handleSend();
          }}
          left={<TextInput.Icon icon="comment-text-outline" />}
          right={<TextInput.Affix text={`${comment.length}/500`} />}
          style={[styles.textInput, { backgroundColor: colors.surface }]}
          accessibilityLabel="Campo de comentários"
          accessibilityHint="Digite sugestões ou comentários sobre sua experiência"
        />
        <View style={styles.buttonRow}>
          <Button
            mode="outlined"
            icon="backup-restore"
            onPress={handleReset}
            disabled={!canReset}
            accessibilityLabel="Limpar avaliação"
            contentStyle={styles.buttonContent}
            style={styles.buttonSecondary}
          >
            Limpar
          </Button>
          <Button
            mode="contained"
            icon="send"
            onPress={handleSend}
            disabled={!canSend || sending}
            loading={sending}
            accessibilityLabel="Enviar avaliação"
            contentStyle={styles.buttonContent}
            style={styles.buttonPrimary}
            buttonColor={colors.primary}
          >
            Enviar
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingVertical: 20 },
  card: { marginBottom: 16 },
  cardContent: {
    paddingTop: 4,
    alignItems: 'center',
  },
  segmented: {
    marginTop: 8,
    marginHorizontal: 0,
    borderRadius: 12,
    alignSelf: 'center',
  },
  textInput: { marginBottom: 16 },
  buttonRow: { flexDirection: 'row', alignItems: 'center' },
  buttonSecondary: { flex: 1, borderRadius: 12, marginRight: 12 },
  buttonPrimary: { flex: 1, borderRadius: 12 },
  buttonContent: { height: 48 },
});
