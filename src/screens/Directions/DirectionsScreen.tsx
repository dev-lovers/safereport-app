import { MapStackScreenProps } from '@navigation/stacks/MapStack';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ActivityIndicator,
  Appbar,
  Button,
  Divider,
  HelperText,
  List,
  TextInput,
  useTheme,
} from 'react-native-paper';

type PlaceSuggestion = { id?: string; description: string; lat?: number; lng?: number };

type Props = MapStackScreenProps<'DirectionsScreen'>;

export default function DirectionsScreen({ navigation }: Props) {
  const { colors } = useTheme();

  // Estados de edição/seleção
  const [originInput, setOriginInput] = useState<string>('');
  const [destInput, setDestInput] = useState<string>('');
  const [activeField, setActiveField] = useState<'origin' | 'destination'>('destination');

  // Sugestões e feedback (placeholders — integrar com backend depois)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  // TODO: integrar debounce + services.autocomplete(input)
  const onChangeOrigin = useCallback((t: string) => {
    setOriginInput(t);
    setActiveField('origin');
    // setLoading/ setSuggestions conforme integração
  }, []);

  const onChangeDest = useCallback((t: string) => {
    setDestInput(t);
    setActiveField('destination');
  }, []);

  const swap = useCallback(() => {
    setOriginInput(prev => {
      const o = prev;
      setDestInput(dPrev => o);
      return destInput;
    });
  }, [destInput]);

  const useMyLocation = useCallback(() => {
    // TODO: integrar services.getCurrentLocation()
    setOriginInput('Minha localização');
    setActiveField('destination');
  }, []);

  const canConfirm = useMemo(
    () => originInput.trim().length > 0 && destInput.trim().length > 0,
    [originInput, destInput],
  );

  const handleConfirm = useCallback(() => {
    // TODO: ao integrar, retornar plan (origin/destination normalizados) ao MapScreen
    // Ex.: navigation.navigate('MapScreen', { plan }) OU navigation.goBack(); bus publish, etc.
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.BackAction color={colors.onPrimary} onPress={() => navigation.goBack()} />
        <Appbar.Content
          title="Directions"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
        <Appbar.Action
          icon="swap-vertical"
          color={colors.onPrimary}
          accessibilityLabel="Inverter origem e destino"
          onPress={swap}
        />
      </Appbar.Header>
      <View style={styles.content}>
        <View style={styles.inputs}>
          <TextInput
            label="Origem"
            value={originInput}
            onChangeText={onChangeOrigin}
            mode="outlined"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            right={
              <TextInput.Icon
                icon="crosshairs-gps"
                onPress={useMyLocation}
                accessibilityLabel="Usar minha localização"
              />
            }
          />
          <TextInput
            label="Destino"
            value={destInput}
            onChangeText={onChangeDest}
            mode="outlined"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {loading && <ActivityIndicator animating style={{ marginTop: 8 }} />}
          {!!error && <HelperText type="error">{error}</HelperText>}
        </View>
        <FlatList
          data={suggestions}
          keyExtractor={(_, i) => String(i)}
          renderItem={renderSuggestion}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 8 }}
        />
      </View>
      <View style={[styles.bottomBar, { borderTopColor: colors.outlineVariant }]}>
        <Button mode="contained" style={styles.cta} onPress={handleConfirm} disabled={!canConfirm}>
          Traçar rota
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 16 },
  inputs: { gap: 12, marginBottom: 8 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cta: { flex: 1 },
});
