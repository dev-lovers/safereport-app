import { OccurrenceMarker, OccurrenceModal } from '@components';
import { useAppContext, usePublishEvent } from '@context';
import { MapStackScreenProps } from '@navigation/stacks/MapStack';
import type { Place as NavPlace, TravelMode } from '@navigation/types';
import { getRecentOccurrencesByCoordinates } from '@services';
import { Occurrence } from '@types';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { LatLng, Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import {
  Appbar,
  Button,
  Card,
  FAB,
  IconButton,
  Modal,
  Portal,
  Text,
  useTheme,
} from 'react-native-paper';

type Props = MapStackScreenProps<'MapScreen'>;

export default function MapScreen({ navigation, route }: Props) {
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

  const draftRoute = route.params?.draftRoute;
  const origin = draftRoute?.origin;
  const destination = draftRoute?.destination;
  const travelMode = draftRoute?.travelMode;
  const confirmStartParam = route.params?.confirmStart === true;

  const [showConfirm, setShowConfirm] = useState<boolean>(false);
  const [routeActive, setRouteActive] = useState<boolean>(false);
  const [routeCoords, setRouteCoords] = useState<LatLng[] | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distanceMeters?: number; durationSeconds?: number }>(
    {},
  );
  const hasBothEnds = Boolean(origin && destination);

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

  const fetchOccurrences = useCallback(
    async (lat?: number, lng?: number) => {
      const hasCenter = lat != null && lng != null;
      if (!hasCenter && !userLocation) return;

      const latitude = hasCenter ? lat! : userLocation!.latitude;
      const longitude = hasCenter ? lng! : userLocation!.longitude;

      setMarkersLoading(true);
      try {
        const results = await getRecentOccurrencesByCoordinates(latitude, longitude);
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

  const coordsOf = useCallback(
    (p: NavPlace): LatLng => ({ latitude: p.latitude, longitude: p.longitude }),
    [],
  );
  useEffect(() => {
    if (!mapReady || !mapRef.current || !draftRoute) return;

    const padding = { top: 100, right: 60, bottom: 220, left: 60 };

    if (origin && destination) {
      mapRef.current.fitToCoordinates([coordsOf(origin), coordsOf(destination)], {
        edgePadding: padding,
        animated: true,
      });
    } else if (origin || destination) {
      const p = origin ?? destination!;
      mapRef.current.animateToRegion(
        {
          latitude: p.latitude,
          longitude: p.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        800,
      );
    }
  }, [mapReady, draftRoute, origin, destination, coordsOf]);

  useEffect(() => {
    if (confirmStartParam && hasBothEnds) {
      setShowConfirm(true);
      navigation.setParams({ confirmStart: false });
    }
  }, [confirmStartParam, hasBothEnds, navigation]);

  useEffect(() => {
    if (!lastLocError) return;
    publish({ type: 'toast', message: lastLocError.message || 'Falha ao obter sua localização.' });
  }, [lastLocError, publish]);

  const navigateToDirectionsScreen = () => {
    navigation.navigate('DirectionsScreen');
  };

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const [currentCam, setCurrentCam] = useState<Region | null>(null);
  const handleZoom = useCallback(
    (step: 1 | -1) => {
      if (!mapRef.current) return;
      const base = currentCam ?? currentRegion;
      const factor = step > 0 ? 0.5 : 2;
      const next: Region = {
        ...base,
        latitudeDelta: clamp(base.latitudeDelta * factor, 0.002, 50),
        longitudeDelta: clamp(base.longitudeDelta * factor, 0.002, 50),
      };
      mapRef.current.animateToRegion(next, 250);
      setCurrentCam(next);
      setCurrentRegion(next);
    },
    [currentCam, currentRegion],
  );

  const toOsrmProfile = (tm?: TravelMode) => {
    switch (tm) {
      case 'walk':
        return 'walking';
      case 'transit':
        return 'driving';
      case 'motorbike':
      case 'car':
      default:
        return 'driving';
    }
  };

  const decodePolyline6 = (str: string): LatLng[] => {
    let index = 0;
    const len = str.length;
    let lat = 0;
    let lng = 0;
    const coordinates: LatLng[] = [];
    while (index < len) {
      let result = 0;
      let shift = 0;
      let b: number;
      do {
        b = str.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;

      result = 0;
      shift = 0;
      do {
        b = str.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;

      coordinates.push({ latitude: lat / 1e6, longitude: lng / 1e6 });
    }
    return coordinates;
  };

  const fetchRouteOSRM = useCallback(async (o: NavPlace, d: NavPlace, tm?: TravelMode) => {
    const profile = toOsrmProfile(tm);

    const url = `https://router.project-osrm.org/route/v1/${profile}/${o.longitude},${o.latitude};${d.longitude},${d.latitude}?overview=full&geometries=polyline6&steps=true&alternatives=false`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Falha ao obter rota');
    const json = await res.json();
    const route = json?.routes?.[0];
    if (!route?.geometry) throw new Error('Rota não encontrada');

    const coords = decodePolyline6(route.geometry as string);
    const distanceMeters = route.distance as number | undefined;
    const durationSeconds = route.duration as number | undefined;

    return { coords, distanceMeters, durationSeconds };
  }, []);

  const fitToRoute = useCallback((coords: LatLng[]) => {
    if (!mapRef.current || coords.length === 0) return;
    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 100, right: 60, bottom: 220, left: 60 },
      animated: true,
    });
  }, []);

  const handleConfirmStart = useCallback(async () => {
    setShowConfirm(false);
    if (!origin || !destination) return;
    try {
      const r = await fetchRouteOSRM(origin, destination, travelMode);
      setRouteCoords(r.coords);
      setRouteInfo({ distanceMeters: r.distanceMeters, durationSeconds: r.durationSeconds });
      setRouteActive(true);
      fitToRoute(r.coords);
    } catch (e) {
      publish({ type: 'toast', message: 'Falha ao traçar a rota.' });
    }
  }, [origin, destination, travelMode, fetchRouteOSRM, fitToRoute, publish]);

  const handleCancelStart = useCallback(() => {
    setShowConfirm(false);
  }, []);

  const handleRecalculate = useCallback(async () => {
    if (!origin || !destination) return;
    try {
      const r = await fetchRouteOSRM(origin, destination, travelMode);
      setRouteCoords(r.coords);
      setRouteInfo({ distanceMeters: r.distanceMeters, durationSeconds: r.durationSeconds });
      fitToRoute(r.coords);
    } catch {
      publish({ type: 'toast', message: 'Não foi possível recalcular a rota.' });
    }
  }, [origin, destination, travelMode, fetchRouteOSRM, fitToRoute, publish]);

  const handleEndRoute = useCallback(() => {
    setRouteActive(false);
    setRouteCoords(null);
    setRouteInfo({});
  }, []);

  const fmtDistance = (m?: number) => {
    if (!m && m !== 0) return '';
    if (m < 1000) return `${Math.round(m)} m`;
    return `${(m / 1000).toFixed(1)} km`;
  };
  const fmtDuration = (s?: number) => {
    if (!s && s !== 0) return '';
    const min = Math.round(s / 60);
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    const rm = min % 60;
    return `${h} h ${rm} min`;
  };

  const routeMarkers = useMemo(() => {
    if (!origin && !destination) return null;
    return (
      <>
        {origin && (
          <Marker
            identifier="route-origin"
            coordinate={coordsOf(origin)}
            title={origin.description || 'Origem'}
            description={origin.address}
          />
        )}
        {destination && (
          <Marker
            identifier="route-destination"
            coordinate={coordsOf(destination)}
            title={destination.description || 'Destino'}
            description={destination.address}
          />
        )}
      </>
    );
  }, [origin, destination, coordsOf]);

  const routePolyline = useMemo(() => {
    if (!routeActive || !routeCoords) return null;
    return <Polyline coordinates={routeCoords} strokeWidth={5} />;
  }, [routeActive, routeCoords]);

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
          showsUserLocation={permissionStatus === 'granted'}
          showsMyLocationButton={false}
          toolbarEnabled={false}
          zoomEnabled
          zoomControlEnabled={false}
          onMapReady={() => setMapReady(true)}
          onRegionChangeComplete={r => {
            setCurrentRegion(r);
            setCurrentCam(r);
          }}
          style={styles.map}
        >
          {occurrences.map(occurrence => (
            <OccurrenceMarker
              key={String(occurrence.id)}
              occurrence={occurrence}
              onPress={() => setSelectedOccurrence(occurrence)}
            />
          ))}
          {routeMarkers}
          {routePolyline}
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
            disabled={permissionStatus === 'denied'}
          />
          <IconButton
            mode="contained"
            size={28}
            icon="directions"
            iconColor={colors.onPrimary}
            onPress={() => navigation.navigate('DirectionsScreen')}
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

        {/* Painel de navegação in-app (quando rota ativa) */}
        {routeActive && routeCoords && (
          <Card style={styles.navPanel} elevation={2}>
            <Card.Content>
              <Text variant="titleMedium" style={{ marginBottom: 4 }}>
                Navegação
              </Text>
              <Text style={{ marginBottom: 8 }}>
                {fmtDistance(routeInfo.distanceMeters)} • {fmtDuration(routeInfo.durationSeconds)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
                <Button onPress={handleRecalculate}>Recalcular</Button>
                <Button mode="contained" onPress={handleEndRoute}>
                  Encerrar
                </Button>
              </View>
            </Card.Content>
          </Card>
        )}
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

      {/* Modal de confirmação para iniciar a rota */}
      <Portal>
        <Modal
          visible={showConfirm && hasBothEnds}
          onDismiss={() => setShowConfirm(false)}
          contentContainerStyle={styles.confirm}
        >
          <Text variant="titleMedium" style={{ marginBottom: 8 }}>
            Confirmar início da rota
          </Text>
          <Text style={{ marginBottom: 16 }}>
            {origin?.description ?? 'Origem'} ➜ {destination?.description ?? 'Destino'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Button onPress={handleCancelStart}>Cancelar</Button>
            <Button mode="contained" onPress={handleConfirmStart}>
              Iniciar
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapContainer: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  fabContainer: { position: 'absolute', top: 88, alignSelf: 'center' },
  controls: { position: 'absolute', right: 16, bottom: 24, gap: 8 },
  modal: {
    backgroundColor: 'transparent',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirm: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
  },
  navPanel: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24 + 56 + 8,
    borderRadius: 12,
  },
});
