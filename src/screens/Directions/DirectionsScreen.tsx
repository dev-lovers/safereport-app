import { useAppContext } from '@context';
import { MapStackScreenProps } from '@navigation/stacks/MapStack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { IconButton, List, SegmentedButtons, TextInput, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

export type Place = {
  id?: string;
  description: string;
  lat?: number;
  lng?: number;
  isMyLocation?: boolean;
};

const RECENTS_KEY = '@safereport:directions:recent_places_v1';

type Props = MapStackScreenProps<'DirectionsScreen'>;

export default function DirectionsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { userLocation, fetchUserLocation } = useAppContext();

  const [originOnTop, setOriginOnTop] = useState(true);
  const [originInput, setOriginInput] = useState<string>('Seu local');
  const [destInput, setDestInput] = useState<string>('');
  const [originPlace, setOriginPlace] = useState<Place | null>(null);
  const [destPlace, setDestPlace] = useState<Place | null>(null);
  const [travelMode, setTravelMode] = useState<'car' | 'motorbike' | 'transit' | 'walk'>('car');
  const [recents, setRecents] = useState<Place[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          await fetchUserLocation();
        } catch {}
      })();
    }, [fetchUserLocation]),
  );

  useEffect(() => {
    if (userLocation) {
      setOriginPlace({
        description: 'Seu local',
        lat: userLocation.latitude,
        lng: userLocation.longitude,
        isMyLocation: true,
      });
      setOriginInput('Seu local');
    }
  }, [userLocation]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(RECENTS_KEY);
        if (raw && mounted) setRecents(JSON.parse(raw));
      } catch {}
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const swap = useCallback(() => {
    const next = !originOnTop;
    setOriginOnTop(next);

    setOriginPlace(prevOrigin => {
      const newOrigin = destPlace;
      setDestPlace(prevOrigin);
      return newOrigin ?? null;
    });

    if (!next) {
      setDestInput('');
    } else {
      setOriginInput('Seu local');
    }
  }, [originOnTop, destPlace]);

  const renderRecent = ({ item }: { item: Place }) => (
    <List.Item
      title={item.description}
      left={props => <List.Icon {...props} icon="map-marker" />}
    />
  );

  const topValue = originOnTop ? originInput : destInput;
  const bottomValue = originOnTop ? destInput : originInput;

  const top = originOnTop
    ? { icon: 'record-circle', color: colors.primary, size: 16 }
    : { icon: 'circle-outline', color: colors.onPrimaryContainer, size: 16 };

  const bottom = originOnTop
    ? { icon: 'map-marker', color: colors.tertiary, size: 18 }
    : { icon: 'record-circle', color: colors.primary, size: 16 };

  const topPlaceholder = originOnTop ? 'Seu local' : 'Informe o destino >';

  const bottomPlaceholder = originOnTop ? 'Informe o destino >' : 'Seu local';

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
          <View style={styles.inputRow}>
            <View style={styles.leftIconSlot}>
              <IconButton
                disabled
                size={top.size}
                icon={top.icon}
                theme={{ colors: { onSurfaceDisabled: top.color } }}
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
            />
          </View>
          <View style={styles.inputRow}>
            <View style={styles.leftIconSlot}>
              <IconButton
                disabled
                size={bottom.size}
                icon={bottom.icon}
                theme={{ colors: { onSurfaceDisabled: bottom.color } }}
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
            />
          </View>
        </View>
        <IconButton
          mode="contained"
          size={20}
          icon="swap-vertical"
          iconColor={colors.onPrimary}
          containerColor={colors.primary}
          onPress={swap}
          style={styles.swapBtn}
          accessibilityLabel="Inverter origem e destino"
        />
      </View>
      <View style={styles.modesWrapper}>
        <SegmentedButtons
          value={travelMode}
          onValueChange={v => setTravelMode(v as typeof travelMode)}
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
        keyExtractor={(item, i) => item.id ?? `${item.description}-${i}`}
        renderItem={renderRecent}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 8 }}
        ListEmptyComponent={
          <List.Item
            title="Nenhum recente"
            description="Será preenchido a partir do AsyncStorage"
          />
        }
      />
    </SafeAreaView>
  );
}

const INPUT_HEIGHT = 44;
const LEFT_RAIL_WIDTH = 24;
const RAIL_PADDING = 6;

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
