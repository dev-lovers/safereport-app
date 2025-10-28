import { useAppContext, useDirectionsContext, usePlacesContext } from '@contexts';
import { MapStackScreenProps } from '@navigation/tabs/MapStack';
import {
  getGeocodeData,
  getPlaceSuggestionsData,
  getReverseGeocodeData,
  isCanceledError,
  type ApiError,
} from '@services';
import { Place, type TravelMode } from '@types';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Divider,
  IconButton,
  List,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

const INPUT_HEIGHT = 44;

type Props = MapStackScreenProps<'PlaceSearchScreen'>;

type SectionKind = 'results' | 'suggestions' | 'recents';
type Section = { title: string; kind: SectionKind; data: Place[] };

export default function PlaceSearchScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { target, initialQuery = '', carry } = route.params;
  const { userLocation } = useAppContext();
  const { recents, setOrigin, setDestination, addRecent } = usePlacesContext();
  const { draft, setDraft } = useDirectionsContext();

  const lastSuggestQ = useRef('');
  const lastSearchQ = useRef('');
  const abortSearchRef = useRef<AbortController | null>(null);
  const abortSuggestRef = useRef<AbortController | null>(null);
  const abortReverseRef = useRef<AbortController | null>(null);

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Place[]>([]);
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [loadingSuggest, setLoadingSuggest] = useState(false);

  const recentPlaces = useMemo(
    () => [...recents].sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
    [recents],
  );

  const userLocPlace = useMemo<Place | undefined>(() => {
    if (!userLocation) return undefined;
    return {
      id: 'user-location',
      address: '',
      description: 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };
  }, [userLocation]);

  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const showResults = searching && results.length > 0;
  const showSuggestions = searching && !showResults && suggestions.length > 0;

  const sections = useMemo<Section[]>(() => {
    const s: Section[] = [];
    if (showResults) s.push({ title: 'Resultados', kind: 'results', data: results });
    else if (showSuggestions)
      s.push({ title: 'Sugestões', kind: 'suggestions', data: suggestions });
    if (recentPlaces.length > 0) s.push({ title: 'Recentes', kind: 'recents', data: recentPlaces });
    return s;
  }, [showResults, showSuggestions, results, suggestions, recentPlaces]);

  const onSearch = useCallback(async () => {
    const q = trimmed;
    if (!q) {
      setResults([]);
      return;
    }
    try {
      abortSearchRef.current?.abort();
      abortSearchRef.current = new AbortController();
      setLoading(true);

      lastSearchQ.current = q;

      const place = await getGeocodeData(q, { signal: abortSearchRef.current.signal });

      if (lastSearchQ.current !== q) return;

      setResults(place ? [place] : []);
    } catch (e) {
      const err = e as ApiError;

      if (isCanceledError(err)) return;

      if (__DEV__)
        console.warn('[place-search] geocode error', {
          message: err.message,
          status: err.status,
          code: err.code,
          endpoint: err.endpoint,
          details: err.details,
        });

      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [trimmed]);

  useEffect(() => {
    const q = trimmed;
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        abortSuggestRef.current?.abort();
        abortSuggestRef.current = new AbortController();
        setLoadingSuggest(true);

        lastSuggestQ.current = q;

        const placeSuggestions = await getPlaceSuggestionsData(q, {
          signal: abortSuggestRef.current.signal,
        });

        if (!cancelled && lastSuggestQ.current === q) setSuggestions(placeSuggestions ?? []);
      } catch (e) {
        const err = e as ApiError;

        if (isCanceledError(err)) return;

        if (!cancelled) {
          if (__DEV__)
            console.warn('[place-search] suggestions error', {
              message: err.message,
              status: err.status,
              code: err.code,
              endpoint: err.endpoint,
              details: err.details,
            });
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) setLoadingSuggest(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [trimmed]);

  const onSelect = useCallback(
    async (place: Place) => {
      if (target === 'origin') setOrigin(place);
      else setDestination(place);

      if (place.id !== 'user-location') await addRecent({ ...place, timestamp: Date.now() });

      const patch: Partial<{ origin: Place; destination: Place; travelMode: TravelMode }> = {};
      const mode = carry?.travelMode as TravelMode | undefined;

      if (target === 'origin') {
        patch.origin = place;
        if (carry?.otherPlace) patch.destination = carry.otherPlace;
      } else {
        patch.destination = place;
        const originWhenUserLoc = carry?.useUserLocationAsOrigin
          ? (carry?.otherPlace ?? userLocPlace)
          : carry?.otherPlace;
        if (originWhenUserLoc) patch.origin = originWhenUserLoc;
      }
      if (mode) patch.travelMode = mode;

      setDraft(patch);

      const finalOrigin = patch.origin ?? draft.origin;
      const finalDestination = patch.destination ?? draft.destination;
      const hasBoth = Boolean(finalOrigin && finalDestination);

      if (hasBoth) {
        navigation.navigate('MapScreen', { confirmStart: true, source: 'DirectionsFlow' } as any);
      } else {
        navigation.navigate('MapStack', {
          screen: 'DirectionsScreen',
        });
      }
    },
    [
      addRecent,
      carry?.otherPlace,
      carry?.travelMode,
      carry?.useUserLocationAsOrigin,
      draft.destination,
      draft.origin,
      navigation,
      setDestination,
      setDraft,
      setOrigin,
      target,
      userLocPlace,
    ],
  );

  const onUseMyLocation = useCallback(async () => {
    if (!userLocation) return;

    let enriched: Partial<Place> = {};
    try {
      abortReverseRef.current?.abort();
      abortReverseRef.current = new AbortController();

      const rg = await getReverseGeocodeData(userLocation.latitude, userLocation.longitude, {
        signal: abortReverseRef.current.signal,
      });

      enriched = { address: rg?.address ?? '', description: rg?.description ?? 'Seu Local' };
    } catch (e) {
      const err = e as ApiError;

      if (isCanceledError(err)) return;

      if (__DEV__)
        console.warn('[place-search] reverse geocode error', {
          message: err.message,
          status: err.status,
          code: err.code,
          endpoint: err.endpoint,
          details: err.details,
        });
    }

    const p: Place = {
      id: 'user-location',
      address: enriched.address ?? '',
      description: enriched.description ?? 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };

    setOrigin(p);

    const patch: Partial<{ origin: Place; destination: Place; travelMode: TravelMode }> = {
      origin: p,
    };
    if (carry?.otherPlace) patch.destination = carry.otherPlace;
    if (carry?.travelMode) patch.travelMode = carry.travelMode as TravelMode;

    setDraft(patch);

    const finalDestination = patch.destination ?? draft.destination;
    const hasBoth = Boolean(patch.origin && finalDestination);

    if (hasBoth) {
      navigation.navigate('MapScreen', { confirmStart: true, source: 'DirectionsFlow' } as any);
    } else {
      navigation.navigate('MapStack', {
        screen: 'DirectionsScreen',
      });
    }
  }, [
    carry?.otherPlace,
    carry?.travelMode,
    draft.destination,
    navigation,
    setDraft,
    setOrigin,
    userLocation,
  ]);

  const placeholder = target === 'origin' ? 'Informe o ponto de partida' : 'Informe o destino';
  const emptyTitle = searching
    ? trimmed
      ? `Sem resultados para "${trimmed}"`
      : 'Nenhum resultado'
    : 'Nenhum recente';
  const emptyDescription = searching
    ? 'Tente outro termo ou verifique a ortografia.'
    : 'Endereços selecionados aparecerão aqui.';
  const iconForSection = (kind: SectionKind) =>
    kind === 'results' ? 'map-marker' : kind === 'suggestions' ? 'magnify' : 'history';

  useEffect(() => {
    return () => {
      abortSearchRef.current?.abort();
      abortSuggestRef.current?.abort();
      abortReverseRef.current?.abort();
    };
  }, []);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.topBar}>
        <IconButton
          mode="contained"
          size={20}
          icon="arrow-left"
          iconColor={colors.onPrimary}
          containerColor={colors.primary}
          style={styles.backBtn}
          onPress={() =>
            navigation.navigate('MapStack', {
              screen: 'DirectionsScreen',
            })
          }
          accessibilityLabel="Voltar"
        />
        <View style={styles.inputsBox}>
          <View style={styles.inputRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={placeholder}
              mode="outlined"
              dense
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={onSearch}
              right={
                loading ? (
                  <TextInput.Icon
                    icon={() => <ActivityIndicator animating color={colors.primary} />}
                  />
                ) : (
                  <TextInput.Icon
                    icon={
                      loadingSuggest
                        ? () => <ActivityIndicator animating color={colors.primary} />
                        : 'magnify'
                    }
                    onPress={onSearch}
                    forceTextInputFocus={false}
                  />
                )
              }
              style={styles.input}
              outlineStyle={styles.inputOutline}
            />
          </View>
        </View>
      </View>
      <Divider />
      {target === 'origin' && userLocation ? (
        <List.Item
          left={props => <List.Icon {...props} icon="crosshairs-gps" color={colors.primary} />}
          title="Usar minha localização atual"
          description="Definir 'Seu Local' como origem"
          descriptionNumberOfLines={10}
          descriptionEllipsizeMode="tail"
          onPress={onUseMyLocation}
        />
      ) : null}
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => item.id || `${item.description}-${index}`}
        renderSectionHeader={({ section }) => (
          <List.Subheader accessibilityRole="header">{section.title}</List.Subheader>
        )}
        renderItem={({ item, section }) => (
          <List.Item
            left={props => (
              <List.Icon
                {...props}
                icon={iconForSection(section.kind)}
                color={colors.onSurfaceVariant ?? props.color}
              />
            )}
            title={item.description}
            description={item.address}
            descriptionNumberOfLines={10}
            descriptionEllipsizeMode="tail"
            onPress={() => onSelect(item)}
          />
        )}
        ItemSeparatorComponent={Divider}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <List.Item
              title={emptyTitle}
              description={emptyDescription}
              descriptionNumberOfLines={10}
              descriptionEllipsizeMode="tail"
              style={styles.emptyItem}
            />
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 0,
  },
  backBtn: { marginRight: 4, alignSelf: 'flex-start' },
  inputsBox: { flex: 1, position: 'relative' },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  input: { flex: 1, height: INPUT_HEIGHT, marginVertical: 4 },
  inputOutline: { borderRadius: 10 },
  listContent: { paddingTop: 4, paddingBottom: 8 },
  emptyItem: { marginTop: 8 },
});
