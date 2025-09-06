import { OccurrenceMarker, OccurrenceModal } from '@components';
import { useAppContext, usePublishEvent } from '@context';
import { MapStackScreenProps } from '@navigation/stacks/MapStack';
import { getRecentOccurrencesByCoordinates } from '@services';
import { Occurrence } from '@types';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { Appbar, FAB, IconButton, Modal, Portal, useTheme } from 'react-native-paper';

type Props = MapStackScreenProps<'MapScreen'>;

export default function MapScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { userLocation, permissionStatus, lastLocError, fetchUserLocation } = useAppContext();
  const publish = usePublishEvent();

  const mapRef = useRef<MapView>(null);

  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [markersLoading, setMarkersLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [selectedOccurrence, setSelectedOccurrence] = useState<Occurrence | null>(null);
  const didCenterOnce = useRef(false);

  const [currentRegion, setCurrentRegion] = useState<Region>({
    latitude: -14.235004,
    longitude: -51.92528,
    latitudeDelta: 25,
    longitudeDelta: 25,
  });

  const shouldShowZoomControls = true;

  const fallbackRegion: Region = useMemo(
    () => ({
      latitude: -14.235004,
      longitude: -51.92528,
      latitudeDelta: 25,
      longitudeDelta: 25,
    }),
    [],
  );

  const region: Region = useMemo(
    () => ({
      latitude: userLocation?.latitude ?? fallbackRegion.latitude,
      longitude: userLocation?.longitude ?? fallbackRegion.longitude,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    }),
    [userLocation, fallbackRegion.latitude, fallbackRegion.longitude],
  );

  const initialRegion: Region = userLocation ? region : fallbackRegion;

  useEffect(() => {
    setCurrentRegion(initialRegion);
  }, [initialRegion.latitude, initialRegion.longitude]);

  useEffect(() => {
    if (permissionStatus === 'denied') {
      publish({
        type: 'dialog',
        title: 'Permissão de localização necessária',
        message: 'Ative a localização nas configurações para ver ocorrências próximas.',
        actions: [
          { label: 'Agora não' },
          { label: 'Abrir configurações', onPress: () => Linking.openSettings() },
        ],
      });
      return;
    }
    if (!lastLocError) return;
    if (lastLocError.code === 'UNAVAILABLE') {
      publish({ type: 'toast', message: lastLocError.message });
    } else if (lastLocError.code === 'UNKNOWN') {
      publish({
        type: 'dialog',
        title: 'Falha ao obter localização',
        message: lastLocError.message,
        actions: [{ label: 'Tentar novamente', onPress: () => void fetchUserLocation() }],
      });
    }
  }, [permissionStatus, lastLocError, publish, fetchUserLocation]);

  const fetchOccurrences = useCallback(
    async (lat?: number, lng?: number) => {
      const hasCenter = lat != null && lng != null;
      if (!hasCenter && !userLocation) return;

      const latitude = hasCenter ? lat! : userLocation!.latitude;
      const longitude = hasCenter ? lng! : userLocation!.longitude;

      setMarkersLoading(true);
      try {
        const results = await getRecentOccurrencesByCoordinates(latitude, longitude, 90);
        setOccurrences(results);

        if (results.length === 0) {
          publish({ type: 'toast', message: 'Nenhuma ocorrência recente nesta área.' });
        }
      } catch (error) {
        publish({
          type: 'dialog',
          title: 'Falha ao carregar ocorrências',
          message: 'Verifique sua conexão e tente novamente.',
          actions: [
            { label: 'OK' },
            { label: 'Tentar novamente', onPress: () => fetchOccurrences(latitude, longitude) },
          ],
        });
      } finally {
        setMarkersLoading(false);
      }
    },
    [publish, userLocation],
  );

  useEffect(() => {
    fetchOccurrences();
  }, [fetchOccurrences]);

  useEffect(() => {
    if (mapRef.current && userLocation && mapReady && !didCenterOnce.current) {
      mapRef.current.animateToRegion(region, 1000);
      didCenterOnce.current = true;
    }
  }, [mapReady, region, userLocation]);

  const navigateToDirectionsScreen = () => {
    navigation.navigate('DirectionsScreen');
  };

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const handleZoom = useCallback(
    (step: 1 | -1) => {
      if (!mapRef.current) return;
      const factor = step > 0 ? 0.5 : 2;
      const next: Region = {
        ...currentRegion,
        latitudeDelta: clamp(currentRegion.latitudeDelta * factor, 0.002, 50),
        longitudeDelta: clamp(currentRegion.longitudeDelta * factor, 0.002, 50),
      };
      mapRef.current.animateToRegion(next, 250);
      setCurrentRegion(next);
    },
    [currentRegion],
  );

  const markersMemo = useMemo(
    () =>
      occurrences.map(occurrence => (
        <OccurrenceMarker
          key={String(occurrence.id)}
          occurrence={occurrence}
          onPress={() => setSelectedOccurrence(occurrence)}
        />
      )),
    [occurrences],
  );

  return (
    <View style={styles.container}>
      <Appbar.Header mode="center-aligned" style={{ backgroundColor: colors.primary }}>
        <Appbar.Content
          title="Mapa de Ocorrências"
          titleStyle={{ textAlign: 'center', color: colors.onPrimary }}
        />
      </Appbar.Header>
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          initialRegion={initialRegion}
          showsUserLocation
          showsMyLocationButton={false}
          toolbarEnabled={false}
          zoomEnabled
          zoomControlEnabled={false}
          onMapReady={() => setMapReady(true)}
          onRegionChangeComplete={r => setCurrentRegion(r)}
          style={styles.map}
        >
          {markersMemo}
        </MapView>
        <View style={styles.fabContainer}>
          <FAB
            disabled={markersLoading}
            mode="flat"
            icon="map-search"
            label={markersLoading ? 'Buscando…' : 'Buscar nesta área'}
            color={colors.primary}
            style={{ backgroundColor: colors.background }}
            onPress={() => fetchOccurrences(currentRegion.latitude, currentRegion.longitude)}
          />
        </View>
        <View style={styles.controls}>
          <IconButton
            mode="contained"
            size={28}
            icon="crosshairs-gps"
            iconColor={colors.onPrimary}
            containerColor={colors.primary}
            onPress={async () => {
              await fetchUserLocation();
              if (mapRef.current) mapRef.current.animateToRegion(region, 800);
            }}
          />
          <IconButton
            mode="contained"
            size={28}
            icon="directions"
            iconColor={colors.onPrimary}
            onPress={navigateToDirectionsScreen}
            containerColor={colors.primary}
          />
          {shouldShowZoomControls && (
            <>
              <IconButton
                mode="contained"
                size={28}
                icon="plus"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                onPress={() => handleZoom(1)}
              />
              <IconButton
                mode="contained"
                size={28}
                icon="minus"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                onPress={() => handleZoom(-1)}
              />
            </>
          )}
        </View>
      </View>
      <Portal>
        <Modal
          visible={!!selectedOccurrence}
          onDismiss={() => setSelectedOccurrence(null)}
          contentContainerStyle={styles.modal}
        >
          {selectedOccurrence && <OccurrenceModal occurrence={selectedOccurrence} />}
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    top: 88,
    alignSelf: 'center',
  },
  controls: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    gap: 8,
  },
  modal: {
    backgroundColor: 'transparent',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
