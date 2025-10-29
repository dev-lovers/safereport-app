import { usePublishEvent } from '@contexts';
import { ProfileStackScreenProps } from '@navigation/tabs/ProfileStack';
import { submitReview } from '@services';
import type { ApiError } from '@services/api/http';
import { ReviewRequest } from '@types';
import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  Appbar,
  Button,
  Card,
  Text,
  TextInput,
  TouchableRipple,
  useTheme,
} from 'react-native-paper';

type Props = ProfileStackScreenProps<'FeedbackScreen'>;

type Rating = 1 | 2 | 3 | 4 | 5;

const toRating = (v: string): Rating => parseInt(v, 10) as Rating;

type RatingBarProps = {
  value: string | null;
  onChange: (v: string) => void;
  options: Array<{ label: string; value: string }>;
};

function RatingBar({ value, onChange, options }: RatingBarProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.ratingBar,
        {
          borderColor: colors.outlineVariant ?? colors.outline,
          backgroundColor: colors.surface,
        },
      ]}
    >
      {options.map((opt, i) => {
        const selected = value === opt.value;
        return (
          <Fragment key={opt.value}>
            <TouchableRipple
              accessibilityRole="button"
              accessibilityLabel={`Nota ${opt.label}`}
              onPress={() => onChange(opt.value)}
              rippleColor={colors.primary}
              style={[styles.ratingCell, selected && { backgroundColor: colors.primaryContainer }]}
            >
              <Text
                variant="titleMedium"
                style={[styles.ratingLabel, selected && { color: colors.onPrimaryContainer }]}
              >
                {opt.label}
              </Text>
            </TouchableRipple>
            {i < options.length - 1 && (
              <View
                style={[
                  styles.ratingDivider,
                  { backgroundColor: colors.outlineVariant ?? colors.outline },
                ]}
              />
            )}
          </Fragment>
        );
      })}
    </View>
  );
}

export default function FeedbackScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const publish = usePublishEvent();

  const [mapRating, setMapRating] = useState<string | null>(null);
  const [routesRating, setRoutesRating] = useState<string | null>(null);
  const [portalRating, setPortalRating] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [commentFocused, setCommentFocused] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const mountedRef = useRef(true);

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
    const payload: ReviewRequest = {
      ratings: {
        map: toRating(mapRating!),
        routes: toRating(routesRating!),
        reportPortal: toRating(portalRating!),
      },
      comment: comment.trim(),
    };

    setSending(true);

    try {
      await submitReview(payload);

      Keyboard.dismiss();
      publish({ type: 'toast', message: 'Obrigado pelo feedback!' });

      if (!mountedRef.current) return;

      setMapRating(null);
      setRoutesRating(null);
      setPortalRating(null);
      setComment('');
    } catch (e) {
      const err = e as ApiError;

      if (__DEV__) {
        console.warn('[feedback] submit error', {
          message: err.message,
          status: err.status,
          code: err.code,
          endpoint: err.endpoint,
          details: err.details,
        });
      }

      publish({
        type: 'toast',
        message: 'Não foi possível enviar sua avaliação. Tente novamente.',
      });
    } finally {
      if (mountedRef.current) {
        setSending(false);
      }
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
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const handleCommentFocus = useCallback(() => {
    setCommentFocused(true);
    scrollToBottom();
  }, [scrollToBottom]);

  const handleCommentBlur = useCallback(() => {
    setCommentFocused(false);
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
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.select({ ios: 'padding', android: 'height' })}
        keyboardVerticalOffset={
          Platform.select({
            ios: 64,
            android: 0,
          }) as number
        }
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.select({
            ios: 'interactive',
            android: 'on-drag',
          })}
          onContentSizeChange={() => {
            if (commentFocused) scrollToBottom();
          }}
        >
          <Card mode="elevated" style={styles.card}>
            <Card.Title
              title="Mapa de ocorrências"
              subtitle="1 = ruim · 5 = ótimo"
              titleVariant="titleMedium"
              subtitleVariant="labelSmall"
            />
            <Card.Content style={styles.cardContent}>
              <RatingBar value={mapRating} onChange={setMapRating} options={options} />
            </Card.Content>
          </Card>
          <Card mode="elevated" style={styles.card}>
            <Card.Title
              title="Traçado de rotas"
              subtitle="1 = ruim · 5 = ótimo"
              titleVariant="titleMedium"
              subtitleVariant="labelSmall"
            />
            <Card.Content style={styles.cardContent}>
              <RatingBar value={routesRating} onChange={setRoutesRating} options={options} />
            </Card.Content>
          </Card>
          <Card mode="elevated" style={styles.card}>
            <Card.Title
              title="Portal de denúncias"
              subtitle="1 = ruim · 5 = ótimo"
              titleVariant="titleMedium"
              subtitleVariant="labelSmall"
            />
            <Card.Content style={styles.cardContent}>
              <RatingBar value={portalRating} onChange={setPortalRating} options={options} />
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
            onFocus={handleCommentFocus}
            onBlur={handleCommentBlur}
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
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    paddingBottom: 28,
    flexGrow: 1,
  },
  card: { marginBottom: 16 },
  cardContent: { paddingTop: 4, alignItems: 'stretch' },
  ratingBar: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
    flexDirection: 'row',
    alignSelf: 'stretch',
  },
  ratingCell: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
  },
  ratingLabel: { letterSpacing: 0.25 },
  textInput: { marginBottom: 16 },
  buttonRow: { flexDirection: 'row', alignItems: 'center' },
  buttonSecondary: { flex: 1, borderRadius: 12, marginRight: 12 },
  buttonPrimary: { flex: 1, borderRadius: 12 },
  buttonContent: { height: 48 },
});
