import { MapStackScreenProps } from '@navigation/stacks/MapStack';
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  ActivityIndicator,
  Divider,
  HelperText,
  IconButton,
  List,
  SegmentedButtons,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

type PlaceSuggestion = { id?: string; description: string; lat?: number; lng?: number };

type Props = MapStackScreenProps<'DirectionsScreen'>;

export default function DirectionsScreen({ navigation }: Props) {
  const { colors } = useTheme();

  const [originInput, setOriginInput] = useState('');
  const [destInput, setDestInput] = useState('');
  const [activeField, setActiveField] = useState<'origin' | 'destination'>('destination');
  const [travelMode, setTravelMode] = useState<'car' | 'motorbike' | 'transit' | 'walk'>('car');

  const [loading] = useState(false);
  const [error] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  const onChangeOrigin = useCallback((t: string) => {
    setOriginInput(t);
    setActiveField('origin');
  }, []);

  const onChangeDest = useCallback((t: string) => {
    setDestInput(t);
    setActiveField('destination');
  }, []);

  const swap = useCallback(() => {
    setOriginInput(prev => {
      const newOrigin = destInput;
      setDestInput(prev);
      return newOrigin;
    });
  }, [destInput]);

  const useMyLocation = useCallback(() => {
    setOriginInput('Minha localização');
    setActiveField('destination');
  }, []);

  const canConfirm = useMemo(
    () => originInput.trim().length > 0 && destInput.trim().length > 0,
    [originInput, destInput],
  );

  const handleConfirm = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const renderSuggestion = ({ item }: { item: PlaceSuggestion }) => (
    <TouchableOpacity
      onPress={() => {
        if (activeField === 'origin') setOriginInput(item.description);
        else setDestInput(item.description);
        setSuggestions([]);
      }}
    >
      <List.Item
        title={item.description}
        left={props => <List.Icon {...props} icon="map-marker" />}
      />
      <Divider />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView behavior="height" style={styles.container}>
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
                <View style={[styles.dotOuter, { backgroundColor: colors.primary }]}>
                  <View style={styles.dotInner} />
                </View>
              </View>
              <TextInput
                value={originInput}
                onChangeText={onChangeOrigin}
                placeholder="Seu local"
                mode="outlined"
                dense
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                onFocus={() => setActiveField('origin')}
                right={
                  <TextInput.Icon
                    icon="crosshairs-gps"
                    color={colors.primary}
                    onPress={useMyLocation}
                    accessibilityLabel="Usar minha localização"
                  />
                }
              />
            </View>
            <View style={styles.inputRow}>
              <View style={styles.leftIconSlot}>
                <IconButton
                  disabled
                  size={18}
                  icon="map-marker"
                  theme={{ colors: { onSurfaceDisabled: colors.tertiary } }}
                  style={styles.leftIconBtn}
                />
              </View>
              <TextInput
                value={destInput}
                onChangeText={onChangeDest}
                placeholder="Informe o destino >"
                mode="outlined"
                dense
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                style={styles.input}
                outlineStyle={styles.inputOutline}
                onFocus={() => setActiveField('destination')}
                onSubmitEditing={() => canConfirm && handleConfirm()}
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
        {loading && <ActivityIndicator animating style={{ marginTop: 8 }} />}
        {!!error && <HelperText type="error">{error}</HelperText>}
        <FlatList
          data={suggestions}
          keyExtractor={(_, i) => String(i)}
          renderItem={renderSuggestion}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 8 }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const INPUT_HEIGHT = 44;
const LEFT_RAIL_WIDTH = 24;
const RAIL_PADDING = 6;

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 0,
  },
  backBtn: { marginRight: 4 },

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
  dot: { width: 14, height: 14, borderRadius: 7 },
  dotOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotInner: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  input: { flex: 1, height: INPUT_HEIGHT, marginVertical: 4 },
  inputOutline: { borderRadius: 10 },
  swapBtn: { marginLeft: 4, alignSelf: 'center' },
  modesWrapper: { width: '100%', alignItems: 'center', marginTop: 16, paddingHorizontal: 12 },
  modes: { alignSelf: 'stretch' },
});
