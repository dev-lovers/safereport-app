import { useAppContext, usePlacesContext } from '@context';
import type { Place as CtxPlace } from '@context/types';
import type { MapStackScreenProps } from '@navigation/stacks/MapStack';
import type { Place as NavPlace, TravelMode } from '@navigation/types';
import { geocodeAddress, getPlaceSuggestions, reverseGeocodeCoordinates } from '@services';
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
type Section = { title: string; kind: SectionKind; data: NavPlace[] };

export default function PlaceSearchScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { target, initialQuery = '', carry } = route.params;
  const { userLocation } = useAppContext();
  const { recents, setOrigin, setDestination, addRecent } = usePlacesContext();

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<NavPlace[]>([]);
  const [suggestions, setSuggestions] = useState<NavPlace[]>([]);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const lastSuggestQ = useRef('');
  const lastSearchQ = useRef('');

  // Recentes convertidos para NavPlace
  const recentPlaces = useMemo<NavPlace[]>(
    () =>
      recents.map(
        (r: CtxPlace): NavPlace => ({
          id: r.id,
          address: r.address,
          description: r.description,
          latitude: r.latitude,
          longitude: r.longitude,
        }),
      ),
    [recents],
  );

  // Place sentinela (user-location) — enriquecido sob demanda
  const userLocPlace = useMemo<NavPlace | undefined>(() => {
    if (!userLocation) return undefined;
    return {
      id: 'user-location',
      address: '',
      description: 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };
  }, [userLocation]);

  // Flags para escolha das seções
  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const showResults = searching && results.length > 0;
  const showSuggestions = searching && !showResults && suggestions.length > 0;

  // Monta as seções da SectionList
  const sections = useMemo<Section[]>(() => {
    const s: Section[] = [];
    if (showResults) s.push({ title: 'Resultados', kind: 'results', data: results });
    else if (showSuggestions)
      s.push({ title: 'Sugestões', kind: 'suggestions', data: suggestions });
    // Sempre mostramos Recentes se houver (mesmo durante busca)
    if (recentPlaces.length > 0) s.push({ title: 'Recentes', kind: 'recents', data: recentPlaces });
    return s;
  }, [showResults, showSuggestions, results, suggestions, recentPlaces]);

  // Buscar resultado direto (enter / ícone)
  const onSearch = useCallback(async () => {
    const q = trimmed;
    if (!q) {
      setResults([]);
      return;
    }
    try {
      setLoading(true);
      lastSearchQ.current = q;
      const place = await geocodeAddress(q);
      if (lastSearchQ.current !== q) return; // ignora respostas fora de ordem
      setResults(place ? [place] : []);
    } catch (err) {
      if (__DEV__) console.error('Erro ao buscar endereços:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [trimmed]);

  // Sugestões com debounce
  useEffect(() => {
    const q = trimmed;
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setLoadingSuggest(true);
        lastSuggestQ.current = q;
        const s = await getPlaceSuggestions(q);
        if (!cancelled && lastSuggestQ.current === q) {
          setSuggestions(s ?? []);
        }
      } catch (err) {
        if (__DEV__) console.error('Erro ao obter sugestões:', err);
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setLoadingSuggest(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [trimmed]);

  // Monta draftRoute coerente com o target e carry
  const buildDraftRoute = useCallback(
    (
      selected: NavPlace,
    ): {
      origin?: NavPlace;
      destination?: NavPlace;
      travelMode?: TravelMode;
    } => {
      const other = carry?.otherPlace;
      const mode = carry?.travelMode;

      if (target === 'origin') {
        return { origin: selected, destination: other, travelMode: mode };
      }
      // target === 'destination'
      // Preferir "other" quando useUserLocationAsOrigin === true (já veio enriquecido do contexto);
      // se não houver, cair para userLocPlace.
      const originWhenUserLoc = carry?.useUserLocationAsOrigin ? other ?? userLocPlace : other;
      return {
        origin: originWhenUserLoc,
        destination: selected,
        travelMode: mode,
      };
    },
    [carry?.otherPlace, carry?.travelMode, carry?.useUserLocationAsOrigin, target, userLocPlace],
  );

  // Seleção de um item (resultado/sugestão/recente)
  const onSelect = useCallback(
    async (place: NavPlace) => {
      if (target === 'origin') setOrigin(place as CtxPlace);
      else setDestination(place as CtxPlace);
      if (place.id !== 'user-location') await addRecent(place as CtxPlace);

      // Se ambos já estiverem definidos → MapScreen; caso contrário → voltar para Directions
      const hasBoth =
        target === 'origin'
          ? Boolean(carry?.otherPlace) // destino já existe?
          : Boolean(carry?.otherPlace) || Boolean(carry?.useUserLocationAsOrigin); // origem existe (outroPlace) ou é 'Seu Local'?

      if (hasBoth) {
        navigation.navigate('MapScreen', {
          draftRoute: buildDraftRoute(place),
          confirmStart: true,
          source: 'DirectionsFlow',
        });
      } else {
        navigation.goBack();
      }
    },
    [
      addRecent,
      buildDraftRoute,
      navigation,
      setDestination,
      setOrigin,
      target,
      carry?.otherPlace,
      carry?.useUserLocationAsOrigin,
    ],
  );

  // Atalho: usar minha localização atual (somente quando alvo é origem)
  const onUseMyLocation = useCallback(async () => {
    if (!userLocation) return;
    let enriched: Partial<NavPlace> = {};
    try {
      const rg = await reverseGeocodeCoordinates(userLocation.latitude, userLocation.longitude);
      enriched = {
        address: rg?.address ?? '',
        description: rg?.description ?? 'Seu Local',
      };
    } catch {}

    const p: NavPlace = {
      id: 'user-location',
      address: enriched.address ?? '',
      description: enriched.description ?? 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };

    setOrigin(p as CtxPlace);

    const hasBoth = Boolean(carry?.otherPlace); // destino já existe?
    if (hasBoth) {
      navigation.navigate('MapScreen', {
        draftRoute: buildDraftRoute(p),
        confirmStart: true,
        source: 'DirectionsFlow',
      });
    } else {
      navigation.goBack();
    }
  }, [buildDraftRoute, navigation, setOrigin, userLocation, carry?.otherPlace]);

  // Placeholder adaptativo (consistente com a Directions)
  const placeholder =
    target === 'origin'
      ? carry?.useUserLocationAsOrigin
        ? 'Seu Local'
        : 'Informe o local de partida'
      : 'Informe o destino';

  // Mensagem vazia contextual
  const emptyTitle = searching
    ? trimmed
      ? `Sem resultados para "${trimmed}"`
      : 'Nenhum resultado'
    : 'Nenhum recente';
  const emptyDescription = searching
    ? 'Tente outro termo ou verifique a ortografia.'
    : 'Endereços selecionados aparecerão aqui.';

  // Ícone por seção
  const iconForSection = (kind: SectionKind) =>
    kind === 'results' ? 'map-marker' : kind === 'suggestions' ? 'magnify' : 'history';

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
          onPress={() => navigation.goBack()}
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
                  <TextInput.Icon icon={() => <ActivityIndicator animating />} />
                ) : (
                  <TextInput.Icon
                    icon={loadingSuggest ? () => <ActivityIndicator animating /> : 'magnify'}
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

      {/* Ação "Usar minha localização" (somente para origem) */}
      {target === 'origin' && userLocation ? (
        <List.Item
          title="Usar minha localização atual"
          description="Definir 'Seu Local' como origem"
          left={props => <List.Icon {...props} icon="crosshairs-gps" />}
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
            title={item.description}
            description={item.address}
            left={props => <List.Icon {...props} icon={iconForSection(section.kind)} />}
            onPress={() => onSelect(item)}
          />
        )}
        ItemSeparatorComponent={Divider}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <List.Item title={emptyTitle} description={emptyDescription} style={styles.emptyItem} />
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
