import { useAppContext, useDirectionsContext, usePlacesContext } from '@contexts';
import { MapStackScreenProps } from '@navigation/tabs/MapStack';
import { useFocusEffect } from '@react-navigation/native';
import { Place, type TravelMode } from '@types';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { IconButton, List, SegmentedButtons, TextInput, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

const LEFT_RAIL_WIDTH = 40;
const INPUT_HEIGHT = 44;
const RAIL_PADDING = 8;

type Props = MapStackScreenProps<'DirectionsScreen'>;

type SwapIn = { origin?: Place | null; destination?: Place | null };
type SwapOut = { origin?: Place | null; destination?: Place | null };

const swapRoute = ({ origin, destination }: SwapIn): SwapOut => {
  if (origin && destination) return { origin: destination, destination: origin };
  if (origin && !destination) return { origin: null, destination: origin };
  if (!origin && destination) return { origin: destination, destination: null };
  return { origin: null, destination: null };
};

const placeholderFor = (target: 'origin' | 'destination', hasValue: boolean) => {
  if (hasValue) return undefined;
  return target === 'origin' ? 'Informe o ponto de partida >' : 'Informe o destino >';
};

export default function DirectionsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { fetchUserLocation } = useAppContext();
  const {
    selectedOrigin,
    selectedDestination,
    recents,
    hydrated,
    setOrigin,
    setDestination,
    addRecent,
  } = usePlacesContext();
  const { setDraft } = useDirectionsContext();

  const [travelMode, setTravelMode] = useState<TravelMode>('car');

  const recentPlaces = useMemo(
    () => [...recents].sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
    [recents],
  );

  const topValue =
    (selectedOrigin?.id === 'user-location' ? 'Seu Local' : selectedOrigin?.description) ?? '';
  const bottomValue =
    (selectedDestination?.id === 'user-location'
      ? 'Seu Local'
      : selectedDestination?.description) ?? '';

  const topPlaceholder = placeholderFor('origin', !!topValue);
  const bottomPlaceholder = placeholderFor('destination', !!bottomValue);

  useFocusEffect(
    useCallback(() => {
      fetchUserLocation().catch(() => {});
      return () => {};
    }, [fetchUserLocation]),
  );

  const onSwap = useCallback(() => {
    const { origin, destination } = swapRoute({
      origin: selectedOrigin ?? null,
      destination: selectedDestination ?? null,
    });

    setOrigin(origin ?? null);
    setDestination(destination ?? null);

    setDraft({
      origin: origin ?? undefined,
      destination: destination ?? undefined,
      travelMode,
    });
  }, [selectedOrigin, selectedDestination, travelMode, setOrigin, setDestination, setDraft]);

  const goToPlaceSearch = useCallback(
    (target: 'origin' | 'destination') => {
      const otherPlace = target === 'origin' ? selectedDestination : selectedOrigin;

      navigation.navigate('PlaceSearchScreen', {
        target,
        initialQuery: '',
        carry: {
          otherPlace: otherPlace ?? undefined,
          travelMode,
          useUserLocationAsOrigin: selectedOrigin?.id === 'user-location',
        },
        next: 'MapScreen',
      } as any);
    },
    [navigation, selectedOrigin, selectedDestination, travelMode],
  );

  const railColor =
    (colors as any).outlineVariant ??
    colors.onSurfaceVariant ??
    (colors as any).outline ??
    colors.backdrop;

  const topIcon = { icon: 'record-circle', color: colors.primary, size: 16 };
  const bottomIcon = { icon: 'map-marker', color: colors.tertiary ?? colors.secondary, size: 18 };

  const renderRecent = ({ item }: { item: Place }) => (
    <List.Item
      left={props => (
        <List.Icon {...props} icon="map-marker" color={colors.onSurfaceVariant ?? props.color} />
      )}
      title={item.description}
      description={item.address || (item.id === 'user-location' ? 'Seu Local' : undefined)}
      descriptionNumberOfLines={10}
      descriptionEllipsizeMode="tail"
      onPress={() => onPressRecent(item)}
      accessibilityLabel={`Usar ${item.description}`}
    />
  );

  const onPressRecent = useCallback(
    (place: Place) => {
      const chooseTarget: 'origin' | 'destination' = !selectedDestination
        ? 'destination'
        : !selectedOrigin
          ? 'origin'
          : 'destination';

      const nextOrigin = chooseTarget === 'origin' ? place : (selectedOrigin ?? null);
      const nextDestination =
        chooseTarget === 'destination' ? place : (selectedDestination ?? null);

      setOrigin(nextOrigin);
      setDestination(nextDestination);

      if (place.id !== 'user-location') addRecent({ ...place, timestamp: Date.now() });

      setDraft({
        origin: nextOrigin ?? undefined,
        destination: nextDestination ?? undefined,
        travelMode,
      });

      navigation.navigate('MapScreen', { confirmStart: true, source: 'DirectionsFlow' } as any);
    },
    [
      selectedOrigin,
      selectedDestination,
      travelMode,
      setOrigin,
      setDestination,
      addRecent,
      navigation,
      setDraft,
    ],
  );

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
              screen: 'MapScreen',
            })
          }
          accessibilityLabel="Voltar"
        />
        <View style={styles.inputsBox}>
          <View style={[styles.railLine, { borderColor: railColor }]} />
          <Pressable
            style={styles.inputRow}
            onPress={() => goToPlaceSearch('origin')}
            accessibilityRole="button"
            accessibilityLabel="Selecionar origem"
            hitSlop={8}
          >
            <View style={styles.leftIconSlot}>
              <IconButton
                disabled
                size={topIcon.size}
                icon={topIcon.icon as any}
                theme={{ colors: { onSurfaceDisabled: topIcon.color } }}
                style={styles.leftIconBtn}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </View>
            <TextInput
              value={topValue}
              placeholder={topPlaceholder}
              mode="outlined"
              dense
              editable={false}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              pointerEvents="none"
            />
          </Pressable>
          <Pressable
            style={styles.inputRow}
            onPress={() => goToPlaceSearch('destination')}
            accessibilityRole="button"
            accessibilityLabel="Selecionar destino"
            hitSlop={8}
          >
            <View style={styles.leftIconSlot}>
              <IconButton
                disabled
                size={bottomIcon.size}
                icon={bottomIcon.icon as any}
                theme={{ colors: { onSurfaceDisabled: bottomIcon.color } }}
                style={styles.leftIconBtn}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </View>
            <TextInput
              value={bottomValue}
              placeholder={bottomPlaceholder}
              mode="outlined"
              dense
              editable={false}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.input}
              outlineStyle={styles.inputOutline}
              pointerEvents="none"
            />
          </Pressable>
        </View>
        <IconButton
          mode="contained"
          size={20}
          icon="swap-vertical"
          iconColor={colors.onPrimary}
          containerColor={colors.primary}
          onPress={onSwap}
          style={styles.swapBtn}
          accessibilityLabel="Inverter origem e destino"
        />
      </View>
      <View style={styles.modesWrapper}>
        <SegmentedButtons
          value={travelMode}
          onValueChange={v => setTravelMode(v as TravelMode)}
          density="regular"
          style={styles.modes}
          buttons={[
            { value: 'car', icon: 'car', accessibilityLabel: 'Carro' },
            { value: 'motorbike', icon: 'motorbike', accessibilityLabel: 'Moto' },
            { value: 'walk', icon: 'walk', accessibilityLabel: 'A pé' },
          ]}
        />
      </View>
      <FlatList
        data={recentPlaces}
        keyExtractor={(item, i) => item.id || `${item.description}-${i}`}
        renderItem={renderRecent}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 8 }}
        ListEmptyComponent={
          hydrated ? (
            <List.Item
              title="Nenhum recente"
              description="Endereços selecionados aparecerão aqui"
              descriptionNumberOfLines={10}
              descriptionEllipsizeMode="tail"
            />
          ) : (
            <List.Item title="Carregando recentes…" />
          )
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
  railLine: {
    position: 'absolute',
    left: LEFT_RAIL_WIDTH / 2,
    top: INPUT_HEIGHT - 6,
    bottom: INPUT_HEIGHT - RAIL_PADDING,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
    zIndex: -1,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  leftIconSlot: { width: LEFT_RAIL_WIDTH, alignItems: 'center', justifyContent: 'center' },
  leftIconBtn: { margin: 0 },
  input: { flex: 1, height: INPUT_HEIGHT, marginVertical: 4 },
  inputOutline: { borderRadius: 10 },
  swapBtn: { marginLeft: 4, alignSelf: 'center' },
  modesWrapper: { width: '100%', alignItems: 'center', marginTop: 16, paddingHorizontal: 12 },
  modes: { alignSelf: 'stretch' },
});
