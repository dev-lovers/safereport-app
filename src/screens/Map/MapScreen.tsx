import { OccurrenceMarker, OccurrenceModal } from '@components';
import { useAppContext, useDirectionsContext, usePublishEvent } from '@context';
import { useRouteFlow } from '@hooks';
import { MapStackScreenProps } from '@navigation/tabs/MapStack';
import { useFocusEffect } from '@react-navigation/native';
import { getOccurrencesByCoordinates } from '@services';
import { Occurrence, Place } from '@types';
import * as Device from 'expo-device';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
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
  const { draft, active, status, lastError, startFromDraft, recalculate, isActive } =
    useDirectionsContext();
  const publish = usePublishEvent();
  const { endFlow, clearDraftIfCancelledOnFocus } = useRouteFlow();

  const mapRef = useRef<MapView>(null);
  const didCenterOnce = useRef(false);
  const suppressDirty = useRef(false);
  const lastFetchedRegionRef = useRef<Region | null>(null);
  const seqRef = useRef(0);
  const lastQuery = useRef<{ lat: number; lng: number } | null>(null);

  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [markersLoading, setMarkersLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [selectedOccurrence, setSelectedOccurrence] = useState<Occurrence | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [currentRegion, setCurrentRegion] = useState<Region>({
    latitude: -14.235004,
    longitude: -51.92528,
    latitudeDelta: 25,
    longitudeDelta: 25,
  });
  const [shouldShowZoomControls, setShouldShowZoomControls] = useState(false);
  const [showConfirm, setShowConfirm] = useState<boolean>(false);
  const [currentCam, setCurrentCam] = useState<Region | null>(null);

  const origin = draft.origin;
  const destination = draft.destination;
  const activeOrigin = active?.origin ?? null;
  const activeDestination = active?.destination ?? null;
  const showActive = isActive;
  const hasDraftEnds = Boolean(draft.origin || draft.destination);
  const showDraftSelection = !isActive && hasDraftEnds;
  const confirmStartParam = route.params?.confirmStart === true;
  const hasBothEnds = Boolean(origin && destination);

  const fallbackRegion: Region = useMemo(
    () => ({ latitude: -14.235004, longitude: -51.92528, latitudeDelta: 25, longitudeDelta: 25 }),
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

  const nearlyEqual = (a: number, b: number, eps = 1e-5) => Math.abs(a - b) < eps;
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const movedEnough = useCallback((a: Region, b: Region) => {
    const dLat = Math.abs(a.latitude - b.latitude);
    const dLng = Math.abs(a.longitude - b.longitude);
    const dZoom =
      Math.abs(a.latitudeDelta - b.latitudeDelta) + Math.abs(a.longitudeDelta - b.longitudeDelta);
    return dLat > 0.002 || dLng > 0.002 || dZoom > 0.004;
  }, []);

  const coordsOf = useCallback(
    (p: Place): LatLng => ({ latitude: p.latitude, longitude: p.longitude }),
    [],
  );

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

  const fetchOccurrences = useCallback(
    async (lat?: number, lng?: number, regionSnapshot?: Region) => {
      const hasCenter = lat != null && lng != null;
      if (!hasCenter && !userLocation) return;

      const latitude = hasCenter ? (lat as number) : (userLocation!.latitude as number);
      const longitude = hasCenter ? (lng as number) : (userLocation!.longitude as number);

      if (
        lastQuery.current &&
        nearlyEqual(lastQuery.current.lat, latitude) &&
        nearlyEqual(lastQuery.current.lng, longitude)
      ) {
        return;
      }

      lastQuery.current = { lat: latitude, lng: longitude };

      const mySeq = ++seqRef.current;
      setMarkersLoading(true);
      try {
        const results = await getOccurrencesByCoordinates(latitude, longitude);
        if (mySeq !== seqRef.current) return;

        setOccurrences(results);
        lastFetchedRegionRef.current = regionSnapshot ?? currentRegion;
        setIsDirty(false);

        if (results.length === 0) {
          publish({ type: 'toast', message: 'Nenhuma ocorrência recente nesta área.' });
        }
      } catch (error) {
        if (mySeq !== seqRef.current) return;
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
        if (mySeq === seqRef.current) setMarkersLoading(false);
      }
    },
    [publish, userLocation, currentRegion],
  );

  const fitToRoute = useCallback((coords: LatLng[]) => {
    if (!mapRef.current || coords.length === 0) return;
    suppressDirty.current = true;
    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 100, right: 60, bottom: 220, left: 60 },
      animated: true,
    });
  }, []);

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

      suppressDirty.current = true;
      mapRef.current.animateToRegion(next, 250);
      setCurrentCam(next);
      setCurrentRegion(next);
    },
    [currentCam, currentRegion],
  );

  const handleConfirmStart = useCallback(async () => {
    setShowConfirm(false);
    navigation.setParams({ confirmStart: undefined });
    await startFromDraft();
  }, [startFromDraft, navigation]);

  const handleCancelStart = useCallback(() => {
    setShowConfirm(false);
    navigation.setParams({ confirmStart: undefined });
  }, [navigation]);

  const handleRecalculate = useCallback(async () => {
    await recalculate();
  }, [recalculate]);

  const handleEndRoute = useCallback(() => {
    endFlow('preserve-user');
    navigation.setParams({ confirmStart: undefined });
  }, [endFlow, navigation]);

  useEffect(() => {
    const isNative = Platform.OS === 'ios' || Platform.OS === 'android';
    const isEmulator = isNative && !Device.isDevice;
    setShouldShowZoomControls(isEmulator);
  }, []);

  useEffect(() => {
    setCurrentRegion(initialRegion);
  }, [initialRegion.latitude, initialRegion.longitude]);

  useEffect(() => {
    if (mapRef.current && userLocation && mapReady && !didCenterOnce.current) {
      suppressDirty.current = true;
      mapRef.current.animateToRegion(region, 1000);
      didCenterOnce.current = true;
    }
  }, [mapReady, region, userLocation]);

  useEffect(() => {
    if (mapReady && userLocation) {
      fetchOccurrences(userLocation.latitude, userLocation.longitude, currentRegion);
    }
  }, [mapReady, userLocation?.latitude, userLocation?.longitude, currentRegion, fetchOccurrences]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    if (active) return;

    const padding = { top: 100, right: 60, bottom: 220, left: 60 };

    if (origin && destination) {
      suppressDirty.current = true;
      mapRef.current.fitToCoordinates([coordsOf(origin), coordsOf(destination)], {
        edgePadding: padding,
        animated: true,
      });
    } else if (origin || destination) {
      const p = origin ?? destination!;
      suppressDirty.current = true;
      mapRef.current.animateToRegion(
        { latitude: p.latitude, longitude: p.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 },
        800,
      );
    }
  }, [mapReady, active, origin, destination, coordsOf]);

  useEffect(() => {
    if (confirmStartParam && hasBothEnds) {
      setShowConfirm(true);
    }
  }, [confirmStartParam, hasBothEnds]);

  useEffect(() => {
    if (!lastLocError) return;
    publish({ type: 'toast', message: lastLocError.message || 'Falha ao obter sua localização.' });
  }, [lastLocError, publish]);

  useEffect(() => {
    if (lastError) publish({ type: 'toast', message: String(lastError) });
  }, [lastError, publish]);

  useEffect(() => {
    if (active?.coords?.length) fitToRoute(active.coords);
  }, [active, fitToRoute]);

  useFocusEffect(clearDraftIfCancelledOnFocus(route.params?.confirmStart));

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
    if (!active?.coords?.length) return null;
    return <Polyline coordinates={active.coords} strokeWidth={5} strokeColor={colors.primary} />;
  }, [active, colors.primary]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
            if (suppressDirty.current) {
              suppressDirty.current = false;
              return;
            }
            const last = lastFetchedRegionRef.current ?? r;
            setIsDirty(movedEnough(r, last));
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
          {showDraftSelection && routeMarkers}
          {showActive && activeOrigin && (
            <Marker
              identifier="active-origin"
              coordinate={{ latitude: activeOrigin.latitude, longitude: activeOrigin.longitude }}
              title={activeOrigin.description || 'Origem'}
              description={activeOrigin.address}
            />
          )}
          {showActive && activeDestination && (
            <Marker
              identifier="active-destination"
              coordinate={{
                latitude: activeDestination.latitude,
                longitude: activeDestination.longitude,
              }}
              title={activeDestination.description || 'Destino'}
              description={activeDestination.address}
            />
          )}
          {routePolyline}
        </MapView>
        <View pointerEvents="box-none" style={styles.fabContainer}>
          <FAB
            disabled={markersLoading || !isDirty}
            mode="flat"
            icon="map-search"
            label={
              markersLoading
                ? 'Buscando…'
                : isDirty
                ? 'Buscar nesta área'
                : 'Ocorrências atualizadas'
            }
            color={colors.primary}
            style={{ backgroundColor: colors.elevation?.level2 ?? colors.surface }}
            onPress={() =>
              fetchOccurrences(currentRegion.latitude, currentRegion.longitude, currentRegion)
            }
          />
        </View>
        <View pointerEvents="box-none" style={styles.zoomRailWrapper}>
          <Card
            style={[
              styles.zoomRail,
              { backgroundColor: colors.elevation?.level2 ?? colors.surface },
            ]}
            elevation={2}
          >
            <Card.Content
              style={{ paddingVertical: 0, paddingHorizontal: 0, alignItems: 'center' }}
            >
              <IconButton
                mode="contained"
                icon="crosshairs-gps"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                disabled={permissionStatus === 'denied'}
                onPress={async () => {
                  await fetchUserLocation();
                  if (mapRef.current) {
                    suppressDirty.current = true;
                    mapRef.current.animateToRegion(region, 800);
                  }
                }}
                accessibilityLabel="Centralizar no meu local"
              />
              <IconButton
                mode="contained"
                icon="directions"
                iconColor={colors.onPrimary}
                containerColor={colors.primary}
                onPress={() => navigation.navigate('DirectionsScreen')}
                accessibilityLabel="Abrir rotas"
              />
              {shouldShowZoomControls && (
                <>
                  <IconButton
                    mode="contained"
                    size={22}
                    icon="plus"
                    iconColor={colors.onPrimary}
                    containerColor={colors.primary}
                    onPress={() => handleZoom(1)}
                    accessibilityLabel="Aproximar"
                  />
                  <IconButton
                    mode="contained"
                    size={22}
                    icon="minus"
                    iconColor={colors.onPrimary}
                    containerColor={colors.primary}
                    onPress={() => handleZoom(-1)}
                    accessibilityLabel="Afastar"
                  />
                </>
              )}
            </Card.Content>
          </Card>
        </View>
        {active?.coords && (
          <Card
            style={[
              styles.navPanel,
              { backgroundColor: colors.elevation?.level2 ?? colors.surface },
            ]}
            elevation={2}
          >
            <Card.Content>
              <Text variant="titleMedium" style={{ marginBottom: 4, color: colors.onSurface }}>
                Navegação
              </Text>
              <Text style={{ marginBottom: 8, color: colors.onSurface }}>
                {fmtDistance(active?.distanceMeters)} • {fmtDuration(active?.durationSeconds)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
                <Button onPress={handleRecalculate} disabled={status === 'calculating'}>
                  {status === 'calculating' ? 'Recalculando…' : 'Recalcular'}
                </Button>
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
      <Portal>
        <Modal
          visible={showConfirm}
          onDismiss={handleCancelStart}
          contentContainerStyle={[
            styles.confirm,
            { backgroundColor: colors.elevation?.level2 ?? colors.surface },
          ]}
        >
          <Text
            variant="titleMedium"
            style={{ color: colors.onSurface, textAlign: 'center', marginBottom: 8 }}
          >
            Confirmar início da rota
          </Text>
          <Text
            variant="titleSmall"
            style={{ color: colors.onSurface, textAlign: 'center', marginBottom: 16 }}
          >
            {origin?.description ?? 'Origem'} ➜ {destination?.description ?? 'Destino'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Button onPress={handleCancelStart}>Cancelar</Button>
            <Button
              mode="contained"
              onPress={handleConfirmStart}
              disabled={status === 'calculating'}
            >
              {status === 'calculating' ? 'Iniciando…' : 'Iniciar'}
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
  fabContainer: {
    position: 'absolute',
    top: 88,
    alignSelf: 'center',
    zIndex: 2,
  },
  zoomRailWrapper: {
    position: 'absolute',
    right: 12,
    top: '30%',
    zIndex: 3,
  },
  zoomRail: {
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  modal: {
    backgroundColor: 'transparent',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navPanel: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    borderRadius: 12,
    zIndex: 2,
    elevation: 2,
  },
  confirm: { marginHorizontal: 20, padding: 16, borderRadius: 12 },
});
