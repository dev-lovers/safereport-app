import { useAppContext, usePlacesContext } from '@context';
import type { Place as CtxPlace } from '@context/types';
import type { MapStackScreenProps } from '@navigation/stacks/MapStack';
import type { Place as NavPlace, TravelMode } from '@navigation/types';
import { useFocusEffect } from '@react-navigation/native';
import { reverseGeocodeCoordinates } from '@services';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { IconButton, List, SegmentedButtons, TextInput, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

const LEFT_RAIL_WIDTH = 40;
const INPUT_HEIGHT = 44;
const RAIL_PADDING = 8;

type Props = MapStackScreenProps<'DirectionsScreen'>;

export default function DirectionsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { userLocation, fetchUserLocation } = useAppContext();
  const {
    selectedOrigin,
    selectedDestination,
    recents,
    hydrated,
    setOrigin,
    setDestination,
    addRecent,
  } = usePlacesContext();

  const [originOnTop, setOriginOnTop] = useState(true);
  const [travelMode, setTravelMode] = useState<TravelMode>('car');
  const seededRef = useRef(false);

  const toNavPlace = useCallback((p?: CtxPlace | null): NavPlace | undefined => {
    if (!p) return undefined;
    const { id, description, address, latitude, longitude } = p;
    return { id, description, address, latitude, longitude };
  }, []);

  const destRef = useRef(selectedDestination);
  useEffect(() => {
    destRef.current = selectedDestination;
  }, [selectedDestination]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      seededRef.current = false;

      (async () => {
        try {
          await fetchUserLocation();
        } catch {}
        if (!cancelled && !destRef.current) {
          setDestination(null);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [fetchUserLocation, setDestination]),
  );

  useEffect(() => {
    if (!userLocation || seededRef.current) return;
    let cancelled = false;
    seededRef.current = true;

    const minimal: CtxPlace = {
      id: 'user-location',
      address: '',
      description: 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };

    setOrigin(minimal);

    (async () => {
      try {
        const p = await reverseGeocodeCoordinates(userLocation.latitude, userLocation.longitude);
        if (cancelled || !p) return;
        setOrigin({
          id: 'user-location',
          address: p.address ?? minimal.address,
          description: p.description ?? minimal.description,
          latitude: p.latitude ?? minimal.latitude,
          longitude: p.longitude ?? minimal.longitude,
        });
      } catch (err) {
        if (__DEV__) console.warn('Reverse geocode falhou:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userLocation, setOrigin]);

  const onSwap = useCallback(() => {
    setOriginOnTop(prev => !prev);
    const o = selectedOrigin ?? null;
    const d = selectedDestination ?? null;
    setOrigin(d);
    setDestination(o);
  }, [selectedOrigin, selectedDestination, setOrigin, setDestination]);

  const originValue =
    selectedOrigin?.id === 'user-location' ? '' : selectedOrigin?.description ?? '';
  const destValue =
    selectedDestination?.id === 'user-location' ? '' : selectedDestination?.description ?? '';

  const topValue = originOnTop ? originValue : destValue;
  const bottomValue = originOnTop ? destValue : originValue;

  const topPlaceholder = originOnTop ? 'Seu Local' : 'Informe o ponto de partida >';
  const bottomPlaceholder = originOnTop ? 'Informe o destino >' : 'Seu Local';

  const goToPlaceSearch = useCallback(
    (target: 'origin' | 'destination') => {
      const otherPlace = target === 'origin' ? selectedDestination : selectedOrigin;
      navigation.navigate('PlaceSearchScreen', {
        target,
        initialQuery: '',
        carry: {
          otherPlace: toNavPlace(otherPlace),
          travelMode,
          useUserLocationAsOrigin: selectedOrigin?.id === 'user-location',
        },
        next: 'MapScreen',
      } as any);
    },
    [navigation, selectedOrigin, selectedDestination, travelMode, toNavPlace],
  );

  const onPressRecent = useCallback(
    (place: CtxPlace) => {
      const target: 'origin' | 'destination' = originOnTop ? 'destination' : 'origin';

      const nextOrigin = target === 'origin' ? place : selectedOrigin ?? null;
      const nextDestination = target === 'destination' ? place : selectedDestination ?? null;

      setOrigin(nextOrigin);
      setDestination(nextDestination);
      if (place.id !== 'user-location') addRecent(place);

      navigation.navigate('MapScreen', {
        draftRoute: {
          origin: toNavPlace(nextOrigin),
          destination: toNavPlace(nextDestination),
          travelMode,
        },
        confirmStart: true,
        source: 'DirectionsFlow',
      } as any);
    },
    [
      originOnTop,
      selectedOrigin,
      selectedDestination,
      travelMode,
      setOrigin,
      setDestination,
      addRecent,
      navigation,
      toNavPlace,
    ],
  );

  const topIcon = originOnTop
    ? { icon: 'record-circle', color: colors.primary, size: 16 }
    : { icon: 'circle-outline', color: colors.onPrimaryContainer, size: 16 };

  const bottomIcon = originOnTop
    ? { icon: 'map-marker', color: colors.tertiary, size: 18 }
    : { icon: 'record-circle', color: colors.primary, size: 16 };

  const renderRecent = ({ item }: { item: CtxPlace }) => (
    <List.Item
      title={item.description}
      description={item.address || (item.id === 'user-location' ? 'Seu Local' : undefined)}
      left={props => <List.Icon {...props} icon="map-marker" />}
      onPress={() => onPressRecent(item)}
      accessibilityLabel={`Usar ${item.description}`}
    />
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
          onPress={() => navigation.goBack()}
          accessibilityLabel="Voltar"
        />
        <View style={styles.inputsBox}>
          <View pointerEvents="none" style={[styles.railLine, { borderColor: colors.primary }]} />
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
            { value: 'transit', icon: 'bus', accessibilityLabel: 'Transporte público' },
            { value: 'walk', icon: 'walk', accessibilityLabel: 'A pé' },
          ]}
        />
      </View>
      <FlatList
        data={recents}
        keyExtractor={(item, i) => item.id || `${item.description}-${i}`}
        renderItem={renderRecent}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 8 }}
        ListEmptyComponent={
          hydrated ? (
            <List.Item
              title="Nenhum recente"
              description="Endereços selecionados aparecerão aqui"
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
