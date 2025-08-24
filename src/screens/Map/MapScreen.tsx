import { OccurrenceMarker } from '@components/OccurrenceMarker/OccurrenceMarker';
import { OccurrenceModal } from '@components/OccurrenceModal/OccurrenceModal';
import { useAppContext } from '@context';
import { MapStackScreenProps } from '@navigation/stacks/MapStack';
import { getRecentOccurrencesByCoordinates } from '@services';
import { Occurrence } from '@types';
import * as Device from 'expo-device';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE, Region } from 'react-native-maps';
import {
  ActivityIndicator,
  Appbar,
  Button,
  Dialog,
  IconButton,
  Modal,
  Portal,
  Text,
  useTheme,
} from 'react-native-paper';

type Props = MapStackScreenProps<'MapScreen'>;

const mapDarkStyle = [
  { elementType: 'geometry', stylers: [{ color: '#212121' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'on' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#212121' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#757575' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#2c2c2c' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#383838' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#000000' }] },
];

export default function MapScreen({ navigation }: Props) {
  const { colors, dark } = useTheme();
  const { userLocation } = useAppContext();

  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [selectedOccurrence, setSelectedOccurrence] = useState<Occurrence | null>(null);
  const mapRef = useRef<MapView>(null);
  const [errorDialog, setErrorDialog] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showError = (title: string, message: string) =>
    setErrorDialog({ visible: true, title, message });
  const hideError = () => setErrorDialog(prev => ({ ...prev, visible: false }));

  const showMap = !!userLocation && !loading;

  const region: Region = useMemo(
    () => ({
      latitude: userLocation?.latitude ?? 0,
      longitude: userLocation?.longitude ?? 0,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    }),
    [userLocation],
  );

  const fetchOccurrences = useCallback(async () => {
    if (!userLocation) {
      showError('Alerta!', 'Localização do usuário não disponível.');
      return;
    }

    try {
      const results = await getRecentOccurrencesByCoordinates(
        userLocation.latitude,
        userLocation.longitude,
        90,
      );
      setOccurrences(results);
    } catch (error) {
      console.error('Erro ao buscar ocorrências:', error);
      showError('Alerta!', 'Não foi possível carregar as ocorrências.');
    } finally {
      setLoading(false);
    }
  }, [userLocation]);

  useEffect(() => {
    fetchOccurrences();
  }, [fetchOccurrences]);

  useEffect(() => {
    if (mapRef.current && userLocation) {
      mapRef.current.animateToRegion(
        {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
        1000,
      );
    }
  }, [userLocation]);

  const navigateToDirections = () => {
    navigation.navigate('DirectionsScreen');
  };

  const shouldShowZoomControls = Device.isDevice === false;

  const handleZoom = (delta: number) => {
    mapRef.current?.getCamera().then(camera => {
      if (camera.zoom !== undefined) {
        mapRef.current?.animateCamera({ ...camera, zoom: camera.zoom + delta });
      }
    });
  };

  const hideModal = () => setSelectedOccurrence(null);

  return (
    <View style={styles.container}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title="Mapa de Ocorrências"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      {!showMap ? (
        <View style={[styles.center, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          {!mapReady && (
            <View style={[styles.overlay, { backgroundColor: colors.background }]}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          )}
          <MapView
            customMapStyle={dark ? mapDarkStyle : []}
            initialRegion={region}
            ref={mapRef}
            followsUserLocation
            provider={PROVIDER_GOOGLE}
            showsUserLocation
            showsMyLocationButton={false}
            style={styles.map}
            toolbarEnabled={false}
            zoomControlEnabled={false}
            zoomEnabled
            onMapReady={() => setMapReady(true)}
          >
            {occurrences.map(occurrence => (
              <OccurrenceMarker
                key={occurrence.id}
                occurrence={occurrence}
                onPress={() => setSelectedOccurrence(occurrence)}
              />
            ))}
          </MapView>
          <View style={styles.controls}>
            <IconButton
              icon="crosshairs-gps"
              mode="contained"
              size={28}
              containerColor={colors.primary}
              iconColor={colors.onPrimary}
              onPress={() => mapRef.current?.animateToRegion(region, 1000)}
            />
            <IconButton
              icon="directions"
              mode="contained"
              size={28}
              containerColor={colors.primary}
              iconColor={colors.onPrimary}
              onPress={() => navigateToDirections()}
            />
            {shouldShowZoomControls && (
              <>
                <IconButton
                  icon="plus"
                  mode="contained"
                  size={28}
                  containerColor={colors.primary}
                  iconColor={colors.onPrimary}
                  onPress={() => handleZoom(1)}
                />
                <IconButton
                  icon="minus"
                  mode="contained"
                  size={28}
                  containerColor={colors.primary}
                  iconColor={colors.onPrimary}
                  onPress={() => handleZoom(-1)}
                />
              </>
            )}
          </View>
          <Portal>
            <Dialog visible={errorDialog.visible} onDismiss={hideError}>
              <Dialog.Title>{errorDialog.title}</Dialog.Title>
              <Dialog.Content>
                <Text>{errorDialog.message}</Text>
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={hideError}>OK</Button>
                <Button
                  onPress={() => {
                    hideError();
                    fetchOccurrences();
                  }}
                >
                  Tentar novamente
                </Button>
              </Dialog.Actions>
            </Dialog>
            <Modal
              visible={!!selectedOccurrence}
              onDismiss={hideModal}
              contentContainerStyle={styles.modal}
            >
              {selectedOccurrence && <OccurrenceModal occurrence={selectedOccurrence} />}
            </Modal>
          </Portal>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  controls: {
    position: 'absolute',
    bottom: 25,
    right: 20,
    gap: 10,
  },
  modal: {
    backgroundColor: 'transparent',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
